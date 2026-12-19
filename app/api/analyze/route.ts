import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import industries from "@/data/industries.demo.json";
import { assignNearestAuthority } from "@/lib/authority";
import { findNearbyCluster } from "@/lib/cluster";
import { reportInputSchema, type CaseRecord, type ReportInput, type WeatherContext } from "@/lib/models";
import { listCases, makeFallbackExtraction, saveCase } from "@/lib/repository";
import { rankUpwindCandidates } from "@/lib/upwind";
import { analyzeImage, summarizeEvidence } from "@/lib/zai";
import { getWeatherContext } from "@/lib/weather";
import { uploadReportPhoto } from "@/lib/storage";

const hits = new Map<string, { count: number; resetAt: number }>();
const maxRequestChars = 8_000_000;

function rateLimit(request: Request): boolean {
  const address = request.headers.get("x-nf-client-connection-ip")?.trim()
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "unknown";
  const now = Date.now();
  const current = hits.get(address);
  if (!current || current.resetAt < now) {
    hits.set(address, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  current.count += 1;
  return current.count <= 5;
}

function followUpQuestions(fields: string[]): string[] {
  const questionByField: Record<string, string> = {
    time: "About what time did you observe this?",
    place: "Where exactly did you observe this?",
    symptoms: "What did you see, smell, or hear?",
    plume_color: "If there was a plume, what colour was it?",
    photo: "Can you attach a photo if it is safe to do so?",
  };
  return fields.map((field) => questionByField[field] ?? `Please provide more detail about: ${field}.`);
}

export async function POST(request: NextRequest) {
  if (!rateLimit(request)) return Response.json({ error: "Too many submissions. Please wait a minute and try again." }, { status: 429 });
  const rawBody = await request.text();
  if (rawBody.length > maxRequestChars) return Response.json({ error: "The compressed photo or report is too large. Please use a smaller photo." }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "The report request was not valid JSON." }, { status: 400 });
  }
  const parsed = reportInputSchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Please check the report details.", details: parsed.error.flatten() }, { status: 400 });
  if (parsed.data.website?.trim()) return Response.json({ error: "The report could not be accepted." }, { status: 400 });
  const input: ReportInput = { ...parsed.data };
  delete input.website;
  if (input.imageDataUrl && !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(input.imageDataUrl)) {
    return Response.json({ error: "Upload a JPEG, PNG, or WebP photo." }, { status: 400 });
  }

  let extraction = makeFallbackExtraction(input);
  let extractionSimulated = true;
  try {
    const analysis = await analyzeImage(input.imageDataUrl, input.text, {
      latitude: input.latitude,
      longitude: input.longitude,
      time: input.time,
      language: input.language,
    });
    extraction = analysis.extraction;
    extractionSimulated = analysis.simulated;
  } catch (error) {
    console.error("Vision extraction failed; using labelled fixture", error);
  }
  if (extraction.missing_fields.length > 0) {
    return Response.json({
      status: "follow_up",
      extraction,
      simulated: extractionSimulated,
      questions: followUpQuestions(extraction.missing_fields),
    });
  }

  let weather: WeatherContext;
  try {
    weather = await getWeatherContext(input.latitude, input.longitude, input.time);
  } catch (error) {
    console.error("Weather context unavailable", error);
    weather = {
      forecast: null,
      nasaPower: null,
      firms: { status: "unavailable", detections: [], checkedAt: new Date().toISOString() },
      simulated: false,
      lowConfidence: true,
      windUsed: "unavailable",
    };
  }
  const forecast = weather.forecast;
  const industryList = industries as { id: string; name: string; latitude: number; longitude: number }[];
  const candidates = forecast?.windDirectionDeg !== undefined && forecast.windSpeedKmh !== undefined
    ? rankUpwindCandidates(
        { latitude: input.latitude, longitude: input.longitude },
        forecast.windDirectionDeg,
        forecast.windSpeedKmh,
        industryList,
      )
    : { candidates: [], confidence: "low" as const };
  const existingCases = await listCases();
  const clusterReports = existingCases.map((item) => ({
      id: item.id,
      latitude: item.latitude,
      longitude: item.longitude,
      time: item.time,
    }));
  const cluster = findNearbyCluster(
    { latitude: input.latitude, longitude: input.longitude, time: input.time },
    clusterReports,
  );
  const authority = assignNearestAuthority({ latitude: input.latitude, longitude: input.longitude });
  const evidencePrompt = JSON.stringify({
    report: { text: input.text, place: extraction.place, time: input.time, language: input.language },
    extraction,
    weather,
    candidates: candidates.candidates.map((candidate) => ({
      name: candidate.name,
      probability: candidate.probability,
      distanceKm: candidate.distanceKm,
      label: "candidate zone only, not a finding",
    })),
    authority: authority?.name,
    cluster,
  });
  let summary = "SIMULATED: The resident reported an environmental observation. Weather and geographic context are model-based and uncertain; candidate zones are not findings. Independent review and corroborating evidence are required.";
  let evidenceSummarySimulated = true;
  try {
    const drafted = await summarizeEvidence(evidencePrompt);
    summary = drafted.summary;
    evidenceSummarySimulated = drafted.simulated;
  } catch (error) {
    console.error("Evidence summary failed; using labelled fixture", error);
  }
  const now = new Date().toISOString();
  const id = `KT-${randomUUID().slice(0, 8).toUpperCase()}`;
  let imageCloudinaryPublicId: string | undefined;
  let imageCloudinaryFormat: "jpg" | "png" | "webp" | undefined;
  if (input.imageDataUrl) {
    try {
      const uploaded = await uploadReportPhoto(input.imageDataUrl, id);
      imageCloudinaryPublicId = uploaded.publicId;
      imageCloudinaryFormat = uploaded.format;
    } catch (error) {
      console.error("Cloudinary report photo storage failed", error);
      return Response.json({ error: "The photo could not be stored securely. Please retry or try again later." }, { status: 502 });
    }
  }
  const record = {
    ...input,
    id,
    // Never persist photo bytes in Supabase JSONB; store only the Cloudinary asset reference.
    imageDataUrl: undefined,
    imageCloudinaryPublicId,
    imageCloudinaryFormat,
    title: input.text.slice(0, 90),
    place: `${input.latitude.toFixed(5)}, ${input.longitude.toFixed(5)}`,
    status: "new" as const,
    createdAt: now,
    // Real resident submissions are not demo data. Simulation has separate flags.
    isDemo: false,
    extraction,
    extractionSimulated,
    evidenceSummary: summary,
    evidenceSummarySimulated,
    weather,
    candidates: candidates.candidates,
    candidateConfidence: weather.lowConfidence ? "low" as const : candidates.confidence,
    authority,
    cluster,
    verification: [
      { item: "Report and photo (if provided) are consistent", checked: false },
      { item: "Location is plausible and time is coherent", checked: false },
      { item: "Weather context and any source disagreement reviewed", checked: false },
      { item: "Duplicate and nearby repeat reports checked", checked: false },
    ],
    timeline: [{ status: "new", at: now, note: "Report received; human verification required." }],
  } satisfies CaseRecord;
  const saved = await saveCase(record);
  return Response.json({ status: "created", case: { id: saved.id } }, { status: 201 });
}

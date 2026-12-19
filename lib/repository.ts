import { randomUUID } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import seedReports from "@/data/seed_reports.json";
import industries from "@/data/industries.demo.json";
import { assignNearestAuthority } from "@/lib/authority";
import { findNearbyCluster } from "@/lib/cluster";
import type { CaseRecord, Extraction, ReportInput, WeatherContext } from "@/lib/models";
import { rankUpwindCandidates } from "@/lib/upwind";

const casesPath = path.join(process.cwd(), "data", "cases.json");
const tempPath = path.join(process.cwd(), "data", "cases.tmp.json");

const fixtureWeather: WeatherContext = {
  forecast: {
    windSpeedKmh: 8,
    windDirectionDeg: 315,
    temperatureC: 25,
    humidityPct: 62,
    observedAt: "2026-12-19T09:00:00+05:45",
    source: "SIMULATED Open-Meteo fixture",
    simulated: true,
  },
  nasaPower: {
    windSpeedKmh: 5.4,
    windDirectionDeg: 300,
    precipitationMm: 0,
    observedAt: "2026-12-17",
    source: "SIMULATED NASA POWER fixture (coarse-grid context)",
    simulated: true,
  },
  simulated: true,
  lowConfidence: true,
  windUsed: "SIMULATED",
};

function demoExtraction(seed: (typeof seedReports)[number]): Extraction {
  const category = seed.category as Extraction["source_category"];
  return {
    time: seed.time,
    place: seed.place,
    symptoms: [seed.text.replace(/^DEMO:\s*/, "")],
    plume_color: category === "smoke" ? "not specified" : null,
    plume_height_estimate: null,
    source_category: category,
    missing_fields: [],
    confidence: 0.35,
    language: "English",
  };
}

function seedCases(): CaseRecord[] {
  const now = new Date().toISOString();
  const typedIndustries = industries as { id: string; name: string; latitude: number; longitude: number }[];
  const seed = seedReports as {
    id: string; title: string; text: string; latitude: number; longitude: number;
    place: string; time: string; category: string;
  }[];
  return seed.map((item, index) => {
    const extraction = demoExtraction(item);
    const upwind = rankUpwindCandidates(
      { latitude: item.latitude, longitude: item.longitude },
      315,
      8,
      typedIndustries,
    );
    return {
      id: item.id,
      title: item.title,
      text: item.text,
      latitude: item.latitude,
      longitude: item.longitude,
      place: item.place,
      time: item.time,
      language: "English",
      status: index === 1 ? "notice drafted" : index === 2 ? "verified" : "new",
      createdAt: now,
      isDemo: true,
      extraction,
      extractionSimulated: true,
      evidenceSummary: "DEMO: Simulated report for workflow demonstration only; no independent verification or field measurements are available.",
      evidenceSummarySimulated: true,
      weather: fixtureWeather,
      candidates: upwind.candidates,
      candidateConfidence: "low",
      authority: assignNearestAuthority({ latitude: item.latitude, longitude: item.longitude }),
      cluster: findNearbyCluster(
        { latitude: item.latitude, longitude: item.longitude, time: item.time },
        seed.map((report) => ({ id: report.id, latitude: report.latitude, longitude: report.longitude, time: report.time })),
        item.id,
      ),
      verification: [
        { item: "Observation details reviewed", checked: false },
        { item: "Location and time independently checked", checked: false },
        { item: "Supporting evidence reviewed", checked: false },
      ],
      timeline: [{ status: "new", at: item.time, note: "DEMO seed report" }],
    } satisfies CaseRecord;
  });
}

let writeQueue = Promise.resolve();

async function readCases(): Promise<CaseRecord[]> {
  try {
    const content = await readFile(casesPath, "utf8");
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) throw new Error("Stored case data must be an array.");
    return parsed as CaseRecord[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return seedCases();
  }
}

async function writeCases(records: CaseRecord[]): Promise<void> {
  const operation = writeQueue.then(async () => {
    await writeFile(tempPath, JSON.stringify(records, null, 2), "utf8");
    await rename(tempPath, casesPath);
  });
  writeQueue = operation.catch(() => undefined);
  await operation;
}

export async function listCases(): Promise<CaseRecord[]> {
  return readCases();
}

export async function getCase(id: string): Promise<CaseRecord | null> {
  const records = await readCases();
  return records.find((item) => item.id === id) ?? null;
}

export async function saveCase(input: Omit<CaseRecord, "id"> & { id?: string }): Promise<CaseRecord> {
  const records = await readCases();
  const record: CaseRecord = { ...input, id: input.id ?? `KT-${randomUUID().slice(0, 8).toUpperCase()}` };
  await writeCases([record, ...records.filter((item) => item.id !== record.id)]);
  return record;
}

export async function updateCase(
  id: string,
  updater: (record: CaseRecord) => CaseRecord,
): Promise<CaseRecord | null> {
  const records = await readCases();
  const index = records.findIndex((item) => item.id === id);
  if (index < 0) return null;
  const updated = updater(records[index]);
  records[index] = updated;
  await writeCases(records);
  return updated;
}

export function makeFallbackExtraction(input: ReportInput): Extraction {
  const fullText = input.text.toLowerCase();
  const category: Extraction["source_category"] = /smoke|धुवाँ|धुँवा/.test(fullText)
    ? "smoke"
    : /dust|धुलो/.test(fullText)
      ? "dust"
      : /odou?r|smell|गन्ध|गंध/.test(fullText)
        ? "odour"
        : /water|पानी|पानि/.test(fullText)
          ? "water_discolouration"
          : /burn|dump|जल|फोहोर/.test(fullText)
            ? "dumping_burning"
            : "unclear";
  return {
    time: input.time,
    place: `${input.latitude.toFixed(4)}, ${input.longitude.toFixed(4)}`,
    symptoms: [input.text],
    plume_color: null,
    plume_height_estimate: null,
    source_category: category,
    missing_fields: [],
    confidence: 0.3,
    language: input.language,
  };
}

export const demoWeatherContext = fixtureWeather;

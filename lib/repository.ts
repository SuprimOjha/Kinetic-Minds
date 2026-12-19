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
const tableName = "kinetic_cases";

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

function supabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  // Prefer the current Supabase secret key; retain support for legacy service_role JWTs.
  const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key, isLegacyJwt: key.startsWith("eyJ") };
}

export function isSupabaseConfigured(): boolean {
  return supabaseConfig() !== null;
}

function requireStorageConfiguration() {
  if (process.env.NETLIFY === "true" && !supabaseConfig()) {
    throw new Error("Supabase storage is required on Netlify. Configure SUPABASE_URL and SUPABASE_SECRET_KEY.");
  }
}

export async function supabaseRequest<T>(pathAndQuery: string, init?: RequestInit): Promise<T> {
  const config = supabaseConfig();
  if (!config) throw new Error("Supabase is not configured.");
  const headers: Record<string, string> = {
    apikey: config.key,
    "Content-Type": "application/json",
    ...Object.fromEntries(new Headers(init?.headers).entries()),
  };
  // New sb_secret_ keys are API keys, not JWTs: send them as apikey only.
  // Legacy service_role keys are JWTs and continue to work as Bearer tokens.
  if (config.isLegacyJwt) headers.Authorization = `Bearer ${config.key}`;

  const response = await fetch(`${config.url}/rest/v1/${pathAndQuery}`, {
    ...init,
    cache: "no-store",
    headers,
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Supabase request failed (${response.status}): ${body.slice(0, 500)}`);
  }
  return (body ? JSON.parse(body) : null) as T;
}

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
    const status: CaseRecord["status"] = index < 12
      ? "new"
      : index < 16
        ? "verified"
        : index < 20
          ? "notice drafted"
          : index < 22
            ? "approved"
            : "rejected";
    const reviewed = status !== "new";
    const approvedAt = status === "approved" ? now : undefined;
    const notice = status === "notice drafted" || status === "approved"
      ? {
          nepali: "श्रीमान् सम्बन्धित अधिकारीज्यू, यस DEMO निवेदनसँग संलग्न वातावरणीय अवलोकनलाई समीक्षा गरिदिनुहुन अनुरोध गर्दछौँ। यो उदाहरणीय विवरण हो र कुनै व्यक्ति वा उद्योगमाथि निष्कर्ष जनाउँदैन। आवश्यक ठानेमा निरीक्षण वा परीक्षण गरी उपयुक्त कदमबारे जानकारी दिनुहुन अनुरोध छ।",
          english: "DEMO NOTICE: Please review this illustrative community environmental observation. It is not a finding about any person or industry. If appropriate, consider an inspection or testing and advise on next steps.",
          status: status === "approved" ? "approved" as const : "draft" as const,
          ...(status === "approved" ? { approver: "Demo Officer", approvedAt } : {}),
        }
      : undefined;
    const timeline: CaseRecord["timeline"] = [
      { status: "new", at: item.time, note: "DEMO seed report; illustrative data only." },
    ];
    if (status !== "new") {
      timeline.push({
        status,
        at: now,
        note: status === "verified"
          ? "DEMO: Example human verification state; not a real investigation."
          : status === "notice drafted"
            ? "DEMO: Example neutral notice draft; not sent."
            : status === "approved"
              ? "DEMO: Example officer approval state; not sent."
              : "DEMO: Example rejection state for workflow demonstration.",
      });
    }
    return {
      id: item.id,
      title: item.title,
      text: item.text,
      latitude: item.latitude,
      longitude: item.longitude,
      place: item.place,
      time: item.time,
      language: "English",
      status,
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
        { item: "Report and photo (if provided) are consistent", checked: reviewed },
        { item: "Location is plausible and time is coherent", checked: reviewed },
        { item: "Weather context and any source disagreement reviewed", checked: reviewed },
        { item: "Duplicate and nearby repeat reports checked", checked: reviewed },
      ],
      ...(status === "rejected" ? { verificationNote: "DEMO: Example rejection reason; no real case was reviewed." } : {}),
      ...(notice ? { notice } : {}),
      timeline,
    } satisfies CaseRecord;
  });
}

function toDatabaseRow(record: CaseRecord) {
  return {
    id: record.id,
    title: record.title,
    status: record.status,
    latitude: record.latitude,
    longitude: record.longitude,
    observed_at: record.time,
    created_at: record.createdAt,
    is_demo: record.isDemo,
    record,
  };
}

async function upsertSupabaseCase(record: CaseRecord): Promise<CaseRecord> {
  const rows = await supabaseRequest<{ record: CaseRecord }[]>(
    `${tableName}?on_conflict=id`,
    {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify(toDatabaseRow(record)),
    },
  );
  if (!rows?.[0]?.record) throw new Error("Supabase saved the case but returned no record.");
  return rows[0].record;
}

let writeQueue = Promise.resolve();

async function readLocalCases(): Promise<CaseRecord[]> {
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

async function writeLocalCases(records: CaseRecord[]): Promise<void> {
  const operation = writeQueue.then(async () => {
    await writeFile(tempPath, JSON.stringify(records, null, 2), "utf8");
    await rename(tempPath, casesPath);
  });
  writeQueue = operation.catch(() => undefined);
  await operation;
}

export async function listCases(): Promise<CaseRecord[]> {
  const config = supabaseConfig();
  if (config) {
    const rows = await supabaseRequest<{ record: CaseRecord }[]>(
      `${tableName}?select=record&order=created_at.desc`,
    );
    if (rows.length > 0) return rows.map((row) => row.record);

    // Seed the existing demonstration cases once so the first connected deployment
    // keeps the current demo experience while clearly retaining their DEMO labels.
    const seeds = seedCases();
    await supabaseRequest<unknown>(
      `${tableName}?on_conflict=id`,
      {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: JSON.stringify(seeds.map(toDatabaseRow)),
      },
    );
    return seeds;
  }

  requireStorageConfiguration();
  return readLocalCases();
}

export async function getCase(id: string): Promise<CaseRecord | null> {
  const config = supabaseConfig();
  if (config) {
    const query = new URLSearchParams({ select: "record", id: `eq.${id}`, limit: "1" });
    const rows = await supabaseRequest<{ record: CaseRecord }[]>(`${tableName}?${query.toString()}`);
    return rows[0]?.record ?? null;
  }

  requireStorageConfiguration();
  const records = await readLocalCases();
  return records.find((item) => item.id === id) ?? null;
}

export async function saveCase(input: Omit<CaseRecord, "id"> & { id?: string }): Promise<CaseRecord> {
  const record: CaseRecord = { ...input, id: input.id ?? `KT-${randomUUID().slice(0, 8).toUpperCase()}` };
  if (supabaseConfig()) return upsertSupabaseCase(record);

  requireStorageConfiguration();
  const records = await readLocalCases();
  await writeLocalCases([record, ...records.filter((item) => item.id !== record.id)]);
  return record;
}

export async function updateCase(
  id: string,
  updater: (record: CaseRecord) => CaseRecord,
): Promise<CaseRecord | null> {
  const current = await getCase(id);
  if (!current) return null;
  const updated = updater(current);
  if (supabaseConfig()) return upsertSupabaseCase(updated);

  requireStorageConfiguration();
  const records = await readLocalCases();
  const index = records.findIndex((item) => item.id === id);
  if (index < 0) return null;
  records[index] = updated;
  await writeLocalCases(records);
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
export async function resetDemoCases(): Promise<number> {
  const config = supabaseConfig();
  if (config) {
    const deleted = await supabaseRequest<{ id: string }[]>(
      `${tableName}?is_demo=eq.true&select=id`,
      { method: "DELETE", headers: { Prefer: "return=representation" } },
    );
    return deleted?.length ?? 0;
  }

  requireStorageConfiguration();
  const records = await readLocalCases();
  const retained = records.filter((record) => !record.isDemo);
  await writeLocalCases(retained);
  return records.length - retained.length;
}

export async function seedDemoCases(): Promise<number> {
  const seeds = seedCases();
  if (supabaseConfig()) {
    const inserted = await supabaseRequest<{ id: string }[]>(
      `${tableName}?on_conflict=id`,
      {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
        body: JSON.stringify(seeds.map(toDatabaseRow)),
      },
    );
    return inserted?.length ?? 0;
  }

  requireStorageConfiguration();
  const existing = await readLocalCases();
  const existingIds = new Set(existing.map((record) => record.id));
  const missing = seeds.filter((record) => !existingIds.has(record.id));
  if (missing.length > 0) await writeLocalCases([...missing, ...existing]);
  return missing.length;
}

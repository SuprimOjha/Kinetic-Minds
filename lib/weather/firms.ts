import type { FirmsDetection, FirmsSummary } from "@/lib/models";

const source = "VIIRS_SNPP_NRT";
const radiusKm = 10;

function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const radians = (value: number) => value * Math.PI / 180;
  const dLat = radians(bLat - aLat);
  const dLon = radians(bLon - aLon);
  const value = Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(aLat)) * Math.cos(radians(bLat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && line[index + 1] === '"' && quoted) {
      field += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      fields.push(field);
      field = "";
    } else {
      field += char;
    }
  }
  fields.push(field);
  return fields;
}

export function parseFirmsCsv(
  csv: string,
  center: { latitude: number; longitude: number },
  reportTime: string,
): FirmsDetection[] {
  const anchor = Date.parse(reportTime);
  if (!Number.isFinite(anchor)) throw new Error("Invalid report time for FIRMS lookup.");
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((value) => value.trim().toLowerCase());
  const index = (name: string) => headers.indexOf(name);
  const required = ["latitude", "longitude", "acq_date", "acq_time", "confidence", "satellite"];
  if (required.some((name) => index(name) < 0)) throw new Error("NASA FIRMS response is missing required columns.");

  const results: FirmsDetection[] = [];
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const values = parseCsvLine(line);
    const latitude = Number(values[index("latitude")]);
    const longitude = Number(values[index("longitude")]);
    const date = values[index("acq_date")];
    const time = values[index("acq_time")].padStart(4, "0");
    const acquiredAt = Date.parse(`${date}T${time.slice(0, 2)}:${time.slice(2, 4)}:00Z`);
    if (![latitude, longitude, acquiredAt].every(Number.isFinite)) continue;
    const age = anchor - acquiredAt;
    if (age < 0 || age > 24 * 60 * 60 * 1000) continue;
    const distance = distanceKm(center.latitude, center.longitude, latitude, longitude);
    if (distance > radiusKm) continue;
    const frpIndex = index("frp");
    const frp = frpIndex >= 0 ? Number(values[frpIndex]) : Number.NaN;
    results.push({
      latitude,
      longitude,
      acquiredAt: new Date(acquiredAt).toISOString(),
      confidence: values[index("confidence")] || "unknown",
      satellite: values[index("satellite")] || "unknown",
      distanceKm: Math.round(distance * 10) / 10,
      ...(Number.isFinite(frp) ? { fireRadiativePower: frp } : {}),
    });
  }
  return results.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 20);
}

export async function getFirmsDetections(
  latitude: number,
  longitude: number,
  reportTime: string,
): Promise<FirmsSummary> {
  const checkedAt = new Date().toISOString();
  const mapKey = process.env.NASA_FIRMS_MAP_KEY?.trim();
  if (!mapKey) return { status: "not_configured", detections: [], checkedAt };

  const latDelta = radiusKm / 111;
  const lonDelta = radiusKm / (111 * Math.max(0.2, Math.cos(latitude * Math.PI / 180)));
  const west = longitude - lonDelta;
  const east = longitude + lonDelta;
  const south = latitude - latDelta;
  const north = latitude + latDelta;
  const area = [west, south, east, north].map((value) => value.toFixed(4)).join(",");
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(mapKey)}/${source}/${area}/2`;
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(12_000),
      next: { revalidate: 1800 },
    });
    if (!response.ok) throw new Error(`NASA FIRMS request failed (${response.status}).`);
    const csv = await response.text();
    if (/^error|invalid map key|invalid source/i.test(csv.trim())) {
      throw new Error("NASA FIRMS rejected the configured request.");
    }
    const detections = parseFirmsCsv(csv, { latitude, longitude }, reportTime);
    return {
      status: detections.length ? "detections" : "no_detections",
      detections,
      checkedAt,
    };
  } catch (error) {
    console.error("NASA FIRMS lookup unavailable", error instanceof Error ? error.message : "Unknown error");
    return { status: "unavailable", detections: [], checkedAt };
  }
}

import type { Candidate } from "./models";

export type Point = { latitude: number; longitude: number };
export type IndustryPoint = Point & { id: string; name: string };
export type UpwindResult = {
  candidates: Candidate[];
  confidence: "low" | "medium" | "high";
  windFromDeg: number;
  windSpeedKmh: number;
};

const radians = (degrees: number) => degrees * Math.PI / 180;
const degrees = (radiansValue: number) => radiansValue * 180 / Math.PI;

export function distanceKm(from: Point, to: Point): number {
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearingDegrees(from: Point, to: Point): number {
  const lat1 = radians(from.latitude);
  const lat2 = radians(to.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (degrees(Math.atan2(y, x)) + 360) % 360;
}

export function angularDifference(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

export function rankUpwindCandidates(
  report: Point,
  windFromDeg: number,
  windSpeedKmh: number,
  industries: IndustryPoint[],
): UpwindResult {
  const eligible = industries.map((industry) => {
    const bearingDeg = bearingDegrees(report, industry);
    const km = distanceKm(report, industry);
    const angleDelta = angularDifference(bearingDeg, windFromDeg);
    const angularFactor = Math.max(0, 1 - angleDelta / 35);
    const distanceFactor = Math.exp(-km / 18);
    const speedFactor = Math.min(1, Math.max(0, windSpeedKmh) / 8);
    return { industry, bearingDeg, km, raw: angleDelta <= 35 ? angularFactor * distanceFactor * speedFactor : 0 };
  }).filter((candidate) => candidate.raw > 0);

  const total = eligible.reduce((sum, item) => sum + item.raw, 0);
  const candidates: Candidate[] = total === 0 ? [] : eligible
    .map(({ industry, bearingDeg, km, raw }) => ({
      industryId: industry.id,
      name: industry.name,
      latitude: industry.latitude,
      longitude: industry.longitude,
      bearingDeg: Math.round(bearingDeg),
      distanceKm: Math.round(km * 10) / 10,
      probability: raw / total,
    }))
    .sort((a, b) => b.probability - a.probability);

  const confidence = windSpeedKmh < 5 || candidates.length === 0
    ? "low"
    : windSpeedKmh < 15 || candidates.length < 2
      ? "medium"
      : "high";
  return { candidates, confidence, windFromDeg, windSpeedKmh };
}

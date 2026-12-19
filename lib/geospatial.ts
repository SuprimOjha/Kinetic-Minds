export type Coordinates = { latitude: number; longitude: number };
export type CandidateZone = Coordinates & {
  id: string;
  name: string;
  classification: "candidate source zone";
  distanceKm: number;
  score: number;
  isDemo: true;
};

const toRadians = (degrees: number) => degrees * Math.PI / 180;

export function haversineDistance(a: Coordinates, b: Coordinates): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

export function rankCandidateZones(origin: Coordinates, zones: Coordinates[]): CandidateZone[] {
  return zones
    .map((zone, index) => {
      const distanceKm = haversineDistance(origin, zone);
      const proximityScore = Math.max(0, 100 - distanceKm * 5);
      return {
        id: `CZ-DEMO-${index + 1}`,
        name: `Illustrative zone ${index + 1}`,
        classification: "candidate source zone" as const,
        distanceKm: Math.round(distanceKm * 10) / 10,
        score: Math.round(proximityScore),
        latitude: zone.latitude,
        longitude: zone.longitude,
        isDemo: true as const,
      };
    })
    .sort((a, b) => b.score - a.score);
}

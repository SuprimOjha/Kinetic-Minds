import authorities from "@/data/authorities.json";
import { distanceKm, type Point } from "@/lib/upwind";
import type { Authority } from "@/lib/models";

export function assignNearestAuthority(point: Point): Authority | null {
  const entries = authorities as Authority[];
  if (entries.length === 0) return null;
  const nearest = entries
    .map((authority) => ({
      authority,
      distance: distanceKm(point, authority),
    }))
    .sort((a, b) => a.distance - b.distance)[0];
  return { ...nearest.authority, scope: `${nearest.authority.scope} (approximate municipality-centroid match)` };
}

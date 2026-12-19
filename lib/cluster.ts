import type { ClusterSummary } from "@/lib/models";
import { distanceKm, type Point } from "@/lib/upwind";

export type TimedReport = Point & { id: string; time: string };

export function findNearbyCluster(
  origin: Point & { time: string },
  reports: TimedReport[],
  excludeId?: string,
): ClusterSummary {
  const originTime = Date.parse(origin.time);
  if (!Number.isFinite(originTime)) {
    return { count: 0, windowHours: 6, isHotspot: false, nearbyReportIds: [], simulated: false };
  }
  const nearby = reports.filter((report) => {
    if (report.id === excludeId) return false;
    const reportTime = Date.parse(report.time);
    return Number.isFinite(reportTime) &&
      Math.abs(reportTime - originTime) <= 6 * 60 * 60 * 1000 &&
      distanceKm(origin, report) <= 0.5;
  });
  return {
    count: nearby.length + 1,
    windowHours: 6,
    isHotspot: nearby.length >= 2,
    nearbyReportIds: nearby.map((report) => report.id),
    simulated: nearby.some((report) => report.id.startsWith("KT-DEMO")),
  };
}

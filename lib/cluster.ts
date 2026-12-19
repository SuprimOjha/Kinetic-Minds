import type { ClusterSummary } from "@/lib/models";
import type { Point } from "@/lib/upwind";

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
  const cellSizeLat = 0.5 / 111.32;
  const cellSizeLon = 0.5 / (111.32 * Math.cos(origin.latitude * Math.PI / 180));
  const cell = (point: Point) =>
    `${Math.floor(point.latitude / cellSizeLat)}:${Math.floor(point.longitude / cellSizeLon)}`;
  const originCell = cell(origin);
  const nearby = reports.filter((report) => {
    if (report.id === excludeId) return false;
    const reportTime = Date.parse(report.time);
    return Number.isFinite(reportTime) &&
      Math.abs(reportTime - originTime) <= 6 * 60 * 60 * 1000 &&
      cell(report) === originCell;
  });
  return {
    count: nearby.length + 1,
    windowHours: 6,
    isHotspot: nearby.length >= 2,
    nearbyReportIds: nearby.map((report) => report.id),
    simulated: nearby.some((report) => report.id.startsWith("KT-DEMO")),
  };
}

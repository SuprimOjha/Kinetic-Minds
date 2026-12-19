import type { CommunityReport } from "./models";
import { demoReports } from "./demo-data";

export const REPORTS_STORAGE_KEY = "kinetic-trace-reports";

export function loadReports(): CommunityReport[] {
  if (typeof window === "undefined") return demoReports;
  const raw = window.localStorage.getItem(REPORTS_STORAGE_KEY);
  if (!raw) return demoReports;
  try {
    const stored = JSON.parse(raw) as CommunityReport[];
    return [...demoReports, ...stored];
  } catch {
    return demoReports;
  }
}

export function saveReport(report: CommunityReport): CommunityReport[] {
  if (typeof window === "undefined") return demoReports;
  const raw = window.localStorage.getItem(REPORTS_STORAGE_KEY);
  const stored: CommunityReport[] = raw ? JSON.parse(raw) as CommunityReport[] : [];
  const next = [report, ...stored];
  window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(next));
  return [report, ...demoReports];
}

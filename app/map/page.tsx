"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import PageShell from "@/components/PageShell";
import type { CaseRecord } from "@/lib/models";

const EnvironmentalMap = dynamic(() => import("@/components/EnvironmentalMap"), {
  ssr: false,
  loading: () => <div className="map-container animate-pulse bg-slate-100" aria-label="Loading map" />,
});

export default function MapPage() {
  const [reports, setReports] = useState<CaseRecord[]>([]);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/cases", { signal: controller.signal, cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load map reports.");
      const data = await response.json() as { cases: CaseRecord[] };
      setReports(data.cases);
    }).catch((reason: unknown) => {
      if (reason instanceof Error && reason.name !== "AbortError") setError("Reports could not be loaded. Please retry.");
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => {
    const cutoff = now === null ? null : dateRange === "7d" ? now - 7 * 24 * 60 * 60 * 1000
      : dateRange === "30d" ? now - 30 * 24 * 60 * 60 * 1000
        : null;
    return reports.filter((report) => category === "all" || report.extraction.source_category === category)
      .filter((report) => status === "all" || report.status === status)
      .filter((report) => cutoff === null || new Date(report.time).getTime() >= cutoff);
  }, [reports, category, status, dateRange, now]);

  return (
    <PageShell title="Environmental map" subtitle="Sunsari–Morang · reports, repeat hotspots, and placeholder candidate zones">
      <section className="panel">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="type-tagline text-slate-900">Community observations</h2><p className="mt-1 type-caption text-slate-500">Tap a report for its summary. Demo source zones are placeholders, not actual factory locations.</p></div>
          <span className="demo-badge">DEMO DATA</span>
        </div>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <label className="field"><span>Source category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option><option value="smoke">Smoke</option><option value="dust">Dust</option><option value="odour">Odour</option><option value="water_discolouration">Water discolouration</option><option value="dumping_burning">Dumping / burning</option><option value="unclear">Unclear</option></select></label>
          <label className="field"><span>Case status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="new">New</option><option value="verified">Verified</option><option value="notice drafted">Notice drafted</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
          <label className="field"><span>Date range</span><select value={dateRange} onChange={(event) => setDateRange(event.target.value)}><option value="all">All dates</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option></select></label>
        </div>
        <p className="mb-3 type-caption text-slate-500">Showing {filtered.length} of {reports.length} reports.</p>
        {error && <p role="alert" className="mb-3 type-body text-red-700">{error}</p>}
        {!error && reports.length === 0 && <div className="mb-3 h-10 animate-pulse rounded-lg bg-slate-100" aria-label="Loading reports" />}
        {reports.length > 0 && filtered.length === 0 && <p className="mb-3 rounded-lg bg-slate-50 p-4 type-body text-slate-600">No reports match these filters. Try a wider date range or another category.</p>}
        <EnvironmentalMap reports={filtered} />
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 type-caption text-slate-600">
          <span><i className="legend-dot bg-red-600" /> Smoke</span><span><i className="legend-dot bg-amber-600" /> Dust</span><span><i className="legend-dot bg-purple-600" /> Odour</span><span><i className="legend-dot bg-blue-600" /> Water</span><span><i className="legend-dot bg-teal-700" /> Demo candidate zone</span>
        </div>
        <p className="mt-4 type-micro-legal leading-4 text-slate-400">OpenStreetMap tiles © OpenStreetMap contributors. Public map coordinates are rounded and approximate. Map matches must be independently checked.</p>
      </section>
    </PageShell>
  );
}

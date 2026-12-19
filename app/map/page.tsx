"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import PageShell from "@/components/PageShell";
import type { CaseRecord } from "@/lib/models";

const EnvironmentalMap = dynamic(() => import("@/components/EnvironmentalMap"), {
  ssr: false,
  loading: () => (
    <div className="map-container flex items-center justify-center bg-[#f5f5f7] type-caption text-[#7a7a7a]">
      Loading map…
    </div>
  ),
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
    fetch("/api/cases", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load map reports.");
        const data = (await response.json()) as { cases: CaseRecord[] };
        setReports(data.cases);
      })
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== "AbortError") {
          setError("Reports could not be loaded. Please retry.");
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => {
    const cutoff =
      now === null
        ? null
        : dateRange === "7d"
          ? now - 7 * 24 * 60 * 60 * 1000
          : dateRange === "30d"
            ? now - 30 * 24 * 60 * 60 * 1000
            : null;
    return reports
      .filter((report) => category === "all" || report.extraction.source_category === category)
      .filter((report) => status === "all" || report.status === status)
      .filter((report) => cutoff === null || new Date(report.time).getTime() >= cutoff);
  }, [reports, category, status, dateRange, now]);

  return (
    <PageShell
      title="Environmental map"
      subtitle="Sunsari–Morang reports, repeat clusters, and candidate zones"
    >
      <section className="utility-card">
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <label className="field">
            <span>Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All categories</option>
              <option value="smoke">Smoke</option>
              <option value="dust">Dust</option>
              <option value="odour">Odour</option>
              <option value="water_discolouration">Water discolouration</option>
              <option value="dumping_burning">Dumping / burning</option>
              <option value="unclear">Unclear</option>
            </select>
          </label>
          <label className="field">
            <span>Status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              <option value="new">New</option>
              <option value="verified">Verified</option>
              <option value="notice drafted">Notice drafted</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <label className="field">
            <span>Date range</span>
            <select value={dateRange} onChange={(event) => setDateRange(event.target.value)}>
              <option value="all">All dates</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </label>
        </div>

        <p className="mb-4 type-caption numeric-link text-[#7a7a7a]">
          {filtered.length} of {reports.length} reports
        </p>

        {error && (
          <p role="alert" className="mb-4 type-body text-red-700">
            {error}
          </p>
        )}

        <div className="product-image-frame overflow-hidden">
          <EnvironmentalMap reports={filtered} />
        </div>

        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 type-caption text-[#333333]">
          <span>
            <i className="legend-dot bg-red-600" />
            Smoke
          </span>
          <span>
            <i className="legend-dot bg-amber-600" />
            Dust
          </span>
          <span>
            <i className="legend-dot bg-purple-600" />
            Odour
          </span>
          <span>
            <i className="legend-dot bg-[#0066cc]" />
            Water
          </span>
          <span>
            <i className="legend-dot bg-[#1d1d1f]" />
            Candidate zone
          </span>
        </div>
      </section>
    </PageShell>
  );
}

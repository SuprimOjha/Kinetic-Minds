"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import type { CaseRecord } from "@/lib/models";

const EnvironmentalMap = dynamic(() => import("@/components/EnvironmentalMap"), {
  ssr: false,
  loading: () => <div className="map-container flex items-center justify-center type-caption text-slate-500">Loading interactive map…</div>,
});

export default function MapPage() {
  const [reports, setReports] = useState<CaseRecord[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/cases").then(async (response) => {
      if (!response.ok) throw new Error("Could not load map reports.");
      const data = await response.json() as { cases: CaseRecord[] };
      setReports(data.cases);
    }).catch(() => setError("Reports could not be loaded. Please retry."));
  }, []);

  return (
    <PageShell title="Environmental map" subtitle="Sunsari–Morang · reports, repeat hotspots, and placeholder candidate zones">
      <section className="panel">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="type-tagline text-slate-900">Community observations</h2><p className="mt-1 type-caption text-slate-500">Tap a report for its summary. Demo source zones are placeholders, not actual factory locations.</p></div>
          <span className="demo-badge">DEMO DATA</span>
        </div>
        {error && <p role="alert" className="mb-3 type-body text-red-700">{error}</p>}
        <EnvironmentalMap reports={reports} />
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 type-caption text-slate-600">
          <span><i className="legend-dot bg-red-600" /> Smoke</span><span><i className="legend-dot bg-amber-600" /> Dust</span><span><i className="legend-dot bg-purple-600" /> Odour</span><span><i className="legend-dot bg-blue-600" /> Water</span><span><i className="legend-dot bg-teal-700" /> Demo candidate zone</span>
        </div>
        <p className="mt-4 type-micro-legal leading-4 text-slate-400">OpenStreetMap tiles © OpenStreetMap contributors. Map coordinates are approximate and must be independently checked.</p>
      </section>
    </PageShell>
  );
}

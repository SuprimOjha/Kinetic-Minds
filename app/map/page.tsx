"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { demoReports } from "@/lib/demo-data";
import type { CommunityReport } from "@/lib/models";
import { loadReports } from "@/lib/storage";

const EnvironmentalMap = dynamic(() => import("@/components/EnvironmentalMap"), { ssr: false });

export default function MapPage() {
  const [reports, setReports] = useState<CommunityReport[]>(demoReports);
  useEffect(() => setReports(loadReports()), []);
  return (
    <PageShell title="Environmental map" subtitle="Community observations and clearly marked candidate zones">
      <section className="panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-semibold text-slate-900">Sunsari–Morang investigation view</h2><p className="mt-1 text-xs text-slate-500">Map locations are approximate; demo coordinates are not verified evidence.</p></div>
          <span className="demo-badge">DEMO LOCATIONS</span>
        </div>
        <EnvironmentalMap reports={reports} />
        <div className="mt-4 grid gap-2 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-5">
          <span><i className="legend-dot bg-orange-500" /> Air</span><span><i className="legend-dot bg-blue-500" /> Water</span><span><i className="legend-dot bg-purple-500" /> Noise</span><span><i className="legend-dot bg-amber-700" /> Waste</span><span><i className="legend-dot bg-slate-500" /> Other</span>
        </div>
      </section>
    </PageShell>
  );
}

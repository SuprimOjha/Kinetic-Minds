"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { CaseRecord } from "@/lib/models";

export default function ReportFeed() {
  const [reports, setReports] = useState<CaseRecord[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/cases").then(async (response) => {
      if (!response.ok) throw new Error("Could not load reports.");
      const data = await response.json() as { cases: CaseRecord[] };
      setReports(data.cases.slice(0, 5));
    }).catch(() => setError("Recent reports are temporarily unavailable."));
  }, []);

  if (error) return <p className="py-4 type-body text-slate-500">{error}</p>;
  if (reports.length === 0) return <p className="py-4 type-body text-slate-500">Loading demonstration reports…</p>;

  return (
    <div className="divide-y divide-slate-100">
      {reports.map((report) => <Link href={`/cases/${report.id}`} key={report.id} className="flex min-h-16 flex-col gap-3 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><span className="type-caption-strong text-emerald-700">{report.id}</span>{report.isDemo && <span className="demo-badge">DEMO DATA</span>}<span className="category-pill">{report.extraction.source_category.replaceAll("_", " ")}</span></div>
          <h3 className="mt-2 type-body-strong text-slate-900">{report.title}</h3>
          <div className="mt-2 flex flex-wrap gap-3 type-caption text-slate-500"><span className="flex items-center gap-1"><MapPin size={13} />{report.place}</span></div>
        </div>
        <span className="flex items-center justify-between gap-3 type-caption text-slate-600 sm:justify-end"><span className="rounded-full bg-slate-100 px-3 py-1.5 capitalize">{report.status}</span><ArrowUpRight size={17} className="text-slate-400" /></span>
      </Link>)}
    </div>
  );
}

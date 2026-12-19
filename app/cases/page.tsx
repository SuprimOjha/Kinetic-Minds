"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "@/components/icons";
import PageShell from "@/components/PageShell";
import type { CaseRecord } from "@/lib/models";

const filters = ["all", "new", "verified", "notice drafted", "approved", "rejected"];

export default function CasesPage() {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/cases").then(async (response) => {
      if (!response.ok) throw new Error("Could not load cases.");
      const data = await response.json() as { cases: CaseRecord[] };
      setCases(data.cases);
    }).catch(() => setError("Cases could not load. Refresh to try again."));
  }, []);

  const visible = cases.filter((item) =>
    (filter === "all" || item.status === filter) &&
    `${item.id} ${item.title} ${item.place}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <PageShell title="Case investigations" subtitle="Review submitted observations, evidence, and human-approved actions">
      <section className="panel">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="type-tagline text-slate-900">Case register</h2><p className="mt-1 type-caption text-slate-500">{cases.length} reports including explicitly labelled demonstration records</p></div>
          <label className="relative"><Search size={16} className="absolute left-3 top-3.5 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search cases" placeholder="Search reports" className="min-h-11 w-full rounded-lg border border-slate-200 pl-9 pr-3 type-caption sm:w-64" /></label>
        </div>
        <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Filter by case status">
          {filters.map((status) => <button key={status} role="tab" aria-selected={filter === status} onClick={() => setFilter(status)} className={`min-h-11 shrink-0 rounded-full border px-4 type-button-utility capitalize ${filter === status ? "border-emerald-700 bg-emerald-700 text-white" : "border-slate-200 text-slate-600"}`}>{status}</button>)}
        </div>
        {error && <p role="alert" className="mb-4 type-body text-red-700">{error}</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {visible.map((item) => <Link href={`/cases/${item.id}`} key={item.id} className="rounded-lg border border-slate-200 p-4 transition-colors hover:border-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700">
            <div className="flex flex-wrap items-center gap-2"><span className="type-caption-strong text-emerald-700">{item.id}</span>{item.isDemo && <span className="demo-badge">DEMO DATA</span>}{(item.weather.simulated || item.extractionSimulated) && <span className="simulated-badge">SIMULATED</span>}</div>
            <h3 className="mt-3 type-body-strong text-slate-900">{item.title}</h3>
            <p className="mt-1 line-clamp-2 type-body text-slate-500">{item.evidenceSummary}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 type-caption"><span className="text-slate-500">{item.place} · {item.extraction.source_category.replaceAll("_", " ")}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 type-caption text-slate-700">{item.status}</span></div>
            <span className="mt-4 inline-flex min-h-11 items-center gap-1 type-body text-emerald-700">Open case <ArrowUpRight size={15} /></span>
          </Link>)}
        </div>
        {visible.length === 0 && <p className="py-8 text-center type-body text-slate-500">No cases match these filters.</p>}
      </section>
    </PageShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "@/components/icons";
import PageShell from "@/components/PageShell";
import type { CaseRecord } from "@/lib/models";

const filters = ["all", "new", "verified", "notice drafted", "approved", "rejected"];

export default function CasesPage() {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/cases")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load cases.");
        const data = (await response.json()) as { cases: CaseRecord[] };
        setCases(data.cases);
      })
      .catch(() => setError("Cases could not load. Refresh to try again."));
  }, []);

  const visible = cases.filter(
    (item) =>
      (filter === "all" || item.status === filter) &&
      `${item.id} ${item.title} ${item.place}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  return (
    <PageShell
      title="Case register"
      subtitle="Review observations, evidence, and approved notices"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="type-caption numeric-link text-[#7a7a7a]">
          {visible.length} of {cases.length} cases
        </p>

        <label className="relative block sm:w-72">
          <Search
            size={14}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#7a7a7a]"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search cases"
            placeholder="Search cases"
            className="search-input !pl-10"
          />
        </label>
      </div>

      <div
        className="mb-8 flex gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Filter by case status"
      >
        {filters.map((status) => (
          <button
            key={status}
            role="tab"
            aria-selected={filter === status}
            onClick={() => setFilter(status)}
            className={`min-h-11 shrink-0 rounded-full px-4 type-caption capitalize transition-transform active:scale-95 ${
              filter === status
                ? "bg-[#0066cc] text-white"
                : "border border-[#e0e0e0] bg-white text-[#1d1d1f]"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mb-6 type-body text-red-700">
          {error}
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {visible.map((item) => (
          <Link
            href={`/cases/${item.id}`}
            key={item.id}
            className="utility-card flex flex-col justify-between transition-colors hover:border-[#0066cc]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="type-caption-strong numeric-link text-[#0066cc]">
                  {item.id}
                </span>
                <span className="rounded-full bg-[#f5f5f7] px-3 py-1 type-fine-print capitalize text-[#333333]">
                  {item.status}
                </span>
              </div>

              <h2 className="mt-3 type-body-strong text-[#1d1d1f]">
                {item.title}
              </h2>
              <p className="mt-2 line-clamp-2 type-body text-[#333333]">
                {item.evidenceSummary}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#f0f0f0] pt-4">
              <span className="type-caption text-[#7a7a7a]">
                {item.place} · {item.extraction.source_category.replaceAll("_", " ")}
              </span>
              <span className="inline-flex items-center gap-1 type-caption text-[#0066cc]">
                Open <ChevronRight size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {visible.length === 0 && (
        <p className="py-12 text-center type-body text-[#7a7a7a]">
          No cases match these filters.
        </p>
      )}
    </PageShell>
  );
}

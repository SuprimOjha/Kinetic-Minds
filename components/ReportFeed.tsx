"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "@/components/icons";
import type { CaseRecord } from "@/lib/models";

export default function ReportFeed() {
  const [reports, setReports] = useState<CaseRecord[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/cases")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load reports.");
        const data = (await response.json()) as { cases: CaseRecord[] };
        setReports(data.cases.slice(0, 5));
      })
      .catch(() => setError("Reports are temporarily unavailable."));
  }, []);

  if (error) return <p className="py-4 type-body text-[#7a7a7a]">{error}</p>;
  if (reports.length === 0) return <p className="py-4 type-body text-[#7a7a7a]">Loading reports…</p>;

  return (
    <div className="divide-y divide-[#e0e0e0]">
      {reports.map((report) => (
        <Link
          href={`/cases/${report.id}`}
          key={report.id}
          className="flex min-h-16 flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="type-caption-strong numeric-link text-[#0066cc]">
                {report.id}
              </span>
              <span className="category-pill">
                {report.extraction.source_category.replaceAll("_", " ")}
              </span>
            </div>
            <h3 className="mt-1.5 type-body-strong text-[#1d1d1f]">
              {report.title}
            </h3>
            <p className="mt-0.5 type-caption text-[#7a7a7a]">{report.place}</p>
          </div>

          <span className="flex items-center gap-2 type-caption text-[#333333]">
            <span className="rounded-full bg-[#f5f5f7] px-3 py-1 capitalize">
              {report.status}
            </span>
            <ChevronRight size={16} className="text-[#7a7a7a]" />
          </span>
        </Link>
      ))}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "@/components/icons";
import StatusChip from "@/components/StatusChip";
import { SkeletonRows } from "@/components/States";
import { useUiLanguage } from "@/lib/i18n";
import type { CaseRecord } from "@/lib/models";

export default function ReportFeed() {
  const { t } = useUiLanguage();
  const [reports, setReports] = useState<CaseRecord[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/cases")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load reports.");
        const data = (await response.json()) as { cases: CaseRecord[] };
        if (!active) return;
        setReports(data.cases.slice(0, 5));
        setFailed(false);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  if (failed) {
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-surface p-4"
      >
        <p className="type-body text-muted">Reports are temporarily unavailable.</p>
        <button
          type="button"
          className="pearl-button"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          {t("common_retry")}
        </button>
      </div>
    );
  }
  if (reports === null) return <SkeletonRows rows={4} />;

  return (
    <div className="divide-y divide-hairline">
      {reports.map((report) => (
        <Link
          href={`/cases/${report.id}`}
          key={report.id}
          className="flex min-h-16 flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="type-caption-strong numeric-link text-primary">
                {report.id}
              </span>
              <span className="category-pill">
                {report.extraction.source_category.replaceAll("_", " ")}
              </span>
            </div>
            <h3 className="mt-1.5 type-body-strong">{report.title}</h3>
            <p className="mt-0.5 type-caption">{report.place}</p>
          </div>

          <span className="flex items-center gap-2 type-caption text-body">
            <StatusChip status={report.status} />
            <ChevronRight size={16} className="text-muted" />
          </span>
        </Link>
      ))}
    </div>
  );
}

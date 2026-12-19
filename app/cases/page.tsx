"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "@/components/icons";
import PageShell from "@/components/PageShell";
import StatusChip from "@/components/StatusChip";
import { EmptyState, SkeletonRows } from "@/components/States";
import { useUiLanguage } from "@/lib/i18n";
import type { CaseRecord } from "@/lib/models";

const filters = ["all", "new", "verified", "notice drafted", "approved", "rejected"] as const;
const statusLabelKeys = {
  all: "status_all",
  new: "status_new",
  verified: "status_verified",
  "notice drafted": "status_notice_drafted",
  approved: "status_approved",
  rejected: "status_rejected",
} as const;

export default function CasesPage() {
  const { t } = useUiLanguage();
  const [cases, setCases] = useState<CaseRecord[] | null>(null);
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [query, setQuery] = useState("");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/cases")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load cases.");
        const data = (await response.json()) as { cases: CaseRecord[] };
        if (!active) return;
        setCases(data.cases);
        setFailed(false);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const visible = (cases ?? []).filter(
    (item) =>
      (filter === "all" || item.status === filter) &&
      `${item.id} ${item.title} ${item.place}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  return (
    <PageShell
      title={t("cases_title")}
      subtitle={t("cases_subtitle")}
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="type-caption numeric-link">
          {visible.length} {t("cases_count")}
        </p>

        <label className="relative block sm:w-72">
          <Search
            size={14}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t("cases_search_label")}
            placeholder={t("cases_search_label")}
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
                ? "bg-primary text-white"
                : "border border-hairline bg-surface text-ink"
            }`}
          >
            {t(statusLabelKeys[status])}
          </button>
        ))}
      </div>

      {failed && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-soft p-4 type-body text-danger"
        >
          <span>{t("cases_error")}</span>
          <button
            type="button"
            className="pearl-button !border-danger/30"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            {t("common_retry")}
          </button>
        </div>
      )}

      {cases === null && !failed && <SkeletonRows rows={4} />}

      <div className="grid gap-5 md:grid-cols-2">
        {visible.map((item) => (
          <Link
            href={`/cases/${item.id}`}
            key={item.id}
            className="utility-card flex flex-col justify-between transition-colors hover:border-primary"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="type-caption-strong numeric-link text-primary">
                  {item.id}
                </span>
                <StatusChip status={item.status} />
              </div>

              <h2 className="mt-3 type-body-strong">{item.title}</h2>
              <p className="mt-2 line-clamp-2 type-body">
                {item.evidenceSummary}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between gap-2 border-t border-hairline-soft pt-4">
              <span className="type-caption">
                {item.place} · {item.extraction.source_category.replaceAll("_", " ")}
              </span>
              <span className="inline-flex items-center gap-1 type-caption text-primary">
                {t("cases_open")} <ChevronRight size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {cases !== null && visible.length === 0 && (
        <EmptyState message={t("cases_empty")} />
      )}
    </PageShell>
  );
}

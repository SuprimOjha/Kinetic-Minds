"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import PageShell from "@/components/PageShell";
import { useUiLanguage } from "@/lib/i18n";
import type { CaseRecord } from "@/lib/models";

const EnvironmentalMap = dynamic(() => import("@/components/EnvironmentalMap"), {
  ssr: false,
  loading: () => (
    <div className="map-container flex items-center justify-center bg-canvas type-caption">
      Loading map…
    </div>
  ),
});

export default function MapPage() {
  const { t } = useUiLanguage();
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

  const statusOptions = [
    { value: "all", label: t("status_all") },
    { value: "new", label: t("status_new") },
    { value: "verified", label: t("status_verified") },
    { value: "notice drafted", label: t("status_notice_drafted") },
    { value: "approved", label: t("status_approved") },
    { value: "rejected", label: t("status_rejected") },
  ];

  return (
    <PageShell
      title={t("map_title")}
      subtitle={t("map_subtitle")}
    >
      <section className="utility-card">
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <label className="field">
            <span>{t("map_filter_category")}</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">{t("map_categories_all")}</option>
              <option value="smoke">{t("map_legend_smoke")}</option>
              <option value="dust">{t("map_legend_dust")}</option>
              <option value="odour">{t("map_legend_odour")}</option>
              <option value="water_discolouration">{t("map_legend_water")}</option>
              <option value="dumping_burning">Dumping / burning</option>
              <option value="unclear">Unclear</option>
            </select>
          </label>
          <label className="field">
            <span>{t("map_filter_status")}</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t("map_filter_dates")}</span>
            <select value={dateRange} onChange={(event) => setDateRange(event.target.value)}>
              <option value="all">{t("map_dates_all")}</option>
              <option value="7d">{t("map_dates_7d")}</option>
              <option value="30d">{t("map_dates_30d")}</option>
            </select>
          </label>
        </div>

        <p className="mb-4 type-caption numeric-link">
          {filtered.length} / {reports.length}
        </p>

        {error && (
          <p role="alert" className="mb-4 type-body text-danger">
            {error}
          </p>
        )}

        <div className="product-image-frame overflow-hidden">
          <EnvironmentalMap reports={filtered} />
        </div>

        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 type-caption text-body">
          <span>
            <i className="legend-dot bg-red-600" />
            {t("map_legend_smoke")}
          </span>
          <span>
            <i className="legend-dot bg-amber-600" />
            {t("map_legend_dust")}
          </span>
          <span>
            <i className="legend-dot bg-purple-600" />
            {t("map_legend_odour")}
          </span>
          <span>
            <i className="legend-dot bg-primary" />
            {t("map_legend_water")}
          </span>
          <span>
            <i className="legend-dot bg-ink" />
            {t("map_legend_zone")}
          </span>
        </div>
      </section>
    </PageShell>
  );
}

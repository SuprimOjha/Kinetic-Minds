"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "@/components/icons";

import heroPanorama from "@/assets/hero-panorama.webp";
import Sidebar from "@/components/Sidebar";
import SiteFooter from "@/components/SiteFooter";
import StatCard from "@/components/StatCard";
import ReportFeed from "@/components/ReportFeed";
import OnboardingCarousel from "@/components/OnboardingCarousel";
import { useUiLanguage, type DictKey } from "@/lib/i18n";
import type { CaseRecord } from "@/lib/models";

const DashboardMap = dynamic(() => import("@/components/DashboardMap"), {
  ssr: false,
  loading: () => (
    <div className="map-container flex items-center justify-center bg-zinc-900">
      <p className="type-caption text-white/60">Loading map…</p>
    </div>
  ),
});

const workflowSteps: { number: string; titleKey: DictKey; descriptionKey: DictKey }[] = [
  { number: "01", titleKey: "home_step1", descriptionKey: "home_step1_desc" },
  { number: "02", titleKey: "home_step2", descriptionKey: "home_step2_desc" },
  { number: "03", titleKey: "home_step3", descriptionKey: "home_step3_desc" },
  { number: "04", titleKey: "home_step4", descriptionKey: "home_step4_desc" },
  { number: "05", titleKey: "home_step5", descriptionKey: "home_step5_desc" },
];

type WeatherContext = {
  forecast: null | {
    windSpeedKmh?: number;
    windDirectionDeg?: number;
    temperatureC?: number;
    humidityPct?: number;
    observedAt: string;
    source: string;
    simulated: boolean;
  };
  nasaPower: null | {
    windSpeedKmh?: number;
    windDirectionDeg?: number;
    precipitationMm?: number;
    observedAt: string;
    source: string;
    simulated: boolean;
  };
  simulated: boolean;
};

const COMPASS = [
  "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW",
];

function compass(deg: number) {
  return COMPASS[Math.round(deg / 22.5) % 16];
}

function WeatherCard() {
  const { t } = useUiLanguage();
  const [data, setData] = useState<WeatherContext | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/weather?lat=26.4525&lon=87.2718", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("weather unavailable");
        return res.json();
      })
      .then((json: WeatherContext) => {
        setData(json);
        setState("ok");
      })
      .catch((err) => {
        if (err.name !== "AbortError") setState("error");
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="utility-card flex flex-col justify-between">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="type-tagline">{t("home_weather_title")}</h2>
          {data?.simulated && (
            <span className="type-fine-print">Simulated</span>
          )}
        </div>
        <p className="mt-1 type-caption">{t("home_weather_subtitle")}</p>

        {state === "loading" && <p className="mt-6 type-body text-muted">{t("home_weather_loading")}</p>}

        {state === "error" && <p className="mt-6 type-body text-muted">{t("home_weather_error")}</p>}

        {state === "ok" && data && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {data.forecast && (
              <div className="rounded-xl border border-hairline p-4">
                <p className="type-caption">{t("home_weather_forecast")}</p>
                <p className="mt-2 type-tagline numeric-link">
                  {data.forecast.windSpeedKmh?.toFixed(0) ?? "—"} km/h{" "}
                  {data.forecast.windDirectionDeg === undefined
                    ? ""
                    : compass(data.forecast.windDirectionDeg)}
                </p>
                <p className="mt-1 type-caption">
                  {data.forecast.temperatureC?.toFixed(0) ?? "—"}°C ·{" "}
                  {data.forecast.humidityPct ?? "—"}% humidity
                </p>
              </div>
            )}

            {data.nasaPower && (
              <div className="rounded-xl border border-hairline p-4">
                <p className="type-caption">{t("home_weather_satellite")}</p>
                <p className="mt-2 type-tagline numeric-link">
                  {((data.nasaPower.windSpeedKmh ?? 0) / 3.6).toFixed(1)} m/s{" "}
                  {data.nasaPower.windDirectionDeg === undefined
                    ? ""
                    : compass(data.nasaPower.windDirectionDeg)}
                </p>
                <p className="mt-1 type-caption">
                  Rain {data.nasaPower.precipitationMm?.toFixed(1) ?? "—"} mm
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="mt-6 type-fine-print">{t("home_weather_note")}</p>
    </div>
  );
}

export default function Dashboard() {
  const { t } = useUiLanguage();
  const [caseCounts, setCaseCounts] = useState({
    total: 0,
    underReview: 0,
    hotspots: 0,
    approved: 0,
  });
  const [dashboardCases, setDashboardCases] = useState<CaseRecord[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/cases", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load case counts.");
        const data = (await response.json()) as { cases: CaseRecord[] };
        setDashboardCases(data.cases);
        setCaseCounts({
          total: data.cases.length,
          underReview: data.cases.filter(
            (item) => item.status === "new" || item.status === "verified",
          ).length,
          hotspots: data.cases.filter((item) => item.cluster.isHotspot).length,
          approved: data.cases.filter((item) => item.status === "approved").length,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error(error);
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="min-h-dvh bg-background">
      <OnboardingCarousel />
      <Sidebar />

      <main>
        <section className="tile-light hero-tile">
          <div className="hero-backdrop" aria-hidden="true">
            <Image
              src={heroPanorama}
              alt=""
              fill
              priority
              placeholder="blur"
              sizes="100vw"
              className="hero-backdrop-image"
            />
            <div className="hero-backdrop-veil" />
          </div>

          <div className="hero-content content-narrow text-center">
            <h1 className="type-hero-display">{t("home_title")}</h1>
            <p className="mx-auto mt-3 max-w-xl type-lead">{t("home_tagline")}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/reports" className="button-store-hero">
                {t("home_submit_cta")}
              </Link>
              <Link href="/reports?camera=1" className="secondary-button">
                {t("home_photo_cta")}
              </Link>
            </div>
          </div>

          <div className="hero-content content-narrow mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title={t("home_stat_reports")} value={String(caseCounts.total)} description={t("home_stat_reports_desc")} />
            <StatCard title={t("home_stat_review")} value={String(caseCounts.underReview)} description={t("home_stat_review_desc")} />
            <StatCard title={t("home_stat_hotspots")} value={String(caseCounts.hotspots)} description={t("home_stat_hotspots_desc")} />
            <StatCard title={t("home_stat_approved")} value={String(caseCounts.approved)} description={t("home_stat_approved_desc")} />
          </div>
        </section>

        <section className="tile-dark">
          <div className="content-narrow text-center">
            <h2 className="type-display-lg !text-white">{t("home_map_title")}</h2>
            <p className="mt-2 type-lead !text-white/60">{t("home_map_subtitle")}</p>
            <div className="mt-4">
              <Link
                href="/map"
                className="inline-flex min-h-[44px] items-center gap-1 type-body text-skylink"
              >
                {t("home_map_cta")} <ChevronRight size={16} />
              </Link>
            </div>
          </div>

          <div className="content-narrow mt-10">
            <div className="product-image-frame overflow-hidden">
              <DashboardMap reports={dashboardCases} />
            </div>
            <div className="mt-5 flex justify-center gap-6 type-caption !text-white/60">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                Air quality
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-skylink" />
                Water quality
              </span>
            </div>
          </div>
        </section>

        <section className="tile-parchment">
          <div className="content-narrow grid gap-6 lg:grid-cols-2">
            <WeatherCard />

            <div className="utility-card">
              <h2 className="type-tagline">{t("home_workflow_title")}</h2>
              <p className="mt-1 type-caption">{t("home_workflow_subtitle")}</p>

              <div className="mt-6 space-y-4">
                {workflowSteps.map((step) => (
                  <div key={step.number} className="flex items-baseline gap-4">
                    <span className="type-caption-strong numeric-link text-primary">
                      {step.number}
                    </span>
                    <div>
                      <span className="type-body-strong">{t(step.titleKey)}</span>
                      <span className="ml-2 type-caption">{t(step.descriptionKey)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="tile-dark-2">
          <div className="content-narrow text-center">
            <h2 className="type-display-lg !text-white">{t("home_principle_title")}</h2>
            <p className="mx-auto mt-4 max-w-2xl type-lead-airy !text-white/60">
              {t("home_principle_body")}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-6">
              <Link
                href="/cases"
                className="inline-flex items-center gap-1 type-body text-skylink"
              >
                {t("home_principle_cases")} <ChevronRight size={16} />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-1 type-body text-skylink"
              >
                {t("home_principle_about")} <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        <section className="tile-light">
          <div className="content-narrow">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="type-display-md">{t("home_recent_title")}</h2>
              <Link
                href="/cases"
                className="inline-flex min-h-[44px] items-center gap-1 type-body text-primary"
              >
                {t("home_recent_cta")} <ChevronRight size={16} />
              </Link>
            </div>
            <ReportFeed />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

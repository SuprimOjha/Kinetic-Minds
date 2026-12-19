"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "@/components/icons";

import Sidebar from "@/components/Sidebar";
import SiteFooter from "@/components/SiteFooter";
import StatCard from "@/components/StatCard";
import ReportFeed from "@/components/ReportFeed";
import type { CaseRecord } from "@/lib/models";

const DashboardMap = dynamic(() => import("@/components/DashboardMap"), {
  ssr: false,
  loading: () => (
    <div className="map-container flex items-center justify-center bg-[#1d1d1f]">
      <p className="type-caption text-[#cccccc]">Loading map…</p>
    </div>
  ),
});

const workflowSteps = [
  { number: "01", title: "Submit", description: "Observation, photo, location" },
  { number: "02", title: "Extract", description: "Structured visual details" },
  { number: "03", title: "Analyze", description: "Wind bearing and upwind rank" },
  { number: "04", title: "Verify", description: "Officer checklist review" },
  { number: "05", title: "Approve", description: "Formal bilingual notice" },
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
          <h2 className="type-tagline text-[#1d1d1f]">Biratnagar wind</h2>
          {data?.simulated && (
            <span className="type-fine-print text-[#7a7a7a]">Simulated</span>
          )}
        </div>
        <p className="mt-1 type-caption text-[#7a7a7a]">Upwind analysis context</p>

        {state === "loading" && (
          <p className="mt-6 type-body text-[#7a7a7a]">Loading weather…</p>
        )}

        {state === "error" && (
          <p className="mt-6 type-body text-[#7a7a7a]">Weather unavailable.</p>
        )}

        {state === "ok" && data && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {data.forecast && (
              <div className="rounded-[11px] border border-[#e0e0e0] p-4">
                <p className="type-caption text-[#7a7a7a]">Forecast</p>
                <p className="mt-2 type-tagline numeric-link text-[#1d1d1f]">
                  {data.forecast.windSpeedKmh?.toFixed(0) ?? "—"} km/h{" "}
                  {data.forecast.windDirectionDeg === undefined
                    ? ""
                    : compass(data.forecast.windDirectionDeg)}
                </p>
                <p className="mt-1 type-caption text-[#7a7a7a]">
                  {data.forecast.temperatureC?.toFixed(0) ?? "—"}°C ·{" "}
                  {data.forecast.humidityPct ?? "—"}% humidity
                </p>
              </div>
            )}

            {data.nasaPower && (
              <div className="rounded-[11px] border border-[#e0e0e0] p-4">
                <p className="type-caption text-[#7a7a7a]">NASA POWER</p>
                <p className="mt-2 type-tagline numeric-link text-[#1d1d1f]">
                  {((data.nasaPower.windSpeedKmh ?? 0) / 3.6).toFixed(1)} m/s{" "}
                  {data.nasaPower.windDirectionDeg === undefined
                    ? ""
                    : compass(data.nasaPower.windDirectionDeg)}
                </p>
                <p className="mt-1 type-caption text-[#7a7a7a]">
                  Rain {data.nasaPower.precipitationMm?.toFixed(1) ?? "—"} mm
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="mt-6 type-fine-print text-[#7a7a7a]">
        Regional satellite and forecast context.
      </p>
    </div>
  );
}

export default function Dashboard() {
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
    <div className="min-h-dvh bg-white">
      <Sidebar subNavTitle="Kinetic Trace" />

      <main>
        <section className="tile-light">
          <div className="content-narrow text-center">
            <h1 className="type-hero-display text-[#1d1d1f]">Kinetic Trace</h1>
            <p className="mx-auto mt-3 max-w-xl type-lead text-[#333333]">
              Environmental evidence for Koshi Province.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/reports" className="button-store-hero">
                Submit a report
              </Link>
              <Link href="/reports?camera=1" className="secondary-button">
                Take a photo
              </Link>
            </div>
          </div>

          <div className="content-narrow mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Reports" value={String(caseCounts.total)} description="Case register" />
            <StatCard title="Under review" value={String(caseCounts.underReview)} description="New or verified" />
            <StatCard title="Hotspots" value={String(caseCounts.hotspots)} description="Repeat clusters" />
            <StatCard title="Approved" value={String(caseCounts.approved)} description="Human-approved" />
          </div>
        </section>

        <section className="tile-dark">
          <div className="content-narrow text-center">
            <h2 className="type-display-lg text-white">Environmental map</h2>
            <p className="mt-2 type-lead text-[#cccccc]">
              Sunsari–Morang corridor observations.
            </p>
            <div className="mt-4">
              <Link
                href="/map"
                className="inline-flex min-h-[44px] items-center gap-1 type-body text-[#2997ff]"
              >
                Explore map <ChevronRight size={16} />
              </Link>
            </div>
          </div>

          <div className="content-narrow mt-10">
            <div className="product-image-frame overflow-hidden">
              <DashboardMap reports={dashboardCases} />
            </div>
            <div className="mt-5 flex justify-center gap-6 type-caption text-[#cccccc]">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                Air quality
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#2997ff]" />
                Water quality
              </span>
            </div>
          </div>
        </section>

        <section className="tile-parchment">
          <div className="content-narrow grid gap-6 lg:grid-cols-2">
            <WeatherCard />

            <div className="utility-card">
              <h2 className="type-tagline text-[#1d1d1f]">Evidence workflow</h2>
              <p className="mt-1 type-caption text-[#7a7a7a]">
                Five steps from report to notice
              </p>

              <div className="mt-6 space-y-4">
                {workflowSteps.map((step) => (
                  <div key={step.number} className="flex items-baseline gap-4">
                    <span className="type-caption-strong numeric-link text-[#0066cc]">
                      {step.number}
                    </span>
                    <div>
                      <span className="type-body-strong text-[#1d1d1f]">
                        {step.title}
                      </span>
                      <span className="ml-2 type-caption text-[#7a7a7a]">
                        {step.description}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="tile-dark-2">
          <div className="content-narrow text-center">
            <h2 className="type-display-lg text-white">
              Deterministic geometry. Human approval.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl type-lead-airy text-[#cccccc]">
              AI structures resident observations. Code computes wind bearings.
              Every notice requires officer approval.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-6">
              <Link
                href="/ledger"
                className="inline-flex items-center gap-1 type-body text-[#2997ff]"
              >
                Compliance ledger <ChevronRight size={16} />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-1 type-body text-[#2997ff]"
              >
                Method &amp; safeguards <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        <section className="tile-light">
          <div className="content-narrow">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="type-display-md text-[#1d1d1f]">Recent reports</h2>
              <Link
                href="/cases"
                className="inline-flex min-h-[44px] items-center gap-1 type-body text-[#0066cc]"
              >
                View all <ChevronRight size={16} />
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

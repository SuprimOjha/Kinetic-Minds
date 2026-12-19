"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  Activity,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Plus,
  ArrowUpRight,
  Camera,
  Wind,
  ShieldCheck,
  Scale,
} from "@/components/icons";

import Sidebar from "@/components/Sidebar";
import StatCard from "@/components/StatCard";
import ReportFeed from "@/components/ReportFeed";
import type { CaseRecord } from "@/lib/models";

const DashboardMap = dynamic(() => import("@/components/DashboardMap"), {
  ssr: false,
  loading: () => (
    <div className="map-container animate-pulse bg-slate-100" aria-label="Loading environmental map" />
  ),
});

const workflowSteps = [
  { number: "01", title: "Community submission", description: "Text, photo (camera) and location" },
  { number: "02", title: "Image and evidence extraction", description: "Vision AI structures what the photo shows" },
  { number: "03", title: "Weather and source analysis", description: "NASA POWER + forecast wind, upwind zone ranking" },
  { number: "04", title: "Human verification", description: "Officer reviews evidence before action" },
  { number: "05", title: "Notice approval", description: "Human-approved formal Nepali notice" },
];

const ledgerFacts = [
  "Duhabi Municipality sent notices requiring industries to run air and water tests.",
  "Itahari, Budhiganga, Biratnagar and Katahari had not taken mandatory measures at the time of the report.",
  "Only 14 industries in Koshi Province submitted test reports in FY 2025/26.",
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
  lowConfidence: boolean;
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
    <div className="panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 type-tagline text-slate-900">
            <Wind size={17} className="text-emerald-700" />
            Weather context
          </h2>
          <p className="mt-1 type-caption text-slate-500">
            Biratnagar · used for upwind analysis
          </p>
        </div>
        {data?.simulated && (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 type-micro-legal font-semibold text-amber-800">
            {data.forecast?.simulated && data.nasaPower?.simulated
              ? "WEATHER SIMULATED"
              : data.forecast?.simulated
                ? "FORECAST SIMULATED"
                : data.nasaPower?.simulated
                  ? "NASA CONTEXT SIMULATED"
                  : "WEATHER DATA SIMULATED"}
          </span>
        )}
      </div>

      {state === "loading" && (
        <p className="mt-5 type-body text-slate-500">Loading weather data...</p>
      )}

      {state === "error" && (
        <p className="mt-5 type-body text-slate-500">
          Weather data is unavailable right now. Case analysis will use clearly
          labelled fallback values.
        </p>
      )}

      {state === "ok" && data && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {data.forecast && (
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="type-caption text-slate-500">
                Forecast model · {data.forecast.source}
              </p>
              <p className="mt-2 type-tagline text-slate-900">
                {data.forecast.windSpeedKmh?.toFixed(0) ?? "—"} km/h from{" "}
                {data.forecast.windDirectionDeg === undefined ? "—" : compass(data.forecast.windDirectionDeg)}
              </p>
              <p className="mt-1 type-caption text-slate-500">
                {data.forecast.temperatureC?.toFixed(0) ?? "—"}°C · {data.forecast.humidityPct ?? "—"}%
                humidity
              </p>
              <p className="mt-2 type-fine-print text-slate-400">
                As of {data.forecast.observedAt}
              </p>
            </div>
          )}

          {data.nasaPower && (
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="type-caption text-slate-500">
                Recent conditions · {data.nasaPower.source}
              </p>
              <p className="mt-2 type-tagline text-slate-900">
                {((data.nasaPower.windSpeedKmh ?? 0) / 3.6).toFixed(1)} m/s from{" "}
                {data.nasaPower.windDirectionDeg === undefined ? "—" : compass(data.nasaPower.windDirectionDeg)}
              </p>
              <p className="mt-1 type-caption text-slate-500">
                Rain {data.nasaPower.precipitationMm?.toFixed(1) ?? "—"} mm
              </p>
              <p className="mt-2 type-fine-print text-slate-400">
                Data date {data.nasaPower.observedAt}
              </p>
            </div>
          )}
        </div>
      )}

      <p className="mt-4 type-micro-legal leading-4 text-slate-400">
        Satellite and model data, not on-site measurement. NASA POWER lags real
        time by days and uses a coarse grid, so it is shown as regional context
        only.
      </p>
    </div>
  );
}

export default function Dashboard() {
  const [caseCounts, setCaseCounts] = useState({ total: 0, underReview: 0, hotspots: 0, approved: 0 });
  const [dashboardCases, setDashboardCases] = useState<CaseRecord[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/cases", { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load case counts.");
      const data = await response.json() as { cases: CaseRecord[] };
      setDashboardCases(data.cases);
      setCaseCounts({
        total: data.cases.length,
        underReview: data.cases.filter((item) => item.status === "new" || item.status === "verified").length,
        hotspots: data.cases.filter((item) => item.cluster.isHotspot).length,
        approved: data.cases.filter((item) => item.status === "approved").length,
      });
    }).catch((error: unknown) => {
      if (error instanceof Error && error.name !== "AbortError") console.error(error);
    });
    return () => controller.abort();
  }, []);

  return (
    <div className="min-h-dvh bg-[#f7f9f8]">
      <Sidebar />

      <main className="dashboard-main pb-28 lg:pb-8">
        <header className="flex flex-col gap-4 border-b border-slate-200 bg-white px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-9">
          <div>
            <p className="type-caption text-slate-500">Kinetic Trace / Workspace</p>
            <h1 className="mt-1 type-display-lg text-slate-900">
              Environmental overview
            </h1>
            <p className="mt-1 type-body text-slate-500">
              Turn community reports into reviewable environmental evidence
              across Koshi Province.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <a href="/reports?camera=1" className="primary-button justify-center">
              <Camera size={17} />
              Take a photo
            </a>
            <a href="/reports" className="primary-button justify-center">
              <Plus size={17} />
              Submit a report
            </a>
          </div>
        </header>

        <div className="space-y-6 px-4 py-6 sm:px-6 lg:space-y-8 lg:px-9 lg:py-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="type-tagline text-slate-900">Workspace summary</h2>
              <p className="mt-1 type-caption text-slate-500">
                Current demonstration environment
              </p>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 type-fine-print font-semibold text-amber-800">
              DEMO DATA
            </span>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Community reports"
              value={String(caseCounts.total)}
              description="Reports in this case register"
              icon={FileText}
              trend="Demonstration dataset"
            />
            <StatCard
              title="Cases under review"
              value={String(caseCounts.underReview)}
              description="New or human-verified"
              icon={Activity}
              trend="Not verified investigations"
            />
            <StatCard
              title="Evidence alerts"
              value={String(caseCounts.hotspots)}
              description="Repeat-report clusters"
              icon={AlertTriangle}
              trend="Require human review"
            />
            <StatCard
              title="Notices approved"
              value={String(caseCounts.approved)}
              description="Human-approved drafts"
              icon={CheckCircle2}
              trend="Demo approvals only"
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
            <div className="panel">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="type-tagline text-slate-900">
                    Environmental report map
                  </h2>
                  <p className="mt-1 type-caption text-slate-500">
                    Live case register · approximate public locations
                  </p>
                </div>
                <a
                  href="/map"
                  className="flex items-center gap-1 type-body text-emerald-700"
                >
                  Explore <ArrowUpRight size={15} />
                </a>
              </div>

              <DashboardMap reports={dashboardCases} />

              <div className="mt-4 flex flex-wrap gap-5 type-caption text-slate-500">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                  Air quality
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                  Water quality
                </span>
              </div>
            </div>

            <div className="space-y-6">
              <WeatherCard />

              <div className="panel">
                <h2 className="type-tagline text-slate-900">Evidence workflow</h2>
                <p className="mt-1 type-caption text-slate-500">
                  How Kinetic Trace processes a community report.
                </p>

                <div className="mt-6 space-y-5">
                  {workflowSteps.map((step) => (
                    <div key={step.number} className="flex gap-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 type-caption-strong text-emerald-700">
                        {step.number}
                      </div>
                      <div>
                        <h3 className="type-body-strong text-slate-900">
                          {step.title}
                        </h3>
                        <p className="mt-1 type-caption text-slate-500">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="panel">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 type-tagline text-slate-900">
                  <Scale size={17} className="text-emerald-700" />
                  Compliance ledger
                </h2>
                <a href="/ledger" className="type-body text-emerald-700">
                  Open ledger
                </a>
              </div>
              <p className="mt-1 type-caption text-slate-500">
                Sourced facts only. Source: Rising Nepal, as reported; verify
                the publication date.
              </p>
              <ul className="mt-4 space-y-3 type-body text-slate-700">
                {ledgerFacts.map((fact) => (
                  <li key={fact} className="flex gap-2">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                    {fact}
                  </li>
                ))}
              </ul>
            </div>

            <div className="panel">
              <h2 className="flex items-center gap-2 type-tagline text-slate-900">
                <ShieldCheck size={17} className="text-emerald-700" />
                Safeguards
              </h2>
              <ul className="mt-4 space-y-3 type-body text-slate-700">
                <li>
                  Never names a factory as guilty. Shows candidate source zones
                  with probabilities.
                </li>
                <li>
                  Every notice needs a human Approve click before it is ready.
                </li>
                <li>
                  AI reads photos and drafts text. Distance and wind geometry is
                  calculated by code, not by the AI.
                </li>
                <li>
                  No hardware or sensors. Weather inputs are satellite and
                  model data and are labelled with source and time.
                </li>
              </ul>
            </div>
          </section>

          <section className="panel">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="type-tagline text-slate-900">
                  Recent community reports
                </h2>
                <p className="mt-1 type-caption text-slate-500">
                  Sample records for demonstrating the reporting workflow.
                </p>
              </div>
              <a href="/reports" className="type-body text-emerald-700">
                View reports
              </a>
            </div>
            <ReportFeed />
          </section>

          <footer className="pb-5 text-center text-slate-400">
            <p className="type-fine-print">
              Kinetic Trace · Built by Kinetic Minds · Catalyst 2026
            </p>
            <p className="mt-1.5 type-micro-legal">
              Demonstration data is not verified environmental evidence.
            </p>
          </footer>
        </div>
      </main>

      <a
        href="/reports?camera=1"
        aria-label="Take a photo and submit a report"
        className="dashboard-camera-fab fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg lg:hidden"
      >
        <Camera size={24} />
      </a>
    </div>
  );
}
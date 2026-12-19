
"use client";

import dynamic from "next/dynamic";
import {
  Activity,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Plus,
  ArrowUpRight,
} from "lucide-react";

import Sidebar from "@/components/Sidebar";
import StatCard from "@/components/StatCard";
import ReportFeed from "@/components/ReportFeed";

const DashboardMap = dynamic(
  () => import("@/components/DashboardMap"),
  {
    ssr: false,
    loading: () => (
      <div className="map-container flex items-center justify-center">
        <p className="text-sm text-slate-500">
          Loading environmental map...
        </p>
      </div>
    ),
  }
);

const workflowSteps = [
  {
    number: "01",
    title: "Community submission",
    description: "Text, photograph and location",
  },
  {
    number: "02",
    title: "Evidence extraction",
    description: "AI-assisted information structuring",
  },
  {
    number: "03",
    title: "Source analysis",
    description: "Weather and geographic assessment",
  },
  {
    number: "04",
    title: "Human verification",
    description: "Review evidence before action",
  },
  {
    number: "05",
    title: "Notice approval",
    description: "Human-approved formal communication",
  },
];

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-[#f7f9f8]">
      <Sidebar />

      <main className="dashboard-main">
        <header className="flex flex-col gap-4 border-b border-slate-200 bg-white px-6 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-9">
          <div>
            <p className="text-sm text-slate-500">
              Kinetic Trace / Workspace
            </p>

            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              Environmental overview
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Monitor reports and environmental evidence across Koshi Province.
            </p>
          </div>

          <a href="/reports" className="primary-button">
            <Plus size={17} />
            Submit a report
          </a>
        </header>

        <div className="space-y-8 px-6 py-7 lg:px-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900">
                Workspace summary
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Current demonstration environment
              </p>
            </div>

            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
              DEMO DATA
            </span>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Community reports"
              value="24"
              description="Illustrative seeded reports"
              icon={FileText}
              trend="Demonstration dataset"
            />

            <StatCard
              title="Cases under review"
              value="08"
              description="Illustrative case records"
              icon={Activity}
              trend="Not verified investigations"
            />

            <StatCard
              title="Evidence alerts"
              value="12"
              description="Illustrative evidence flags"
              icon={AlertTriangle}
              trend="Require human review"
            />

            <StatCard
              title="Notices approved"
              value="03"
              description="Illustrative workflow records"
              icon={CheckCircle2}
              trend="Demo approvals only"
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
            <div className="panel">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Environmental report map
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Illustrative report locations around Biratnagar
                  </p>
                </div>

                <a
                  href="/map"
                  className="flex items-center gap-1 text-sm font-medium text-emerald-700"
                >
                  Explore <ArrowUpRight size={15} />
                </a>
              </div>

              <DashboardMap />

              <div className="mt-4 flex flex-wrap gap-5 text-xs text-slate-500">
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

            <div className="panel">
              <h2 className="font-semibold text-slate-900">
                Evidence workflow
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                How Kinetic Trace processes a community report.
              </p>

              <div className="mt-7 space-y-6">
                {workflowSteps.map((step) => (
                  <div key={step.number} className="flex gap-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-xs font-semibold text-emerald-700">
                      {step.number}
                    </div>

                    <div>
                      <h3 className="text-sm font-medium text-slate-900">
                        {step.title}
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Recent community reports
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Sample records for demonstrating the reporting workflow.
                </p>
              </div>

              <a
                href="/reports"
                className="text-sm font-medium text-emerald-700"
              >
                View reports
              </a>
            </div>

            <ReportFeed />
          </section>

          <footer className="pb-5 text-center text-xs leading-5 text-slate-400">
            Kinetic Trace · Built by Kinetic Minds · Catalyst 2026
            <br />
            Demonstration data is not verified environmental evidence.
          </footer>
        </div>
      </main>
    </div>
  );
}

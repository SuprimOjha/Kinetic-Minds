"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { CaseRecord } from "@/lib/models";

const DashboardMap = dynamic<{ reports: CaseRecord[] }>(
  () => import("@/components/DashboardMap"),
  {
    ssr: false,
    loading: () => <div className="map-container animate-pulse bg-slate-100" aria-label="Loading environmental map" />,
  },
);

export default function DashboardMapLoader() {
  const [reports, setReports] = useState<CaseRecord[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/cases", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load dashboard map reports.");
        const data = await response.json() as { cases: CaseRecord[] };
        if (active) setReports(data.cases);
      })
      .catch((error: unknown) => {
        if (active) console.error(error);
      });
    return () => { active = false; };
  }, []);

  return <DashboardMap reports={reports} />;
}

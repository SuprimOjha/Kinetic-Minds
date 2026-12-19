"use client";

import dynamic from "next/dynamic";
import type { CaseRecord } from "@/lib/models";

const DashboardMap = dynamic(() => import("@/components/DashboardMap"), {
  ssr: false,
  loading: () => (
    <div className="map-container flex items-center justify-center bg-[#f5f5f7]">
      <p className="type-caption text-[#7a7a7a]">Loading environmental map…</p>
    </div>
  ),
});

export default function DashboardMapLoader({ reports = [] }: { reports?: CaseRecord[] }) {
  return <DashboardMap reports={reports} />;
}

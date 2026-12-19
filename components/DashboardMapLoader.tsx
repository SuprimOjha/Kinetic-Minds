
"use client";

import dynamic from "next/dynamic";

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

export default function DashboardMapLoader() {
  return <DashboardMap />;
}

"use client";

import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { CaseRecord } from "@/lib/models";

const colors: Record<CaseRecord["extraction"]["source_category"], string> = {
  smoke: "#dc2626",
  dust: "#d97706",
  odour: "#7c3aed",
  water_discolouration: "#2563eb",
  dumping_burning: "#92400e",
  unclear: "#64748b",
};

export default function DashboardMap({ reports }: { reports: CaseRecord[] }) {
  return (
    <div className="map-container">
      <MapContainer center={[26.56, 87.28]} zoom={10} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {reports.slice(0, 80).map((report) => (
          <CircleMarker
            key={report.id}
            center={[report.latitude, report.longitude]}
            radius={8}
            pathOptions={{ color: "#fff", weight: 1.5, fillColor: colors[report.extraction.source_category], fillOpacity: 0.9 }}
          >
            <Popup>
              <strong>{report.title}</strong><br />
              <span>{report.place} · {report.status}</span><br />
              <small>{report.isDemo ? "DEMO DATA — unverified" : "Community report — unverified"}</small>
            </Popup>
          </CircleMarker>
        ))}
        {reports.length === 0 && <></>}
      </MapContainer>
    </div>
  );
}

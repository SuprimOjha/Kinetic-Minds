"use client";

import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { CommunityReport } from "@/lib/models";

const colors = { air: "#ea580c", water: "#2563eb", noise: "#7c3aed", waste: "#92400e", other: "#64748b" };

export default function EnvironmentalMap({ reports }: { reports: CommunityReport[] }) {
  return (
    <div className="map-container">
      <MapContainer center={[26.4525, 87.2718]} zoom={12} scrollWheelZoom className="h-full w-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {reports.map((report) => (
          <CircleMarker key={report.id} center={[report.latitude, report.longitude]} radius={8} pathOptions={{ color: "#fff", weight: 2, fillColor: colors[report.category], fillOpacity: 0.9 }}>
            <Popup>
              <strong>{report.title}</strong><br /><span>{report.category} pollution report</span><br />
              <small>{report.isDemo ? "DEMO LOCATION — unverified" : "Community-submitted location"}</small>
            </Popup>
          </CircleMarker>
        ))}
        <CircleMarker center={[26.462, 87.267]} radius={13} pathOptions={{ color: "#0f766e", weight: 2, fillColor: "#0d9488", fillOpacity: 0.28 }}>
          <Popup><strong>Candidate industrial source zone (DEMO)</strong><br /><small>Unverified geographic candidate only</small></Popup>
        </CircleMarker>
      </MapContainer>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import industries from "@/data/industries.demo.json";
import type { CaseRecord } from "@/lib/models";
import { findNearbyCluster } from "@/lib/cluster";

const colors: Record<CaseRecord["extraction"]["source_category"], string> = {
  smoke: "#dc2626",
  dust: "#d97706",
  odour: "#7c3aed",
  water_discolouration: "#0066cc",
  dumping_burning: "#92400e",
  unclear: "#7a7a7a",
};

export default function EnvironmentalMap({ reports }: { reports: CaseRecord[] }) {
  const [showReports, setShowReports] = useState(true);
  const [showIndustries, setShowIndustries] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [selected, setSelected] = useState<CaseRecord | null>(null);

  const hotspots = useMemo(
    () =>
      reports.filter((report) => {
        const cluster = findNearbyCluster(
          { latitude: report.latitude, longitude: report.longitude, time: report.time },
          reports.map((item) => ({
            id: item.id,
            latitude: item.latitude,
            longitude: item.longitude,
            time: item.time,
          })),
          report.id,
        );
        return cluster.isHotspot && report.id < cluster.nearbyReportIds[0];
      }),
    [reports],
  );

  return (
    <div className="map-container map-full">
      <MapContainer center={[26.56, 87.28]} zoom={10} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {showHotspots &&
          hotspots.map((report) => (
            <CircleMarker
              key={`hotspot-${report.id}`}
              center={[report.latitude, report.longitude]}
              radius={19}
              pathOptions={{
                color: "#b45309",
                weight: 2,
                fillColor: "#f59e0b",
                fillOpacity: 0.18,
              }}
            >
              <Popup>Repeat-report hotspot</Popup>
            </CircleMarker>
          ))}
        {showIndustries &&
          (industries as { id: string; name: string; latitude: number; longitude: number }[]).map(
            (industry) => (
              <CircleMarker
                key={industry.id}
                center={[industry.latitude, industry.longitude]}
                radius={7}
                pathOptions={{
                  color: "#fff",
                  weight: 1.5,
                  fillColor: "#1d1d1f",
                  fillOpacity: 0.8,
                }}
              >
                <Popup>
                  <strong>{industry.name}</strong>
                  <br />
                  <small>Candidate zone</small>
                </Popup>
              </CircleMarker>
            ),
          )}
        {showReports &&
          reports.map((report) => (
            <CircleMarker
              key={report.id}
              center={[report.latitude, report.longitude]}
              radius={9}
              eventHandlers={{ click: () => setSelected(report) }}
              pathOptions={{
                color: "#fff",
                weight: 2,
                fillColor: colors[report.extraction.source_category],
                fillOpacity: 0.95,
              }}
            >
              <Popup>
                <strong>{report.title}</strong>
                <br />
                <span>{report.extraction.source_category.replaceAll("_", " ")}</span>
              </Popup>
            </CircleMarker>
          ))}
      </MapContainer>

      <div className="map-layer-controls" aria-label="Map layers">
        <label>
          <input
            type="checkbox"
            checked={showReports}
            onChange={(event) => setShowReports(event.target.checked)}
          />
          Reports
        </label>
        <label>
          <input
            type="checkbox"
            checked={showIndustries}
            onChange={(event) => setShowIndustries(event.target.checked)}
          />
          Candidate zones
        </label>
        <label>
          <input
            type="checkbox"
            checked={showHotspots}
            onChange={(event) => setShowHotspots(event.target.checked)}
          />
          Hotspots
        </label>
      </div>

      {selected && (
        <div className="map-summary-sheet">
          <button
            type="button"
            aria-label="Close report summary"
            onClick={() => setSelected(null)}
            className="float-right min-h-11 px-3 type-button-utility text-[#0066cc]"
          >
            Close
          </button>
          <p className="type-caption-strong numeric-link text-[#0066cc]">
            {selected.id} · {selected.status}
          </p>
          <h3 className="mt-1 type-body-strong text-[#1d1d1f]">{selected.title}</h3>
          <p className="mt-1 type-caption text-[#7a7a7a]">
            {selected.place} · {selected.extraction.source_category.replaceAll("_", " ")}
          </p>
        </div>
      )}
    </div>
  );
}

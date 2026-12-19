"use client";

import { Fragment } from "react";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Candidate, CaseRecord } from "@/lib/models";

export default function CaseEvidenceMap({ record }: { record: CaseRecord }) {
  const origin: [number, number] = [record.latitude, record.longitude];
  return (
    <div className="map-container !h-72">
      <MapContainer center={origin} zoom={12} scrollWheelZoom className="h-full w-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <CircleMarker center={origin} radius={10} pathOptions={{ color: "#fff", weight: 2, fillColor: "#dc2626", fillOpacity: 1 }}>
          <Popup>Report location · {record.place}</Popup>
        </CircleMarker>
        {record.candidates.map((candidate: Candidate) => (
          <Fragment key={candidate.industryId}>
            <Polyline positions={[origin, [candidate.latitude, candidate.longitude]]} pathOptions={{ color: "#0f766e", opacity: 0.55, dashArray: "5 7" }} />
            <CircleMarker center={[candidate.latitude, candidate.longitude]} radius={9} pathOptions={{ color: "#fff", weight: 2, fillColor: "#0f766e", fillOpacity: 0.85 }}>
              <Popup>{candidate.name} · candidate zone only · {(candidate.probability * 100).toFixed(0)}% relative share</Popup>
            </CircleMarker>
          </Fragment>
        ))}
      </MapContainer>
    </div>
  );
}

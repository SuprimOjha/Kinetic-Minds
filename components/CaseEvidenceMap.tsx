"use client";

import { Fragment } from "react";
import L from "leaflet";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Candidate, CaseRecord } from "@/lib/models";

function pointAlongBearing(origin: [number, number], bearingDeg: number, distanceKm: number): [number, number] {
  const radiusKm = 6371;
  const bearing = bearingDeg * Math.PI / 180;
  const latitude = origin[0] * Math.PI / 180;
  const longitude = origin[1] * Math.PI / 180;
  const angularDistance = distanceKm / radiusKm;
  const nextLatitude = Math.asin(
    Math.sin(latitude) * Math.cos(angularDistance)
    + Math.cos(latitude) * Math.sin(angularDistance) * Math.cos(bearing),
  );
  const nextLongitude = longitude + Math.atan2(
    Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(latitude),
    Math.cos(angularDistance) - Math.sin(latitude) * Math.sin(nextLatitude),
  );
  return [nextLatitude * 180 / Math.PI, nextLongitude * 180 / Math.PI];
}

export default function CaseEvidenceMap({ record }: { record: CaseRecord }) {
  const origin: [number, number] = [record.latitude, record.longitude];
  const windFrom = record.weather.forecast?.windDirectionDeg;
  const windTravelBearing = windFrom === undefined ? undefined : (windFrom + 180) % 360;
  const windEndpoint = windTravelBearing === undefined ? undefined : pointAlongBearing(origin, windTravelBearing, 1.4);
  const windIcon = windTravelBearing === undefined ? undefined : L.divIcon({
    className: "kinetic-wind-arrow",
    html: `<span style="display:block;transform:rotate(${windTravelBearing}deg)">↑</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

  return (
    <div className="map-container !h-72">
      <MapContainer center={origin} zoom={12} scrollWheelZoom className="h-full w-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <CircleMarker center={origin} radius={10} pathOptions={{ color: "#fff", weight: 2, fillColor: "#dc2626", fillOpacity: 1 }}>
          <Popup>Report location · {record.place}</Popup>
        </CircleMarker>
        {windEndpoint && windIcon && <><Polyline positions={[origin, windEndpoint]} pathOptions={{ color: "#2563eb", weight: 3, opacity: 0.8 }} /><Marker position={windEndpoint} icon={windIcon}><Popup>Modelled wind travel direction · {(windTravelBearing ?? 0).toFixed(0)}°{record.weather.forecast?.simulated ? " · SIMULATED" : ""}</Popup></Marker></>}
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

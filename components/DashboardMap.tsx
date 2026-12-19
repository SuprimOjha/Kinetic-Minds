
"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

const reports = [
  {
    position: [26.4525, 87.2718] as [number, number],
    title: "Air quality complaint",
    category: "Air pollution",
  },
  {
    position: [26.455, 87.285] as [number, number],
    title: "Water quality complaint",
    category: "Water pollution",
  },
  {
    position: [26.438, 87.275] as [number, number],
    title: "Smoke observation",
    category: "Air pollution",
  },
];

export default function DashboardMap() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="flex h-[390px] items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500">
        Loading map...
      </div>
    );
  }

  return (
    <div className="map-container">
      <MapContainer
        center={[26.4525, 87.2718]}
        zoom={12}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {reports.map((report, index) => (
          <CircleMarker
            key={index}
            center={report.position}
            radius={9}
            pathOptions={{
              color: "#ffffff",
              weight: 2,
              fillColor:
                report.category === "Air pollution"
                  ? "#dc8a35"
                  : "#3987cf",
              fillOpacity: 0.9,
            }}
          >
            <Popup>
              <strong>{report.title}</strong>
              <br />
              <span>{report.category}</span>
              <br />
              <small>Illustrative demo report</small>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

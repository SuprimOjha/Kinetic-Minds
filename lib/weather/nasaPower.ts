import type { WeatherPoint } from "@/lib/models";

type NasaResponse = {
  properties?: {
    parameter?: Record<string, Record<string, number>>;
  };
};

function yyyymmdd(date: Date): string {
  return date.toISOString().slice(0, 10).replaceAll("-", "");
}

export async function getNasaPower(lat: number, lon: number, time: string): Promise<WeatherPoint> {
  const requested = new Date(time);
  if (!Number.isFinite(requested.getTime())) throw new Error("Invalid report date for NASA POWER request.");
  const day = yyyymmdd(requested);
  const url = new URL("https://power.larc.nasa.gov/api/temporal/daily/point");
  url.search = new URLSearchParams({
    parameters: "WS10M,WD10M,PRECTOTCORR",
    community: "RE",
    longitude: String(lon),
    latitude: String(lat),
    start: day,
    end: day,
    format: "JSON",
    "time-standard": "UTC",
  }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(8_000), next: { revalidate: 3600 } });
  if (!response.ok) throw new Error(`NASA POWER request failed (${response.status}).`);
  const data = await response.json() as NasaResponse;
  const parameters = data.properties?.parameter;
  const value = (key: string) => parameters?.[key]?.[day];
  const speedMs = value("WS10M");
  const direction = value("WD10M");
  const precipitation = value("PRECTOTCORR");
  if ([speedMs, direction, precipitation].some((item) => !Number.isFinite(item) || item === -999)) {
    throw new Error("NASA POWER data is not yet available for the requested date.");
  }
  return {
    windSpeedKmh: (speedMs as number) * 3.6,
    windDirectionDeg: direction as number,
    precipitationMm: precipitation as number,
    observedAt: day,
    source: "NASA POWER daily point (10 m; coarse grid)",
    simulated: false,
  };
}

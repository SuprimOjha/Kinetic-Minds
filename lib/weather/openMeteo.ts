import type { WeatherPoint } from "@/lib/models";

type OpenMeteoResponse = {
  hourly?: {
    time: string[];
    wind_speed_10m: number[];
    wind_direction_10m: number[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
  };
};

export async function getOpenMeteo(lat: number, lon: number, time: string): Promise<WeatherPoint> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    hourly: "wind_speed_10m,wind_direction_10m,temperature_2m,relative_humidity_2m",
    timezone: "UTC",
    wind_speed_unit: "kmh",
    past_days: "7",
    forecast_days: "1",
  }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(8_000), next: { revalidate: 900 } });
  if (!response.ok) throw new Error(`Open-Meteo request failed (${response.status}).`);
  const data = await response.json() as OpenMeteoResponse;
  if (!data.hourly?.time?.length) throw new Error("Open-Meteo returned no hourly weather.");
  const wanted = Date.parse(time);
  let nearest = 0;
  let delta = Number.POSITIVE_INFINITY;
  for (let index = 0; index < data.hourly.time.length; index += 1) {
    const currentDelta = Math.abs(Date.parse(`${data.hourly.time[index]}Z`) - wanted);
    if (currentDelta < delta) {
      nearest = index;
      delta = currentDelta;
    }
  }
  if (delta > 90 * 60 * 1000) throw new Error("Open-Meteo has no observation near the report time.");
  const reading = {
    windSpeedKmh: data.hourly.wind_speed_10m[nearest],
    windDirectionDeg: data.hourly.wind_direction_10m[nearest],
    temperatureC: data.hourly.temperature_2m[nearest],
    humidityPct: data.hourly.relative_humidity_2m[nearest],
  };
  if (Object.values(reading).some((value) => !Number.isFinite(value))) throw new Error("Open-Meteo weather values are incomplete.");
  return { ...reading, observedAt: `${data.hourly.time[nearest]}Z`, source: "Open-Meteo forecast/model", simulated: false };
}

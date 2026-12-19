import type { WeatherContext, WeatherPoint } from "@/lib/models";
import { getFirmsDetections } from "@/lib/weather/firms";
import { getNasaPower } from "@/lib/weather/nasaPower";
import { getOpenMeteo } from "@/lib/weather/openMeteo";

const useFixtures = process.env.USE_FIXTURES === "true";

function fixture(label: string, time: string): WeatherPoint {
  if (label === "forecast") {
    return {
      windSpeedKmh: 8,
      windDirectionDeg: 315,
      temperatureC: 25,
      humidityPct: 62,
      observedAt: `SIMULATED ${time}`,
      source: "SIMULATED Open-Meteo fixture",
      simulated: true,
    };
  }
  return {
    windSpeedKmh: 5.4,
    windDirectionDeg: 300,
    precipitationMm: 0,
    observedAt: "SIMULATED fixture date",
    source: "SIMULATED NASA POWER fixture (coarse-grid context)",
    simulated: true,
  };
}

function angularDifference(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

export async function getWeatherContext(lat: number, lon: number, time: string): Promise<WeatherContext> {
  if (useFixtures) {
    return {
      forecast: fixture("forecast", time),
      nasaPower: fixture("nasa", time),
      firms: { status: "not_configured", detections: [], checkedAt: new Date().toISOString() },
      simulated: true,
      lowConfidence: true,
      windUsed: "SIMULATED",
    };
  }

  const [forecastResult, nasaResult, firmsResult] = await Promise.allSettled([
    getOpenMeteo(lat, lon, time),
    getNasaPower(lat, lon, time),
    getFirmsDetections(lat, lon, time),
  ]);
  const forecast = forecastResult.status === "fulfilled" ? forecastResult.value : null;
  const nasaPower = nasaResult.status === "fulfilled" ? nasaResult.value : null;
  const firms = firmsResult.status === "fulfilled"
    ? firmsResult.value
    : { status: "unavailable" as const, detections: [], checkedAt: new Date().toISOString() };
  const lowConfidence = !forecast || !nasaPower ||
    (forecast.windDirectionDeg !== undefined && nasaPower.windDirectionDeg !== undefined &&
      angularDifference(forecast.windDirectionDeg, nasaPower.windDirectionDeg) > 60);
  return {
    forecast,
    nasaPower,
    firms,
    simulated: false,
    lowConfidence,
    windUsed: forecast ? "Open-Meteo" : "unavailable",
  };
}

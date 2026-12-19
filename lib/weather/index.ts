import type { WeatherContext, WeatherPoint } from "@/lib/models";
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
  let forecast: WeatherPoint;
  let nasaPower: WeatherPoint;
  if (useFixtures) {
    forecast = fixture("forecast", time);
    nasaPower = fixture("nasa", time);
  } else {
    const [forecastResult, nasaResult] = await Promise.allSettled([
      getOpenMeteo(lat, lon, time),
      getNasaPower(lat, lon, time),
    ]);
    forecast = forecastResult.status === "fulfilled" ? forecastResult.value : fixture("forecast", time);
    nasaPower = nasaResult.status === "fulfilled" ? nasaResult.value : fixture("nasa", time);
  }
  const lowConfidence = forecast.simulated || nasaPower.simulated ||
    (forecast.windDirectionDeg !== undefined && nasaPower.windDirectionDeg !== undefined &&
      angularDifference(forecast.windDirectionDeg, nasaPower.windDirectionDeg) > 60);
  return {
    forecast,
    nasaPower,
    simulated: forecast.simulated || nasaPower.simulated,
    lowConfidence,
    windUsed: forecast.simulated ? "SIMULATED" : "Open-Meteo",
  };
}

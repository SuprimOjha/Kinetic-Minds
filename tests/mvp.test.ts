import { afterEach, describe, expect, it, vi } from "vitest";
import { extractionSchema, reportInputSchema, verificationInputSchema } from "../lib/models";
import { findNearbyCluster } from "../lib/cluster";
import { angularDifference, bearingDegrees, distanceKm, rankUpwindCandidates } from "../lib/upwind";
import { getOpenMeteo } from "../lib/weather/openMeteo";
import { parseFirmsCsv } from "../lib/weather/firms";

afterEach(() => vi.unstubAllGlobals());

const origin = { latitude: 26.4525, longitude: 87.2718 };

describe("report validation", () => {
  it("accepts a report with a local-corridor location", () => {
    expect(reportInputSchema.safeParse({
      text: "Dark smoke was visible over the neighborhood at around eight this morning.",
      latitude: origin.latitude,
      longitude: origin.longitude,
      time: "2026-12-19T02:30:00.000Z",
      language: "English",
    }).success).toBe(true);
  });

  it("rejects coordinates outside the service area", () => {
    expect(reportInputSchema.safeParse({
      text: "Smoke was observed in the neighborhood.",
      latitude: 1,
      longitude: 87,
      time: "2026-12-19T02:30:00.000Z",
    }).success).toBe(false);
  });
});

describe("AI extraction schema", () => {
  it("rejects confidence outside the 0..1 range", () => {
    expect(extractionSchema.safeParse({
      time: "unknown",
      place: "Biratnagar",
      symptoms: ["reported smoke"],
      plume_color: null,
      plume_height_estimate: null,
      source_category: "smoke",
      missing_fields: [],
      confidence: 1.5,
      language: "English",
    }).success).toBe(false);
  });
});

describe("officer verification schema", () => {
  it("requires all four human review checks", () => {
    const base = {
      note: "Reviewed the report and supporting context.",
      checklist: [
        { item: "Report and photo consistency", checked: true },
        { item: "Location plausibility", checked: true },
        { item: "Weather context", checked: true },
        { item: "Duplicate check", checked: true },
      ],
    };
    expect(verificationInputSchema.safeParse(base).success).toBe(true);
    expect(verificationInputSchema.safeParse({ ...base, checklist: base.checklist.slice(0, 3) }).success).toBe(false);
  });
});

describe("Open-Meteo forecast lookup", () => {
  it("searches past the first hourly row before rejecting a time", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        hourly: {
          time: ["2026-12-12T00:00", "2026-12-19T11:00"],
          wind_speed_10m: [6, 8],
          wind_direction_10m: [300, 315],
          temperature_2m: [24, 17.9],
          relative_humidity_2m: [62, 70],
        },
      }),
    }));

    const reading = await getOpenMeteo(26.4525, 87.2718, "2026-12-19T11:30:00.000Z");
    expect(reading.observedAt).toBe("2026-12-19T11:00Z");
    expect(reading.temperatureC).toBe(17.9);
    expect(reading.simulated).toBe(false);
  });
});

describe("deterministic upwind ranking", () => {
  const points = [
    { id: "north", name: "Demo north zone", latitude: origin.latitude + 0.01, longitude: origin.longitude },
    { id: "east", name: "Demo east zone", latitude: origin.latitude, longitude: origin.longitude + 0.01 },
    { id: "south", name: "Demo south zone", latitude: origin.latitude - 0.01, longitude: origin.longitude },
  ];

  it("calculates great-circle distance in kilometres", () => {
    expect(distanceKm({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 })).toBeCloseTo(111.19, 1);
  });

  it("calculates known cardinal bearings", () => {
    expect(bearingDegrees({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 })).toBeCloseTo(90, 0);
    expect(angularDifference(5, 355)).toBe(10);
  });

  it("keeps candidate zones only inside the wind-from cone", () => {
    const result = rankUpwindCandidates(origin, 0, 10, points);
    expect(result.candidates.map((item) => item.industryId)).toEqual(["north"]);
  });

  it("normalizes relative candidate probabilities to one", () => {
    const result = rankUpwindCandidates(origin, 0, 10, [points[0], {
      id: "north-east",
      name: "Demo north-east zone",
      latitude: origin.latitude + 0.01,
      longitude: origin.longitude + 0.003,
    }]);
    expect(result.candidates.length).toBe(2);
    expect(result.candidates.reduce((sum, item) => sum + item.probability, 0)).toBeCloseTo(1);
  });
});

describe("upwind confidence tiers and cone edges", () => {
  const north = { id: "north", name: "Demo north zone", latitude: origin.latitude + 0.01, longitude: origin.longitude };
  const south = { id: "south", name: "Demo south zone", latitude: origin.latitude - 0.01, longitude: origin.longitude };
  const northEast = {
    id: "north-east",
    name: "Demo north-east zone",
    latitude: origin.latitude + 0.01,
    longitude: origin.longitude + 0.003,
  };

  it("calculates the remaining cardinal bearings", () => {
    expect(bearingDegrees(origin, { latitude: origin.latitude + 0.01, longitude: origin.longitude })).toBeCloseTo(0, 0);
    expect(bearingDegrees(origin, { latitude: origin.latitude - 0.01, longitude: origin.longitude })).toBeCloseTo(180, 0);
    expect(bearingDegrees(origin, { latitude: origin.latitude, longitude: origin.longitude - 0.01 })).toBeCloseTo(270, 0);
  });

  it("reports zero distance for identical points", () => {
    expect(distanceKm(origin, origin)).toBe(0);
  });

  it("reports low confidence when the wind is too calm to trust a direction", () => {
    const result = rankUpwindCandidates(origin, 0, 3, [north]);
    expect(result.candidates.length).toBe(1);
    expect(result.confidence).toBe("low");
  });

  it("reports medium confidence for a single candidate in usable wind", () => {
    const result = rankUpwindCandidates(origin, 0, 10, [north]);
    expect(result.candidates.length).toBe(1);
    expect(result.candidates[0].probability).toBeCloseTo(1);
    expect(result.confidence).toBe("medium");
  });

  it("reports high confidence with at least two candidates in strong wind", () => {
    const result = rankUpwindCandidates(origin, 0, 20, [north, northEast]);
    expect(result.candidates.length).toBe(2);
    expect(result.confidence).toBe("high");
  });

  it("sorts candidate zones by descending relative score", () => {
    const result = rankUpwindCandidates(origin, 0, 20, [northEast, north]);
    expect(result.candidates.map((item) => item.industryId)).toEqual(["north", "north-east"]);
  });

  it("excludes zones downwind or outside the wind-from cone", () => {
    const result = rankUpwindCandidates(origin, 0, 20, [south, {
      id: "far-east",
      name: "Demo far east zone",
      latitude: origin.latitude,
      longitude: origin.longitude + 0.01,
    }]);
    expect(result.candidates).toEqual([]);
    expect(result.confidence).toBe("low");
  });
});

describe("NASA FIRMS CSV filtering", () => {
  it("keeps only detections within 10 km and the preceding 24 hours", () => {
    const csv = [
      "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight",
      "26.4530,87.2720,300,1,1,2026-12-19,0300,N,VIIRS,nominal,2,280,4.2,D",
      "26.7000,87.2720,300,1,1,2026-12-19,0300,N,VIIRS,high,2,280,8.1,D",
      "26.4530,87.2720,300,1,1,2026-12-18,0100,N,VIIRS,low,2,280,2.1,D",
    ].join("\n");
    const detections = parseFirmsCsv(csv, origin, "2026-12-19T12:00:00.000Z");
    expect(detections).toHaveLength(1);
    expect(detections[0].confidence).toBe("nominal");
    expect(detections[0].fireRadiativePower).toBe(4.2);
  });

  it("returns no detections for a header-only response", () => {
    const csv = "latitude,longitude,acq_date,acq_time,confidence,satellite";
    expect(parseFirmsCsv(csv, origin, "2026-12-19T12:00:00.000Z")).toEqual([]);
  });
});

describe("repeat-report clustering", () => {
  it("flags multiple reports in one 500m grid cell and 6-hour window", () => {
    const reports = [
      { id: "a", ...origin, time: "2026-12-19T01:00:00.000Z" },
      { id: "b", latitude: origin.latitude + 0.0002, longitude: origin.longitude + 0.0002, time: "2026-12-19T02:00:00.000Z" },
      { id: "c", latitude: origin.latitude + 0.0003, longitude: origin.longitude + 0.0001, time: "2026-12-19T03:00:00.000Z" },
    ];
    const result = findNearbyCluster({ ...origin, time: "2026-12-19T01:30:00.000Z" }, reports, "a");
    expect(result.count).toBe(3);
    expect(result.isHotspot).toBe(true);
  });

  it("does not cluster reports outside the time window", () => {
    const result = findNearbyCluster(
      { ...origin, time: "2026-12-19T12:00:00.000Z" },
      [{ id: "old", ...origin, time: "2026-12-19T01:00:00.000Z" }],
    );
    expect(result.count).toBe(1);
    expect(result.isHotspot).toBe(false);
  });
});

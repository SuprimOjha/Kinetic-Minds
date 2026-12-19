import { describe, expect, it } from "vitest";
import { extractionSchema, reportInputSchema } from "../lib/models";
import { findNearbyCluster } from "../lib/cluster";
import { angularDifference, bearingDegrees, rankUpwindCandidates } from "../lib/upwind";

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

describe("deterministic upwind ranking", () => {
  const points = [
    { id: "north", name: "Demo north zone", latitude: origin.latitude + 0.01, longitude: origin.longitude },
    { id: "east", name: "Demo east zone", latitude: origin.latitude, longitude: origin.longitude + 0.01 },
    { id: "south", name: "Demo south zone", latitude: origin.latitude - 0.01, longitude: origin.longitude },
  ];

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

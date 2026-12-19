import { describe, expect, it } from "vitest";
import { reportSchema } from "../lib/models";
import { haversineDistance, rankCandidateZones } from "../lib/geospatial";
import { parseAiAnalysis } from "../lib/analysis";

const validReport = {
  title: "Visible smoke near an industrial road",
  category: "air",
  description: "A visible smoke plume was observed for several minutes. This description contains no verified measurements.",
  latitude: 26.4525,
  longitude: 87.2718,
  observedAt: "2026-12-18T08:30",
  locationText: "Biratnagar, Morang",
  language: "English",
};

describe("report validation", () => {
  it("accepts a valid community report", () => {
    expect(reportSchema.safeParse(validReport).success).toBe(true);
  });

  it("rejects out-of-range coordinates", () => {
    expect(reportSchema.safeParse({ ...validReport, latitude: 1 }).success).toBe(false);
  });
});

describe("AI response parsing", () => {
  it("parses and validates structured analysis", () => {
    const result = parseAiAnalysis(JSON.stringify({
      pollutionCategory: "air",
      reportedObservations: ["Visible smoke"],
      potentialEnvironmentalConcerns: ["Air quality"],
      relevantLocationDetails: ["Biratnagar area"],
      missingInformation: ["Duration"],
      suggestedFollowUpQuestions: ["How long did the smoke persist?"],
      confidence: "low",
      uncertainty: "No measurements or verified evidence were supplied.",
      bilingualSummary: { english: "Smoke was observed.", nepali: "धुवाँ देखिएको छ।" },
    }));
    expect(result.confidence).toBe("low");
  });

  it("rejects invalid provider JSON", () => {
    expect(() => parseAiAnalysis("{not-json")).toThrow();
  });
});

describe("geospatial calculations", () => {
  it("returns zero distance for identical points", () => {
    expect(haversineDistance(
      { latitude: 26.4525, longitude: 87.2718 },
      { latitude: 26.4525, longitude: 87.2718 },
    )).toBe(0);
  });

  it("ranks candidate zones deterministically", () => {
    const origin = { latitude: 26.4525, longitude: 87.2718 };
    const ranked = rankCandidateZones(origin, [
      { latitude: 26.438, longitude: 87.275 },
      { latitude: 26.462, longitude: 87.267 },
    ]);
    expect(ranked).toHaveLength(2);
    expect(ranked[0].distanceKm).toBeLessThanOrEqual(ranked[1].distanceKm);
  });
});

import { describe, expect, it } from "vitest";
import type { CaseRecord } from "../lib/models";
import { canAccessCase, publicCaseRecord, type StaffSession } from "../lib/staff-auth";

const sampleCase = {
  id: "KT-PRIVATE-001",
  title: "A resident's identifying report title",
  text: "A detailed report that should not be public.",
  latitude: 26.452512,
  longitude: 87.271812,
  place: "26.45251, 87.27181",
  time: "2026-12-19T10:00:00+05:45",
  status: "new",
  createdAt: "2026-12-19T10:00:00+05:45",
  isDemo: true,
  imageDataUrl: "data:image/jpeg;base64,PRIVATE_IMAGE",
  extraction: {
    time: "10:00",
    place: "Exact private location",
    symptoms: ["Private report detail"],
    plume_color: null,
    plume_height_estimate: null,
    source_category: "smoke",
    missing_fields: [],
    confidence: 0.7,
    language: "English",
  },
  evidenceSummary: "Private evidence summary.",
  verificationNote: "Private officer note.",
  notice: { nepali: "Private draft", english: "Private draft", status: "draft" },
  weather: { forecast: null, nasaPower: null, simulated: true, lowConfidence: true, windUsed: "SIMULATED" },
  candidates: [],
  candidateConfidence: "low",
  authority: { id: "ward-a", name: "Demo Authority A", municipality: "Biratnagar", latitude: 26.45, longitude: 87.27, scope: "Demo area", isDemo: true },
  cluster: { count: 1, windowHours: 6, isHotspot: false, nearbyReportIds: [], simulated: true },
  verification: [],
  timeline: [{ status: "new", at: "2026-12-19T10:00:00+05:45", note: "Private note" }],
} as unknown as CaseRecord;

const demoOfficer: StaffSession = {
  userId: "demo-user",
  email: "demo@example.invalid",
  role: "officer",
  authorityId: "ward-a",
  isDemo: true,
  displayName: "Demo Officer",
};

describe("public case privacy projection", () => {
  it("removes report text, photo data, officer notes and draft notices", () => {
    const safe = publicCaseRecord(sampleCase);
    expect(safe.text).not.toContain("detailed report");
    expect(safe.imageDataUrl).toBeUndefined();
    expect(safe.verificationNote).toBeUndefined();
    expect(safe.notice).toBeUndefined();
    expect(safe.evidenceSummary).not.toContain("Private");
    expect(safe.title).toBe("Environmental observation report");
  });

  it("rounds exact coordinates and replaces exact place text", () => {
    const safe = publicCaseRecord(sampleCase);
    expect(safe.latitude).toBe(26.45);
    expect(safe.longitude).toBe(87.27);
    expect(safe.place).toBe("Biratnagar");
    expect(safe.extraction.place).toBe("Biratnagar");
  });
});

describe("officer case access", () => {
  it("limits demo officers to demo records", () => {
    expect(canAccessCase(demoOfficer, sampleCase)).toBe(true);
    expect(canAccessCase(demoOfficer, { ...sampleCase, isDemo: false })).toBe(false);
  });

  it("limits officers to their assigned authority when one is set", () => {
    expect(canAccessCase(demoOfficer, sampleCase)).toBe(true);
    expect(canAccessCase(demoOfficer, {
      ...sampleCase,
      authority: { ...sampleCase.authority!, id: "ward-b" },
    })).toBe(false);
  });

  it("allows an administrator to access records across authorities", () => {
    expect(canAccessCase({ ...demoOfficer, role: "admin" }, { ...sampleCase, isDemo: false })).toBe(true);
  });
});

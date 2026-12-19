import { afterEach, describe, expect, it, vi } from "vitest";
import { checkSubmissionRate, submissionClientAddress } from "../lib/rate-limit";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function stubSupabaseFetch(recentIds: string[]) {
  return vi.fn(async (_input: unknown, init?: { method?: string }) => {
    const method = init?.method ?? "GET";
    if (method === "GET") {
      return { ok: true, status: 200, text: async () => JSON.stringify(recentIds.map((id) => ({ id }))) };
    }
    return { ok: true, status: 201, text: async () => "" };
  });
}

describe("in-memory submission rate limiting", () => {
  it("allows the first five submissions and blocks the sixth inside the window", async () => {
    for (let count = 0; count < 5; count++) {
      expect(await checkSubmissionRate("mem-a", 1_000 + count)).toBe(true);
    }
    expect(await checkSubmissionRate("mem-a", 1_000 + 5)).toBe(false);
  });

  it("resets the window after sixty seconds", async () => {
    for (let count = 0; count < 5; count++) {
      await checkSubmissionRate("mem-b", 2_000 + count);
    }
    expect(await checkSubmissionRate("mem-b", 2_000 + 5)).toBe(false);
    expect(await checkSubmissionRate("mem-b", 2_000 + 61_000)).toBe(true);
  });
});

describe("supabase-backed submission rate limiting", () => {
  it("counts durable window rows and denies submissions past the cap", async () => {
    vi.stubEnv("SUPABASE_URL", "https://supabase.test");
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_test");
    vi.stubGlobal("fetch", stubSupabaseFetch(["1", "2", "3", "4", "5"]));
    expect(await checkSubmissionRate("remote-a", 5_000)).toBe(true);
    vi.stubGlobal("fetch", stubSupabaseFetch(["1", "2", "3", "4", "5", "6"]));
    expect(await checkSubmissionRate("remote-a", 6_000)).toBe(false);
  });

  it("falls back to the in-memory window when the store is unavailable", async () => {
    vi.stubEnv("SUPABASE_URL", "https://supabase.test");
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_test");
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("store down");
    }));
    for (let count = 0; count < 5; count++) {
      expect(await checkSubmissionRate("remote-b", 7_000 + count)).toBe(true);
    }
    expect(await checkSubmissionRate("remote-b", 7_000 + 5)).toBe(false);
  });
});

describe("client address extraction", () => {
  it("prefers the Netlify connection header over forwarded lists", () => {
    const netlify = new Request("https://kinetic.test/api/analyze", {
      headers: { "x-nf-client-connection-ip": "203.0.113.9", "x-forwarded-for": "198.51.100.7, 10.0.0.1" },
    });
    expect(submissionClientAddress(netlify)).toBe("203.0.113.9");
    const forwarded = new Request("https://kinetic.test/api/analyze", {
      headers: { "x-forwarded-for": "198.51.100.7, 10.0.0.1" },
    });
    expect(submissionClientAddress(forwarded)).toBe("198.51.100.7");
  });
});

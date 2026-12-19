import { createHash } from "node:crypto";
import { isSupabaseConfigured, supabaseRequest } from "./repository";

// Submissions are limited to 5 per client address per 60 seconds. When the
// server-only Supabase key is configured the counter lives in the
// submission_rate_limits table (migration 005), so the window is shared
// across serverless instances; otherwise the limiter falls back to
// per-process memory, matching the original behaviour.
const windowMs = 60_000;
const maxSubmissions = 5;
const cleanupAfterMs = 3_600_000;

export function submissionClientAddress(request: Request): string {
  return request.headers.get("x-nf-client-connection-ip")?.trim()
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "unknown";
}

const hits = new Map<string, { count: number; resetAt: number }>();

function allowInMemory(address: string, now: number): boolean {
  const current = hits.get(address);
  if (!current || current.resetAt < now) {
    hits.set(address, { count: 1, resetAt: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= maxSubmissions;
}

// Only a salted hash of the address is stored, never the address itself.
function clientHash(address: string): string {
  const salt = process.env.RATE_LIMIT_HASH_SECRET?.trim()
    || process.env.SUPABASE_SECRET_KEY?.trim()
    || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    || "";
  return createHash("sha256").update(`${salt}:${address}`).digest("hex");
}

// Insert first, then count the rows inside the window. Concurrent requests
// may both pass before either row is counted, which is acceptable for abuse
// resistance; the check is not used as a quota guarantee.
async function allowViaSupabase(hash: string, now: number): Promise<boolean> {
  const windowStart = new Date(now - windowMs).toISOString();
  await supabaseRequest("submission_rate_limits", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ client_hash: hash }),
  });
  const recent = await supabaseRequest<{ id: string }[]>(
    `submission_rate_limits?client_hash=eq.${hash}&created_at=gte.${encodeURIComponent(windowStart)}&select=id&limit=${maxSubmissions + 1}`,
  );
  // Best-effort cleanup of expired counters; a failure here never blocks a report.
  const cutoff = new Date(now - cleanupAfterMs).toISOString();
  await supabaseRequest(`submission_rate_limits?created_at=lt.${encodeURIComponent(cutoff)}`, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" },
  });
  return (recent?.length ?? 0) <= maxSubmissions;
}

export async function checkSubmissionRate(address: string, now: number = Date.now()): Promise<boolean> {
  if (!isSupabaseConfigured()) return allowInMemory(address, now);
  try {
    return await allowViaSupabase(clientHash(address), now);
  } catch (error) {
    console.error("Durable submission rate limiting unavailable; using the in-memory window", error);
    return allowInMemory(address, now);
  }
}

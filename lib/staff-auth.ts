import { createHmac, timingSafeEqual } from "node:crypto";
import type { CaseRecord } from "@/lib/models";

export type StaffSession = {
  userId: string;
  email: string;
  role: "officer" | "admin";
  authorityId: string | null;
  isDemo: boolean;
  displayName: string | null;
};

type SupabaseUser = { id: string; email?: string };
type Profile = {
  id: string;
  role: "officer" | "admin";
  authority_id: string | null;
  is_demo: boolean;
  display_name: string | null;
};

export function supabaseAuthConfig() {
  const url = process.env.SUPABASE_URL?.trim();
  const apiKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim()
    || process.env.SUPABASE_ANON_KEY?.trim()
    || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return url && apiKey ? { url: url.replace(/\/+$/, ""), apiKey } : null;
}

// --- Local officer mode ---------------------------------------------------
// When Supabase Auth is not configured (self-hosted or sandbox deployments),
// officer sign-in can fall back to server-configured local accounts. Sessions
// are HMAC-signed stateless tokens in the same kt_access_token cookie; the
// secret and the account credentials never reach the browser. When Supabase
// IS configured this whole path is inert.

type LocalAccount = {
  email: string;
  password: string;
  role: "officer" | "admin";
  isDemo: boolean;
  displayName: string;
};

export function localAccounts(): LocalAccount[] {
  const adminEmail = process.env.LOCAL_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.LOCAL_ADMIN_PASSWORD ?? "";
  const demoEmail = process.env.LOCAL_DEMO_EMAIL?.trim().toLowerCase();
  const demoPassword = process.env.LOCAL_DEMO_PASSWORD ?? "";
  const accounts: LocalAccount[] = [];
  if (adminEmail && adminPassword) {
    accounts.push({
      email: adminEmail,
      password: adminPassword,
      role: "admin",
      isDemo: false,
      displayName: process.env.LOCAL_ADMIN_NAME?.trim() || "Local Administrator",
    });
  }
  if (demoEmail && demoPassword) {
    accounts.push({
      email: demoEmail,
      password: demoPassword,
      role: "officer",
      isDemo: true,
      displayName: process.env.LOCAL_DEMO_NAME?.trim() || "Demo Officer",
    });
  }
  return accounts;
}

function sessionSecret(): string | null {
  const secret = process.env.LOCAL_SESSION_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : null;
}

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function signPayload(payload: string, secret: string): string {
  return base64url(createHmac("sha256", secret).update(payload).digest());
}

function constantTimeEqual(a: string, b: string): boolean {
  const left = createHmac("sha256", "compare").update(a).digest();
  const right = createHmac("sha256", "compare").update(b).digest();
  return timingSafeEqual(left, right);
}

export function localAccountFor(email: string, password: string): LocalAccount | null {
  const account = localAccounts().find((item) => item.email === email.trim().toLowerCase());
  if (!account) return null;
  return constantTimeEqual(account.password, password) ? account : null;
}

export function issueLocalSession(account: LocalAccount): { token: string; maxAge: number } {
  const secret = sessionSecret();
  if (!secret) throw new Error("LOCAL_SESSION_SECRET must be set to at least 16 characters.");
  const maxAge = 3600;
  const payload = base64url(JSON.stringify({
    sub: `local-${account.role}-${account.email}`,
    email: account.email,
    role: account.role,
    authorityId: null,
    isDemo: account.isDemo,
    displayName: account.displayName,
    exp: Math.floor(Date.now() / 1000) + maxAge,
  }));
  return { token: `${payload}.${signPayload(payload, secret)}`, maxAge };
}

function verifyLocalSession(token: string): StaffSession | null {
  const secret = sessionSecret();
  if (!secret) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = signPayload(payload, secret);
  if (!constantTimeEqual(signature, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")) as {
      sub?: string; email?: string; role?: string; authorityId?: string | null;
      isDemo?: boolean; displayName?: string | null; exp?: number;
    };
    if (!decoded.sub || !decoded.email || !decoded.role || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    if (!["officer", "admin"].includes(decoded.role)) return null;
    return {
      userId: decoded.sub,
      email: decoded.email,
      role: decoded.role === "admin" ? "admin" : "officer",
      authorityId: decoded.authorityId ?? null,
      isDemo: Boolean(decoded.isDemo),
      displayName: decoded.displayName ?? null,
    };
  } catch {
    return null;
  }
}

function sessionToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) return authorization.slice(7).trim() || null;
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)kt_access_token=([^;]+)/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

export async function profileForUser(user: SupabaseUser, accessToken: string, config: { url: string; apiKey: string }): Promise<Profile | null> {
  const query = new URLSearchParams({
    select: "id,role,authority_id,is_demo,display_name",
    id: `eq.${user.id}`,
    limit: "1",
  });
  const response = await fetch(`${config.url}/rest/v1/profiles?${query}`, {
    headers: { apikey: config.apiKey, Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  const profiles = await response.json() as Profile[];
  return profiles[0] ?? null;
}

export async function getStaffSession(request: Request): Promise<StaffSession | null> {
  const config = supabaseAuthConfig();
  const token = sessionToken(request);
  if (!token) return null;

  // Supabase-backed sessions remain the production path.
  if (config) {
    try {
      const response = await fetch(`${config.url}/auth/v1/user`, {
        headers: { apikey: config.apiKey, Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!response.ok) return null;
      const user = await response.json() as SupabaseUser;
      if (!user.id) return null;
      const profile = await profileForUser(user, token, config);
      if (!profile || !["officer", "admin"].includes(profile.role)) return null;
      return {
        userId: user.id,
        email: user.email ?? "",
        role: profile.role,
        authorityId: profile.authority_id,
        isDemo: profile.is_demo,
        displayName: profile.display_name,
      };
    } catch {
      return null;
    }
  }

  // Without Supabase Auth, accept signed local officer sessions only.
  return verifyLocalSession(token);
}

export function canAccessCase(session: StaffSession, record: CaseRecord): boolean {
  if (session.role === "admin") return true;
  if (session.isDemo !== record.isDemo) return false;
  if (session.authorityId && record.authority?.id !== session.authorityId) return false;
  return true;
}

export function publicCaseRecord(record: CaseRecord): CaseRecord {
  const rounded = (value: number) => Math.round(value * 100) / 100;
  const publicPlace = record.authority?.municipality || "Sunsari–Morang corridor";
  return {
    ...record,
    title: "Environmental observation report",
    latitude: rounded(record.latitude),
    longitude: rounded(record.longitude),
    place: publicPlace,
    text: "A resident submitted an environmental observation. Detailed report text is available only to an authorized officer.",
    imageDataUrl: undefined,
    imageCloudinaryPublicId: undefined,
    imageCloudinaryFormat: undefined,
    extraction: {
      ...record.extraction,
      place: publicPlace,
      symptoms: ["Resident-submitted observation; detailed report content is restricted."],
    },
    evidenceSummary: "Public tracking view. Detailed evidence is available only to an authorized officer.",
    verificationNote: undefined,
    notice: undefined,
    timeline: record.timeline.map((item) => ({
      ...item,
      note: item.status === "approved" ? "A human officer approved the notice. It has not been sent by this application." : item.status === "new" ? "Report received; review is pending." : `Case status updated: ${item.status}.`,
    })),
  };
}

export function cookieHeader(token: string, maxAge: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `kt_access_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${Math.max(0, Math.min(maxAge, 3600))}${secure}`;
}

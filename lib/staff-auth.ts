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
  if (!config || !token) return null;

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
    imageStoragePath: undefined,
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

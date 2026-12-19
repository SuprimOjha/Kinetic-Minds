import { z } from "zod";
import { cookieHeader, issueLocalSession, localAccountFor, profileForUser, supabaseAuthConfig } from "@/lib/staff-auth";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(256),
});

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter a valid officer email and password." }, { status: 400 });
  const config = supabaseAuthConfig();

  // Local officer mode: server-configured accounts when Supabase Auth is absent.
  // Never active on Netlify: managed deployments always use Supabase Auth.
  if (!config) {
    if (process.env.NETLIFY === "true") {
      return Response.json({ error: "Officer authentication is not configured on the server." }, { status: 503 });
    }
    const account = localAccountFor(parsed.data.email, parsed.data.password);
    if (!account) return Response.json({ error: "Sign-in failed. Check your officer credentials." }, { status: 401 });
    try {
      const { token, maxAge } = issueLocalSession(account);
      const result = Response.json({
        signedIn: true,
        officer: { displayName: account.displayName, role: account.role, isDemo: account.isDemo },
      });
      result.headers.append("Set-Cookie", cookieHeader(token, maxAge));
      return result;
    } catch (error) {
      console.error("Local officer sign-in failed", error);
      return Response.json({ error: "Officer sign-in is temporarily unavailable." }, { status: 503 });
    }
  }

  try {
    const response = await fetch(`${config.url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: config.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return Response.json({ error: "Sign-in failed. Check your officer credentials." }, { status: 401 });
    const auth = await response.json() as {
      access_token?: string;
      expires_in?: number;
      user?: { id: string; email?: string };
    };
    if (!auth.access_token || !auth.user?.id) return Response.json({ error: "Supabase returned an incomplete sign-in response." }, { status: 502 });
    const profile = await profileForUser(auth.user, auth.access_token, config);
    if (!profile || !["officer", "admin"].includes(profile.role)) {
      return Response.json({ error: "This account does not have an authorized officer profile." }, { status: 403 });
    }
    const result = Response.json({
      signedIn: true,
      officer: { displayName: profile.display_name, role: profile.role, isDemo: profile.is_demo },
    });
    result.headers.append("Set-Cookie", cookieHeader(auth.access_token, auth.expires_in ?? 3600));
    return result;
  } catch (error) {
    console.error("Officer sign-in failed", error);
    return Response.json({ error: "Officer sign-in is temporarily unavailable." }, { status: 502 });
  }
}

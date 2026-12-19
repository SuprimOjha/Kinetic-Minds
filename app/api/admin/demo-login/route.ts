import { cookieHeader, issueLocalSession, localAccounts, profileForUser, supabaseAuthConfig } from "@/lib/staff-auth";

export async function POST() {
  const config = supabaseAuthConfig();
  const email = process.env.DEMO_OFFICER_EMAIL?.trim();
  const password = process.env.DEMO_OFFICER_PASSWORD;

  // Local officer mode: the dedicated demo account comes from LOCAL_DEMO_*.
  // Never active on Netlify: managed deployments always use Supabase Auth.
  if (!config) {
    if (process.env.NETLIFY === "true") {
      return Response.json({ error: "The demo officer account is not configured on the server." }, { status: 503 });
    }
    if (!email || !password) {
      return Response.json({ error: "The demo officer account is not configured on the server." }, { status: 503 });
    }
    const demo = localAccounts().find((account) => account.role === "officer" && account.isDemo);
    const matches = demo && email.trim().toLowerCase() === demo.email
      && process.env.DEMO_OFFICER_PASSWORD === process.env.LOCAL_DEMO_PASSWORD;
    if (!demo || !matches) {
      return Response.json({ error: "Demo officer sign-in failed. Check the server-side demo account setup." }, { status: 401 });
    }
    try {
      const { token, maxAge } = issueLocalSession(demo);
      const result = Response.json({
        signedIn: true,
        officer: { displayName: demo.displayName, role: demo.role, isDemo: true },
      });
      result.headers.append("Set-Cookie", cookieHeader(token, maxAge));
      return result;
    } catch (error) {
      console.error("Local demo officer sign-in failed", error);
      return Response.json({ error: "Demo sign-in is temporarily unavailable." }, { status: 503 });
    }
  }

  if (!email || !password) {
    return Response.json({ error: "The demo officer account is not configured on the server." }, { status: 503 });
  }

  try {
    const response = await fetch(`${config.url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: config.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return Response.json({ error: "Demo officer sign-in failed. Check the server-side demo account setup." }, { status: 401 });

    const auth = await response.json() as {
      access_token?: string;
      expires_in?: number;
      user?: { id: string; email?: string };
    };
    if (!auth.access_token || !auth.user?.id) {
      return Response.json({ error: "Supabase returned an incomplete sign-in response." }, { status: 502 });
    }

    const profile = await profileForUser(auth.user, auth.access_token, config);
    if (!profile || profile.role !== "officer" || profile.is_demo !== true) {
      return Response.json({ error: "The configured account is not a demo officer. It must have an officer profile with is_demo=true." }, { status: 403 });
    }

    const result = Response.json({
      signedIn: true,
      officer: { displayName: profile.display_name, role: profile.role, isDemo: true },
    });
    result.headers.append("Set-Cookie", cookieHeader(auth.access_token, auth.expires_in ?? 3600));
    return result;
  } catch (error) {
    console.error("Demo officer sign-in failed", error);
    return Response.json({ error: "Demo sign-in is temporarily unavailable." }, { status: 502 });
  }
}

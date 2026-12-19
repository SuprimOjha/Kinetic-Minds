"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import StatusChip from "@/components/StatusChip";
import type { CaseRecord } from "@/lib/models";

type Officer = { userId?: string; email?: string; role: "officer" | "admin"; isDemo: boolean; displayName: string | null; authorityId?: string | null };
const demoSteps = [
  "Resident submits a bilingual report with a photo, time and location.",
  "The analysis service extracts reported details and asks follow-up questions when needed.",
  "A case packet combines report details, model weather context and deterministic candidate-zone ranking.",
  "An authorized officer reviews the evidence and completes every verification check.",
  "The officer edits the neutral notice and explicitly approves it; approval does not send it.",
  "The public ledger and hotspot map show review progress without exposing private report details.",
];

export default function AdminPage() {
  const [officer, setOfficer] = useState<Officer | null>(null);
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("all");
  const [authority, setAuthority] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [guided, setGuided] = useState(false);
  const [step, setStep] = useState(0);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const loadWorkspace = useCallback(async () => {
    const [sessionResponse, casesResponse] = await Promise.all([
      fetch("/api/admin/session", { cache: "no-store" }),
      fetch("/api/cases", { cache: "no-store" }),
    ]);
    const session = await sessionResponse.json() as { authenticated: boolean; officer: Officer | null };
    if (!session.authenticated || !session.officer) {
      setOfficer(null);
      setCases([]);
      return;
    }
    if (!casesResponse.ok) throw new Error("The case queue could not be loaded.");
    const data = await casesResponse.json() as { cases: CaseRecord[] };
    setOfficer(session.officer);
    setCases(data.cases);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/session", { cache: "no-store" }),
      fetch("/api/cases", { cache: "no-store" }),
    ]).then(async ([sessionResponse, casesResponse]) => {
      const session = await sessionResponse.json() as { authenticated: boolean; officer: Officer | null };
      if (!active) return;
      if (!session.authenticated || !session.officer) {
        setOfficer(null);
        setCases([]);
        return;
      }
      if (!casesResponse.ok) throw new Error("The case queue could not be loaded.");
      const data = await casesResponse.json() as { cases: CaseRecord[] };
      if (!active) return;
      setOfficer(session.officer);
      setCases(data.cases);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Could not load the officer workspace.");
    });
    return () => { active = false; };
  }, []);

  async function signIn(path: "/api/admin/login" | "/api/admin/demo-login") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: path === "/api/admin/login" ? { "Content-Type": "application/json" } : undefined,
        body: path === "/api/admin/login" ? JSON.stringify({ email, password }) : undefined,
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Sign-in failed.");
      await loadWorkspace();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      setOfficer(null);
      setCases([]);
    } finally {
      setBusy(false);
    }
  }
  async function resetDemo() {
    if (!window.confirm("Reset only demo cases? Non-demo reports will not be changed.")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/reset-demo", { method: "POST" });
      const data = await response.json() as { error?: string; deleted?: number };
      if (!response.ok) throw new Error(data.error ?? "Demo reset failed.");
      await loadWorkspace();
      setError(`Demo reset complete. ${data.deleted ?? 0} demo records were removed before the seed view was reloaded.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Demo reset failed.");
    } finally {
      setBusy(false);
    }
  }
  async function seedDemo() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/seed-demo", { method: "POST" });
      const data = await response.json() as { error?: string; inserted?: number };
      if (!response.ok) throw new Error(data.error ?? "Demo seeding failed.");
      await loadWorkspace();
      setError(`Demo seed complete. ${data.inserted ?? 0} new records inserted; existing IDs were preserved.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Demo seeding failed.");
    } finally {
      setBusy(false);
    }
  }

  const authorities = useMemo(() => [...new Set(cases.map((item) => item.authority?.name).filter((name): name is string => Boolean(name)))].sort(), [cases]);
  const filtered = useMemo(() => cases
    .filter((item) => status === "all" || item.status === status)
    .filter((item) => authority === "all" || item.authority?.name === authority)
    .filter((item) => !search || `${item.id} ${item.title} ${item.place}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (b.cluster.count - a.cluster.count) || (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) || (b.extraction.confidence - a.extraction.confidence)), [cases, status, authority, search]);

  const funnel = ["new", "verified", "notice drafted", "approved", "rejected"].map((key) => ({ key, count: cases.filter((item) => item.status === key).length }));
  const authorityCounts = authorities.map((name) => ({ name, count: cases.filter((item) => item.authority?.name === name).length }));
  const approvalDurations = cases.flatMap((item) => {
    const approved = item.timeline.find((event) => event.status === "approved");
    if (!approved) return [];
    const duration = new Date(approved.at).getTime() - new Date(item.createdAt).getTime();
    return Number.isFinite(duration) && duration >= 0 ? [duration / 3_600_000] : [];
  }).sort((a, b) => a - b);
  const medianApprovalHours = approvalDurations.length
    ? approvalDurations.length % 2
      ? approvalDurations[(approvalDurations.length - 1) / 2]
      : (approvalDurations[approvalDurations.length / 2 - 1] + approvalDurations[approvalDurations.length / 2]) / 2
    : null;
  const hotspots = cases.filter((item) => item.cluster.isHotspot).sort((a, b) => b.cluster.count - a.cluster.count).slice(0, 5);
  const latestActivity = useMemo(() => cases.flatMap((item) => item.timeline.map((event) => ({
    caseId: item.id,
    place: item.place,
    ...event,
  }))).sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 7), [cases]);

  function relativeTime(iso: string) {
    if (now === null) return "—";
    const minutes = Math.max(1, Math.round((now - new Date(iso).getTime()) / 60_000));
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    return `${Math.round(hours / 24)} d ago`;
  }

  function lastActivityOf(item: CaseRecord) {
    const latest = item.timeline[item.timeline.length - 1];
    return latest ? relativeTime(latest.at) : "—";
  }

  if (!officer) {
    return (
      <main className="min-h-dvh bg-canvas px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-lg space-y-6">
          <div>
            <Link href="/" className="type-caption text-primary">
              ← Back to Kinetic Trace
            </Link>
            <h1 className="mt-4 type-display-lg text-ink">Officer sign-in</h1>
            <p className="mt-2 type-body text-body">
              Authenticated officer profiles can review evidence and approve notices.
            </p>
          </div>
          {error && (
            <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-3 type-body text-danger">
              {error}
            </p>
          )}
          <form
            className="utility-card space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void signIn("/api/admin/login");
            }}
          >
            <label className="field">
              <span>Officer email</span>
              <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className="field">
              <span>Password</span>
              <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <button disabled={busy} className="primary-button w-full" type="submit">
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <div className="utility-card space-y-3">
            <div>
              <h2 className="type-tagline text-ink">Demonstration officer</h2>
              <p className="mt-1 type-caption text-muted">
                Accesses demonstration records only.
              </p>
            </div>
            <button disabled={busy} onClick={() => void signIn("/api/admin/demo-login")} className="secondary-button w-full" type="button">
              {busy ? "Opening…" : "Open demo workspace"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-20 border-b border-hairline bg-canvas/80 px-4 py-4 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="type-caption text-primary">
              Kinetic Trace
            </Link>
            <h1 className="type-tagline text-ink">Officer workspace</h1>
            <p className="type-caption text-muted">
              {officer.displayName || officer.email} · {officer.role}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setGuided((value) => !value); setStep(0); }} className="pearl-button">
              {guided ? "Close guide" : "Guided mode"}
            </button>
            {officer.role === "admin" && !officer.isDemo && (
              <>
                <button type="button" disabled={busy} onClick={() => void seedDemo()} className="pearl-button">
                  Seed demo
                </button>
                <button type="button" disabled={busy} onClick={() => void resetDemo()} className="pearl-button">
                  Reset demo
                </button>
              </>
            )}
            <button type="button" disabled={busy} onClick={() => void signOut()} className="secondary-button">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {error && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-3 type-body text-danger">
            {error}
          </p>
        )}
        {guided && (
          <section className="utility-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="type-caption-strong text-primary">
                  Step {step + 1} of {demoSteps.length}
                </p>
                <p className="mt-2 type-body text-ink">{demoSteps[step]}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="pearl-button" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0}>
                  Previous
                </button>
                <button type="button" className="primary-button" onClick={() => setStep((value) => (value === demoSteps.length - 1 ? 0 : value + 1))}>
                  {step === demoSteps.length - 1 ? "Restart" : "Next"}
                </button>
              </div>
            </div>
          </section>
        )}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="utility-card"><p className="type-caption text-muted">Visible cases</p><p className="mt-2 type-display-md numeric-link text-ink">{cases.length}</p></div>
          <div className="utility-card"><p className="type-caption text-muted">Hotspot cases</p><p className="mt-2 type-display-md numeric-link text-ink">{cases.filter((item) => item.cluster.isHotspot).length}</p></div>
          <div className="utility-card"><p className="type-caption text-muted">Approved notices</p><p className="mt-2 type-display-md numeric-link text-ink">{funnel.find((item) => item.key === "approved")?.count ?? 0}</p></div>
          <div className="utility-card"><p className="type-caption text-muted">Median approval</p><p className="mt-2 type-display-md numeric-link text-ink">{medianApprovalHours === null ? "—" : `${medianApprovalHours.toFixed(1)} h`}</p></div>
        </section>
        <section className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
          <div className="utility-card space-y-4">
            <h2 className="type-tagline text-ink">Case queue</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="field"><span>Search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Case ID or place" /></label>
              <label className="field"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option>{funnel.map((item) => <option key={item.key} value={item.key}>{item.key}</option>)}</select></label>
              <label className="field"><span>Authority</span><select value={authority} onChange={(event) => setAuthority(event.target.value)}><option value="all">All authorities</option>{authorities.map((item) => <option key={item}>{item}</option>)}</select></label>
            </div>
            <div className="divide-y divide-hairline">
              {filtered.map((item) => (
                <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="type-caption-strong numeric-link text-primary">{item.id}</span>
                      <StatusChip status={item.status} />
                    </div>
                    <p className="mt-1 type-body-strong">{item.title}</p>
                    <p className="mt-1 type-caption">{item.place} · {item.authority?.name ?? "Unassigned"} · {item.cluster.count} nearby · updated {lastActivityOf(item)}</p>
                  </div>
                  <Link className="secondary-button" href={`/cases/${encodeURIComponent(item.id)}`}>Review</Link>
                </article>
              ))}
              {filtered.length === 0 && <p className="py-8 text-center type-body text-muted">No matching cases.</p>}
            </div>
          </div>
          <div className="space-y-6">
            <section className="utility-card">
              <h2 className="type-tagline text-ink">Status funnel</h2>
              <div className="mt-4 space-y-3">
                {funnel.map((item) => (
                  <div key={item.key}>
                    <div className="flex justify-between gap-3 type-caption">
                      <span className="capitalize text-body">{item.key}</span>
                      <strong className="numeric-link text-ink">{item.count}</strong>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-canvas">
                      <div className="h-1.5 rounded-full bg-primary" style={{ width: `${cases.length ? (item.count / cases.length) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
            <section className="utility-card">
              <h2 className="type-tagline text-ink">By authority</h2>
              <div className="mt-3 space-y-2">
                {authorityCounts.map((item) => (
                  <div key={item.name} className="flex justify-between gap-3 type-caption">
                    <span className="text-body">{item.name}</span>
                    <strong className="numeric-link text-ink">{item.count}</strong>
                  </div>
                ))}
                {authorityCounts.length === 0 && <p className="type-caption text-muted">No authority data.</p>}
              </div>
            </section>
            <section className="utility-card">
              <h2 className="type-tagline">Latest activity</h2>
              <ol className="audit-trail mt-4 space-y-4">
                {latestActivity.map((event, index) => (
                  <li key={`${event.caseId}-${event.at}-${index}`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <Link href={`/cases/${encodeURIComponent(event.caseId)}`} className="type-caption-strong numeric-link text-primary">
                        {event.caseId}
                      </Link>
                      <time className="type-fine-print">{relativeTime(event.at)}</time>
                    </div>
                    <p className="type-caption capitalize">{event.status} · {event.place}</p>
                  </li>
                ))}
                {latestActivity.length === 0 && <p className="type-caption">No activity yet.</p>}
              </ol>
            </section>
            <section className="utility-card">
              <h2 className="type-tagline">Hotspots</h2>
              <div className="mt-3 space-y-3">
                {hotspots.map((item) => (
                  <Link key={item.id} href={`/cases/${encodeURIComponent(item.id)}`} className="block rounded-xl border border-hairline p-3">
                    <p className="type-caption-strong text-ink">{item.place}</p>
                    <p className="mt-1 type-caption text-muted">{item.cluster.count} reports</p>
                  </Link>
                ))}
                {hotspots.length === 0 && <p className="type-caption text-muted">No hotspots.</p>}
              </div>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowLeft, Check, FileDown, ShieldCheck, Wind } from "@/components/icons";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import type { CaseRecord, Verification, WeatherPoint } from "@/lib/models";

const CaseEvidenceMap = dynamic(() => import("@/components/CaseEvidenceMap"), { ssr: false });

function WeatherReading({ label, reading }: { label: string; reading: WeatherPoint | null }) {
  if (!reading) return <div className="rounded-lg border border-slate-200 p-3"><p className="type-caption-strong">{label}</p><p className="mt-2 type-caption text-slate-500">Data unavailable</p></div>;
  return <div className="rounded-lg border border-slate-200 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="type-caption-strong">{label}</p>{reading.simulated && <span className="simulated-badge">SIMULATED</span>}</div>
    <p className="mt-2 type-body-strong text-slate-900">{reading.windSpeedKmh?.toFixed(1) ?? "—"} km/h · from {reading.windDirectionDeg ?? "—"}°</p>
    <p className="mt-1 type-caption text-slate-500">{reading.temperatureC !== undefined ? `${reading.temperatureC.toFixed(1)}°C · ${reading.humidityPct}% humidity` : `Precipitation ${reading.precipitationMm?.toFixed(1) ?? "—"} mm`}</p>
    <p className="mt-2 break-words type-micro-legal leading-4 text-slate-500">{reading.source} · {reading.observedAt}</p>
  </div>;
}

export default function CaseDetailClient({ id }: { id: string }) {
  const [record, setRecord] = useState<CaseRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verificationNote, setVerificationNote] = useState("");
  const [checklist, setChecklist] = useState<Verification[]>([]);
  const [noticeEditing, setNoticeEditing] = useState(false);
  const [noticeNepali, setNoticeNepali] = useState("");
  const [noticeEnglish, setNoticeEnglish] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [canReview, setCanReview] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/cases/${encodeURIComponent(id)}`)
      .then(async (response) => {
        const data = await response.json() as { case?: CaseRecord; error?: string; canReview?: boolean };
        if (!response.ok || !data.case) throw new Error(data.error ?? "Could not load this case.");
        return { item: data.case, canReview: Boolean(data.canReview) };
      })
      .then(({ item, canReview: mayReview }) => {
        if (!active) return;
        setRecord(item);
        setCanReview(mayReview);
        setChecklist(item.verification);
        setNoticeNepali(item.notice?.nepali ?? "");
        setNoticeEnglish(item.notice?.english ?? "");
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load this case.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  async function action(path: string, method: "POST" | "PATCH", body: object) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/cases/${encodeURIComponent(id)}/${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json() as { case?: CaseRecord; error?: string; simulated?: boolean };
      if (!response.ok || !data.case) throw new Error(data.error ?? "That action could not be completed.");
      setRecord(data.case);
      setChecklist(data.case.verification);
      setNoticeNepali(data.case.notice?.nepali ?? "");
      setNoticeEnglish(data.case.notice?.english ?? "");
      setMessage(data.case.status === "approved"
        ? "Notice approved by a human; it has not been sent."
        : data.simulated
          ? "A clearly labelled simulated draft is ready for human review."
          : "Saved. The case remains a draft for human review.");
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "A network error occurred.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <PageShell title="Case details" subtitle="Loading report and evidence"><div className="panel space-y-3" aria-label="Loading case details"><div className="h-4 w-1/3 animate-pulse rounded bg-slate-100" /><div className="h-7 w-2/3 animate-pulse rounded bg-slate-100" /><div className="h-40 animate-pulse rounded-lg bg-slate-100" /><div className="h-4 w-full animate-pulse rounded bg-slate-100" /><div className="h-4 w-4/5 animate-pulse rounded bg-slate-100" /></div></PageShell>;
  if (!record) return <PageShell title="Case unavailable" subtitle="The case could not be opened"><div className="panel"><p role="alert" className="type-body text-red-700">{error || "Case not found."}</p><Link href="/cases" className="mt-4 inline-flex min-h-11 items-center gap-2 type-body text-emerald-700"><ArrowLeft size={16} />Back to cases</Link></div></PageShell>;
  const verified = checklist.length === 4 && checklist.every((item) => item.checked) && verificationNote.trim().length >= 3;

  return (
    <PageShell title={record.title} subtitle={`${record.id} · ${record.place}`}>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Link href="/cases" className="secondary-button min-h-11"><ArrowLeft size={16} />Cases</Link>
        {record.isDemo && <span className="demo-badge">DEMO DATA</span>}
        {(record.extractionSimulated || record.weather.simulated || record.evidenceSummarySimulated) && <span className="simulated-badge">SIMULATED DATA</span>}
        <span className="ml-auto rounded-full bg-slate-100 px-3 py-1.5 type-caption-strong capitalize text-slate-700">{record.status}</span>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 type-body text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 type-body text-emerald-800">{message}</p>}

      <div className="grid gap-6 pb-32 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-6">
          <section className="panel">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="type-tagline text-slate-900">Photo and reported facts</h2>{record.extractionSimulated && <span className="simulated-badge">SIMULATED EXTRACTION</span>}</div>
            {record.imageCloudinaryPublicId && <div className="relative mt-4 h-80 w-full overflow-hidden rounded-lg border border-slate-200"><Image unoptimized fill sizes="(max-width: 1280px) 100vw, 600px" src={`/api/cases/${encodeURIComponent(record.id)}/photo`} alt="Resident-submitted environmental observation" className="object-contain" /></div>}
            <blockquote className="mt-4 rounded-lg bg-slate-50 p-4 type-body text-slate-700">{record.text}</blockquote>
            <div className="mt-4 grid gap-3 type-body sm:grid-cols-2">
              <div><span className="detail-label">AI category</span><p className="capitalize">{record.extraction.source_category.replaceAll("_", " ")}</p></div>
              <div><span className="detail-label">Extraction confidence</span><p>{Math.round(record.extraction.confidence * 100)}% · {record.extractionSimulated ? "simulated" : "AI suggestion"}</p></div>
              <div><span className="detail-label">Extracted observation time</span><p>{record.extraction.time}</p></div>
              <div><span className="detail-label">Extracted place</span><p>{record.extraction.place}</p></div>
              <div><span className="detail-label">Plume color / height</span><p>{record.extraction.plume_color ?? "Not identified"} / {record.extraction.plume_height_estimate ?? "Not estimated"}</p></div>
            </div>
            {record.extraction.symptoms.length > 0 && <div className="mt-4"><span className="detail-label">Reported / visible details</span><ul className="list-inside list-disc space-y-1 type-body text-slate-700">{record.extraction.symptoms.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></div>}
            <div className="mt-4 rounded-lg border border-slate-200 p-3"><span className="detail-label">Neutral evidence summary</span><p className="type-body text-slate-700">{record.evidenceSummary}</p>{record.evidenceSummarySimulated && <span className="mt-2 inline-flex simulated-badge">SIMULATED SUMMARY</span>}</div>
          </section>

          <section className="panel">
            <div className="flex items-center gap-2"><Wind size={17} className="text-emerald-700" /><h2 className="type-tagline text-slate-900">Weather context</h2></div>
            <p className="mt-1 type-caption text-slate-500">Satellite/model-based context only; no sensors or on-site measurements.</p>
            {record.weather.lowConfidence && <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 type-body text-amber-900">Low confidence: at least one source is simulated or Open-Meteo and NASA POWER wind directions differ by more than 60°.</p>}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <WeatherReading label="Open-Meteo · wind used for ranking" reading={record.weather.forecast} />
              <WeatherReading label="NASA POWER · coarse-grid cross-check" reading={record.weather.nasaPower} />
            </div>
          </section>

          <section className="panel">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="type-tagline text-slate-900">Candidate source zones</h2><p className="mt-1 type-caption text-slate-500">Relative ranking among placeholder demo points, not probability of guilt.</p></div><span className="category-pill">Confidence: {record.candidateConfidence}</span></div>
            <div className="mt-4"><CaseEvidenceMap record={record} /></div>
            <div className="mt-4 space-y-3">
              {record.candidates.map((candidate) => <div key={candidate.industryId} className="rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap justify-between gap-2"><span className="type-body-strong text-slate-800">{candidate.name}</span><span className="type-caption text-slate-500">{(candidate.probability * 100).toFixed(0)}% relative share</span></div>
                <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${candidate.probability * 100}%` }} /></div>
                <p className="mt-2 type-caption text-slate-500">{candidate.distanceKm.toFixed(1)} km · bearing {candidate.bearingDeg}° · candidate zone, not a finding</p>
              </div>)}
              {record.candidates.length === 0 && <p className="rounded-lg bg-slate-50 p-3 type-body text-slate-500">No candidate points fell within the current upwind cone.</p>}
            </div>
            <p className="mt-4 type-fine-print leading-4 text-slate-500">Deterministic bearing, distance decay, and a ±35° wind-from cone. Probabilities are normalized only across listed placeholder points. A map match does not prove responsibility.</p>
          </section>
        </div>

        <div className="space-y-6">
          <section className="panel">
            <h2 className="type-tagline text-slate-900">Authority and repeat reports</h2>
            {record.authority && <div className="mt-4 rounded-lg border border-slate-200 p-4"><span className="detail-label">Nearest municipality · approximate</span><p className="type-body-strong text-slate-900">{record.authority.name}</p><p className="mt-1 type-caption text-slate-500">{record.authority.scope}</p><span className="mt-2 inline-flex demo-badge">APPROXIMATE MATCH · DEMO BOUNDARIES</span></div>}
            <div className="mt-4 rounded-lg border border-slate-200 p-4"><span className="detail-label">Nearby report cluster · 500 m / 6 h window</span><p className="type-body text-slate-800">{record.cluster.count} report(s) in this window</p><p className="mt-1 type-caption text-slate-500">{record.cluster.isHotspot ? "Repeat hotspot flagged for review." : "No repeat hotspot threshold met."}{record.cluster.simulated && " Includes simulated demo reports."}</p><p className="mt-1 type-caption text-slate-500">Cluster counts identify repeated reports only, not verified events.</p></div>
          </section>

          {canReview && record.status !== "approved" && record.status !== "rejected" && <section className="panel">
            <h2 className="type-tagline text-slate-900">Reject case</h2>
            <p className="mt-1 type-caption text-slate-500">Use only when the report is out of scope, duplicate, or cannot be substantiated. Record a clear reason.</p>
            <label className="field mt-3"><span>Reason for rejection</span><textarea rows={3} value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} placeholder="Explain the review decision and any follow-up needed." /></label>
            <button type="button" disabled={busy || rejectReason.trim().length < 5} onClick={() => void action("reject", "POST", { reason: rejectReason })} className="secondary-button mt-3">Reject case</button>
          </section>}

          {canReview && <section className="panel">
            <div className="flex items-center gap-2"><ShieldCheck size={17} className="text-emerald-700" /><h2 className="type-tagline text-slate-900">Human verification</h2></div>
            <p className="mt-1 type-caption text-slate-500">All checks and a note are required before drafting a notice.</p>
            <div className="mt-4 space-y-3">{checklist.map((item, index) => <label key={item.item} className="flex min-h-11 items-start gap-3 rounded-lg border border-slate-200 p-3 type-body text-slate-700"><input className="mt-1.5 h-4 w-4 accent-emerald-700" type="checkbox" checked={item.checked} onChange={(event) => setChecklist((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, checked: event.target.checked } : entry))} /><span>{item.item}</span></label>)}</div>
            <label className="field mt-4"><span>Human reviewer note</span><textarea rows={3} value={verificationNote} onChange={(event) => setVerificationNote(event.target.value)} placeholder="Record what you checked; distinguish findings from assumptions." /></label>
            <button type="button" disabled={busy || !verified} onClick={() => void action("verify", "POST", { note: verificationNote, checklist })} className="secondary-button mt-4 min-h-11"><Check size={16} />Save verification</button>
          </section>}

          {(canReview || record.notice?.status === "approved") && <section className="panel">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="type-tagline text-slate-900">Formal notice · Nepali and English</h2>{record.notice?.status === "approved" ? <span className="rounded-full bg-emerald-50 px-3 py-1 type-fine-print font-semibold text-emerald-800">APPROVED · NOT SENT</span> : record.notice && <span className="demo-badge">DRAFT</span>}</div>
            {!record.notice && <p className="mt-3 type-body text-slate-500">Complete human verification before creating a neutral notice draft.</p>}
            {record.notice && <div className="mt-4 space-y-4">
              {noticeEditing ? <>
                <label className="field"><span>Nepali draft</span><textarea rows={6} value={noticeNepali} onChange={(event) => setNoticeNepali(event.target.value)} /></label>
                <label className="field"><span>English copy</span><textarea rows={6} value={noticeEnglish} onChange={(event) => setNoticeEnglish(event.target.value)} /></label>
              </> : <>
                <div className="rounded-lg border border-slate-200 p-4"><span className="detail-label">नेपाली</span><p className="whitespace-pre-wrap type-body text-slate-800">{record.notice.nepali}</p></div>
                <div className="rounded-lg border border-slate-200 p-4"><span className="detail-label">English</span><p className="whitespace-pre-wrap type-body text-slate-800">{record.notice.english}</p></div>
              </>}
              {record.notice.approver && <p className="type-caption text-slate-500">Approved by {record.notice.approver} · {record.notice.approvedAt}</p>}
              {record.notice.status === "draft" && <div className="flex flex-wrap gap-2">
                {noticeEditing ? <button type="button" disabled={busy} onClick={async () => { const saved = await action("notice", "PATCH", { nepali: noticeNepali, english: noticeEnglish }); if (saved) setNoticeEditing(false); }} className="secondary-button min-h-11">Save edits</button> : <button type="button" onClick={() => setNoticeEditing(true)} className="secondary-button min-h-11">Edit draft</button>}
              </div>}
              <p className="type-fine-print leading-4 text-slate-500">This draft requests review, inspection or testing only. It is not sent by the application.</p>
            </div>}
          </section>}

          <section className="panel">
            <div className="flex items-center justify-between gap-2"><h2 className="type-tagline text-slate-900">Status timeline</h2><button onClick={() => window.print()} className="secondary-button min-h-11"><FileDown size={16} />Print</button></div>
            <ol className="mt-4 space-y-4">{record.timeline.map((item, index) => <li key={`${item.status}-${item.at}-${index}`} className="flex gap-3"><span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-600" /><div><p className="type-body-strong capitalize text-slate-800">{item.status}</p><p className="type-caption text-slate-500">{item.note}</p><time className="type-micro-legal text-slate-400">{new Date(item.at).toLocaleString()}</time></div></li>)}</ol>
          </section>
        </div>
      </div>

      {canReview && <div className="sticky-case-actions">
        {!record.notice && <button type="button" disabled={busy || record.status !== "verified"} onClick={() => void action("notice", "POST", {})} className="primary-button min-h-11 flex-1 justify-center">{busy ? "Preparing…" : "Draft notice"}</button>}
        {record.notice?.status === "draft" && <div className="flex w-full flex-wrap gap-2">
          <p className="flex-1 self-center type-caption text-slate-500">Approval will be attributed to your signed-in officer profile.</p>
          <button type="button" disabled={busy} onClick={() => void action("approve", "POST", {})} className="primary-button min-h-11 flex-1 justify-center">{busy ? "Saving…" : "Approve notice"}</button>
        </div>}
        {record.notice?.status === "approved" && <p className="w-full text-center type-body-strong text-emerald-800">Approved by a human · Not externally submitted</p>}
      </div>}
      {!canReview && record.status !== "approved" && <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 type-body text-slate-600">This is a public tracking view. Detailed evidence and officer review actions are restricted to authorized officers. <Link href="/admin" className="font-semibold text-emerald-800 underline">Officer sign-in</Link>.</div>}
    </PageShell>
  );
}

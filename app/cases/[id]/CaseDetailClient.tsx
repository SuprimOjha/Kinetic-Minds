"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowLeft, Check, FileDown } from "@/components/icons";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import type { CaseRecord, Verification, WeatherPoint } from "@/lib/models";

const CaseEvidenceMap = dynamic(() => import("@/components/CaseEvidenceMap"), { ssr: false });

function WeatherReading({ label, reading }: { label: string; reading: WeatherPoint | null }) {
  if (!reading) {
    return (
      <div className="rounded-[11px] border border-[#e0e0e0] p-4">
        <p className="type-caption-strong text-[#1d1d1f]">{label}</p>
        <p className="mt-2 type-caption text-[#7a7a7a]">Unavailable</p>
      </div>
    );
  }
  return (
    <div className="rounded-[11px] border border-[#e0e0e0] p-4">
      <p className="type-caption-strong text-[#1d1d1f]">{label}</p>
      <p className="mt-2 type-body-strong numeric-link text-[#1d1d1f]">
        {reading.windSpeedKmh?.toFixed(1) ?? "—"} km/h · {reading.windDirectionDeg ?? "—"}°
      </p>
      <p className="mt-1 type-caption text-[#7a7a7a]">
        {reading.temperatureC !== undefined
          ? `${reading.temperatureC.toFixed(1)}°C · ${reading.humidityPct}% humidity`
          : `Rain ${reading.precipitationMm?.toFixed(1) ?? "—"} mm`}
      </p>
      <p className="mt-2 break-words type-fine-print text-[#7a7a7a]">
        {reading.source} · {reading.observedAt}
      </p>
    </div>
  );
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
        const data = (await response.json()) as {
          case?: CaseRecord;
          error?: string;
          canReview?: boolean;
        };
        if (!response.ok || !data.case) {
          throw new Error(data.error ?? "Could not load this case.");
        }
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
        if (active) {
          setError(reason instanceof Error ? reason.message : "Could not load this case.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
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
      const data = (await response.json()) as { case?: CaseRecord; error?: string };
      if (!response.ok || !data.case) {
        throw new Error(data.error ?? "Action could not be completed.");
      }
      setRecord(data.case);
      setChecklist(data.case.verification);
      setNoticeNepali(data.case.notice?.nepali ?? "");
      setNoticeEnglish(data.case.notice?.english ?? "");
      setMessage(
        data.case.status === "approved"
          ? "Notice approved by reviewer."
          : "Saved.",
      );
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Network error.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <PageShell title="Case" subtitle="Loading evidence">
        <div className="utility-card type-body text-[#7a7a7a]">Loading…</div>
      </PageShell>
    );
  }

  if (!record) {
    return (
      <PageShell title="Case unavailable">
        <div className="utility-card">
          <p role="alert" className="type-body text-red-700">
            {error || "Case not found."}
          </p>
          <Link
            href="/cases"
            className="mt-4 inline-flex min-h-11 items-center gap-2 type-body text-[#0066cc]"
          >
            <ArrowLeft size={16} />
            Cases
          </Link>
        </div>
      </PageShell>
    );
  }

  const verified =
    checklist.length === 4 &&
    checklist.every((item) => item.checked) &&
    verificationNote.trim().length >= 3;

  return (
    <PageShell title={record.title} subtitle={`${record.id} · ${record.place}`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/cases" className="pearl-button">
          <ArrowLeft size={16} />
          All cases
        </Link>
        <span className="rounded-full border border-[#e0e0e0] bg-white px-4 py-1.5 type-caption-strong capitalize text-[#1d1d1f]">
          {record.status}
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-6 rounded-[11px] border border-red-200 bg-red-50 p-4 type-body text-red-700"
        >
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="mb-6 rounded-[11px] border border-[#e0e0e0] bg-white p-4 type-body text-[#0066cc]"
        >
          {message}
        </p>
      )}

      <div className="grid gap-6 pb-24 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-6">
          <section className="utility-card">
            <h2 className="type-tagline text-[#1d1d1f]">Reported facts</h2>

            {record.imageCloudinaryPublicId && (
              <div className="product-image-frame relative mt-5 h-80 w-full overflow-hidden bg-white">
                <Image
                  unoptimized
                  fill
                  sizes="(max-width: 1280px) 100vw, 600px"
                  src={`/api/cases/${encodeURIComponent(record.id)}/photo`}
                  alt="Submitted environmental observation"
                  className="object-contain"
                />
              </div>
            )}

            <blockquote className="mt-5 rounded-[11px] bg-[#f5f5f7] p-4 type-body text-[#1d1d1f]">
              {record.text}
            </blockquote>

            <div className="mt-5 grid gap-4 type-body sm:grid-cols-2">
              <div>
                <span className="detail-label">Category</span>
                <p className="capitalize">
                  {record.extraction.source_category.replaceAll("_", " ")}
                </p>
              </div>
              <div>
                <span className="detail-label">Confidence</span>
                <p className="numeric-link">
                  {Math.round(record.extraction.confidence * 100)}%
                </p>
              </div>
              <div>
                <span className="detail-label">Time</span>
                <p>{record.extraction.time}</p>
              </div>
              <div>
                <span className="detail-label">Place</span>
                <p>{record.extraction.place}</p>
              </div>
            </div>

            {record.extraction.symptoms.length > 0 && (
              <div className="mt-5">
                <span className="detail-label">Details</span>
                <ul className="mt-1 list-inside list-disc space-y-1 type-body text-[#333333]">
                  {record.extraction.symptoms.map((item, index) => (
                    <li key={`${item}-${index}`}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5 rounded-[11px] border border-[#e0e0e0] p-4">
              <span className="detail-label">Summary</span>
              <p className="type-body text-[#1d1d1f]">{record.evidenceSummary}</p>
            </div>
          </section>

          <section className="utility-card">
            <h2 className="type-tagline text-[#1d1d1f]">Weather context</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <WeatherReading label="Open-Meteo" reading={record.weather.forecast} />
              <WeatherReading label="NASA POWER" reading={record.weather.nasaPower} />
            </div>
          </section>

          <section className="utility-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="type-tagline text-[#1d1d1f]">Candidate source zones</h2>
              <span className="category-pill">{record.candidateConfidence}</span>
            </div>

            <div className="mt-4 overflow-hidden rounded-[8px]">
              <CaseEvidenceMap record={record} />
            </div>

            <div className="mt-4 space-y-3">
              {record.candidates.map((candidate) => (
                <div
                  key={candidate.industryId}
                  className="rounded-[11px] border border-[#e0e0e0] p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="type-body-strong text-[#1d1d1f]">{candidate.name}</span>
                    <span className="type-caption numeric-link text-[#0066cc]">
                      {(candidate.probability * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[#f5f5f7]">
                    <div
                      className="h-1.5 rounded-full bg-[#0066cc]"
                      style={{ width: `${candidate.probability * 100}%` }}
                    />
                  </div>
                  <p className="mt-2 type-caption text-[#7a7a7a]">
                    {candidate.distanceKm.toFixed(1)} km · {candidate.bearingDeg}°
                  </p>
                </div>
              ))}
              {record.candidates.length === 0 && (
                <p className="rounded-[11px] bg-[#f5f5f7] p-4 type-body text-[#7a7a7a]">
                  No candidate zones in upwind cone.
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="utility-card">
            <h2 className="type-tagline text-[#1d1d1f]">Authority &amp; cluster</h2>
            {record.authority && (
              <div className="mt-4 rounded-[11px] border border-[#e0e0e0] p-4">
                <span className="detail-label">Nearest authority</span>
                <p className="type-body-strong text-[#1d1d1f]">{record.authority.name}</p>
                <p className="mt-1 type-caption text-[#7a7a7a]">{record.authority.scope}</p>
              </div>
            )}
            <div className="mt-4 rounded-[11px] border border-[#e0e0e0] p-4">
              <span className="detail-label">500 m / 6 h window</span>
              <p className="type-body text-[#1d1d1f]">
                {record.cluster.count} report(s)
                {record.cluster.isHotspot ? " · Hotspot flagged" : ""}
              </p>
            </div>
          </section>

          {canReview && record.status !== "approved" && record.status !== "rejected" && (
            <section className="utility-card">
              <h2 className="type-tagline text-[#1d1d1f]">Reject case</h2>
              <label className="field mt-4">
                <span>Reason</span>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(event) => setRejectReason(event.target.value)}
                  placeholder="Record reason for rejection"
                />
              </label>
              <button
                type="button"
                disabled={busy || rejectReason.trim().length < 5}
                onClick={() => void action("reject", "POST", { reason: rejectReason })}
                className="secondary-button mt-4"
              >
                Reject case
              </button>
            </section>
          )}

          {canReview && (
            <section className="utility-card">
              <h2 className="type-tagline text-[#1d1d1f]">Human verification</h2>
              <div className="mt-4 space-y-3">
                {checklist.map((item, index) => (
                  <label
                    key={item.item}
                    className="flex min-h-11 items-start gap-3 rounded-[11px] border border-[#e0e0e0] p-3 type-body text-[#1d1d1f]"
                  >
                    <input
                      className="mt-1.5 h-4 w-4 accent-[#0066cc]"
                      type="checkbox"
                      checked={item.checked}
                      onChange={(event) =>
                        setChecklist((current) =>
                          current.map((entry, entryIndex) =>
                            entryIndex === index
                              ? { ...entry, checked: event.target.checked }
                              : entry,
                          ),
                        )
                      }
                    />
                    <span>{item.item}</span>
                  </label>
                ))}
              </div>

              <label className="field mt-4">
                <span>Reviewer note</span>
                <textarea
                  rows={3}
                  value={verificationNote}
                  onChange={(event) => setVerificationNote(event.target.value)}
                  placeholder="Record verification notes"
                />
              </label>

              <button
                type="button"
                disabled={busy || !verified}
                onClick={() =>
                  void action("verify", "POST", { note: verificationNote, checklist })
                }
                className="secondary-button mt-4"
              >
                <Check size={16} />
                Save verification
              </button>
            </section>
          )}

          {(canReview || record.notice?.status === "approved") && (
            <section className="utility-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="type-tagline text-[#1d1d1f]">Formal notice</h2>
                {record.notice && (
                  <span className="category-pill">{record.notice.status}</span>
                )}
              </div>

              {!record.notice && (
                <p className="mt-3 type-body text-[#7a7a7a]">
                  Complete verification before drafting a notice.
                </p>
              )}

              {record.notice && (
                <div className="mt-4 space-y-4">
                  {noticeEditing ? (
                    <>
                      <label className="field">
                        <span>Nepali</span>
                        <textarea
                          rows={6}
                          value={noticeNepali}
                          onChange={(event) => setNoticeNepali(event.target.value)}
                        />
                      </label>
                      <label className="field">
                        <span>English</span>
                        <textarea
                          rows={6}
                          value={noticeEnglish}
                          onChange={(event) => setNoticeEnglish(event.target.value)}
                        />
                      </label>
                    </>
                  ) : (
                    <>
                      <div className="rounded-[11px] border border-[#e0e0e0] p-4">
                        <span className="detail-label">नेपाली</span>
                        <p className="whitespace-pre-wrap type-body text-[#1d1d1f]">
                          {record.notice.nepali}
                        </p>
                      </div>
                      <div className="rounded-[11px] border border-[#e0e0e0] p-4">
                        <span className="detail-label">English</span>
                        <p className="whitespace-pre-wrap type-body text-[#1d1d1f]">
                          {record.notice.english}
                        </p>
                      </div>
                    </>
                  )}

                  {record.notice.approver && (
                    <p className="type-caption text-[#7a7a7a]">
                      Approved by {record.notice.approver}
                    </p>
                  )}

                  {record.notice.status === "draft" && (
                    <div className="flex flex-wrap gap-2">
                      {noticeEditing ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            const saved = await action("notice", "PATCH", {
                              nepali: noticeNepali,
                              english: noticeEnglish,
                            });
                            if (saved) setNoticeEditing(false);
                          }}
                          className="secondary-button"
                        >
                          Save edits
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setNoticeEditing(true)}
                          className="pearl-button"
                        >
                          Edit draft
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          <section className="utility-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="type-tagline text-[#1d1d1f]">Timeline</h2>
              <button onClick={() => window.print()} className="pearl-button">
                <FileDown size={16} />
                Print
              </button>
            </div>

            <ol className="mt-4 space-y-4">
              {record.timeline.map((item, index) => (
                <li key={`${item.status}-${item.at}-${index}`} className="flex gap-3">
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#0066cc]" />
                  <div>
                    <p className="type-body-strong capitalize text-[#1d1d1f]">
                      {item.status}
                    </p>
                    <p className="type-caption text-[#333333]">{item.note}</p>
                    <time className="type-fine-print text-[#7a7a7a]">
                      {new Date(item.at).toLocaleString()}
                    </time>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {canReview && (
        <div className="floating-sticky-bar">
          <div className="content-narrow flex w-full flex-wrap items-center justify-between gap-3">
            {!record.notice && (
              <>
                <span className="type-body text-[#1d1d1f]">{record.id}</span>
                <button
                  type="button"
                  disabled={busy || record.status !== "verified"}
                  onClick={() => void action("notice", "POST", {})}
                  className="primary-button"
                >
                  {busy ? "Preparing…" : "Draft notice"}
                </button>
              </>
            )}

            {record.notice?.status === "draft" && (
              <>
                <span className="type-caption text-[#7a7a7a]">
                  Attributed to your signed-in officer profile
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void action("approve", "POST", {})}
                  className="primary-button"
                >
                  {busy ? "Saving…" : "Approve notice"}
                </button>
              </>
            )}

            {record.notice?.status === "approved" && (
              <p className="w-full text-center type-body-strong text-[#0066cc]">
                Notice approved
              </p>
            )}
          </div>
        </div>
      )}

      {!canReview && record.status !== "approved" && (
        <div className="utility-card mb-6">
          <p className="type-body text-[#333333]">
            Public tracking view. Review actions require{" "}
            <Link href="/admin" className="text-[#0066cc]">
              officer sign-in
            </Link>
            .
          </p>
        </div>
      )}
    </PageShell>
  );
}

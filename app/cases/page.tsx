"use client";

import { useEffect, useState } from "react";
import { Bot, FileDown, Wind } from "lucide-react";
import PageShell from "@/components/PageShell";
import { demoReports } from "@/lib/demo-data";
import type { AiAnalysis, CommunityReport } from "@/lib/models";
import { investigationStatuses } from "@/lib/models";
import { loadReports } from "@/lib/storage";
import { rankCandidateZones } from "@/lib/geospatial";

export default function CasesPage() {
  const [reports, setReports] = useState<CommunityReport[]>(demoReports);
  const [selectedId, setSelectedId] = useState(demoReports[0].id);
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const [analysing, setAnalysing] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => setReports(loadReports()), []);
  const selected = reports.find((report) => report.id === selectedId) ?? reports[0];
  const candidates = rankCandidateZones(
    { latitude: selected.latitude, longitude: selected.longitude },
    [
      { latitude: 26.462, longitude: 87.267 },
      { latitude: 26.448, longitude: 87.294 },
      { latitude: 26.438, longitude: 87.275 },
    ],
  );

  async function runAnalysis() {
    setAnalysing(true);
    setAnalysisError("");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selected),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Analysis failed.");
      setAnalysis(data.analysis as AiAnalysis);
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : "Analysis failed.");
    } finally {
      setAnalysing(false);
    }
  }

  function updateStatus(status: (typeof investigationStatuses)[number]) {
    setReports((current) => current.map((report) => report.id === selected.id ? { ...report, status } : report));
  }

  function addNote() {
    if (!note.trim()) return;
    setReports((current) => current.map((report) => report.id === selected.id ? { ...report, notes: [...report.notes, note.trim()] } : report));
    setNote("");
  }

  function printPacket() {
    window.print();
  }

  return (
    <PageShell title="Case investigations" subtitle="Human review, AI assistance, and transparent geographic analysis">
      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        <aside className="panel h-fit">
          <h2 className="font-semibold text-slate-900">Reports</h2>
          <div className="mt-4 space-y-2">
            {reports.map((report) => (
              <button key={report.id} onClick={() => { setSelectedId(report.id); setAnalysis(null); }} className={`w-full rounded-lg border p-3 text-left ${selected.id === report.id ? "border-emerald-300 bg-emerald-50" : "border-slate-200"}`}>
                <span className="block text-xs font-semibold text-emerald-700">{report.id}{report.isDemo ? " · DEMO" : ""}</span>
                <span className="mt-1 block text-sm font-medium text-slate-800">{report.title}</span>
              </button>
            ))}
          </div>
        </aside>
        <div className="space-y-6">
          <section className="panel">
            <div className="flex flex-wrap justify-between gap-4"><div><span className="demo-badge">{selected.isDemo ? "DEMO DATA" : "COMMUNITY REPORT"}</span><h2 className="mt-3 font-semibold text-slate-900">{selected.title}</h2></div><button onClick={printPacket} className="secondary-button"><FileDown size={16} />Print case packet</button></div>
            <p className="mt-4 text-sm leading-6 text-slate-600">{selected.description}</p>
            <div className="mt-5 grid gap-3 text-sm sm:grid-cols-3"><div><span className="detail-label">Location</span><p>{selected.locationText}</p></div><div><span className="detail-label">Observed</span><p>{selected.observedAt}</p></div><div><span className="detail-label">Coordinates</span><p>{selected.latitude}, {selected.longitude}</p></div></div>
          </section>
          <section className="grid gap-6 xl:grid-cols-2">
            <div className="panel">
              <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">AI-assisted analysis</h2><Bot size={18} className="text-emerald-700" /></div>
              <p className="mt-1 text-xs text-slate-500">Suggestions only. AI output is not verified human finding.</p>
              <button onClick={runAnalysis} disabled={analysing} className="primary-button mt-4">{analysing ? "Analyzing..." : "Analyze report"}</button>
              {analysisError && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{analysisError}</p>}
              {analysis ? (
                <div className="mt-5 space-y-4 text-sm">
                  <div><span className="detail-label">Reported observations</span>{analysis.reportedObservations.map((item) => <p key={item} className="mt-1">• {item}</p>)}</div>
                  <div><span className="detail-label">Missing information</span>{analysis.missingInformation.map((item) => <p key={item} className="mt-1">• {item}</p>)}</div>
                  <div><span className="detail-label">Confidence and uncertainty</span><p className="mt-1">{analysis.confidence} — {analysis.uncertainty}</p></div>
                </div>
              ) : <p className="mt-5 text-sm text-slate-500">No analysis generated.</p>}
            </div>
            <div className="panel">
              <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">Geographic assessment</h2><Wind size={18} className="text-emerald-700" /></div>
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Weather data unavailable: no supported weather source is configured. No wind reading is simulated.</div>
              <div className="mt-5 space-y-3">
                {candidates.map((candidate) => (
                  <div key={candidate.id} className="rounded-lg border border-slate-200 p-3"><div className="flex justify-between"><span className="text-sm font-medium">{candidate.name}</span><span className="text-xs text-slate-500">{candidate.score}/100</span></div><p className="mt-1 text-xs text-slate-500">{candidate.distanceKm} km from report · DEMO candidate, not a confirmed source</p></div>
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-500">Ranking uses deterministic proximity only. A geographic match does not prove responsibility.</p>
            </div>
          </section>
          <section className="panel">
            <h2 className="font-semibold text-slate-900">Human verification</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2"><label className="field"><span>Investigation status</span><select value={selected.status} onChange={(event) => updateStatus(event.target.value as (typeof investigationStatuses)[number])}>{investigationStatuses.map((status) => <option key={status}>{status}</option>)}</select></label><label className="field"><span>Investigator note</span><input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a verified human finding" /></label></div>
            <button onClick={addNote} className="secondary-button mt-4">Add note</button>
            <div className="mt-4 space-y-2">{selected.notes.map((item, index) => <p key={`${item}-${index}`} className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{item}</p>)}</div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}

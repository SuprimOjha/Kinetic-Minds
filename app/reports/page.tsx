"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, MapPin, Send } from "lucide-react";
import PageShell from "@/components/PageShell";
import { reportSchema, type CommunityReport } from "@/lib/models";
import { loadReports, saveReport } from "@/lib/storage";

export default function ReportsPage() {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => setReports(loadReports()), []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const candidate = {
      title: String(form.get("title") ?? ""),
      category: String(form.get("category")) as "air" | "water" | "noise" | "waste" | "other",
      description: String(form.get("description") ?? ""),
      latitude: Number(form.get("latitude")),
      longitude: Number(form.get("longitude")),
      observedAt: String(form.get("observedAt") ?? ""),
      locationText: String(form.get("locationText") ?? ""),
      language: String(form.get("language")) as "English" | "Nepali" | "Both",
      contact: String(form.get("contact") ?? "") || undefined,
    };
    const parsed = reportSchema.safeParse(candidate);
    if (!parsed.success) {
      setError(parsed.error.issues.map((issue) => issue.message).join(" "));
      setLoading(false);
      return;
    }
    const report: CommunityReport = {
      ...parsed.data,
      id: `KT-${Date.now().toString().slice(-8)}`,
      status: "Submitted",
      createdAt: new Date().toISOString(),
      isDemo: false,
      notes: [],
    };
    setReports(saveReport(report));
    setSubmitted(true);
    event.currentTarget.reset();
    setLoading(false);
  }

  return (
    <PageShell title="Community reports" subtitle="Submit observations and review the evidence record">
      <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <section className="panel">
          <div className="mb-6">
            <h2 className="font-semibold text-slate-900">New environmental report</h2>
            <p className="mt-1 text-sm text-slate-500">Report observations only. Do not include accusations or invented measurements.</p>
          </div>
          {submitted && (
            <div className="mb-5 flex gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 size={18} /><span>Report submitted locally for demonstration. Human review is required before further action.</span>
            </div>
          )}
          {error && <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
          <form onSubmit={handleSubmit} className="form-grid">
            <label className="field xl:col-span-2"><span>Report title</span><input name="title" required placeholder="Describe what was observed" /></label>
            <label className="field"><span>Pollution category</span><select name="category" required><option value="air">Air</option><option value="water">Water</option><option value="noise">Noise</option><option value="waste">Waste</option><option value="other">Other</option></select></label>
            <label className="field"><span>Language</span><select name="language"><option>English</option><option>Nepali</option><option>Both</option></select></label>
            <label className="field xl:col-span-2"><span>Description</span><textarea name="description" rows={5} required placeholder="Describe the observation, timing, and visible evidence." /></label>
            <label className="field"><span>Location name</span><input name="locationText" required defaultValue="Biratnagar, Morang" /></label>
            <label className="field"><span>Approximate observation time</span><input name="observedAt" type="datetime-local" required /></label>
            <label className="field"><span>Latitude</span><input name="latitude" type="number" min="26" max="27" step="0.000001" required defaultValue="26.4525" /></label>
            <label className="field"><span>Longitude</span><input name="longitude" type="number" min="86" max="88" step="0.000001" required defaultValue="87.2718" /></label>
            <label className="field xl:col-span-2"><span>Reporter contact (optional, kept private)</span><input name="contact" type="text" placeholder="Email or phone; not shown publicly" /></label>
            <div className="xl:col-span-2"><button className="primary-button" disabled={loading}><Send size={17} />{loading ? "Submitting..." : "Submit report"}</button></div>
          </form>
        </section>
        <section className="panel">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">Submitted reports</h2><p className="mt-1 text-xs text-slate-500">{reports.length} records in this workspace</p></div><span className="demo-badge">DEMO + LOCAL</span></div>
          <div className="divide-y divide-slate-100">
            {reports.map((report) => (
              <article key={report.id} className="py-4">
                <div className="flex items-center gap-2 text-xs"><span className="font-semibold text-emerald-700">{report.id}</span><span className="category-pill">{report.category}</span>{report.isDemo && <span className="text-amber-700">DEMO</span>}</div>
                <h3 className="mt-2 text-sm font-medium text-slate-900">{report.title}</h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{report.locationText}</p>
                <p className="mt-2 text-xs font-medium text-slate-600">{report.status}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}

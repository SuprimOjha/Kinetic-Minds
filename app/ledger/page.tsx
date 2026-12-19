"use client";

import { useState } from "react";
import { Check, Send } from "lucide-react";
import PageShell from "@/components/PageShell";

export default function LedgerPage() {
  const [approved, setApproved] = useState(false);
  return (
    <PageShell title="Compliance ledger" subtitle="Authority references and draft notices requiring human approval">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel">
          <h2 className="font-semibold text-slate-900">Potential authority pathways</h2>
          <p className="mt-1 text-xs text-slate-500">Reference list only; verify current mandates and contacts before use.</p>
          <div className="mt-5 space-y-3">
            <Authority name="Morang District Administration Office" scope="District coordination and local public complaint escalation" />
            <Authority name="Sunsari District Administration Office" scope="District coordination for Sunsari jurisdiction" />
            <Authority name="Municipal Environment Division" scope="Municipal waste, drainage, noise and environmental local action" />
            <Authority name="Provincial Environment authority" scope="Environmental review and provincial coordination; verify current office details" />
          </div>
        </section>
        <section className="panel">
          <div className="flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">Draft notice</h2><p className="mt-1 text-xs text-slate-500">Not sent — human approval required</p></div><span className="demo-badge">DRAFT</span></div>
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
            <strong>Subject:</strong> Request for review of an environmental observation<br /><br />
            This draft concerns a community-submitted observation in the Biratnagar area. The information is unverified and must not be interpreted as a finding of responsibility. The reviewer requests environmental inspection, evidence preservation guidance, and confirmation of the appropriate next steps.<br /><br />
            <strong>Attachments:</strong> Original report; evidence inventory; uncertainties; geographic analysis.
          </div>
          <label className="mt-5 flex items-start gap-3 text-sm text-slate-700"><input type="checkbox" checked={approved} onChange={(event) => setApproved(event.target.checked)} /><span>I have reviewed the evidence and confirm that a notice may be generated for external submission. No notice is sent by this application.</span></label>
          <button disabled={!approved} className="primary-button mt-5"><Send size={16} />Approve draft only</button>
          {approved && <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700"><Check size={16} />Human approval recorded in this browser session</p>}
        </section>
      </div>
    </PageShell>
  );
}

function Authority({ name, scope }: { name: string; scope: string }) {
  return <article className="rounded-lg border border-slate-200 p-4"><h3 className="text-sm font-medium text-slate-900">{name}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{scope}</p></article>;
}

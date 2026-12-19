import ledger from "@/data/ledger.json";
import PageShell from "@/components/PageShell";

export default function LedgerPage() {
  return (
    <PageShell title="Compliance ledger" subtitle="Reported public-interest context; verify the source and date before citing">
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-900">Reported compliance facts</h2><p className="mt-1 text-xs text-slate-500">The following are attributed claims, not independently verified platform findings.</p></div><span className="demo-badge">VERIFY DATE</span></div>
        <ul className="mt-6 space-y-4">{ledger.facts.map((fact) => <li key={fact} className="flex gap-3 rounded-lg border border-slate-200 p-4 text-sm leading-6 text-slate-700"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />{fact}</li>)}</ul>
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Source note:</strong> {ledger.source} The report publication date and underlying records have not been independently checked in this MVP. Do not treat these statements as established facts without verification.</div>
        <p className="mt-4 text-xs leading-5 text-slate-500">No contact details, notice delivery, enforcement action, or additional industry statistics are represented here.</p>
      </section>
    </PageShell>
  );
}

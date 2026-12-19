import ledger from "@/data/ledger.json";
import PageShell from "@/components/PageShell";

export default function LedgerPage() {
  return (
    <PageShell title="Compliance ledger" subtitle="Reported public-interest context; claims are attributed, not independently verified by Kinetic Trace">
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="type-tagline text-slate-900">Reported compliance facts</h2>
            <p className="mt-1 type-caption text-slate-500">These are statements from a published news report, not platform findings or determinations about individual industries.</p>
          </div>
          <span className="demo-badge">SOURCE NOT INDEPENDENTLY VERIFIED</span>
        </div>
        <ul className="mt-6 space-y-4">
          {ledger.facts.map((fact) => <li key={fact} className="flex gap-3 rounded-lg border border-slate-200 p-4 type-body text-slate-700"><span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />{fact}</li>)}
        </ul>
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 type-body text-amber-900">
          <strong className="font-semibold">Source note:</strong> {ledger.source}
          <p className="mt-2 type-caption">{ledger.sourceDateNote}</p>
          <a className="mt-3 inline-block type-caption font-semibold underline underline-offset-2" href={ledger.sourceUrl} target="_blank" rel="noreferrer">Read the original report</a>
        </div>
        <p className="mt-4 type-fine-print leading-4 text-slate-500">The article reports conditions at the time of publication. This ledger does not establish present-day compliance, measured pollution, or the responsibility of any named industry.</p>
      </section>
    </PageShell>
  );
}

import ledger from "@/data/ledger.json";
import PageShell from "@/components/PageShell";

export default function LedgerPage() {
  return (
    <PageShell
      title="Compliance ledger"
      subtitle="Reported public-interest context across Koshi Province"
    >
      <section className="utility-card">
        <h2 className="type-tagline text-[#1d1d1f]">Reported facts</h2>

        <ul className="mt-6 space-y-4">
          {ledger.facts.map((fact) => (
            <li
              key={fact}
              className="flex gap-3 rounded-[11px] border border-[#e0e0e0] p-4 type-body text-[#1d1d1f]"
            >
              <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-[#0066cc]" />
              {fact}
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-[11px] bg-[#f5f5f7] p-4">
          <p className="type-caption text-[#333333]">{ledger.source}</p>
          {ledger.sourceDateNote && (
            <p className="mt-1 type-caption text-[#7a7a7a]">{ledger.sourceDateNote}</p>
          )}
          {ledger.sourceUrl && (
            <a
              className="mt-2 inline-block type-caption text-[#0066cc]"
              href={ledger.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              Read original report
            </a>
          )}
        </div>
      </section>
    </PageShell>
  );
}

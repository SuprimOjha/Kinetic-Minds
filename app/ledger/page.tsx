"use client";

import ledger from "@/data/ledger.json";
import PageShell from "@/components/PageShell";
import { useUiLanguage } from "@/lib/i18n";

export default function LedgerPage() {
  const { t } = useUiLanguage();

  return (
    <PageShell
      title={t("ledger_title")}
      subtitle={t("ledger_subtitle")}
    >
      <section className="utility-card">
        <h2 className="type-tagline">{t("ledger_facts")}</h2>

        <ul className="mt-6 space-y-4">
          {ledger.facts.map((fact) => (
            <li
              key={fact}
              className="flex gap-3 rounded-xl border border-hairline p-4 type-body"
            >
              <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
              {fact}
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-xl bg-canvas p-4">
          <p className="type-caption text-body">{ledger.source}</p>
          {ledger.sourceDateNote && (
            <p className="mt-1 type-caption">{ledger.sourceDateNote}</p>
          )}
          {ledger.sourceUrl && (
            <a
              className="mt-2 inline-block type-caption text-primary"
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

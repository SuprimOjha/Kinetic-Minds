"use client";

import PageShell from "@/components/PageShell";
import { useUiLanguage } from "@/lib/i18n";

const sources = {
  worldBank:
    "https://www.worldbank.org/en/news/press-release/2025/06/17/air-pollution-is-the-number-one-health-risk-factor-in-nepal",
  aqli: "https://aqli.epic.uchicago.edu/files/Nepal%20FactSheet_2025.pdf",
};

export default function AboutPage() {
  const { t } = useUiLanguage();

  return (
    <PageShell
      title={t("about_title")}
      subtitle={t("about_subtitle")}
    >
      <div className="space-y-6">
        <section className="utility-card">
          <h2 className="type-tagline">{t("about_purpose")}</h2>
          <p className="mt-3 type-body">
            Kinetic Trace helps residents record environmental observations by clicking pics and
            helps reviewers organize evidence across the Sunsari–Morang corridor.
          </p>
        </section>

        <section className="utility-card">
          <h2 className="type-tagline">{t("about_air")}</h2>
          <p className="mt-3 type-body">
            The World Bank&apos;s June 2025 Nepal assessment identifies air pollution
            as the leading health risk factor in Nepal (~26,000 premature deaths
            annually, 3.4 years lower life expectancy, over 6% of GDP).
          </p>
          <p className="mt-3 type-body">
            The 2025 AQLI Nepal report identifies Koshi as Nepal&apos;s second most
            polluted province, estimating ~3.6 years of life expectancy gained at
            WHO guideline levels.
          </p>
         <div className="mt-4 flex flex-col gap-2 type-caption">
            <a
              className="text-primary"
              href={sources.worldBank}
              target="_blank"
              rel="noreferrer"
            >
              World Bank · Nepal Air Pollution Assessment (2025)
            </a>
            <a
              className="text-primary"
              href={sources.aqli}
              target="_blank"
              rel="noreferrer"
            >
              University of Chicago EPIC · AQLI Nepal Fact Sheet (2025)
            </a>
          </div>
        </section>

        <section className="utility-card">
          <h2 className="type-tagline">{t("about_method")}</h2>
          <ul className="mt-3 space-y-2.5 type-body">
            <li>AI structures resident text and optional photo details as suggestions.</li>
            <li>Wind bearings, distances, and candidate scores are computed deterministically.</li>
            <li>Weather context uses Open-Meteo and NASA POWER regional products.</li>
            <li>NASA FIRMS thermal detections are an optional, intermittent satellite signal; no detection does not rule out an event. Configure the server-only NASA_FIRMS_MAP_KEY to enable this check.</li>
            <li>An authorized officer verifies the checklist and approves every notice.</li>
          </ul>
        </section>

        <section className="utility-card">
          <h2 className="type-tagline">{t("about_data")}</h2>
          <p className="mt-3 type-body">
            Case records are stored in Supabase when configured or in local demo
            data. Verify weather provenance and authority details before official
            action.
          </p>
        </section>
      </div>
    </PageShell>
  );
}

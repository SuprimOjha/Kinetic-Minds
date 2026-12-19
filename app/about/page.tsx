import PageShell from "@/components/PageShell";

const sources = {
  worldBank: "https://www.worldbank.org/en/news/press-release/2025/06/17/air-pollution-is-the-number-one-health-risk-factor-in-nepal",
  aqli: "https://aqli.epic.uchicago.edu/files/Nepal%20FactSheet_2025.pdf",
};

export default function AboutPage() {
  return (
    <PageShell title="About Kinetic Trace" subtitle="A civic-tech evidence workflow by Kinetic Minds · Catalyst 2026">
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="panel">
          <h2 className="type-tagline text-slate-900">Purpose</h2>
          <p className="mt-3 type-body text-slate-600">
            Kinetic Trace helps residents record environmental observations and helps reviewers organize evidence for follow-up in the Sunsari–Morang corridor. It does not determine legal responsibility or automatically send reports.
          </p>
        </section>

        <section className="panel">
          <h2 className="type-tagline text-slate-900">Why clean air matters</h2>
          <p className="mt-3 type-body text-slate-600">
            The World Bank&apos;s June 2025 Nepal assessment identifies air pollution as the country&apos;s leading risk factor for death and disability. It reports about 26,000 premature deaths annually, an average life-expectancy reduction of 3.4 years, and an economic cost above 6% of GDP.
          </p>
          <p className="mt-3 type-body text-slate-600">
            The 2025 Air Quality Life Index identifies Koshi as Nepal&apos;s second most polluted province and estimates that residents could gain about 3.6 years of life expectancy if particulate pollution were reduced to the WHO guideline.
          </p>
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 type-caption text-amber-900">
            These estimates concern air pollution from all sources, not factories alone. They are national or provincial health-impact estimates, not measurements of pollution from any particular facility or this platform&apos;s reporting area.
          </p>
          <div className="mt-4 flex flex-col gap-2 type-caption">
            <a className="text-emerald-800 underline underline-offset-2" href={sources.worldBank} target="_blank" rel="noreferrer">World Bank · Air Pollution Is the Number One Health Risk Factor in Nepal (17 June 2025)</a>
            <a className="text-emerald-800 underline underline-offset-2" href={sources.aqli} target="_blank" rel="noreferrer">University of Chicago EPIC · AQLI Nepal Fact Sheet (2025 PDF)</a>
          </div>
        </section>

        <section className="panel">
          <h2 className="type-tagline text-slate-900">Method and safeguards</h2>
          <ul className="mt-3 list-inside list-disc space-y-2 type-body text-slate-600">
            <li>AI can structure resident text and optional photo details; outputs remain suggestions.</li>
            <li>Wind bearings, distances, and candidate-zone scores are calculated deterministically in application code, not by the language model.</li>
            <li>Weather context comes from Open-Meteo model forecasts and NASA POWER satellite/model products. NASA POWER is coarse-grid regional context and may lag by days. No local sensors are used.</li>
            <li>Potential source points and seeded reports are labelled demo/simulated. A candidate-zone rank is not a finding of responsibility.</li>
            <li>A human officer must verify and explicitly approve each notice. Approval does not transmit the notice.</li>
          </ul>
        </section>

        <section className="panel">
          <h2 className="type-tagline text-slate-900">Data and limitations</h2>
          <p className="mt-3 type-body text-slate-600">
            Case records are persisted in the configured Supabase database when server-side Supabase credentials are available. Demo seed records are illustrative and are not verified environmental evidence. Municipality matches are approximate. Weather models cannot establish the source of an observation, and a candidate zone is not proof of responsibility.
          </p>
          <p className="mt-3 type-body text-slate-600">
            Kinetic Trace is a documentation and review aid, not a laboratory, regulator, emergency service, or legal finding. Reports should be independently checked by the relevant authority before any official action.
          </p>
        </section>
      </div>
    </PageShell>
  );
}

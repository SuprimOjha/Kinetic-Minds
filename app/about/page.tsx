import PageShell from "@/components/PageShell";

export default function AboutPage() {
  return (
    <PageShell title="About Kinetic Trace" subtitle="A civic-tech evidence workflow by Kinetic Minds · Catalyst 2026">
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="panel"><h2 className="font-semibold text-slate-900">Purpose</h2><p className="mt-3 text-sm leading-7 text-slate-600">Kinetic Trace helps residents record environmental observations and helps reviewers organize evidence for follow-up in the Sunsari–Morang corridor. It does not determine legal responsibility or automatically send reports.</p></section>
        <section className="panel"><h2 className="font-semibold text-slate-900">Method and safeguards</h2><ul className="mt-3 list-inside list-disc space-y-2 text-sm leading-6 text-slate-600"><li>AI can structure resident text and optional photo details; outputs remain suggestions.</li><li>Wind bearings, distances, and candidate-zone scores are calculated deterministically in application code.</li><li>Weather context is from Open-Meteo model forecasts and NASA POWER satellite/model products. No local sensors are used.</li><li>Potential source points and all seed reports are labelled demo/simulated. A candidate-zone rank is not a finding of responsibility.</li><li>A human must complete the verification checklist and explicitly approve each notice before it becomes approved. Approval does not transmit the notice.</li></ul></section>
        <section className="panel"><h2 className="font-semibold text-slate-900">Data and limitations</h2><p className="mt-3 text-sm leading-7 text-slate-600">Submissions and case packets are stored in a local JSON file under <code>data/cases.json</code> for this hackathon demo. Deployments with ephemeral/serverless filesystems may not preserve this data. Demo locations and municipality centroids are approximate. Verify weather provenance, authority responsibility, and any cited public claims before official use.</p></section>
      </div>
    </PageShell>
  );
}

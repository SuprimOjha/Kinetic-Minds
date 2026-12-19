import type { Metadata } from "next";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import SiteFooter from "@/components/SiteFooter";
import StatCard from "@/components/StatCard";
import { investigationStatuses, pollutionCategories } from "@/lib/models";
import { listCases } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Statistics",
  description:
    "Live public counters for Kinetic Trace: report volume, verification funnel, category breakdown and repeat hotspots across the Sunsari–Morang corridor.",
};

/* Aggregates are computed server-side; only anonymous numbers, category
   names, authority names and district-level places are rendered. No report
   text, photo references or contact details ever reach this page. */

const statusLabels: Record<string, string> = {
  new: "New",
  verified: "Verified",
  "notice drafted": "Notice drafted",
  approved: "Approved",
  rejected: "Rejected",
};

const categoryLabels: Record<string, string> = {
  smoke: "Smoke",
  dust: "Dust",
  odour: "Odour",
  water_discolouration: "Water discolouration",
  dumping_burning: "Dumping / burning",
  unclear: "Unclear",
};

function dayKey(iso: string) {
  return iso.slice(0, 10);
}

export default async function StatsPage() {
  const cases = await listCases();

  const total = cases.length;
  const statusCounts = investigationStatuses.map((status) => ({
    status,
    label: statusLabels[status] ?? status,
    count: cases.filter((item) => item.status === status).length,
  }));
  const underReview = cases.filter(
    (item) => item.status === "new" || item.status === "verified",
  ).length;
  const hotspots = cases
    .filter((item) => item.cluster.isHotspot)
    .sort((a, b) => b.cluster.count - a.cluster.count)
    .slice(0, 5);

  const approvalDurations = cases.flatMap((item) => {
    const approved = item.timeline.find((event) => event.status === "approved");
    if (!approved) return [];
    const duration = new Date(approved.at).getTime() - new Date(item.createdAt).getTime();
    return Number.isFinite(duration) && duration >= 0
      ? [duration / 3_600_000]
      : [];
  }).sort((a, b) => a - b);
  const medianApprovalHours = approvalDurations.length
    ? approvalDurations.length % 2
      ? approvalDurations[(approvalDurations.length - 1) / 2]
      : (approvalDurations[approvalDurations.length / 2 - 1] +
          approvalDurations[approvalDurations.length / 2]) /
        2
    : null;

  // 14-day trend, oldest first, zero-filled.
  const days: { key: string; count: number }[] = [];
  const today = new Date();
  for (let offset = 13; offset >= 0; offset -= 1) {
    const date = new Date(today.getTime() - offset * 86_400_000);
    days.push({ key: date.toISOString().slice(0, 10), count: 0 });
  }
  for (const item of cases) {
    const key = dayKey(item.createdAt);
    const bucket = days.find((day) => day.key === key);
    if (bucket) bucket.count += 1;
  }
  const trendMax = Math.max(1, ...days.map((day) => day.count));

  const categoryCounts = pollutionCategories.map((category) => ({
    category,
    label: categoryLabels[category] ?? category,
    count: cases.filter((item) => item.extraction.source_category === category).length,
  })).filter((entry) => entry.count > 0);
  const categoryMax = Math.max(1, ...categoryCounts.map((entry) => entry.count));

  const authorityMap = new Map<string, number>();
  for (const item of cases) {
    const name = item.authority?.name ?? "Unassigned";
    authorityMap.set(name, (authorityMap.get(name) ?? 0) + 1);
  }
  const authorityCounts = [...authorityMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const authorityMax = Math.max(1, ...authorityCounts.map(([, count]) => count));

  return (
    <div className="min-h-dvh bg-canvas">
      <Sidebar subNavTitle="Statistics" />

      <main>
        <section className="tile-light border-b border-hairline !py-12">
          <div className="content-narrow">
            <h1 className="type-hero-display">Statistics</h1>
            <p className="mt-3 type-lead">
              Live public counters from the case register — updated on every visit.
            </p>
          </div>
        </section>

        <section className="tile-parchment !py-12">
          <div className="content-narrow space-y-6">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="Total reports" value={String(total)} description="All submissions" />
              <StatCard title="Under review" value={String(underReview)} description="New or verified" />
              <StatCard
                title="Median approval"
                value={medianApprovalHours === null ? "—" : `${medianApprovalHours.toFixed(1)} h`}
                description="Report to approved notice"
              />
              <StatCard
                title="Hotspots"
                value={String(hotspots.length)}
                description="Repeat-location clusters"
              />
            </div>

            <div className="utility-card">
              <h2 className="type-tagline">Reports, last 14 days</h2>
              <div className="mt-6 flex h-44 items-end gap-1.5" role="img" aria-label="Daily report volume over the last fourteen days">
                {days.map((day) => (
                  <div key={day.key} className="group flex h-full flex-1 flex-col justify-end gap-2">
                    <div
                      className="w-full rounded-t-md bg-primary transition-colors group-hover:bg-primary-hover"
                      style={{ height: `${Math.round((day.count / trendMax) * 100)}%`, minHeight: day.count > 0 ? 6 : 2 }}
                      title={`${day.key}: ${day.count}`}
                    />
                    <span className="text-center type-micro-legal">
                      {day.key.slice(8)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="utility-card">
                <h2 className="type-tagline">Verification funnel</h2>
                <div className="mt-4 space-y-3">
                  {statusCounts.map((entry) => (
                    <div key={entry.status}>
                      <div className="flex justify-between gap-3 type-caption">
                        <span className="capitalize text-body">{entry.label}</span>
                        <strong className="numeric-link text-ink">{entry.count}</strong>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-canvas">
                        <div
                          className="h-1.5 rounded-full bg-primary"
                          style={{ width: `${total ? (entry.count / total) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="utility-card">
                <h2 className="type-tagline">By category</h2>
                <div className="mt-4 space-y-3">
                  {categoryCounts.map((entry) => (
                    <div key={entry.category}>
                      <div className="flex justify-between gap-3 type-caption">
                        <span className="text-body">{entry.label}</span>
                        <strong className="numeric-link text-ink">{entry.count}</strong>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-canvas">
                        <div
                          className="h-1.5 rounded-full bg-primary"
                          style={{ width: `${(entry.count / categoryMax) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  {categoryCounts.length === 0 && (
                    <p className="type-caption">No categorized reports yet.</p>
                  )}
                </div>
              </div>

              <div className="utility-card">
                <h2 className="type-tagline">By authority</h2>
                <div className="mt-4 space-y-3">
                  {authorityCounts.map(([name, count]) => (
                    <div key={name}>
                      <div className="flex justify-between gap-3 type-caption">
                        <span className="text-body">{name}</span>
                        <strong className="numeric-link text-ink">{count}</strong>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-canvas">
                        <div
                          className="h-1.5 rounded-full bg-primary"
                          style={{ width: `${(count / authorityMax) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  {authorityCounts.length === 0 && (
                    <p className="type-caption">No authority data yet.</p>
                  )}
                </div>
              </div>

              <div className="utility-card">
                <h2 className="type-tagline">Hotspots</h2>
                <div className="mt-4 space-y-3">
                  {hotspots.map((item) => (
                    <Link
                      key={item.id}
                      href={`/cases/${encodeURIComponent(item.id)}`}
                      className="block rounded-xl border border-hairline p-3 transition-colors hover:border-primary"
                    >
                      <p className="type-caption-strong">{item.place}</p>
                      <p className="mt-1 type-caption">{item.cluster.count} reports within 500 m / 6 h</p>
                    </Link>
                  ))}
                  {hotspots.length === 0 && (
                    <p className="type-caption">No hotspots detected.</p>
                  )}
                </div>
              </div>
            </div>

            <p className="type-caption">
              Counts cover the public case register only. Verification decisions are
              made by authorized officers; candidate zones are analytic context, not
              findings.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

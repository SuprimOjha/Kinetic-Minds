"use client";

import Sidebar from "@/components/Sidebar";
import SiteFooter from "@/components/SiteFooter";

export default function PageShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[#f5f5f7]">
      <Sidebar subNavTitle={title} />

      <main>
        <section className="tile-light border-b border-[#e0e0e0] !py-12">
          <div className="content-narrow flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="type-hero-display text-[#1d1d1f]">{title}</h1>
              {subtitle && (
                <p className="mt-3 type-lead text-[#333333]">{subtitle}</p>
              )}
            </div>
            {actions}
          </div>
        </section>

        <section className="tile-parchment !py-12">
          <div className="content-narrow">{children}</div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

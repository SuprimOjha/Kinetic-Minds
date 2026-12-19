"use client";

import { useEffect } from "react";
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
  useEffect(() => {
    document.title = `${title} | Kinetic Trace`;
  }, [title]);

  return (
    <div className="min-h-dvh bg-canvas">
      <Sidebar subNavTitle={title} />

      <main>
        <section className="tile-light border-b border-hairline !py-12">
          <div className="content-narrow flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="type-hero-display">{title}</h1>
              {subtitle && <p className="mt-3 type-lead">{subtitle}</p>}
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

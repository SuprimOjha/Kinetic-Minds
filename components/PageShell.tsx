"use client";

import Sidebar from "@/components/Sidebar";

export default function PageShell({ title, subtitle, actions, children }: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[#f7f9f8]">
      <Sidebar />
      <main className="dashboard-main">
        <header className="page-header">
          <div className="min-w-0">
            <p className="type-caption text-slate-500">Kinetic Trace / Workspace</p>
            <h1 className="page-title mt-1 text-slate-900">{title}</h1>
            <p className="mt-1 type-caption text-slate-500">{subtitle}</p>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}

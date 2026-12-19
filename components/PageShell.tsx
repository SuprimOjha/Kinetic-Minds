"use client";

import Sidebar from "@/components/Sidebar";

export default function PageShell({
  title,
  subtitle,
  actions,
  children,
}: {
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
          <div>
            <p className="type-caption text-slate-500">Kinetic Trace / Workspace</p>
            <h1 className="mt-1 type-display-lg text-slate-900">{title}</h1>
            <p className="mt-1 type-body text-slate-500">{subtitle}</p>
          </div>
          {actions}
        </header>
        <div className="px-6 py-7 lg:px-9">{children}</div>
      </main>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ClipboardList, FileText, LayoutDashboard, ShieldCheck, Map, TraceMark } from "@/components/icons";

const navigation = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard, mobileLabel: "Home" },
  { label: "Reports", href: "/reports", icon: FileText, mobileLabel: "Report" },
  { label: "Map", href: "/map", icon: Map, mobileLabel: "Map" },
  { label: "Cases", href: "/cases", icon: Activity, mobileLabel: "Cases" },
  { label: "Ledger", href: "/ledger", icon: ClipboardList, mobileLabel: "Ledger" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => href === "/" ? pathname === href : pathname.startsWith(href);

  return (
    <>
      <header className="mobile-header">
        <Link href="/" className="flex items-center gap-2" aria-label="Kinetic Trace dashboard">
          <TraceMark size={25} className="text-emerald-400" />
          <span className="type-body-strong text-white">Kinetic Trace</span>
        </Link>
        <Link href="/about" className={`mobile-about ${pathname === "/about" ? "text-emerald-300" : ""}`}>About</Link>
      </header>

      <aside className="sidebar">
        <div className="flex items-center gap-3 px-4 py-5">
          <TraceMark size={30} className="shrink-0 text-emerald-400" />
          <div className="min-w-0">
            <h1 className="type-tagline text-white">Kinetic Trace</h1>
            <p className="mt-0.5 truncate type-fine-print text-slate-400">Environmental intelligence</p>
          </div>
        </div>
        <div className="px-4 pb-2 pt-5 type-micro-legal font-semibold uppercase tracking-wide text-slate-500">Workspace</div>
        <nav className="space-y-1 px-2" aria-label="Primary navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined} className={`nav-link ${isActive(item.href) ? "nav-link-active" : ""}`}>
              <Icon size={17} /><span>{item.label}</span>
            </Link>;
          })}
          <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined} className={`nav-link ${pathname === "/about" ? "nav-link-active" : ""}`}><ShieldCheck size={17} /><span>About</span></Link>
          <Link href="/admin" aria-current={pathname.startsWith("/admin") ? "page" : undefined} className={`nav-link ${pathname.startsWith("/admin") ? "nav-link-active" : ""}`}><ShieldCheck size={17} /><span>Officer sign-in</span></Link>
        </nav>
        <div className="mt-auto border-t border-slate-800 px-4 py-4">
          <p className="type-caption-strong text-white">Kinetic Minds</p>
          <p className="mt-0.5 type-fine-print text-slate-500">Catalyst 2026 · DEMO</p>
        </div>
      </aside>

      <nav className="mobile-tabs" aria-label="Primary navigation">
        {navigation.map((item) => {
          const Icon = item.icon;
          return <Link key={item.href} href={item.href} aria-label={item.label} aria-current={isActive(item.href) ? "page" : undefined} className={`mobile-tab ${isActive(item.href) ? "mobile-tab-active" : ""}`}>
            <Icon size={17} strokeWidth={1.7} /><span>{item.mobileLabel}</span>
          </Link>;
        })}
      </nav>
    </>
  );
}

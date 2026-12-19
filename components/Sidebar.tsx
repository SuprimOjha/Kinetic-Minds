"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Leaf,
  Map,
  ShieldCheck,
} from "lucide-react";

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
          <span className="rounded-lg bg-emerald-600 p-1.5 text-white"><Leaf size={18} /></span>
          <span className="type-body-strong text-white">Kinetic Trace</span>
        </Link>
        <Link href="/about" className={`mobile-about ${pathname === "/about" ? "text-emerald-300" : ""}`}>About</Link>
      </header>

      <aside className="sidebar">
        <div className="flex items-center gap-3 px-5 py-6">
          <div className="rounded-xl bg-emerald-600 p-2 text-white"><Leaf size={23} /></div>
          <div>
            <h1 className="type-tagline text-white">Kinetic Trace</h1>
            <p className="mt-1 type-fine-print text-slate-400">Environmental intelligence</p>
          </div>
        </div>
        <div className="px-5 pb-3 pt-7 type-fine-print font-semibold uppercase text-slate-500">Workspace</div>
        <nav className="space-y-1 px-3">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={`nav-link ${isActive(item.href) ? "nav-link-active" : ""}`}>
                <Icon size={18} /><span>{item.label}</span>
              </Link>
            );
          })}
          <Link href="/about" className={`nav-link ${pathname === "/about" ? "nav-link-active" : ""}`}><ShieldCheck size={18} /><span>About</span></Link>
          <Link href="/admin" className={`nav-link ${pathname.startsWith("/admin") ? "nav-link-active" : ""}`}><ShieldCheck size={18} /><span>Officer sign-in</span></Link>
        </nav>
        <div className="mt-auto border-t border-slate-800 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-800 p-2 text-slate-300"><ShieldCheck size={19} /></div>
            <div><p className="type-caption-strong text-white">Kinetic Minds</p><p className="mt-1 type-fine-print text-slate-500">Catalyst 2026 · DEMO</p></div>
          </div>
        </div>
      </aside>

      <nav className="mobile-tabs" aria-label="Primary navigation">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} aria-label={item.label} aria-current={isActive(item.href) ? "page" : undefined} className={`mobile-tab ${isActive(item.href) ? "mobile-tab-active" : ""}`}>
              <Icon size={19} strokeWidth={2} /><span>{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

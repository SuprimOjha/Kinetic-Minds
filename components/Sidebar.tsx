
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  FileText,
  LayoutDashboard,
  Map,
  ShieldCheck,
  ClipboardList,
  Settings,
  Leaf,
} from "lucide-react";

const navigation = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Reports", href: "/reports", icon: FileText },
  { label: "Environmental map", href: "/map", icon: Map },
  { label: "Case investigations", href: "/cases", icon: Activity },
  { label: "Compliance ledger", href: "/ledger", icon: ClipboardList },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="rounded-xl bg-emerald-600 p-2 text-white">
          <Leaf size={23} />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-white">
            Kinetic Trace
          </h1>
          <p className="text-xs text-slate-400">Environmental intelligence</p>
        </div>
      </div>

      <div className="px-5 pb-3 pt-7 text-xs font-semibold uppercase tracking-widest text-slate-500">
        Workspace
      </div>

      <nav className="space-y-1 px-3">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${active ? "nav-link-active" : ""}`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-slate-800 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-slate-800 p-2 text-slate-300">
            <ShieldCheck size={19} />
          </div>
          <div>
            <p className="text-sm font-medium text-white">Kinetic Minds</p>
            <p className="text-xs text-slate-500">Research workspace</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

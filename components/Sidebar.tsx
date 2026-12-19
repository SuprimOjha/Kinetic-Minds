"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "@/components/icons";

const navigation = [
  { label: "Overview", href: "/" },
  { label: "Reports", href: "/reports" },
  { label: "Map", href: "/map" },
  { label: "Cases", href: "/cases" },
  { label: "Ledger", href: "/ledger" },
  { label: "About", href: "/about" },
  { label: "Officer", href: "/admin" },
];

const sectionTitles: { prefix: string; title: string }[] = [
  { prefix: "/reports", title: "Reports" },
  { prefix: "/map", title: "Environmental Map" },
  { prefix: "/cases", title: "Cases" },
  { prefix: "/ledger", title: "Compliance Ledger" },
  { prefix: "/about", title: "About" },
  { prefix: "/admin", title: "Officer Workspace" },
];

export default function Sidebar({ subNavTitle }: { subNavTitle?: string }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === href : pathname.startsWith(href);

  const activeTitle =
    subNavTitle ??
    sectionTitles.find((entry) => pathname.startsWith(entry.prefix))?.title ??
    "Kinetic Trace";

  return (
    <>
      <nav className="global-nav" aria-label="Global navigation">
        <div className="global-nav-inner">
          <div className="hidden w-full items-center justify-between min-[834px]:flex">
            <Link href="/" className="flex items-center py-1" aria-label="Kinetic Trace home">
              <Image
                src="/logo.png"
                alt="Kinetic Trace"
                width={1024}
                height={451}
                priority
                className="h-6 w-auto object-contain"
              />
            </Link>

            <div className="global-nav-links">
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`global-nav-link ${isActive(item.href) ? "global-nav-link-active" : ""}`}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-4">
              <Link
                href="/cases"
                aria-label="Search cases"
                className="flex h-11 w-11 items-center justify-center text-[#cccccc] transition-colors hover:text-white"
              >
                <Search size={14} />
              </Link>
            </div>
          </div>

          <div className="flex w-full items-center justify-between min-[834px]:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              className="-ml-2 flex h-11 w-11 items-center justify-center text-white"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <Link href="/" className="flex items-center justify-center" aria-label="Kinetic Trace home">
              <Image
                src="/brand-icon.png"
                alt="Kinetic Trace"
                width={414}
                height={414}
                priority
                className="h-6 w-6 object-contain"
              />
            </Link>

            <Link
              href="/cases"
              aria-label="Search cases"
              className="-mr-2 flex h-11 w-11 items-center justify-center text-[#cccccc]"
            >
              <Search size={16} />
            </Link>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-[#272729] bg-black px-6 pb-6 pt-3 min-[834px]:hidden">
            <ul className="space-y-1">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`block type-dense-link ${isActive(item.href) ? "text-white" : "text-[#cccccc]"}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </nav>

      <div className="sub-nav-frosted">
        <div className="sub-nav-inner">
          <Link href={pathname} className="truncate type-tagline text-[#1d1d1f]">
            {activeTitle}
          </Link>

          <div className="flex items-center gap-5">
            <div className="hidden items-center gap-5 min-[736px]:flex">
              <Link
                href="/map"
                className={`inline-flex min-h-[44px] items-center type-button-utility ${isActive("/map") ? "text-[#1d1d1f]" : "text-[#333333]"}`}
              >
                Map
              </Link>
              <Link
                href="/cases"
                className={`inline-flex min-h-[44px] items-center type-button-utility ${isActive("/cases") ? "text-[#1d1d1f]" : "text-[#333333]"}`}
              >
                Cases
              </Link>
              <Link
                href="/admin"
                className={`inline-flex min-h-[44px] items-center type-button-utility ${isActive("/admin") ? "text-[#1d1d1f]" : "text-[#333333]"}`}
              >
                Officer
              </Link>
            </div>

            <Link
              href="/reports"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#0066cc] px-3.5 py-1.5 type-button-utility text-white transition-transform active:scale-95"
            >
              Submit report
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

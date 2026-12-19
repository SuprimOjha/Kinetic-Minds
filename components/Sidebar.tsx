"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "@/components/icons";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageToggle from "@/components/LanguageToggle";
import InstallAppButton from "@/components/InstallAppButton";
import { useUiLanguage, type DictKey } from "@/lib/i18n";

const navigation: { labelKey: DictKey; href: string }[] = [
  { labelKey: "nav_overview", href: "/" },
  { labelKey: "nav_reports", href: "/reports" },
  { labelKey: "nav_map", href: "/map" },
  { labelKey: "nav_cases", href: "/cases" },
  { labelKey: "nav_stats", href: "/stats" },
  { labelKey: "nav_ledger", href: "/ledger" },
  { labelKey: "nav_about", href: "/about" },
  { labelKey: "nav_officer", href: "/admin" },
];

const sectionTitles: { prefix: string; titleKey: DictKey; fallback: string }[] = [
  { prefix: "/reports", titleKey: "shell_reports_title", fallback: "Reports" },
  { prefix: "/map", titleKey: "shell_map_title", fallback: "Environmental Map" },
  { prefix: "/cases", titleKey: "shell_cases_title", fallback: "Cases" },
  { prefix: "/stats", titleKey: "shell_stats_title", fallback: "Statistics" },
  { prefix: "/ledger", titleKey: "shell_ledger_title", fallback: "Compliance Ledger" },
  { prefix: "/about", titleKey: "shell_about_title", fallback: "About" },
  { prefix: "/admin", titleKey: "shell_admin_title", fallback: "Officer Workspace" },
];

export default function Sidebar({ subNavTitle }: { subNavTitle?: string }) {
  const pathname = usePathname();
  const { t } = useUiLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === href : pathname.startsWith(href);

  const activeTitle =
    subNavTitle ??
    (pathname === "/"
      ? t("nav_overview")
      : sectionTitles.find((entry) => pathname.startsWith(entry.prefix))
        ? t(
            sectionTitles.find((entry) => pathname.startsWith(entry.prefix))!
              .titleKey,
          )
        : t("home_title"));

  return (
    <>
      <nav className="global-nav" aria-label="Global navigation">
        <div className="global-nav-inner">
          <div className="hidden w-full items-center justify-between min-[834px]:flex">
            <Link href="/" className="flex items-center py-1" aria-label={t("nav_home")}>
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
                  {t(item.labelKey)}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LanguageToggle />
              <Link
                href="/cases"
                aria-label={t("nav_search_cases")}
                className="flex h-11 w-11 items-center justify-center text-white/60 transition-colors hover:text-white"
              >
                <Search size={14} />
              </Link>
            </div>
          </div>

          <div className="flex w-full items-center justify-between min-[834px]:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? t("nav_close_menu") : t("nav_open_menu")}
              aria-expanded={menuOpen}
              className="-ml-2 flex h-11 w-11 items-center justify-center text-white"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <Link href="/" className="flex items-center justify-center" aria-label={t("nav_home")}>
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
              aria-label={t("nav_search_cases")}
              className="-mr-2 flex h-11 w-11 items-center justify-center text-white/60"
            >
              <Search size={16} />
            </Link>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-white/10 bg-black px-6 pb-6 pt-3 min-[834px]:hidden">
            <ul className="space-y-1">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`block type-dense-link ${isActive(item.href) ? "text-white" : "text-white/60"}`}
                  >
                    {t(item.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <ThemeToggle />
              <LanguageToggle />
              <InstallAppButton className="pearl-button !bg-white/10 !text-white" />
            </div>
          </div>
        )}
      </nav>

      <div className="sub-nav-frosted">
        <div className="sub-nav-inner">
          <Link href={pathname} className="truncate type-tagline">
            {activeTitle}
          </Link>

          <div className="flex items-center gap-5">
            <div className="hidden items-center gap-5 min-[736px]:flex">
              <Link
                href="/map"
                className={`inline-flex min-h-[44px] items-center type-button-utility ${isActive("/map") ? "text-ink" : "text-body"}`}
              >
                {t("subnav_map")}
              </Link>
              <Link
                href="/cases"
                className={`inline-flex min-h-[44px] items-center type-button-utility ${isActive("/cases") ? "text-ink" : "text-body"}`}
              >
                {t("subnav_cases")}
              </Link>
              <Link
                href="/admin"
                className={`inline-flex min-h-[44px] items-center type-button-utility ${isActive("/admin") ? "text-ink" : "text-body"}`}
              >
                {t("subnav_officer")}
              </Link>
            </div>

            <Link
              href="/reports"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-primary px-3.5 py-1.5 type-button-utility text-white transition-transform active:scale-95"
            >
              {t("nav_submit")}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

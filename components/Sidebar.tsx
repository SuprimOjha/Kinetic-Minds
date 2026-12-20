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
  { labelKey: "nav_about", href: "/about" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { t } = useUiLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === href : pathname.startsWith(href);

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
                height={427}
                priority
                className="h-10 w-auto object-contain"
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
                className="flex h-11 w-11 items-center justify-center text-nav-muted transition-colors hover:text-nav-ink"
              >
                <Search size={16} />
              </Link>
              <Link
                href="/reports"
                className="ml-1 inline-flex h-10 items-center justify-center rounded-full bg-primary px-4 type-button-utility text-white transition-transform active:scale-95"
              >
                {t("nav_submit")}
              </Link>
            </div>
          </div>

          <div className="flex w-full items-center justify-between min-[834px]:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? t("nav_close_menu") : t("nav_open_menu")}
              aria-expanded={menuOpen}
              className="-ml-2 flex h-11 w-11 items-center justify-center text-nav-ink"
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
                className="h-8 w-8 object-contain"
              />
            </Link>

            <Link
              href="/cases"
              aria-label={t("nav_search_cases")}
              className="-mr-2 flex h-11 w-11 items-center justify-center text-nav-muted"
            >
              <Search size={16} />
            </Link>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-nav-hairline bg-nav-surface px-6 pb-6 pt-3 min-[834px]:hidden">
            <ul className="space-y-1">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`block type-dense-link ${isActive(item.href) ? "text-nav-ink" : "text-nav-muted"}`}
                  >
                    {t(item.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <ThemeToggle />
              <LanguageToggle />
              <InstallAppButton className="pearl-button !bg-nav-chip !text-nav-ink" />
            </div>
          </div>
        )}
      </nav>
    </>
  );
}

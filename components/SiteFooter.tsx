"use client";

import Link from "next/link";
import { useUiLanguage, type DictKey } from "@/lib/i18n";

const columns: { headingKey: DictKey; links: { labelKey: DictKey; href: string }[] }[] = [
  {
    headingKey: "footer_platform",
    links: [
      { labelKey: "footer_overview", href: "/" },
      { labelKey: "footer_submit", href: "/reports" },
      { labelKey: "footer_map", href: "/map" },
    ],
  },
  {
    headingKey: "footer_evidence",
    links: [
      { labelKey: "footer_register", href: "/cases" },
      { labelKey: "footer_about", href: "/about" },
      { labelKey: "footer_officer", href: "/admin" },
    ],
  },
];

export default function SiteFooter() {
  const { t } = useUiLanguage();

  return (
    <footer className="site-footer border-t border-hairline">
      <div className="content-narrow">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
          {columns.map((column) => (
            <div key={column.headingKey}>
              <h2 className="type-caption-strong">{t(column.headingKey)}</h2>
              <ul className="mt-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="type-dense-link text-body">
                      {t(link.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h2 className="type-caption-strong">Kinetic Minds</h2>
            <p className="mt-3 type-fine-print leading-5">{t("footer_blurb")}</p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-hairline pt-5 type-fine-print">
          <span>{t("footer_legal")}</span>
          <button
            type="button"
            onClick={() => {
              try {
                window.localStorage.removeItem("kt-tour-seen");
              } catch {
                /* ignore */
              }
              window.location.reload();
            }}
            className="text-left underline decoration-dotted underline-offset-4 hover:text-ink"
          >
            {t("tour_replay")}
          </button>
        </div>
      </div>
    </footer>
  );
}

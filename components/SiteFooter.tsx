import Link from "next/link";

const columns = [
  {
    heading: "Platform",
    links: [
      { label: "Overview", href: "/" },
      { label: "Submit report", href: "/reports" },
      { label: "Environmental map", href: "/map" },
      { label: "Officer sign-in", href: "/admin" },
    ],
  },
  {
    heading: "Evidence",
    links: [
      { label: "Case register", href: "/cases" },
      { label: "Compliance ledger", href: "/ledger" },
      { label: "Method & safeguards", href: "/about" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="site-footer border-t border-[#e0e0e0]">
      <div className="content-narrow">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
          {columns.map((column) => (
            <div key={column.heading}>
              <h2 className="type-caption-strong text-[#1d1d1f]">{column.heading}</h2>
              <ul className="mt-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="type-dense-link text-[#333333]">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h2 className="type-caption-strong text-[#1d1d1f]">Kinetic Minds</h2>
            <p className="mt-3 type-fine-print leading-5 text-[#7a7a7a]">
              Koshi Province environmental evidence workflow. Catalyst 2026.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-[#e0e0e0] pt-5 type-fine-print text-[#7a7a7a]">
          Kinetic Trace · Human-reviewed civic environmental records.
        </div>
      </div>
    </footer>
  );
}

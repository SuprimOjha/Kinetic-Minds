import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import { LanguageProvider } from "@/lib/i18n";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-nepali",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://kinetic-trace.app",
  ),
  title: {
    default: "Kinetic Trace | Environmental Intelligence for Koshi Province",
    template: "%s | Kinetic Trace",
  },
  description:
    "An AI-assisted environmental evidence and accountability platform for Nepal. Residents submit reports, Z.ai structures the evidence, officers verify and approve bilingual notices.",
  applicationName: "Kinetic Trace",
  keywords: [
    "environmental monitoring",
    "Nepal",
    "Koshi Province",
    "air quality",
    "citizen reporting",
    "pollution evidence",
  ],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-64.png", type: "image/png", sizes: "64x64" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "Kinetic Trace",
    title: "Kinetic Trace | Environmental Intelligence for Koshi Province",
    description:
      "Community environmental evidence with deterministic wind analysis and human-approved bilingual notices.",
    locale: "en_US",
    alternateLocale: ["ne_NP"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kinetic Trace",
    description:
      "Community environmental evidence with deterministic wind analysis and human-approved bilingual notices.",
  },
  appleWebApp: {
    capable: true,
    title: "Kinetic Trace",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#101116" },
  ],
};

/* Applied before first paint so the chosen theme never flashes. */
const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem("kt-theme");
    var theme = stored === "light" || stored === "dark" || stored === "system"
      ? stored
      : "system";
    var resolved = theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme;
    document.documentElement.dataset.theme = resolved;
    var lang = localStorage.getItem("kt-lang");
    if (lang === "ne" || lang === "en") document.documentElement.lang = lang;
  } catch (error) {
    document.documentElement.dataset.theme = "light";
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${notoDevanagari.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

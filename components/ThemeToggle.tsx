"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "@/components/icons";
import { useUiLanguage } from "@/lib/i18n";

/* Light / dark / system theme control, persisted in localStorage.
   The initial data-theme attribute is applied by an inline script in the
   root layout before first paint, so toggling here only needs to sync. */

type ThemeChoice = "light" | "dark" | "system";

function applyTheme(choice: ThemeChoice) {
  const resolved =
    choice === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : choice;
  document.documentElement.dataset.theme = resolved;
}

export default function ThemeToggle() {
  const { t } = useUiLanguage();
  const [choice, setChoice] = useState<ThemeChoice>("system");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = window.localStorage.getItem("kt-theme");
      if (stored === "light" || stored === "dark" || stored === "system") {
        setChoice(stored);
      }
      setMounted(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    applyTheme(choice);
    window.localStorage.setItem("kt-theme", choice);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if ((window.localStorage.getItem("kt-theme") ?? "system") === "system") {
        applyTheme("system");
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [choice, mounted]);

  if (!mounted) {
    return <div className="segmented-toggle" aria-hidden="true" />;
  }

  const options: { value: ThemeChoice; label: string; icon?: React.ReactNode }[] = [
    { value: "light", label: t("theme_light"), icon: <Sun size={13} /> },
    { value: "dark", label: t("theme_dark"), icon: <Moon size={13} /> },
    { value: "system", label: t("theme_system") },
  ];

  return (
    <div
      className="segmented-toggle"
      role="group"
      aria-label={t("common_theme")}
      title={t("common_theme")}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={choice === option.value}
          onClick={() => setChoice(option.value)}
        >
          {option.icon}
          <span className="ml-1 hidden xl:inline">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

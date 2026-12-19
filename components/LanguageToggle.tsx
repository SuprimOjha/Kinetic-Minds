"use client";

import { useUiLanguage } from "@/lib/i18n";

/* EN | नेपाली segmented switch for the public pages. */

export default function LanguageToggle() {
  const { lang, setLang } = useUiLanguage();

  return (
    <div
      className="segmented-toggle"
      role="group"
      aria-label="Language / भाषा"
      title="Language / भाषा"
    >
      <button
        type="button"
        aria-pressed={lang === "en"}
        onClick={() => setLang("en")}
      >
        EN
      </button>
      <button
        type="button"
        lang="ne"
        aria-pressed={lang === "ne"}
        onClick={() => setLang("ne")}
      >
        नेपाली
      </button>
    </div>
  );
}

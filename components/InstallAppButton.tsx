"use client";

import { useEffect, useState } from "react";
import { Download } from "@/components/icons";
import { useUiLanguage } from "@/lib/i18n";

type InstallPromptEvent = Event & {
  prompt: () => void;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/* Shows the native PWA install affordance when the browser offers one. */

export default function InstallAppButton({ className }: { className?: string }) {
  const { t } = useUiLanguage();
  const [event, setEvent] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (nativeEvent: Event) => {
      nativeEvent.preventDefault();
      setEvent(nativeEvent as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!event) return null;

  return (
    <button
      type="button"
      className={className ?? "pearl-button"}
      onClick={() => {
        void event.prompt();
        setEvent(null);
      }}
    >
      <Download size={16} />
      {t("pwa_install")}
    </button>
  );
}

/* eslint-disable @next/next/no-html-link-for-pages --
   A next/link would require the client bundle to be loadable offline; this
   page is exactly the case where it may not be (the service worker serves it
   under any failed URL, where hydration can silently fail). The native
   anchor is deliberate: the browser follows it even with zero JS. */

"use client";

import { useState } from "react";
import { RotateCw } from "@/components/icons";

/* The offline fallback page is served by the service worker from cache —
   sometimes under a URL it was not rendered for (any failed navigation
   falls back to it), where React hydration may never complete because a
   chunk fetch fails offline. The retry therefore MUST work without JS:
   a native <a href="/"> navigation is intercepted by the service worker's
   network-first handler and lands on the cached shell. The click handler
   only adds the spinner; if hydration never happened, the browser simply
   follows the link. */

export default function OfflineRetry() {
  const [retrying, setRetrying] = useState(false);

  return (
    <a
      href="/"
      className="primary-button"
      aria-disabled={retrying}
      onClick={(event) => {
        if (retrying) {
          event.preventDefault();
          return;
        }
        setRetrying(true);
      }}
    >
      <RotateCw size={16} className={retrying ? "animate-spin" : undefined} />
      {retrying ? "Trying…" : "Try again"}
    </a>
  );
}

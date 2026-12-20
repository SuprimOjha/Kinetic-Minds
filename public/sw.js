/* Kinetic Trace service worker — offline shell + smart caching.
   - Navigations: network-first with offline page fallback.
   - Static assets (/_next/static, images): cache-first, revalidate in background.
   - API calls: always network (evidence data must be fresh). */

const VERSION = "kt-static-v4";
const STATIC_CACHE = `${VERSION}-static`;
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [OFFLINE_URL, "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        /* Precache item by item: one flaky request must never abort the whole
           install. If addAll() rejects, the worker never activates and users
           lose the offline fallback — leaving the raw browser error page as
           the only thing they ever see when the network fails. */
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache
              .add(new Request(url, { cache: "reload" }))
              .catch(() => {}),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(VERSION))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached ?? caches.match(OFFLINE_URL))
            .then(
              (fallback) =>
                fallback ??
                new Response("Offline", { status: 503, statusText: "Offline" }),
            ),
        ),
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    /\.(?:css|js|woff2?|png|jpe?g|svg|webp|ico)$/.test(url.pathname);

  if (isStatic) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(
            () =>
              cached ??
              /* Never hand respondWith() an undefined promise: a rejected
                 respondWith breaks the worker's handling of the whole load. */
              new Response("", { status: 504, statusText: "Offline" }),
          );
        return cached ?? network;
      }),
    );
  }
});

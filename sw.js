/**
 * SIKUNCUNG v2.6 BEDAS — Lightweight Network-First Service Worker (PWA)
 * Memastikan pengguna selalu mendapat update terbaru sambil tetap bisa diinstal di Android
 */
const CACHE_NAME = "sikuncung-pwa-v26";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/img/favicon.png",
  "./assets/img/sikuncung-emblem.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() => caches.match(req))
  );
});

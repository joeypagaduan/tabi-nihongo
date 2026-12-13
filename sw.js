// Offline support: serve the app shell from cache, refresh it in the background.
// The cache is named after APP_VERSION (version.js), so each release refreshes it.
importScripts("version.js"); // defines self.APP_VERSION
const CACHE = "tabi-nihongo-" + self.APP_VERSION;
const FILES = ["./", "index.html", "styles.css", "data.js", "readings.js", "speech.js", "cheer.js", "app.js", "practice.js", "talk.js", "show.js", "numbers.js", "money.js", "trip.js", "progress.js", "help.js", "team.js", "qr.js", "sync.js", "firebase-config.js", "version.js", "qr.svg", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  // cache: "reload" skips the browser's HTTP cache, so a new version never stores an old file.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      // Background refresh asks the server whether the file changed (cheap when it hasn't).
      const network = fetch(e.request.mode === "navigate" ? e.request : new Request(e.request.url, { cache: "no-cache", credentials: "same-origin" }))
        .then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => cached);
      return cached || network;
    })
  );
});

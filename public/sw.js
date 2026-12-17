// Only the public app shell and static assets are available offline.
const cacheName = "gamehub-static-v1";
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
function staticAsset(url) {
  return (
    url.origin === self.location.origin &&
    ["/_next/static/", "/art/", "/brands/"].some((prefix) =>
      url.pathname.startsWith(prefix),
    )
  );
}
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-games") return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const resources = [
        ...new Set(
          event.data.resources.filter((value) => staticAsset(new URL(value))),
        ),
      ];
      const shell = await fetch("/", { cache: "no-cache" });
      if (!shell.ok || shell.redirected) return;
      const html = await shell.clone().text();
      const matches = [
        ...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g),
      ];
      const assets = new Set([
        ...resources,
        ...matches.map((match) => match[1]),
        "/art/neon.webp",
        "/art/orbit.webp",
      ]);
      await Promise.all(
        [...assets].map(async (value) => {
          if (!(await cache.match(value))) await cache.add(value);
        }),
      );
      await cache.put("/", shell);
      event.source?.postMessage("gamehub-offline-ready");
    })().catch(() => {}),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate" && url.pathname === "/") {
    event.respondWith(
      fetch(req).catch(
        async () => (await caches.match("/")) || Response.error(),
      ),
    );
  } else if (staticAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(cacheName);
        const cached = await cache.match(req);
        if (cached && url.pathname.startsWith("/_next/static/")) return cached;
        try {
          const response = await fetch(req);
          if (response.ok) await cache.put(req, response.clone());
          return response;
        } catch {
          return cached || Response.error();
        }
      })(),
    );
  }
});

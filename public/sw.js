// Only the public app shell and static assets are available offline.
const cacheName = "gamehub-static-v2";
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
function staticAsset(url) {
  return (
    url.origin === self.location.origin &&
    ["/_next/static/", "/art/", "/arcade/", "/credits.html"].some((prefix) =>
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
      if (await cache.match("/"))
        event.source?.postMessage("gamehub-offline-ready");
      const shell = await fetch("/", { cache: "no-cache" });
      if (!shell.ok || shell.redirected) return;
      const html = await shell.clone().text();
      const matches = [
        ...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g),
      ];
      const assets = new Set([
        ...resources,
        ...matches.map((match) => match[1]),
        "/art/skyline.webp",
        "/art/neon.webp",
        "/art/snake.webp",
        "/art/chess.webp",
        "/art/sudoku.webp",
        "/art/mines.webp",
        "/art/retro.webp",
        "/arcade/index.html",
        "/arcade/games.js",
        "/arcade/crisp.js",
        "/arcade/start.js",
        "/arcade/sound.js",
        "/art/orbit.webp",
        "/credits.html",
        "/arcade/LICENSE-games.txt",
        "/arcade/LICENSE-engine.txt",
        "/arcade/LICENSE-chess.txt",
      ]);
      await Promise.all(
        [...assets].map(async (value) => {
          if (!(await cache.match(value))) await cache.add(value);
        }),
      );
      await cache.put("/", shell);
      await caches.delete("gamehub-static-v1");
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
        async () =>
          (await (await caches.open(cacheName)).match("/")) || Response.error(),
      ),
    );
  } else if (staticAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(cacheName);
        const cached = await cache.match(req);
        if (cached) return cached;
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

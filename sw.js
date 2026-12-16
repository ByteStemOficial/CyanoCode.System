// Cyancube – service worker: cache básico do app. A API (api.php) nunca é guardada.
const CACHE = "cyancube-v5";
const SHELL = [
  "./",
  "index.html",
  "style.css?v=26",
  "theme.css?v=5",
  "games.js?v=1",
  "app.js?v=34",
  "manifest.webmanifest",
  "public/mascote.gif",
  "public/flame.gif",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) =>
        Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (
    r.method !== "GET" ||
    u.origin !== location.origin ||
    u.pathname.endsWith("api.php")
  )
    return;
  // páginas: rede primeiro; sem internet, abre a última versão guardada
  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r)
        .then((res) => {
          const cp = res.clone();
          caches.open(CACHE).then((c) => c.put("index.html", cp));
          return res;
        })
        .catch(() =>
          caches.match("index.html").then((m) => m || caches.match("./")),
        ),
    );
    return;
  }
  // arquivos estáticos: usa o guardado e atualiza em segundo plano
  e.respondWith(
    caches.match(r).then((hit) => {
      const net = fetch(r)
        .then((res) => {
          if (res.ok) {
            const cp = res.clone();
            caches.open(CACHE).then((c) => c.put(r, cp));
          }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    }),
  );
});

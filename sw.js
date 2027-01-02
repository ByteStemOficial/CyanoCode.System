// Cyancube – service worker: cache básico do app. A API (api.php) nunca é guardada.
const CACHE = "cyancube-v30";
const SHELL = [
  "./",
  "index.html",
  "css/base.css?v=2",
  "css/textures.css?v=1",
  "css/theme.css?v=10",
  "css/trail.css?v=9",
  "css/tower.css?v=6",
  "css/atelier.css?v=5",
  "css/settings.css?v=2",
  "css/dark.css?v=4",
  "js/core.js?v=3",
  "js/icons.js?v=5",
  "js/crystals.js?v=8",
  "js/session.js?v=8",
  "js/avatar.js?v=2",
  "js/components.js?v=8",
  "js/games.js?v=4",
  "js/views.js?v=8",
  "js/account.js?v=3",
  "js/trail.js?v=7",
  "js/tower.js?v=8",
  "js/atelier.js?v=3",
  "js/main.js?v=1",
  "js/methods.js?v=1",
  "js/settings.js?v=2",
  "img/chest-body.webp",
  "img/chest-lid.webp",
  "img/chest-hasp.webp",
  "img/chest-lock-top.webp",
  "img/chest-lock-bot.webp",
  "manifest.webmanifest",
  "public/mascote.gif",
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

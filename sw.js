/* オフライン用 Service Worker — 更新したら VERSION を変えると全端末で入れ替わります */
const VERSION = "rainsim-v1";
const FILES = [
  "./", "./index.html", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png",
  "./icon-maskable-192.png", "./icon-maskable-512.png",
  "./apple-touch-icon.png", "./favicon.ico", "./favicon-32.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.mode === "navigate") {
    /* 画面遷移: キャッシュ優先(オフラインでも即起動)、裏で最新を取得して次回に反映 */
    e.respondWith(
      caches.match("./index.html").then(hit => {
        const net = fetch(r).then(res => {
          if (res && res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put("./index.html", cp)); }
          return res;
        }).catch(() => null);
        return hit || net.then(res => res || new Response("オフラインです", {status: 503}));
      })
    );
    return;
  }
  e.respondWith(
    caches.match(r).then(hit => hit || fetch(r).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); }
      return res;
    }))
  );
});

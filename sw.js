/* Azz Page offline service worker */
var C = "azzpage-v1";
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(C).then(function (c) {
    return c.addAll(["./", "index.html", "config.js", "manifest.webmanifest", "icon-192.png", "setup.html"]);
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== C; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.hostname === "api.telegram.org") return;      /* never cache telegram traffic */
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then(function (r) {
      if (r && r.ok) caches.open(C).then(function (c) { c.put(e.request, r.clone()); });
      return r;
    }).catch(function () {
      return caches.match(e.request).then(function (h) { return h || caches.match("index.html"); });
    }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (hit) {
    if (hit) return hit;
    return fetch(e.request).then(function (r) {
      if (r && r.ok) caches.open(C).then(function (c) { c.put(e.request, r.clone()); });
      return r;
    }).catch(function () { return new Response("offline", { status: 503 }); });
  }));
});

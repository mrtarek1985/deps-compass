// Keeps the app's own files on the phone so it opens even with weak internet.
// School data is never stored here; it always comes from Compass.
// The page and settings always try the internet first, so a new version shows at the next open.
var CACHE = 'compass-app-v4';
var FILES = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) { return fetch(new Request(f, { cache: 'reload' })).then(function (r) { if (r.ok) return c.put(f, r); }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function fresh(req) {
  // Internet first (no browser cache); if it is slow or offline, use the saved copy.
  return caches.open(CACHE).then(function (c) {
    var net = fetch(req, { cache: 'no-store' }).then(function (r) { if (r && r.ok) c.put(req, r.clone()); return r; });
    var slow = new Promise(function (ok) { setTimeout(ok, 3500); }).then(function () { return c.match(req, { ignoreSearch: true }); });
    return Promise.race([net.catch(function () { return c.match(req, { ignoreSearch: true }); }), slow.then(function (hit) { return hit || net; })]);
  });
}
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate' || /\/$|index\.html$|config\.js$/.test(u.pathname)) { e.respondWith(fresh(e.request)); return; }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});

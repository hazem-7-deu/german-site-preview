var CACHE = 'gx-audio-v1';
var PAGES = 'gx-pages-v1';
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(PAGES).then(function (c) {
    return c.addAll(['./drill.html']).catch(function () {});
  }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (u.origin !== location.origin) return;

  /* audio clips: cache first, as before */
  if (u.pathname.indexOf('/a/') >= 0) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        return fetch(e.request).then(function (r) {
          if (r && r.ok && r.status === 200) c.put(e.request, r.clone());
          return r;
        });
      });
    }));
    return;
  }

  /* speaking drill page: fresh copy when online, saved copy offline */
  if (e.request.mode === 'navigate' && /\/drill(\.html)?$/.test(u.pathname)) {
    e.respondWith(fetch(e.request).then(function (r) {
      if (r && r.ok) {
        var copy = r.clone();
        caches.open(PAGES).then(function (c) { c.put('./drill.html', copy); });
      }
      return r;
    }).catch(function () {
      return caches.match('./drill.html').then(function (hit) {
        return hit || new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      });
    }));
  }
});

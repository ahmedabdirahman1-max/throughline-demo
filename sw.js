/* Throughline offline service worker */
var CACHE = 'throughline-bdefe740eeec';
var PRECACHE = ["./","./index.html","./manifest.json","./app-icon.png","./favicon.ico","./_expo/static/js/web/AppEntry-bdefe740eeec7e42adf4f300f4b7a0b4.js"];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // cache each individually so one failure doesn't abort the whole shell
      return Promise.all(PRECACHE.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // don't touch cross-origin

  e.respondWith(
    caches.open(CACHE).then(async function (cache) {
      var cached = await cache.match(req);
      if (cached) {
        // refresh in the background, ignore failures (offline)
        fetch(req).then(function (res) { if (res && res.ok) cache.put(req, res.clone()); }).catch(function () {});
        return cached;
      }
      try {
        var res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      } catch (err) {
        if (req.mode === 'navigate') {
          var shell = await cache.match('./') || await cache.match('index.html');
          if (shell) return shell;
        }
        throw err;
      }
    })
  );
});

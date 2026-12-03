/* Семейное Древо — офлайн-кэш.

   Программа должна открываться без интернета, но при этом обновляться,
   как только новая сборка выложена на сайт. Поэтому: имя кэша привязано
   к номеру сборки, свежий файл берётся из сети, а кэш — запасной путь,
   если сети нет. Старые кэши стираются при установке новой сборки. */
var BUILD = '37';
var CACHE = 'drevo-' + BUILD;
var SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(u).catch(function () {});
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) {
      return k === CACHE ? null : caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('message', function (e) {
  if (e.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var url = new URL(r.url);
  if (url.origin !== location.origin) return;        // карта и шрифты — мимо кэша
  e.respondWith(
    fetch(r).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(r, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(r).then(function (hit) {
        return hit || caches.match('./index.html');
      });
    })
  );
});

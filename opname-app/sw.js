// Service worker: menyimpan aplikasi di HP supaya bisa dibuka tanpa internet,
// dan menyimpan foto barang yang pernah dilihat.
var VERSI = 'opname-v11';
var SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'xlsx.full.min.js'];
var FOTO = 'opname-foto-v1';
var MAKS_FOTO = 4000;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSI && k !== FOTO; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // server Apps Script: selalu langsung ke internet
  if (/script\.google(usercontent)?\.com$/.test(url.hostname)) return;
  // foto barang dari Google Drive
  if (req.destination === 'image' && url.origin !== self.location.origin) {
    e.respondWith(caches.open(FOTO).then(function (c) {
      return c.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && (res.ok || res.type === 'opaque')) {
            c.put(req, res.clone());
            c.keys().then(function (ks) { if (ks.length > MAKS_FOTO) ks.slice(0, ks.length - MAKS_FOTO).forEach(function (k) { c.delete(k); }); });
          }
          return res;
        });
      });
    }));
    return;
  }
  // file aplikasi: pakai yang tersimpan, sambil memperbarui di belakang
  if (url.origin === self.location.origin) {
    e.respondWith(caches.open(VERSI).then(function (c) {
      return c.match(req, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(req).then(function (res) { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
  }
});

/* SlipFlow — Service Worker
 * Aset statis: cache-dulu + segarkan di latar. Navigasi: jaringan-dulu, cadangan offline.
 * API Google Apps Script TIDAK PERNAH di-cache (data keuangan selalu segar dari server).
 * Naikkan VERSI setiap rilis. */
var VERSI = 'slipflow-v1.0.0';
var ASET = ['./', './index.html', './manifest.json', './css/app.css?v=1.0.0', './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/inti.js?v=1.0.0',
  './js/grafik.js?v=1.0.0', './js/ekspor.js?v=1.0.0', './js/hal-dashboard.js?v=1.0.0', './js/hal-transaksi.js?v=1.0.0', './js/hal-tagihan.js?v=1.0.0',
  './js/hal-master.js?v=1.0.0', './js/hal-laporan.js?v=1.0.0', './js/hal-pengaturan.js?v=1.0.0', './js/qrcode.js?v=1.0.0', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './fonts/inter-latin-400-normal.woff2', './fonts/inter-latin-500-normal.woff2', './fonts/inter-latin-600-normal.woff2', './fonts/inter-latin-700-normal.woff2',
  './fonts/plus-jakarta-sans-latin-600-normal.woff2', './fonts/plus-jakarta-sans-latin-700-normal.woff2', './fonts/plus-jakarta-sans-latin-800-normal.woff2'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/script\.google(usercontent)?\.com$/.test(url.hostname) || /accounts\.google\.com$/.test(url.hostname)) return;   // API & login: langsung ke jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var s = r.clone(); caches.open(VERSI).then(function (c) { c.put('./index.html', s); }); return r; }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  var bolehCache = url.origin === location.origin;
  if (!bolehCache) return;
  e.respondWith(caches.match(req).then(function (hit) {
    var jaringan = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) { var s = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, s); }); } return r; }).catch(function () { return hit; });
    return hit || jaringan;
  }));
});

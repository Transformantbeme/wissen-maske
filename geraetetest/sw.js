'use strict';

var CACHE = 'geraetetest-v1';
var DATEIEN = ['./', './index.html', './geraetetest.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(DATEIEN); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (namen) {
      return Promise.all(namen.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Netz zuerst, bei Fehler der Zwischenspeicher. Nur eigene Dateien.
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) { return; }
  e.respondWith(
    fetch(e.request).catch(function () {
      return caches.match(e.request, { ignoreSearch: true });
    })
  );
});

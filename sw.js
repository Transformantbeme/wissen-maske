'use strict';

// Hält nur das Programm der Maske vor (App-Shell). Anfragen an die Ablage und an fremde Adressen
// fasst dieser Service Worker nie an: Daten aus dem Repo liegen hier nie im Zwischenspeicher.

var CACHE = 'wissen-maske-v3';
// Bereich dieses Workers (z. B. /wissen-maske/). Startseite ist nur die Wurzel des Bereichs oder index.html darin.
var BEREICH = new URL('./', self.location.href).pathname;
var GRUNDDATEIEN = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

// Dateien, die index.html einbindet (script, link), damit auch der erste Besuch offline trägt.
function eingebunden(html) {
  var out = [];
  var re = /(?:src|href)="([^"]+)"/g;
  var m;
  while ((m = re.exec(html)) !== null) {
    var u = new URL(m[1], self.location.href);
    if (u.origin === self.location.origin) { out.push(u.href); }
  }
  return out;
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return fetch('./index.html', { cache: 'no-store' }).then(function (res) {
        var kopie = res.clone();
        return res.text().then(function (html) {
          // Doppelte Adressen lehnt addAll ab, deshalb zuerst zu absoluten Adressen ohne Wiederholung machen.
          var alle = {};
          GRUNDDATEIEN.concat(eingebunden(html)).forEach(function (u) { alle[new URL(u, self.location.href).href] = true; });
          return c.addAll(Object.keys(alle)).then(function () {
            return c.put('./index.html', kopie);
          });
        });
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (namen) {
      return Promise.all(namen.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  // Nur eigene Dateien per GET. Alles andere (api.github.com u. a.) geht unverändert ins Netz.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) { return; }
  var seite = e.request.mode === 'navigate';
  // Andere Seiten im Bereich (Unterpfade wie geraetetest/, direkt geöffnete Dateien) fasst der Worker nicht an:
  // Sie werden weder als Startseite abgelegt noch offline mit der Maske beantwortet.
  if (seite && url.pathname !== BEREICH && url.pathname !== BEREICH + 'index.html') { return; }
  var startseite = new URL('./index.html', self.location.href).href;
  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res.ok) {
        var kopie = res.clone();
        // Seitenaufrufe (auch mit ?title=… vom Teilen) liegen immer unter index.html; Adressen mit Suchteil
        // kommen nie in den Zwischenspeicher.
        if (seite) {
          // Neue Antwort bauen: Die abgelegte soll nicht die Adresse mit Suchteil tragen (Response.url).
          caches.open(CACHE).then(function (c) {
            return kopie.blob().then(function (body) {
              return c.put(startseite, new Response(body, { status: kopie.status, statusText: kopie.statusText, headers: kopie.headers }));
            });
          });
        } else if (url.search === '') {
          caches.open(CACHE).then(function (c) { return c.put(e.request, kopie); });
        }
      }
      return res;
    }).catch(function () {
      if (seite) { return caches.match(startseite); }
      return caches.match(e.request, { ignoreSearch: true, ignoreVary: true });
    })
  );
});

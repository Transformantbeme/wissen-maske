(function () {
  'use strict';

  var KEY = 'geraetetest-erster-start';
  var $ = function (id) { return document.getElementById(id); };

  function paare(params) {
    var zeilen = [];
    params.forEach(function (wert, name) {
      zeilen.push(name + ' = ' + wert);
    });
    return zeilen.length ? zeilen.join('\n') : '(keine)';
  }

  function alter(ms) {
    var minuten = Math.floor(ms / 60000);
    var stunden = Math.floor(minuten / 60);
    var tage = Math.floor(stunden / 24);
    if (tage >= 1) { return tage + ' Tage und ' + (stunden - tage * 24) + ' Stunden'; }
    if (stunden >= 1) { return stunden + ' Stunden und ' + (minuten - stunden * 60) + ' Minuten'; }
    return minuten + ' Minuten';
  }

  var loc = window.location;
  var adresse = loc.href;
  var abfrage = paare(new URLSearchParams(loc.search));
  var hashRoh = loc.hash.replace(/^#/, '');
  var hash = hashRoh ? paare(new URLSearchParams(hashRoh)) + '\n\nroh: ' + hashRoh : '(keiner)';

  var speicher;
  try {
    var alt = window.localStorage.getItem(KEY);
    if (alt === null) {
      window.localStorage.setItem(KEY, String(Date.now()));
      speicher = 'Speicher war leer. Testwert wurde jetzt gespeichert.';
    } else {
      var start = parseInt(alt, 10);
      speicher = 'Speicher gehalten seit ' + alter(Date.now() - start) +
        ' (gespeichert am ' + new Date(start).toLocaleString('de-DE') + ').';
    }
  } catch (e) {
    speicher = 'Speicher nicht nutzbar: ' + e.name;
  }

  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;
  var appText = standalone ? 'ja (als installierte App)' : 'nein (im Browser)';
  var ua = navigator.userAgent;

  $('adresse').textContent = adresse;
  $('abfrage').textContent = abfrage;
  $('hash').textContent = hash;
  $('speicher').textContent = speicher;
  $('standalone').textContent = appText;
  $('ua').textContent = ua;

  var gesamt = [
    'Adresse: ' + adresse,
    '',
    'Abfrage:',
    abfrage,
    '',
    'Hash:',
    hash,
    '',
    'Speicher: ' + speicher,
    'Als App gestartet: ' + appText,
    'User-Agent: ' + ua
  ].join('\n');

  function meldung(text) { $('meldung').textContent = text; }

  function kopierenAlt() {
    var feld = document.createElement('textarea');
    feld.value = gesamt;
    feld.style.position = 'fixed';
    feld.style.top = '0';
    document.body.appendChild(feld);
    feld.focus();
    feld.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(feld);
    meldung(ok ? 'Kopiert.' : 'Kopieren nicht möglich. Bitte Werte abfotografieren.');
  }

  $('kopieren').addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(gesamt).then(
        function () { meldung('Kopiert.'); },
        kopierenAlt
      );
    } else {
      kopierenAlt();
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }
})();

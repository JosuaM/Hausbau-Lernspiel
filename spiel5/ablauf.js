// Version 5: die drei Teile des Teams hintereinander, alles auf EINER Seite: spiel3/josua.html?modus=varianten&ablauf=gesamt
// Die 3D-Welt wird nur einmal beim Start geladen und von Hausbau und Flut gemeinsam benutzt.
//   1. Einführung (Jeremy)           spiel5/einfuehrung.html   liegt als Rahmen (iframe) über der schon geladenen 3D-Welt
//   2. Hausbau (Josua, Vorlage v6)   spiel3/josua.js           keine Kopie: Änderungen an der Vorlage wirken hier mit
//   3. Flut und Ergebnis (Philipp)   spiel5/flut-teil.js       übernimmt beim Antippen von „Flut starten“ die 3D-Welt
// Diese Datei verbindet die Teile und liefert die Sprungknöpfe im Entwicklermenü. Sie wird auch von einfuehrung.html geladen.
'use strict';

const Ablauf = (() => {
  const q = new URLSearchParams(location.search);
  const inEinfuehrung = /einfuehrung\.html$/.test(location.pathname);
  const on = !inEinfuehrung && q.get('ablauf') === 'gesamt';
  const SEITE = '../spiel3/josua.html?modus=varianten&ablauf=gesamt';
  let rahmen = null, folie = 0, imFlutTeil = false;

  if (on) {
    // Die Gestaltung der Flut liegt schon bereit und wird erst beim Wechsel eingeschaltet
    ['simulation.css?v=20', 'ergebnis.css?v=10'].forEach(datei => {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `../spiel5/${datei}`; l.media = 'not all'; l.dataset.flut = '';
      document.head.append(l);
    });
  }

  /* ---------- Einführung ---------- */

  const sende = nachricht => rahmen && rahmen.contentWindow.postMessage(nachricht, '*');
  const einfuehrungOffen = () => !!rahmen && !rahmen.hidden;

  // Beim ersten Mal wird der Rahmen angelegt, danach nur wieder eingeblendet
  function zeigeEinfuehrung(ziel) {
    if (imFlutTeil) { location.href = `${SEITE}&start=einfuehrung${ziel ? `&folie=${ziel}` : ''}`; return; }
    if (!rahmen) {
      rahmen = document.createElement('iframe');
      rahmen.title = 'Einführung'; rahmen.src = `../spiel5/einfuehrung.html?rahmen=1${ziel ? `&folie=${ziel}` : ''}`;
      rahmen.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:150;background:#e8f1d8';
      rahmen.onload = () => rahmen.contentWindow.focus();
      document.body.append(rahmen);
    } else {
      rahmen.hidden = false; rahmen.style.display = '';
      if (ziel) sende({ ablauf: 'folie', n: Number(ziel) });
      rahmen.contentWindow.focus();
    }
    if (stage) stage.setSleep(true);       // das Dorf muss hinter der Einführung nicht rechnen
  }
  function schliesseEinfuehrung() {
    if (!einfuehrungOffen()) return;
    rahmen.hidden = true; rahmen.style.display = 'none';
    if (stage) stage.setSleep(false);
    window.focus();
    if (!view) show();                     // der Hausbau baut sich erst jetzt auf, damit man seinen Auftritt sieht
  }

  /* ---------- Flut und Ergebnis ---------- */

  function ladeSkript(src) {
    return new Promise((ok, fehler) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fehler; document.body.append(s); });
  }
  const flutSkript = on ? ladeSkript('../spiel5/flut-teil.js?v=4') : null;

  // Die 3D-Welt wandert vom Hausbau zur Flut: gleiche Seite, nichts wird neu geladen
  async function starteFlut(antworten, seite) {
    if (imFlutTeil || !stage) return;
    imFlutTeil = true;
    await flutSkript;
    schliesseEinfuehrung();
    const uebernahme = { ...uebergibBuehne(), antworten, seite };
    document.querySelectorAll('link[data-flut]').forEach(l => { l.media = 'all'; });
    document.querySelectorAll('link[rel="stylesheet"]:not([data-flut]):not([href*="devmenu"])').forEach(l => { l.disabled = true; });
    const root = document.documentElement;
    [...root.attributes].filter(a => a.name.startsWith('data-') || a.name === 'style').forEach(a => root.removeAttribute(a.name));
    document.body.className = '';
    document.title = 'Version 5 · Flut und Ergebnis';
    window.FlutTeil(uebernahme);
  }

  /* ---------- Entwicklermenü: Sprünge in alle drei Teile ---------- */

  const FOLIEN = ['Weltkarte', 'Bangladesch', 'Flüsse', 'Monsun', 'Sirajganj', 'Menschen', 'Aufgabe'].map((n, i) => [String(i + 1), n]);
  const BAU = [['b0', 'Fundament'], ['b1', 'Wand'], ['b2', 'Dach'], ['b3', 'Besonderheit'], ['haus', 'Vorschau']];
  const FLUT = [['sim', 'Simulation'], ['score', 'Punkte'], ['t0', 'Rundgang'], ['ergebnis', 'Dankeseite']];
  const flutStand = () => (window.HAUS_DEBUG ? HAUS_DEBUG.state : null);

  function sprungPunkte() {
    const reihe = (name, knoepfe, wert, setze) => ({ art: 'seiten', reihen: [{ name, knoepfe }], wert, setze });
    return [
      reihe('Einführung', FOLIEN, () => (einfuehrungOffen() ? String(folie) : ''), f => zeigeEinfuehrung(f)),
      reihe('Hausbau', BAU, () => (!imFlutTeil && !einfuehrungOffen() ? state.page : ''), s => {
        if (imFlutTeil) { const a = flutStand(); location.href = `${SEITE}&seite=${s}${a ? `&antw=${a.answers.join(',')}` : ''}`; return; }
        schliesseEinfuehrung(); jumpTo(s);
      }),
      reihe('Flut und Ergebnis', FLUT, () => (imFlutTeil && flutStand() ? flutStand().page : ''), s => {
        if (imFlutTeil) { const a = flutStand(); if (a) HAUS_DEBUG.go(s, { sub: 0, run: a.run + (s === 'sim' ? 1 : 0) }); return; }
        const haus = state.answers.length === 4 && state.answers.every(x => x != null) ? state.answers : null;
        starteFlut(haus, s);
      }),
    ];
  }

  if (on) {
    addEventListener('message', e => {
      const m = e.data || {};
      if (!rahmen || e.source !== rahmen.contentWindow) return;
      if (m.ablauf === 'hausbau') schliesseEinfuehrung();
      else if (m.ablauf === 'stand') folie = m.n;
      else if (m.ablauf === 'menue') { window.focus(); dispatchEvent(new KeyboardEvent('keydown', { key: 'e' })); }
    });
  }

  return {
    on, sprungPunkte, zeigeEinfuehrung, schliesseEinfuehrung, starteFlut,
    get imFlutTeil() { return imFlutTeil; },
    // So beginnt die Seite: mit der Einführung, außer es wird direkt ein Bauschritt verlangt
    start() {
      if (q.get('start') === 'einfuehrung') zeigeEinfuehrung(q.get('folie'));
      else show();
    },
  };
})();
window.Ablauf = Ablauf;

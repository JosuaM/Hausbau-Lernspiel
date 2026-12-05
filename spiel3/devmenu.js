// Entwicklermenü (Taste E, per Touch: Ecke oben rechts 1,5 s halten): ein Fenster in der Mitte mit einklappbaren Abschnitten.
// Genutzt von spiel3/josua.js und von Version 5 (spiel5/ablauf.js). Aussehen in devmenu.css.
//
//   const menu = DevMenu({ gruppen: [{ id, titel, hilfe, offen, punkte: [...] }], standard: () => …, danach: () => … })
//
// Ein Punkt: { art, titel, hilfe, sichtbar(), wert(), setze(v), optionen: [[wert, name]] }
//   art: 'seiten'  (reihen: [{ name, knoepfe: [[wert, name]] }])   Sprungknöpfe
//        'knoepfe' wenige Möglichkeiten nebeneinander
//        'liste'   Dropdown
//        'schalter' wert() ist true/false
//        'farbe'   Farbfelder aus „optionen“ und eine eigene Farbe
//        'regler'  min, max, schritt (in Prozent)
//        'hinweis' text() liefert eine Erklärung
// Titel, optionen und reihen dürfen auch Funktionen sein.
'use strict';

function DevMenu({ gruppen, standard = null, startseite = '../index.html' }) {
  const KEY = 'hausbau.dev.offen';
  let offen = {};
  try { offen = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { /* ohne Speicher: Standard */ }
  const merke = () => { try { localStorage.setItem(KEY, JSON.stringify(offen)); } catch (e) { /* egal */ } };
  const wert = x => (typeof x === 'function' ? x() : x);
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const knopf = (cls, text, onTap) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = onTap; return b; };

  let box = null, teile = [];

  // Baut das Bedienelement eines Punkts und gibt eine Funktion zurück, die seinen Stand anzeigt
  function bedienung(p, ziel) {
    const setze = v => { p.setze(v); sync(); };
    if (p.art === 'knoepfe' || p.art === 'seiten') {
      const reihen = p.art === 'seiten' ? wert(p.reihen) : [{ knoepfe: wert(p.optionen) }];
      const alle = [];
      reihen.forEach(r => {
        const zeile = h('div', 'dm-reihe');
        if (r.name) zeile.append(h('span', 'dm-reihenname', r.name));
        const seg = h('div', 'dm-seg');
        r.knoepfe.forEach(([v, name]) => { const b = knopf('dm-knopf', name, () => setze(v)); seg.append(b); alle.push([b, v]); });
        zeile.append(seg); ziel.append(zeile);
      });
      return () => { const w = wert(p.wert); alle.forEach(([b, v]) => b.classList.toggle('is-on', v === w)); };
    }
    if (p.art === 'liste') {
      const s = h('select', 'dm-liste');
      wert(p.optionen).forEach(([v, name]) => { const o = h('option', null, name); o.value = v; s.append(o); });
      s.onchange = () => setze(s.value);
      ziel.append(s);
      return () => { s.value = wert(p.wert); };
    }
    if (p.art === 'schalter') {
      const text = h('span');
      const b = knopf('dm-schalter', null, () => setze(!wert(p.wert)));
      b.setAttribute('role', 'switch'); b.append(h('i'), text); ziel.append(b);
      return () => { const an = !!wert(p.wert); b.classList.toggle('is-on', an); b.setAttribute('aria-checked', String(an)); text.textContent = an ? 'An' : 'Aus'; };
    }
    if (p.art === 'farbe') {
      const reihe = h('div', 'dm-seg'), alle = [];
      wert(p.optionen).forEach(([v, name]) => {
        const b = knopf('dm-knopf dm-farbe', null, () => setze(v)), punkt = h('i'); punkt.style.background = v;
        b.append(punkt, h('span', null, name)); reihe.append(b); alle.push([b, v]);
      });
      const eigene = h('label', 'dm-knopf dm-farbe'), feld = h('input'); feld.type = 'color';
      feld.oninput = () => setze(feld.value);
      eigene.append(feld, h('span', null, 'Eigene Farbe')); reihe.append(eigene); ziel.append(reihe);
      return () => {
        const w = String(wert(p.wert)).toLowerCase(), bekannt = alle.some(([, v]) => v === w);
        alle.forEach(([b, v]) => b.classList.toggle('is-on', v === w));
        eigene.classList.toggle('is-on', !bekannt); if (/^#[0-9a-f]{6}$/.test(w)) feld.value = w;
      };
    }
    if (p.art === 'regler') {
      const zeile = h('div', 'dm-regler'), r = h('input'), zahl = h('b');
      r.type = 'range'; r.min = p.min; r.max = p.max; r.step = p.schritt || 5;
      r.oninput = () => setze(Number(r.value));
      zeile.append(r, zahl); ziel.append(zeile);
      return () => { r.value = wert(p.wert); zahl.textContent = `${Math.round(wert(p.wert))} %`; };
    }
    const t = h('p', 'dm-hinweis'); ziel.append(t);
    return () => { t.textContent = wert(p.text); };
  }

  function baue() {
    box = h('div'); box.id = 'devmenu'; box.hidden = true;
    const karte = h('section', 'dm-karte'); karte.setAttribute('role', 'dialog'); karte.setAttribute('aria-label', 'Entwicklermenü');
    const kopf = h('header', 'dm-kopf'), titel = h('div');
    titel.append(h('b', null, 'Entwicklermenü'), h('span', null, 'Öffnen und schließen: Taste E, per Touch die Ecke oben rechts halten'));
    const alleZu = knopf('dm-knopf', 'Alle einklappen', () => { const auf = !teile.some(g => g.node.open); teile.forEach(g => { g.node.open = auf; }); });
    const zu = knopf('dm-knopf dm-zu', '✕', () => toggle(false)); zu.setAttribute('aria-label', 'Schließen');
    kopf.append(titel, alleZu, zu);
    const mitte = h('div', 'dm-mitte');
    teile = gruppen.map(g => {
      const node = h('details', 'dm-gruppe'), sum = h('summary'), text = h('span');
      text.append(h('b', null, g.titel)); if (g.hilfe) text.append(h('small', null, g.hilfe));
      sum.append(text); node.append(sum);
      node.open = g.id in offen ? offen[g.id] : !!g.offen;
      node.addEventListener('toggle', () => { offen[g.id] = node.open; merke(); alleZu.textContent = teile.some(t => t.node.open) ? 'Alle einklappen' : 'Alle ausklappen'; });
      const punkte = g.punkte.map(p => {
        const zeile = h('div', `dm-punkt dm-art-${p.art}`), links = h('div', 'dm-name'), rechts = h('div', 'dm-wahl');
        let name = null;
        if (p.titel) { name = h('strong'); links.append(name); if (p.hilfe) links.append(h('small', null, p.hilfe)); zeile.append(links); }
        zeile.append(rechts); node.append(zeile);
        const zeige = bedienung(p, rechts);
        return { p, zeile, zeige: () => { if (name) name.textContent = wert(p.titel); zeige(); } };
      });
      mitte.append(node);
      return { g, node, punkte };
    });
    const fuss = h('footer', 'dm-fuss'), heim = h('a', 'dm-knopf', 'Zur Startseite'); heim.href = startseite; fuss.append(heim);
    if (standard) fuss.append(knopf('dm-knopf', 'Alles auf Standard zurücksetzen', () => { standard(); sync(); }));
    karte.append(kopf, mitte, fuss); box.append(karte);
    box.addEventListener('click', e => { if (e.target === box) toggle(false); });
    document.body.append(box);
    alleZu.textContent = teile.some(t => t.node.open) ? 'Alle einklappen' : 'Alle ausklappen';
  }

  function sync() {
    if (!box) return;
    teile.forEach(({ node, punkte }) => {
      let da = 0;
      punkte.forEach(({ p, zeile, zeige }) => { const s = !p.sichtbar || p.sichtbar(); zeile.hidden = !s; if (s) { da++; zeige(); } });
      node.hidden = !da;
    });
  }
  function toggle(auf) {
    if (!box) baue();
    box.hidden = auf === undefined ? !box.hidden : !auf;
    sync();
  }

  addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'e' || e.key === 'E') { e.preventDefault(); toggle(); }
    else if (e.key === 'Escape' && box && !box.hidden) toggle(false);
  });
  // Ohne Tastatur (Touch-Bildschirm): in der oberen rechten Ecke 1,5 Sekunden gedrückt halten
  let halte = 0;
  const loslassen = () => clearTimeout(halte);
  addEventListener('pointerdown', e => {
    loslassen();
    if (e.clientX > innerWidth - 90 && e.clientY < 90) halte = setTimeout(() => toggle(), 1500);
  }, true);
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, loslassen, true));

  return { sync, toggle };
}

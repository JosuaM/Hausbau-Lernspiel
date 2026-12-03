// „Mehr Infos“ als Nahansicht (Vorlagen 3 und 4): Die Kamera fährt im Dorf auf das Bauteil zu, rundherum wird alles weiß, und
// dort steht groß das angeschnittene 3D-Stück (Schnitt3D.studio in ../spiel2/schnitt3d.js). Von seinen Teilen führen Striche zu
// Schildern, links steht die ausführliche Erklärung. „Zurück“ oder Esc führt wieder ins Dorf. Aussehen in nahansicht.css.
// Wird vor josua.js geladen; dessen Helfer (el, icon, stage, applyStage …) werden erst beim Öffnen benutzt.
'use strict';

const Nahansicht = (() => {
  const ANFLUG = 750, ZOOM = 1300;
  const SVG = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const n = document.createElementNS(SVG, tag); Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v)); return n; };

  // Wohin die Kamera im Dorf fliegt, je nach Bauteil
  function anflug(kind) {
    const s = stage.state, f = s.floorY, b = s.baseY || 0;
    const ziel = {
      foundation: { az: .24, pol: 1.2, dist: 14, tx: .6, ty: b + .35, tz: 1.8 },
      wall: { az: .5, pol: 1.22, dist: 12, tx: 1.4, ty: f + 1.1, tz: 1.6 },
      roof: { az: .4, pol: .92, dist: 15, tx: .6, ty: f + Haus3D.H + .5, tz: .8 },
      extra: { az: .42, pol: 1.05, dist: 20, tx: 1.2, ty: b + .8, tz: .8 },
    }[kind];
    stage.setShift(0, 0, true);
    stage.cameraTo(ziel);
  }

  // wrap = Seite, in der die Ansicht liegt; text = { frage, genau }; teile = Bauteile; zahl = fertiger Kreis mit Satz; zu() = ist zu
  function oeffne({ wrap, step, option, text, teile, zahl, zu }) {
    const node = el('div', 'nah'), bild = el('div', 'nah-bild');
    node.setAttribute('role', 'dialog'); node.setAttribute('aria-modal', 'true'); node.setAttribute('aria-label', option.text);
    const tafel = el('aside', 'nah-tafel');
    const abschnitt = (titel, ...kids) => { const s = el('section'); s.append(el('h3', null, titel), ...kids); return s; };
    const liste = el('ol', 'nah-liste');
    teile.forEach(t => { const li = el('li'); li.append(el('b', null, t.name), el('span', null, t.stoff)); liste.append(li); });
    const zurueck = el('button', 'nah-zurueck'); zurueck.type = 'button'; zurueck.append(icon('back'), el('span', null, 'Zurück'));
    tafel.append(el('p', 'eyebrow', step.name), el('h2', null, option.text), abschnitt(text.frage, el('p', null, option.info)),
      abschnitt('Was ist das genau?', el('p', null, text.genau)));
    if (option.hint) tafel.append(abschnitt('Gut zu wissen', el('p', null, option.hint)));
    tafel.append(abschnitt('Woraus besteht es?', liste));
    if (zahl) { zahl.classList.add('nah-zahl'); tafel.append(zahl); }
    [...tafel.children].forEach((c, i) => c.style.setProperty('--i', i));

    const striche = svgEl('svg', { class: 'nah-striche', 'aria-hidden': 'true' });
    const legende = Schnitt.legend(option.id);
    node.append(bild, striche, tafel, zurueck);

    let studio = null, schilder = [], frame = 0, timer = [], offen = true, start = 0, da = false;
    const spaeter = (fn, ms) => timer.push(setTimeout(fn, ms));

    // Fläche für das Stück: rechts neben der Tafel, mit Platz für die Schilder an beiden Seiten
    function masse() {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), w = node.clientWidth, h = node.clientHeight;
      const links = tafel.offsetLeft + tafel.offsetWidth + rem, rechts = w - rem, breite = 11 * rem, luft = 1.8 * rem;
      // Das Stück steht mittig rechts neben der Tafel; links und rechts davon bleibt je ein Schild samt Abstand frei
      // höchstens 37rem breit: so bleibt zu den Bildrändern Platz, und die Schilder rücken an das Stück heran
      const frei = rechts - links - 2 * (breite + luft), stueck = Math.min(frei, 37 * rem);
      return { rem, w, h, links, rechts, breite, luft, flaeche: { x: links + breite + luft + (frei - stueck) / 2, y: 7 * rem, w: stueck, h: h - 14 * rem } };
    }

    function zeichne(k) {
      if (!studio) return;
      const m = masse(), punkte = studio.draw(m.w, m.h, m.flaeche, k);
      if (!schilder.length) return;
      const mitte = m.flaeche.x + m.flaeche.w / 2;
      // je zur Hälfte links und rechts, nach Lage der Punkte
      const nachX = schilder.map((s, i) => ({ s, p: punkte[i] })).sort((a, b) => a.p[0] - b.p[0]);
      const nLinks = nachX.filter(e => e.p[0] < mitte).length;
      const teilung = Math.max(Math.floor(nachX.length / 2), Math.min(Math.ceil(nachX.length / 2), nLinks));
      [[nachX.slice(0, teilung), true], [nachX.slice(teilung), false]].forEach(([spalte, links]) => {
        spalte.sort((a, b) => a.p[1] - b.p[1]);
        let unten = 2 * m.rem;
        spalte.forEach((e, n) => {
          e.h = e.s.box.offsetHeight;
          const wunsch = e.p[1] - e.h / 2 + (spalte.length > 1 ? (n - (spalte.length - 1) / 2) * 3 * m.rem : -3 * m.rem);
          e.y = Math.max(unten, wunsch); unten = e.y + e.h + 1.2 * m.rem;
        });
        let grenze = m.h - 2 * m.rem;
        for (let n = spalte.length - 1; n >= 0; n--) { const e = spalte[n]; e.y = Math.min(e.y, grenze - e.h); grenze = e.y - 1.2 * m.rem; }
        spalte.forEach(e => {
          // Jedes Schild steht auf seiner Höhe in festem Abstand neben dem Stück, nie weit weg am Bildrand
          const umriss = punkte.rand(e.y - m.rem, e.y + e.h + m.rem) || [e.p[0], e.p[0]];
          const x = links ? Math.max(m.links, Math.min(umriss[0], e.p[0]) - m.luft - m.breite) : Math.min(m.rechts - m.breite, Math.max(umriss[1], e.p[0]) + m.luft), kante = links ? x + m.breite : x, y = e.y + e.h / 2;
          const knick = links ? Math.min(kante + 1.5 * m.rem, e.p[0]) : Math.max(kante - 1.5 * m.rem, e.p[0]);
          e.s.box.style.left = `${x}px`; e.s.box.style.top = `${e.y}px`; e.s.box.style.width = `${m.breite}px`;
          e.s.linie.setAttribute('d', `M${e.p[0].toFixed(1)} ${e.p[1].toFixed(1)}L${knick.toFixed(1)} ${y.toFixed(1)}H${kante.toFixed(1)}`);
          e.s.punkt.setAttribute('cx', e.p[0].toFixed(1)); e.s.punkt.setAttribute('cy', e.p[1].toFixed(1));
        });
      });
    }

    function takt(jetzt) {
      if (!offen) return;
      const k = Math.min(1, (jetzt - start) / ZOOM);
      zeichne(k);
      if (k < 1) { frame = requestAnimationFrame(takt); return; }
      beschrifte();
    }
    function beschrifte() { if (da || !offen) return; da = true; zeichne(1); node.classList.add('is-beschriftet'); }

    function zeigeStueck() {
      if (!offen) return;
      studio = Schnitt3D ? Schnitt3D.studio(option.id) : null;
      if (!studio) { bild.append(el('p', 'nah-fehlt', 'Für dieses Bauteil gibt es keine Nahansicht.')); node.classList.add('is-da'); return; }
      bild.append(studio.canvas);
      schilder = legende.map((satz, i) => {
        const box = el('div', 'nah-schild'); box.append(el('span', null, satz));
        const zug = svgEl('g', { class: 'nah-zug' }), linie = svgEl('path', { pathLength: 1 }), punkt = svgEl('circle', { r: 6 });
        box.style.setProperty('--i', i); zug.style.setProperty('--i', i);
        zug.append(linie, punkt); striche.append(zug); node.append(box);
        return { box, linie, punkt };
      });
      if (stage) stage.setSleep(true);                  // das Weiß ist jetzt deckend: das Dorf muss nicht weiterrechnen
      zeichne(0);
      node.classList.add('is-da');
      start = performance.now(); frame = requestAnimationFrame(takt);
      spaeter(beschrifte, ZOOM + 400);                  // greift, wenn keine Bilder gezeichnet werden
      // Kit-Texturen, die erst jetzt fertig geladen sind, nachzeichnen
      [ZOOM + 700, ZOOM + 2200].forEach(ms => spaeter(() => zeichne(1), ms));
    }

    const groesse = () => { if (da) zeichne(1); };
    const taste = e => { if (e.key === 'Escape') schliesse(); };
    function raeume() {
      offen = false; cancelAnimationFrame(frame); timer.forEach(clearTimeout);
      removeEventListener('keydown', taste); removeEventListener('resize', groesse);
      if (studio) { studio.dispose(); studio = null; }
      if (stage) stage.setSleep(false);
      node.remove(); wrap.classList.remove('is-nah', 'is-anflug');
    }
    function schliesse() {
      if (!offen || node.classList.contains('is-zu')) return;
      cancelAnimationFrame(frame); timer.forEach(clearTimeout);
      node.classList.add('is-zu');
      wrap.classList.remove('is-anflug');
      if (stage) stage.setSleep(false);
      applyStage();                                     // Kamera zurück zur Seite, während das Weiß noch ausblendet
      setTimeout(() => { if (offen) { raeume(); zu(); } }, 460);
    }
    zurueck.onclick = schliesse;

    // 1. Anflug im Dorf, die Bedienung weicht  2. alles wird weiß  3. das Stück kommt groß ins Bild  4. Striche und Schilder
    wrap.classList.add('is-anflug');
    anflug(step.kind);
    spaeter(() => { wrap.append(node); wrap.classList.add('is-nah'); }, ANFLUG - 350);
    spaeter(zeigeStueck, ANFLUG + 120);
    addEventListener('keydown', taste); addEventListener('resize', groesse);

    return { weg: () => { if (offen) raeume(); } };     // Seite wird verlassen
  }

  return { oeffne };
})();

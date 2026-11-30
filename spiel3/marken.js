// „Josua’s Varianten“, Vorschau der festen Vorlagen: Von jedem Bauteil im 3D-Bild führt ein Strich (flach über dem Bild) zu
// einer kleinen Infobox links oder rechts, in der steht, was gewählt wurde. Antippen der Box oder des Bauteils = neu wählen.
// Das Aussehen liegt in der CSS-Datei der jeweiligen Vorlage (Klassen „<vorlage>-marken“, „<vorlage>-marke“, „<vorlage>-strich-…“).
// Wird vor josua.js geladen; dessen Helfer (el, STEPS, stage …) werden erst beim Aufbau der Seite benutzt.
'use strict';

const Hausmarken = (() => {
  // Je Bauteil: Seite der Box und gewünschte Stelle im sichtbaren Teil (0…1, links→rechts und oben→unten)
  const LAGE = {
    roof:       { seite: 'l', x: .22, y: .5 },
    foundation: { seite: 'l', x: .18, y: .6 },
    wall:       { seite: 'r', x: .82, y: .4 },
    extra:      { seite: 'r', x: .8,  y: .65 },
  };
  const HOCH = [-3, 2.2];   // so weit steht die obere bzw. untere Box einer Spalte über oder unter ihrem Punkt (in rem)
  const SVG = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const n = document.createElementNS(SVG, tag); Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v)); return n; };

  // Der Punkt, an dem der Strich ansetzt: nahe der gewünschten Stelle und möglichst mitten auf dem Bauteil, nicht am Rand
  function anker(treffer, lage) {
    if (!treffer.length) return null;
    const xs = treffer.map(t => t.x), ys = treffer.map(t => t.y);
    const x0 = Math.min(...xs), b = Math.max(1, Math.max(...xs) - x0), y0 = Math.min(...ys), h = Math.max(1, Math.max(...ys) - y0);
    const belegt = new Set(treffer.map(t => `${t.i},${t.j}`));
    const rand = t => { let frei = 0; for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) if (!belegt.has(`${t.i + di},${t.j + dj}`)) frei++; return frei / 8; };
    let best = null, wert = Infinity;
    treffer.forEach(t => {
      const w = Math.hypot((t.x - x0) / b - lage.x, (t.y - y0) / h - lage.y) + rand(t) * .8;
      if (w < wert) { wert = w; best = t; }
    });
    return best;
  }

  // vorlage = 'v1' …, waehle(i) = Bauschritt i neu wählen
  function erstelle(vorlage, waehle) {
    const k = name => `${vorlage}-${name}`;
    const node = el('div', k('marken'));
    const flaeche = svgEl('svg', { class: k('striche'), 'aria-hidden': 'true' });
    node.append(flaeche);

    const marken = STEPS.map((step, i) => {
      const o = chosenOption(i), lage = LAGE[step.kind];
      const box = el('button', `${k('marke')} is-${lage.seite}`); box.type = 'button';
      const bild = el('span', k('marke-bild')); bild.innerHTML = Varianten.iconSvg(o && o.id);
      const text = el('span', k('marke-text')); text.append(el('small', null, step.name), el('strong', null, o ? o.text : 'Noch offen'));
      box.append(bild, text);
      box.style.setProperty('--i', i);
      box.onclick = () => waehle(i);
      const leuchte = an => { if (stage) stage.setPartFx({ hover: an ? step.kind : null }); };
      box.onpointerdown = () => leuchte(true);
      box.onpointerup = box.onpointercancel = box.onpointerleave = () => leuchte(false);
      const strich = svgEl('g', { class: k('zug') }); strich.style.setProperty('--i', i);
      const halo = svgEl('path', { class: 'halo', pathLength: 1 }), linie = svgEl('path', { pathLength: 1 }), punkt = svgEl('circle', { r: 6 });
      strich.append(halo, linie, punkt);
      flaeche.append(strich); node.append(box);
      return { kind: step.kind, lage, box, strich, halo, linie, punkt };
    });

    // Setzt Boxen und Striche passend zum aktuellen Bild
    function ordne() {
      const treffer = stage.partSamples();
      const rahmen = node.getBoundingClientRect(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const rand = rem, abstand = 3.5 * rem, knick = 1.8 * rem;
      // freie Höhe zwischen der Frage oben und den Knöpfen unten
      const titel = node.parentElement.querySelector(`.${k('titel')}`), unten = node.parentElement.querySelector(`.${k('sockel')}`);
      const von = (titel ? titel.offsetTop + titel.offsetHeight : 0) + rem, bis = (unten ? unten.offsetTop : rahmen.height) - rem;
      const links = treffer.length ? Math.min(...treffer.map(t => t.x)) - rahmen.left : rahmen.width * .35;
      const rechts = treffer.length ? Math.max(...treffer.map(t => t.x)) - rahmen.left : rahmen.width * .65;

      marken.forEach(m => {
        const a = anker(treffer.filter(t => t.kind === m.kind), m.lage);
        m.p = a ? { x: a.x - rahmen.left, y: a.y - rahmen.top } : null;
        m.w = m.box.offsetWidth; m.h = m.box.offsetHeight;
      });
      // Je Spalte steht oben, wessen Punkt höher liegt: so kreuzen sich die Striche nicht (z. B. Latrine hinter dem Haus)
      ['l', 'r'].forEach(seite => {
        const spalte = marken.filter(m => m.lage.seite === seite);
        spalte.sort((a, b) => (a.p ? a.p.y : rahmen.height) - (b.p ? b.p.y : rahmen.height));
        spalte.forEach((m, n) => {
          m.x = seite === 'l' ? Math.max(rand, links - abstand - m.w) : Math.min(rahmen.width - rand - m.w, rechts + abstand);
          const mitte = m.p ? m.p.y + HOCH[n] * rem : von + (bis - von) * (n ? .7 : .3);
          m.y = Math.min(bis - m.h, Math.max(von, mitte - m.h / 2));
        });
        // die obere und die untere Box dürfen sich nicht berühren
        const [oben, tief] = spalte;
        if (!oben || !tief) return;
        const fehlt = oben.y + oben.h + rem - tief.y;
        if (fehlt <= 0) return;
        tief.y = Math.min(bis - tief.h, tief.y + fehlt / 2);
        oben.y = Math.max(von, Math.min(oben.y, tief.y - rem - oben.h));
      });
      marken.forEach(m => {
        m.box.style.left = `${m.x}px`; m.box.style.top = `${m.y}px`;
        const p = m.p;
        m.strich.style.display = p ? '' : 'none';
        if (!p) return;
        const l = m.lage.seite === 'l', kante = l ? m.x + m.w : m.x, mitte = m.y + m.h / 2;
        const ecke = l ? Math.min(kante + knick, p.x) : Math.max(kante - knick, p.x);
        const weg = `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${ecke.toFixed(1)} ${mitte.toFixed(1)}H${kante.toFixed(1)}`;
        m.halo.setAttribute('d', weg); m.linie.setAttribute('d', weg);
        m.punkt.setAttribute('cx', p.x.toFixed(1)); m.punkt.setAttribute('cy', p.y.toFixed(1));
      });
    }

    // Erst beschriften, wenn Kamera und Haus stillstehen; bewegt sich das Bild wieder (z. B. andere Fenstergröße), neu ordnen
    let laeuft = true, frame = 0, vorher = null, ruhigSeit = 0, offen = true;
    const beginn = performance.now();
    function takt(jetzt) {
      if (!laeuft) return;
      frame = requestAnimationFrame(takt);
      if (!stage || !node.isConnected) return;
      const p = stage.project(new THREE.Vector3(3, 2, 2));
      const bewegt = !vorher || Math.hypot(p.x - vorher.x, p.y - vorher.y) > .35 || stage.busy();
      vorher = p;
      if (bewegt) { ruhigSeit = jetzt; offen = true; return; }
      if (!offen || jetzt - ruhigSeit < 200 || jetzt - beginn < 700) return;
      offen = false;
      ordne();
      node.classList.add('is-da');
    }
    frame = requestAnimationFrame(takt);
    return { node, stop() { laeuft = false; cancelAnimationFrame(frame); if (stage) stage.setPartFx({ hover: null }); } };
  }

  return { erstelle };
})();

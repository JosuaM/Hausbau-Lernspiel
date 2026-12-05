// „Josua's Varianten“ (spiel3/josua.html?modus=varianten): nur die fünf Seiten des Hausbaus (Fundament, Wand, Dach,
// Besonderheit, Vorschau), um Gestaltungen auszuprobieren. Im Entwicklermenü (Taste E) wählt man eine Vorlage:
//   „Original“: alles frei einstellbar, Position und Darstellung der Auswahl liegen als data-vpos und data-vstil am <html>
//               (Aussehen in varianten.css).
//   „Vorlage 1“ usw.: fest gestaltet, nichts einzustellen. Je Vorlage eine eigene Datei (vorlage1.js, vorlage1.css).
// Ohne den Modus bleibt die Variante „Josua“ unverändert.
//
// Wird vor josua.js geladen. Dessen Helfer (el, STEPS, go …) werden erst beim Aufbau einer Seite benutzt.
'use strict';

const Varianten = (() => {
  const on = new URLSearchParams(location.search).get('modus') === 'varianten';
  const PAGES = ['b0', 'b1', 'b2', 'b3', 'haus'];

  // Neue Variante: hier eintragen und in varianten.css unter dem gleichen Namen gestalten
  const POSITIONEN = [['unten', 'Unten'], ['links', 'Links'], ['rechts', 'Rechts'], ['oben', 'Oben']];
  const GROESSEN = [['gross', 'Groß'], ['mittel', 'Mittel'], ['klein', 'Klein']];   // Knöpfe unten, für Vorlagen mit „groessen“
  const STILE = [['kasten', 'Weißer Kasten'], ['karten', 'Einzelkarten'], ['rund', 'Runde Knöpfe'], ['dunkel', 'Dunkles Glas'], ['rand', 'Randfläche']];
  const DEFAULTS = { vorlage: 'original', vpos: 'links', vstil: 'kasten', glanz: false, knopf: 'gross' };

  // Eine Vorlage: { id, name, fest: { feste Einstellungen des Entwicklermenüs }, groessen (Knopfgröße wählbar), aim(stage, page, gewaehlt), buildPage(s), housePage(s) }
  // „Original“ hat nichts davon: dort gilt, was im Entwicklermenü eingestellt ist.
  const VORLAGEN = [{ id: 'original', name: 'Freier Baukasten', info: 'Nichts ist festgelegt: Position und Darstellung der Auswahl stellst du selbst ein.' }];
  const vorlage = def => VORLAGEN.push(def);
  const get = id => VORLAGEN.find(v => v.id === id) || VORLAGEN[0];
  const current = () => get(document.documentElement.dataset.vorlage);

  // So weit rückt das Haus im Bild nach unten (+) oder oben (−), damit die Auswahl es nicht verdeckt
  const HEBEN = { unten: -.11, oben: .13, links: 0, rechts: 0 };

  /* ---------- Icons je Auswahl (id aus daten.js), Fläche 48 × 48. „f“ = zart gefüllte Fläche ---------- */
  const f = d => `<path class="f" d="${d}"/>`;
  const l = d => `<path d="${d}"/>`;
  const ICON = {
    // Fundamente: nur das, was unter dem Haus liegt, nie mit Dach oder Wänden, immer auf der Bodenlinie
    earth: f('M4 38l7-20h26l7 20z') + l('M4 38l7-20h26l7 20zM8.8 24.500h30.4M6.4 31.500h35.2M15 21.500h.01M27 21h.01M20 28h.01M33 28.500h.01M13 35h.01M26 35h.01M38 35h.01M2 38h44'),
    concrete: f('M3 26l21-9 21 9-21 9z') + l('M3 26l21-9 21 9-21 9zM3 26v6l21 9 21-9v-6M24 35v6M16 25h.01M25 22h.01M31 27h.01M22 29h.01'),
    brick: f('M10 22h11v16H10zM27 22h11v16H27z') + l('M10 22h28M10 27.300h11M10 32.700h11M27 27.300h11M27 32.700h11M15.500 22v5.300M13 27.300v5.400M18 27.300v5.400M15.500 32.700V38M32.500 22v5.300M30 27.300v5.400M35 27.300v5.400M32.500 32.700V38M2 38h44') + '<path style="fill:currentColor;fill-opacity:.5" d="M4 15h6v23H4zM21 15h6v23h-6zM38 15h6v23h-6z"/>',
    stilts: f('M4 11h40v7H4z') + l('M4 11h40v7H4zM14 11v7M24 11v7M34 11v7M9 18v18M19 18v18M29 18v18M39 18v18M9 20l10 10M29 30l10-10M7 36h4v4H7zM17 36h4v4h-4zM27 36h4v4h-4zM37 36h4v4h-4zM2 44q3-2.500 6 0t6 0 6 0 6 0 6 0 6 0 6 0'),
    // Wände
    mud: f('M7 40V13q5-4 10-2t9-1 9 1 6 3v26z') + l('M7 21q7 3 14 0t20 1M7 31q9-3 17 0t17-1M13 15l4 3M29 25l5-2M15 36l5-2M33 14l-3 4'),
    tin: f('M6 13q3-5 6 0t6 0 6 0 6 0 6 0 6 0v23q-3 5-6 0t-6 0-6 0-6 0-6 0-6 0z') + l('M12 13v23M18 13v23M24 13v23M30 13v23M36 13v23M9 16h.01M21 16h.01M33 16h.01M9 33h.01M21 33h.01M33 33h.01'),
    brickwall: f('M7 9h34v17l-9 2-4-5-8 4-5-3-8 1z') + l('M7 9h34v31H7zM7 25l8-1 5 3 8-4 4 5 9-2M7 32h34M19 32v8M31 32v8M13 25v7M25 26v6M37 27v5'),
    ferro: f('M27 9h14v31H27q-4-5 0-10t0-11 0-10z') + l('M7 9h34v31H7zM27 9q-4 5 0 10t0 11 0 10M13 9v31M19 9v31M7 15.500h18M7 22h19M7 28.500h19M7 34.500h18'),
    // Dächer
    tinhip: f('M4 28l11-15h18l11 15z') + l('M19 13l-3 15M24 13v15M29 13l3 15M11 28v12M37 28v12M8 40h32M21 40v-7h6v7'),
    concreteflat: f('M5 18h38v7H5z') + l('M10 25v15M38 25v15M6 40h36M21 40v-8h6v8M13 18v-6M24 18v-6M35 18v-6M13 21.500h.01M22 22h.01M31 21h.01'),
    tilegable: f('M4 29L24 9l20 20z') + l('M14 24q2.500 3 5 0t5 0 5 0 5 0M19 18q2.500 3 5 0t5 0M9 29q2.500 3 5 0t5 0 5 0 5 0 5 0 5 0M11 32v8M37 32v8M7 40h34'),
    thatch: f('M4 30L24 7l20 23-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4z') + l('M24 7l-9 21M24 7l-2 21M24 7l6 21M24 7l12 19M11 34v7M37 34v7M7 41h34'),
    // Besonderheiten
    platform: f('M4 38l8-14h24l8 14z') + l('M17 24v-9h14v9M13 16L24 7l11 9M22 24v-5h4v5M3 43q4-3 8 0t8 0 8 0 8 0 8 0'),
    well: f('M7 34h34v7H7z') + l('M18 34V13h6v21M18 18h-3M24 19h10v5M21 13V8L9 11M34 28q3 3.500 0 5-3-1.500 0-5M3 41h42'),
    vetiver: f('M3 27h42v4H3z') + l('M24 27q-2-12-12-17M24 27q0-15-3-21M24 27q2-14 9-19M24 27q6-9 15-9M24 27q-7-7-15-6M18 31q-1 7-5 12M24 31v13M30 31q1 7 5 12M21 31q0 5-2 8M27 31q0 5 2 8'),
    frame: f('M7 38h6v5H7zM35 38h6v5h-6z') + l('M10 15v23M38 15v23M10 17h28M10 36h28M10 17l28 19M38 17L10 36M6 18L24 5l18 13'),
  };
  // Farben der Icons: Flächen („fl“) und farbige Linien („st“). Sichtbar nur, wo eine Vorlage sie einschaltet
  // (angetippte Auswahl, Schalter „Symbole beim Antippen farbig“ im Entwicklermenü); sonst bleiben die Icons grau.
  const fl = (farbe, d) => `<path class="vk" style="fill:${farbe};stroke:none" d="${d}"/>`;
  const st = (farbe, d, w = 2.6) => `<path class="vk" style="fill:none;stroke:${farbe};stroke-width:${w}" d="${d}"/>`;
  const FARBE = {
    earth: { unter: fl('#d2a673', 'M4 38l7-20h26l7 20z') + fl('#b8844f', 'M8.8 24.500h30.4L41.600 31.500H6.4z') + fl('#96653a', 'M6.4 31.500h35.2L44 38H4z'), ueber: st('#5f8f3e', 'M2 41h44') },
    concrete: { unter: fl('#d3d6d2', 'M3 26l21-9 21 9-21 9z') + fl('#a9ada8', 'M3 26l21 9v6L3 32z') + fl('#8b908b', 'M45 26l-21 9v6l21-9z') },
    brick: { unter: fl('#d26243', 'M10 22h11v16H10zM27 22h11v16H27z'), ueber: fl('#c9ccc6', 'M4.900 15.900h4.2v21.200H4.900zM21.900 15.900h4.2v21.200h-4.2zM38.900 15.900h4.2v21.200h-4.2z') + st('#5f8f3e', 'M2 41h44') },
    stilts: { unter: fl('#c98a4b', 'M4 11h40v7H4z') + fl('#bfc2bd', 'M7 36h4v4H7zM17 36h4v4h-4zM27 36h4v4h-4zM37 36h4v4h-4z') + st('#d9bd45', 'M9 19v16M19 19v16M29 19v16M39 19v16', 4), ueber: st('#2f86d6', 'M2 44q3-2.500 6 0t6 0 6 0 6 0 6 0 6 0 6 0') },
    mud: { unter: fl('#c4966a', 'M7 40V13q5-4 10-2t9-1 9 1 6 3v26z') },
    tin: { unter: fl('#a9c3d4', 'M6 13q3-5 6 0t6 0 6 0 6 0 6 0 6 0v23q-3 5-6 0t-6 0-6 0-6 0-6 0-6 0z') },
    brickwall: { unter: fl('#d26243', 'M7 26l8-1 5 3 8-4 4 5 9-2v13H7z') + fl('#ecdfbd', 'M7 9h34v17l-9 2-4-5-8 4-5-3-8 1z') },
    ferro: { unter: fl('#e0ddd0', 'M7 9h20q-4 5 0 10t0 11 0 10H7z') + fl('#a8aea9', 'M27 9h14v31H27q-4-5 0-10t0-11 0-10z'), ueber: st('#46627a', 'M13 10v29M19 10v29M8 15.500h17M8 22h17M8 28.500h17M8 34.500h17', 1.6) },
    tinhip: { unter: fl('#ecdfbd', 'M11 28h26v12H11z') + fl('#8fb7d3', 'M4 28l11-15h18l11 15z') + fl('#8a5a34', 'M21 33h6v7h-6z') },
    concreteflat: { unter: fl('#ecdfbd', 'M10 25h28v15H10z') + fl('#aeb3ae', 'M5 18h38v7H5z') + fl('#8a5a34', 'M21 32h6v8h-6z') },
    tilegable: { unter: fl('#ecdfbd', 'M11 29h26v11H11z') + fl('#dc6a41', 'M4 29L24 9l20 20z') },
    thatch: { unter: fl('#ecdfbd', 'M11 30h26v11H11z') + fl('#e2b64a', 'M4 30L24 7l20 23-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4z') },
    platform: { unter: fl('#b8844f', 'M4 38l8-14h24l8 14z') + fl('#ecdfbd', 'M17 15h14v9H17z') + fl('#dc6a41', 'M13 16L24 7l11 9z'), ueber: st('#2f86d6', 'M3 43q4-3 8 0t8 0 8 0 8 0 8 0') },
    well: { unter: fl('#c3c7c2', 'M7 34h34v7H7z') + fl('#4f9a68', 'M18 13h6v21h-6z') + fl('#2f86d6', 'M34 28q3 3.500 0 5-3-1.500 0-5z') },
    vetiver: { unter: fl('#b8844f', 'M3 27h42v4H3z'), ueber: st('#4f9a35', 'M24 27q-2-12-12-17M24 27q0-15-3-21M24 27q2-14 9-19M24 27q6-9 15-9M24 27q-7-7-15-6', 2.2) + st('#a8742f', 'M18 31q-1 7-5 12M24 31v13M30 31q1 7 5 12M21 31q0 5-2 8M27 31q0 5 2 8', 2.2) },
    frame: { unter: fl('#bfc2bd', 'M7 38h6v5H7zM35 38h6v5h-6z'), ueber: st('#b0743c', 'M10 15v23M38 15v23M10 17h28M10 36h28M10 17l28 19M38 17L10 36M6 18L24 5l18 13', 2.4) },
  };
  const iconSvg = id => {
    const c = FARBE[id] || {};
    // Reihenfolge: zarte Fläche, Farbflächen, Umrisse, farbige Linien
    const roh = ICON[id] || f('M10 10h28v28H10z');
    const ende = roh.indexOf('/>') + 2;
    return `<svg viewBox="0 0 48 48" aria-hidden="true">${roh.slice(0, ende)}${c.unter || ''}${roh.slice(ende)}${c.ueber || ''}</svg>`;
  };

  // Rückt das Haus im Bild passend zur Oberfläche der Vorlage
  function aim(stage, page) {
    const v = current(), i = /^b\d$/.test(page) ? Number(page[1]) : null;
    if (v.aim) v.aim(stage, page, i != null && state.answers[i] != null);
    else if (i != null) stage.setShift(0, HEBEN[document.documentElement.dataset.vpos] || 0);
  }

  // „Original“, Bauschritt: nur die vier Auswahlen mit Icon und Name. Die Erklärung erscheint erst, wenn eine angetippt wurde.
  const originalBuild = {
    build(s) {
      const i = Number(s.page[1]), step = STEPS[i];
      const wrap = el('div', 'view vbuild');
      const sel = el('section', 'vsel'), opts = el('div', 'vopts');
      const items = step.options.map((o, j) => {
        const b = el('button', 'vopt'); b.type = 'button';
        const pic = el('span', 'vic'); pic.innerHTML = iconSvg(o.id);
        const tick = el('span', 'tick'); tick.append(icon('check'));
        b.append(pic, el('strong', null, o.text), tick);
        b.onclick = () => chooseOption(i, j);
        opts.append(b);
        return b;
      });
      sel.append(el('p', 'eyebrow', `Schritt ${i + 1} von ${STEPS.length} · ${step.name}`), el('h1', null, step.question), opts);
      const info = el('aside', 'glass infotafel vinfo'); info.hidden = true;
      const { back, nextBtn } = buildNav(s, i);
      wrap.append(sel, info, bar(back, el('span', 'grow'), nextBtn));
      return {
        nodes: [wrap],
        update(st) {
          const chosen = st.answers[i], option = chosen == null ? null : step.options[chosen];
          items.forEach((b, j) => b.classList.toggle('is-on', chosen === j));
          nextBtn.disabled = chosen == null;
          wrap.classList.toggle('has-info', !!option);
          info.hidden = !option;
          if (option) { info.replaceChildren(...optionInfo(step, option)); info.scrollTop = 0; }
        },
      };
    },
  };

  // Seiten je nach gewählter Vorlage
  const buildPage = { key: s => s.page, build: s => (current().buildPage || originalBuild.build)(s) };
  const housePage = original => ({ key: original.key, build: s => (current().housePage || original.build)(s) });

  // „Flut starten“ führt in den Varianten nicht weiter, sondern zeigt nur einen kurzen Hinweis
  function floodStop() {
    const toast = el('p', 'toast', 'In den Varianten endet es vor der Simulation.');
    let timer = 0;
    return { toast, tap: () => { toast.classList.add('is-on'); clearTimeout(timer); timer = setTimeout(() => toast.classList.remove('is-on'), 2200); } };
  }

  return { on, PAGES, POSITIONEN, STILE, GROESSEN, DEFAULTS, VORLAGEN, vorlage, get, iconSvg, aim, buildPage, housePage, floodStop };
})();

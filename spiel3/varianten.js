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
  const VORLAGEN = [{ id: 'original', name: 'Original' }];
  const vorlage = def => VORLAGEN.push(def);
  const get = id => VORLAGEN.find(v => v.id === id) || VORLAGEN[0];
  const current = () => get(document.documentElement.dataset.vorlage);

  // So weit rückt das Haus im Bild nach unten (+) oder oben (−), damit die Auswahl es nicht verdeckt
  const HEBEN = { unten: -.11, oben: .13, links: 0, rechts: 0 };

  /* ---------- Icons je Auswahl (id aus daten.js), Fläche 48 × 48. „f“ = zart gefüllte Fläche ---------- */
  const f = d => `<path class="f" d="${d}"/>`;
  const l = d => `<path d="${d}"/>`;
  const ICON = {
    // Fundamente
    earth: f('M5 40l6-15h26l6 15z') + l('M9 30.5h30M7 35.5h34M24 5v9M18 14h12v5H18zM3 40h42'),
    concrete: f('M5 27l19-9 19 9-19 9z') + l('M5 27v6l19 9 19-9v-6M24 36v6M15 26.5h.01M23 23h.01M30 28h.01M24 31h.01M33 25h.01'),
    brick: f('M13 23h22v15H13z') + l('M13 30.500h22M24 23v7.5M19 30.500v7.5M30 30.500v7.5M6 19h6v19H6zM36 19h6v19h-6zM4 13h40v6H4zM3 38h42M9 38v6M39 38v6'),
    stilts: f('M8 22h32v5H8z') + l('M12 22l12-11 12 11M12 27v13M20 27v13M28 27v13M36 27v13M4 36q4-3 8 0t8 0 8 0 8 0 8 0M4 43h40'),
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
  const iconSvg = id => `<svg viewBox="0 0 48 48" aria-hidden="true">${ICON[id] || f('M10 10h28v28H10z')}</svg>`;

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

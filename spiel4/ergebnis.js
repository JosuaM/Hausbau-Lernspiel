// Version 4: Auswertung nach der Simulation.
// Ablauf: Punkte werden aufgedeckt → „Was ist passiert?“ → je Bauteil Schaden ansehen, Grundregeln → Endfolie (simulation.js).
// Bilder kommen aus szenen.js; 3D-Fahrten und Schäden im weißen Raum steuert enterResult() in simulation.js.
'use strict';

const SUBS = ['Was ist passiert?', 'Gut zu wissen'];

const weakWalls = () => ['mud', 'tin'].includes(houseConfig().wall);
const onEarth = () => houseConfig().foundation === 'earth';
const sceneOpts = () => ({ weak: weakWalls(), earth: onEarth(), vetiver: houseConfig().extra === 'vetiver' && onEarth() });
// In Szenen für andere Auswahlen gilt das Vetivergras nur, wenn es wirklich gepflanzt ist
const sceneFor = (id, calm = false, more = {}) => SZ.part(id, { ...sceneOpts(), calm, ...more });

const LEARN = {
  foundation: [
    { art: 'height', head: 'Höhe zählt', text: 'Das Wasser steigt auf 1 m. Je höher der Hausboden liegt, desto weniger steht drinnen.' },
    { art: 'material', head: 'Material zählt', text: 'Strömendes Wasser trägt lose Erde Korn für Korn ab. Gebrannte und gebundene Stoffe bleiben.' },
  ],
  wall: [
    { art: 'soak', head: 'Saugt die Wand?', text: 'Was Wasser aufsaugt, wird weich. Der Wandfuß muss aber das ganze Gewicht darüber tragen.' },
    { art: 'impact', head: 'Hält sie Stöße aus?', text: 'Wellen und Treibholz schlagen gegen die Wand. Dünne Wände beulen ein, verstärkte halten.' },
  ],
  roof: [
    { art: 'weight', head: 'Gewicht muss getragen werden', text: 'Schwere Dächer brauchen starke Wände. Weiche oder dünne Wände werden eingedrückt.' },
    { art: 'wind', head: 'Der Sturm zieht nach oben', text: 'Einzelne kleine oder lose Teile reißt er zuerst heraus. Fest verbundene Flächen halten besser.' },
  ],
  extra: [
    { art: 'lift', head: 'Über das Wasser kommen', text: 'Was nicht im Wasser steht, kann es auch nicht aufweichen oder wegreißen.' },
    { art: 'purpose', head: 'Was schützt was?', text: 'Nicht jede Maßnahme schützt das Haus gegen die Flut. Frag dich: Wofür ist sie gemacht?' },
  ],
};

// Überschrift zum Schaden: was man gleich im 3D-Bild sieht
function outcome(kind, dmg) {
  const cfg = houseConfig(), a = dmg && dmg.assess;
  const lines = dmg ? dmg.lines.filter(l => l.part === kind) : [];
  const sev = lines.length ? Math.max(...lines.map(l => l.sev)) : 0;
  const r = (state, head, text) => ({ state, head, text: text || lines.map(l => l.text).join(' ') });
  if (kind === 'foundation') {
    if (a && a.platform) return r('good', 'Das Fundament blieb trocken', 'Dank der Erdplattform kam kein Wasser an dein Fundament.');
    if (cfg.foundation === 'earth') return sev > .6 ? r('bad', 'Oh, der Sockel ist weggespült') : r('mid', 'Der Sockel ist angenagt');
    if (cfg.foundation === 'concrete') return r('bad', 'Heil, aber unter Wasser', `Die Betonplatte ist ganz geblieben. Im Haus stand das Wasser aber etwa ${Math.round(a.dIn * 100)} cm hoch.`);
    if (cfg.foundation === 'stilts') return sev > .42 ? r('bad', 'Oh, ein Pfahl ist geknickt') : r('mid', 'Die Pfähle haben gehalten');
    return r('good', 'Der Sockel hat gehalten');
  }
  if (kind === 'wall') {
    if (cfg.wall === 'mud') {
      const t = lines.map(l => l.text).join(' ');
      return /stürzen ein/.test(t) ? r('bad', 'Oh, die Wände sind eingestürzt') : /brechen/.test(t) ? r('bad', 'Oh, die Wände sind eingebrochen') : r('mid', 'Risse, aber sie stehen');
    }
    if (cfg.wall === 'tin') return a.heavy >= 1 ? r('bad', 'Oh, das Blech ist eingeknickt') : sev >= .3 ? r('mid', 'Verbeult und aufgerissen') : r('mid', 'Dellen vom Sturm');
    if (cfg.wall === 'brickwall') return sev > .58 ? r('bad', 'Oh, die Wand ist gerissen') : sev > .15 ? r('mid', 'Der Putz ist abgeplatzt') : r('good', 'Die Ziegelwand hat gehalten');
    return r('good', 'Die Wand hat gehalten');
  }
  if (kind === 'roof') {
    if (sev >= .85) return r('bad', 'Oh, das Dach ist eingestürzt');
    if (cfg.roof === 'thatch') return r('bad', 'Der Sturm hat das Dach zerrupft');
    if (cfg.roof === 'tilegable') return r('mid', 'Dachziegel sind weggeflogen');
    return r('good', 'Das Dach hat gehalten');
  }
  const W = V3.WARUM[cfg.extra] || {};
  if (cfg.extra === 'platform') return r('good', 'Das Haus blieb trocken');
  if (cfg.extra === 'vetiver') return onEarth() ? r('good', 'Die Wurzeln haben geholfen', W.what) : r('mid', 'Die Hecke konnte wenig tun', 'Vetivergras hält Erde fest. Dein Fundament wird aber gar nicht ausgespült, deshalb ändert die Hecke hier kaum etwas.');
  if (cfg.extra === 'frame') return r('mid', 'Steifer, aber nicht trockener', 'Das Tragwerk hält Wände und Dach zusammen. Das Wasser an Wand und Fundament hält es nicht auf.');
  return r('mid', 'Dem Haus half er nicht', W.what);
}

/* ---------- Punkte aufdecken ---------- */

PAGE.score = {
  key: () => 'score',
  build() {
    const wrap = el('div', 'view reveal');
    const ratings = houseRatings(), points = scoreOf(ratings), verdict = V3.VERDICT(points);
    const timers = [], later = (ms, fn) => timers.push(setTimeout(fn, ms));

    const ringSlot = el('div', 'reveal-ring');
    const wait = el('div', 'scorering waiting');
    wait.innerHTML = '<svg viewBox="0 0 130 130" aria-hidden="true"><circle class="track" cx="65" cy="65" r="52"/></svg><div class="num"><b>?</b><small>von 10</small></div>';
    ringSlot.append(wait);
    const words = el('div', 'reveal-words');
    words.append(el('h1', null, verdict.word), el('p', 'lead', verdict.lead));

    const makeRow = key => {
      const row = el('div', 'rate reveal-rate'), line = el('div', 'rate-row'), val = el('span', null, '– / 5');
      line.append(el('span', null, scaleName(key)), val);
      const b = el('div', 'rbar'); for (let n = 0; n < 5; n++) b.append(el('i'));
      row.append(line, b, el('p', 'small', scaleHelp(key)));
      return { row, val, cells: [...b.children] };
    };
    const rows = SCORE_KEYS.map(makeRow);
    const bars = el('div', 'ratings'); bars.append(...rows.map(r => r.row));

    const side = el('div', 'side-info reveal-side');
    const av = ratings.availability || 0, dots = el('div', 'rbar avail');
    for (let n = 0; n < 5; n++) dots.append(el('i', n < av ? 'on' : ''));
    side.append(el('span', 'tag', 'Zusatzinfo · zählt nicht zur Punktzahl'), el('b', null, `${scaleName('availability')}: ${av} von 5`), dots,
      el('p', 'small', scaleHelp('availability')));

    const left = pane(ringSlot, words, bars, side);
    left.classList.add('reveal-pane');
    const next = button('Weiter', () => go('intro'), 'primary', 'next', true);
    next.classList.add('reveal-next');
    wrap.append(left, bar(el('span', 'grow'), next));

    // Reihenfolge: Stabilität, Flutschutz, Gesamtkreis, Einordnung, Zusatzinfo
    let t = 900;
    SCORE_KEYS.forEach((key, i) => {
      const r = rows[i], v = ratings[key];
      later(t, () => r.row.classList.add('is-on'));
      for (let n = 0; n < v; n++) later(t + 500 + n * 260, () => { r.cells[n].className = `on is-${v}`; r.val.textContent = `${n + 1} / 5`; });
      if (!v) later(t + 500, () => { r.val.textContent = '0 / 5'; });
      t += 700 + v * 260 + 500;
    });
    later(t, () => {
      const ring = scoreRing(points), num = $('b', ring);
      num.textContent = '0';
      ringSlot.replaceChildren(ring);
      for (let n = 1; n <= points; n++) later(300 + n * (1300 / points), () => { num.textContent = String(n); });
    });
    later(t + 1900, () => words.classList.add('is-on'));
    later(t + 3100, () => side.classList.add('is-on'));
    later(t + 3600, () => next.classList.add('is-on'));
    return { nodes: [wrap], dispose: () => timers.forEach(clearTimeout) };
  },
};

/* ---------- Übergang: Was ist passiert? ---------- */

const INTRO_MS = 2600;                            // Satz einblenden, gut 2 s stehen lassen, dann geht es von selbst weiter
const NEXT_MS = 4000;                             // so lange dauert es auf den Infokarten, bis „Weiter“ auftaucht
const ARRIVE_MS = 2800;                           // erster Blick ins Haus: so spät erscheint die Karte selbst (ergebnis.css)

// Nur der Satz in der Mitte, keine Knöpfe
PAGE.intro = {
  key: () => 'intro',
  build() {
    const wrap = el('div', 'view between');
    wrap.append(el('h1', null, 'Okay, jetzt schauen wir uns an, was passiert ist.'));
    const timer = setTimeout(() => go('t0', { sub: 0 }), INTRO_MS);
    return { nodes: [wrap], dispose: () => clearTimeout(timer) };
  },
};

/* ---------- Zwischenschritt: ein Teil ist fertig, jetzt kommt das nächste ---------- */

const DONE_MS = 1100;                             // so lange steht das Häkchen, dann geht es von selbst weiter

// Seite u1..u4: die Nummer zählt das Bauteil, das gerade fertig ist. Nur Häkchen und Name, keine Knöpfe.
PAGE.between = {
  key: s => s.page,
  build(s) {
    const n = Number(s.page[1]), wrap = el('div', 'view between');
    const check = el('span', 'done-check'); check.append(icon('check'));
    wrap.append(check, el('h1', null, `${STEPS[n - 1].name} abgeschlossen`));
    const timer = setTimeout(() => (n < STEPS.length ? go(`t${n}`, { sub: 0 }) : go('ergebnis')), DONE_MS);
    return { nodes: [wrap], dispose: () => clearTimeout(timer) };
  },
};

/* ---------- Rundgang je Bauteil ---------- */

const figure = (html, cls = '') => { const f = el('div', `scene ${cls}`); f.innerHTML = html; return f; };

PAGE.tour = {
  key: s => `${s.page}:${s.sub}`,
  build(s) {
    const i = Number(s.page[1]), step = STEPS[i], o = chosenOption(i), kind = step.kind, sub = s.sub || 0;
    const wrap = el('div', `view tour sub${sub}`);
    const dmg = stage && stage.damageInfo(houseConfig());
    const out = outcome(kind, dmg), W = o && V3.WARUM[o.id];
    const eyebrow = el('p', 'eyebrow', `${step.name} · ${SUBS[sub]}`);

    // Nach „Gut zu wissen“ kommt kurz das Häkchen (u-Seite), danach das nächste Teil bzw. das Gesamtergebnis
    const nextPage = () => go(`u${i + 1}`);
    const forward = () => (sub < SUBS.length - 1 ? go(s.page, { sub: sub + 1 }) : nextPage());
    const backward = () => (sub > 0 ? go(s.page, { sub: sub - 1 }) : i > 0 ? go(`t${i - 1}`, { sub: SUBS.length - 1 }) : go('score'));
    const next = button('Weiter', forward, 'primary', 'next', true);
    next.classList.add('reveal-next');

    // Bild und Begründung passen zu dem, was wirklich passiert ist: Plattform hält trocken, ohne Wände fällt das Dach
    const dry = houseConfig().extra === 'platform' && (kind === 'foundation' || kind === 'wall');
    const fallen = kind === 'roof' && out.head === 'Oh, das Dach ist eingestürzt';
    const shot = dry ? 'platform' : fallen && o.id !== 'concreteflat' ? 'fallen' : o.id;
    const whyText = dry ? 'Die Erdplattform hebt das ganze Haus über den Wasserstand. Fundament und Wände standen deshalb nicht im Wasser.'
      : fallen && o.id !== 'concreteflat' ? 'Ein Dach hält nur, solange die Wände es tragen. Deine Wände haben nachgegeben.'
      : o.id === 'concreteflat' && !weakWalls() ? 'Ein Betondach wiegt rund 300 kg pro m². Deine Wände können diese Last tragen, und bei Flut kann man sich darauf retten.'
      : W && W.why;

    let content;
    if (sub === 0) {
      const badge = el('span', `verdict ${out.state}`, `Deine Wahl: ${o.text}`);
      content = [eyebrow, el('h1', null, out.head), badge, figure(sceneFor(shot, false, { holds: o.id === 'stilts' && out.state !== 'bad' }), 'framed'), el('p', 'lead', out.text)];
      if (whyText) { const why = el('div', 'note'); why.append(el('b', null, 'Warum?'), el('p', null, whyText)); content.push(why); }
    } else {
      content = [eyebrow, el('h1', null, 'Worauf kommt es an?')];
      LEARN[kind].forEach((c, n) => {
        const card = el('div', 'idea'), txt = el('div', 'idea-txt'), num = el('span', 'num', String(n + 1)), head = el('div', 'idea-head');
        head.append(num, el('h3', null, c.head));
        txt.append(head, el('p', null, c.text));
        card.style.animationDelay = `${.2 + n * .7}s`;
        card.append(figure(SZ.idea(c.art)), txt);
        content.push(card);
      });
    }
    const left = pane(...content);
    left.classList.add('tour-pane');

    wrap.append(left, bar(backBtn(backward), el('span', 'grow'), next));
    const timer = setTimeout(() => next.classList.add('is-on'), NEXT_MS + (exploded ? 0 : ARRIVE_MS));
    return { nodes: [wrap], dispose: () => clearTimeout(timer) };
  },
};

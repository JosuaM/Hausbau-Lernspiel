// Version 4: Auswertung nach der Simulation.
// Ablauf: Punkte werden aufgedeckt → „Was ist passiert?“ → je Bauteil Schaden ansehen, Grundregeln, Quiz → Übersicht (simulation.js).
// Bilder kommen aus szenen.js; 3D-Fahrten und Schäden im weißen Raum steuert enterResult() in simulation.js.
'use strict';

const SUBS = ['Was ist passiert?', 'Gut zu wissen', 'Quiz'];

/* ---------- Bewertung für das Quiz ---------- */

const weakWalls = () => ['mud', 'tin'].includes(houseConfig().wall);
const onEarth = () => houseConfig().foundation === 'earth';
// Rangfolge je Bauteil (höher = hält besser). Dach und Besonderheit hängen vom restlichen Haus ab.
function rankOf(kind, id) {
  if (kind === 'foundation') return { brick: 8, stilts: 6, concrete: 4.5, earth: 4 }[id];
  if (kind === 'wall') return { ferro: 9, brickwall: 7, tin: 5, mud: 2 }[id];
  if (kind === 'roof') return weakWalls() ? { tinhip: 8, thatch: 3, tilegable: 2, concreteflat: 1 }[id] : { concreteflat: 10, tinhip: 8, tilegable: 4, thatch: 3 }[id];
  return { platform: 9, vetiver: onEarth() ? 6 : 2, frame: 5, well: 1 }[id];
}
const sceneOpts = () => ({ weak: weakWalls(), earth: onEarth(), vetiver: houseConfig().extra === 'vetiver' && onEarth() });
// In Szenen für andere Auswahlen gilt das Vetivergras nur, wenn es wirklich gepflanzt ist
const sceneFor = (id, calm = false, more = {}) => SZ.part(id, { ...sceneOpts(), calm, ...more });

const WHY_BEST = {
  earth: 'Er ist fast gratis, löst sich aber im strömenden Wasser auf.',
  concrete: 'Beton weicht nicht auf, liegt aber auf Bodenhöhe: Das Wasser läuft ins Haus.',
  brick: 'Er hebt den Boden an, und Ziegel mit Mörtel lösen sich im Wasser nicht auf. Es bleiben nur etwa 10 cm Wasser im Haus.',
  stilts: 'Das Wasser fließt unter dem Haus durch, statt gegen einen Sockel zu drücken. Die Schwachstelle bleibt Treibgut.',
  mud: 'Lehm saugt sich voll und verliert dabei den größten Teil seiner Festigkeit.',
  tin: 'Wellblech ist wasserdicht, gibt aber bei Stößen schnell nach.',
  brickwall: 'Gebrannte Ziegel behalten im Wasser ihre Form und tragen viel mehr als Lehm oder Blech.',
  ferro: 'Mörtel auf engem Drahtgitter ist fast wasserdicht und reißt kaum, auch bei Wellen und Treibgut.',
  tinhip: 'Das Walmdach ist leicht, fest verschraubt und bietet dem Wind mit vier schrägen Seiten wenig Angriffsfläche.',
  concreteflat: 'Der Sturm kann die schwere Decke nicht anheben, und gemauerte oder Ferrozement-Wände können sie tragen.',
  tilegable: 'Tonziegel sind schwer und fliegen bei Sturm trotzdem einzeln weg.',
  thatch: 'Gras ist leicht und drückt die Wände nicht ein, wird im Sturm aber herausgerissen.',
  platform: 'Sie hebt die ganze Hausstelle über den Wasserstand. So kommt das Wasser gar nicht erst an Wand und Fundament.',
  well: 'Er schützt das Trinkwasser, nicht das Haus.',
  vetiver: 'Die bis zu 3 m tiefen Wurzeln halten die Erde fest. Das wirkt aber nur, wenn auch Erde da ist, die weggespült werden kann.',
  frame: 'Die Streben halten Wände und Dach zusammen. Gegen das Wasser selbst hilft das nicht.',
};
// Kurzer Satz, wenn die roof-Wahl an den Wänden scheitert
const whyWorst = id => (id === 'concreteflat' && weakWalls() ? 'Die schwere Decke würde deine Wände eindrücken.' : WHY_BEST[id]);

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

    const left = pane(el('p', 'eyebrow', 'Dein Ergebnis · Festland'), ringSlot, words, bars, side);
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

PAGE.intro = {
  key: () => 'intro',
  build() {
    const wrap = el('div', 'view intro');
    const list = el('ol', 'plan');
    STEPS.forEach((st, i) => {
      const li = el('li'), ic = el('span', 'ic'), txt = el('div');
      ic.append(icon(st.kind === 'extra' ? 'star' : st.kind));
      txt.append(el('small', null, st.name), el('strong', null, chosenOption(i)?.text || '–'));
      li.style.animationDelay = `${.35 + i * .18}s`;
      li.append(ic, txt); list.append(li);
    });
    const left = pane(el('p', 'eyebrow', 'Nach der Flut'), el('h1', null, 'Okay, jetzt schauen wir uns an, was passiert ist.'), list);
    left.classList.add('intro-pane');
    wrap.append(left, bar(backBtn(() => go('score')), el('span', 'grow'), button('Los geht’s', () => go('t0', { sub: 0 }), 'primary big', 'next', true)));
    return { nodes: [wrap] };
  },
};

/* ---------- Zwischenschritt: ein Teil ist fertig, jetzt kommt das nächste ---------- */

const ARTICLE = { foundation: 'das Fundament', wall: 'die Wand', roof: 'das Dach', extra: 'die Besonderheit' };

// Seite u1..u3: die Nummer ist das Bauteil, das als Nächstes kommt
PAGE.between = {
  key: s => s.page,
  build(s) {
    const n = Number(s.page[1]), done = STEPS[n - 1], next = STEPS[n], asked = state.quiz[done.kind];
    const wrap = el('div', 'view between');

    const check = el('span', 'done-check'); check.append(icon('check'));
    const head = el('div', 'done-head'), txt = el('div');
    txt.append(el('p', 'eyebrow', `Teil ${n} von ${STEPS.length} geschafft`), el('h2', null, `${done.name} abgeschlossen`));
    if (asked) txt.append(el('p', 'small', asked.right ? 'Quiz richtig beantwortet' : 'Quiz: diesmal nicht ganz'));
    head.append(check, txt);

    const coming = el('div', 'coming'), ic = el('span', 'ic');
    ic.append(icon(next.kind === 'extra' ? 'star' : next.kind));
    const name = el('h1', null, `Jetzt kommt ${ARTICLE[next.kind]}`);
    const choice = el('div', 'coming-choice'), what = el('div');
    what.append(el('small', null, 'Deine Wahl'), el('strong', null, chosenOption(n)?.text || '–'));
    choice.append(ic, what);
    coming.append(name, choice);

    const left = pane(head, coming);
    left.classList.add('between-pane');
    wrap.append(tourProgress(n, -1), left, bar(backBtn(() => go(`t${n - 1}`, { sub: SUBS.length - 1 })), el('span', 'grow'),
      button('Übersicht', () => go('ergebnis'), 'ghost', 'grid'), button(`Weiter zu: ${next.name}`, () => go(`t${n}`, { sub: 0 }), 'primary big', 'next', true)));
    return { nodes: [wrap] };
  },
};

/* ---------- Rundgang je Bauteil ---------- */

function tourProgress(i, sub) {
  const p = el('div', 'progress tourprog');
  STEPS.forEach((st, k) => {
    const g = el('div', `pgroup${k === i ? ' is-here' : ''}`);
    const segs = el('div', 'psegs');
    SUBS.forEach((_, n) => segs.append(el('i', `pseg${k < i || (k === i && n < sub) ? ' is-done' : k === i && n === sub ? ' is-now' : ''}`)));
    g.append(el('span', null, st.name), segs);
    g.onclick = () => go(`t${k}`, { sub: 0 });
    p.append(g);
  });
  return p;
}

const figure = (html, cls = '') => { const f = el('div', `scene ${cls}`); f.innerHTML = html; return f; };

function quizBody(kind, i, onDone) {
  const step = STEPS[i], chosen = chosenOption(i);
  const best = step.options.reduce((a, b) => (rankOf(kind, b.id) > rankOf(kind, a.id) ? b : a));
  const wasBest = chosen.id === best.id;
  const others = step.options.filter(o => o.id !== chosen.id);
  const target = wasBest ? others.reduce((a, b) => (rankOf(kind, b.id) > rankOf(kind, a.id) ? b : a)) : best;
  const Q = wasBest
    ? { foundation: 'Welches andere Fundament kommt deinem am nächsten?', wall: 'Welche andere Wand kommt deiner am nächsten?', roof: 'Welches andere Dach wäre noch am ehesten gegangen?', extra: 'Welche andere Besonderheit hätte am meisten gebracht?' }[kind]
    : { foundation: 'Welches Fundament hätte am besten gehalten?', wall: 'Welche Wand hätte am besten gehalten?', roof: 'Welches Dach passt am besten zu deinen Wänden?', extra: 'Was hätte dein Haus am besten vor der Flut geschützt?' }[kind];

  const box = el('div', 'quiz');
  if (wasBest) box.append(el('p', 'quiz-pre', `Stark: ${chosen.text} war schon die beste Wahl.`));
  box.append(el('h2', null, Q));
  const list = el('div', 'answers'), result = el('div', 'feedback');
  const buttons = others.map(o => {
    const b = el('button', 'answer'); b.type = 'button';
    const pic = figure(sceneFor(o.id, true), 'thumb'), mark = el('span', 'mark');
    b.append(pic, el('strong', null, o.text), mark);
    b.onclick = () => answer(o.id, true);
    list.append(b);
    return { o, b, mark };
  });

  function answer(id, fresh) {
    state.quiz = { ...state.quiz, [kind]: { pick: id, right: id === target.id } };
    const pick = others.find(o => o.id === id);
    const right = id === target.id, better = !wasBest && rankOf(kind, id) > rankOf(kind, chosen.id), same = !wasBest && rankOf(kind, id) === rankOf(kind, chosen.id);
    const tone = right ? 'good' : better ? 'mid' : 'bad';
    box.classList.add('is-answered');
    buttons.forEach(({ o, b, mark }) => {
      b.disabled = true;
      const cls = o.id === target.id ? 'is-right' : o.id === id ? `is-picked is-${tone}` : 'is-off';
      b.classList.add(...cls.split(' '));
      mark.replaceChildren(...(o.id === target.id ? [icon('check')] : o.id === id ? [icon(better ? 'info' : 'x')] : []));
    });
    const head = right ? 'Richtig!'
      : wasBest ? 'Nicht ganz, da gibt es eine bessere Alternative.'
      : better ? 'Leider nicht ganz, aber besser als deine Wahl.'
      : same ? 'Nein, das hätte nicht mehr gebracht.'
      : 'Nein, das wäre sogar noch schlechter.';
    const verdict = el('div', `fb-head ${tone}`), ic = el('span', 'ic'); ic.append(icon(right ? 'check' : better ? 'info' : 'x'));
    verdict.append(ic, el('h3', null, head));
    result.replaceChildren(verdict);
    if (!right) result.append(el('p', 'fb-pick', `${pick.text}: ${whyWorst(pick.id)}`), el('p', 'eyebrow', wasBest ? 'Am nächsten dran' : 'Die beste Antwort'), el('h2', null, target.text));
    result.append(figure(sceneFor(target.id, false, { holds: true })), el('p', 'fb-why', WHY_BEST[target.id]));
    if (fresh) result.classList.add('is-new');
    onDone();
  }
  box.append(list, result);
  const done = state.quiz[kind];
  if (done) queueMicrotask(() => answer(done.pick, false));
  return box;
}

PAGE.tour = {
  key: s => `${s.page}:${s.sub}`,
  build(s) {
    const i = Number(s.page[1]), step = STEPS[i], o = chosenOption(i), kind = step.kind, sub = s.sub || 0;
    const wrap = el('div', `view tour sub${sub}`);
    const dmg = stage && stage.damageInfo(houseConfig());
    const out = outcome(kind, dmg), W = o && V3.WARUM[o.id];
    const eyebrow = el('p', 'eyebrow', `${step.name} · ${SUBS[sub]}`);

    // Nach dem Quiz kommt erst der Zwischenschritt „fertig, jetzt kommt …“, nach dem letzten Teil die Übersicht
    const nextPage = () => (i === STEPS.length - 1 ? go('ergebnis') : go(`u${i + 1}`));
    const forward = () => (sub < SUBS.length - 1 ? go(s.page, { sub: sub + 1 }) : nextPage());
    const backward = () => (sub > 0 ? go(s.page, { sub: sub - 1 }) : i > 0 ? go(`u${i}`) : go('intro'));
    const nextLabel = [`Gut zu wissen`, 'Zum Quiz', i === STEPS.length - 1 ? 'Zur Übersicht' : `${step.name} abschließen`][sub];
    const next = button(nextLabel, forward, 'primary', 'next', true);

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
    } else if (sub === 1) {
      content = [eyebrow, el('h1', null, 'Worauf kommt es an?')];
      LEARN[kind].forEach((c, n) => {
        const card = el('div', 'idea'), txt = el('div', 'idea-txt'), num = el('span', 'num', String(n + 1)), head = el('div', 'idea-head');
        head.append(num, el('h3', null, c.head));
        txt.append(head, el('p', null, c.text));
        card.style.animationDelay = `${.2 + n * .7}s`;
        card.append(figure(SZ.idea(c.art)), txt);
        content.push(card);
      });
    } else {
      next.disabled = !state.quiz[kind];
      content = [eyebrow, quizBody(kind, i, () => { next.disabled = false; })];
    }
    const left = pane(...content);
    left.classList.add('tour-pane');

    // Vorher/Nachher: zeigt das Haus heil oder mit den Schäden
    const swap = el('div', 'glass ba');
    [['Vor der Flut', false], ['Nach der Flut', true]].forEach(([label, broken]) => {
      const b = el('button', broken ? 'is-on' : '', label); b.type = 'button';
      b.onclick = () => { [...swap.children].forEach(c => c.classList.toggle('is-on', c === b)); showDamage(broken); };
      swap.append(b);
    });

    wrap.append(tourProgress(i, sub), left, swap, bar(backBtn(backward), el('span', 'grow'),
      button('Übersicht', () => go('ergebnis'), 'ghost', 'grid'), next));
    return { nodes: [wrap] };
  },
};

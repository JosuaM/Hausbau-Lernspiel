// Version 5, Teil 3: Flut und Ergebnis. Zusammengefügt aus spiel4/simulation.js, szenen.js und ergebnis.js (Philipp, Stand 04.12.),
// in eine Funktion gepackt, damit sich die Namen nicht mit dem Hausbau beißen. FlutTeil({ stage, canvas, antworten, seite }) übernimmt
// die 3D-Welt des Hausbaus; FlutTeil() ohne Angabe (flut.html) baut sie selbst auf.
'use strict';

window.FlutTeil = function (UEBERNAHME) {
// Version 4, Simulation: nur der hintere Teil aus Version 3 „Philipp“ (Kopie von philipp.js).
// Ablauf: Simulation mit Stopps → Punkte aufdecken → Rundgang je Bauteil (beides ergebnis.js) → Endfolie „Danke fürs Spielen“.
// Szenario ist fest Bangladesch (Festland), das Haus wird bei jedem Durchlauf zufällig zusammengestellt.
// 3D, Inhalte und Daten kommen unverändert aus ../spiel3/ und ../spiel2/.


const SCEN = SCENARIOS.find(s => s.id === 'flood');
const STEPS = SCEN.steps;
const KINDS = STEPS.map(s => s.kind);           // foundation, wall, roof, extra
const SCORE_KEYS = ['stability', 'flood'];
const STOP_SECONDS = 5.5;                        // so lange steht ein Stopp in der Simulation
const ANNOUNCE_S = 3.5;                          // Ankündigung (Monat, Flutwarnung), bevor die Kamera losfliegt
const INTRO_S = 3;                               // Kameraflug zum Haus, bevor die Flut beginnt
const GAP_S = 2.5;                               // Ruhe zwischen zwei Stopps: so lange entsteht auch kein neuer Schaden
const TEASE_S = 1.4;                             // Vorboten in der Übersicht, bevor die Kamera heranfährt
const LEAD_S = 1;                                // erst heranfahren, dann erscheint die Karte und der Schaden läuft ab

/* ---------- Helfer ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
const ICONS = {
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  wind: '<path d="M3 8.5h10.5a2.7 2.7 0 10-2.6-3.4M3 12.5h15a3 3 0 11-2.9 3.8M3 16.5h7"/>',
  rain: '<path d="M7.5 14.5h9.2a3.8 3.8 0 00.4-7.6 5.5 5.5 0 00-10.6-.4 4 4 0 001 8z"/><path d="M8.5 17.5l-1 3M13 17.5l-1 3M17.5 17.5l-1 3"/>',
  warn: '<path d="M12 4L2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  tap: '<path d="M9 11V5.5a1.5 1.5 0 013 0V11m0-1.5a1.5 1.5 0 013 0V12m0-1a1.5 1.5 0 013 0v4.5A5.5 5.5 0 0112 21h-1.5A5.5 5.5 0 015.7 18L3.5 14a1.5 1.5 0 012.3-1.8L9 15"/>',
  restart: '<path d="M3.5 12a8.5 8.5 0 108.5-8.5c-2.6 0-4.9 1.2-6.5 3L3.5 9"/><path d="M3.5 4v5h5"/>',
  open: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  task: '<rect x="6" y="4.5" width="12" height="16.5" rx="2"/><path d="M9.5 4.5V4a1 1 0 011-1h3a1 1 0 011 1v.5M9 10h6M9 14h6M9 17.5h3.5"/>',
  foundation: '<path d="M12 4l9 4.5-9 4.5-9-4.5z"/><path d="M3 12.5l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/>',
  wall: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 9.7v4.6M9 14.3V19"/>',
  roof: '<path d="M2.5 14L12 5l9.5 9"/><path d="M6.5 14L12 9l5.5 5M5 19h14"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z"/>',
  house: '<path d="M3 11l9-7.5 9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
  drop: '<path d="M12 3.5s6 6.2 6 10.5a6 6 0 01-12 0c0-4.3 6-10.5 6-10.5z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H4.5v1.5A3.5 3.5 0 008 11M16 6h3.5v1.5A3.5 3.5 0 0116 11M12 13v4M8.5 20.5h7M10 17h4"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3"/>',
  book: '<path d="M5 4.5h9a3 3 0 013 3V20H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h9"/>',
  zoomout: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M8 11h6"/>',
};
function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS[name] || '';
  return s;
}
function button(label, onTap, cls = '', iconName = null, iconAfter = false) {
  const b = el('button', `btn ${cls}`);
  b.type = 'button';
  if (iconName && !iconAfter) b.append(icon(iconName));
  if (label) b.append(document.createTextNode(label));
  if (iconName && iconAfter) b.append(icon(iconName));
  b.onclick = onTap;
  return b;
}
function iconButton(name, title, onTap, cls = 'ghost') {
  const b = button('', onTap, `icon ${cls}`, name);
  b.title = title; b.setAttribute('aria-label', title);
  return b;
}

/* ---------- Spielstand ---------- */

// page: sim | score | intro | t0..t3 (mit sub 0..1) | u1..u3 | ergebnis
// Zufälliges Haus: je Bauschritt eine beliebige Auswahl
const randomHouse = () => STEPS.map(st => Math.floor(Math.random() * st.options.length));
let state = { page: 'sim', ground: 'ufer', answers: randomHouse(), run: 1, sub: 0 };
const chosenOption = i => (state.answers[i] == null ? null : STEPS[i].options[state.answers[i]]);
const optionOfKind = kind => { const i = KINDS.indexOf(kind); return i < 0 ? null : chosenOption(i); };
const houseConfig = () => { const cfg = {}; STEPS.forEach((st, i) => { const o = chosenOption(i); cfg[st.kind] = o ? o.id : null; }); return cfg; };

// Mittelwert aller bewerteten Antworten, Besonderheiten können Werte ändern (wie in Version 2). 
function houseRatings() {
  const chosen = STEPS.map((_, i) => chosenOption(i)).filter(Boolean);
  const rated = chosen.map(o => o.ratings).filter(Boolean);
  const result = {};
  SCALES.forEach(([key]) => {
    result[key] = rated.length ? Math.round(rated.reduce((t, r) => t + r[key], 0) / rated.length) : 0;
    if (!rated.length) return;
    chosen.forEach(o => {
      if (o.sets && o.sets[key]) result[key] = o.sets[key];
      const foundation = optionOfKind('foundation');
      const applies = !o.boostWith || (foundation && foundation.id === o.boostWith);
      if (o.boost && o.boost[key] && applies) result[key] = Math.min(5, result[key] + o.boost[key]);
    });
  });
  return result;
}
const scoreOf = r => SCORE_KEYS.reduce((t, k) => t + (r[k] || 0), 0);
const scaleName = key => SCALES.find(s => s[0] === key)[1];
const scaleHelp = key => SCALES.find(s => s[0] === key)[2];


/* ---------- 3D-Bühne ---------- */

const stageHost = $('#stages');
const veilEl = $('#veil');
let stage = null;
let whiteNow = false, floodOn = false, lastRun = -1, pageToken = 0;
let introFrom = null, introTo = null;
const veil = (on, text) => { if (text) $('span', veilEl).textContent = text; veilEl.classList.toggle('is-on', on); };

async function createStage() {
  // Version 5: Die 3D-Welt aus dem Hausbau ist schon da und wird weiterbenutzt
  if (UEBERNAHME) {
    stage = UEBERNAHME.stage;
    attachPick(UEBERNAHME.canvas);
    applyStage();
    veil(false);
    return;
  }
  veil(true, 'Lädt …');
  await sleep(320);
  const canvas = el('canvas', 'stage');
  stageHost.append(canvas);
  stage = Haus3D.create(canvas, { char: false });
  attachPick(canvas);
  applyStage();
  await sleep(500);
  veil(false);
}

// Antippen im Bild: im Rundgang direkt zum Bauteil. Beim Drücken glänzt es kräftig.
const pickPages = /^t\d$/;
function attachPick(c) {
  let down = null;
  const kindAt = (x, y) => (pickPages.test(state.page) && whiteNow ? stage.pick(x, y) : null);
  c.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), kind: kindAt(e.clientX, e.clientY) };
    if (down.kind) stage.setPartFx({ hover: down.kind });
  });
  const end = e => {
    if (stage) stage.setPartFx({ hover: null });
    if (!down || e.type === 'pointercancel') { down = null; return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t, kind = down.kind;
    down = null;
    if (moved > 10 || dt > 800 || !kind) return;
    go(`t${KINDS.indexOf(kind)}`, { sub: 0 });
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}

// Stellt die 3D-Ansicht passend zur Seite ein.
function applyStage() {
  if (!stage) return;
  const s = stage, page = state.page, token = pageToken;
  const result = /^(score|intro|ergebnis|t\d|u\d)$/.test(page);
  document.body.dataset.page = /^t\d$/.test(page) ? 'tour' : page;

  // Aus dem weißen Raum zurück in die Landschaft
  if (whiteNow && !result) {
    s.setPartFx({ focus: null, hint: false, hover: null });
    s.setWhiteRoom(false); s.setExplode(false, { instant: true }); whiteNow = false; exploded = false; broken = false; showDebris();
    document.body.classList.remove('is-white'); floodOn = false; s.setFlood(false, false);
  }
  s.setMeadow(false); s.setDrag(false); s.setAuto(0); s.setClear(false);
  if (!result) s.setShift(0);                 // im Ergebnis bleibt das Bild stehen, sonst springt es beim Seitenwechsel
  if (floodOn && page !== 'sim' && !result) { s.setFlood(false, false); floodOn = false; }

  s.setView('house');
  if (page === 'sim') {
    // Die Kamera bleibt während der ganzen Simulation stehen
    s.setPole(false); s.setHouse(houseConfig()); s.setPaused(false);
    if (lastRun !== state.run) {
      lastRun = state.run; s.setFlood(false, false); floodOn = false;
      // Ausgangspunkt für den Kameraflug: weit oben und seitlich, die Flut startet erst am Ende (PAGE.sim)
      s.focus('overview', { instant: true });
      introTo = { ...s.cam.tgt };
      introFrom = { ...introTo, az: introTo.az + .9, pol: .78, dist: introTo.dist * 2.6, ty: 0 };
      s.cameraTo(introFrom, { instant: true });
    }
    return;
  }
  if (result) enterResult(token);
}

// Ergebnis: weißer Raum. Beim Aufdecken der Punkte steht das Haus heil und ganz da; für den Rundgang zoomt die Kamera hinein,
// zieht es auseinander, fährt zum Bauteil und zeigt dort die Schäden.
let exploded = false, broken = false;
const COVER_MS = 450;                             // so lange braucht die Zwischenseite, bis sie das Bild deckt

// Herabgefallene Trümmer verdecken Fundament und Besonderheit: dort ausblenden (beim Pfahlbau gehört der geknickte Pfahl dazu)
function showDebris(kind = /^t\d$/.test(state.page) ? KINDS[Number(state.page[1])] : null) {
  const debris = stage.scene.getObjectByName('schaden');
  if (!debris) return;
  debris.visible = !(kind === 'extra' || (kind === 'foundation' && houseConfig().foundation !== 'stilts'));
}

// Schäden im weißen Raum ein- oder ausschalten: Das alte Bild bleibt als Standbild liegen und blendet weich ins neue über
// (das Nachrechnen stockt kurz, hinter dem Standbild sieht man das nicht).
const FADE_MS = 1100;                             // so lang wie der Übergang von .ghost in simulation.css
async function showDamage(on) {
  const s = stage, token = pageToken;
  if (!s || broken === on) return;
  broken = on;
  const ghost = s.freezeFrame();
  const fx = /^t\d$/.test(state.page) ? { focus: KINDS[Number(state.page[1])], hint: false } : { focus: null, hint: state.page === 'ergebnis' };
  s.setPartFx({ focus: null, hint: false, hover: null });
  s.setFlood(on, false); floodOn = on;
  if (on) s.setWhiteRoom(true);               // lässt die Schäden zur Ruhe kommen und friert sie ein
  s.setPartFx(token === pageToken ? fx : { focus: null, hint: false });
  showDebris();
  requestAnimationFrame(() => requestAnimationFrame(() => ghost.classList.add('is-out')));
  setTimeout(() => ghost.remove(), FADE_MS + 200);
  await sleep(FADE_MS);
}

// Kamera auf ein Bauteil in der Explosionsansicht
function aimPart(kind, instant = false) {
  stage.focus(`xo_${kind}`);
  stage.cameraTo({ dist: stage.cam.tgt.dist * (kind === 'extra' || kind === 'roof' ? 1.18 : 1.02) }, { instant });
}

async function enterResult(token) {
  const s = stage, page = state.page, stale = () => token !== pageToken;
  if (page === 'ergebnis') return;           // Endfolie deckt das Bild ab
  if (!whiteNow) {
    veilEl.classList.add('is-white'); veil(true, ''); await sleep(380);
    if (stale()) return;
    // Zuerst steht das Haus wieder heil da: Flut und Schäden zurücksetzen (unter der weißen Blende)
    s.setPaused(false); s.setFlood(false, false); floodOn = false; s.setHouse(houseConfig());
    s.setWhiteRoom(true); whiteNow = true; exploded = false; broken = false; document.body.classList.add('is-white');
    s.setExplode(false, { instant: true }); s.setPole(false); s.setAuto(0); s.setShift(0);
    s.focus('overview', { instant: true });
    await sleep(120); veil(false); veilEl.classList.remove('is-white');
    if (stale()) return;
  }
  veil(false);
  s.setDrag(false); s.setPole(false);
  if (/^u\d$/.test(page)) {
    // Zwischenseite: Erst wenn sie das Bild ganz deckt, springt die Kamera schon zum nächsten Bauteil (Schäden bleiben, wie sie
    // sind). Danach ist beim Aufdecken alles an seinem Platz und nichts fährt hin und her.
    const next = KINDS[Number(page[1])];
    if (!next) return;
    await sleep(COVER_MS); if (stale()) return;
    exploded = true; s.setExplode(true, { instant: true }); s.setShift(.22, 0);
    s.setPartFx({ focus: next, hint: false }); aimPart(next, true); showDebris(next);
    return;
  }
  showDebris();
  if (page === 'score' || page === 'intro') {
    if (broken) { await showDamage(false); if (stale()) return; }
    exploded = false; s.setExplode(false);
    s.setPartFx({ focus: null, hint: false });
    s.focus('overview'); s.setShift(.17, 0, true);
    return;
  }
  s.setShift(.22, 0, true);
  const kind = KINDS[Number(page[1])];
  if (!exploded) {
    // Auseinanderziehen, die Kamera fährt dabei in einem Zug mit
    s.setPartFx({ focus: null, hint: false });
    exploded = true; s.setExplode(true); s.focus('xo');
    await sleep(1500); if (stale()) return;
  }
  s.setExplode(true); s.setPartFx({ focus: kind, hint: false }); aimPart(kind);
  // Erst überblenden, wenn die Kamera steht
  if (!broken) { await sleep(1500); if (stale()) return; await showDamage(true); }
}

/* ---------- Seitenwechsel ---------- */

function go(page, patch = {}) {
  state = { ...state, ...patch, page };
  pageToken++;
  window.scrollTo(0, 0);
  show();
}

let view = null, swapToken = 0;
const ui = $('#ui');
function pageKey() { return PAGE[pageType(state.page)].key(state); }
const pageType = p => (/^t\d$/.test(p) ? 'tour' : /^u\d$/.test(p) ? 'between' : p);

function show() {
  applyStage();
  const next = PAGE[pageType(state.page)];
  const key = next.key(state);
  if (view && view.key === key) { view.update && view.update(state); return; }
  const token = ++swapToken;
  const old = view;
  const arriving = /^t\d$/.test(state.page) && !exploded;     // erster Blick: Tafel erst, wenn die Kamerafahrt fertig ist
  if (old) { old.nodes.forEach(n => n.classList && n.classList.add('is-leaving')); if (old.dispose) old.dispose(); }
  setTimeout(() => {
    if (token !== swapToken) return;
    const built = next.build(state);
    view = { key, ...built };
    if (arriving) built.nodes[0].classList.add('is-arriving');
    ui.replaceChildren(...built.nodes);
    if (built.update) built.update(state);
  }, old ? 190 : 0);
}

/* ---------- Bausteine ---------- */

function bar(...kids) { const b = el('div', 'bar'); b.append(...kids); return b; }
const backBtn = (onTap, title = 'Zurück') => iconButton('back', title, onTap, 'back round');
function pane(...kids) { const p = el('div', 'glass pane'); p.append(...kids); return p; }

/* ---------- Seiten ---------- */

const PAGE = {};

// Simulation: Nach einem kurzen Kameraflug laufen Sturm, Regen und Flut im Zeitraffer. Links stehen Uhrzeit (oben), Pegelstab und
// Wind/Regen (unten). Bei wichtigen Ereignissen fährt die Kamera heran, eine kurze Karte mit Bildchen erklärt, was passiert.

// Zeitmaßstab der Anzeige. Der Jamuna steigt laut Meldungen aus Sirajganj etwa 9 bis 35 cm pro Tag (Wasserbehörde, UNB / Daily Star).
const RISE_CM_PER_DAY = 25;                      // daraus: Uhrzeit je cm Wasserstand am Haus
const HOURS_BEFORE_PER_S = 4;                    // Fluss steigt, bevor das Wasser am Haus ist: Stunden je Sekunde Simulation
const STAND_S = 4, STAND_HOURS = 120;            // danach steht das Wasser: 4 s ohne neues Ereignis = 5 Tage, dann Ergebnis
// Tempo der Flut: Anfahrt vom Fluss gerafft, der Anstieg am Haus ruhiger, damit er nicht plötzlich wirkt
const paceFor = (level, done) => done ? 1.4 : level < .03 ? 2 : level < .55 ? .7 : 1.1;
// Messpunkte rund ums Haus (x, z in m). Ihr Mittel ist der angezeigte Pegel: So steigt er mit dem Wasser, das man im Bild sieht.
const GAUGE_POINTS = [[0, 3.4], [0, 8], [8, 0], [-8, 0], [0, -8]];
function waterAround() {
  if (!stage.flut) return stage.floodInfo().level;
  return GAUGE_POINTS.reduce((t, [x, z]) => t + Math.min(1, Math.max(0, stage.flut.levelAt(x, z))), 0) / GAUGE_POINTS.length;
}
// Ungefähre Zahl der Karten je Haus, für den Zeitbalken oben
function expectedStops(c) {
  const up = c.extra === 'platform';
  let n = 1;                                                          // Höchststand
  if (up) n += 1; else n += (c.foundation !== 'brick') + (c.wall !== 'ferro') + 1;
  if (c.foundation === 'earth' && !up) n += c.extra === 'vetiver' ? 0 : 2;
  if (c.roof === 'thatch' || c.roof === 'tilegable') n += 1;
  if (c.wall === 'mud' && !up) n += 2;
  return n;
}
const START_HOUR = 6;                            // Tag 1, 06:00 Uhr
const SLOWMO = .3;                               // Tempo, während ein Schaden gezeigt wird
const SLOWMO_ROOF = .3;                          // Zeitlupe beim Abriss: man sieht die Teile starten, dann sind sie weg
// Wind und Regen: Modellwerte (Wind passend zum Schadensmodell, Böen im Sturm 25 bis 35 m/s)
const WIND_CALM = 14, WIND_STORM = 74, GUST = 1.42, RAIN_MAX = 28;
const beaufort = v => [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118].filter(x => v >= x).length;
const rainWord = mm => mm < .1 ? 'kein Regen' : mm < 2.5 ? 'leichter Regen' : mm < 7.6 ? 'mäßiger Regen' : 'Starkregen';
const easeInOut = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

// Kamerablick je Stelle am Haus (Haus etwa 5,2 × 3,6 m; Tür vorn, Fluss hinten)
function closeUp(spot) {
  const f = stage.state.floorY || 0, b = stage.state.baseY || 0;
  const wall = {
    tuer: { az: .22, pol: 1.24, tx: 0, tz: 1.8 },
    fluss: { az: 2.55, pol: .82, tx: 0, tz: -1.8 },
    ost: { az: 1.15, pol: 1.16, tx: 2.6, tz: 0 },
    west: { az: -1.05, pol: 1.16, tx: -2.6, tz: 0 },
  };
  if (wall[spot]) return { ...wall[spot], ty: f + 1, dist: 15.5, fov: 22 };
  const spots = {
    base: { az: .34, pol: 1.08, dist: 14.5, tx: 0, ty: b + .35, tz: 1.4 },
    platform: { az: .45, pol: 1.05, dist: 23, tx: 0, ty: 1.0, tz: 1.0 },
    stilt: { az: -.45, pol: 1.15, dist: 12, tx: -2.2, ty: .5, tz: 1.6 },
    roof: { az: -.55, pol: .85, dist: 17, tx: 0, ty: f + 2.5, tz: 0 },
    collapse: { az: .35, pol: .88, dist: 22, tx: 0, ty: f + 1.4, tz: 0 },
  };
  return { ...spots[spot], fov: 22 };
}

// Worauf die Linie der Karte zeigt: der sichtbare Punkt des Bauteils, der dem Wunschpunkt am nächsten liegt
function anchorFor(id, spot) {
  const f = stage.state.floorY || 0, b = stage.state.baseY || 0;
  const wish = {
    tuer: ['wall', .9, f + 1, 1.8], fluss: ['wall', 0, f + 1, -1.8], ost: ['wall', 2.6, f + 1, 0], west: ['wall', -2.6, f + 1, 0],
    base: ['foundation', .8, (b + f) / 2, 1.9], platform: ['extra', 0, 1, 2.8], stilt: ['foundation', -2.4, f / 2, 1.7],
    roof: ['roof', -1.4, f + 2.8, .8], collapse: ['roof', 0, f + 2, .6],
  }[spot];
  if (!wish) return id === 'hoechst' ? new THREE.Vector3(-1.6, 1, 2.4) : null;     // Höchststand: Wasseroberfläche vor dem Haus
  const [kind, x, y, z] = wish, goal = new THREE.Vector3(x, y, z);
  let best = null;
  stage.partSamples(28, 20).forEach(p => { if (p.kind === kind && (!best || p.point.distanceToSquared(goal) < best.distanceToSquared(goal))) best = p.point; });
  return best || goal;
}

/* ---- Kleine bewegte Bildchen für die Karten (Bewegung in simulation.css, Klassen vz-…) ---- */
const vzWater = y => `<path class="vz-wave" d="M-40 ${y}q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0V100H-40z"/>`;
const vzPiece = (cls, x, y, w, h, i) => `<rect class="${cls}" style="animation-delay:${i * .35}s" x="${x}" y="${y}" width="${w}" height="${h}" rx="1"/>`;
const VIZ = {
  base: () => `<rect class="vz-solid" x="62" y="22" width="76" height="30"/><path class="vz-solid2" d="M48 74l10-22h84l10 22z"/><g class="vz-rise">${vzWater(70)}</g>`,
  soak: () => `<rect class="vz-solid" x="70" y="12" width="60" height="66"/><rect class="vz-soak" x="70" y="30" width="60" height="48"/>${vzWater(62)}${[82, 100, 118].map((x, i) => `<path class="vz-up" style="animation-delay:${i * .4}s" d="M${x} 62v-10m-4 4l4-4 4 4"/>`).join('')}`,
  splash: () => `<rect class="vz-solid" x="118" y="14" width="34" height="64"/>${vzWater(56)}${[0, 1, 2].map(i => `<path class="vz-hit" style="animation-delay:${i * .5}s" d="M84 58q14-22 30 0"/>`).join('')}`,
  erosion: () => `<path class="vz-solid2" d="M56 72l14-34h60l14 34z"/><rect class="vz-solid" x="76" y="16" width="48" height="22"/>${vzWater(58)}${[0, 1, 2, 3, 4].map(i => vzPiece('vz-wash', 134 + i * 2, 56 + (i % 3) * 5, 5, 5, i)).join('')}`,
  tilt: () => `<g class="vz-tilt"><rect class="vz-solid" x="72" y="34" width="56" height="30"/><path class="vz-roof" d="M66 36l34-22 34 22z"/></g><path class="vz-solid2" d="M60 78l8-13h64l8 13z"/>${vzWater(74)}`,
  wind: () => `<path class="vz-roof" d="M40 70l50-38 50 38z"/>${[0, 1, 2, 3].map(i => vzPiece('vz-fly', 88 + i * 6, 38 + i * 5, 11, 6, i)).join('')}${[16, 30, 46].map((y, i) => `<path class="vz-gust" style="animation-delay:${i * .25}s" d="M10 ${y}h46"/>`).join('')}`,
  flap: () => `<rect class="vz-solid" x="60" y="18" width="70" height="60"/><rect class="vz-flap" x="130" y="18" width="12" height="60"/>${[28, 44, 62].map((y, i) => `<path class="vz-gust" style="animation-delay:${i * .25}s" d="M6 ${y}h40"/>`).join('')}`,
  crack: () => `<rect class="vz-solid" x="60" y="14" width="80" height="62"/><path class="vz-crack" d="M104 14l-9 18 12 12-14 16 6 16"/>${[0, 1, 2].map(i => vzPiece('vz-fall', 108 + i * 10, 24 + i * 6, 9, 8, i)).join('')}${vzWater(70)}`,
  stilt: () => `<g class="vz-tilt"><rect class="vz-solid" x="62" y="20" width="76" height="26"/></g><path class="vz-post" d="M82 46v34M118 46v34"/><path class="vz-snap" d="M70 46l6 17-5 17"/>${vzWater(68)}`,
  collapse: () => `<path class="vz-solid" d="M62 40v38h22V52zM138 40v38h-18V60z"/><g class="vz-drop"><path class="vz-roof" d="M56 40l44-26 44 26z"/></g>`,
  inside: () => `<path class="vz-roof" d="M52 30l48-26 48 26z"/><rect class="vz-room" x="62" y="30" width="76" height="52"/><rect class="vz-furn" x="74" y="56" width="22" height="26"/><rect class="vz-furn" x="108" y="66" width="20" height="16"/><clipPath id="vzroom"><rect x="62" y="30" width="76" height="52"/></clipPath><g clip-path="url(#vzroom)"><g class="vz-rise">${vzWater(58)}</g></g><path class="vz-walls" d="M62 30v52h76V30"/>`,
  level: () => `<rect class="vz-solid" x="70" y="26" width="60" height="52"/><path class="vz-roof" d="M62 28l38-22 38 22z"/><g class="vz-rise">${vzWater(48)}</g>`,
};
const viz = name => `<svg viewBox="0 0 200 90" aria-hidden="true">${VIZ[name]()}</svg>`;

/* ---- Die Stopps ----
   Gezeigt wird nur, was schiefgeht (kein „hält“ oder „bleibt trocken“), jede Karte mit rotem Warnzeichen.
   when(c) gibt false oder true zurück (oder die Stelle für die Kamera). slow = Zeitlupe statt Anhalten. title, text, viz: kurz halten. */
const pick = (v, c) => (typeof v === 'function' ? v(c) : v);
const hit = (c, re) => (c.d.events || []).find(e => re.test(e.what));
const SIM_STOPS = [
  {
    id: 'sockel', icon: 'foundation', viz: 'base', when: c => c.f.level >= .04 && c.cfg.extra !== 'platform' && c.cfg.foundation !== 'brick' && (c.cfg.foundation === 'stilts' ? 'stilt' : 'base'),
    title: 'Wasser am Fundament', text: c => ({ earth: 'Die Erde saugt sich voll.', concrete: 'Es läuft gleich ins Haus.', stilts: 'Treibgut trifft jetzt die Pfähle.' }[c.cfg.foundation]),
  },
  { id: 'platform', icon: 'star', viz: 'erosion', when: c => c.cfg.extra === 'platform' && c.f.level >= .45 && 'platform', title: 'Die Plattform wird angegriffen', text: 'Wellen reißen Rinnen in die Erdflanken.' },
  {
    id: 'wand', icon: 'wall', viz: c => c.cfg.wall === 'mud' ? 'soak' : 'splash', when: c => c.cfg.extra !== 'platform' && c.cfg.wall !== 'ferro' && c.f.level >= Math.max(.5, c.floor + .08) && 'tuer',
    title: c => ({ mud: 'Der Lehm saugt sich voll', tin: 'Wellen beulen das Blech', brickwall: 'Der Putz weicht auf' }[c.cfg.wall]),
    text: c => ({ mud: 'Der Wandfuß wird weich.', tin: 'Dahinter quillt das Holz.', brickwall: 'Risse ziehen sich durch die Fugen.' }[c.cfg.wall]),
  },
  {
    id: 'innen', icon: 'drop', viz: 'inside', when: c => c.floor > .02 && c.floor < .9 && c.f.level >= c.floor + .05 && 'tuer',
    title: 'Das Wasser ist jetzt im Haus', text: 'Drinnen steht der Boden unter Wasser.',
  },
  {
    id: 'erosion', icon: 'foundation', viz: 'erosion', slow: true, when: c => c.cfg.foundation === 'earth' && c.cfg.extra !== 'platform' && c.cfg.extra !== 'vetiver' && c.d.hours >= 14 && 'base',
    title: 'Das Fundament bröckelt', text: 'Die Strömung spült Erde weg.',
  },
  { id: 'schief', icon: 'x', viz: 'tilt', slow: true, when: c => c.cfg.foundation === 'earth' && c.d.tilt >= .8 && 'base', title: 'Das Haus sackt ab', text: 'Eine Seite hat keinen Halt mehr.' },
  { id: 'pfahl', icon: 'x', viz: 'stilt', slow: true, event: /^found:stilt/, when: c => hit(c, /^found:stilt/) && 'stilt', title: 'Ein Pfahl knickt', text: 'Treibgut hat ihn getroffen.' },
  {
    id: 'dach', icon: 'roof', viz: 'wind', slow: true, when: c => (hit(c, /^roof:lost/) || c.d.roofLost >= 2) && 'roof',
    title: c => ({ thatch: 'Stroh fliegt weg', tilegable: 'Dachziegel fliegen', tinhip: 'Das Blech hebt ab' }[c.cfg.roof] || 'Das Dach leidet'), text: 'Hier reißt der Sturm ein Loch ins Dach.',
  },
  { id: 'blech', icon: 'wall', viz: 'flap', slow: true, event: /^wall:tin:flap/, when: c => hit(c, /^wall:tin:flap/) && 'tuer', title: 'Ein Blech reißt los', text: 'Wind und Wasser dringen ein.' },
  {
    id: 'bruch', icon: 'x', viz: 'crack', slow: true, event: /^wall:(fluss|tuer|west|ost):(slump|corner|crush)/, when: c => { const e = hit(c, /^wall:(fluss|tuer|west|ost):(slump|corner|crush)/); return e && e.what.split(':')[1]; },
    title: c => ({ mud: 'Die Lehmwand bricht ein', brickwall: 'Die Ziegelwand reißt', tin: 'Die Blechwand knickt' }[c.cfg.wall] || 'Eine Wand gibt nach'),
    text: c => ({ mud: 'Der weiche Fuß trägt nicht mehr.', brickwall: 'Der Boden darunter gibt nach.', tin: 'Die Last ist zu groß.' }[c.cfg.wall] || ''),
  },
  { id: 'knick', icon: 'roof', viz: 'collapse', slow: true, event: /^roof:drop/, when: c => c.cfg.extra !== 'frame' && hit(c, /^roof:drop/) && 'collapse', title: 'Das Dach knickt ein', text: 'Die Wand darunter fehlt.' },
  {
    id: 'einsturz', icon: 'x', viz: 'collapse', slow: true, when: c => hit(c, /^roof:(collapse|flat)/) && 'collapse',
    title: 'Das Haus ist eingestürzt', text: c => c.cfg.roof === 'concreteflat' ? 'Der schwere Beton hat die Wände zerdrückt.' : 'Die Wände tragen das Dach nicht mehr.',
    last: true,                             // danach läuft nichts mehr: direkt ins Ergebnis
  },
  {
    id: 'hoechst', icon: 'drop', viz: 'inside', when: c => c.f.done && c.floor < .98, title: 'Höchststand erreicht',
    text: c => `Dein Haus steht innen ${c.depth} cm unter Wasser.`,
  },
];

// Pegelstab am linken Rand: Wasser steigt wie in einem Thermometer. Das unterste Stück steht für den Fluss in seinem Bett;
// ab der Marke „Ufer“ ist er übergetreten und steht auf dem Grundstück (dort beginnt die Zählung in cm).
const BANK = 25;                                  // Höhe der Ufer-Marke im Stab, in %
const RIVER_NORMAL = .35;                         // so voll ist das Flussbett am Anfang
function gauge() {
  const box = el('div', 'glass gauge'), val = el('b', null, '0'), unit = el('span', null, 'cm');
  const tube = el('div', 'gtube'), water = el('i', 'gwater'), scale = el('div', 'gscale');
  [100, 50, 0].forEach(v => { const m = el('span', null, String(v)); m.style.bottom = `${BANK + v * (100 - BANK) / 100}%`; scale.append(m); });
  const bank = el('em'); bank.style.bottom = `${BANK}%`;
  tube.append(water, bank);
  const body = el('div', 'gbody'); body.append(scale, tube);
  const num = el('div', 'gnum'); num.append(val, unit);
  box.append(el('p', 'eyebrow', 'Pegel'), num, body);          // Wert oben, darunter der Stab
  return {
    box,
    // river: Füllung des Flussbetts (0..1), level: Wasser über dem Grundstück in m
    set(level, river) {
      val.textContent = String(Math.round(level * 100));
      water.style.height = `${level > .005 ? BANK + level * (100 - BANK) : BANK * river}%`;
      box.classList.toggle('is-over', river >= 1 || level > .005);
    },
  };
}

PAGE.sim = {
  key: s => `sim:${s.run}`,
  build() {
    const wrap = el('div', 'view sim');

    // Uhrzeit frei oben links, unten links Wind und Regen, dazwischen der Pegelstab
    const clock = el('div', 'simclock'), face = el('span', 'clockface'), hh = el('b', null, '06:00'), day = el('span', null, 'Tag 1');
    face.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path class="h" d="M24 24V14"/><path class="m" d="M24 24V8"/></svg>';
    const ctext = el('div'); ctext.append(hh, day); clock.append(face, ctext);
    const weather = el('div', 'glass weather');
    const row = (label, ic) => {
      const r = el('div', 'wrow'), i = el('span', 'wic'), txt = el('div'), val = el('b'), sub = el('p');
      i.append(icon(ic)); txt.append(el('p', 'eyebrow', label), val, sub); r.append(i, txt); weather.append(r); return { val, sub };
    };
    const wind = row('Wind', 'wind'), rain = row('Regen', 'rain');
    const left = el('div', 'simleft'); left.append(clock, weather);
    const pegel = gauge();

    const card = el('div', 'glass stopcard');
    const stopIc = el('span', 'ic'), stopTitle = el('h2'), stopViz = el('div', 'vz'), stopText = el('p', 'stoptext');
    const stophead = el('div', 'stophead'); stophead.append(stopIc, stopTitle);
    card.append(stophead, stopViz, stopText);
    const timer = el('div', 'tbar'), tfill = el('i');
    timer.append(tfill);
    card.append(timer);                      // Die Leiste zeigt, wann es weitergeht
    // Punkt am Bauteil und Strich zur Karte
    const NS = 'http://www.w3.org/2000/svg', pointer = document.createElementNS(NS, 'svg');
    pointer.setAttribute('class', 'pointer');
    const pline = document.createElementNS(NS, 'line'), ring = document.createElementNS(NS, 'circle'), dot = document.createElementNS(NS, 'circle');
    ring.setAttribute('class', 'pring'); ring.setAttribute('r', '11'); dot.setAttribute('class', 'pdot'); dot.setAttribute('r', '6');
    const mark = document.createElementNS(NS, 'circle'); mark.setAttribute('class', 'phole');
    pointer.append(pline, ring, dot, mark);
    // Zu Beginn die Ankündigung; die Leiste zeigt, wann die Simulation startet
    const news = el('div', 'glass announce'), newsIc = el('span', 'ic'), newsBar = el('div', 'tbar'), newsFill = el('i');
    newsIc.append(icon('warn')); newsBar.append(newsFill);
    news.append(newsIc, el('p', 'eyebrow', 'Juli · Monsunzeit'), el('h2', null, 'Eine Flut ist angekündigt'), el('p', 'stoptext', 'Der Jamuna steigt. Hält dein Haus?'), newsBar);
    const runbar = el('div', 'runbar'), runfill = el('i');
    runbar.append(runfill);                   // ganz oben: wie weit die Simulation ist
    wrap.append(runbar, left, pegel.box, pointer, card, news);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      news.classList.add('is-on');
      newsFill.style.transition = `transform ${ANNOUNCE_S}s linear`; newsFill.style.transform = 'scaleX(0)';
    }));
    let anchor = null;
    function drawPointer() {
      if (!anchor) { pointer.classList.remove('is-on'); return; }
      const o = pointer.getBoundingClientRect(), p = stage.project(anchor), r = card.getBoundingClientRect();
      const x = p.x - o.left, y = p.y - o.top;
      const cx = Math.min(r.right, Math.max(r.left, p.x)) - o.left, cy = Math.min(r.bottom - 20, Math.max(r.top + 20, p.y)) - o.top;
      // Beim Loch im Dach: gestrichelter Kreis um die Stelle, der Strich beginnt an seinem Rand
      let rad = 0;
      if (hole) { const q = stage.project(new THREE.Vector3(hole.x + hole.r, hole.y, hole.z)); rad = Math.hypot(q.x - p.x, q.y - p.y); }
      mark.setAttribute('cx', x); mark.setAttribute('cy', y); mark.setAttribute('r', rad);
      pointer.classList.toggle('is-hole', !!hole);
      const len = Math.hypot(cx - x, cy - y) || 1, sx = x + (cx - x) / len * rad, sy = y + (cy - y) / len * rad;
      pline.setAttribute('x1', sx); pline.setAttribute('y1', sy); pline.setAttribute('x2', cx); pline.setAttribute('y2', cy);
      [ring, dot].forEach(c => { c.setAttribute('cx', x); c.setAttribute('cy', y); });
      pointer.classList.toggle('is-on', !(p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom));
    }

    const cfg = houseConfig(), fired = new Set(), queue = [];
    stage.setBlowAway(true);                  // weggerissene Dachteile verschwinden aus dem Bild
    stage.setDamageStaged(true);              // Wandbruch und Dachknick laufen erst ab, wenn die Kamera da ist
    let raf = 0, stop = null, stopTimer = 0, leadTimer = 0, finished = false, collapsed = false, stopId = 0;
    let last = performance.now(), announce = 0, intro = 0, gap = GAP_S, arrived = null, stand = 0, hours = 0, windT = 1;
    let frozen = false;                       // Infokarte offen: Uhr, Pegel, Wetter und Wasser stehen
    const depthCm = () => Math.max(0, Math.round((1 - (stage.state.floorY || 0)) * 100));
    let shown = 0, pace = 1, done = 0, expected = null;

    // Zeitbalken: Die Restzeit wird laufend geschätzt, der Balken läuft nur vorwärts und ist am Ende voll
    function progress(dt) {
      if (expected == null) expected = expectedStops(cfg);
      const f = stage.floodInfo(), perStop = TEASE_S + LEAD_S + STOP_SECONDS + GAP_S;
      const flood = f.done ? 0 : Math.max(2, (33.5 - (floodOn ? f.time : 0)) * .92);
      const open = f.done ? queue.length : Math.max(queue.length, expected - fired.size + queue.length);
      const rest = (ANNOUNCE_S - Math.min(ANNOUNCE_S, announce)) + (INTRO_S - intro) + flood + open * perStop + (stop ? STOP_SECONDS / 2 : 0) + Math.max(0, STAND_S - stand);
      done += (1 - done) * Math.min(1, dt / Math.max(dt, rest));
      runfill.style.transform = `scaleX(${done.toFixed(4)})`;
    }
    let hole = null;                          // Dachstück, das gleich wegfliegt
    const move = (spot, at) => {
      const pose = hole ? { az: .2, pol: .88, dist: 11, tx: hole.x, ty: hole.y + .2, tz: hole.z, fov: 22 } : closeUp(spot);
      if (at) Object.assign(pose, { tx: at.x, ty: at.y, tz: at.z, dist: at.dist || Math.min(pose.dist, 13) }, at.az != null && { az: at.az }, at.pol != null && { pol: at.pol });   // genau auf die Schadensstelle
      stage.cameraTo(pose);
      stage.setShift(-.15, .08, true);
    };
    function overview() { stage.focus('overview'); stage.setShift(0, 0, true); }

    // Erst zeigen sich in der Übersicht Vorboten, dann Halt und Heranfahren; bei Schäden läuft es danach in Zeitlupe weiter
    function startStop({ st, spot, at, id }) {
      stop = st; stopId = id; stand = 0;
      stage.setSpeed(1);
      hole = spot === 'roof' ? stage.roofTearSpot() : null;
      stage.setDamageHold(false);
      stage.setPaused(false);
      if (hole) stage.hintRoof();                                                  // erste Ziegel fliegen
      else if (id) stage.hintDamage({ id });                                       // Risse, erste Steine
      else if (st.id === 'wand' || st.id === 'blech') stage.hintDamage({ wall: 'tuer' });
      const zoom = () => {
        stage.setPaused(true);
        if (spot) move(spot, at); else overview();
        leadTimer = setTimeout(() => showCard(st, spot, at, id), spot ? LEAD_S * 1000 : 300);
      };
      leadTimer = setTimeout(zoom, TEASE_S * 1000);
    }
    function showCard(st, spot, at, id) {
      const c = { cfg, depth: depthCm() };
      anchor = hole ? null : at ? new THREE.Vector3(at.x, at.y, at.z) : anchorFor(st.id, spot);
      // Zeit steht; bei Schäden läuft nur noch die Animation in Zeitlupe, es kommt nichts Neues dazu
      frozen = true; stage.setFloodPaused(true); stage.setDamageHold(true);
      if (st.slow) { stage.setSpeed(hole ? SLOWMO_ROOF : SLOWMO); stage.setPaused(false); }
      if (hole) { stage.tearRoof(); anchor = new THREE.Vector3(hole.x, hole.y, hole.z); }
      if (id) stage.playDamage(id);                         // jetzt passiert es, vor der Kamera
      if (at && at.r) hole = at;                            // gestrichelter Kreis um das einknickende Stück
      stopIc.replaceChildren(icon('warn')); stopTitle.textContent = pick(st.title, c); stopText.textContent = pick(st.text, c);
      stopViz.innerHTML = viz(pick(st.viz, c));
      card.classList.add('is-on'); wrap.classList.add('is-stop');
      tfill.style.transition = 'none'; tfill.style.transform = 'scaleX(1)'; void tfill.offsetWidth;
      tfill.style.transition = `transform ${STOP_SECONDS}s linear`; tfill.style.transform = 'scaleX(0)';
      clearTimeout(stopTimer); stopTimer = setTimeout(endStop, STOP_SECONDS * 1000);
    }
    function endStop() {
      if (!stop) return;
      if (stop.last) { clearTimeout(stopTimer); finish(); return; }     // eingestürzt: Simulation ist zu Ende
      stop = null; gap = stage.floodInfo().done ? 1 : GAP_S; anchor = null; hole = null;
      clearTimeout(stopTimer); clearTimeout(leadTimer);
      card.classList.remove('is-on'); wrap.classList.remove('is-stop');
      frozen = false; stage.setFloodPaused(false);
      stage.setPaused(false); stage.setSpeed(pace);
      overview();
    }
    function finish() { if (finished) return; finished = true; runfill.style.transform = 'scaleX(1)'; go('score'); }

    function readouts(f, dt) {
      // Angezeigter Pegel: Wasser rund ums Haus, geglättet; während der Flut sinkt er nicht
      const raw = floodOn ? (f.done ? 1 : waterAround()) : 0;
      shown = floodOn ? shown + Math.max(0, raw - shown) * Math.min(1, dt * pace * 1.2) : 0;
      const level = shown > .995 ? 1 : shown;
      if (level > .005 && arrived == null) arrived = f.time;
      const target = floodOn ? (arrived == null ? f.time : arrived) * HOURS_BEFORE_PER_S + level * 100 / RISE_CM_PER_DAY * 24 + stand / STAND_S * STAND_HOURS : 0;
      hours += (Math.max(hours, target) - hours) * Math.min(1, dt * 3);     // Uhr läuft weich und nie rückwärts
      const h = Math.floor((START_HOUR + hours) * 6) / 6;       // in 10-Minuten-Schritten; Ziffern und Zeiger zeigen dasselbe
      const two = n => String(n).padStart(2, '0');
      hh.textContent = `${two(Math.floor(h) % 24)}:${two(Math.round((h % 1) * 60) % 60)}`;
      day.textContent = `Tag ${Math.floor(h / 24) + 1} · Zeitraffer`;
      $('.h', face).setAttribute('transform', `rotate(${(h % 12) * 30} 24 24)`);
      $('.m', face).setAttribute('transform', `rotate(${(h % 1) * 360} 24 24)`);
      // Flussbett: füllt sich in den ersten 6 s der Flut, dann tritt der Fluss über das Ufer (flut.js, Phase 2)
      const bed = !floodOn ? 0 : Math.min(1, f.time / 7);
      pegel.set(level, RIVER_NORMAL + (1 - RIVER_NORMAL) * bed);
      windT += dt;
      if (windT > .6 && !(stop && !stop.slow)) {
        windT = 0;
        const s = floodOn ? f.storm || 0 : 0;
        const v = Math.round(WIND_CALM + (WIND_STORM - WIND_CALM) * s + (Math.random() - .5) * (4 + 8 * s));
        wind.val.textContent = `${v} km/h`;
        wind.sub.textContent = `Beaufort ${beaufort(v)} · Böen ${Math.round(v * GUST)}`;
        const k = floodOn ? Math.min(1, Math.max(0, ((f.mode === 'hold' ? 99 : f.time) - 1) / 5.5)) : 0;
        const mm = k * RAIN_MAX * (.88 + Math.random() * .12);
        rain.val.textContent = `${Math.round(mm)} mm/h`;
        rain.sub.textContent = rainWord(mm);
      }
    }

    const loop = now => {
      raf = requestAnimationFrame(loop);
      const real = Math.max(0, (now - last) / 1000), dt = Math.min(.05, real); last = now;
      if (!stage) return;
      if (!frozen) progress(Math.min(.25, real));
      drawPointer();
      if (announce < ANNOUNCE_S) {
        announce += Math.min(.25, real);
        if (announce >= ANNOUNCE_S) news.classList.remove('is-on');
        return;
      }
      // Kameraflug zum Haus, danach beginnt die Flut
      if (intro < INTRO_S) {
        intro = Math.min(INTRO_S, intro + Math.min(.25, real));   // auch auf langsamen Geräten etwa gleich lang
        const k = easeInOut(intro / INTRO_S), pose = {};
        Object.keys(introTo).forEach(key => { pose[key] = introFrom[key] + (introTo[key] - introFrom[key]) * k; });
        stage.cameraTo(pose, { instant: true });
        if (k > .6) wrap.classList.add('is-live');
        readouts(stage.floodInfo(), dt);
        if (intro >= INTRO_S) { stage.setFlood(true, true); floodOn = true; stage.setDamageHold(true); }
        return;
      }
      const f = stage.floodInfo();
      if (!stop && gap > 0) gap = Math.max(0, gap - dt);
      if (!stop) stage.setDamageHold(gap > 0 || queue.length > 0);
      if (f.done && !stop && !gap && !queue.length) stand = Math.min(STAND_S, stand + dt);
      if (!frozen) readouts(f, dt);
      if (!floodOn || finished) return;
      if (!stop) { pace += (paceFor(shown, f.done) - pace) * Math.min(1, dt * 1.5); stage.setSpeed(pace); }
      // Auslöser laufend prüfen (auch während eines Stopps) und der Reihe nach zeigen
      const c = { f, d: stage.damageState() || {}, cfg, floor: stage.state.floorY || 0 };
      SIM_STOPS.forEach(st => {
        if (fired.has(st.id) || collapsed) return;
        const r = st.when(c);
        if (!r) return;
        fired.add(st.id);
        const ev = (st.event && hit(c, st.event)) || {};
        const item = { st, spot: typeof r === 'string' ? r : null, at: ev.at, id: ev.id };
        if (!st.last) { queue.push(item); return; }
        // Haus komplett eingestürzt: alles Wartende verfällt, diese Karte kommt sofort
        collapsed = true; queue.length = 0;
        if (stop) { clearTimeout(stopTimer); clearTimeout(leadTimer); card.classList.remove('is-on'); anchor = null; hole = null; stop = null; frozen = false; stage.setFloodPaused(false); stage.setSpeed(1); }
        gap = 0; startStop(item);
      });
      // Schäden ohne eigene Karte nicht zurückhalten
      (c.d.pending || []).forEach(id => { if (!(stop && stopId === id) && !queue.some(q => q.id === id)) stage.playDamage(id); });
      if (!stop && !gap && queue.length) startStop(queue.shift());
      else if (!stop && stand >= STAND_S) finish();         // ohne Abschlusskarte direkt ins Ergebnis
    };
    raf = requestAnimationFrame(loop);
    return {
      nodes: [wrap],
      dispose() {
        cancelAnimationFrame(raf); clearTimeout(stopTimer); clearTimeout(leadTimer);
        if (stage) { stage.setPaused(false); stage.setFloodPaused(false); stage.setSpeed(1); stage.setDamageHold(false); stage.setDamageStaged(false); }
      },
    };
  },
};

// Ring mit der Gesamtpunktzahl (Seite „Punkte aufdecken“)
function scoreRing(points) {
  const r = 52, len = 2 * Math.PI * r, k = Math.max(0, Math.min(1, points / 10));
  const cls = points >= 7 ? 'good' : points >= 5 ? 'mid' : 'bad';
  const box = el('div', `scorering ${cls}`);
  box.innerHTML = `<svg viewBox="0 0 130 130" aria-hidden="true"><circle class="track" cx="65" cy="65" r="${r}"/><circle class="arc" cx="65" cy="65" r="${r}" stroke-dasharray="${len}" stroke-dashoffset="${len}" transform="rotate(-90 65 65)"/></svg>`;
  const n = el('div', 'num'); n.append(el('b', null, String(points)), el('small', null, 'von 10'));
  box.append(n);
  requestAnimationFrame(() => requestAnimationFrame(() => { $('.arc', box).style.strokeDashoffset = String(len * (1 - k)); }));
  return box;
}
// Endfolie: Dank in der Mitte, darunter zurück zur Startseite. Ohne Eingabe beginnt nach RESTART_S alles von vorn.
const RESTART_S = 10;                             // so lange läuft der Zeitbalken oben
PAGE.ergebnis = {
  key: () => 'ergebnis',
  build() {
    const wrap = el('div', 'view between thanks'), runbar = el('div', 'runbar'), runfill = el('i');
    runbar.append(runfill);
    wrap.append(runbar, el('h1', null, 'Danke fürs Spielen'),
      button('Zurück zum Hauptmenü', () => { location.href = '../index.html'; }, 'primary big', 'house'));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      runfill.style.transition = `transform ${RESTART_S}s linear`; runfill.style.transform = 'scaleX(1)';
    }));
    const timer = setTimeout(() => { location.href = '../spiel3/josua.html?modus=varianten&ablauf=gesamt&start=einfuehrung'; }, RESTART_S * 1000);
    return { nodes: [wrap], dispose: () => clearTimeout(timer) };
  },
};

/* ---------- Start ---------- */

{
  // Zum Testen: ?antw=1,3,0,0 legt das Haus fest statt zufällig
  const q = new URLSearchParams(location.search);
  if (q.has('antw')) state.answers = q.get('antw').split(',').map(Number);
  if (q.has('seite')) state.page = q.get('seite');
  if (UEBERNAHME) {
    state.answers = UEBERNAHME.antworten || randomHouse();
    state.page = UEBERNAHME.seite || 'sim';
  }
  window.HAUS_DEBUG = { get state() { return state; }, go, get stage() { return stage; } };
}
(async () => {
  await createStage();
  show();
})();

// Version 4: bewegte Querschnitt-Bilder für Ergebnis, Erklärungen und Quiz (Bewegung in ergebnis.css, Klassen sz-…).
// Maßstab: Boden bei y = 150, 1 m Wasser = 56 px, also Flutstand bei y = 94.
// calm = true zeichnet nur das Bauteil ohne Wasser und Wirkung (für die Antworten im Quiz, damit nichts verraten wird).

const SZ = (() => {
  const GROUND = 150, FLOOD = 94;
  const rect = (x, y, w, h, cls, extra = '') => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;
  const path = (d, cls, extra = '') => `<path class="${cls}" d="${d}" ${extra}/>`;
  const delay = s => `style="animation-delay:${s}s"`;
  const text = (x, y, t, cls = 'sz-label', anchor = 'start') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
  const wave = y => `M-60 ${y}${'q10-5 20 0t20 0 '.repeat(11)}V190H-60z`;
  const water = (y = FLOOD, rise = true) => `<g class="${rise ? 'sz-rise' : ''}" style="--from:${GROUND - y + 6}px">${path(wave(y), 'sz-water sz-flow')}</g>`;
  const mark = (y = FLOOD, label = '1 m') => `<path class="sz-mark" d="M8 ${y}H312"/>${text(10, y - 5, label)}`;
  const ground = () => rect(0, GROUND, 320, 30, 'sz-ground');
  const house = (x, floor, w = 100, h = 40) => rect(x, floor - h, w, h, 'sz-house') + rect(x + w * .16, floor - h * .74, 18, h * .74, 'sz-door') +
    rect(x + w * .62, floor - h * .7, 20, 14, 'sz-glass') + path(`M${x - 8} ${floor - h}L${x + w / 2} ${floor - h - 26}L${x + w + 8} ${floor - h}z`, 'sz-roofc');
  const bricks = (x, y, w, h) => {
    let s = rect(x, y, w, h, 'sz-brick');
    for (let j = 1; j * 8 < h; j++) s += path(`M${x} ${y + j * 8}h${w}`, 'sz-joint');
    for (let j = 0; j * 8 < h; j++) for (let i = x + (j % 2 ? 10 : 20); i < x + w; i += 20) s += path(`M${i} ${y + j * 8}v${Math.min(8, h - j * 8)}`, 'sz-joint');
    return s;
  };
  const bits = (cls, x, y, n, dx = 4, dy = 3, size = 5) => Array.from({ length: n }, (_, i) => rect(x + i * dx, y + (i % 3) * dy, size, size, cls, `rx="1" ${delay(i * .3)}`)).join('');
  const gusts = (ys, x = 6) => ys.map((y, i) => path(`M${x} ${y}h54`, 'sz-gust', delay(i * .22))).join('');
  const arrowDown = (x, y, i = 0) => path(`M${x} ${y}v16m-5-5l5 5 5-5`, 'sz-press', delay(i * .2));
  const ok = (x, y, i = .0) => `<g class="sz-badge" ${delay(i)}><circle class="sz-okc" cx="${x}" cy="${y}" r="11"/>${path(`M${x - 5} ${y}l3.5 4 6.5-7`, 'sz-sign')}</g>`;
  const no = (x, y, i = .0) => `<g class="sz-badge" ${delay(i)}><circle class="sz-noc" cx="${x}" cy="${y}" r="11"/>${path(`M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`, 'sz-sign')}</g>`;
  const frame = (body, calm) => `<svg class="sz${calm ? ' is-calm' : ''}" viewBox="${calm ? '40 20 240 150' : '0 0 320 180'}" aria-hidden="true">${body}</svg>`;

  /* ---------- Die Auswahlen ---------- */
  const PART = {
    // Fundament
    earth(calm, o) {
      const f = GROUND - 34, mound = path(`M82 ${GROUND}L100 ${f}H220L238 ${GROUND}z`, 'sz-earth');
      if (calm) return ground() + mound + house(110, f);
      const body = mound + house(110, f);
      if (o.vetiver) return ground() + body + PART.roots() + water() + mark() + ok(262, 60, 2.6);
      return ground() + `<g class="sz-sink">${body}</g>` + water() + path(`M92 138q16 2 12-14`, 'sz-bite') + path(`M228 138q-16 2-12-14`, 'sz-bite') +
        bits('sz-washr', 232, 122, 6) + bits('sz-washl', 66, 124, 5, 3) + mark() + no(262, 60, 2.6);
    },
    concrete(calm) {
      const f = GROUND - 7, body = rect(96, f, 128, 7, 'sz-concrete') + house(110, f, 100, 56);
      if (calm) return ground() + body;
      return ground() + body + water() + path('M128 140v-22m-5 6l5-6 5 6', 'sz-up') + path('M192 140v-22m-5 6l5-6 5 6', 'sz-up', delay(.5)) +
        mark() + text(160, 172, 'Wasser steht im Haus', 'sz-note', 'middle') + no(262, 60, 2.6);
    },
    brick(calm) {
      const f = GROUND - 50, body = rect(96, f - 3, 128, 3, 'sz-concrete') + bricks(100, f, 120, 50) + house(110, f - 3);
      if (calm) return ground() + body;
      return ground() + body + water() + mark() + text(160, 172, 'Boden fast auf Höhe des Wassers', 'sz-note', 'middle') + ok(262, 60, 2.6);
    },
    stilts(calm, o) {
      const f = GROUND - 34, posts = [112, 160, 208].map(x => path(`M${x} ${f}V${GROUND}`, 'sz-post')).join('');
      const deck = rect(98, f - 4, 124, 6, 'sz-wood');
      if (calm) return ground() + posts + deck + house(110, f - 4);
      if (o.holds) return ground() + posts + deck + house(110, f - 4) + water() + mark() + text(160, 172, 'Wasser fließt darunter durch', 'sz-note', 'middle') + ok(262, 60, 2.6);
      return ground() + `<g class="sz-tip">${deck}${house(110, f - 4)}</g>` + [160, 208].map(x => path(`M${x} ${f}V${GROUND}`, 'sz-post')).join('') +
        path(`M112 ${f}V${GROUND}`, 'sz-post sz-vanish') + path(`M112 ${f}l-9 17 9 17`, 'sz-post sz-appear') + water() +
        `<g class="sz-log">${rect(30, 126, 44, 10, 'sz-wood', 'rx="5"')}</g>` + mark() + no(262, 60, 2.6);
    },
    // Wand (Ausschnitt: Wasser kommt von links)
    mud(calm) {
      const wall = rect(136, 34, 52, 116, 'sz-mud');
      if (calm) return ground() + wall + path('M136 66h52M136 98h52M136 126h52', 'sz-joint');
      return ground() + `<g class="sz-slump">${wall}${rect(136, 66, 52, 84, 'sz-soak')}${path('M170 34l-10 28 12 18-14 24 8 20', 'sz-crack')}</g>` +
        water() + bits('sz-fall', 186, 70, 5, 7, 12, 9) + [150, 172].map((x, i) => path(`M${x} 112V72m-4 5l4-5 4 5`, 'sz-up', delay(i * .6))).join('') +
        mark() + text(200, 62, 'zieht sich', 'sz-note') + text(200, 76, 'hoch', 'sz-note') + no(262, 120, 2.6);
    },
    tin(calm) {
      const sheet = rect(150, 34, 20, 116, 'sz-tin') + [155, 160, 165].map(x => path(`M${x} 34v116`, 'sz-rib')).join('');
      const posts = rect(170, 34, 8, 116, 'sz-wood');
      if (calm) return ground() + posts + sheet;
      return ground() + posts + sheet + path('M150 92q16 14 0 30', 'sz-dent sz-appear') + water() +
        `<g class="sz-log">${rect(70, 102, 58, 12, 'sz-wood', 'rx="6"')}</g>` + bits('sz-dropbit', 182, 126, 3, 8, 6, 4) +
        mark() + text(188, 70, 'Delle', 'sz-note') + `<circle class="sz-ping" cx="156" cy="107" r="12"/>`;
    },
    brickwall(calm) {
      const wall = bricks(138, 34, 46, 116) + rect(134, 34, 5, 116, 'sz-plaster');
      if (calm) return ground() + wall;
      return ground() + wall + water() + `<g class="sz-peel">${rect(134, 96, 5, 34, 'sz-plaster')}</g>` + bits('sz-fall', 120, 100, 3, 4, 12, 6) +
        mark() + text(192, 70, 'Ziegel behalten', 'sz-note') + text(192, 84, 'ihre Form', 'sz-note') + ok(262, 120, 2.6);
    },
    ferro(calm) {
      let mesh = '';
      for (let x = 148; x < 174; x += 8) mesh += path(`M${x} 34v116`, 'sz-wire');
      for (let y = 42; y < 150; y += 10) mesh += path(`M144 ${y}h32`, 'sz-wire');
      const wall = rect(144, 34, 32, 116, 'sz-concrete') + mesh;
      if (calm) return ground() + wall;
      return ground() + wall + water() + [0, 1, 2].map(i => path('M96 100q24-30 46 0', 'sz-hit', delay(i * .5))).join('') +
        mark() + text(188, 62, 'Gitter im Mörtel:', 'sz-note') + text(188, 76, 'dicht, reißt kaum', 'sz-note') + ok(262, 120, 2.6);
    },
    // Dach
    tinhip(calm) {
      const body = rect(100, 90, 120, 60, 'sz-house') + path('M86 90L128 50H192L234 90z', 'sz-tin') + path('M128 50L118 90M160 50v40M192 50l10 40', 'sz-rib');
      if (calm) return ground() + body;
      return ground() + body + gusts([42, 60, 78]) + path('M60 62q60-44 200-8', 'sz-gust') + ok(274, 44, 1.6);
    },
    thatch(calm) {
      const body = rect(100, 92, 120, 58, 'sz-house') + path('M84 94L160 36L236 94z', 'sz-thatch') + [110, 130, 150, 170, 190].map(x => path(`M${x} 90l${(160 - x) * .4}-24`, 'sz-straw')).join('');
      if (calm) return ground() + body;
      return ground() + body + path('M168 44l22 17-16 5z', 'sz-hole sz-appear') + gusts([40, 58, 76]) + bits('sz-flyaway', 172, 50, 7, 5, 7, 6).replace(/sz-flyaway/g, 'sz-flyaway sz-straws') + no(274, 110, 2);
    },
    tilegable(calm, o) {
      let tiles = '';
      for (let j = 0; j < 4; j++) tiles += path(`M${96 + j * 16} ${88 - j * 12}H${224 - j * 16}`, 'sz-joint');
      const body = rect(100, 92, 120, 58, o.weak ? 'sz-mud' : 'sz-house') + path('M84 94L160 38L236 94z', 'sz-tile') + tiles;
      if (calm) return ground() + body;
      return ground() + body + gusts([40, 58, 76]) + bits('sz-flyaway', 176, 52, 5, 8, 9, 9).replace(/sz-flyaway/g, 'sz-flyaway sz-tiles') +
        [128, 160, 192].map((x, i) => arrowDown(x, 98, i)).join('') + text(160, 172, 'schwer: rund 40 kg pro m²', 'sz-note', 'middle') + no(274, 110, 2);
    },
    concreteflat(calm, o) {
      const slab = rect(86, 68, 148, 18, 'sz-concrete');
      const wallCls = o.weak ? 'sz-mud' : 'sz-brick';
      const walls = o.weak ? rect(100, 86, 14, 64, wallCls) + rect(206, 86, 14, 64, wallCls) : bricks(100, 86, 16, 64) + bricks(204, 86, 16, 64);
      if (calm) return ground() + walls + slab;
      const press = [124, 160, 196].map((x, i) => arrowDown(x, 40, i)).join('') + text(160, 30, 'rund 300 kg pro m²', 'sz-note', 'middle');
      if (!o.weak) return ground() + walls + slab + press + gusts([66, 82], 2) + ok(266, 110, 1.4);
      return ground() + `<g class="sz-crush">${slab}</g><g class="sz-buckle">${walls}</g>` + press + path('M104 96l8 14-8 12 8 16M212 100l-8 12 8 14-6 14', 'sz-crack') + no(266, 110, 2);
    },
    // Dach, dem die Wände wegbrechen
    fallen() {
      return ground() + `<g class="sz-buckle">${rect(100, 92, 16, 58, 'sz-mud')}${rect(204, 92, 16, 58, 'sz-mud')}</g>` +
        `<g class="sz-crush">${path('M84 94L160 44L236 94z', 'sz-roofc')}</g>` + path('M106 100l8 14-8 12 6 14M214 102l-8 12 8 14-6 14', 'sz-crack') +
        text(160, 24, 'Ohne tragende Wände fällt das Dach', 'sz-note', 'middle') + no(274, 110, 2);
    },
    // Besonderheit
    platform(calm) {
      const top = 80, mound = path(`M56 ${GROUND}L96 ${top}H224L264 ${GROUND}z`, 'sz-earth');
      if (calm) return ground() + mound + house(116, top, 88, 34);
      return ground() + mound + house(116, top, 88, 34) + water() + bits('sz-washr', 250, 128, 4) + bits('sz-washl', 62, 130, 4, 3) +
        mark() + text(160, 172, 'Haus steht über dem Wasser', 'sz-note', 'middle') + ok(274, 40, 2);
    },
    well(calm) {
      const base = rect(212, 106, 56, 44, 'sz-concrete'), pump = path('M236 106V76h14v10', 'sz-pump') + path('M236 80l-16-6', 'sz-pump');
      const body = house(70, GROUND - 7, 90, 44);
      if (calm) return ground() + body + base + pump;
      return ground() + body + water() + base + pump + path('M250 90q6 8 0 11q-6-3 0-11z', 'sz-clean') + mark() + ok(240, 52, 2) + no(115, 40, 2.6) +
        text(240, 172, 'Wasser sauber', 'sz-note', 'middle') + text(115, 172, 'Haus ungeschützt', 'sz-note', 'middle');
    },
    roots() {
      const tuft = x => path(`M${x} ${GROUND - 6}l-6-22M${x} ${GROUND - 6}l1-27M${x} ${GROUND - 6}l7-21`, 'sz-grass') +
        path(`M${x} ${GROUND - 4}q-3 14 1 28M${x} ${GROUND - 4}q7 10 5 24M${x} ${GROUND - 4}q-8 9-8 20`, 'sz-root');
      return [76, 90, 230, 244].map(tuft).join('');
    },
    vetiver(calm, o) {
      const f = GROUND - 34;
      const base = o.earth !== false ? path(`M82 ${GROUND}L100 ${f}H220L238 ${GROUND}z`, 'sz-earth') : bricks(100, f, 120, 34);
      if (calm) return ground() + base + house(110, f) + PART.roots();
      return ground() + base + house(110, f) + water() + PART.roots() + mark() + (o.earth !== false ? ok(262, 60, 2) : no(262, 60, 2)) +
        text(160, 20, o.earth !== false ? 'Wurzeln halten die Erde fest' : 'ohne Erdsockel hält die Hecke nichts', 'sz-note', 'middle');
    },
    frame(calm) {
      const posts = [104, 160, 216].map(x => path(`M${x} 66V142`, 'sz-post') + rect(x - 9, 140, 18, 10, 'sz-concrete')).join('');
      const braces = path('M104 66L160 138M160 66L104 138M160 66l56 72M216 66l-56 72', 'sz-brace');
      const roof = path('M90 68L160 34L230 68z', 'sz-roofc');
      if (calm) return ground() + posts + braces + roof;
      return ground() + `<g class="sz-sway">${posts}${braces}${roof}</g>` + water() + gusts([50, 72]) + mark() +
        text(160, 172, 'steifer, aber nicht trockener', 'sz-note', 'middle');
    },
  };

  /* ---------- Gut zu wissen: je Bauteil zwei Grundregeln ---------- */
  const bar = (y, label, w, value, i) => text(8, y + 11, label, 'sz-note') + rect(96, y, 200, 14, 'sz-track', 'rx="4"') +
    rect(96, y, w, 14, 'sz-bar', `rx="4" ${delay(i * .25)}`) + text(102 + w, y + 11, value, 'sz-label');
  const IDEA = {
    height: () => ground() + rect(40, 143, 76, 7, 'sz-concrete') + house(48, 143, 60, 34) + bricks(204, 94, 76, 56) + house(212, 94, 60, 34) + water() + mark() + no(78, 50, 2.4) + ok(242, 20, 2.4),
    material: () => ground() + `<g class="sz-melt">${path(`M52 ${GROUND}l12-70h48l12 70z`, 'sz-earth')}</g>` + bricks(202, 80, 62, 70) + water(112, false) + bits('sz-washr', 118, 120, 6) +
      text(88, 40, 'lose Erde', 'sz-label', 'middle') + text(233, 40, 'gebrannt + Mörtel', 'sz-label', 'middle') + no(88, 58, 2) + ok(233, 58, 2),
    soak: () => ground() + rect(60, 36, 52, 114, 'sz-mud') + rect(60, 68, 52, 82, 'sz-soak') + rect(208, 36, 52, 114, 'sz-concrete') + water(100, false) +
      [74, 98].map((x, i) => path(`M${x} 112V76m-4 5l4-5 4 5`, 'sz-up', delay(i * .5))).join('') + [0, 1, 2].map(i => path(`M196 ${104 + i * 12}q8-8 12 0`, 'sz-hit', delay(i * .4))).join('') +
      text(86, 26, 'saugt: wird weich', 'sz-label', 'middle') + text(234, 26, 'dicht: bleibt fest', 'sz-label', 'middle'),
    impact: () => ground() + rect(104, 36, 8, 114, 'sz-tin') + path('M104 88q14 12 0 26', 'sz-dent sz-appear') + rect(248, 36, 30, 114, 'sz-concrete') +
      [56, 70, 84, 98, 112, 126].map(y => path(`M248 ${y}h30`, 'sz-wire')).join('') + water(108, false) +
      `<g class="sz-log">${rect(30, 96, 46, 11, 'sz-wood', 'rx="5"')}</g><g class="sz-log">${rect(174, 96, 46, 11, 'sz-wood', 'rx="5"')}</g>` +
      text(108, 26, 'dünn: gibt nach', 'sz-label', 'middle') + text(262, 26, 'verstärkt: hält', 'sz-label', 'middle'),
    weight: () => bar(18, 'Beton', 168, '~300 kg', 0) + bar(56, 'Tonziegel', 24, '~40 kg', 1) + bar(94, 'Blech', 9, 'leicht', 2) + bar(132, 'Gras', 9, 'trocken leicht', 3) +
      text(160, 170, 'Gewicht pro m² Dach, liegt auf den Wänden', 'sz-label', 'middle'),
    wind: () => rect(112, 96, 96, 54, 'sz-house') + ground() + path('M96 98L160 54L224 98z', 'sz-roofc') + gusts([46, 66, 86], 4) +
      [132, 162, 192].map((x, i) => path(`M${x} 58V28m-5 6l5-6 5 6`, 'sz-up', delay(i * .3))).join('') + bits('sz-flyaway', 178, 58, 5, 7, 6, 8).replace(/sz-flyaway/g, 'sz-flyaway sz-tiles') +
      text(160, 18, 'Der Sturm saugt am Dach', 'sz-label', 'middle') + text(160, 172, 'Lose Teile fliegen zuerst', 'sz-note', 'middle'),
    lift: () => ground() + house(36, GROUND, 70, 40) + path(`M178 ${GROUND}L204 78H284L310 ${GROUND}z`, 'sz-earth') + house(214, 78, 60, 30) + water() + mark() +
      path('M150 140V80m-6 8l6-8 6 8', 'sz-up') + no(71, 40, 2.4) + ok(244, 18, 2.4),
    purpose: () => {
      const col = (x, t1, t2, art) => `<g>${rect(x, 20, 92, 110, 'sz-card', 'rx="8"')}${art}${text(x + 46, 148, t1, 'sz-note', 'middle')}${text(x + 46, 163, t2, 'sz-label', 'middle')}</g>`;
      return col(8, 'Boden', 'festhalten', path('M54 74l-10-30M54 74v-36M54 74l11-29', 'sz-grass') + path('M54 76q-6 22 0 46M54 76q12 16 9 40M54 76q-13 14-13 32', 'sz-root')) +
        col(114, 'Gerüst', 'versteifen', path('M134 44v70M186 44v70M134 44h52M134 114h52', 'sz-post') + path('M134 44l52 70M186 44l-52 70', 'sz-brace')) +
        col(220, 'Trinkwasser', 'sauber halten', rect(238, 90, 56, 28, 'sz-concrete') + path('M262 90V58h16v12', 'sz-pump') + path('M278 76q8 11 0 15q-8-4 0-15z', 'sz-clean'));
    },
  };

  return {
    part: (id, opts = {}) => (PART[id] ? frame(PART[id](!!opts.calm, opts), opts.calm) : ''),
    idea: id => frame(IDEA[id](), false),
  };
})();

// Version 4: Auswertung nach der Simulation.
// Ablauf: Punkte werden aufgedeckt → „Was ist passiert?“ → je Bauteil Schaden ansehen, Grundregeln → Endfolie (simulation.js).
// Bilder kommen aus szenen.js; 3D-Fahrten und Schäden im weißen Raum steuert enterResult() in simulation.js.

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
    const av = ratings.availability || 0;
    const avWord = av >= 4 ? 'gut' : av >= 3 ? 'mittelmäßig' : 'nicht so gut';
    side.append(el('span', 'tag', 'Zusatzinfo · zählt nicht zur Punktzahl'), el('b', null, `${scaleName('availability')}: ${avWord}`),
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

const DONE_MS = 1600;                             // so lange steht der Satz, dann geht es von selbst weiter
const NEXT_UP = { wall: 'der Wand', roof: 'dem Dach', extra: 'der Besonderheit' };

// Seite u1..u3: die Nummer zählt das Bauteil, das gerade fertig ist. Nur ein Satz zum nächsten Teil, keine Knöpfe.
PAGE.between = {
  key: s => s.page,
  build(s) {
    const n = Number(s.page[1]), wrap = el('div', 'view between');
    wrap.append(el('h1', null, `Weiter geht’s mit ${NEXT_UP[STEPS[n].kind]}`));
    const timer = setTimeout(() => go(`t${n}`, { sub: 0 }), DONE_MS);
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

    // Nach „Gut zu wissen“ kommt kurz der Zwischensatz (u-Seite); nach dem letzten Teil geht es direkt zur Endfolie
    const nextPage = () => go(i + 1 < STEPS.length ? `u${i + 1}` : 'ergebnis');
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

};

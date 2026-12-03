// Version 4: bewegte Querschnitt-Bilder für Ergebnis, Erklärungen und Quiz (Bewegung in ergebnis.css, Klassen sz-…).
// Maßstab: Boden bei y = 150, 1 m Wasser = 56 px, also Flutstand bei y = 94.
// calm = true zeichnet nur das Bauteil ohne Wasser und Wirkung (für die Antworten im Quiz, damit nichts verraten wird).
'use strict';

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

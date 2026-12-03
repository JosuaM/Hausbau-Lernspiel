// Vorlage 4: Texte der Infotafel und die Querschnitte, die sich Teil für Teil aufbauen.
//   V4Bilder.info(id)             → { frage, genau, zahl, kurz }   (kurz = Beschreibung im linken Fenster)
//   V4Bilder.teile(id)            → [{ name, stoff }] in der Reihenfolge, in der gebaut wird
//   V4Bilder.zeichnung(id, start) → Element mit Zeichnung und Beschriftung; start = Sekunden bis zum Erscheinen
//
// Zeichenfläche 360 × 270. Links (bis x ≈ 214) steht das Bauteil, rechts die Beschriftung. Damit sich Boden und Bauteil klar
// unterscheiden, ist der gewachsene Boden grau-braun, flach und schraffiert, das Bauteil kräftig gefärbt und dunkel umrandet.
// Aussagen stammen aus daten.js, schnitte.js und RECHERCHE.md; die Texte sind Entwürfe.
'use strict';

const V4Bilder = (() => {
  const B = 360, H = 270;
  const INK = '#2a1e14';
  const TAKT = .6;             // Sekunden zwischen zwei Teilen

  /* ---------- Zeichen-Helfer ---------- */
  const r1 = v => Math.round(v * 10) / 10;
  const R = (x, y, w, h, fill, extra = '') => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${fill}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" ${extra}/>`;
  const P = (d, fill = 'none', stroke = INK, sw = 1.6, extra = '') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  // Balken von Punkt zu Punkt, mit dunklem Rand
  const BALKEN = (x1, y1, x2, y2, farbe, w) => P(`M${x1} ${y1}L${x2} ${y2}`, 'none', INK, w + 3) + P(`M${x1} ${y1}L${x2} ${y2}`, 'none', farbe, w);
  // Maßpfeil, senkrecht oder waagerecht
  const MASS = (x1, y1, x2, y2) => {
    const senkrecht = x1 === x2;
    const enden = senkrecht ? `M${x1 - 6} ${y1}h12M${x2 - 6} ${y2}h12` : `M${x1} ${y1 - 6}v12M${x2} ${y2 - 6}v12`;
    const d = `M${x1} ${y1}L${x2} ${y2}${enden}`;
    return P(d, 'none', '#fff', 5) + P(d, 'none', INK, 1.8);
  };
  const wort = (x, y, text, anker = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anker}" font-size="10" font-weight="700" letter-spacing="1.4" fill="#fff" stroke="rgba(40,30,20,.55)" stroke-width="2.6" style="paint-order:stroke">${text}</text>`;
  // Einzelne Stücke eines Teils (Schichten, Büschel) erscheinen kurz nacheinander
  const stueck = (n, inhalt) => `<g class="v4-stueck" style="--n:${n}">${inhalt}</g>`;

  // Schräger Blick für Wände und Fundamente: die lange Seite steht vorn, die Tiefe läuft nach hinten rechts oben.
  // a und b sind Tiefen von 0 (vorn) bis 1 (hinten), x/y die linke obere Ecke der Vorderseite.
  const DX = 34, DY = -18;
  const FLAECHE = (pts, fill, sw = 1.4) => P('M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L') + 'Z', fill, INK, sw);
  const OBEN = (x, y, w, a, b, fill) => FLAECHE([[x + a * DX, y + a * DY], [x + w + a * DX, y + a * DY], [x + w + b * DX, y + b * DY], [x + b * DX, y + b * DY]], fill);
  const SEITE = (x, y, w, h, a, b, fill) => FLAECHE([[x + w + a * DX, y + a * DY], [x + w + b * DX, y + b * DY], [x + w + b * DX, y + h + b * DY], [x + w + a * DX, y + h + a * DY]], fill);
  // Maßpfeil in beliebiger Richtung (hier: in die Tiefe)
  const MASSS = (x1, y1, x2, y2) => {
    const l = Math.hypot(x2 - x1, y2 - y1), px = -(y2 - y1) / l * 6, py = (x2 - x1) / l * 6;
    const d = `M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}M${r1(x1 - px)} ${r1(y1 - py)}L${r1(x1 + px)} ${r1(y1 + py)}M${r1(x2 - px)} ${r1(y2 - py)}L${r1(x2 + px)} ${r1(y2 + py)}`;
    return P(d, 'none', '#fff', 5) + P(d, 'none', INK, 1.8);
  };

  const muster = u => `<defs>
    <linearGradient id="${u}himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3edf1"/><stop offset="1" stop-color="#f7f5ef"/></linearGradient>
    <pattern id="${u}boden" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#a79d92"/><rect width="2" height="9" fill="#978d82"/></pattern>
    <pattern id="${u}erde" width="22" height="18" patternUnits="userSpaceOnUse"><rect width="22" height="18" fill="#d58c43"/><circle cx="5" cy="5" r="1.5" fill="#a96526"/><circle cx="16" cy="12" r="1.2" fill="#f0b373"/><circle cx="10" cy="15" r="1" fill="#a96526"/></pattern>
    <pattern id="${u}ziegel" width="28" height="14" patternUnits="userSpaceOnUse"><rect width="28" height="14" fill="#f2e3cd"/><rect x="1" y="1" width="26" height="5.4" fill="#c2503a"/><rect x="-13" y="8" width="26" height="5.4" fill="#b14431"/><rect x="15" y="8" width="26" height="5.4" fill="#cb5c43"/></pattern>
    <pattern id="${u}beton" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#d3d8dc"/><circle cx="4" cy="5" r="1.4" fill="#919aa1"/><circle cx="13" cy="11" r="1.8" fill="#a9b1b7"/><circle cx="8" cy="15" r="1" fill="#919aa1"/></pattern>
    <pattern id="${u}splitt" width="20" height="12" patternUnits="userSpaceOnUse"><rect width="20" height="12" fill="#e4dbcd"/><path d="M2 3l5-1 2 4-5 2zM12 6l5-1 1 4-4 1zM10 0h4l-1 3z" fill="#bd563c"/></pattern>
    <pattern id="${u}holz" width="46" height="9" patternUnits="userSpaceOnUse"><rect width="46" height="9" fill="#b9773a"/><path d="M0 3q12-2 23 0t23 0M0 7q12 2 23 0t23 0" fill="none" stroke="#8a5222" stroke-width=".9"/></pattern>
    <pattern id="${u}netz" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#eef1f2"/><path d="M0 .8h9M.8 0v9" stroke="#3f4c57" stroke-width="1.5"/></pattern>
    <pattern id="${u}moertel" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#c3c9c2"/><circle cx="3" cy="4" r="1" fill="#99a198"/><circle cx="10" cy="11" r="1" fill="#e0e4de"/></pattern>
    <pattern id="${u}putz" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#f1e6cc"/><circle cx="4" cy="3" r="1" fill="#cdbd99"/><circle cx="11" cy="10" r="1.1" fill="#cdbd99"/></pattern>
  </defs>`;

  // Gewachsener Boden: zurückhaltend, damit das Bauteil davor klar bleibt
  const grund = (u, y, schraeg) => (schraeg ? `<path d="M0 ${y + DY}H${B}V${y}H0Z" fill="#c2b8aa" stroke="#5f554b" stroke-width="1.4"/>` : '') + `<rect x="0" y="${y}" width="${B}" height="${H - y}" fill="url(#${u}boden)"/><path d="M0 ${y}H${B}" stroke="#5f554b" stroke-width="2.6"/>${wort(8, H - 8, 'BODEN', 'start')}`;
  // Wände unter einem Dach: nur angedeutet, sie gehören nicht zum gewählten Bauteil
  const waende = u => `<g opacity=".38">${R(40, 178, 18, 62, '#8d877f')}${R(162, 178, 18, 62, '#8d877f')}</g>`;

  const T = (name, stoff, x, y, bild) => ({ name, stoff, at: [x, y], bild });
  const BAMBUS = '#cdb54a', HOLZ = '#b9773a';

  /* ---------- Die 16 Bauteile: boden = Höhe der Bodenlinie, teile in Baureihenfolge ---------- */
  const BAU = {
    earth: { boden: 205, schraeg: true, teile: u => [
      T('Gestampfte Schichten', 'Erde oder sandiger Lehm, von vor Ort', 140, 186,
        [0, 1, 2, 3].map(i => { const y = 205 - (i + 1) * 17; return stueck(i, SEITE(14, y, 148, 17, 0, 1, i % 2 ? '#9a5b27' : '#ab652d') + R(14, y, 148, 17, i % 2 ? '#c4772f' : `url(#${u}erde)`)); }).join('')),
      T('Lehmschicht', 'oben glatt darüber gestrichen', 120, 133, OBEN(14, 130, 148, 0, 1, '#a8663a') + SEITE(14, 130, 148, 7, 0, 1, '#6e3f1f') + R(14, 130, 148, 7, '#8c5128')),
      T('Höhe', 'etwa 45 bis 75 cm', 207, 168, MASS(207, 130, 207, 205)),
    ] },
    concrete: { boden: 150, schraeg: true, teile: u => [
      T('Verdichteter Boden', 'festgestampft als Untergrund', 140, 219, R(14, 206, 148, 26, '#8e6038') + P([26, 50, 74, 98, 122, 146].map(x => `M${x} 214v8`).join(''), 'none', '#5d3b1f', 2)),
      T('Unterlage', 'Ziegelsplitt: zerschlagene Ziegel', 120, 193, R(14, 180, 148, 26, `url(#${u}splitt)`)),
      T('Betonplatte', 'Beton, 10 bis 15 cm dick, ebenerdig', 150, 165, OBEN(14, 150, 148, 0, 1, '#e6eaed') + R(14, 150, 148, 30, `url(#${u}beton)`)),
    ] },
    brick: { boden: 188, schraeg: true, teile: u => {
      const q = .7, yb = 112 + q * DY, s = (yb - 104) / DY, xk = 136 + s * DX;
      return [
        T('Betonpfeiler', 'Beton und Stahl, tief verankert', 150, 232, [18, 140].map(x => R(x, 170, 18, 74, `url(#${u}beton)`) + P(`M${x + 6} 176V240M${x + 12} 176V240`, 'none', '#5b4a42', 1.4)).join('')),
        T('Ziegelwände', 'gebrannte Ziegel mit Mörtel', 150, 120,
          OBEN(14, 104, 148, q, 1, '#b14431') + FLAECHE([[40 + q * DX, 104 + q * DY], [136 + q * DX, 104 + q * DY], [136 + q * DX, yb], [40 + q * DX, yb]], `url(#${u}ziegel)`) +
          SEITE(14, 104, 26, 76, 0, 1, '#a8402e') + OBEN(14, 104, 26, 0, 1, '#b14431') + R(14, 104, 26, 84, `url(#${u}ziegel)`) +
          SEITE(136, 104, 26, 84, 0, 1, '#a8402e') + OBEN(136, 104, 26, 0, 1, '#b14431') + R(136, 104, 26, 84, `url(#${u}ziegel)`)),
        T('Füllung', 'Erde von vor Ort', 90, 150, FLAECHE([[40, 112], [136, 112], [136, 104], [xk, yb], [40 + q * DX, yb]], '#c4772f') + R(40, 112, 96, 76, `url(#${u}erde)`)),
      ];
    } },
    stilts: { boden: 200, schraeg: true, teile: u => {
      const cx = [28, 68, 108, 148];
      return [
        T('Betonfüße', 'tragen die Stelzen im Boden', 150, 210, cx.map((x, i) => stueck(i, R(x - 13, 190, 26, 36, `url(#${u}beton)`))).join('')),
        T('Bambusstelzen', 'in Borsalz getränkt, etwa 60 cm', 108, 152,
          cx.map((x, i) => stueck(i, R(x + 29 - 6, 97, 12, 88, '#a8943a'))).join('') +
          cx.map((x, i) => stueck(i, R(x - 7, 112, 14, 88, BAMBUS) + P(`M${x - 7} 138h14M${x - 7} 165h14`, 'none', '#6d5c17', 3) + P(`M${x - 3} 115v82`, 'none', '#ecdc8c', 2))).join('')),
        T('Plattform', 'Koroi-Holz aus der Region', 100, 102, OBEN(14, 92, 148, 0, 1, '#d6a066') + SEITE(14, 92, 148, 20, 0, 1, '#8f5a28') + R(14, 92, 148, 20, `url(#${u}holz)`) + P('M54 92v20M94 92v20M134 92v20', 'none', INK, 1.2)),
      ];
    } },

    mud: { boden: 225, schraeg: true, teile: u => [
      T('Lehmschichten', 'Erde und Lehm, nacheinander verdichtet', 150, 150,
        [0, 1, 2, 3].map(i => { const y = 207 - (i + 1) * 21.5; return stueck(i, (i === 3 ? OBEN(14, y, 156, 0, 1, '#e2a35e') : '') + SEITE(14, y, 156, 21.5, 0, 1, i % 2 ? '#9a5b27' : '#ab652d') + R(14, y, 156, 21.5, i % 2 ? '#bc7436' : '#d08a47')); }).join('')),
      T('Stroh', 'untergemischt, hält den Lehm zusammen', 60, 180, P([...Array(26)].map((_, k) => `M${24 + (k * 53) % 130} ${128 + (k * 31) % 72}l${9 + (k % 3) * 3} ${k % 2 ? 3 : -3}`).join(''), 'none', '#f6d76a', 2.6)),
      T('Wandfuß', 'steht direkt auf dem Boden', 150, 216, SEITE(14, 207, 156, 18, 0, 1, '#6e3f1f') + R(14, 207, 156, 18, '#8a512a')),
    ] },
    tin: { boden: 225, schraeg: true, teile: u => [
      T('Rahmen', 'Holz oder Bambus', 27, 185,
        OBEN(14, 113, 156, 0, .3, '#c48847') + SEITE(14, 113, 156, 112, 0, .3, '#8a5222') +
        [130, 164, 205].map(y => R(14, y, 156, 8, HOLZ)).join('') + [14, 40, 92, 150].map(x => R(x, 113, 10, 112, `url(#${u}holz)`)).join('')),
      T('Wellblech', 'verzinkte Stahlbleche', 140, 122,
        OBEN(66, 110, 104, 0, .12, '#dde6ec') + SEITE(14, 110, 156, 115, 0, .12, '#7d8d99') +
        [0, 1, 2, 3, 4, 5, 6, 7].map(i => stueck(i, R(66 + i * 13, 110, 13, 115, i % 2 ? '#8fa0ad' : '#c9d5de'))).join('')),
      T('Nägel', 'halten das Blech am Rahmen', 150, 169, [134, 168, 209].map(y => [0, 2, 4, 6].map(i => `<circle cx="${72.5 + i * 13}" cy="${y}" r="2.8" fill="#f3f5f6" stroke="${INK}" stroke-width="1.3"/>`).join('')).join('')),
    ] },
    brickwall: { boden: 225, schraeg: true, teile: u => [
      T('Ziegel', 'gebrannt, mit Zementmörtel gemauert', 40, 160, SEITE(14, 125, 156, 100, 0, 1, '#a8402e') + OBEN(14, 125, 156, 0, 1, '#b14431') + R(14, 125, 156, 100, `url(#${u}ziegel)`)),
      T('Innenputz', 'Zementputz auf der Innenseite', 199, 160, OBEN(14, 125, 156, .72, 1, '#f1e6cc') + SEITE(14, 125, 156, 100, .72, 1, '#d8c9a4')),
      T('Außenputz', 'Zementputz auf der Außenseite', 130, 185, OBEN(14, 125, 156, 0, .28, '#f1e6cc') + SEITE(14, 125, 156, 100, 0, .28, '#d8c9a4') + FLAECHE([[170, 125], [74, 125], [66, 140], [80, 156], [68, 172], [82, 190], [72, 206], [78, 225], [170, 225]], `url(#${u}putz)`, 1.6)),
    ] },
    ferro: { boden: 225, schraeg: true, teile: u => [
      T('Drahtgitter', 'engmaschig, in mehreren Lagen', 36, 170, OBEN(14, 125, 156, .22, .44, `url(#${u}netz)`) + SEITE(14, 125, 156, 100, .22, .44, `url(#${u}netz)`) + R(14, 125, 156, 100, `url(#${u}netz)`)),
      T('Mörtel', 'Zement und Sand, in Schichten', 140, 190,
        OBEN(14, 125, 156, .44, .66, '#c3c9c2') + SEITE(14, 125, 156, 100, .44, .66, '#a9afa8') + OBEN(14, 125, 156, 0, .22, '#d6dbd5') + SEITE(14, 125, 156, 100, 0, .22, '#b4bab3') +
        FLAECHE([[170, 125], [74, 125], [66, 140], [80, 156], [68, 172], [82, 190], [72, 206], [78, 225], [170, 225]], `url(#${u}moertel)`, 1.6)),
      T('Dünne Wand', 'nur wenige Zentimeter dick', 161, 119, MASSS(150, 125, 150 + .66 * DX, 125 + .66 * DY)),
    ] },

    tinhip: { boden: 240, teile: u => [
      T('Mittelpfosten', 'trägt den First', 112, 146, R(26, 170, 168, 11, `url(#${u}holz)`) + R(104, 76, 12, 94, `url(#${u}holz)`)),
      T('Sparren und Latten', 'Holz oder Bambus', 168, 147, BALKEN(24, 177, 110, 76, HOLZ, 8) + BALKEN(196, 177, 110, 76, HOLZ, 8) + [[46, 151], [67, 126], [88, 101], [132, 101], [153, 126], [174, 151]].map(([x, y]) => R(x - 4, y - 4, 8, 8, '#8a5222')).join('')),
      T('Wellblech', 'verzinkt, nach vier Seiten geneigt', 150, 104, [[18, 168, 110, 60], [110, 60, 202, 168]].map(([a, b, c, d]) => { const dx = c - a, dy = d - b, n = 26; let weg = ''; for (let i = 0; i <= n; i++) { const t = i / n, o = Math.sin(t * 11 * Math.PI) * 2.6, l = Math.hypot(dx, dy); weg += `${i ? 'L' : 'M'}${r1(a + dx * t - dy / l * o)} ${r1(b + dy * t + dx / l * o)}`; } return P(weg, 'none', INK, 9) + P(weg, 'none', '#b9c8d3', 6); }).join('')),
    ] },
    concreteflat: { boden: 240, teile: u => [
      T('Mauerwerk', 'stabile Wände aus Ziegeln', 174, 188, R(34, 130, 28, 110, `url(#${u}ziegel)`) + R(160, 130, 28, 110, `url(#${u}ziegel)`)),
      T('Bewehrungsstahl', 'Stahlstäbe im Beton', 182, 108, [108, 120].map(y => BALKEN(28, y, 196, y, '#a8583a', 3.5)).join('') + P([44, 68, 92, 116, 140, 164, 184].map(x => `M${x} 104v20`).join(''), 'none', '#7a3e2a', 2)),
      T('Betondecke', '10 bis 12 cm dick', 74, 100, P('M20 94H142L132 106L146 116L134 130H20Z', `url(#${u}beton)`)),
    ] },
    tilegable: { boden: 240, teile: u => [
      T('Holzgerüst', 'muss das schwere Dach tragen', 130, 177, R(30, 171, 160, 11, `url(#${u}holz)`) + R(104, 80, 12, 91, `url(#${u}holz)`) + BALKEN(28, 178, 110, 76, HOLZ, 8) + BALKEN(192, 178, 110, 76, HOLZ, 8)),
      T('Dachlatten', 'jeder Ziegel hängt an ihnen', 175, 142, [[0, 1], [1, -1]].map(([, s]) => [0, 1, 2, 3, 4].map(i => R(110 + s * (13 + i * 16) - 4 + s * 5, 71 + i * 20, 8, 8, '#7d481d')).join('')).join('')),
      T('Tonziegel', 'gebrannt, überlappend verlegt', 142, 82,
        [-1, 1].map(s => { let out = ''; const n = s < 0 ? 7 : 4; for (let i = n - 1; i >= 0; i--) { const t = (i + .5) / 7, x = 110 + s * (t * 92 + 7), y = 62 + t * 111; out += stueck(i, `<rect x="${r1(x - 13)}" y="${r1(y - 4.5)}" width="26" height="9" rx="2" transform="rotate(${s * 50} ${r1(x)} ${r1(y)})" fill="${i % 2 ? '#cf5530' : '#e2693d'}" stroke="${INK}" stroke-width="1.4"/>`); } return out; }).join('')),
    ] },
    thatch: { boden: 240, teile: u => [
      T('Bambusgerüst', 'trägt das Gras', 130, 176, BALKEN(34, 176, 186, 176, BAMBUS, 7) + BALKEN(30, 182, 110, 74, BAMBUS, 7) + BALKEN(190, 182, 110, 74, BAMBUS, 7) + BALKEN(110, 78, 110, 176, BAMBUS, 6)),
      T('Grasbündel', 'Stroh oder Gras, dicht gebunden', 154, 108,
        [-1, 1].map(s => [4, 3, 2, 1, 0].map(i => { const x = 110 + s * (12 + i * 20), y = 66 + i * 25; return stueck(4 - i, P(`M${x - s * 18} ${y - 12}Q${x + s * 4} ${y - 14} ${x + s * 18} ${y + 14}l${-s * 5} ${-3}l${-s * 2} 9l${-s * 6} -5l${-s * 4} 8l${-s * 4} -8Q${x - s * 12} ${y + 2} ${x - s * 18} ${y - 12}Z`, i % 2 ? '#e6bd4c' : '#d6a838')); }).join('')).join('')),
      T('First', 'oben mit einem Bündel geschlossen', 116, 54, '<ellipse cx="110" cy="57" rx="23" ry="11" fill="#c9972c" stroke="#2a1e14" stroke-width="1.6"/>' + P('M103 47v20M117 47v20', 'none', INK, 2)),
    ] },

    platform: { boden: 232, teile: u => [
      T('Aufgeschüttete Erde', 'Schicht für Schicht, 1,8 bis 2,1 m', 178, 204, [0, 1, 2, 3].map(i => { const y = 232 - (i + 1) * 20, a = 10 + i * 9.5, b = 212 - i * 9.5; return stueck(i, P(`M${a} ${y + 20}L${a + 9.5} ${y}H${b - 9.5}L${b} ${y + 20}Z`, i % 2 ? '#c4772f' : `url(#${u}erde)`)); }).join('')),
      T('Lehmdecke', 'macht die Oberfläche haltbarer', 162, 150, P('M47 156V148Q111 140 175 148V156Z', '#8c5128')),
      T('Dein Haus', 'steht mit Fundament obendrauf', 140, 112, R(74, 106, 74, 38, '#f1e6cc') + R(102, 122, 18, 22, '#7d481d') + P('M64 109L111 76L158 109Z', '#9fb0bc')),
      T('Flutstand', '1 m über dem Boden', 208, 190, P(`M0 192H26L10 232H0ZM196 192H${B}V232H212Z`, 'rgba(66,140,204,.45)', 'none', 0) + P(`M0 192H26M196 192H${B}`, 'none', '#2268a8', 2.4, 'stroke-dasharray="7 5"')),
    ] },
    well: { boden: 226, teile: u => [
      T('Betonplattform', 'liegt höher als der Flutstand', 188, 180, R(24, 166, 172, 60, `url(#${u}beton)`)),
      T('Handpumpe', 'Rohr bis ins Grundwasser', 160, 128, '<ellipse cx="152" cy="256" rx="40" ry="11" fill="#4f9bd4" stroke="#1d5f94" stroke-width="1.6"/>' + BALKEN(152, 166, 152, 254, '#8f9aa3', 5) + R(145, 114, 14, 52, '#2f7f6b') + P('M152 114V104L120 92', 'none', INK, 7) + P('M152 114V104L120 92', 'none', '#2f7f6b', 4) + P('M159 126h20v12', 'none', INK, 8) + P('M159 126h20v12', 'none', '#2f7f6b', 5)),
      T('Latrine', 'steht mit auf der Plattform', 62, 98, R(40, 100, 52, 66, '#d9b27a') + R(56, 122, 20, 44, '#7d481d') + P('M32 104L66 84L100 104Z', '#9fb0bc')),
      T('Flutstand', 'bis hierhin steigt das Wasser', 210, 196, R(196, 196, B - 196, 30, 'rgba(66,140,204,.45)', 'style="stroke:none"') + R(0, 196, 24, 30, 'rgba(66,140,204,.45)', 'style="stroke:none"') + P(`M0 196H${B}`, 'none', '#2268a8', 2.4, 'stroke-dasharray="7 5"')),
    ] },
    vetiver: { boden: 118, teile: u => [
      T('Wurzeln', 'halten den Boden fest', 156, 176, [38, 66, 94, 122, 150].map((x, i) => stueck(i, P([-18, -9, 0, 9, 18].map(d => `M${x + d * .35} 118Q${x + d * .5} 170 ${x + d} ${232 - Math.abs(d)}`).join(''), 'none', INK, 3.4) + P([-18, -9, 0, 9, 18].map(d => `M${x + d * .35} 118Q${x + d * .5} 170 ${x + d} ${232 - Math.abs(d)}`).join(''), 'none', '#f2e2b6', 2))).join('')),
      T('Vetivergras', 'dichte Hecke rund ums Haus', 162, 82, [38, 66, 94, 122, 150].map((x, i) => stueck(i, P([-24, -13, -3, 8, 19].map(d => `M${x + d * .2} 118Q${x + d * .3} 76 ${x + d} ${56 + Math.abs(d)}`).join(''), 'none', '#2f5b1c', 4.4) + P([-24, -13, -3, 8, 19].map(d => `M${x + d * .2} 118Q${x + d * .3} 76 ${x + d} ${56 + Math.abs(d)}`).join(''), 'none', '#7cbb43', 2.2))).join('')),
      T('Tiefe', 'Wurzeln bis etwa 3 m', 198, 224, MASS(198, 120, 198, 234)),
    ] },
    frame: { boden: 214, teile: u => [
      T('Betonfüße', 'der Pfosten hält länger', 184, 226, R(30, 202, 40, 38, `url(#${u}beton)`) + R(150, 202, 40, 38, `url(#${u}beton)`)),
      T('Pfosten', 'unten mit Bitumen gegen Fäulnis', 170, 182, [44, 164].map(x => R(x, 58, 14, 144, `url(#${u}holz)`) + R(x, 162, 14, 40, '#26211e')).join('') + R(32, 50, 158, 13, `url(#${u}holz)`)),
      T('Kreuzstreben', 'halten das Gerüst steif', 136, 92, BALKEN(54, 66, 166, 158, '#d3924e', 7) + BALKEN(166, 66, 54, 158, '#d3924e', 7)),
    ] },
  };

  /* ---------- Texte: Frage der Infotafel, kurze Erklärung im Pop-up, Satz neben dem Kreis ---------- */
  const INFO = {
    earth: ['Was ist ein gestampfter Erdsockel?', 'Die traditionelle Art, ein Haus höher zu stellen: Erde wird vor Ort abgegraben, Schicht für Schicht aufgetragen und festgestampft.', 'Kosten, grob geschätzt', 'Erde oder sandiger Lehm wird Schicht für Schicht festgestampft, bis ein 45 bis 75 cm hoher Sockel das Haus über den Boden hebt. Er ist die traditionelle Lösung und besteht fast nur aus Erde von vor Ort.'],
    concrete: ['Was ist eine ebenerdige Betonplatte?', 'Eine Platte, direkt auf Bodenhöhe gegossen. Gemischt wird sie aus Zement, Flusssand, Ziegelsplitt und Wasser.', 'Kosten, grob geschätzt', 'Eine 10 bis 15 cm dicke Platte aus Beton und Ziegelsplitt, die direkt auf Bodenhöhe gegossen wird. Sie ist eben und stabil, hebt das Haus aber nicht über das Wasser.'],
    brick: ['Was ist ein Ziegelsockel mit Betonpfeilern?', 'Ein etwa 90 cm hoher Sockel: außen gemauerte Ziegel, innen Erde. Tief verankerte Betonpfeiler geben ihm Halt.', 'Kosten, grob geschätzt', 'Ein etwa 90 cm hoher Sockel aus gemauerten Ziegelwänden, innen mit Erde gefüllt. Betonpfeiler, die tief im Boden stecken, geben ihm Halt.'],
    stilts: ['Was ist ein Pfahlbau?', 'Das Haus steht auf Bambusstelzen mit Füßen aus Beton. Darauf liegt eine Plattform aus heimischem Holz.', 'Kosten, grob geschätzt', 'Das Haus steht auf behandelten Bambusstelzen mit Betonfüßen, etwa 60 cm über dem Boden. Darauf liegt eine Plattform aus Koroi-Holz, und das Wasser kann darunter durchfließen.'],
    mud: ['Was ist eine Lehmwand?', 'Eine traditionelle Wand aus Erde und Lehm, teils mit Stroh vermischt. Sie ist günstig und braucht regelmäßige Pflege.', 'der Haushalte in Sirajganj bauen so', 'Erde und Lehm werden Schicht für Schicht aufgetragen und verdichtet, oft mit Stroh vermischt. Die Wand ist günstig und überall vor Ort zu bauen, braucht aber regelmäßige Pflege.'],
    tin: ['Was ist eine Wellblech-Wand?', 'Dünne, verzinkte Stahlbleche auf einem Gerüst. Die Wand ist leicht, schnell aufgebaut und lässt sich versetzen.', 'der Haushalte in Sirajganj bauen so', 'Verzinkte Stahlbleche sind auf einen Rahmen aus Holz oder Bambus genagelt. Die Wand ist leicht und schnell aufgebaut, heizt sich aber stark auf.'],
    brickwall: ['Was ist eine verputzte Ziegelwand?', 'Gebrannte Ziegel werden mit Zementmörtel gemauert und auf beiden Seiten verputzt. Die Wand ist robust und langlebig.', 'der Haushalte in Sirajganj (geschätzt)', 'Gebrannte Ziegel werden mit Zementmörtel gemauert und beidseitig verputzt. Die Wand ist robust und deutlich widerstandsfähiger als Lehm.'],
    ferro: ['Was ist eine Ferrocement-Wand?', 'Eine dünne Wand aus engmaschigem Drahtgitter, das vollständig in Mörtel aus Zement und Sand eingebettet ist.', 'der Haushalte (geschätzt)', 'Ein engmaschiges Metallgitter wird in mehrere Schichten Zement-Sand-Mörtel eingebettet. So entsteht eine Wand, die nur wenige Zentimeter dick ist.'],
    tinhip: ['Was ist ein Wellblech-Walmdach?', 'Ein Dach, das nach allen vier Seiten geneigt ist. Wellbleche liegen auf einem Gerüst aus Holz oder Bambus.', 'der Haushalte in Bangladesch (geschätzt)', 'Verzinkte Wellbleche liegen auf einem Gerüst aus Holz oder Bambus und fallen nach allen vier Seiten ab. Das Dach ist leicht, günstig und schnell gedeckt.'],
    concreteflat: ['Was ist ein Beton-Flachdach?', 'Eine flache Decke aus Stahlbeton. Sie ist sehr stark, aber auch sehr schwer und braucht stabile Wände.', 'der Haushalte: Zement, Beton oder Ziegel (geschätzt)', 'Eine flache, etwa 10 bis 12 cm dicke Decke aus Stahlbeton. Sie ist sehr stark, aber auch schwer und braucht deshalb stabile Wände.'],
    tilegable: ['Was ist ein Tonziegel-Satteldach?', 'Ein Dach mit zwei geneigten Seiten. Tonziegel liegen überlappend auf Latten, getragen von einem Holzgerüst.', 'der Haushalte: Zement, Beton oder Ziegel (geschätzt)', 'Gebrannte Tonziegel liegen überlappend auf Latten und fallen zu zwei Seiten ab. Ein Holzgerüst trägt das schwere Dach.'],
    thatch: ['Was ist ein Gras-Satteldach?', 'Gebündeltes Stroh oder Gras auf einem Gerüst aus Bambus. Es ist günstig und kühl, muss aber oft erneuert werden.', 'der Haushalte: Stroh oder Gras (geschätzt)', 'Dicht gebundenes Stroh oder Gras liegt auf einem Bambusgerüst und fällt zu zwei Seiten ab. Das Dach ist günstig und kühl, muss aber oft erneuert werden.'],
    platform: ['Was ist eine Erdplattform?', 'Die ganze Hausstelle wird mit Erde aufgeschüttet und mit Lehm abgedeckt. Darauf steht das Haus.', 'der befragten Haushalte wohnen erhöht', 'Die ganze Hausstelle wird 1,8 bis 2,1 m hoch mit Erde aufgeschüttet und oben mit Lehm abgedeckt. So steht das Haus über dem normalen Flutstand.'],
    well: ['Was ist ein erhöhter Brunnen mit Latrine?', 'Handpumpe und Latrine stehen auf einer Betonplattform über dem Flutstand. So bleibt das Trinkwasser sauber.', 'der Brunnen haben eine Plattform (grob)', 'Handpumpe und Latrine stehen auf einer Betonplattform, die höher liegt als der Flutstand. So bleibt das Trinkwasser auch bei Hochwasser sauber.'],
    vetiver: ['Was ist eine Bepflanzung mit Vetivergras?', 'Eine Hecke aus heimischem Gras rund um die Hausstelle. Ihre tiefen Wurzeln halten den Boden fest.', 'Keine Zahl zu Haushalten gefunden', 'Eine dichte Hecke aus Vetivergras umgibt die Hausstelle. Ihre Wurzeln reichen bis zu 3 m tief und halten den Boden fest.'],
    frame: ['Was ist ein verstärktes Tragwerk?', 'Schräge Streben halten das Gerüst steif. Die Pfosten bekommen einen Betonfuß und einen Anstrich gegen Fäulnis.', 'der Haushalte (Schätzwert, nicht belegt)', 'Kreuzstreben halten das Holzgerüst steif. Die Pfosten bekommen einen Betonfuß und einen Bitumenanstrich, damit sie nicht faulen.'],
  };

  const info = id => { const [frage, genau, zahl, kurz] = INFO[id] || ['Was ist das?', '', '', '']; return { frage, genau, zahl, kurz }; };
  const teile = id => (BAU[id] ? BAU[id].teile('x').map(({ name, stoff }) => ({ name, stoff })) : []);
  const dauer = id => teile(id).length * TAKT + .5;      // so lange baut sich die Zeichnung nach ihrem Erscheinen auf

  // Beschriftungen untereinander: möglichst auf Höhe ihres Punkts, aber mit Abstand, damit sich nichts überdeckt
  function hoehen(liste) {
    const oben = 34, unten = H - 34, abstand = Math.min(66, (unten - oben) / Math.max(1, liste.length - 1));
    const reihe = liste.map((t, i) => ({ i, y: Math.min(unten, Math.max(oben, t.at[1])) })).sort((a, b) => a.y - b.y);
    reihe.forEach((e, n) => { if (n) e.y = Math.max(e.y, reihe[n - 1].y + abstand); });
    for (let n = reihe.length - 1; n >= 0; n--) reihe[n].y = Math.min(reihe[n].y, n === reihe.length - 1 ? unten : reihe[n + 1].y - abstand);
    const out = []; reihe.forEach(e => { out[e.i] = e.y; });
    return out;
  }

  let nummer = 0;
  function zeichnung(id, start = 0) {
    const box = document.createElement('div'); box.className = 'v4-zeichnung';
    const bau = BAU[id]; if (!bau) return box;
    const u = `v4m${++nummer}-`, liste = bau.teile(u), ys = hoehen(liste);
    const wann = i => (start + .35 + i * TAKT).toFixed(2);
    const dach = /^(tinhip|concreteflat|tilegable|thatch)$/.test(id);
    const koerper = liste.map((t, i) => `<g class="v4-bauteil" style="--d:${wann(i)}s">${t.bild}</g>`).join('');
    const zeiger = liste.map((t, i) => {
      const [x, y] = t.at, weg = `M${x} ${y}L216 ${r1(ys[i])}H230`;
      return `<g class="v4-zeiger" style="--d:${(Number(wann(i)) + .18).toFixed(2)}s"><path class="halo" pathLength="1" d="${weg}"/><path pathLength="1" d="${weg}"/><circle cx="${x}" cy="${y}" r="4.2"/></g>`;
    }).join('');
    box.innerHTML = `<svg viewBox="0 0 ${B} ${H}" aria-hidden="true">${muster(u)}<rect width="${B}" height="${H}" fill="url(#${u}himmel)"/>${grund(u, bau.boden, bau.schraeg)}${dach ? waende(u) : ''}${koerper}${zeiger}</svg>`;
    liste.forEach((t, i) => {
      const schild = document.createElement('div'); schild.className = 'v4-schild';
      schild.style.top = `${ys[i] / H * 100}%`; schild.style.setProperty('--d', `${(Number(wann(i)) + .32).toFixed(2)}s`);
      const name = document.createElement('b'); name.textContent = t.name;
      const stoff = document.createElement('span'); stoff.textContent = t.stoff;
      schild.append(name, stoff); box.append(schild);
    });
    return box;
  }

  return { info, teile, dauer, zeichnung };
})();

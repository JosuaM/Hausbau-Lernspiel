// „Josua’s Varianten“, Vorlage 5: Stand nach der Teambesprechung. Weißes Glas, große einzelne Knöpfe unten, eine Infotafel
// (Überschrift, Strich, „Was ist …?“, „Wie ist es aufgebaut?“, Kreis und „Mehr Infos“), „Flut starten“ wird einmal angetippt.
// Was noch offen ist, lässt sich im Entwicklermenü umschalten (siehe WAHL unten); die Werte liegen als data-w-… am <html>.
// Aussehen in vorlage5.css, Querschnitte und Texte in vorlage5-bilder.js.
// Wird vor josua.js geladen; dessen Helfer werden erst beim Aufbau einer Seite benutzt.
'use strict';

(() => {
  const RAUS_MS = 320, REIN_MS = 480;            // Fahrt der Infotafel
  const FUELL_MS = 750;                          // so lange füllt sich nach dem Antippen der Kreis, dann kommt die Flut
  const DREHUNG = .45;                           // so weit dreht sich das Haus zur Tafel (Kamerawinkel)
  const pause = ms => new Promise(r => setTimeout(r, ms));

  // Die offenen Punkte zum Ausprobieren und Testen. „standard“ gilt, solange im Entwicklermenü nichts anderes gewählt ist.
  // gruppe = Abschnitt im Entwicklermenü; art: 'schalter' (an/aus), 'knoepfe', 'liste' (Dropdown) oder 'farbe'
  const AN_AUS = [['an', 'An'], ['aus', 'Aus']];
  const WAHL = [
    { key: 'seite', gruppe: 'info', art: 'knoepfe', titel: 'Seite', hilfe: 'Auf welcher Seite die Infotafel steht.', standard: 'rechts', optionen: [['links', 'Links'], ['rechts', 'Rechts']] },
    { key: 'form', gruppe: 'info', art: 'liste', titel: 'Form', hilfe: 'Wie die Infotafel im Bild liegt und wann sie erscheint.', standard: 'durch', optionen: [['durch', 'Von oben bis unten, erst nach der Auswahl'], ['immer', 'Von oben bis unten, immer sichtbar'], ['schwebend', 'Schwebender Kasten, erst nach der Auswahl']] },
    { key: 'drehung', gruppe: 'info', art: 'schalter', titel: 'Haus zum Text drehen', hilfe: 'Das Haus wendet sich der Infotafel zu.', standard: 'an', optionen: AN_AUS },
    { key: 'frage', gruppe: 'bedienung', art: 'liste', titel: 'Aufgabe über den Knöpfen', hilfe: 'Die Zeile wie „Wähle dein Fundament“.', standard: 'bleibt', optionen: [['bleibt', 'Immer sichtbar'], ['weg', 'Verschwindet nach der Auswahl']] },
    { key: 'stepper', gruppe: 'bedienung', art: 'schalter', titel: 'Stepper oben', hilfe: 'Zeigt Fundament, Wand, Dach, Besonderheit, Vorschau und wo man gerade ist.', standard: 'aus', optionen: AN_AUS },
    { key: 'zurueck', gruppe: 'bedienung', art: 'knoepfe', titel: 'Zurück-Knopf', hilfe: 'Kleiner Kreis oder so groß wie „Weiter“.', standard: 'rund', optionen: [['rund', 'Klein und rund'], ['gross', 'Groß']] },
    { key: 'farbe', gruppe: 'farben', art: 'farbe', titel: 'Markierung des angetippten Knopfs', hilfe: 'Farbe von Rahmen und Hintergrund der gewählten Variante.', standard: '#2f6fde', optionen: [['#2f6fde', 'Blau'], ['#1f7a8c', 'Petrol'], ['#3f8a5a', 'Grün'], ['#4b535d', 'Dunkelgrau (gefüllt)']] },
    { key: 'zeichen', gruppe: 'farben', art: 'liste', titel: 'Zeichen im Kreis hinter der Zahl', hilfe: 'Geldscheine bei Kosten, Haus bei Verbreitung.', standard: 'farbig', optionen: [['farbig', 'Farbig (Geld in Grün)'], ['grau', 'Zartes Grau'], ['aus', 'Ausgeblendet']] },
  ];
  const wahl = key => document.documentElement.getAttribute(`data-w-${key}`) || WAHL.find(w => w.key === key).standard;

  // Element erscheint „sekunden“ nach dem Einfügen
  const dann = (node, sekunden) => { node.classList.add('v5-auf'); node.style.setProperty('--d', `${sekunden}s`); return node; };

  // Erster Auftritt der Vorlage (Flächen fahren herein) oder Wechsel zwischen ihren Seiten (nur der Inhalt baut sich neu auf)
  const seite = extra => el('div', `view v5${extra}${document.querySelector('.view.v5') ? '' : ' is-erst'}`);

  // Zurück und Weiter sind Knöpfe der unteren Reihe
  function navFeld(cls, label, iconName, onTap) {
    const b = el('button', `v5-nav ${cls}`); b.type = 'button'; b.setAttribute('aria-label', label);
    const chip = el('span', 'v5-pfeil'); chip.append(icon(iconName));
    b.append(chip, el('span', 'v5-navtext', label));
    b.onclick = onTap;
    return b;
  }
  function leiste(zurueck, felder, weiter) {
    const nav = el('nav', 'v5-leiste'), mitte = el('div', 'v5-mitte');
    felder.forEach((f, i) => f.style.setProperty('--i', i));
    mitte.append(...felder); nav.append(zurueck, mitte, weiter);
    return nav;
  }
  function feld(option, name) {
    const b = el('button', 'v5-feld'); b.type = 'button';
    const pic = el('span', 'v5-icon'); pic.innerHTML = Varianten.iconSvg(option && option.id);
    b.append(pic, el('strong', null, name));
    return b;
  }

  // Stepper oben: die vier Bauschritte und die Vorschau. Frühere Schritte sind antippbar. Nur da, wenn eingeschaltet.
  // Die Klasse „v5-titel“ sorgt dafür, dass die Infoboxen der Vorschau darunter bleiben (marken.js).
  function stepper(jetzt) {
    if (wahl('stepper') !== 'an') return [];
    const nav = el('nav', 'v5-stepper v5-titel'); nav.setAttribute('aria-label', 'Schritte');
    [...STEPS.map(st => st.name), 'Vorschau'].forEach((name, i) => {
      const b = el('button', `v5-schritt${i < jetzt ? ' is-fertig' : i === jetzt ? ' is-jetzt' : ''}`); b.type = 'button';
      const punkt = el('span', 'v5-punkt'); if (i < jetzt) punkt.append(icon('check'));
      b.append(punkt, el('span', null, name));
      b.disabled = i >= jetzt;
      if (i === jetzt) b.setAttribute('aria-current', 'step');
      b.onclick = () => go(`b${i}`, { fromHaus: false });
      nav.append(b);
    });
    return [nav];
  }

  function ueberschrift(text) { const h = el('header', 'v5-ueber'); h.append(el('h2', null, text)); return h; }

  // Der Kreis: Kosten oder Verbreitung, daneben in einem Satz, was die Zahl bedeutet
  function kreis(option) {
    const entry = option.usage && option.usage.real;
    const zeile = el('div', 'v5-zahl'), ring = el('div', 'rb'); ring.innerHTML = ringSvg(entry ? entry.value : 0, entry);
    ring.style.setProperty('--len', String(RING_LEN));
    const num = el('span', 'num');
    num.append(el('b', entry && entry.label ? 'is-label' : null, !entry ? '–' : entry.label || `${fmt(entry.value)} %`));
    ring.append(num);
    zeile.append(ring, el('p', null, V5Bilder.info(option.id).zahl));
    return zeile;
  }

  // Inhalt der Infotafel, in der Reihenfolge, in der er erscheint
  function infoInhalt(option, mehrInfos) {
    const text = V5Bilder.info(option.id), BILD = 1.3, ende = BILD + .9;
    const was = el('section', 'v5-teil'); was.append(dann(el('h3', null, text.frage), .55), dann(el('p', null, text.kurz || option.info), .75));
    const wie = el('section', 'v5-teil v5-wie'); wie.append(dann(el('h3', null, 'Wie ist es aufgebaut?'), 1.1), dann(V5Bilder.zeichnung(option.id, BILD), BILD));
    const mehr = el('button', 'v5-mehr'); mehr.type = 'button'; mehr.append(el('span', null, 'Mehr Infos'), icon('plus')); mehr.onclick = mehrInfos;
    const fuss = el('footer', 'v5-fuss'), zahl = kreis(option);
    zahl.style.setProperty('--d', `${ende}s`);
    fuss.append(dann(zahl, ende), dann(mehr, ende + .25));
    return [dann(ueberschrift(option.text), .15), dann(el('div', 'v5-strich'), .35), was, wie, fuss];
  }

  // Tafel ohne Auswahl (nur bei „Durchgehend, immer da“)
  function leerInhalt(step) {
    const leer = el('div', 'v5-leer'); leer.append(icon('tap'), el('p', null, 'Tippe unten eine Variante an. Hier steht dann alles dazu.'));
    return [dann(ueberschrift(step.name), .15), dann(el('div', 'v5-strich'), .35), dann(leer, .55)];
  }

  function buildPage(s) {
    const i = Number(s.page[1]), step = STEPS[i], nav = navActions(s, i);
    const immer = wahl('form') === 'immer';
    const draussen = wahl('seite') === 'links' ? 'translateX(calc(-100% - 3rem))' : 'translateX(calc(100% + 3rem))';
    const DRINNEN = 'translateX(0px)';
    const wrap = seite('');
    const felder = step.options.map((o, j) => { const b = feld(o, o.text); b.onclick = () => chooseOption(i, j); return b; });
    const zurueck = navFeld('v5-zurueck', 'Zurück', 'back', nav.goBack);
    const weiter = navFeld('v5-weiter', nav.nextLabel, 'next', nav.goNext);
    const info = el('aside', 'v5-info');
    wrap.append(info, el('p', 'v5-frage', step.question), leiste(zurueck, felder, weiter), ...stepper(i));
    if (immer) { info.style.transform = DRINNEN; info.style.visibility = 'visible'; }

    /* ---- „Mehr Infos“: Nahansicht des Bauteils ---- */
    let nah = null;
    function oeffne(option) {
      if (nah) return;
      nah = Nahansicht.oeffne({ wrap, step, option, text: V5Bilder.info(option.id), teile: V5Bilder.teile(option.id), zahl: kreis(option), zu: () => { nah = null; } });
    }

    /* ---- Fahrt der Infotafel ---- */
    // „wunsch“ ist das zuletzt Angetippte, „drin“ das, was die Tafel gerade zeigt. Gewechselt wird nur außerhalb des Bildes.
    // Bei „immer da“ bleibt die Tafel stehen, nur ihr Inhalt wechselt.
    let wunsch = null, drin, faehrt = false, fahrt = null, bereit = false, beendet = false, startTimer = 0;
    async function fahre(nach, ms, easing) {
      const von = fahrt ? getComputedStyle(info).transform : (info.style.transform || draussen);
      if (fahrt) fahrt.cancel();
      const a = fahrt = info.animate([{ transform: von }, { transform: nach }], { duration: ms, easing, fill: 'forwards' });
      // Auf das echte Ende der Fahrt warten, nicht auf eine Uhr (die Frist greift nur, wenn gar keine Bilder gezeichnet werden)
      await Promise.race([a.finished.catch(() => {}), pause(ms + 4000)]);
      if (fahrt !== a) return false;        // von einer neueren Fahrt abgelöst
      info.style.transform = nach; a.cancel(); fahrt = null;
      return true;
    }
    async function raus() {
      info.classList.add('is-weg');         // was noch nicht erschienen ist, bleibt während der Fahrt stehen
      if (await fahre(draussen, RAUS_MS, 'cubic-bezier(.55, 0, .8, .45)')) info.style.visibility = 'hidden';
    }
    async function rein(option) {
      info.replaceChildren(...infoInhalt(option, () => oeffne(option)));
      info.classList.remove('is-weg'); info.style.visibility = 'visible';
      await fahre(DRINNEN, REIN_MS, 'cubic-bezier(.2, .75, .2, 1)');
    }
    async function wechsle() {
      if (!bereit) return;
      if (immer) {
        if (wunsch === drin) return;
        const o = drin = wunsch;
        info.replaceChildren(...(o ? infoInhalt(o, () => oeffne(o)) : leerInhalt(step)));
        return;
      }
      if (faehrt) return;
      faehrt = true;
      while (!beendet && wunsch && wunsch !== drin) {
        if (drin) { await raus(); drin = null; }
        else { drin = wunsch; await rein(drin); }
      }
      faehrt = false;
    }

    let erstesMal = true;
    return {
      nodes: [wrap],
      dispose() { beendet = true; clearTimeout(startTimer); if (nah) nah.weg(); },
      // Seitenwechsel: die Tafel fährt erst ganz hinaus, die Knopfreihe geht wieder auf die volle Breite
      leave() {
        if (!immer) wrap.classList.remove('is-offen');
        return Promise.all([!immer && info.style.visibility === 'visible' ? raus() : null, pause(220)]);
      },
      update(st) {
        const chosen = st.answers[i], option = chosen == null ? null : step.options[chosen];
        felder.forEach((b, j) => { b.classList.toggle('is-on', chosen === j); b.setAttribute('aria-pressed', chosen === j); });
        weiter.disabled = !option;
        wrap.classList.toggle('is-gewaehlt', !!option);
        wrap.classList.toggle('is-offen', immer || !!option);
        wunsch = option;
        if (erstesMal) {
          erstesMal = false;
          // War beim Öffnen schon etwas gewählt, kommt zuerst der Rest der Seite und dann die Tafel
          if (option && !immer) { startTimer = setTimeout(() => { bereit = true; wechsle(); }, wrap.classList.contains('is-erst') ? 1500 : 650); return; }
          bereit = true;
        }
        wechsle();
      },
    };
  }

  // „Flut starten“: einmal antippen, der Kreis füllt sich kurz mit Wasser, dann kommt die Flut
  function flutKnopf(fertig) {
    const b = navFeld('v5-weiter v5-flutknopf', 'Flut starten', 'drop', null);
    const wasser = el('span', 'v5-wasser');
    wasser.innerHTML = '<svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8q12.500-8 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V100H0z"/></svg>';
    b.firstChild.prepend(wasser);
    let uhr = 0, an = false;
    b.onclick = () => {
      if (an) return;
      an = true; b.classList.add('is-aktiv'); void b.offsetWidth; b.classList.add('is-voll');
      uhr = setTimeout(fertig, FUELL_MS);
    };
    return {
      node: b,
      zurueck() { an = false; clearTimeout(uhr); b.classList.remove('is-aktiv', 'is-voll'); },
      weg() { clearTimeout(uhr); },
    };
  }

  // Vorschau: unten nur „Zurück“ (links) und „Flut starten“ (Mitte). Das Gewählte steht in kleinen Boxen am Haus (marken.js);
  // Box oder Bauteil antippen = neu wählen. Nach dem Antippen von „Flut starten“ steigt die Flut hier im Bild.
  function sockel(cls, knopf) { const d = el('div', `v5-sockel ${cls}`); d.append(knopf); return d; }
  function housePage() {
    const wrap = seite(' v5-haus');
    let flutet = false;
    const zurueck = navFeld('v5-zurueck', 'Zurück', 'back', () => (flutet ? ebbe() : go(`b${STEPS.length - 1}`)));
    const flut = flutKnopf(() => {
      flutet = true; wrap.classList.add('is-flut');
      if (stage) { stage.setPartFx({ hover: null, hint: false }); stage.setFlood(true, true); }
    });
    function ebbe() {
      flutet = false; wrap.classList.remove('is-flut'); flut.zurueck();
      if (stage) stage.setFlood(false, false);
    }
    const marken = Hausmarken.erstelle('v5', i => { if (!flutet) go(`b${i}`, { fromHaus: true }); });
    wrap.append(marken.node, sockel('v5-links', zurueck), sockel('v5-mitte-unten', flut.node), ...stepper(STEPS.length));
    return { nodes: [wrap], dispose() { flut.weg(); marken.stop(); if (flutet && stage) stage.setFlood(false, false); } };
  }

  Varianten.vorlage({
    id: 'v5',
    name: 'Seitliche Infoleiste',
    info: 'Erster Stand nach der Teambesprechung: weißes Glas, eine Infoleiste an der Seite, große Felder für Zurück und Weiter.',
    fest: { bau: 'aufbau', sx: 'zeichnung', k: 0, focus: false, glanz: false },
    groessen: true,   // im Entwicklermenü: Größe der Knöpfe unten
    wahl: WAHL,
    // Mit offener Tafel rückt das Haus in die freie Fläche daneben und dreht sich auf Wunsch zum Text
    aim(stage, page, gewaehlt) {
      const root = document.documentElement, stil = getComputedStyle(root);
      const offen = /^b\d$/.test(page) && (gewaehlt || wahl('form') === 'immer');
      const richtung = wahl('seite') === 'links' ? 1 : -1;
      const tafel = parseFloat(stil.getPropertyValue('--v5-info')) * parseFloat(stil.fontSize) / innerWidth;
      stage.setShift(offen ? richtung * tafel * (wahl('form') === 'schwebend' ? .385 : .5) : 0, -.045, true);
      stage.cameraTo({ az: offen && wahl('drehung') === 'an' ? richtung * DREHUNG : .3 });
    },
    buildPage,
    housePage,
  });
})();

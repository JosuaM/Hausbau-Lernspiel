// „Josua’s Varianten“, Vorlage 6: Stand nach der Teambesprechung. Weißes Glas, große einzelne Knöpfe unten, eine Infotafel
// (Überschrift, Strich, „Was ist …?“, „Wie ist es aufgebaut?“, Kreis und „Mehr Infos“), „Flut starten“ wird einmal angetippt.
// Was noch offen ist, lässt sich im Entwicklermenü umschalten (siehe WAHL unten); die Werte liegen als data-w-… am <html>.
// Aussehen in vorlage5.css, Querschnitte und Texte in vorlage5-bilder.js.
// Wird vor josua.js geladen; dessen Helfer werden erst beim Aufbau einer Seite benutzt.
'use strict';

(() => {
  const RAUS_MS = 320, REIN_MS = 480;            // Fahrt der Infotafel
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
    { key: 'stepper', gruppe: 'bedienung', art: 'schalter', titel: 'Stepper oben', hilfe: 'Fünf Striche: wo man ist und wie viele Schritte noch kommen.', standard: 'an', optionen: AN_AUS },
    { key: 'farbe', gruppe: 'farben', art: 'farbe', titel: 'Markierung des angetippten Knopfs', hilfe: 'Farbe von Rahmen und Hintergrund der gewählten Variante.', standard: '#2f6fde', optionen: [['#2f6fde', 'Blau'], ['#1f7a8c', 'Petrol'], ['#3f8a5a', 'Grün'], ['#4b535d', 'Dunkelgrau (gefüllt)']] },
    { key: 'icons', gruppe: 'farben', art: 'schalter', titel: 'Symbole beim Antippen farbig', hilfe: 'Aus: Die Symbole bleiben auch nach dem Antippen einfarbig.', standard: 'an', optionen: AN_AUS },
    { key: 'zeichen', gruppe: 'farben', art: 'liste', titel: 'Zeichen im Kreis hinter der Zahl', hilfe: 'Geldscheine bei Kosten, Haus bei Verbreitung.', standard: 'farbig', optionen: [['farbig', 'Farbig (Geld in Grün)'], ['grau', 'Zartes Grau'], ['aus', 'Ausgeblendet']] },
  ];
  const wahl = key => document.documentElement.getAttribute(`data-w-${key}`) || WAHL.find(w => w.key === key).standard;

  // Element erscheint „sekunden“ nach dem Einfügen
  const dann = (node, sekunden) => { node.classList.add('v6-auf'); node.style.setProperty('--d', `${sekunden}s`); return node; };

  // Erster Auftritt der Vorlage (Flächen fahren herein) oder Wechsel zwischen ihren Seiten (nur der Inhalt baut sich neu auf)
  const seite = extra => el('div', `view v6${extra}${document.querySelector('.view.v6') ? '' : ' is-erst'}`);

  // Zurück und Weiter sind Knöpfe der unteren Reihe
  function navFeld(cls, label, iconName, onTap) {
    const b = el('button', `v6-nav ${cls}`); b.type = 'button'; b.setAttribute('aria-label', label);
    const chip = el('span', 'v6-pfeil'); chip.append(icon(iconName));
    b.append(chip, el('span', 'v6-navtext', label));
    b.onclick = onTap;
    return b;
  }
  function leiste(zurueck, felder, weiter) {
    const nav = el('nav', 'v6-leiste'), mitte = el('div', 'v6-mitte');
    felder.forEach((f, i) => f.style.setProperty('--i', i));
    mitte.append(...felder); nav.append(zurueck, mitte, weiter);
    return nav;
  }
  function feld(option, name) {
    const b = el('button', 'v6-feld'); b.type = 'button';
    const pic = el('span', 'v6-icon'); pic.innerHTML = Varianten.iconSvg(option && option.id);
    b.append(pic, el('strong', null, name));
    return b;
  }

  // Stepper oben in der Mitte: je ein Strich für die vier Bauschritte und die Vorschau, ohne Namen. Man sieht, wie viel noch kommt.
  // Zurückspringen: auf einen früheren Strich tippen. Nach vorne geht es nur über „Weiter“.
  // Die Klasse „v6-titel“ sorgt dafür, dass die Infoboxen der Vorschau darunter bleiben (marken.js).
  function stepper(jetzt) {
    if (wahl('stepper') !== 'an') return [];
    const nav = el('nav', 'v6-stepper v6-titel'); nav.setAttribute('aria-label', 'Schritte im Hausbau');
    [...STEPS.map(st => st.name), 'Vorschau'].forEach((name, i) => {
      const b = el('button', `v6-schritt${i < jetzt ? ' is-fertig' : i === jetzt ? ' is-jetzt' : ''}`); b.type = 'button';
      b.setAttribute('aria-label', `Schritt ${i + 1}: ${name}`);
      b.append(el('i'));
      b.disabled = i >= jetzt;
      if (i === jetzt) b.setAttribute('aria-current', 'step');
      b.onclick = () => go(`b${i}`, { fromHaus: false });
      nav.append(b);
    });
    return [nav];
  }

  function ueberschrift(text) { const h = el('header', 'v6-ueber'); h.append(el('h2', null, text)); return h; }

  // Der Kreis: Kosten oder Verbreitung, daneben in einem Satz, was die Zahl bedeutet
  function kreis(option) {
    const entry = option.usage && option.usage.real;
    const zeile = el('div', 'v6-zahl'), ring = el('div', 'rb'); ring.innerHTML = ringSvg(entry ? entry.value : 0, entry);
    ring.style.setProperty('--len', String(RING_LEN));
    const num = el('span', 'num');
    num.append(el('b', entry && entry.label ? 'is-label' : null, !entry ? '–' : entry.label || `${fmt(entry.value)} %`));
    ring.append(num);
    zeile.append(ring, el('p', null, V6Bilder.info(option.id).zahl));
    return zeile;
  }

  // Inhalt der Infotafel, in der Reihenfolge, in der er erscheint
  function infoInhalt(option, mehrInfos) {
    const text = V6Bilder.info(option.id), BILD = 1.3, ende = BILD + .9;
    const was = el('section', 'v6-teil'); was.append(dann(el('h3', null, text.frage), .55), dann(el('p', null, text.kurz || option.info), .75));
    const wie = el('section', 'v6-teil v6-wie'); wie.append(dann(el('h3', null, 'Wie ist es aufgebaut?'), 1.1), dann(V6Bilder.zeichnung(option.id, BILD), BILD));
    const mehr = el('button', 'v6-mehr'); mehr.type = 'button'; mehr.append(el('span', null, 'Mehr Infos'), icon('plus')); mehr.onclick = mehrInfos;
    const fuss = el('footer', 'v6-fuss'), zahl = kreis(option);
    zahl.style.setProperty('--d', `${ende}s`);
    fuss.append(dann(zahl, ende), dann(mehr, ende + .25));
    return [dann(ueberschrift(option.text), .15), dann(el('div', 'v6-strich'), .35), was, wie, fuss];
  }

  // Tafel ohne Auswahl (nur bei „Durchgehend, immer da“)
  function leerInhalt(step) {
    const leer = el('div', 'v6-leer'); leer.append(icon('tap'), el('p', null, 'Tippe unten eine Variante an. Hier steht dann alles dazu.'));
    return [dann(ueberschrift(step.name), .15), dann(el('div', 'v6-strich'), .35), dann(leer, .55)];
  }

  function buildPage(s) {
    const i = Number(s.page[1]), step = STEPS[i], nav = navActions(s, i);
    const immer = wahl('form') === 'immer';
    const draussen = wahl('seite') === 'links' ? 'translateX(calc(-100% - 3rem))' : 'translateX(calc(100% + 3rem))';
    const DRINNEN = 'translateX(0px)';
    const wrap = seite('');
    const felder = step.options.map((o, j) => { const b = feld(o, o.text); b.onclick = () => chooseOption(i, j); return b; });
    const zurueck = navFeld('v6-zurueck', 'Zurück', 'back', nav.goBack);
    const weiter = navFeld('v6-weiter', nav.nextLabel, 'next', nav.goNext);
    const info = el('aside', 'v6-info');
    const frage = el('p', 'v6-frage', step.question);
    wrap.append(info, frage, leiste(zurueck, felder, weiter), ...stepper(i));
    // War schon etwas gewählt, ist die Aufgabe bei „verschwindet“ von Anfang an weg und blitzt nicht kurz auf
    if (s.answers[i] != null) wrap.classList.add('is-gewaehlt');
    if (immer) { info.style.transform = DRINNEN; info.style.visibility = 'visible'; }

    /* ---- „Mehr Infos“: Nahansicht des Bauteils ---- */
    let nah = null;
    function oeffne(option) {
      if (nah) return;
      nah = Nahansicht.oeffne({ wrap, step, option, text: V6Bilder.info(option.id), teile: V6Bilder.teile(option.id), zahl: kreis(option), zu: () => { nah = null; } });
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
        // Beim Ausblenden bleibt die Aufgabe, wo sie ist: Sie soll nicht gleichzeitig mit den Knöpfen zur Seite rutschen
        if (option && wahl('frage') === 'weg' && !frage.style.left && frage.isConnected) frage.style.left = getComputedStyle(frage).left;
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

  // „Flut starten“: ein großer Knopf, einmal antippen
  function flutKnopf(fertig) {
    const b = navFeld('v6-flutknopf', 'Flut starten', 'drop', fertig);
    b.classList.remove('v6-nav');
    return b;
  }

  // Vorschau: unten nur „Zurück“ (links) und „Flut starten“ (Mitte). Das Gewählte steht in kleinen Boxen am Haus (marken.js);
  // Box oder Bauteil antippen = neu wählen. Nach dem Antippen von „Flut starten“ steigt die Flut hier im Bild.
  function sockel(cls, knopf) { const d = el('div', `v6-sockel ${cls}`); d.append(knopf); return d; }
  function housePage() {
    const wrap = seite(' v6-haus');
    let flutet = false;
    const zurueck = navFeld('v6-zurueck', 'Zurück', 'back', () => (flutet ? ebbe() : go(`b${STEPS.length - 1}`)));
    const flut = flutKnopf(() => {
      // Version 5 (alle Teile hintereinander): weiter zur Flut-Simulation, mit dem gebauten Haus
      if (window.Ablauf && Ablauf.on) { Ablauf.starteFlut(state.answers.slice()); return; }
      if (flutet) return;
      flutet = true; wrap.classList.add('is-flut');
      if (stage) { stage.setPartFx({ hover: null, hint: false }); stage.setFlood(true, true); }
    });
    function ebbe() {
      flutet = false; wrap.classList.remove('is-flut');
      if (stage) stage.setFlood(false, false);
    }
    const marken = Hausmarken.erstelle('v6', i => { if (!flutet) go(`b${i}`, { fromHaus: true }); });
    wrap.append(marken.node, sockel('v6-links', zurueck), sockel('v6-mitte-unten', flut), ...stepper(STEPS.length));
    return { nodes: [wrap], dispose() { marken.stop(); if (flutet && stage) stage.setFlood(false, false); } };
  }

  Varianten.vorlage({
    id: 'v6',
    name: 'Runde Pfeile und farbige Symbole',
    info: 'Aktueller Stand, auch in Version 5: Zurück und Weiter sind nur Kreise mit Wort darunter, angetippte Symbole werden farbig.',
    fest: { bau: 'aufbau', sx: 'zeichnung', k: 0, focus: false, glanz: false },
    groessen: true,   // im Entwicklermenü: Größe der Knöpfe unten
    wahl: WAHL,
    // Mit offener Tafel rückt das Haus in die freie Fläche daneben und dreht sich auf Wunsch zum Text
    aim(stage, page, gewaehlt) {
      const root = document.documentElement, stil = getComputedStyle(root);
      const offen = /^b\d$/.test(page) && (gewaehlt || wahl('form') === 'immer');
      const richtung = wahl('seite') === 'links' ? 1 : -1;
      const tafel = parseFloat(stil.getPropertyValue('--v6-info')) * parseFloat(stil.fontSize) / innerWidth;
      stage.setShift(offen ? richtung * tafel * (wahl('form') === 'schwebend' ? .385 : .5) : 0, -.045, true);
      stage.cameraTo({ az: offen && wahl('drehung') === 'an' ? richtung * DREHUNG : .3 });
    },
    buildPage,
    housePage,
  });
})();

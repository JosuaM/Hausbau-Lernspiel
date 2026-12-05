// „Josua’s Varianten“, Vorlage 2 (fest gestaltet, im Entwicklermenü nichts einzustellen). Aufbau wie Vorlage 1, aber alle großen
// Flächen sind freistehende, leicht abgerundete Glas-Kästen (durchscheinend, mit Unschärfe) mit etwas Abstand zum Bildrand:
//   oben  die Frage als Kasten statt des Fortschritts
//   unten ein Kasten: Zurück | vier Auswahlen | Weiter
//   links die Infotafel: Überschrift, Strich, „Was ist …?“, „Wie ist es aufgebaut?“, Kreis und „Mehr Infos“
// Alles baut sich nacheinander auf. Die Infotafel fährt immer erst ganz hinaus, bevor die nächste hereinfährt.
// Aussehen in vorlage2.css, Querschnitte und Texte in vorlage2-bilder.js.
// Wird vor josua.js geladen; dessen Helfer werden erst beim Aufbau einer Seite benutzt.
'use strict';

(() => {
  const RAUS_MS = 320, REIN_MS = 480;            // Fahrt der Infotafel
  const RUECKT = .385;                           // so weit weicht das Haus der Tafel aus (Anteil ihrer Breite)
  const DRAUSSEN = 'translateX(calc(-100% - 3rem))', DRINNEN = 'translateX(0px)';
  const pause = ms => new Promise(r => setTimeout(r, ms));

  // Element erscheint „sekunden“ nach dem Einfügen
  const dann = (node, sekunden) => { node.classList.add('v2-auf'); node.style.setProperty('--d', `${sekunden}s`); return node; };

  // Erster Auftritt der Vorlage (Flächen fahren herein) oder Wechsel zwischen ihren Seiten (nur der Inhalt baut sich neu auf)
  const seite = extra => el('div', `view v2${extra}${document.querySelector('.view.v2') ? '' : ' is-erst'}`);

  function titel(text) { const h = el('header', 'v2-titel'); h.append(el('h1', null, text)); return h; }

  // Zurück und Weiter sind Felder der unteren Fläche
  function navFeld(cls, label, iconName, onTap) {
    const b = el('button', `v2-nav ${cls}`); b.type = 'button';
    const chip = el('span', 'v2-pfeil'); chip.append(icon(iconName));
    b.append(chip, el('span', 'v2-navtext', label));
    b.onclick = onTap;
    return b;
  }
  function leiste(zurueck, felder, weiter) {
    const nav = el('nav', 'v2-leiste'), mitte = el('div', 'v2-mitte');
    felder.forEach((f, i) => f.style.setProperty('--i', i));
    mitte.append(...felder); nav.append(zurueck, mitte, weiter);
    return nav;
  }
  function feld(option, name) {
    const b = el('button', 'v2-feld'); b.type = 'button';
    const pic = el('span', 'v2-icon'); pic.innerHTML = Varianten.iconSvg(option && option.id);
    b.append(pic);
    b.append(el('strong', null, name));
    return b;
  }

  function ueberschrift(text) { const h = el('header', 'v2-ueber'); h.append(el('h2', null, text)); return h; }
  function abschnitt(frage, ...kids) { const s = el('section', 'v2-teil'); s.append(el('h3', null, frage), ...kids); return s; }

  // Der Kreis: Kosten oder Verbreitung, daneben in einem Satz, was die Zahl bedeutet
  function kreis(option) {
    const entry = option.usage && option.usage.real;
    const zeile = el('div', 'v2-zahl'), ring = el('div', 'rb'); ring.innerHTML = ringSvg(entry ? entry.value : 0, entry);
    ring.style.setProperty('--len', String(RING_LEN));
    const num = el('span', 'num');
    num.append(el('b', entry && entry.label ? 'is-label' : null, !entry ? '–' : entry.label || `${fmt(entry.value)} %`));
    ring.append(num);
    zeile.append(ring, el('p', null, V2Bilder.info(option.id).zahl));
    return zeile;
  }

  // Inhalt der Infotafel, in der Reihenfolge, in der er erscheint
  function infoInhalt(option, mehrInfos) {
    const text = V2Bilder.info(option.id), BILD = 1.8, ende = BILD + V2Bilder.dauer(option.id);
    const was = el('section', 'v2-teil'); was.append(dann(el('h3', null, text.frage), .8), dann(el('p', null, option.info), 1.05));
    const wie = el('section', 'v2-teil v2-wie'); wie.append(dann(el('h3', null, 'Wie ist es aufgebaut?'), 1.55), dann(V2Bilder.zeichnung(option.id, BILD), BILD));
    const mehr = el('button', 'v2-mehr'); mehr.type = 'button'; mehr.append(el('span', null, 'Mehr Infos'), icon('plus')); mehr.onclick = mehrInfos;
    const fuss = el('footer', 'v2-fuss'), zahl = kreis(option);
    zahl.style.setProperty('--d', `${ende}s`);
    fuss.append(dann(zahl, ende), dann(mehr, ende + .25));
    return [dann(ueberschrift(option.text), .35), dann(el('div', 'v2-strich'), .55), was, wie, fuss];
  }

  // Pop-up „Mehr Infos“: schlicht und gleich geordnet wie die Infotafel
  function popup(step, option, zu) {
    const text = V2Bilder.info(option.id);
    const hinter = el('div', 'v2-pop'), karte = el('div', 'v2-karte');
    karte.setAttribute('role', 'dialog'); karte.setAttribute('aria-modal', 'true'); karte.setAttribute('aria-label', option.text);
    const schliessen = iconButton('x', 'Schließen', zu, 'v2-zu');
    const links = el('div', 'v2-spalte'), rechts = el('div', 'v2-spalte');
    links.append(dann(abschnitt('Was ist das genau?', el('p', null, text.genau)), .45));
    if (option.hint) links.append(dann(abschnitt('Gut zu wissen', el('p', null, option.hint)), .65));
    const liste = el('ol', 'v2-liste');
    V2Bilder.teile(option.id).forEach((t, i) => { const li = el('li'); li.append(el('b', null, t.name), el('span', null, t.stoff)); liste.append(dann(li, .8 + i * .18)); });
    rechts.append(dann(abschnitt('Woraus besteht es?'), .6)); rechts.firstChild.append(liste);
    const spalten = el('div', 'v2-spalten'); spalten.append(links, rechts);
    const kopf = ueberschrift(option.text); kopf.prepend(el('p', 'eyebrow', step.name));
    karte.append(schliessen, dann(kopf, .15), dann(el('div', 'v2-strich'), .3), spalten);
    hinter.append(karte);
    hinter.addEventListener('click', e => { if (e.target === hinter) zu(); });
    return hinter;
  }

  function buildPage(s) {
    const i = Number(s.page[1]), step = STEPS[i], nav = navActions(s, i);
    const wrap = seite('');
    const felder = step.options.map((o, j) => { const b = feld(o, o.text); b.onclick = () => chooseOption(i, j); return b; });
    const zurueck = navFeld('v2-zurueck', 'Zurück', 'back', nav.goBack);
    const weiter = navFeld('v2-weiter', nav.nextLabel, 'next', nav.goNext);
    const info = el('aside', 'v2-info');
    wrap.append(titel(step.question), info, leiste(zurueck, felder, weiter));

    /* ---- Pop-up ---- */
    let offen = null;
    const taste = e => { if (e.key === 'Escape') schliesse(); };
    function schliesse(sofort) {
      if (!offen) return;
      const alt = offen; offen = null;
      removeEventListener('keydown', taste);
      if (sofort) { alt.remove(); return; }
      alt.classList.add('is-zu'); setTimeout(() => alt.remove(), 220);
    }
    function oeffne(option) { if (offen) return; offen = popup(step, option, () => schliesse()); wrap.append(offen); addEventListener('keydown', taste); }

    /* ---- Fahrt der Infotafel ---- */
    // „wunsch“ ist das zuletzt Angetippte, „drin“ das, was die Tafel gerade zeigt. Gewechselt wird nur außerhalb des Bildes:
    // erst die laufende Fahrt zu Ende, dann ganz hinaus, dann mit dem neuen Inhalt herein.
    let wunsch = null, drin = null, faehrt = false, fahrt = null, bereit = false, beendet = false, startTimer = 0;
    async function fahre(nach, ms, easing) {
      const von = fahrt ? getComputedStyle(info).transform : (info.style.transform || DRAUSSEN);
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
      if (await fahre(DRAUSSEN, RAUS_MS, 'cubic-bezier(.55, 0, .8, .45)')) info.style.visibility = 'hidden';
    }
    async function rein(option) {
      info.replaceChildren(...infoInhalt(option, () => oeffne(option)));
      info.classList.remove('is-weg'); info.style.visibility = 'visible';
      await fahre(DRINNEN, REIN_MS, 'cubic-bezier(.2, .75, .2, 1)');
    }
    async function wechsle() {
      if (faehrt || !bereit) return;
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
      dispose() { beendet = true; clearTimeout(startTimer); schliesse(true); },
      // Seitenwechsel: die Tafel fährt erst ganz hinaus
      leave() { return Promise.all([info.style.visibility === 'visible' ? raus() : null, pause(220)]); },
      update(st) {
        const chosen = st.answers[i], option = chosen == null ? null : step.options[chosen];
        felder.forEach((b, j) => { b.classList.toggle('is-on', chosen === j); b.setAttribute('aria-pressed', chosen === j); });
        weiter.disabled = !option;
        wunsch = option;
        if (erstesMal) {
          erstesMal = false;
          // War beim Öffnen schon etwas gewählt, kommt zuerst der Rest der Seite und dann die Tafel
          if (option) { startTimer = setTimeout(() => { bereit = true; wechsle(); }, wrap.classList.contains('is-erst') ? 1500 : 650); return; }
          bereit = true;
        }
        wechsle();
      },
    };
  }

  // Vorschau: unten nur „Zurück“ (links) und „Flut starten“ (Mitte). Das Gewählte steht in kleinen Boxen am Haus (marken.js);
  // Box oder Bauteil antippen = neu wählen.
  function sockel(cls, knopf) { const d = el('div', `v2-sockel ${cls}`); d.append(knopf); return d; }
  function housePage() {
    const wrap = seite(' v2-haus');
    const stop = Varianten.floodStop();
    const zurueck = navFeld('v2-zurueck', 'Zurück', 'back', () => go(`b${STEPS.length - 1}`));
    const flut = navFeld('v2-weiter', 'Flut starten', 'drop', stop.tap);
    const marken = Hausmarken.erstelle('v2', i => go(`b${i}`, { fromHaus: true }));
    wrap.append(titel('Dein fertiges Haus'), marken.node, stop.toast, sockel('v2-links', zurueck), sockel('v2-mitte-unten', flut));
    return { nodes: [wrap], dispose: marken.stop };
  }

  Varianten.vorlage({
    id: 'v2',
    name: 'Schwebende Kästen',
    info: 'Wie Randflächen, aber als freistehende Kästen mit Abstand zum Rand.',
    fest: { bau: 'aufbau', sx: 'zeichnung', k: 0, focus: false, glanz: false },
    // Ohne Auswahl (und auf der Vorschau) steht das Haus in der Bildmitte. Mit Auswahl rückt es neben der Infotafel ein Stück
    // nach rechts: um RUECKT mal die Breite der Tafel, damit es auf jedem Bildformat gleich zur Tafel steht.
    aim(stage, page, gewaehlt) {
      const root = document.documentElement, stil = getComputedStyle(root);
      const tafel = parseFloat(stil.getPropertyValue('--v2-info')) * parseFloat(stil.fontSize) / innerWidth;
      stage.setShift(gewaehlt ? RUECKT * tafel : 0, -.045, true);
    },
    buildPage,
    housePage,
  });
})();

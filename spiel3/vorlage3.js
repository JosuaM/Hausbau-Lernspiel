// „Josua’s Varianten“, Vorlage 3 (fest gestaltet, im Entwicklermenü nur die Knopfgröße wählbar). Aufbau wie Vorlage 1,
// Oberfläche in Glasoptik (das Bild bleibt hinter allen Flächen sichtbar):
//   oben  nichts: keine Überschrift, kein Fortschritt
//   unten einzelne Knöpfe aus leicht grauem Glas: Zurück | vier Auswahlen | Weiter, in drei Größen (data-knopf am <html>)
//   links die Infotafel aus hellem Glas: Überschrift, Strich, „Was ist …?“, „Wie ist es aufgebaut?“, Kreis und „Mehr Infos“
// Alles baut sich nacheinander auf. Die Infotafel fährt immer erst ganz hinaus, bevor die nächste hereinfährt.
// Aussehen in vorlage1.css, Querschnitte und Texte in vorlage1-bilder.js.
// Wird vor josua.js geladen; dessen Helfer werden erst beim Aufbau einer Seite benutzt.
'use strict';

(() => {
  const RAUS_MS = 320, REIN_MS = 480;            // Fahrt der Infotafel
  const RUECKT = .385;                           // so weit weicht das Haus der Tafel aus (Anteil ihrer Breite)
  const DRAUSSEN = 'translateX(calc(-100% - 3rem))', DRINNEN = 'translateX(0px)';
  const pause = ms => new Promise(r => setTimeout(r, ms));

  // Element erscheint „sekunden“ nach dem Einfügen
  const dann = (node, sekunden) => { node.classList.add('v3-auf'); node.style.setProperty('--d', `${sekunden}s`); return node; };

  // Erster Auftritt der Vorlage (Flächen fahren herein) oder Wechsel zwischen ihren Seiten (nur der Inhalt baut sich neu auf)
  const seite = extra => el('div', `view v3${extra}${document.querySelector('.view.v3') ? '' : ' is-erst'}`);

  // Zurück und Weiter sind Felder der unteren Fläche
  function navFeld(cls, label, iconName, onTap) {
    const b = el('button', `v3-nav ${cls}`); b.type = 'button';
    const chip = el('span', 'v3-pfeil'); chip.append(icon(iconName));
    b.append(chip, el('span', 'v3-navtext', label));
    b.onclick = onTap;
    return b;
  }
  function leiste(zurueck, felder, weiter) {
    const nav = el('nav', 'v3-leiste'), mitte = el('div', 'v3-mitte');
    felder.forEach((f, i) => f.style.setProperty('--i', i));
    mitte.append(...felder); nav.append(zurueck, mitte, weiter);
    return nav;
  }
  function feld(option, name) {
    const b = el('button', 'v3-feld'); b.type = 'button';
    const pic = el('span', 'v3-icon'); pic.innerHTML = Varianten.iconSvg(option && option.id);
    b.append(pic);
    b.append(el('strong', null, name));
    return b;
  }

  function ueberschrift(text) { const h = el('header', 'v3-ueber'); h.append(el('h2', null, text)); return h; }

  // Der Kreis: Kosten oder Verbreitung, daneben in einem Satz, was die Zahl bedeutet
  function kreis(option) {
    const entry = option.usage && option.usage.real;
    const zeile = el('div', 'v3-zahl'), ring = el('div', 'rb'); ring.innerHTML = ringSvg(entry ? entry.value : 0, entry);
    ring.style.setProperty('--len', String(RING_LEN));
    const num = el('span', 'num');
    num.append(el('b', entry && entry.label ? 'is-label' : null, !entry ? '–' : entry.label || `${fmt(entry.value)} %`));
    ring.append(num);
    zeile.append(ring, el('p', null, V3Bilder.info(option.id).zahl));
    return zeile;
  }

  // Inhalt der Infotafel, in der Reihenfolge, in der er erscheint
  function infoInhalt(option, mehrInfos) {
    const text = V3Bilder.info(option.id), BILD = 1.8, ende = BILD + V3Bilder.dauer(option.id);
    const was = el('section', 'v3-teil'); was.append(dann(el('h3', null, text.frage), .8), dann(el('p', null, option.info), 1.05));
    const wie = el('section', 'v3-teil v3-wie'); wie.append(dann(el('h3', null, 'Wie ist es aufgebaut?'), 1.55), dann(V3Bilder.zeichnung(option.id, BILD), BILD));
    const mehr = el('button', 'v3-mehr'); mehr.type = 'button'; mehr.append(el('span', null, 'Mehr Infos'), icon('plus')); mehr.onclick = mehrInfos;
    const fuss = el('footer', 'v3-fuss'), zahl = kreis(option);
    zahl.style.setProperty('--d', `${ende}s`);
    fuss.append(dann(zahl, ende), dann(mehr, ende + .25));
    return [dann(ueberschrift(option.text), .35), dann(el('div', 'v3-strich'), .55), was, wie, fuss];
  }

  function buildPage(s) {
    const i = Number(s.page[1]), step = STEPS[i], nav = navActions(s, i);
    const wrap = seite('');
    const felder = step.options.map((o, j) => { const b = feld(o, o.text); b.onclick = () => chooseOption(i, j); return b; });
    const zurueck = navFeld('v3-zurueck', 'Zurück', 'back', nav.goBack);
    const weiter = navFeld('v3-weiter', nav.nextLabel, 'next', nav.goNext);
    const info = el('aside', 'v3-info');
    wrap.append(info, leiste(zurueck, felder, weiter));

    /* ---- „Mehr Infos“: Nahansicht des Bauteils ---- */
    let nah = null;
    function oeffne(option) {
      if (nah) return;
      nah = Nahansicht.oeffne({ wrap, step, option, text: V3Bilder.info(option.id), teile: V3Bilder.teile(option.id), zahl: kreis(option), zu: () => { nah = null; } });
    }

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
      dispose() { beendet = true; clearTimeout(startTimer); if (nah) nah.weg(); },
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
  function sockel(cls, knopf) { const d = el('div', `v3-sockel ${cls}`); d.append(knopf); return d; }
  function housePage() {
    const wrap = seite(' v3-haus');
    const stop = Varianten.floodStop();
    const zurueck = navFeld('v3-zurueck', 'Zurück', 'back', () => go(`b${STEPS.length - 1}`));
    const flut = navFeld('v3-weiter', 'Flut starten', 'drop', stop.tap);
    const marken = Hausmarken.erstelle('v3', i => go(`b${i}`, { fromHaus: true }));
    wrap.append(marken.node, stop.toast, sockel('v3-links', zurueck), sockel('v3-mitte-unten', flut));
    return { nodes: [wrap], dispose: marken.stop };
  }

  Varianten.vorlage({
    id: 'v3',
    name: 'Einzelne Glasknöpfe',
    info: 'Jede Auswahl ist ein eigener Knopf aus Glas, die Frage oben entfällt.',
    fest: { bau: 'aufbau', sx: 'zeichnung', k: 0, focus: false, glanz: false },
    groessen: true,   // im Entwicklermenü: Größe der Knöpfe unten
    // Ohne Auswahl (und auf der Vorschau) steht das Haus in der Bildmitte. Mit Auswahl rückt es neben der Infotafel ein Stück
    // nach rechts: um RUECKT mal die Breite der Tafel, damit es auf jedem Bildformat gleich zur Tafel steht.
    aim(stage, page, gewaehlt) {
      const root = document.documentElement, stil = getComputedStyle(root);
      const tafel = parseFloat(stil.getPropertyValue('--v3-info')) * parseFloat(stil.fontSize) / innerWidth;
      stage.setShift(gewaehlt ? RUECKT * tafel : 0, -.045, true);
    },
    buildPage,
    housePage,
  });
})();

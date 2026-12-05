// „Josua’s Varianten“, Vorlage 4 (fest gestaltet, im Entwicklermenü nur die Knopfgröße wählbar). Wie Vorlage 3, aber die Infos
// sind auf zwei schwebende Glas-Fenster verteilt:
//   links  nur Text: Überschrift, Strich, „Was ist …?“; unten ein Hinweis-Knopf (öffnet eine Sprechblase mit dem Kreis) und „Mehr Infos“
//   rechts „Wie ist es aufgebaut?“ mit der Zeichnung
// Vorschau: „Flut starten“ muss gedrückt gehalten werden, dabei füllt sich der Kreis mit Wasser; danach steigt die Flut im Bild.
// Aussehen in vorlage4.css, Querschnitte und Texte in vorlage4-bilder.js.
// Wird vor josua.js geladen; dessen Helfer werden erst beim Aufbau einer Seite benutzt.
'use strict';

(() => {
  const RAUS_MS = 320, REIN_MS = 480;            // Fahrt der beiden Fenster
  const VERSATZ_MS = 160;                        // das rechte Fenster folgt dem linken
  const HALTEN_MS = 2600;                        // so lange muss „Flut starten“ gedrückt bleiben
  const DRAUSSEN_L = 'translateX(calc(-100% - 5rem))', DRAUSSEN_R = 'translateX(calc(100% + 5rem))', DRINNEN = 'translateX(0px)';
  const GLUEHBIRNE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21.500h4M12 2.500a6.500 6.500 0 00-3.800 11.800c.6.5.9 1.100 1 1.700h5.600c.1-.6.4-1.200 1-1.700A6.500 6.500 0 0012 2.500z"/></svg>';
  const pause = ms => new Promise(r => setTimeout(r, ms));

  // Element erscheint „sekunden“ nach dem Einfügen
  const dann = (node, sekunden) => { node.classList.add('v4-auf'); node.style.setProperty('--d', `${sekunden}s`); return node; };

  // Erster Auftritt der Vorlage (Flächen fahren herein) oder Wechsel zwischen ihren Seiten (nur der Inhalt baut sich neu auf)
  const seite = extra => el('div', `view v4${extra}${document.querySelector('.view.v4') ? '' : ' is-erst'}`);

  // Zurück und Weiter sind Felder der unteren Fläche
  function navFeld(cls, label, iconName, onTap) {
    const b = el('button', `v4-nav ${cls}`); b.type = 'button';
    const chip = el('span', 'v4-pfeil'); chip.append(icon(iconName));
    b.append(chip, el('span', 'v4-navtext', label));
    b.onclick = onTap;
    return b;
  }
  function leiste(zurueck, felder, weiter) {
    const nav = el('nav', 'v4-leiste'), mitte = el('div', 'v4-mitte');
    felder.forEach((f, i) => f.style.setProperty('--i', i));
    mitte.append(...felder); nav.append(zurueck, mitte, weiter);
    return nav;
  }
  function feld(option, name) {
    const b = el('button', 'v4-feld'); b.type = 'button';
    const pic = el('span', 'v4-icon'); pic.innerHTML = Varianten.iconSvg(option && option.id);
    b.append(pic);
    b.append(el('strong', null, name));
    return b;
  }

  function ueberschrift(text) { const h = el('header', 'v4-ueber'); h.append(el('h2', null, text)); return h; }

  // Der Kreis: Kosten oder Verbreitung, daneben in einem Satz, was die Zahl bedeutet
  function kreis(option) {
    const entry = option.usage && option.usage.real;
    const zeile = el('div', 'v4-zahl'), ring = el('div', 'rb'); ring.innerHTML = ringSvg(entry ? entry.value : 0, entry);
    ring.style.setProperty('--len', String(RING_LEN));
    const num = el('span', 'num');
    num.append(el('b', entry && entry.label ? 'is-label' : null, !entry ? '–' : entry.label || `${fmt(entry.value)} %`));
    ring.append(num);
    zeile.append(ring, el('p', null, V4Bilder.info(option.id).zahl));
    return zeile;
  }

  // Hinweis-Knopf: öffnet darüber eine Sprechblase mit dem Kreis (Kosten oder Verbreitung)
  function hinweis(option) {
    const box = el('div', 'v4-hinweis'), knopf = el('button', 'v4-tipp'), blase = el('div', 'v4-blase');
    knopf.type = 'button'; knopf.innerHTML = GLUEHBIRNE; knopf.setAttribute('aria-label', 'Hinweis anzeigen'); knopf.setAttribute('aria-expanded', 'false');
    blase.hidden = true;
    knopf.onclick = () => {
      blase.hidden = !blase.hidden;
      if (!blase.hidden) blase.replaceChildren(kreis(option));           // neu aufgebaut, damit sich der Ring wieder füllt
      knopf.classList.toggle('is-on', !blase.hidden); knopf.setAttribute('aria-expanded', String(!blase.hidden));
    };
    box.append(blase, knopf);
    return box;
  }

  // Inhalt der beiden Fenster, in der Reihenfolge, in der er erscheint
  function textInhalt(option, mehrInfos) {
    const text = V4Bilder.info(option.id);
    const was = el('section', 'v4-teil'); was.append(dann(el('h3', null, text.frage), .75), dann(el('p', null, text.kurz || option.info), .95));
    const mehr = el('button', 'v4-mehr'); mehr.type = 'button'; mehr.append(el('span', null, 'Mehr Infos'), icon('plus')); mehr.onclick = mehrInfos;
    const fuss = el('footer', 'v4-fuss'); fuss.append(dann(hinweis(option), 1.4), dann(mehr, 1.25));
    return [dann(ueberschrift(option.text), .35), dann(el('div', 'v4-strich'), .55), was, fuss];
  }
  function bildInhalt(option) {
    const BILD = .75;
    return [dann(el('h3', 'v4-bildtitel', 'Wie ist es aufgebaut?'), .45), dann(V4Bilder.zeichnung(option.id, BILD), BILD)];
  }

  function buildPage(s) {
    const i = Number(s.page[1]), step = STEPS[i], nav = navActions(s, i);
    const wrap = seite('');
    const felder = step.options.map((o, j) => { const b = feld(o, o.text); b.onclick = () => chooseOption(i, j); return b; });
    const zurueck = navFeld('v4-zurueck', 'Zurück', 'back', nav.goBack);
    const weiter = navFeld('v4-weiter', nav.nextLabel, 'next', nav.goNext);
    const info = el('aside', 'v4-info'), rechts = el('aside', 'v4-bild');
    wrap.append(info, rechts, leiste(zurueck, felder, weiter));

    /* ---- „Mehr Infos“: Nahansicht des Bauteils ---- */
    let nah = null;
    function oeffne(option) {
      if (nah) return;
      nah = Nahansicht.oeffne({ wrap, step, option, text: V4Bilder.info(option.id), teile: V4Bilder.teile(option.id), zahl: kreis(option), zu: () => { nah = null; } });
    }

    /* ---- Fahrt der beiden Fenster ---- */
    // „wunsch“ ist das zuletzt Angetippte, „drin“ das, was die Fenster gerade zeigen. Gewechselt wird nur außerhalb des Bildes.
    let wunsch = null, drin = null, faehrt = false, bereit = false, beendet = false, startTimer = 0;
    const fenster = [{ node: info, draussen: DRAUSSEN_L, warten: 0 }, { node: rechts, draussen: DRAUSSEN_R, warten: VERSATZ_MS }];
    async function fahre(f, nach, ms, easing, warten) {
      const von = f.fahrt ? getComputedStyle(f.node).transform : (f.node.style.transform || f.draussen);
      if (f.fahrt) f.fahrt.cancel();
      const a = f.fahrt = f.node.animate([{ transform: von }, { transform: nach }], { duration: ms, delay: warten, easing, fill: 'both' });
      await Promise.race([a.finished.catch(() => {}), pause(ms + warten + 4000)]);
      if (f.fahrt !== a) return false;
      f.node.style.transform = nach; a.cancel(); f.fahrt = null;
      return true;
    }
    function raus() {
      return Promise.all(fenster.map(async f => {
        f.node.classList.add('is-weg');
        if (await fahre(f, f.draussen, RAUS_MS, 'cubic-bezier(.55, 0, .8, .45)', 0)) f.node.style.visibility = 'hidden';
      }));
    }
    function rein(option) {
      info.replaceChildren(...textInhalt(option, () => oeffne(option)));
      rechts.replaceChildren(...bildInhalt(option));
      return Promise.all(fenster.map(f => {
        f.node.classList.remove('is-weg'); f.node.style.visibility = 'visible';
        return fahre(f, DRINNEN, REIN_MS, 'cubic-bezier(.2, .75, .2, 1)', f.warten);
      }));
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

  // Knopf, der gedrückt gehalten werden muss: Der Kreis füllt sich mit Wasser, loslassen lässt es wieder ablaufen
  function halteKnopf(fertig) {
    const b = el('button', 'v4-nav v4-weiter v4-halten'); b.type = 'button';
    const kreisfeld = el('span', 'v4-pfeil');
    const wasser = el('span', 'v4-wasser');
    wasser.innerHTML = '<svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8q12.500-8 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V100H0z"/></svg>';
    kreisfeld.append(wasser, icon('drop'));
    const text = el('span', 'v4-navtext', 'Flut starten'), hilfe = el('small', null, 'gedrückt halten');
    b.append(kreisfeld, el('span', 'v4-haltetext'));
    b.lastChild.append(text, hilfe);
    let stand = 0, haelt = false, frame = 0, zuletzt = 0, uhr = 0, aus = false;
    const zeige = () => { b.style.setProperty('--wasser', stand.toFixed(3)); b.classList.toggle('is-voll', stand > .62); };
    function takt(jetzt) {
      const dt = Math.max(0, jetzt - zuletzt); zuletzt = jetzt;
      stand = Math.max(0, Math.min(1, stand + (haelt ? dt / HALTEN_MS : -dt / 600)));
      zeige();
      if (stand >= 1 && haelt) return voll();
      if (haelt || stand > 0) frame = requestAnimationFrame(takt); else { frame = 0; b.classList.remove('is-aktiv'); }
    }
    function voll() {
      if (aus) return;
      aus = true; haelt = false; clearTimeout(uhr); cancelAnimationFrame(frame); stand = 1; zeige();
      fertig();
    }
    function an() {
      if (aus || haelt) return;
      haelt = true; b.classList.add('is-aktiv'); zuletzt = performance.now();
      clearTimeout(uhr); uhr = setTimeout(voll, HALTEN_MS * (1 - stand) + 250);     // greift, wenn keine Bilder gezeichnet werden
      if (!frame) frame = requestAnimationFrame(takt);
    }
    function ab() { if (!haelt) return; haelt = false; clearTimeout(uhr); }
    b.addEventListener('pointerdown', e => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch (err) { /* geht auch ohne */ } an(); });
    ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(n => b.addEventListener(n, ab));
    b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); an(); } });
    b.addEventListener('keyup', ab);
    return {
      node: b,
      zurueck() { aus = false; haelt = false; stand = 0; frame = 0; zeige(); b.classList.remove('is-aktiv'); },
      weg() { aus = true; clearTimeout(uhr); cancelAnimationFrame(frame); },
    };
  }

  // Vorschau: unten nur „Zurück“ (links) und „Flut starten“ (Mitte). Das Gewählte steht in kleinen Boxen am Haus (marken.js);
  // Box oder Bauteil antippen = neu wählen. Ist der Knopf lang genug gehalten, steigt die Flut hier im Bild.
  function sockel(cls, knopf) { const d = el('div', `v4-sockel ${cls}`); d.append(knopf); return d; }
  function housePage() {
    const wrap = seite(' v4-haus');
    let flutet = false, timer = 0;
    const zurueck = navFeld('v4-zurueck', 'Zurück', 'back', () => (flutet ? ebbe() : go(`b${STEPS.length - 1}`)));
    const flut = halteKnopf(() => {
      timer = setTimeout(() => {
        flutet = true; wrap.classList.add('is-flut');
        if (stage) { stage.setPartFx({ hover: null, hint: false }); stage.setFlood(true, true); }
      }, 220);
    });
    function ebbe() {
      flutet = false; wrap.classList.remove('is-flut'); flut.zurueck();
      if (stage) stage.setFlood(false, false);
    }
    const marken = Hausmarken.erstelle('v4', i => { if (!flutet) go(`b${i}`, { fromHaus: true }); });
    wrap.append(marken.node, sockel('v4-links', zurueck), sockel('v4-mitte-unten', flut.node));
    return { nodes: [wrap], dispose() { clearTimeout(timer); flut.weg(); marken.stop(); if (flutet && stage) stage.setFlood(false, false); } };
  }

  Varianten.vorlage({
    id: 'v4',
    name: 'Zwei Infofenster',
    info: 'Text links, Zeichnung rechts, Tipp-Knopf. „Flut starten“ wird gedrückt gehalten.',
    fest: { bau: 'aufbau', sx: 'zeichnung', k: 0, focus: false, glanz: false },
    groessen: true,   // im Entwicklermenü: Größe der Knöpfe unten
    // Die Fenster stehen links und rechts, das Haus bleibt in der Mitte
    aim(stage) { stage.setShift(0, -.045, true); },
    buildPage,
    housePage,
  });
})();

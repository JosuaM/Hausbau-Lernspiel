# Hausbau-Lernspiel

## Aufbau
- `index.html` – Startseite: Einzelspiel, Zwei Bildschirme (auch als extra Fenster), Server-Status und Server-Start-Button
- `spiel/` – Version 1 (Original): `spiel.html`, `zwei.html`, `results.html`, Skripte, Styles
- `spiel2/` – Version 2 (neue Optik, nur zwei Bildschirme): `zwei.html`, `v2.js`/`v2.css` (Oberfläche), `haus3d.js` (3D-Haus mit three.js), `daten.js` (Inhalte), `vendor/three.min.js`
- `server/` – `server.js` und die Start-Dateien `start-mac.command` / `start-windows.bat`
- `data/sessions/` – gespeicherte Testdurchläufe, `archiv/` – alte Version

## Starten
Es reicht, `index.html` im Browser zu öffnen. Der Server (Node.js, https://nodejs.org) wird nur gebraucht für
das Speichern der Testdaten, die Auswertung und die Verbindung zum iPad. Ohne Server läuft das Spiel trotzdem,
und zwei Fenster im selben Browser sind ebenfalls verbunden.

Server starten: auf der Startseite „Server starten“ (erkennt Mac/Windows und lädt die passende Datei), oder direkt
`server/start-mac.command` / `server/start-windows.bat` doppelklicken (Mac beim ersten Mal: Rechtsklick > Öffnen).
Läuft der Server, wechselt die Startseite automatisch auf http://localhost:3000.

## Testdaten
Jeder Durchlauf wird als eigene Datei in `data/sessions/<uuid>.json` gespeichert. Ansehen: Startseite > „Testdaten ansehen“
oder http://localhost:3000/results (dort auch CSV-Export). Zum Zusammenführen `data/sessions/` per Git hochladen.

## Zwei Bildschirme (Laptop oben, iPad unten)
`spiel/zwei.html` baut auf dem Spiel auf, wird aber auf zwei Geräte verteilt:
der Laptop zeigt nur an, auf dem iPad wird per Touch ausgewählt.

1. Auf dem Laptop `server/start-mac.command` doppelklicken (oder `node server/server.js`).
   Der Browser öffnet http://localhost:3000/oben – am besten in den Vollbildmodus schalten.
2. iPad ins selbe WLAN, in Safari die Adresse öffnen, die unten links auf dem Laptop steht
   (z. B. `http://192.168.0.42:3000/unten`). Tipp: „Zum Home-Bildschirm“ hinzufügen, dann ohne Safari-Leisten.
3. Fragt macOS, ob „node“ eingehende Verbindungen annehmen darf: erlauben.

Der Punkt oben rechts zeigt die Verbindung (grün = verbunden). Ohne Server geht es zum Ausprobieren
auch in zwei Tabs desselben Browsers: `spiel/zwei.html?rolle=oben` und `?rolle=unten`.

### Beide Fenster auf einem Rechner
Auf der Startauswahl (http://localhost:3000/zwei) öffnet „In extra Fenster öffnen“ die jeweilige Ansicht als eigenes Fenster,
„Beide in extra Fenstern öffnen“ startet oben und unten zusammen. Die Fenster sind bereits verbunden: Eine Eingabe in „unten“
erscheint sofort in „oben“ (über den Server bzw. beim direkten Öffnen der Datei über BroadcastChannel im selben Browser).
Falls der Browser Pop-ups blockiert, einmal für die Seite erlauben.

## Version 2 (neue Optik)
Auf der Startseite oben zwischen „Version 1“ und „Version 2“ umschalten (wird gemerkt). Version 2 gibt es vorerst nur mit
zwei Bildschirmen: „Starten“ öffnet den oberen Bildschirm im aktuellen Fenster und den unteren als extra Fenster zum Verschieben.
Bedient wird unten, oben wird angezeigt; Speichern der Testdaten und iPad-Verbindung laufen wie bei Version 1 über den Server.

- Das 3D-Haus (`spiel2/haus3d.js`) malt alle Materialien selbst (keine Bilddateien) und baut Fundament, Wand, Dach und Besonderheit
  aus der Auswahl auf. Neue Materialien: in `buildFoundation`, `buildWalls`, `buildRoof` bzw. `buildExtra` ergänzen und die `id` aus `daten.js` verwenden.
- Inhalte (Fragen, Optionen, Bewertungen) liegen in `spiel2/daten.js`. Zur Punktzahl zählen nur Stabilität und Flutschutz,
  die Materialverfügbarkeit wird getrennt als Zusatzinfo gezeigt.
- Ablauf: Start → Szenarien (läuft alle 10 Sekunden von selbst durch, `CYCLE_MS` in `v2.js`; Antippen zeigt oben die Beschreibung) →
  Challenge → vier Bauschritte → Zusammenfassung → Flut-Simulation → Ergebnis.
- Aufteilung: **Oben** (Fernseher) wird alles gezeigt, **unten** (Touch, schräg stehendes iPad) wird nur bedient: sehr große Buttons,
  bei den Bauschritten vier Auswahl-Buttons (2 × 2) plus Zurück/Weiter. Unten gibt es außer auf dem Startbild kein 3D.
- Oben: Glasflächen links (Text oben, Ring unten), Fortschritt als Symbolleiste oben in der Mitte, Querschnitt-Karte mit Legende oben rechts.
- Alle Größen sind in `rem`; die Basisgröße in `v2.css` (`html { font-size … }`) folgt der Bildschirmgröße. Schrift: Inter (lokal in `vendor/fonts/`).
- Querschnitte (`spiel2/schnitte.js`): pro Auswahl eine gezeichnete Schnitt-Grafik, unten als Icon, oben mit Nummern und Legende.
  Neue Auswahl: unter `ICONS` eine Zeichnung mit der `id` aus `daten.js` ergänzen. Später lassen sich die Icons durch 3D-Icons ersetzen (`fillPic` in `v2.js`).
- 3D-Querschnitte (`spiel2/schnitt3d.js`): zweite Variante, im Entwicklermenü (Taste E) unter „Querschnitt-Bilder“ umschaltbar.
  Je Auswahl ein angeschnittenes 3D-Stück aus denselben Materialien wie das Haus (`Haus3D.kit`), einmal fotografiert und gemerkt.
  Neue Auswahl: unter `SCENES` eine Funktion mit der `id` ergänzen (Nummern in derselben Reihenfolge wie die Legende in `schnitte.js`).
- Pegelstab im 3D-Bild: zeigt den höchsten gemessenen Pegel der Region (`record` in `daten.js`, Quelle dort vermerkt), nicht die 1 m des Szenarios.
- Schäden (`spiel2/schaden.js`): Das Schadensmodell rechnet je Bauteil aus, was Wasser, Wellen und Sturm anrichten, und zeigt es am
  3D-Haus. Lehmwände weichen auf und brechen an festgelegten Stellen ein (die Risse laufen vorher genau dort entlang), Ziegelwände
  reißen von den Fensterecken aus und verlieren Putz, bei ausgespültem Erdsockel bricht eine Hausecke weg, Blechwände bekommen Dellen
  und ein losgerissenes Blech, Ferrozement bleibt dicht. Gras- und Ziegeldach verlieren im Sturm Bündel bzw. Ziegel (Traufe, Ortgang,
  Windseite zuerst), über eingebrochenen Wänden knickt das Dach ein, fehlen zwei ganze Wände, stürzt es ab; ein Betondach drückt Lehm-
  und Blechwände ein. Erdsockel und Erdplattform werden ausgespült (Rinnen, Kerbe an der Wasserlinie, Schlammfächer), beim Pfahlbau
  knickt ein Pfahl und das Haus neigt sich. Alle Teile behalten einen Wasserrand, Schlammfilm, Rost, Salzausblühungen und Algen,
  auch unter Wasser. Die Werte und Quellen stehen oben in der Datei (`assess()`), Texte für Simulation und Ergebnis liefert
  `stage.damageInfo()`, den aktuellen Zustand `stage.damageState()`.
- Simulation: Das Wasser steigt `SIM_RISE_S` Sekunden auf 1 m; der Text danach kommt aus `simOutcome` (Wasserstand im Haus aus der Bodenhöhe, Zustand aus der Stabilität).
- Vorlagen (Presets): Auf dem Startbild stehen unten fünf fertige Häuser (`PRESETS` in `spiel2/daten.js`: Dorfhaus, Blechhaus, Pfahlhaus,
  Ziegelhaus, Massivhaus), jeweils aus den normalen Auswahlen zusammengesetzt (`pick` = `id` je Bauschritt). Antippen zeigt die Vorlage oben im Bild
  (mit Namen und Bauteilen), „Mit diesem Haus starten“ übernimmt sie als Vorauswahl, die in den Bauschritten noch geändert werden kann. Nochmal antippen
  wählt sie ab, „Jetzt starten“ ohne Vorlage baut wie bisher von null. Die Vorschaubilder entstehen beim ersten Aufruf mit `stage.snapshot`.
  Neue Vorlage: Eintrag in `PRESETS` ergänzen (die Karten unten sind auf fünf Spalten ausgelegt, `.presets` in `v2.css`).
- Fokus aufs Haus: im Entwicklermenü (Taste E) unter „Fokus aufs Haus“ an/aus und Stärke. Dunkelt oben alles um das Haus ab (`#focus` in `v2.css`,
  liegt zwischen 3D-Bild und Oberfläche). Wird wie die anderen Menüwerte im Browser gespeichert.
- Blick durchs Wasser: Im Ergebnis gibt es unten den Schalter „Durchs Wasser schauen“. Oben wird das Wasser dann fast durchsichtig und die Kamera
  schaut steiler nach unten, damit man Schäden unter der Wasserlinie (Sockel, Wandfuß, Erosion) sieht. Technisch `stage.setClear(an)` in `haus3d.js`,
  das `flut.setClarity` in `flut.js` aufruft. Zustand im Spielstand: `durch` (wird bei jedem Seitenwechsel zurückgesetzt).
- Einzelne Seiten zum Ausprobieren: `spiel2/zwei.html?rolle=oben&seite=3&antw=1,2` (Seite -1 Start, 0 Szenarien, 1 Challenge,
  2–5 Bauschritte, 6 Haus, 7 Simulation, 8 Ergebnis; Seite 0 mit `&gewaehlt=flood` zeigt die Szenario-Seite, `&detail=2` setzt im Ergebnis den Fokus, `&preset=blech` wählt auf Seite -1 eine Vorlage, `&durch=1` schaltet im Ergebnis den Blick durchs Wasser ein).

## Version 3 (Varianten), Variante „Josua“ (`spiel3/`)

Startseite › „Version 3 · Varianten“ › „Josua“ (oder direkt `spiel3/josua.html`). Die Vorlage ist Version 2 (`spiel2/`, bleibt unverändert).
Alles läuft auf **einem** Bildschirm und ist für Touch gebaut (große Flächen, Antippen statt Maus).

Ablauf (Texte in `spiel3/inhalt.js`, Seiten in `spiel3/josua.js`):
Start › Szenario (Bangladesch, B und C folgen) › Challenge-Übersicht (Dialog in der Mitte über der Landschaft) › Lage und Geografie
(antippbare Lageskizze, optional „Chars entdecken“) › Realitäts-Check (Dashboard, zwei Reiter) › Bauen (4 Schritte) › Zusammenfassung ›
Simulation mit Stopps › Ergebnis › Rundgang.

- **Chars**: Seite „Chars entdecken“ mit aufklappbaren Themen. Dort wählt man das Grundstück: Festland (Standard) oder Char (schwer: stärkere Strömung
  und Erosion in der Simulation, 1 Punkt weniger Flutschutz). Die Char ist eine eigene 3D-Welt (Sandinsel mitten im Fluss, `charHeight()` und
  `clearVillage()` in `spiel3/haus3d.js`). Beim Wechsel wird die Bühne neu aufgebaut (`ensureStage` in `josua.js`).
- **Simulation mit Stopps**: Die Flut läuft wie in Version 2 (`flut.js`, `schaden.js`). `V3.STOPS` in `inhalt.js` legt fest, wann sie anhält
  (Pegel, Phase oder Schadensereignis wie „Wand bricht ein“) und was dann steht, je nach gewähltem Material. Jeder Stopp dauert `STOP_SECONDS` (20 s),
  unten läuft ein Balken herunter, „Weiter“ überspringt ihn. Technisch `stage.setPaused(true)`.
- **Ergebnis**: Weißer Raum (`stage.setWhiteRoom`), das Haus erscheint ganz und wird dann nach oben auseinandergezogen (`stage.setExplode`).
  Die Bauteile sind im Bild und unten antippbar (`stage.pick`). „Rundgang starten“ fährt die Kamera nacheinander zu Fundament, Wänden, Dach und
  Besonderheit (Nahaufnahme, was kaputt ging und warum, aus `damageInfo()` und `V3.WARUM`); „Übersicht“ führt jederzeit zurück.
- `spiel3/haus3d.js` und `spiel3/flut.js` sind Kopien der Dateien aus `spiel2/` mit Erweiterungen; Bibliotheken, Modelle, Daten und Schadensmodell
  kommen aus `spiel2/`. Zum Testen einzelner Seiten: `spiel3/josua.html?seite=t1&antw=1,3,0,0&grund=char` (Seiten: start, szenario, challenge,
  geo, char, real, b0–b3, haus, sim, ergebnis, t0–t3). Zahlenquellen stehen am Anfang von `inhalt.js`.

Stand der Variante „Josua“ nach der Überarbeitung: Fortschritt nur als Striche (Einleitung, Aufbau, Simulation, Ergebnis); Weiter = dunkles Grau,
Zurück = helles Grau. Lage und Chars sind eine Fläche beziehungsweise Infotafel links, rechts der Blick aufs Grundstück (beim Wechsel ändert sich nur
der Hintergrund). Realitäts-Check mit Piktogramm und Balken, Quellen über das Buch-Symbol unten rechts (`V3.SRC` in `inhalt.js`). Beim Bauen links die
Liste, rechts die Infotafel. Zusammenfassung und Ergebnis werden direkt im 3D-Bild angetippt; antippbare Bauteile glänzen nacheinander
(`stage.setPartFx`), im Rundgang sind die anderen ausgegraut, Rauszoomen per Knopf oder Zwei-Finger-Zusammenziehen. Im Ergebnis läuft kein Wasser und
keine Schadenssimulation mehr (alles eingefroren). Simulation: Kamera steht, Stopps dauern 15 s.

### Josua's Varianten

Startseite › „Version 3 · Varianten“ › „Josua's Varianten“ (oder `spiel3/josua.html?modus=varianten`). Zeigt nur die fünf Seiten des Hausbaus
(Fundament, Wand, Dach, Besonderheit, Vorschau). Die Auswahl hat ein Icon je Bauteil, die Erklärung erscheint erst nach dem Antippen.
Den Pegelstab (höchster gemessener Pegel) gibt es hier nicht.
Im Entwicklermenü (Taste E) wählt man eine **Vorlage**; die Wahl wird im Browser gemerkt. Die normale Variante „Josua“ bleibt davon unberührt.

- **Original**: alles frei einstellbar: **Position** (unten, links, rechts, oben), **Darstellung** (Weißer Kasten, Einzelkarten, Runde Knöpfe,
  Dunkles Glas, Randfläche), Glanz am Haus auf der Vorschau (standardmäßig aus), Bau-Animation, Querschnitt-Bilder, Randeffekt, Fokus.
  Neue Möglichkeiten: Liste und Icons in `spiel3/varianten.js`, Aussehen in `spiel3/varianten.css`.
- **Vorlage 1** (`spiel3/vorlage1.js`, `vorlage1.css`, `vorlage1-bilder.js`): fest gestaltet, das Menü zeigt nur Seiten und Vorlage. Statt des
  Fortschritts steht oben die Frage, unten liegt eine Fläche bis an den Rand (Zurück, vier Auswahlen, Weiter). Links fährt die Infotafel herein:
  Überschrift, Strich, „Was ist …?“, „Wie ist es aufgebaut?“ mit beschriftetem Querschnitt, unten Kreis (Kosten oder Verbreitung) und
  „Mehr Infos“ (Pop-up). Alles erscheint nacheinander (Zeiten: `infoInhalt` in `vorlage1.js`, `TAKT` in `vorlage1-bilder.js`). Die Tafel fährt
  immer erst ganz hinaus, bevor die nächste kommt.
  Querschnitte und Texte (Entwürfe) je Bauteil stehen in `vorlage1-bilder.js`.
- **Vorlage 2** (`spiel3/vorlage2.js`, `vorlage2.css`, `vorlage2-bilder.js`): Kopie von Vorlage 1, aber Frage, untere Leiste, Infotafel und Pop-up sind
  freistehende, leicht abgerundete Kästen, durchscheinend mit Unschärfe (Werte oben in `vorlage2.css`: `--v2-rand`, `--v2-ecke`, `--v2-flaeche`,
  `--v2-glas`). Beide Vorlagen sind unabhängig voneinander.
- **Vorschau in Vorlage 1 und 2:** unten nur „Zurück“ (links) und „Flut starten“ (Mitte). Von jedem Bauteil führt ein Strich zu einer kleinen
  Box links oder rechts mit der gewählten Variante; Box oder Bauteil antippen = neu wählen. Gemeinsame Logik in `spiel3/marken.js`
  (Lage je Bauteil: `LAGE`), die sichtbaren Punkte liefert `partSamples` in `haus3d.js`, Aussehen je Vorlage in deren CSS.
- **Seitliche Infoleiste** (Vorlage 5, `spiel3/vorlage5.*`): erster Stand nach der Teambesprechung. Weißes Glas, große einzelne Knöpfe unten,
  Markierungsfarbe ohne Strich, eine Infotafel mit „Mehr Infos“, „Flut starten“ wird einmal angetippt (mit kurzer Wasseranimation).
- **Runde Pfeile und farbige Symbole** (Vorlage 6, `spiel3/vorlage6.*`): aktueller Stand, wird in Version 5 benutzt. Wie 5, aber „Zurück“ und
  „Weiter“ sind nur Kreise mit Wort darunter, angetippte Symbole werden farbig (`FARBE` in `varianten.js`), keine Wasseranimation.
  Oben in der Mitte ein schlichter Stepper aus fünf Strichen: frühere Schritte sind antippbar, nach vorne geht es nur über „Weiter“.
  Offene Punkte sind im Entwicklermenü umschaltbar (Liste `WAHL` in `vorlage6.js`).
- Namen der Vorlagen im Menü: Freier Baukasten (früher „Original“), Randflächen (1), Schwebende Kästen (2), Einzelne Glasknöpfe (3),
  Zwei Infofenster (4), Seitliche Infoleiste (5), Runde Pfeile und farbige Symbole (6). Dateinamen und Kennungen (`v1` …) bleiben.
- **Entwicklermenü** (`spiel3/devmenu.js`, `devmenu.css`): Fenster in der Mitte mit einklappbaren Abschnitten, Dropdowns und Schaltern.
- Eine weitere Vorlage ist eine eigene Datei, die sich mit `Varianten.vorlage({ id, name, fest, aim, buildPage, housePage })` anmeldet und in
  `josua.html` vor `josua.js` geladen wird.

## Version 4, Simulation Bangladesch (`spiel4/simulation.html`)

Startseite › „Version 4“ › „Simulation“. Der hintere Teil von Version 3 „Philipp“ für sich: Die Seite startet direkt mit der
Flut-Simulation (Stopps), danach Ergebnis und Rundgang. Keine Szenariowahl, kein Bauen; Grundstück ist immer das Festland.
Das Haus wird zufällig zusammengestellt, „Neue Simulation“ im Ergebnis würfelt ein neues. Zum Testen ein festes Haus: `?antw=1,3,0,0`.
Nach der Simulation (`spiel4/ergebnis.js`, `ergebnis.css`): Die Punkte werden nacheinander aufgedeckt (Stabilität, Flutschutz, Gesamtkreis, Zusatzinfo
Materialverfügbarkeit), dann „Was ist passiert?“, dann je Bauteil drei Schritte: Schaden am 3D-Haus (Schalter „Vor/Nach der Flut“), zwei bewegte
Grundregeln und ein Quiz. Beim Wechsel zum nächsten Bauteil fährt die Kamera hinüber, die neue Tafel erscheint etwas verzögert. Die Querschnitt-Bilder stehen in `spiel4/szenen.js`; Rangfolge fürs Quiz in `rankOf`, Begründungen in `WHY_BEST`,
Grundregeln in `LEARN`. Danach folgt die Übersicht mit antippbaren Bauteilen und Quiz-Stand.
`simulation.js` und `simulation.css` sind Kopien aus `spiel3/` (Philipp); 3D, Flut, Stopp-Texte und Daten kommen aus `spiel3/` und `spiel2/`.

Anders als in Version 3 beginnt die Simulation hier mit einer Ankündigung (Juli, Flut angekündigt; `ANNOUNCE_S`) und einem Kameraflug. Links stehen oben die Uhrzeit (Zeitraffer), darunter ein Pegelstab
und unten Wind und Regen; die Marke „Ufer“ zeigt, ab wann der Fluss auf dem Grundstück steht. Die Uhr rechnet mit etwa 25 cm Anstieg pro Tag (`RISE_CM_PER_DAY` in `simulation.js`), danach steht
das Wasser 5 Tage. Wind und Regen sind Modellwerte. Die Stopps (`SIM_STOPS`: kurzer Text und bewegtes Bildchen) haben mindestens `GAP_S`
Sekunden Abstand; in dieser Pause entsteht kein neuer Schaden (`stage.setDamageHold`, `spiel2/schaden.js`). Die Kamera fährt erst heran,
dann läuft der Schaden in Zeitlupe (`stage.setSpeed`, `spiel3/haus3d.js`).
Solange eine Karte steht, steht auch die Zeit (Uhr, Pegel, Wetter, Wasser, Zeitbalken oben); nur die Schadensanimation läuft.
Die Karten haben keinen Knopf: Die Leiste zeigt, wann es weitergeht (`STOP_SECONDS`). Ein Punkt mit Strich zeigt vom Bauteil zur Karte (`anchorFor`).
Beim ersten Dachschaden reißt ein Stück vorn gezielt ab (`stage.roofTearSpot`, `stage.tearRoof`).
Vom Sturm weggerissene Dachteile wehen aus dem Bild, statt zu Boden zu fallen (`stage.setBlowAway`).
Wandbruch und Dachknick warten, bis die Kamera da ist (`stage.setDamageStaged`, `stage.playDamage`); das einknickende Stück leuchtet.
Vor jedem Heranfahren zeigen sich Vorboten (Risse, erste Steine oder Ziegel; `TEASE_S`, `stage.hintDamage`, `stage.hintRoof`).
Karten gibt es nur für das, was schiefgeht, jede mit rotem Warnzeichen.
Beim Einsturz kippen erst die Wandreste nach außen, dann fällt das Dach (gilt auch für Version 2 und 3). Im Ergebnis steht das Haus wieder heil da,
der Pegelstab in der 3D-Welt entfällt.
Steht das Wasser im Haus, sagt eine eigene Karte das mit Hausschnitt. Stürzt das Haus ganz ein, kommt nur noch diese eine Karte,
danach geht es direkt ins Ergebnis.

## Version 5, alles zusammen (`spiel5/`)

Startseite › „Version 5 · Gesamt“. Die drei Teile des Teams hintereinander, **auf einer Seite**
(`spiel3/josua.html?modus=varianten&ablauf=gesamt&start=einfuehrung`), verbunden in `spiel5/ablauf.js`. Die 3D-Welt wird nur einmal beim Start
geladen; Hausbau und Flut benutzen dieselbe.

1. **Einführung** (Jeremy): `spiel5/einfuehrung.html`, Kopie von `spiel4/einfuehrung-bangladesch-spielstil.html` (Stand 05.12.). Liegt als Rahmen über der
   fertig geladenen 3D-Welt. „Haus bauen“ auf Folie 7 blendet sie aus.
2. **Hausbau** (Josua): immer „Runde Pfeile und farbige Symbole“ (Vorlage 6). Keine Kopie: Änderungen dort wirken auch in Version 5.
3. **Flut und Ergebnis** (Philipp): `spiel5/flut-teil.js` (aus `spiel4/simulation.js`, `szenen.js`, `ergebnis.js`, Stand 04.12.) mit `simulation.css`
   und `ergebnis.css`. Übernimmt die 3D-Welt samt gebautem Haus. `spiel5/flut.html` zeigt nur diesen Teil. Nach der Dankeseite lädt die Seite neu
   und beginnt wieder mit der Einführung.

Änderungen an Einführung oder Flut in `spiel4/` erscheinen **nicht** von selbst in Version 5; sie müssen in die Kopien übernommen werden.
Das Entwicklermenü (Taste E) springt in alle drei Teile.

# Bassgitarre in Musikwerkzeug — Übergabeplan (Phase 2–4)

> **Status:** **Phase 1 ist vollständig umgesetzt, getestet und in `main` gemerged (`app-v153`, `sounds-v2`).**
> Dieses Dokument übergibt **Phase 2, Phase 3 und Phase 4** mit allen verbindlichen Entscheidungen, bestehenden Schnittstellen und Abnahmekriterien.
>
> **Stand 13.12.2026 (`app-v154`): Phase 2, 3 und 4 sind umgesetzt.**
> - Bass-Studio: Stufen Einstieg/Mittelstufe/Profi, 19 Lektionen Stufe 2 (2.1–2.19) und 12 Lektionen Stufe 3 (3.1–3.12), 16er-Raster mit Notenlängen, Pocket-Anzeige mit Mikrofon (Onset → `evalPocket`), Klavier-Begleitung, Spannungsbogen eines Sets (8 Abschnitte).
> - Üben mit Filter „Bass“: Mitspielen (Bass-Bild, Mikrofon hört den Basston), Auswendig, Improvisieren (Umschalter Gitarre/Bass, `bassLicks`), Untermalung (Grundton/Orgelpunkt/Swell/Puls, Anlauf V7 oder Leitton), Griffbrett-Finder, Bass-Gehörtraining (Basston, Slash-Chord, Intervalle), Übergang zeichnen (Walk-Up, Walk-Down, chromatisch).
> - Liederbuch: Bass-Ansicht und Nashville-Stufen nur im Bass-Modus, Bass-Griffbrett im Akkord-Popup; Mix mit Bass-Spur Klavier/E-Bass/Ohne.
> - Phase-1-Fehler behoben: `ensureCtx` fehlte, Start im Bass-Studio lief nicht.
> - Tests: `tests/bass.test.cjs` (20 Tests), `tests/bass-browser.cjs` (Playwright, 360×640, 390×844, 1280×860, 0 Fehler).

---

## 1. Verbindliche Nutzer-Entscheidungen (nicht ändern!)

1. **Klang-Engine — Beides (Hybrid, 100 % Store-kompatibel ohne GPL):**
   - Echte gemeinfreie **CC0-1.0 E-Bass-Samples** (`sounds/bass-23.mp3` … `bass-56.mp3`, `bass-m28.mp3`, `bass-m38.mp3`, `bass-ghost.mp3` — 15 Dateien, 356 KB, Quelle: *Karoryfer Black And Blue Basses*, siehe `sounds/README.md`).
   - Kombiniert mit **WebAudio-Klangformung**, **Bass-Pedalkette** (`Comp → Octaver → Clean-Blend-Drive → Filter/Chorus → Amp/DI + HPF`) und **Moog Worship Synth-Bass** in `bass-audio.js`.
   - **Keine GPL-Dateien hinzufügen!** Alle neuen Assets müssen CC0 / MIT / eigenentwickelt sein, damit `ios-app/scripts/copy-web.mjs` und `android-app/scripts/copy-web.mjs` alles ohne Sonderfilter mitnehmen.
2. **Umfang — Alle 4 Phasen komplett:** Phase 1 ist fertig; Phase 2, 3 und 4 folgen nacheinander mit Tests & Browser-Prüfung.
3. **Saitenzahl — 4-Saiter Standard + globaler 1-Klick-Schalter (`bass.rig`):**
   - Standard ist `4` (`E–A–D–G`), umschaltbar auf `4d` (`Drop D`) und `5` (`5 Saiten H–E–A–D–G`).
   - Persistiert in `localStorage.getItem('bass.rig')` und `BS.rig`, bidirektional synchron mit dem Stimmgerät (`bsSyncFromTuner` / `bsApplyRigToTuner`).
   - **Alle neuen Bass-Module in Phase 2–4 müssen denselben globalen `BS.rig` / `bass.rig` respektieren!**
4. **Nashville Numbers (Stufen) im Liederbuch — Nur im Bass-Modus:**
   - Gitarre, Klavier und Live-Leitung bleiben **völlig unverändert**.
   - Slash-Basston-Hervorhebung (`D/`**`F#`**), Stufen-Ansicht (`1 · 5/7 · 6m · 4`) und Bass-Griffbrett-Popover erscheinen im Liederbuch **ausschließlich**, wenn der Nutzer den Bass-Modus im Lied-Menü einschaltet.
5. **Ruhige Navigation behalten:** Die 7 Haupt-Tabs (`Stimmen · Metronom · Griffe · Klavier · Lieder · Üben · Rhythmus`) werden **nicht** erweitert.

---

## 2. Was in Phase 1 bereits existiert (Wiederverwenden!)

| Datei / Bereich | Bereitgestellte APIs & Funktionen |
|---|---|
| `bass-theory.js` (`BassTheory`) | `RIGS` (`4`, `4d`, `5`), `getRig()`, `normPc()`, `noteName()`, `parseNotePc()`, `parseChord()` (inkl. `isSlash`, `bass`), `nashvilleChord(symbol, keyPc)`, `degreeName()`, `fretMidi()`, `fingerForFret()` (`1-2-4` in Bund 1–4, `1-2-3-4` ab Bund 5), `positionsForPc()`, `bestBassPosition()`, `worshipBox(rigId, keyPc)`, `buildTransition(fromMidi, toMidi, keyPc, 'diatonic' \| 'chromatic')`, `evalPocket(deltaMs, toleranceMs)` |
| `bass-data.js` (`BassData`) | `KEYS`, `LESSONS` (7 Stufe-1-Lektionen), `PEDALS` (5 Bass-Pedale), `BASE_FX`, `PRESETS` (7 Presets inkl. `warm`, `punch`, `sub`, `synth`, `vintage`, `slap`, `prayer`), `GEAR` (5 Praxis-/Gottesdienst-Ratgeber) |
| `bass-audio.js` (`BassAudio`) | `loadSamples(ctx)`, `ensureGraph(ctx, fx)`, `applyParams(fx, now)`, `setVoiceOpts({ pickup, zone, fx })`, `playNote(ctx, midi, t, { dur, vel, mute, ghost, legato, slideToMidi, mono, fx })`, `stopAll(t)` |
| `practice.js` | `Practice.coach('bass', ...)` (15-Min.-Tagesplan über Stufen 0–2) |
| `index.html` | `#prInst` (4 Buttons inkl. `data-inst="bass"`), `PR_GRP` (`b`), `#prBass` Bass-Studio (Tabs `play` / `sound` / `gear`, globales `#bsRig`, interaktives 4-/5-Saiter SVG `#bsFb`, Zupfhand `#bsHand` mit `Z`/`M` + Floating Thumb + Zone, Pedalboard `#bsBoard`), Tuner (`BEAD` + `#tunerBassTip` + Rig-Sync), Wegweiser (`tuner-bass`, `pr:bass`, `GD_PATHS.bass`) |
| `tests/bass.test.cjs` | 11 Unit-Tests für `BassTheory`, `BassData`, 15 CC0-Samples & `Practice.coach('bass')` (läuft in `.github/workflows/ci.yml`) |
| `sw.js` | `VERSION = 'app-v153'`, `SOUNDS_VERSION = 'sounds-v2'` (Cache-Split) |

---

## 3. Offene Phasen zur Umsetzung

### Phase 2 — Mittelstufe: Kick-Pocket, Grooves, Läufe & Live-Mikrofon
**Ziel:** Vom reinen Grundton-Spieler zum groovenden Bassisten, der mit der Kick-Drum einrastet, Übergänge/Läufe spielt und per Mikrofon live Rückmeldung zu Tonhöhe + Timing bekommt.

1. **Visuelles Kick-Drum + Bass „Pocket-Grid“ & Live-Pocket-Meter (in `#prBass`):**
   - 16tel-Raster über dem/unter dem Griffbrett: obere Zeile **Kick & Snare**, untere Zeile **Bass-Notenlängen-Balken** (sichtbares Sustain vs. Staccato vs. bewusste Mute-Pause `x`).
   - **Live-Mikrofon-Modus („Zuhören / Im Pocket“):** Nutzt die bestehende Bass-Tonhöhenerkennung (`F_MIN_BASS = 28 Hz`, `detectBest(..., bass=true)` aus `index.html`) + Latenzkorrektur (`rhOffset` / eigene Kalibrierung) + `BassTheory.evalPocket(deltaMs)`.
   - Zeigt nach jedem Anschlag ruhig an: *Etwas früh (treibend)* · **Im Pocket (grün)** · *Etwas spät (laid-back)* + erkannten Ton.
2. **Stufe-2-Grooves & Übungen (`bass-data.js` + Stufe-Wähler `Einstieg | Mittelstufe | Profi` in `#prBass`):**
   - **Technik-Übungen:** Spinnen-/Unabhängigkeits-Übung (`1–2–3–4`, Saitensprünge mit Tempo-Steigerung), Notenlängen-Vergleich (*Legato 100 %* vs. *Normal 75 %* vs. *Staccato/Palm-Mute 35 %*), Ghost Notes (`x`).
   - **Modern Worship Grooves:** Ballade (68 BPM), Midtempo-Drive (76 BPM), Upbeat-Praise (124 BPM), 6/8-Hymne — jeweils mit Grundton/Quinte/Oktave-Varianten & Schlagzeug/Klavier-Begleitung.
   - **Allgemeine Stil-Bibliothek:** Pop/Indie (Synkope), Rock (Achtel-Drive), Funk/Soul (16tel + Ghost Notes), Blues-Shuffle (12-Takt-Box), Reggae One-Drop (Eins weglassen!), Latin/Bossa Nova.
   - **Systematische Bass-Läufe:** Diatonische Walk-Ups (`C → D → Em`), Walk-Downs (`G → F# → Em → D → C`), chromatische Annäherung (`4+ → 1`), Terz-/Quint-Umkehrungen, Zeilenende-Fills (3 Takte ruhig → Takt 4 Fill), Bridge-Aufbau-Läufe.
3. **`#prImpro` („Improvisieren & Läufe“) für Bass erweitern:**
   - In `PR_GRP`: `impro: 'gb'` freischalten.
   - Automatisch auf Bass-Griffbrett (`BS.rig`: 4 Saiten / Drop D / 5 Saiten) umschalten, wenn aus `Üben › Bass` gestartet (oder per Instrument-Umschalter `Gitarre | Bass`).
   - Zeigt Bass-Akkordtöne (Grundton, Quinte, Oktave, Terz), gestrichelten Zielton des nächsten Akkords (`d-next`), Skalen und **kuratierte Bass-Läufe & Worship-Übergänge** (abspielbar über `BassAudio.playNote`).
4. **`#prPlay` („Mitspielen“) für Bass erweitern:**
   - In `PR_GRP`: `play: 'gpb'`, `memo: 'gpb'`.
   - Bei aktivem Bass-Filter: zeigt kompaktes 4-/5-Saiter-Bass-Griffbild statt Gitarren-Akkorddiagramm, spielt Klavier + Schlagzeug (ohne Klavier-Bass-Verdopplung) und prüft per Mikrofon (`F_MIN_BASS = 28 Hz`) den gespielten Basston inkl. *Warten*, *Steigern* und *A–B Loop*.

---

### Phase 3 — Liederbuch (Nur-Bass-Modus) & Modern Worship Pro (Stufe 3)
**Ziel:** Volle Integration im Gottesdienst-/Band-Alltag (Liederbuch + Untermalung/Modulation) und Profi-Inhalte für Fortgeschrittene.

1. **Liederbuch (`#viewSongs`) — strikt nur im Bass-Modus:**
   - Im Lied-Menü (`#sbMoreSheet`) ein Schalter **„Bass-Ansicht“** (`localStorage`: `songbook.bassMode`, Standard `false`).
   - **Nur wenn aktiv:**
     - Slash-Chords heben den Basston klar hervor (`D/`**`F#`**).
     - Zusätzlicher 1-Klick-Umschalter **„Stufen (Nashville)“** (`1 · 5/7 · 6m · 4`, berechnet via `BassTheory.nashvilleChord(sym, songKeyPc)` — **nur sichtbar im Bass-Modus**, Gitarre/Klavier/Live-Leitung bleiben komplett unberührt!).
     - Akkord-Popover (`sbPop`) zeigt bei aktivem Bass-Modus das synchronisierte 4-/5-Saiter/Drop-D-Griffbrett inkl. Grundton/Slash-Ton, Quinte, Oktave und Übergangston zum nächsten Akkord im Lied (antippbar mit `BassAudio`).
   - **Band-Begleitung (`band.js` + `#sbAcc`):**
     - Im Mix-/Begleitungsbereich 1-Klick-Option **„Ohne Bass“** (Play-Along: Klavier rechte Hand + Pad + Drums) und optional **E-Bass-Spur** (`BassAudio`) statt reiner Klavier-Linke-Hand.
2. **Untermalung & Übergänge (`#prPray`) für Bass:**
   - In `PR_GRP`: `pray: 'gpb'`.
   - Wenn Bass aktiv: zeigt Bass-Linien für Lobpreis-Schleifen (`1 – 5/7 – 6m – 4`), **Orgelpunkt / Pedal-Point** (`D → G/D → A/D → Hm/D`), **Gebets-Swells** (mit Sub-Octaver/Chorus) und **Tonartwechsel-Anläufe** (+½ / +1 Ton via chromatischem Leitton oder V7-Auftakt).
3. **Stufe 3 „Fortgeschrittene & Profis“ in `#prBass` (`bass-data.js`):**
   - **Interaktiver Worship Dynamic Arc (`BS_ARC`):** Anklickbare Song-Energie-Kurve (*Intro/Tacet → Strophe 1 → Strophe 2 → Pre-Chorus → Refrain → Bridge-Aufbau → Großer Refrain → Down-Chorus/Gebet*) — jeder Klick spielt Stil, Lage & Klang vor.
   - **Modern Worship Pro:** 5-Saiter-Voice-Leading (Bund 3–8 ohne Sprünge, wann tiefes H/C/D einsetzen), Spontan-Transponieren mit Nashville Numbers, Gospel Passing Chords (`1 → 1/3 → 4 → #4°7 → 5 → 5/7 → 6m`, `IV/5` wie `G/A`), Synth-Bass-Hybrid (E-Bass ersetzt Synth vs. E-Bass *zusammen mit* Backing-Track-Synth).
   - **Allgemeine Profi-Techniken:** Walking Bass (2-Feel & 4-Feel über II–V–I und Blues), Modale Fills (Dorisch, Mixolydisch, Lydisch), Double Stops / Dezimen (`1+10`) & Flageoletts (Bund 12/7/5), Slap & Pop (Daumen-Bounce, Oktav-Pop, Ghost-Slaps), ungerade Takte (`6/8`, `5/4`, `7/8`) sowie Live-Mix & In-Ear-Praxis.

---

### Phase 4 — Griffbrett- & Gehörtraining, Polishing & Store-Sync
**Ziel:** Interaktive Drills für Bass-Sicherheit und finale Qualitätssicherung.

1. **Griffbrett-Finder & Bass-Gehörtraining (`#prDrill` / `#prDraw` für Bass):**
   - In `PR_GRP`: `quiz: 'gpb'`, `draw: 'gpb'`.
   - **Griffbrett-Quiz (Bass):** „Finde das F# auf der E-Saite“ / „Spiele alle C bis Bund 12“ — lösbar durch **Antippen am 4-/5-Saiter-Griffbrett ODER echtes Mikrofon**!
   - **Bass-Gehörtraining (`ear`):** Grundton im Akkord heraushören, **Slash-Chord erkennen** (`C` vs. `C/E` vs. `C/G`), Bass-Intervalle (Oktave, Quinte, gr./kl. Terz, b7).
   - **Übergang zeichnen (`draw`):** „Setze einen Walk-Up von C nach Em“ — Nutzer tippt Ziel-/Durchgangstöne am Bass-Griffbrett, App prüft und spielt den Lauf vor.
2. **Release- & Qualitätssicherungs-Checkliste (vor jedem Merge Pflicht!):**
   - `sw.js`: `VERSION` hochzählen (`app-v154` ff.) bei jeder Code-Änderung; neue Dateien in `APP_SHELL` (bzw. `SOUND_SHELL` für neue MP3s).
   - `tests/bass.test.cjs` um Tests für alle neuen Phase-2/3/4-Funktionen erweitern.
   - Alle Tests müssen grün sein:
     ```bash
     node tests/piano.test.cjs
     node tests/reliability.test.cjs
     node --test tests/bass.test.cjs
     ```
   - Statische CI-Checks (`.github/workflows/ci.yml`): JS-Syntax (alle `.js` + Inline-`<script>`), balancierte CSS-Klammern, 0 doppelte HTML-IDs, `sw.js`-Vollständigkeit.
   - Store-Bundles prüfen: `node ios-app/scripts/copy-web.mjs && node android-app/scripts/copy-web.mjs` (0 GPL-Lecks, alle Bass-Assets enthalten).
   - Live-Browser-Audit auf `360×640`, `390×844` und Desktop: **0 Console-/Page-/Netzwerkfehler**.

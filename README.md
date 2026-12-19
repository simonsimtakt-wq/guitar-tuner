# Musikwerkzeug

Werbefreies Musikwerkzeug für Gitarre, Bass, Streicher und Bläser: Stimmgerät, Metronom, Grifftabelle und Schlagmuster-Trainer in einer App.
Läuft im Browser und lässt sich auf iPhone, iPad und Android wie eine App installieren. Sobald die Einstellungen die Offline-Bereitschaft anzeigen, funktionieren Übungswerkzeuge, Liederbuch und Klänge ohne Netz. Geräteübergreifende Live-Sitzungen setzen eine Internetverbindung und einen eingerichteten [Live-Dienst](live/EINRICHTUNG.md) voraus.

[Musikwerkzeug](https://simonsimtakt-wq.github.io/guitar-tuner/) · [Einklang](https://simonsimtakt-wq.github.io/guitar-tuner/#einklang)

**iOS-App (TestFlight/App Store):** [`ios-app/`](ios-app/README.md) verpackt diese Web-App mit Capacitor als iPhone/iPad-App, mit Schritt-für-Schritt-Anleitung.

**Vorführung:** https://simonsimtakt-wq.github.io/guitar-tuner/demo/ zeigt die echte App als ablaufende, klickbare Präsentation mit Texten und Klängen, dazu alle Funktionen nach Bereichen. Mit [Übungsweg](https://simonsimtakt-wq.github.io/guitar-tuner/demo/#weg) direkt in den 15-Minuten-Plan springen. Die App läuft dort im Demo-Modus (`index.html?demo`): Speicher nur im Arbeitsspeicher, kein Service Worker, simuliertes Mikrofon. Die Szenen stehen in `demo/index.html` (`SCENES`); fehlt ein Element nach einer Änderung der App, wird der Schritt übersprungen.

## Flügel ab v199

Bei 440 Hz prüft die App beim ersten Klaviereinsatz Lune Physical aus [Open Grand](https://github.com/o-zhu/open_grand/tree/8aa6c99ad8cb01b16147bf3aa70ed3ee45daa76b/src/audio). Ein Worker misst vier Blöcke mit je 8192 Frames unter mehrstimmiger Last bei 44,1 oder 48 kHz. Bleibt jeder Block unter 45 % seiner Wiedergabezeit und liefert das Modell ein gültiges Signal, übernimmt ein AudioWorklet die Klangerzeugung. Modell und Rechenkern benötigen zusammen rund 3,18 MB. Der Browser lädt sie beim ersten Klaviereinsatz und speichert sie bei verfügbarem Platz für die Offline-Nutzung. Test mit `node tests/physical.cjs`.

Bei fehlender Unterstützung, zu hoher Last, einem Fehler oder abweichender Stimmung nutzt die App Lune II mit 33 aufgenommenen Tönen in drei Anschlagstärken und Konzertsaal (rund 10,83 MB). Während des Ladens bleibt das kleinere Klavier verfügbar. Die nativen Pakete enthalten beide Flügel.

Die bearbeiteten Aufnahmen stammen aus Open Grand (Lune II) und dem bitKlavier Grand aus Princeton. [Mitwirkende, Änderungen und Lizenz](sounds/grand/NOTICE.txt) · [Klangpaket bauen](tools/build-grand.py). Der Browsertest läuft mit `node tests/grand.cjs`.

## Geführt üben ab v191

Unter **Üben → Tagesplan** stehen die geführten Lektionen für Klavier, Keys, Gitarre, Bass, Rhythmus, Cajón und Gesang. Bei der Klavierlektion „Ruhige Begleitung in D-Dur“ zuerst links spielen, dann rechts und anschließend mit beiden Händen. „Mit Klick“ zählt ein. Die Einschätzung am Ende bestimmt den nächsten Übungsvorschlag. Der Lernstand bleibt lokal und ist im Backup enthalten.

**MIDI-Keyboard** in den Einstellungen verbinden. In der Klavierlektion folgt die Anzeige dem gezeigten Griff in der vorgesehenen Oktave. Ohne Klick bestimmt der Spieler das Tempo. Beim freien Mitspielen sind Umkehrungen möglich. Mit eigenem Keyboardklang den App-Ton ausgeschaltet lassen. „Trennen“ beendet die Eingabe. Touch funktioniert auch ohne MIDI.

Die Webversion benötigt einen Browser mit Web MIDI. Die nativen Anschlüsse sind erst in einem neu gebauten Store-Paket enthalten. Für die Abnahme je Gerät USB anschließen, D und G mit gemeinsamem D wechseln, das Pedal testen, während eines Akkords abziehen, einen Kopfhörerwechsel prüfen und nach einer Unterbrechung mit Klick wieder einsteigen.

## Funktionen

### Stimmgerät
- Instrumente: Gitarre, Bass (4 und 5 Saiten, tiefes H), **Streicher** (Geige, Bratsche, Cello, Kontrabass, Gambe; mit 5-Saiter, Solo-Stimmung, 7-saitiger Gambe) und **Bläser** (Holz: Querflöte, Sopran- und Altblockflöte, Oboe, Klarinette, Bassklarinette, Fagott, vier Saxophone; Blech: Trompete, Flügelhorn, Horn, Tenorhorn/Bariton, Posaune, Euphonium, Tuba). Transponierende Instrumente zeigen den gegriffenen Ton, Schalter „klingend“ zeigt den klingenden (z. B. Posaunenchor)
- Automatische Tonerkennung über das Mikrofon: grobe Erkennung (YIN) plus Feinmessung über viele Schwingungen (NSDF), auf etwa 1 Cent genau, auch bei leisen und ausklingenden Saiten; unsichere Messungen werden verworfen statt falsch angezeigt
- Zeiger mit Cent-Anzeige und Hinweis („Saite etwas spannen“)
- Kopfplatte mit Wirbeln: jeder Wirbel zeigt seinen Zielton (Gitarre 3+3, Bass 2+2 bzw. 3+2, Geige wie am Schneckenkopf), die erkannte Saite leuchtet auf, gestimmte Saiten bekommen ein Häkchen
- Wirbel oder Ton antippen spielt den Referenzton (Bläser: gegriffene Töne); Streicher und die meisten Bläser spielen echte Aufnahmen (CC0, VSCO 2 CE, siehe sounds/README.md), exakt auf den Zielton gestimmt und auch offline verfügbar
- Stimmungen für Gitarre (Standard, Drop D, Halbton/Ganzton tiefer, Drop C, DADGAD, Open G, Open D, Open E) und Bass (Standard, Drop D/Drop A, Halbton/Ganzton tiefer); Wirbel und Notennamen folgen der Stimmung
- Auto-Schalter: an erkennt die Saite selbst, aus misst immer gegen die am Wirbel gewählte Saite (nochmal tippen spielt den Ton)
- Anzeige unter der Skala umschaltbar: Welle oder Verlauf (Tonhöhe der letzten Sekunden in Cent)
- Oszilloskop: leuchtende Live-Wellenform des Mikrofons, wird stufenlos ruhiger und gleitet nach Grün, je näher der Ton am Ziel ist (auf sehr kleinen Bildschirmen ausgeblendet)
- Display bleibt an, solange die App offen ist (Wake Lock, auf dem iPhone zusätzlich ein stilles Mini-Video); in den Einstellungen abschaltbar
- Kammerton frei einstellbar von 415 bis 466 Hz (Plus/Minus, gedrückt halten läuft weiter), Schnellwahl 432, 438, 440, 441, 442, 443 Hz

### Metronom
- Tempo per Drehregler, Tap-Tempo (Knopf „Tap“ links neben Start, zeigt die Zahl der Tipper) und Plus/Minus; häufige Song-Tempi rasten ein (fest bei 60, 80, 90, 100, 120, 128, 140, 174, leicht bei weiteren)
- Taktarten 2/4 bis 12/8, Betonung der 1, Achtel mit eigener Lautstärke, Rechts-Links-Wechsel
- Klicks: Holz, Weich, Glocke, Digital
- Begleitung: Rock, Shuffle, Swing, Bossa Nova, Latin, Walzer, Ballade, Ballade 6/8, Pop, Funk, Disco, Reggae
- Echtes Schlagzeug: alle Begleitungen spielen Aufnahmen eines einzigen Schlagzeugs („Big Rusty Drums“, gemeinfrei; mehrere Anschlagstärken, abwechselnde Schläge); Swing mit Ride-Becken, Hi-Hat-Fuß auf 2 und 4, leiser Bassdrum und Snare-Akzenten, das Swing-Gefühl passt sich dem Tempo an
- Optischer Klick (Rahmen oder Blinken) mit Farbe, Stärke, Rahmenbreite und „nur auf der 1“
- Lautlos-Taste, Setlisten mit Titel, Tempo und Taktart
- Fächermenü (farbiger Knopf zwischen Ton und Sichtbar): Antippen eines Blatts klappt alle Optionen auf (Takt, Begleitung, Klang, Sichtbar, Unterteilung), Lautstärke als Regler, „Mehr…“ öffnet alle Einstellungen
- Einstellungen lassen sich verschieben und auf- und zuklappen
- Tablet: Einstellungen dauerhaft eingeblendet, im Querformat zusätzlich die Setliste

### Grifftabelle (Gitarre)
- 12 Grundtöne mit deutschen Namen (H und B) und 14 Akkordarten
- Offene Griffe und Barré-Formen mit Fingersatz; die Pfeile wechseln zwischen den Varianten
- Das Griffbild ist spielbar: eine Saite antippen spielt sie einzeln, über die Saiten wischen schlägt an
- Akkord anschlagen, Töne einzeln anhören oder mit dem gewählten Schlagmuster spielen („Muster“)
- Merkliste ganz oben als Schnellauswahl; mit den Pfeilen neben dem Namen oder Wischen über den Namen springt man zwischen den gemerkten Griffen
- Lieder: für jedes Lied eine eigene Griff-Liste (anlegen, umbenennen, löschen mit Rückgängig), Auswahl über den Knopf links in der Merkleiste
- Schreibweise: H ist das deutsche H, sein Erniedrigtes steht immer als Bb (nie als bloßes B), Vorzeichen als # und b. Ab drei verschiedenen Akkorden im Lied richtet sich die Schreibweise nach der Tonart des Lieds (in E-Dur heißt der Akkord G#, in Ab-Dur Ab); vorher wird keine Tonart behauptet
- „Passt als Nächstes“: Vorschläge für den nächsten Akkord nach Stufentheorie. Die Tonart wird aus den Griffen des Lieds geschätzt (Dur und Moll), die Vorschläge stehen nach Häufigkeit sortiert mit ihrer Stufe (z. B. V, IV, vi, ii) da
- Quintenzirkel-Rad: außen Dur, innen die parallelen Moll-Akkorde. Das Rad folgt dem gewählten Griff, er steht oben am Zeiger. Antippen wählt einen Griff, Drehen (mit Schwung) wählt den Griff, der oben einrastet. Farben zeigen die Funktion zum gewählten Griff: Tonika grün, Subdominante blau (links), Dominante orange (rechts), innen jeweils die Parallelen; der wahrscheinlichste nächste Akkord im Lied ist umrandet. „Tasten“ schaltet auf die einfachen Grundton-Knöpfe mit Vorschlagsliste um
- Automatisch merken (Schalter im Lieder-Fenster, an): jeder gespielte oder gewählte Griff kommt ins aktuelle Lied; der Knopf „Merken“ erscheint nur, wenn das aus ist

### Schlagmuster (Bereich „Anschlag“)
- Kopfzeile mit Zähler („6 von 25 · Alle Muster“) öffnet die Liste aller Muster, die Pfeile daneben blättern
- 24 bewährte Muster in fünf Stufen: Einstieg (Viertel, Bass und Akkord, Achtel, Walzer), Grundlagen (Westernschlag, Lagerfeuerschlag, Pop-Rock, Ballade, 3/4, 6/8), Akzente und Dämpfer (Dämpfer auf 2 und 4, Offbeat, Reggae, Palm-Mute-Rock, Shuffle, 6/8 Ballade), Sechzehntel (Galopp, umgekehrter Galopp, Sechzehntel-Pop, Funk), Zupfmuster (Arpeggio, Wechselbass/Travis, Walzer-Arpeggio, 6/8 Arpeggio)
- Darstellung nach der Pendel-Methode: Ab auf den Zahlen, Auf bei „und“; Luftschläge sind blass sichtbar, gedämpfte Schläge mit ×, Bass mit B, Akzente mit >; darunter die Zählweise (1 + 2 + … bzw. 1 e + e)
- Mitlaufende Markierung, hörbares Beispiel (Gitarre) und Klick einzeln abschaltbar, Einzählen, „Steigern“ (alle 4 Takte +4 BPM)
- Mitspielen mit dem Bewegungssensor: Handy in die Schlaghand nehmen und zum Klick frei spielen. Jede Bewegung runter oder hoch schlägt die Gitarre an (Abschlag von den tiefen, Aufschlag von den hohen Saiten, kräftiger = lauter); die App spielt dann nicht vor und wertet nicht. Erkannt wird der Schwung über den Drehsensor, die Richtung lernt die App aus der Beschleunigung. Ohne Sensor schaltet sich die Funktion mit Hinweis ab
- Akkordwechsel zum Üben: aktueller Griff, die Merkliste aus „Griffe“ oder fertige Folgen (Pop in G, Pop in C, Folk in A, Moll), Wechsel jeden Takt oder alle 2 Takte, mit kleinem Griffbild
- Eigenes Muster: 4/4, 3/4 oder 6/8, Achtel oder Sechzehntel, jeder Schlag per Antippen änderbar
- Tempo und Klick-Klang kommen vom Metronom; Kurzanleitung „So übst du“ in der Musterliste

### Klavier
- Spielbare Tastatur mit echten Klavieraufnahmen (Upright Piano, CC0): mehrere Finger gleichzeitig, Wischen spielt über die Tasten, „Halten“ wirkt wie das Pedal; hohe Töne klingen wie am echten Klavier ohne Dämpfer aus
- Übersicht über die ganzen fünf Oktaven (C2 bis C7): Rahmen ziehen oder antippen verschiebt den sichtbaren Ausschnitt; mehr Tasten im Querformat und auf dem Tablet
- Akkorde lernen: der gewählte Akkord (gleiche Auswahl und gleiche Lieder wie bei „Griffe“) ist auf den Tasten markiert, Grundton grün; „Anschlagen“ und „Gebrochen“ spielen ihn vor
- Lagen: Grundstellung, 1., 2. und bei Vierklängen 3. Umkehrung; „Auto“ wählt für jeden Akkord die Lage mit den kürzesten Wegen vom Akkord davor (Stimmführung, z. B. C → G als H-D-G)
- „Bass“ legt den Grundton für die linke Hand eine Oktave tiefer dazu, „Namen“ beschriftet alle Tasten
- Rückmeldung beim Üben: wer den Akkord greift, sieht „✓ richtig“ und welche Lage gespielt wurde
- Am Computer spielen die Tasten A W S E D F T G Z H U J K wie eine Klaviatur

### Liederbuch (Bereich „Lieder“)
- Lieder im offenen [ChordPro-Format](https://www.chordpro.org/): Text mit Akkorden darüber. Unterstützt `{title}`, `{subtitle}`, `{artist}`, `{composer}`, `{lyricist}`, `{key}`, `{capo}`, `{tempo}`, `{time}`, `{copyright}`, Refrain/Strophe/Bridge (`{start_of_chorus}` … , `{chorus}` wiederholt), Kommentare, Tabulatur-Blöcke, mehrere Lieder pro Datei (`{new_song}`).
- Import von .cho/.chopro/.chordpro/.pro/.crd/.txt; reiner Text mit Akkorden in der Zeile darüber wird umgewandelt. Deutsche Notation (H, B = B♭, Fis, Es, kleine Buchstaben = Moll) wird erkannt.
- Transponieren, Kapodaster mit Vorschlag für die einfachsten Griffe, Schriftgröße, automatisches Scrollen (Finger hält an, Bluetooth-Seitenwender: Bild auf/ab, Leertaste), „Nur Text“.
- Takt und Tempo des Liedes (`{time}`, `{tempo}`) stehen einmal im Metronomknopf über dem Text („4/4-Takt · 90 BPM“, bei nur einem Wert dieser, sonst „Metronom“); antippen startet das Metronom damit, nochmals antippen stoppt es.
- Modulieren ab der Lesestelle (schwebende Tasten rechts unten, „ab hier“): „+½ Ton“ hebt um einen Halbton, „+1 Ton“ um einen Ganzton, mit Übergangsakkord; Rückgängig im Hinweis, „↺ Tonart“ zurück zur Ausgangstonart. Das Tonart-Feld oben transponiert dagegen das ganze Lied.
- Akkord antippen zeigt den Griff und spielt ihn. „Üben“ legt die Akkorde als Lied in Griffe an (damit auch Klavier und Anschlag).
- Eigene Lieder: anlegen, bearbeiten, löschen (mit Rückgängig), als .cho teilen/sichern. Gespeichert nur lokal (localStorage `songbook.songs`, `songbook.prefs`, `songbook.hidden`, `songbook.state`).
- Für andere Bereiche: `sbList()`, `sbFindByChord(root, type)`, `sbOpen(id)` im Script.

**Startpaket (gemeinfrei):** seit app-v106 (07.12.2026) vorerst leer. Die 50 gemeinfreien Lieder werden nicht mehr mitgeliefert, sondern liegen als ZIP mit ChordPro-Dateien außerhalb der App und lassen sich in „Lieder“ › Importieren wieder einspielen; Favoriten, Listen, Transposition/Kapo und Griffe-Listen von früheren Startpaket-Liedern gehen dabei wieder auf das importierte Lied über. Der Block `#sbPack` in `index.html` bleibt bestehen: Lieder, die dort wieder eingetragen werden, erscheinen als „Startpaket · gemeinfrei“. Nur Lieder aufnehmen, deren Text und Melodie gemeinfrei sind, mit Texter, Komponist und Status in `{lyricist}`, `{composer}`, `{copyright}` und eigenen Akkordsätzen. Keine urheberrechtlich geschützten Lieder ausliefern und keine fremden Akkord-Seiten auslesen.

### Allgemein
- Standardmäßig öffnet sich „Mein Start“ mit passenden Werkzeugen für Instrument und Ziel. Über den Kompass lässt sich das letzte Lied wieder öffnen. „Zuletzt geöffnet“ bleibt die Voreinstellung.
- 8 Farbschemata, heller und dunkler Modus
- Schwebende untere Leiste, die Markierung federt unter den aktiven Bereich; Reihenfolge in den Einstellungen änderbar, einzelne Bereiche lassen sich dort aus- und wieder einblenden. Jeder Bereich ist auf dem Handy etwa 44 × 44 Punkte groß zum Antippen; auf sehr schmalen Bildschirmen wird die Schrift kleiner, statt dass die Leiste über den Rand läuft
- Hinweise (unten, mit „Rückgängig“) suchen sich eine Stelle, an der sie möglichst keine Taste verdecken (Modulationstasten, Start, Leiste), auf breiten Bildschirmen auch links oder rechts. Tippen auf den Hinweistext geht zu dem durch, was darunter liegt; nur „Rückgängig“ fängt den Tipp. Schließt sich ein Fenster oder wechselt der Bereich, rückt der Hinweis neu
- Alle Einstellungen bleiben auf dem Gerät gespeichert, es gibt kein Konto und kein Tracking

## Installieren

- **iPhone/iPad (Safari):** Teilen → „Zum Home-Bildschirm“
- **Android (Chrome):** Menü → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“

## Lokal starten

Die App läuft ohne Build-Schritt. Lege index.html, music.js, practice.js und band.js im selben Verzeichnis ab. Weil Mikrofon und Service Worker eine sichere Adresse brauchen, über `localhost` starten:

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Aufbau

| Datei | Inhalt |
|---|---|
| `practice.js` | Tagesplan, lokale Übungstage und stabile Gesangstöne |
| `band.js` | Begleitmuster und Lautstärken für Klavier, Bass und Schlagzeug |
| `music.js` | Tonarten, Kapo, Stimmumfang und Akkordanalyse |
| `index.html` | Oberfläche, Styles, Tonerkennung (YIN), Klangerzeugung (Web Audio) |
| `sw.js` | Service Worker für den Offline-Betrieb |
| `manifest.webmanifest` | App-Name, Farben und Icons für die Installation |
| `sounds/` | Schlagzeug-Aufnahmen für die Begleitung (Quellen und Lizenzen in `sounds/LIZENZ.txt`) |
| `icons/` | App-Icons |

**Neue Version veröffentlichen:** Wenn sich eine Datei ändert, muss `VERSION` in `sw.js` hochgezählt werden. Nur dann bekommen installierte Apps das Update. Sie zeigen es mit „Neue Version – tippen“ an.

---

© DSolutions

## Neu in v131

- In den Einstellungen unter „Mein Start“ den Einstieg wählen. Das Wegweiserprofil und die Startwahl sind Teil der Sicherung.
- „Üben“ bietet Tagespläne für 15 Minuten mit lokalem Fortschritt. Bei Gitarre lässt sich die Akkorderkennung für C, G, D, Am und Em ausprobieren. Die Erkennung ist experimentell.
- Im Lied unter „Mehr“ die Tonart für die eigene Stimme ermitteln. Dafür den tiefsten und höchsten Ton der Stimme und der aktuellen Melodie angeben.
- Unter „Begleitung“ mit „Mix“ Klavier, Bassstimme des Klaviers und Rhythmus getrennt regeln. Rhythmus separat einschalten.
- Die Live-Leitung sendet nach Verbindungsabbrüchen den letzten ausstehenden Stand erneut.

Automatische Prüfungen laufen mit `node --test tests/reliability.test.cjs`.

## Neu in v132

- „Gezielt üben“ führt bei Gitarre, Klavier und Stimme zum 15-Minuten-Plan. Abgehakte Planzeiten zählen getrennt je Instrument. Die Übersicht zeigt sieben Tage. Bis zu 28 Kalendertage bleiben lokal gespeichert.
- „Tonart für meine Stimme“ kann den gesungenen Bereich am Mikrofon erfassen. Zwei bequeme Töne halten und die Messung übernehmen. Der Melodieumfang bleibt eine manuelle Angabe. Aus Akkorden allein lässt er sich nicht zuverlässig ableiten.
- „Akkord erkennen“ bietet freies Spielen und die geführte Folge C, G, D, Am, Em. Eine kurze Pause erleichtert die Erkennung. Die Rückmeldung zählt erkannte Anschläge.
- „Mix“ regelt zusätzlich die Fläche (Pad). Die Spielweisen „Ruhig“, „Standard“ und „Pulsierend“ verändern die Begleitung.

## Neu in v133

- Unter „Üben“ → „Klavier“ → „Untermalung & Übergänge“ startet „Altar Call“ mit 56 BPM, zwei Takten pro Akkord und der Spielweise „Liegend“. Die gewählte Tonart bleibt erhalten. Griffbilder oder Klaviertasten lassen sich einblenden.
- Beim Vorspielen einer Schleife hält „Halten“ den aktuellen Akkord. Einen anderen Akkord antippen, um auf dem nächsten Schlag zu wechseln. „Weiter“ lässt die Folge wieder laufen.
- Der eigene Lautstärkeregler umfasst auch die Fläche. „Ausblenden“ beendet die Untermalung in sechs Sekunden. Währenddessen holt „Einblenden“ sie zurück.
- Cajón und Rhythmustrainer berücksichtigen zusätzliche Schläge bei der Bewertung. Die Sicherung enthält jetzt auch Einstellungen und Fortschritt beider Bereiche.

## Neu in v134

- Unter „Üben“ → „Klavier“ → „Begleitmuster“ öffnet sich das Spielblatt. Die Klaviatur zeigt die Hände. „Schritt“ markiert den nächsten Anschlag ohne Ton. Übe erst links, dann rechts, dann beide Hände. „Vorspielen“ öffnet das optionale Klangbeispiel.
- Die Auswahl umfasst zwölf Muster. „Alle 34 Muster anzeigen“ öffnet auch Latin, Swing und weitere Varianten. Neu sind „Gebet · versetzt“, „Choral in drei“, „Gospel in 6/8“, „Lobpreis · offene Quinte“ und „Popballade · Antwort“. Die frühere Stride-Variante ist im Wechselbass aufgegangen.
- Über „Akkorde“ lässt sich etwa „Lobpreis in D“ wählen. „Pultansicht“ zeigt Klaviaturen und Zählzeiten für die ganze Folge und bietet eine Druckansicht. Die Zahl am Ton gibt die Oktave an, C4 ist das mittlere C.
- Unter „Untermalung & Übergänge“ → „Altar Call“ → „Selbst spielen“ bleiben vier Klaviaturen gleichzeitig sichtbar. Gold steht für die linke Hand, Türkis für die rechte. Über die Liste oben zwischen Fläche, Nachklang, offener Quinte, zwei Stimmen, Welle und Wiegen im 6/8-Takt wechseln. Pfeile zeigen die Reihenfolge innerhalb einer Hand an. Du bestimmst die Dauer und jeden Wechsel selbst.
- Kurze Begleitakkorde bleiben auch mit eingeschaltetem Haltepedal der freien Tastatur kurz. Im 6/8-Takt beziehen sich Tempo und Klick des Klaviertrainers auf die zwei großen Schläge.

## Neu in v135

- Für „Altar Call“ bleibt der höchste Ton bei allen vier Griffen derselbe. In D-Dur liegt rechts oben das A. Probiere Gadd9 → Hm7, indem du rechts H, D und A liegen lässt und G auf Fis bewegst. Links wechselt der Bass von G nach H. Bei „Offene Quinte“ reichen über H und Fis links die Töne D und A rechts.
- Beim letzten Akkord Asus4 kannst du für einen ruhigen Schluss D, E und A rechts liegen lassen. Wechsle links nach D und ergänze rechts das Fis für Dadd9. Wechsle das Pedal mit dem Bass.
- Die Klaviermuster berücksichtigen den Rückweg zum Anfang bei der Wahl der Basslage. Bei weit ausgreifenden Figuren bleibt Platz zwischen den Händen. Bei „Schritt“ folgt der zweite Takt desselben Akkords wie in der gewählten Einstellung. Bei Arpeggien rechts stehen die konkreten Töne in der oberen Spur.
- Beim Vorspielen werden bei einem vorzeitigen Wechsel die alten akkordfremden Klaviertöne abgedämpft. Im Swing passen die Tonlängen zum tatsächlichen Zeitpunkt der nächsten Note.

## Neu in v136

- „Altar Call“ gehört zu „Üben“ → „Klavier“ → „Untermalung & Übergänge“. Die sechs Muster unter „Selbst spielen“ zeigen die Griffe für Klavier und Keys.
- Für eine reine Fläche „Pad“ einschalten und die Akkorde von Hand wechseln. Die App hält den gewählten Akkord, während du am Instrument spielst. „Vorspielen“ ergänzt bei Bedarf das Klavierbeispiel.
- Die Gitarre behält ihre übrigen Begleitungen und Übergänge. Die App merkt sich die ausgewählte Akkordfolge für Gitarre und Klavier getrennt.

## Neu in v137

- Unter „Rhythmus“ → „Cajon“ → „Grooves“ erkennt der Lerncoach beim Mitspielen, wenn dieselbe Stelle in zwei aufeinanderfolgenden Takten Schwierigkeiten bereitet. Die Markierung zeigt die Zählzeit, der Hinweis nennt bei einem fehlenden oder verwechselten Schlag die Schlagart und die Hand. Auch ein zusätzlicher Schlag in einer Pause zählt. Ghostnotes bleiben freiwillig.
- „Takt wiederholen“ übt den ganzen Groove rund 20 % langsamer, mindestens bei 40 BPM. Nach zwei sicheren Takten kannst du zum gemerkten Tempo zurückkehren. Dort müssen die markierte Stelle und der Takt zweimal hintereinander gelingen. Die gespeicherten Stellen bleiben auch beim Wechsel des Grooves erhalten. Reines Zuhören erzeugt keine Aufgaben.
- Unter „Rhythmus“ → „Rhythmustrainer“ → „Bausteine“ oder „Takte“ die „Latenzkorrektur“ öffnen. Zum Einmessen vier Klicks zuhören und achtmal im Puls auf die Fläche oder die Leertaste tippen. Bei zu wenigen gleichmäßigen Schlägen bleibt der bisherige Wert erhalten. Alternativ von −250 bis +250 ms einstellen. Positive Werte korrigieren systematisch spät registrierte Eingaben.
- Die Messung erfasst auch das persönliche Timing. Sie betrifft die Bewertung der Klopfeingaben im Rhythmustrainer und bleibt im aktuellen Browserprofil. Nach einem Wechsel der Audioausgabe erneut messen. Die separate Mikrofoneinmessung der Cajón unterscheidet Bass und Slap.

## Neu in v138

Unter „Üben“ → „Klavier“ → „Begleitmuster“ stehen 14 Muster in der Auswahl und 36 in der vollständigen Liste. Zwei Übungen für die Liedbegleitung sind neu.

- **Lobpreis · Glockenton (4/4)** – Wähle „Lobpreis in D“. Links bleibt der Bass den Takt über liegen. Spiele rechts auf 1 und 3 die unteren Töne des Griffs, auf „2 und“ und 4 nur das hohe A. Beim Wechsel Gadd9 → Hm7 ändert sich unten rechts nur G zu Fis. H und D bleiben am gleichen Platz.
- **Ballade · Handwechsel (6/8)** – Zähle zwei Dreiergruppen. Bei Dadd9 links D2, A2, D3 mit 5–2–1 spielen. D3 liegen lassen. Rechts auf 4 die Töne D4, E4 und Fis4 gemeinsam spielen, auf 5 halten und auf 6 zum A4 wechseln. Das Pedal beim Basswechsel lösen.

Im Spielblatt zeigt „Schritt“ stumm die neu anzuschlagenden Tasten und in Gold die weiter gehaltenen Tasten. Die Taste neben dem Akkordnamen, etwa „→ Hm7 üben“, grenzt die Übung auf zwei Akkorde ein. „Schritt“ führt abwechselnd durch je einen Takt der beiden Griffe. Du kannst im selben Wechsel von „Links“ über „Rechts“ zu „Beide“ gehen. In der Pultansicht sind beide Takte auf einmal zu sehen.

Die rechte Hand nimmt bei Arpeggien nahe Umkehrungen. Im Modus „Vorspielen“ steht ↓ für die unteren Grifftöne zusammen und ↑ für den höchsten Ton allein.

## Neu in v139

Unter „Üben“ → „Klavier“ → „Begleitmuster“ gibt es drei Ansichten.

- **Lernen** führt mit „Schritt“ lautlos durch das Muster. Orange steht für links, Blau für rechts. Gold umrandete Tasten bleiben liegen. Den Fingersatz kannst du ausblenden. Unter „Akkordwechsel üben“ wählst du zwei Griffe aus.
- **Üben** zeigt die Anschläge im eingestellten Tempo. Wähle eine Hand oder beide und schalte Klavier und Klick unabhängig voneinander ein oder aus.
- **Spielen** zeigt die Griffe gleichzeitig und blättert nie von selbst weiter. Über jeder Klaviatur steht nur der Akkordname. Zahlen auf den Tasten geben die Reihenfolge je Hand an. Rauten markieren gemeinsame Töne der rechten Hand mit dem nächsten Griff. „Takt“ blendet bei Bedarf das gemeinsame Rhythmusraster ein.

In „Untermalung & Übergänge“ → „Altar Call“ → „Selbst spielen“ gibt es acht Muster für sieben Stimmungen. Lass den aktuellen Griff so lange stehen, wie du möchtest. Mit „Pad“ kannst du die Fläche einschalten und durch Antippen eines Akkords wechseln.

Im Liederbuch setzt das Klavier jetzt auch nach länger geöffneter App im Takt ein. Bei „Beides“ klingt das Pad leiser, damit die gespielten Anschläge hörbar bleiben.

## Neu in v140 und v141 · Gemeinsam singen mit Gemeindecode

Unter „Lieder“ → „Mehr zum Lied“ → „Zum Mitsingen teilen“ → „Gemeinsam singen (live)“ lassen sich die Liedtexte auf mehreren Geräten gleichzeitig weiterschalten. Für eigene Installationen gibt es eine [Anleitung zum Cloudflare-Dienst](live/EINRICHTUNG.md). Eine Leitung startet mit dem Gemeindecode eine eigene Sitzung. Sie kann die Freigabe für 90 Tage auf diesem Gerät speichern. Gäste brauchen nur den Live-Link oder QR-Code. Sie können die Schriftgröße ändern und selbst entscheiden, ob sie den Wechseln der Leitung folgen. Mit „QR-Code zeigen“ öffnet die Leitung den Live-Link für alle. Nach dem Schließen des Codes kann sie direkt weiterblättern. Der normale Mitsing-Link bleibt unabhängig davon verfügbar.

## Neu in v148 · Lernweg und Metronom im Lernen

- In der Lernansicht der Begleitmuster stehen unter dem Raster wieder der Lernweg (Links, Rechts, Zusammen langsam, Im Tempo), das Tempo und die Schalter Klavier, Klick, Einzählen und Steigern. Die Stufe bestimmt die Hand und das Tempo, für „Spielen“ und für „Schritt“. Ist „Klavier“ aus, bleibt es auch im Lernen stumm.

## Neu in v147 · Begleitmuster hören

- Unter „Üben“ → „Klavier“ → „Begleitmuster“ spielt „Spielen“ das Muster direkt in der Lernansicht vor. Klaviatur, Hände und Raster bleiben stehen, im Raster läuft der aktuelle Schlag mit. Das Tempo lässt sich darunter einstellen. Die Hände-Auswahl (Beide, Links, Rechts) gilt auch beim Vorspielen.
- „Schritt“ spielt jeden Anschlag mit Ton. Die frühere Pultansicht für Begleitmuster entfällt, der Altar Call behält „Selbst spielen“.

## Neu in v145 · Direkt zwischen den Ansichten wechseln

Tippe oben im Musikwerkzeug oder in „Mein Start“ auf „Einklang“. Auf der Startseite von Einklang bringt dich „Musikwerkzeug“ wieder zurück. Die Auswahl unter „Einstellungen“ → „Beim Öffnen“ bleibt erhalten. Gäste sehen beim Mitsingen keinen Umschalter.

## Neu in v144 · 24 Stunden für Live-Sitzungen

Neue Live-Sitzungen laufen bis zu 24 Stunden ab dem Start. Die Leitung sieht das Enddatum mit Uhrzeit und kann die Sitzung jederzeit früher beenden. Bereits laufende Sitzungen behalten ihr ursprüngliches Ende.

## Neu in v143 · Einklang

Beim ersten Öffnen von Einklang zeigt eine interaktive Funktionsdemo die Suche, die Schriftgröße, die Akkorde und den Wechsel zwischen Strophe und Refrain. Sie läuft auch offline und verwendet ein Beispiellied. Du kannst sie überspringen oder über „Mehr“ → „Funktionsdemo“ erneut starten. Die Demo merkt sich den Abschluss oder das Überspringen lokal im Browser.

Gäste gelangen über einen Mitsing-Link direkt zu den ausgewählten Liedern. Über einen Live-Link folgen sie der Leitung. Beide Links überspringen die Demo. Auch der bisherige Einstieg über `#liederbuch` bleibt gültig.

Über [Einklang](https://simonsimtakt-wq.github.io/guitar-tuner/#einklang) öffnet sich die eigene Startseite mit Suche, Favoriten, Listen, zuletzt geöffnetem Lied und Live-Zugang. Unter „Mehr“ → „Zum Musikwerkzeug“ gelangst du zu den übrigen Werkzeugen. Der [direkte Zugang zum Musikwerkzeug](https://simonsimtakt-wq.github.io/guitar-tuner/#musikwerkzeug) funktioniert auch bei eingestelltem Liederbuch-Start.

- In der bestehenden Installation unter „Einstellungen“ → „Beim Öffnen“ → „Einklang“ wählen. Diese Wahl betrifft den normalen App-Start. Direkte Links zu Liedtexten, Sitzungen und dem Liederbuch öffnen immer ihr Ziel.
- „Singen“ zeigt den Text mit einstellbarer Schrift. „Musizieren“ blendet bei Liedern mit Akkorden die Werkzeuge ein. „Leiten“ öffnet die Freigabe für dieses Lied oder die laufende Sitzung. Für eine ganze Liedliste die Liste öffnen und unten „Live“ wählen.
- Beide Ansichten nutzen die Lieder, Favoriten und Listen im selben Browserspeicher. Ein Link zur Startseite überträgt keine privaten Lieder. Für eine andere Installation die Liedersicherung oder eine ZIP-Datei importieren. Auf [Apple-Geräten können getrennte Installationen eigene Speicher haben](https://web.dev/learn/pwa/installation).
- Eine eigene Manifestdatei und das Buchsymbol gehören zum Liederbuch. Welche Installationsoptionen erscheinen, entscheidet der Browser.

### Tests im Browser

`node tests/book.cjs` prüft beide Einstiege, Lieder und Listen, Freigabe, Import, Startwahl und den Offline-Betrieb in Chrome.

`node tests/piano.cjs` prüft die Klaviaturen, die Schrittfolge mit Ton, das Vorspielen in der Lernansicht, die Altar-Call-Ansicht, den Bildexport, den Druck und den Audiopegel nach Stopp. `node --test tests/*.test.cjs` prüft unter anderem die Griffweiten und die Tonzuordnung.

`node tests/rhythm.cjs` prüft die Zeitkorrektur mit simulierten Eingaben, die Wiederholung der 6/8-Ballade, eine verspätete Mikrofonfreigabe, die Sicherung und den Altar Call mit Audiopegelmessung.

Für die Browsertests werden Chrome und Playwright benötigt. Die Live-Tests in `node tests/browser.cjs` und `node tests/live.cjs` benötigen zusätzlich die [lokale Cloudflare-Testumgebung](live/EINRICHTUNG.md#tests-vom-projektordner-aus). Die App selbst braucht keine Node-Pakete. `node tests/browser.cjs` misst die Einsätze der Liedbegleitung und verwendet erzeugte Audiosignale und zwei Browserprofile mit einem lokalen Live-Dienst. Mit `node tests/demo.cjs` lässt sich die Vorführung für alle drei Übungspläne mit verkürzten Pausen abspielen. `node tests/offline.cjs` benötigt den Git-Stand `673286b` als Ausgangspunkt und prüft ein unvollständiges Update, die erfolgreiche Aktualisierung, sieben Bildschirmgrößen sowie den Wechsel vom Gastzugang zur Vollversion.

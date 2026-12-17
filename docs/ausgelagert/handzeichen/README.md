# Solmisations-Handzeichen

Sieben eigene Handzeichen-Bilder (do re mi fa so la ti) nach Kodály/Curwen, selbst gezeichnet als kleine SVGs
im Umriss-Stil (keine fremden Grafiken). Dazu die Übung „Handzeichen“ aus Üben › Vom Blatt singen:
das Zeichen steht in der Höhe seines Tons neben einer Tonleiter, man singt die Silbe, die App hört zu.
Gebaut 10.12.2026 (PR #167, app-v111), entfernt 17.12.2026. „Vom Blatt singen“ selbst blieb (Noten, Hören).

## Dateien
- `handzeichen.js` – `SG_HAND` (Silbe → SVG-Inhalt, viewBox 0 0 100 100) und `sgHand(silbe, klasse)`.
  Tiefe/hohe Silben (`la,` `do'`) nutzen dasselbe Zeichen. Klassen: `a` = Arm (gefüllt weich), `l` = Fingerlinien,
  `o`/`i` = Außen-/Innenstrich für die hängende la-Hand.
- `handzeichen.css` – Stile; Farben über `--fg`, `--card`, `--soft`.
- `einsatz-im-trainer.js` – wie die Zeichen im Trainer benutzt wurden: großes Zeichen wandert in Tonhöhe
  (`#sgSign`), kleine Zeichen in der Melodiezeile und auf den Antwortknöpfen, HTML und Bühnen-CSS.
- `handzeichen.png` – Bildschirmfoto.

## Trainer-Logik
Stufen, Melodien, Tonarten, Mikrofonprüfung liegen weiter in der App (index.html, Abschnitt
„Üben › Vom Blatt singen“: `SG_LV`, `sgMelody`, `sgPickKey`, `sgFrame`). Für eine andere App diesen Abschnitt
mitnehmen und den Modus `hand` wieder einsetzen; der alte Stand: `git show 0b97c13:index.html`.

## Grenzen
Handzeichen werden gezeigt, nicht per Kamera erkannt. Rhythmus wird nicht bewertet. Ein Sänger.

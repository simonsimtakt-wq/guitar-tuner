# Stimmgerät „Gesang“

Ein Ton wird gesungen, die Anzeige zeigt in Cent, wie sauber er sitzt. Vibrato, Einsatz (Konsonant, Anschleifen)
und Oktavsprünge der Erkennung werden ausgeglichen. Gebaut 11.12.2026 (PR #203, app-v128), entfernt 17.12.2026.

## Dateien
- `voice-detect.js` – die Erkennung, eigenständig bis auf `detectPitch` (YIN, aus der App):
  - `detectVoice(buf, fs, work, floor)`: kurzes Fenster ~32 ms, Tiefpass 1,5 kHz (gegen s/sch/t), YIN mit
    Aperiodizität 0,5 (hauchige Stimmen), Bereich 65–1400 Hz.
  - `voiceNew()` / `voiceStep(V, midi, t)`: aus Einzelmessungen der gemeinte Ton. Einsatz 120 ms übersprungen,
    Hann-gewichtetes Mittel über 400 ms (zwei Vibrato-Schwingungen), Oktavausrutscher werden per Abstimmung
    (3 Stimmen) zurückgefaltet, zwei Messungen > 1,3 Halbtöne weg = neuer Ton, Lücke 160 ms beendet den Ton.
    Ergebnis: `V.line` (Tonhöhe, midi mit Nachkomma), `V.raw` (letzte Messung, für die Vibrato-Spur), `V.settled`.
- `tuner-voice.js` – wie es im Stimmgerät verdrahtet war (Ausschnitte): Knopf „Gesang“ mit Stimmlage tief/hoch,
  Referenztöne C3–A3 bzw. C4–A4 mit weichem „uu“-Klang zum Nachsingen, „Sauber“ bei ±10 ct für 200 ms
  (raus ab ±17), Nadel folgt `V.line`, Spur darunter zeigt `V.raw`, Hinweistexte, Wegweiser-Eintrag.
- `tests/` – Testskripte mit nachgebauter Stimme (`synth.js`: Vibrato, Anschleifen, Rauschen), `run3.js`,
  `melody.js`, `noise.js`; `wav.js` schreibt ein WAV für ein Fake-Mikrofon im Browser. Sie erwarten eine Datei
  `yin.js` = YIN-Block der App + `module.exports`.
- `stimmgeraet-gesang.png` – Bildschirmfoto.

## Werte und Begründung
- ±10 ct gilt als „sauber“: selbst geübte Sänger liegen im Mittel ~19 ct daneben (Mauch et al. 2014).
- Recherche dazu: https://claude.ai/artifact/Wq1QMvf2wduGmB54AX32YF
- Nur künstlich getestet (nachgebaute Stimme, Fake-Mikrofon). Schwäche: sehr leiser, hauchiger tiefer Bass (G2).

## Einbau in eine andere App
1. YIN (`detectPitch`) mitnehmen oder eine eigene Grundtonsuche, die `{freq, rms, clarity}` liefert.
2. Je Bild ~30–60 ms: `detectVoice` → midi → `voiceStep`. Anzeige aus `V.line` erst, wenn `V.settled`.
3. Zielton = nächster Halbton von `V.line` (mit kleiner Hysterese 0,6), Abweichung in Cent anzeigen.

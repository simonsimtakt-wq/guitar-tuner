# Messaufbau Stimmgerät

`load.cjs` holt den Erkennungs-Code (`<yin>`-Block und Tracker) direkt aus `index.html`,
`sig.cjs` erzeugt Signale (synthetische Saite, echte Aufnahmen, Handymikrofon-Strecke),
`sim.cjs` spielt sie Bild für Bild durch wie `frame()`/`render()` und misst
(Wechsel grün→rot je Ton, Streuung in Cent, Anteil grün, Abbrüche).

Echte Aufnahmen (Les Paul DI, `sounds/egit-*.mp3`) vorher entpacken:

    mkdir -p /tmp/real && for m in 40 44 50 54 58 64; do ffmpeg -loglevel error -y -i sounds/egit-$m.mp3 -f f32le -ac 1 -ar 48000 /tmp/real/egit-$m.f32; done
    REAL_DIR=/tmp/real node -e "…"   # siehe tests/tuner-stability.cjs für Beispiele

Ende-zu-Ende im Browser: Chromium mit `--use-file-for-fake-audio-capture=<wav>` und dem Stimmgerät offen.

## Aufnahmen vom echten Gerät

`replay.cjs` spielt eine Datei aus „Stimmgerät-Messung“ (Einstellungen › Hilfe) durch den Code einer `index.html`,
Blick für Blick zu den Zeiten, zu denen das Handy geschaut hat, und zeigt daneben, was das Handy damals anzeigte:

    node tests/tuner/replay.cjs messung.wav index.html zeigen

Die Aufnahmen selbst sind privat und liegen nicht im Repository. Was sie gezeigt haben (Dezember 2026, Android,
Chrome): Raumrauschen um 0,007 bis 0,015 (rms) mit einem Dauerton bei 1036 Hz, Messwerte der Periodensuche im
Ausklang 12 bis 45 Cent zu hoch, Sprünge auf Unterharmonische (G3 als C2), die ersten Messwerte nach dem Anschlag
10 bis 30 Cent daneben. Die Tonhöhe wird deshalb aus den Obertönen gelesen (`hear`, `hxFit` in `index.html`), die
Periodensuche benennt nur noch die Note. `tuner-stability.cjs` stellt diese Bedingungen künstlich nach.

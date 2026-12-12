# Messaufbau Stimmgerät

`load.cjs` holt den Erkennungs-Code (`<yin>`-Block und Tracker) direkt aus `index.html`,
`sig.cjs` erzeugt Signale (synthetische Saite, echte Aufnahmen, Handymikrofon-Strecke),
`sim.cjs` spielt sie Bild für Bild durch wie `frame()`/`render()` und misst
(Wechsel grün→rot je Ton, Streuung in Cent, Anteil grün, Abbrüche).

Echte Aufnahmen (Les Paul DI, `sounds/egit-*.mp3`) vorher entpacken:

    mkdir -p /tmp/real && for m in 40 44 50 54 58 64; do ffmpeg -loglevel error -y -i sounds/egit-$m.mp3 -f f32le -ac 1 -ar 48000 /tmp/real/egit-$m.f32; done
    REAL_DIR=/tmp/real node -e "…"   # siehe tests/tuner-stability.cjs für Beispiele

Ende-zu-Ende im Browser: Chromium mit `--use-file-for-fake-audio-capture=<wav>` und dem Stimmgerät offen.

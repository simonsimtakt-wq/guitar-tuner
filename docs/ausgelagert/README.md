# Ausgelagerte Bausteine

Am 17.12.2026 aus dem Musikwerkzeug genommen (letzte Version mit beidem: app-v177, Commit 0b97c13).
Gedacht für den Einbau in eine andere App. Jeder Ordner hat eine eigene Beschreibung.

| Ordner | Was | Zustand |
|---|---|---|
| [gesang-stimmgeraet/](gesang-stimmgeraet/README.md) | Stimmgerät-Modus „Gesang“: zeigt, wie sauber ein gesungener Ton sitzt, Vibrato wird ausgeglichen | aus der App entfernt; die Gesangserkennung selbst (`detectVoice`, `voiceStep`) bleibt in der App, weil „Vom Blatt singen“ und „Tonart für meine Stimme“ sie nutzen |
| [handzeichen/](handzeichen/README.md) | Eigene Solmisations-Handzeichen (do re mi fa so la ti) als SVG und die Übung „Handzeichen“ | aus der App entfernt; „Vom Blatt singen“ bleibt mit „Noten“ und „Hören“ |

Der vollständige alte Stand liegt jederzeit in der Git-Geschichte: `git show 0b97c13:index.html`.

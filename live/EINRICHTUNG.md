# Gemeinsam singen (live): Firebase einrichten

Einmalig, etwa 10 Minuten, im Browser am Rechner oder Handy. Kostenlos (Spark-Tarif, keine Kreditkarte).

1. **Projekt anlegen:** <https://console.firebase.google.com> → „Projekt erstellen“ → Name z. B. `musikwerkzeug-live` → Google Analytics ausschalten → erstellen.
2. **Datenbank:** links „Build“ (Erstellen) → „Realtime Database“ → „Datenbank erstellen“ → Standort **Belgien (europe-west1)** → „Im gesperrten Modus starten“.
3. **Regeln:** In der Datenbank oben der Reiter „Regeln“ → alles löschen → den Inhalt von [`database.rules.json`](database.rules.json) einfügen → „Veröffentlichen“.
4. **Anmeldung:** links „Build“ → „Authentication“ → „Jetzt starten“ → Reiter „Anmeldemethode“ → **„Anonym“** aktivieren → speichern.
5. **Web-App:** links oben das Zahnrad → „Projekteinstellungen“ → unten „Meine Apps“ → Symbol `</>` → Name `Musikwerkzeug` (kein Hosting) → registrieren.
   Es erscheint ein Block `firebaseConfig`. Daraus brauche ich **`apiKey`** und **`databaseURL`**. Beides ist nicht geheim (es steht später sichtbar in der App), du kannst es einfach in den Chat schreiben.

Danach trage ich die zwei Werte in `LIVE_CFG` in `index.html` ein, und in Lieder › Liste › „Liedtexte zum Mitsingen teilen“ erscheint „Gemeinsam singen (live)“.

## Was dabei passiert
- Pro Sitzung gibt es einen Eintrag `/r/<zufällige ID>` mit den Liedern **verschlüsselt** (der Schlüssel steht nur im Link hinter `#`, er geht nie an Google) und der aktuellen Stelle.
- Nur das Handy, das die Sitzung gestartet hat, darf schreiben. „Sitzung beenden“ löscht den Eintrag sofort, sonst endet sie nach 12 Stunden.
- Grenze im kostenlosen Tarif: **100 Handys gleichzeitig**, 1 GB Speicher, 10 GB Datenverkehr im Monat.

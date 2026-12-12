# Gemeinsam singen mit Cloudflare

Die App läuft weiter auf GitHub Pages. Der Worker synchronisiert nur Live-Sitzungen. Solange `LIVE_ORIGIN` in `index.html` leer ist, bleibt der Live-Knopf verborgen. ZIP-Import und die bisherigen QR-Codes zum selbstständigen Blättern funktionieren ohne Cloudflare.

## Einmalig für eine eigene Installation einrichten

Die veröffentlichte App verwendet bereits einen eingerichteten Worker. Für die normale Nutzung direkt zur [Bedienung](#bedienung) springen.

Eine Person verwaltet das Cloudflare-Konto. Die Leitung braucht nur den Gemeindecode. Gäste öffnen den Link oder scannen den QR-Code.

1. Ein [Cloudflare-Konto](https://dash.cloudflare.com/sign-up) für die Gemeinde einrichten. Für den ersten Einsatz den kostenlosen Workers-Tarif verwenden. Die [Kontingente](https://developers.cloudflare.com/durable-objects/platform/pricing/) gelten für die gesamte Nutzung. Die Tests auf dem Rechner ersetzen keine Generalprobe im Gemeindesaal.
2. In einem Passwortmanager einen zufälligen Code aus mindestens 24 Buchstaben und Ziffern erzeugen. Nur an Leitende weitergeben. Den Code weder im Repository noch in einer URL oder in der Befehlszeile ablegen.
3. Im Projektordner mit Node.js 22 oder neuer anmelden und den Worker bereitstellen. Vor dem Setzen des Secrets verweigert der Worker die Freischaltung. Die Standardeinstellung in `live/wrangler.json` erlaubt die App unter `https://simonsimtakt-wq.github.io` und die iOS-App (`capacitor://localhost`); mehrere Adressen werden mit Komma getrennt. Nach einer Änderung an `live/` den Worker neu bereitstellen.

```sh
npx wrangler@4.173.1 login --scopes account:read user:read workers_scripts:write
npx wrangler@4.173.1 deploy --config live/wrangler.json
npx wrangler@4.173.1 secret put COMMUNITY_CODE --config live/wrangler.json
```

Den Code erst in die verdeckte Eingabe von Wrangler einfügen. [Secrets bei Cloudflare](https://developers.cloudflare.com/workers/configuration/secrets/)

4. Die ausgegebene HTTPS-Adresse des Workers ohne abschließenden Schrägstrich als `LIVE_ORIGIN` in `index.html` eintragen. Im Service Worker `sw.js` für jede Veröffentlichung eine neue Version verwenden.
5. Die geänderte App veröffentlichen. Mit einem eigenen Testlied und zwei Handys den QR-Code, die Schriftgröße, Strophenwechsel, Verbindungsabbruch und das Beenden prüfen.

## Bedienung

Unter „Lieder“ ein Lied oder eine Liste zum Mitsingen teilen, dann „Gemeinsam singen (live)“ wählen. Vor dem Start den Gemeindecode eingeben. Auf fremden Geräten „Dieses Gerät 90 Tage merken“ abwählen. Auch bei einmaliger Freigabe lässt sich die laufende Sitzung im selben Browser wieder öffnen. Auf einem geliehenen Gerät die Sitzung deshalb vor der Rückgabe beenden.

Nur den QR-Code oder Link **aus der laufenden Sitzung** weitergeben. Der normale QR-Code im Teilen-Dialog bleibt zum Selbstblättern. Gäste dürfen die Schrift ändern, manuell blättern und „Mitspringen“ wieder einschalten. Bei Netzausfall bleiben die Texte auf der bereits geöffneten Seite lesbar. Nicht neu laden. Neue Gäste und automatische Wechsel brauchen Netz.

## Freigabe und Ablauf

- Die App merkt sich auf Wunsch eine signierte Freigabe für 90 Tage. Der Gemeindecode wird über HTTPS geprüft und von der App nicht gespeichert. „Freigabe auf diesem Gerät entfernen“ löscht die lokale Freigabe. Ein Wechsel des Secrets über `wrangler secret put` macht alle früheren Freigaben für neue Sitzungen ungültig.
- Jede Sitzung erhält ein eigenes Steuerungsrecht. Wer den Gemeindecode kennt, kann eine neue Sitzung eröffnen, aber keine fremde steuern. Die laufende Sitzung bleibt bei einem Codewechsel bestehen.
- Die App verschlüsselt die Texte vor dem Versand. Der Leseschlüssel steht im URL-Fragment. Wer den vollständigen Link weitergegeben bekommt, kann während der Sitzung mitlesen. Nur die für diesen Anlass vorgesehenen Lieder teilen.
- Der Worker speichert den verschlüsselten Inhalt, die aktuelle Position, den Ablaufzeitpunkt und einen Prüfsummenwert für die Leitung. Beim Beenden löscht er die Sitzungsdaten aus dem aktiven Speicher. 24 Stunden nach Sitzungsbeginn verweigert er weitere Zugriffe und ein [Alarm](https://developers.cloudflare.com/durable-objects/api/alarms/) räumt den Speicher auf. Offline-Geräte erfahren ein vorzeitiges Ende erst bei erneuter Verbindung.
- Der Dienst begrenzt Freischaltungen und Starts zusammen auf 20 Anfragen pro Minute und IP-Adresse je Cloudflare-Standort. Gäste fallen nicht unter diese Startbegrenzung.

## Tests vom Projektordner aus

```sh
npm install --prefix tests --no-save --package-lock=false miniflare@5.20261208.1 ws@8.23.2 playwright
node tests/live.cjs
node tests/browser.cjs
npx wrangler@4.173.1 deploy --dry-run --config live/wrangler.json
```

Die Tests laufen lokal mit einem zufälligen Testcode. Der Browser-Test benötigt zusätzlich Chrome. Der Lasttest verbindet 300 WebSocket-Clients mit einer Sitzung und prüft parallel eine zweite. Der Ablauf wird in einer eigenen kurzlebigen Testinstanz geprüft.

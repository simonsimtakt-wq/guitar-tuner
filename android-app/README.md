# Musikwerkzeug als Android-App (APK und Google Play Store)

Dieser Ordner verpackt die Web-App aus dem Hauptordner als echte Android-App mit [Capacitor 8](https://capacitorjs.com/docs/android).
Die Web-App selbst bleibt unverändert. Alle Dateien der App (Seiten, Skripte, Klänge) liegen direkt in der Android-App – sie läuft sofort vollständig offline ohne Service Worker.

| | |
|---|---|
| App-Name | Musikwerkzeug (Einklang ist über den Umschalter oben enthalten) |
| Application-ID | `de.dsolutions.musikwerkzeug` (identisch zur iOS Bundle-ID) |
| Android-Version | ab Android 7.0 (API 24), Ziel-SDK Android 16 (API 36) |
| Berechtigungen | `INTERNET`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` (Mikrofon optional, damit auch Tablets ohne Mikrofon installieren können) |
| Native Extras | `AwakePlugin` (`FLAG_KEEP_SCREEN_ON`, gesteuert über „Bildschirm anlassen“), `https://localhost`-Origin für WebAudio/Mikrofon/Krypto |

**Hinweise zu Klängen & Live-Dienst:**
- **Ohne GPL-v3-E-Gitarren-Samples (`sounds/egit-*.mp3`)** für Store-Builds (spielt stattdessen die modellierte Saite). Für eine private APK mit E-Gitarren-Samples: `MIT_GPL=1 npm run apk:debug`.
- **Cloudflare Live-Dienst:** `live/wrangler.json` enthält jetzt auch `https://localhost` in `APP_ORIGIN`. Den Worker einmal neu deployen (`cd live && npx wrangler deploy`), damit Live-Sitzungen aus der Android-App heraus akzeptiert werden.

---

## Voraussetzungen

- **Node.js 22+**
- **Java 21 (JDK 21)** (`JAVA_HOME` gesetzt)
- **Android SDK** (API 36) oder **Android Studio**

---

## 1. Debug-APK direkt bauen (zum sofortigen Testen auf dem Handy)

```sh
cd android-app
npm install
npm run apk:debug
```

Die fertige APK liegt danach unter:
`android-app/android/app/build/outputs/apk/debug/app-debug.apk`

Per USB auf ein verbundenes Android-Gerät installieren:
```sh
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 2. Einmalig: Upload-Keystore für Release-APK & Google Play erstellen

```sh
keytool -genkeypair -v \
  -keystore android-app/musikwerkzeug-upload.jks \
  -alias upload \
  -keyalg RSA -keysize 2048 -validity 10000
```

> **Wichtig:** Die `.jks`-Datei **niemals** committen (steht in `.gitignore`) und sicher archivieren (z. B. Passwortmanager + Backup).

Danach `android-app/keystore.properties.example` nach `android-app/keystore.properties` kopieren und die Passwörter eintragen (alternativ über Umgebungsvariablen `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`).

---

## 3. Signierte Release-APK & Play-Store-AAB bauen

- **Signierte Release-APK** (z. B. für direkte Verteilung / Website):
  ```sh
  cd android-app
  npm run apk:release
  # Ausgabe: android/app/build/outputs/apk/release/app-release.apk
  ```
- **Google Play Store App Bundle (`.aab`)** (Pflichtformat im Play Store):
  ```sh
  cd android-app
  npm run aab:release
  # Ausgabe: android/app/build/outputs/bundle/release/app-release.aab
  ```

---

## 4. Ohne eigenen Rechner bauen: GitHub Actions

Der Ablauf **Android APK & Play Store Bundle** (`.github/workflows/android-apk.yml`) baut Debug-APK, Release-APK und AAB. Er läuft bei jedem PR, der `android-app/` ändert, und per Hand unter *Actions › Android APK & Play Store Bundle › Run workflow*. Die Dateien liegen danach unten im Lauf unter *Artifacts*.

Damit das AAB signiert ist, einmal unter *Settings › Secrets and variables › Actions* anlegen:

| Secret | Inhalt |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -i musikwerkzeug-upload.jks` (Mac) bzw. `base64 -w0 musikwerkzeug-upload.jks` (Linux) |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore-Passwort |
| `ANDROID_KEY_ALIAS` | `upload` |
| `ANDROID_KEY_PASSWORD` | Schlüssel-Passwort |

Ohne Secrets entsteht ein unsigniertes AAB, das Google nicht annimmt.

---

## 5. Veröffentlichung im Google Play Store (Checkliste)

Texte, Antworten für die Formulare und die Liste der Grafiken: [PLAY-STORE-TEXTE.md](PLAY-STORE-TEXTE.md). Grafiken neu machen: `npm run web && node scripts/play-grafik.cjs ../play-grafik` (braucht Playwright).

1. **Entwicklerkonto** unter https://play.google.com/console anlegen (einmalig 25 US-$). Dabei *Privatperson* oder *Organisation* wählen:
   - Privatperson: Ausweis-Prüfung, Bestätigung über ein echtes Android-Gerät (Play-Console-App), danach Pflicht: **geschlossener Test mit mindestens 12 Testern, 14 Tage am Stück**, erst dann Freigabe für alle.
   - Organisation: braucht eine D-U-N-S-Nummer (kostenlos, dauert einige Tage), dafür kein 12-Tester-Test.
2. **App erstellen:** Name „Musikwerkzeug“, Standardsprache Deutsch, App, kostenlos.
3. **Upload-Schlüssel** erstellen (Abschnitt 2) und sicher aufbewahren. **Play App Signing** bleibt an (Standard): Google verwaltet den eigentlichen App-Schlüssel, bei Verlust des Upload-Schlüssels kann man ihn zurücksetzen lassen.
4. **App-Inhalte** ausfüllen (Datenschutz-URL, App-Zugriff, Werbung, Einstufung, Zielgruppe, Datensicherheit) und **Store-Eintrag** mit Texten und Grafiken.
5. **AAB hochladen:** zuerst *Interner Test* (sofort, bis 100 Tester, gut zum eigenen Prüfen), dann *Geschlossener Test* mit den 12 Testern (Google-Gruppe oder E-Mail-Liste), nach 14 Tagen *Produktion beantragen*.
6. Vor dem Hochladen den **Live-Dienst** neu bereitstellen (`cd live && npx wrangler deploy`), damit Live-Sitzungen aus der App (`https://localhost`) angenommen werden.

---

## Neue Version ausliefern

Die Versionsnummer kommt automatisch aus `sw.js`: `app-v164` ergibt `versionCode 164` und `versionName 1.6.4`. Nichts von Hand hochzählen.

**Automatisch (empfohlen):** *Actions › Android APK & Play Store Bundle › Run workflow* auf `main`, bei **play_track** `internal` (sofort für die Tester) oder `production` (geht direkt zur Google-Prüfung) wählen, Versionshinweise eintragen. Der Ablauf baut, signiert und lädt das AAB über die Google Play Developer API hoch. Per Kommandozeile:

```
gh api -X POST repos/<owner>/<repo>/actions/workflows/android-apk.yml/dispatches \
  -f ref=main -f 'inputs[play_track]=internal' -f 'inputs[play_notes]=Was ist neu …'
```

Dafür einmalig ein Dienstkonto einrichten:

1. In der Google Cloud Console ein Projekt wählen, die **Google Play Android Developer API** aktivieren.
2. Unter *IAM › Dienstkonten* ein Dienstkonto anlegen, einen **JSON-Schlüssel** erstellen und herunterladen.
3. In der Play Console unter *Nutzer und Berechtigungen* die E-Mail-Adresse des Dienstkontos einladen, mit Zugriff auf die App und den Rechten für Releases (Testtracks und Produktion).
4. Den gesamten Inhalt der JSON-Datei als Secret `PLAY_SERVICE_ACCOUNT_JSON` eintragen. Die Datei danach sicher aufbewahren oder löschen.

**Von Hand:**

1. Haupt-Repo aktualisieren (`git pull`).
2. `cd android-app && npm run aab:release` (oder den GitHub-Ablauf ohne play_track starten).
3. Die neue `.aab` in der Play Console in den gewünschten Track hochladen und kurze Versionshinweise eintragen.

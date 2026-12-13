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

## 4. Veröffentlichung im Google Play Store (Checkliste)

1. **Google Play Console** (https://play.google.com/console): Entwicklerkonto anlegen (einmalig 25 $).
2. **Neue App erstellen:** Name „Musikwerkzeug“, Standardsprache Deutsch, App, Kostenlos.
3. **Play App Signing aktivieren** (empfohlen – schützt deinen Release-Schlüssel und erlaubt Key-Reset bei Verlust des Upload-Keystores).
4. **Store-Eintrag & Datensicherheit:** Fertige Texte, Kurzbeschreibung und Antworten für den Datensicherheits-Fragebogen stehen in [PLAY-STORE-TEXTE.md](PLAY-STORE-TEXTE.md) und [DATENSCHUTZ.md](DATENSCHUTZ.md).
   - **App-Symbol:** `icons/maskable-512.png` (512×512 PNG)
   - **Funktionsgrafik (Feature Graphic):** 1024×500 PNG
   - **Screenshots:** mindestens 2 Handy-Screenshots (z. B. 1080×2400) + optional 7″/10″ Tablet.
5. **Geschlossener Test (bei neuem Privatkonto Pflicht):** Mindestens 12 Tester über 14 Tage am Stück einladen (`app-release.aab` in den Track „Geschlossener Test“ hochladen). Danach Produktions-Freigabe beantragen.

---

## Neue Version ausliefern

1. Haupt-Repo aktualisieren (`git pull`).
2. In `android-app/android/app/build.gradle` `versionCode` (z. B. `153`) und `versionName` (z. B. `"1.5.3"`) hochzählen.
3. `cd android-app && npm run aab:release` ausführen und die neue `.aab` in der Play Console hochladen.

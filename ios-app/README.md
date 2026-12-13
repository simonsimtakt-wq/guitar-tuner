# Musikwerkzeug als iOS-App (TestFlight und App Store)

Dieser Ordner verpackt die Web-App aus dem Hauptordner als echte iOS-App mit [Capacitor 8](https://capacitorjs.com/docs/ios).
Die Web-App selbst bleibt, wie sie ist. Alle Dateien der App (Seiten, Skripte, Klänge) liegen in der iOS-App, sie läuft also immer offline und braucht keinen Service Worker.

| | |
|---|---|
| App-Name | Musikwerkzeug (Einklang ist über den Umschalter oben enthalten, keine zweite App) |
| Bundle-ID | `de.dsolutions.musikwerkzeug` (in Xcode änderbar, solange die App noch nicht in App Store Connect angelegt ist) |
| Geräte | iPhone und iPad, ab iOS 16 |
| Mikrofon-Text | steht in `ios/App/App/Info.plist` (`NSMicrophoneUsageDescription`) |
| Verschlüsselung | `ITSAppUsesNonExemptEncryption = NO` (nur HTTPS), damit fragt App Store Connect nicht bei jedem Upload nach |

**Was die iOS-Hülle zusätzlich macht:**

- Ton auch bei eingeschaltetem Stummschalter (Metronom, Referenztöne, Begleitung), andere Musik läuft weiter.
- Display bleibt an, gesteuert über die Einstellung „Display bleibt an“ der App (nativ statt stillem Video).
- **Ohne die E-Gitarren-Aufnahmen** (`sounds/egit-*.mp3`): sie stehen unter GPL v3, und GPL und App-Store-Bedingungen passen nicht zusammen. In der iOS-App spielt Üben › E-Gitarre deshalb die berechnete Saite, bis es CC0-Aufnahmen gibt. Mit `MIT_GPL=1 npm run sync` kämen sie trotzdem hinein (nicht empfohlen).
- Geteilte Links (Mitsingen, Live-Sitzung) zeigen auf die Web-Adresse, nicht auf die App.
- Der Live-Dienst nimmt Anfragen der App (`capacitor://localhost`) an, siehe `live/wrangler.json`. **Den Worker nach diesem Stand einmal neu bereitstellen** (`live/EINRICHTUNG.md`), sonst bekommt die iOS-App bei Live-Sitzungen „nicht erlaubt“.

## Was du einmalig brauchst

1. **Apple-Entwicklerkonto**: [developer.apple.com/programs](https://developer.apple.com/programs/) › „Enroll“, mit deiner Apple-ID (Zwei-Faktor an). Kostet 99 $ bzw. 99 € im Jahr. Als **Einzelperson** geht es meist in 1 bis 2 Tagen; im App Store steht dann dein Name als Anbieter. Als **Organisation** steht der Firmenname dort, dafür braucht es eine eingetragene Firma und eine D-U-N-S-Nummer (dauert länger).
2. **Mac mit macOS 15.6 oder neuer** (Apple-Menü › Über diesen Mac).
3. **Xcode 26 oder neuer** aus dem Mac App Store. Seit 28.04.2026 nimmt Apple nur noch Uploads an, die mit Xcode 26 und dem iOS-26-SDK gebaut sind. Xcode einmal öffnen und die Zusatzkomponenten mit iOS installieren lassen.
4. **Node.js 22 oder neuer** von [nodejs.org](https://nodejs.org) (LTS-Version).
5. In Xcode › Einstellungen › Accounts deine Apple-ID hinzufügen.

## App bauen und im Simulator testen

Im Terminal:

```sh
git clone https://github.com/simonsimtakt-wq/guitar-tuner.git
cd guitar-tuner/ios-app
npm install
npm run sync     # kopiert die Web-App nach www/ und in das Xcode-Projekt
npm run open     # öffnet das Projekt in Xcode
```

In Xcode:

1. Links oben das Projekt **App** anklicken › Target **App** › Reiter **Signing & Capabilities** › „Automatically manage signing“ an, bei **Team** dein Konto wählen.
2. Oben in der Leiste als Ziel einen Simulator wählen, z. B. „iPhone 17 Pro“, dann ▶︎ (Cmd+R). Das Mikrofon des Macs dient im Simulator als Mikrofon. Beim ersten Stimmen fragt iOS nach dem Mikrofon: „Erlauben“.
3. Zum Prüfen: Stimmen, Metronom mit Stummschalter (im Simulator nicht prüfbar, erst auf einem echten iPhone), Liederbuch, Einklang-Umschalter, Teilen-Knöpfe, Einstellungen › „Offline“ zeigt „Bereit“.

## Hochladen zu TestFlight

1. [App Store Connect](https://appstoreconnect.apple.com) › Apps › **+** › Neue App: Plattform iOS, Name „Musikwerkzeug“ (ist er vergeben, z. B. „Musikwerkzeug – Stimmgerät“), Primärsprache Deutsch, Bundle-ID `de.dsolutions.musikwerkzeug`, SKU `musikwerkzeug-ios`.
2. In Xcode als Ziel **Any iOS Device (arm64)** wählen › Menü **Product › Archive**.
3. Im Fenster „Organizer“ › **Distribute App** › **App Store Connect** › Upload. Nach 10 bis 30 Minuten ist der Build in App Store Connect unter **TestFlight** zu sehen.
4. **Testen ohne eigenes iPhone:** Unter TestFlight eine Gruppe „Externe Tester“ anlegen, den Build hinzufügen und einen **öffentlichen Link** erzeugen (bis 10.000 Tester). Der erste Build einer Gruppe geht kurz durch Apples Beta-Prüfung (meist unter einem Tag). Tester installieren die App „TestFlight“ und öffnen den Link. Interne Tester (bis 100, Mitglieder deines Kontos) brauchen keine Prüfung.

### Ohne eigenes iPhone archivieren

Xcode meldet „Your team has no devices from which to generate a provisioning profile“, solange kein iPhone im Konto registriert ist. Für TestFlight und den App Store reicht das Verteilungsprofil. So geht es trotzdem (Team `322H7WQMJ7` steht schon im Projekt):

```sh
cd ios-app/ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' \
  -archivePath ~/Desktop/Musikwerkzeug.xcarchive CODE_SIGNING_ALLOWED=NO archive
xcodebuild -exportArchive -archivePath ~/Desktop/Musikwerkzeug.xcarchive -exportPath ~/Desktop/Musikwerkzeug-export \
  -exportOptionsPlist ../../scripts/ExportOptions.plist -allowProvisioningUpdates
```

`scripts/ExportOptions.plist` signiert mit „Apple Distribution“ für App Store Connect. Mit `destination` = `upload` statt `export` lädt derselbe Befehl direkt hoch (die App muss dafür in App Store Connect angelegt sein).

## In den App Store

Texte, Altersfreigabe, Datenschutz-Angaben und Hinweise für die Prüfung stehen in [APP-STORE-TEXTE.md](APP-STORE-TEXTE.md). Bildschirmfotos in den verlangten Größen (iPhone 6,9″ 1320×2868, iPad 13″ 2064×2752) liegen im Projektordner unter `app-store/screenshots/` und lassen sich mit dem Testskript jederzeit neu machen.

Dann in App Store Connect bei der Version den Build wählen und **Zur Prüfung einreichen**. Die Prüfung dauert meist 1 bis 3 Tage.

## Neue Version der App

Die iOS-App aktualisiert sich **nicht** selbst aus dem Netz (Apple erlaubt kein Nachladen von Programmcode). Für eine neue Version:

```sh
cd guitar-tuner && git pull
cd ios-app && npm install && npm run sync
```

In Xcode beim Target App unter **General** die **Version** (z. B. 1.1) erhöhen und **Build** um eins hochzählen, dann wieder Archive › Upload.

## Aufbau

- `capacitor.config.json`: App-ID, Name, Hintergrundfarbe.
- `scripts/copy-web.mjs`: kopiert alle Dateien aus der `SHELL`-Liste in `sw.js` plus `icons/` und `sounds/` nach `www/`. Fehlt eine Datei, bricht es ab.
- `ios/App/App/AppDelegate.swift`: Audio-Sitzung (Stummschalter), Display an, kleines natives Modul `Awake`, das die Web-App über `Capacitor.nativePromise('Awake', 'set', { on })` aufruft.
- Startbild: `@capacitor/splash-screen` hält das Startbild, bis die Seite einmal gezeichnet ist (`index.html` ruft `SplashScreen.hide`), spätestens nach 4 s.
- `ios/App/App/Assets.xcassets`: App-Symbol (1024×1024, aus `icons/maskable-512.png` vergrößert) und Startbild.
- In `index.html` erkennt `NATIVE` die App; dort gibt es dann keinen Service Worker, „Offline bereit“ gilt immer, und Links nutzen `WEB_BASE` (die Web-Adresse).

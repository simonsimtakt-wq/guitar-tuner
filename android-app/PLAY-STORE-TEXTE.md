# Google Play – Texte und Angaben (Musikwerkzeug)

Alles zum Übernehmen in die Google Play Console. Zeichengrenzen von Google in Klammern. Alles bleibt später änderbar.

## Store-Eintrag (Hauptinformationen)

- **App-Name** (30): `Musikwerkzeug`
- **Kurzbeschreibung** (80): `Stimmgerät, Metronom, Griffe, Klavier und Liederbuch. Werbefrei und offline.`
- **Standardsprache:** Deutsch (Deutschland) – de-DE
- **App oder Spiel:** App · **Kostenlos**
- **Kategorie:** Musik & Audio
- **Tags** (bis 5): Stimmgerät, Metronom, Musikinstrumente, Musik lernen, Liederbuch
- **E-Mail für Nutzer** (Pflicht, öffentlich): `simonsimtakt@gmail.com`
- **Website:** https://simonsimtakt-wq.github.io/guitar-tuner/hilfe.html
- **Datenschutzerklärung:** https://simonsimtakt-wq.github.io/guitar-tuner/datenschutz.html

## Vollständige Beschreibung (4000)

```
Musikwerkzeug ist das werbefreie Werkzeug für Gitarre, Bass, Klavier, Streicher, Bläser und Gesang. Alles läuft auf dem Gerät, ohne Konto und auch ohne Internet.

STIMMGERÄT
• Gitarre, Bass, Geige, Bratsche, Cello, Kontrabass, Blockflöte, Saxophon, Trompete, Posaune und viele mehr
• Genaue und ruhige Tonerkennung über das Mikrofon, auch für Gesang
• Alternative Stimmungen wie Drop D, DADGAD oder Open G
• Referenztöne mit echten Instrumentenaufnahmen, einstellbarer Kammerton

METRONOM
• Tempo per Drehregler oder Tap, Taktarten, Unterteilungen und Swing
• Begleitung mit echtem Schlagzeug: Rock, Pop, Swing, Bossa Nova, Ballade und mehr
• Setlisten und sichtbarer Takt

GRIFFE UND KLAVIER
• Akkorde mit Griffbild, Fingersatz und Kapo, Quintenzirkel-Rad
• Akkorde mit anderem Basston wie D/F#
• Klavieransicht mit Umkehrungen und Begleitmustern

BASS
• Bass-Studio mit Griffbrett, Linien und Quintenzirkel

LIEDERBUCH „EINKLANG“
• Lieder mit Akkorden (ChordPro), Transponieren, Kapo, Favoriten und eigene Listen
• Liedtexte zum Mitsingen per Link oder QR-Code teilen

ÜBEN
• 15-Minuten-Plan, Anschlagmuster, Akkorde erkennen, Mitspielen, Rhythmustrainer
• Vom Blatt singen mit Solmisation, Cajon, E-Gitarre, Improvisieren

Ohne Werbung, ohne Tracking, ohne Anmeldung. Der Ton vom Mikrofon wird nur auf dem Gerät ausgewertet.
```

## Grafiken

Liegen im Projektordner unter `google-play/`, neu erzeugen mit `npm run web && node scripts/play-grafik.cjs <Ordner>`.

| Feld in der Play Console | Datei | Größe |
|---|---|---|
| App-Symbol | `symbol-512.png` | 512 × 512 |
| Funktionsgrafik | `funktionsgrafik.png` | 1024 × 500 |
| Screenshots Smartphone (2–8) | `screenshots/phone-1…6-*.png` | 1080 × 1920 |
| Screenshots Tablet 7 Zoll | `screenshots/tablet7-1…6-*.png` | 1080 × 1920 |
| Screenshots Tablet 10 Zoll | `screenshots/tablet10-1…6-*.png` | 1620 × 2880 |

## App-Inhalte (Menü „Richtlinien › App-Inhalte“)

- **Datenschutzerklärung:** URL oben.
- **App-Zugriff:** „Alle Funktionen sind ohne besonderen Zugriff verfügbar“ ist fast richtig. Nur das *Starten* einer Live-Sitzung („Gemeinsam singen“) braucht einen Gemeindecode. Sicherer: „Alle oder einige Funktionen sind eingeschränkt“ wählen und eine Anleitung hinterlegen: „Lieder › Liste › Mitsingen › Live starten, Gemeindecode: …“ (Code nur dort eintragen, nie im Repo).
- **Werbung:** Nein.
- **Einstufung des Inhalts (IARC-Fragebogen):** Kategorie „Alle anderen App-Typen“. Gewalt, Sexualität, Sprache, Drogen, Glücksspiel: alles Nein. Nutzerinteraktion: Nutzer können Liedtexte per Link teilen; kein Chat, keine öffentlichen Profile, kein Standort. Ergebnis erwartet: USK ohne Altersbeschränkung / PEGI 3.
- **Zielgruppe:** 13–15, 16–17, 18+ wählen (nicht „unter 13“, sonst gelten die strengeren Familien-Richtlinien). „Spricht die App Kinder an?“ Nein.
- **Datensicherheit:** siehe unten.
- **Behörden-App:** Nein. **Finanzfunktionen:** keine. **Gesundheit:** keine. **Nachrichten-App:** Nein.

## Datensicherheit (Formular „Datensicherheit“)

- **Erhebt oder teilt die App erforderliche Nutzerdatentypen?** **Nein.**
  - Begründung: keine Konten, keine Werbung, keine Analyse. Mikrofon-Ton wird nur auf dem Gerät ausgewertet, nie gespeichert oder gesendet. Einstellungen und Lieder bleiben auf dem Gerät.
  - Live-Sitzung: Liedtexte werden auf dem Gerät mit AES-GCM verschlüsselt, der Schlüssel steht nur im Link-Fragment und erreicht den Server nicht. Google zählt Daten, die Ende-zu-Ende-verschlüsselt übertragen werden, nicht als „erhoben“.
  - Liedtexte per Link/QR stehen im Link selbst, kein Server.
- **Werden Daten bei der Übertragung verschlüsselt?** Ja (HTTPS/WSS).
- **Können Nutzer das Löschen beantragen?** Es gibt keine Konten; Daten liegen nur auf dem Gerät und verschwinden mit der Deinstallation.
- Wer lieber vorsichtig angibt (wie im Apple-Formular): „Nutzerinhalte › Andere Nutzerinhalte“, erhoben, nicht geteilt, *vorübergehend verarbeitet*, optional, Zweck „App-Funktionen“.

## Versionshinweise (500)

```
Erste Version für Android: Stimmgerät für viele Instrumente und Gesang, Metronom mit echtem Schlagzeug, Griffe, Klavier, Bass, Liederbuch „Einklang“ und viele Übungen. Werbefrei, ohne Konto, offline.
```

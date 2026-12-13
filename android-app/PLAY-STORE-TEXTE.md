# Google Play Store – Texte & Angaben (Musikwerkzeug)

Alle Angaben zum direkten Übernehmen in die Google Play Console.

## App-Details
- **App-Name (max. 30 Zeichen):** `Musikwerkzeug`
- **Kurzbeschreibung (max. 80 Zeichen):** `Stimmgerät, Metronom, Griffe, Klavier, Liederbuch & Üben – offline & werbefrei.`
- **Kategorie:** Musik & Audio
- **Tags:** Stimmgerät, Metronom, Gitarre, Klavier, Liederbuch, Akkorde
- **Altersfreigabe (IARC):** USK 0 / PEGI 3 (keine Gewalt, keine Werbung, keine In-App-Käufe, keine offenen Nutzer-Chats)

## Vollständige Beschreibung (max. 4.000 Zeichen)
Musikwerkzeug bündelt alles, was du zum Stimmen, Üben und gemeinsamen Musizieren brauchst – komplett werbefrei, ohne Konto und vollständig offline nutzbar.

**Stimmen**
- Ruhiges, präzises Stimmgerät mit klarer Nadel und Cents-Skala
- Für Gitarre (inkl. alternativer Stimmungen), 4- & 5-Saiter-Bass, Streicher, Bläser und Gesang
- Echte Referenzklänge, einstellbarer Kammerton (z. B. 440 / 442 Hz) und Dauerton-Funktion

**Metronom & Rhythmus**
- Präzises Metronom mit Tap-Tempo, Unterteilungen, Swing, Gap-Training (Aussetzer) und 15 echten Schlagzeug-Grooves
- Eigener Rhythmus-Bereich mit Rhythmustrainer und 3D-Cajón zum schrittweisen Üben

**Griffe & Klavier**
- Übersichtliche Grifftabelle für Gitarre mit Quintenzirkel, Kapodaster-Rechner, alternativen Basstönen (z. B. D/F#) und Klangvorschau
- Spielbares Klavier mit Akkord-Umkehrungen, Fingersätzen, Handanzeige und optionaler MIDI-Keyboard-Unterstützung

**Liederbuch & Einklang**
- ChordPro-Liederbuch mit Transponieren, Kapodaster, Autoscroll, Favoriten, Setlisten und direktem Metronom
- Direkter Umschalter zu „Einklang“ zum Suchen, Organisieren und gemeinsamen Mitsingen (inkl. optionaler verschlüsselter Live-Sitzung per Link/QR-Code)

**Intelligentes Üben**
- Schlag- und Begleitmuster für Gitarre und Klavier Schritt für Schritt
- Mitspielen mit Mikrofon-Rückmeldung (Warte-Modus, Tempo-Steigerung, A–B-Loop)
- Untermalung & Tonartwechsel mit warmem Hintergrund-Pad
- Akkord-Quiz, Gehörtraining, Akkorde zeichnen und 15-Minuten-Übungsweg

**Datenschutz & Offline**
- Keine Anmeldung, kein Tracking, keine Werbung
- Mikrofon-Auswertung ausschließlich lokal auf dem Gerät
- Alle Einstellungen, Lieder und Listen bleiben auf deinem Gerät (inkl. JSON-Backup)

## Datensicherheit (Play Console – Data Safety)
- **Erhebt oder teilt die App Nutzerdaten?** Nein (keine Konten, kein Tracking, keine Werbung, keine Analyse-SDKs).
- **Audio / Mikrofon:** Wird ausschließlich lokal auf dem Gerät in Echtzeit ausgewertet (Stimmen/Üben), nicht gespeichert und nicht an Server übertragen.
- **Optionale Live-Sitzung („Gemeinsam singen“):** Nur wenn eine Leitung aktiv eine Live-Sitzung startet, werden die ausgewählten Liedtexte verschlüsselt temporär (max. 24 Stunden) über Cloudflare Workers bereitgestellt und danach automatisch gelöscht. Der Entschlüsselungsschlüssel bleibt im URL-Fragment und wird nicht an den Server übertragen.
- **Datenschutzerklärungs-URL:** Öffentliche URL zu [DATENSCHUTZ.md](DATENSCHUTZ.md) (z. B. auf GitHub Pages veröffentlichen).

## Versionshinweise (Release Notes – v1.5.2)
- Erstveröffentlichung für Android (basierend auf Musikwerkzeug app-v152)
- Ruhiges Stimmgerät mit Ausklang-Nachführung und Gesangs-Modus
- Metronom, 15 Schlagzeug-Grooves, Rhythmustrainer & 3D-Cajón
- Griffe, Klavier, Liederbuch/Einklang, Übungswege & Worship-Pad

# Datenschutzerklärung Musikwerkzeug – Android (Entwurf)

> Entwurf für die Google Play Console. Die Angaben in [eckigen Klammern] ausfüllen und die Seite öffentlich erreichbar machen (z. B. als `datenschutz.html` auf GitHub Pages). Keine Rechtsberatung.

**Verantwortlich:** [Name, Anschrift, E-Mail]

**Stand:** [Datum]

## Kurz gesagt

Musikwerkzeug funktioniert ohne Konto, ohne Werbung und ohne Tracking. Einstellungen, Lieder und Listen werden nur auf deinem Gerät gespeichert.

## Mikrofon

Die App nutzt das Mikrofon (`RECORD_AUDIO`) nur, wenn du eine Funktion startest, die zuhört (Stimmgerät, Akkorde erkennen, Gesang, Rhythmus). Der Ton wird nur auf dem Gerät ausgewertet. Er wird weder gespeichert noch übertragen.

## Daten auf dem Gerät

Einstellungen, eigene Lieder, Favoriten, Listen und Übungsstände liegen im Speicher der App auf deinem Gerät. Wir haben darauf keinen Zugriff. Beim Deinstallieren der App werden sie entfernt.

## Liedtexte teilen (Link oder QR-Code)

Teilst du Liedtexte zum Mitsingen, stehen die Texte im Link selbst. Sie werden nicht auf einem Server gespeichert. Wer den Link öffnet, ruft die Webseite https://simonsimtakt-wq.github.io/guitar-tuner/ auf (Anbieter: GitHub Inc., USA); GitHub verarbeitet dabei technisch notwendige Zugriffsdaten wie die IP-Adresse.

## Gemeinsam singen (Live-Sitzung)

Startest du eine Live-Sitzung, werden die gewählten Liedtexte und die aktuelle Position verschlüsselt an unseren Live-Dienst übertragen (Cloudflare Workers, Anbieter Cloudflare Inc.). Der Schlüssel zum Entschlüsseln steht nur im Link-Fragment und erreicht den Server nicht. Die Daten liegen dort nur bis zum Ende der Sitzung, höchstens 24 Stunden, und werden dann gelöscht. Zum Starten braucht es einen Gemeindecode; die App speichert davon nur eine befristete Freigabe auf deinem Gerät. Teilnehmende verbinden sich über einen Link; dabei verarbeitet Cloudflare technisch notwendige Verbindungsdaten wie die IP-Adresse.

## Deine Rechte

Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Widerspruch und Beschwerde bei einer Datenschutz-Aufsichtsbehörde. Kontakt: [E-Mail].

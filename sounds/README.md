# Klänge

`violin-G3.mp3`, `violin-D4.mp3`, `violin-A4.mp3`, `violin-E5.mp3`: Referenztöne der Geige (leere Saiten).

Quelle: [VS Chamber Orchestra: Community Edition (VSCO 2 CE)](https://github.com/sgossner/VSCO-2-CE), Solo Violin, Arco Vib. Aufgenommen von Sam Gossner und Simon Dalzell, Lizenz **CC0 1.0** (gemeinfrei).

Bearbeitung: 4,2 Sekunden ausgeschnitten, in Mono gewandelt, auf gleiche Lautstärke gebracht und so umgestimmt, dass der mittlere Ton exakt auf der Saite bei A = 440 Hz liegt (D4 aus der E4-Aufnahme). Andere Kammertöne verschiebt die App beim Abspielen.

## Klavier

`piano-33.mp3` … `piano-97.mp3` (17 Dateien, alle vier Halbtöne, MIDI-Nummer im Namen): Klavier für den Bereich „Klavier“.

Quelle: [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE), Keys/Upright Piano (mittlere Lautstärke, `Player_dyn2_rr1_*`). Aufgenommen von Simon Dalzell (Ivy Audio), Lizenz **CC0 1.0** (gemeinfrei). Dank an Versilian Studios und Ivy Audio.

Bearbeitung: Mono, Anfang auf den Anschlag geschnitten, tiefe Töne 5,5 s, hohe 2,5 s mit sanftem Ausklang, auf gleiche Lautheit gebracht (hohe Töne etwas leiser, wie das Ohr es erwartet). Jeder Ton spielt die nächste Aufnahme (höchstens zwei Halbtöne verschoben); die gemessene Stimmung jeder Aufnahme wird beim Abspielen ausgeglichen (`PIANO_CENTS` in index.html).

## Streicher und Bläser im Stimmgerät

`viola-*`, `cello-*`, `contrabass-*`, `flute-*`, `oboe-*`, `clarinet-*`, `bassoon-*`, `trumpet-*`, `horn-*`, `trombone-*`, `tuba-*` (MIDI-Nummer des klingenden Tons im Namen): Referenztöne für Bratsche, Cello, Kontrabass, Gambe und die Bläser.

Quelle: [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE), Lizenz **CC0 1.0** (gemeinfrei). Verwendet: Viola Section und Cello Section (sustain vibrato), Solo Contrabass (sustain ohne Vibrato), Flute (sustain ohne Vibrato), Oboe, Clarinet (sustain long), Bassoon, Trumpet, F Horn, Tenor Trombone, Tuba (jeweils gehaltene Töne).

Bearbeitung wie bei der Geige: Tonhöhe jeder Aufnahme gemessen und exakt auf den Halbton bei A = 440 Hz umgestimmt, 4,2 Sekunden ab dem Einsatz, Mono, gleiche Lautheit, sanfter Ausklang. Die App spielt die nächstgelegene Aufnahme der Instrumentenfamilie (höchstens fünf Halbtöne verschoben; Gambe nutzt Cello und Bratsche, Blockflöten die Querflöte, Flügelhorn die Trompete, Tenorhorn und Euphonium die Posaune). Saxophone haben noch keine Aufnahme und klingen synthetisch.

## Cajon

`cajon-bass-1.mp3`, `cajon-bass-2.mp3` (Bass), `cajon-slap-1.mp3`, `cajon-slap-2.mp3` (Slap an der Kante), `cajon-ghost-1.mp3`, `cajon-ghost-2.mp3` (leise Ghostnotes), `cajon-tone-1.mp3` (trockener Bass, für die Faust): Klänge für Üben › Cajon.

Quelle: [FreePats World Percussion](https://freepats.zenvoid.org/Percussion/world-and-rare-percussion.html) (2020-09-05), Cajón flamenco, gespielt von Xavimart, aufgenommen von Xavimart, Gonzalo und Roberto, Lizenz **CC0 1.0** (gemeinfrei). Verwendet: 109/110 = Bass, 216/221 = Slap, 219/214 = Ghost, 206 = Faust (Dateinummern der Sammlung).

Bearbeitung: Mono, auf 0,4 s gekürzt mit kurzem Ausklang, Lautstärken aufeinander abgestimmt (Ghostnotes leise). Bis app-v166 kamen die Klänge aus VCSL (Slap zu dumpf). Die Hände in Cajon- und Klavier-Animation sind ein eigenes 3D-Modell, in Blender gebaut und gerendert (Skript `docs/haende-blender.py`), als Bild in index.html.

## E-Gitarre

`egit-40.mp3` … `egit-84.mp3` (jeder Ganzton von E2 bis C6, klingen lassen) und `egit-m40.mp3` … `egit-m66.mp3` (dieselben Töne mit dem Handballen gedämpft, für Palm-Mute): Klänge für Üben › E-Gitarre.

Quelle: „FS Gibson Les Paul Electric Guitar Neck Pickup Direct In“ von Gary Campion (FlameStudios, 2008), in der SF3-Fassung aus [gdm-2112/electric-guitar-soundfonts](https://github.com/gdm-2112/electric-guitar-soundfonts) (`SF3/FlameStudios/std_muted_mod`). Lizenz **GNU GPL v3** (siehe `LIZENZ-GPL.txt`); die vollständige Quelle (SF2/SF3-Datei mit allen Aufnahmen) liegt unter dem Link oben.

Bearbeitung: mittlere Anschlagstärke, Anfang auf den Anschlag geschnitten, 4,5 s (gedämpft 0,7 s) mit sanftem Ausklang, auf gleiche Lautheit gebracht, als MP3 gespeichert. Jeder Ton spielt die nächste Aufnahme (höchstens einen Halbton verschoben), die gemessene Stimmung jeder Aufnahme wird beim Abspielen ausgeglichen (`EG_CENTS` in index.html). Hals, Mitte und Steg sind Klangfilter über derselben Aufnahme.

## E-Bass

`bass-23.mp3` … `bass-56.mp3` (alle drei Halbtöne von tiefem H0 bis Gis3, Fingerstyle klingen lassen), `bass-m28.mp3`, `bass-m38.mp3` (kurz gedämpft/Staccato) und `bass-ghost.mp3` (gedämpfte Ghost-Note): Klänge für Üben › Bassgitarre.

Quelle: „Black And Blue Basses“ (`darkblack` 5-Saiter Fingerstyle) von Karoryfer Samples, [sfzinstruments/karoryfer.black-and-blue-basses](https://github.com/sfzinstruments/karoryfer.black-and-blue-basses). Lizenz **CC0 1.0 Universal** (gemeinfrei — uneingeschränkt in Web, iOS App Store und Google Play Store enthalten).

Bearbeitung: mittlere Anschlagstärke (`mf`), Anfang auf den Anschlag geschnitten, 3,6 s (Staccato 0,55 s, Ghost 0,30 s) mit sanftem Ausklang, Mono 44,1 kHz, auf −16 LUFS normalisiert, als MP3 (64 kbps) gespeichert. Klangformung (P-Bass, J-Bass, Humbucker, Palm-Mute, Slap) sowie der Moog-Worship-Synth-Bass und die Bass-Pedalkette laufen über Web Audio in `bass-audio.js`.


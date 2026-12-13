'use strict';

// Curated Bass Studio Stage 1 curriculum, pedalboard presets, and worship/general gear guide.
const BassData = (() => {
  const KEYS = [
    { pc: 7, name: 'G' },
    { pc: 2, name: 'D' },
    { pc: 0, name: 'C' },
    { pc: 9, name: 'A' },
    { pc: 4, name: 'E' },
    { pc: 5, name: 'F' },
  ];

  // Stage 1: 7 visual beginner lessons ("Vom ersten Ton sicher in die Band")
  // Each lesson returns concrete bars for the active rig ('4' | '4d' | '5') and keyPc.
  const LESSONS = [
    {
      id: 'posture',
      nr: '1.1',
      name: 'Basis & Haltung',
      short: '1–2–4 Fingersatz',
      bpm: 64,
      preset: 'warm',
      zone: 'mid',
      transposable: false,
      keyPc: 7,
      when: 'Deine allererste Übung: entspannte Greifhand ohne Überstreckung.',
      how: 'Greife immer knapp vor dem Bundstäbchen (Richtung Korpus), nicht in der Mitte des Bundes. In den Bünden 1 bis 4 nutzt man am Bass den Kontrabass-Fingersatz: Zeigefinger (1) – Mittelfinger (2) – kleiner Finger (4, gestützt vom Ringfinger).',
      muteTip: 'Handgelenk gerade lassen, Daumen locker auf der Halsrückseite etwa gegenüber dem Mittelfinger.',
      build(rigId, _keyPc, BT) {
        const rig = BT.getRig(rigId);
        const sIdx = rig.id === '5' ? 1 : 0; // E-string (or D on Drop D)
        const open = rig.strings[sIdx];
        const frets = [1, 2, 3, 2];
        return {
          bars: frets.map((f, i) => ({
            label: BT.noteName(open + f),
            deg: String(i + 1),
            notes: [{ s: sIdx, f, midi: open + f, finger: BT.fingerForFret(f, 1), role: 'root' }],
            events: [
              { t: 0, s: sIdx, f, midi: open + f, len: 6, hand: 'Z', v: 0.85 },
              { t: 8, s: sIdx, f, midi: open + f, len: 6, hand: 'M', v: 0.78 },
            ],
          })),
        };
      },
    },
    {
      id: 'muting',
      nr: '1.2',
      name: 'Zupfhand & Muting',
      short: 'Wechselschlag & Daumen',
      bpm: 68,
      preset: 'warm',
      zone: 'mid',
      transposable: false,
      keyPc: 4,
      when: 'Der wichtigste Unterschied zwischen Anfänger- und Profi-Klang: ungespielte Saiten schweigen.',
      how: 'Zupfe abwechselnd mit Zeigefinger (Z) und Mittelfinger (M) wie zwei gehende Beine. Dein Daumen wandert mit („Floating Thumb“): Spielst du die D- oder G-Saite, liegt der Daumen sanft auf der E- oder A-Saite und dämpft sie ab.',
      muteTip: 'Nach jedem Zupfen landet dein Finger weich auf der nächsttieferen Saite („Rest Stroke“) — das gibt Volumen und bremst automatisch.',
      build(rigId, _keyPc, BT) {
        const rig = BT.getRig(rigId);
        const start = rig.id === '5' ? 1 : 0;
        const idxs = [start, start + 1, start + 2, start + 3];
        return {
          bars: idxs.map((sIdx) => {
            const midi = rig.strings[sIdx];
            return {
              label: rig.names[sIdx] + ' (leer)',
              deg: '0',
              notes: [{ s: sIdx, f: 0, midi, finger: 0, role: 'root' }],
              events: [
                { t: 0,  s: sIdx, f: 0, midi, len: 3.5, hand: 'Z', v: 0.88 },
                { t: 4,  s: sIdx, f: 0, midi, len: 3.5, hand: 'M', v: 0.78 },
                { t: 8,  s: sIdx, f: 0, midi, len: 3.5, hand: 'Z', v: 0.84 },
                { t: 12, s: sIdx, f: 0, midi, len: 3.5, hand: 'M', v: 0.76 },
              ],
            };
          }),
        };
      },
    },
    {
      id: 'naturals',
      nr: '1.3',
      name: 'Erste Töne (Bund 0–5)',
      short: 'Leersaiten & Stammtöne',
      bpm: 68,
      preset: 'warm',
      zone: 'mid',
      transposable: false,
      keyPc: 0,
      when: 'Kenne die wichtigsten Töne der tiefen Saiten bis Bund 5 — damit begleitest du schon die meisten Lieder.',
      how: 'Auf der E-Saite liegen E (leer), F (1), G (3) und A (5). Auf der A-Saite liegen A (leer), H (2), C (3) und D (5). Sprich beim Spielen jeden Tonnamen laut mit!',
      muteTip: 'Achte beim Saitenwechsel von E auf A darauf, dass dein Greif- oder Zupffinger die tiefe E-Saite sofort stoppt.',
      build(rigId, _keyPc, BT) {
        const rig = BT.getRig(rigId);
        const eStr = rig.id === '5' ? 1 : 0;
        const aStr = eStr + 1;
        const seq = rig.id === '4d'
          ? [
              { s: eStr, f: 0, lbl: 'D' },
              { s: eStr, f: 2, lbl: 'E' },
              { s: eStr, f: 5, lbl: 'G' },
              { s: aStr, f: 3, lbl: 'C' },
            ]
          : [
              { s: eStr, f: 3, lbl: 'G' },
              { s: aStr, f: 0, lbl: 'A' },
              { s: aStr, f: 3, lbl: 'C' },
              { s: aStr, f: 5, lbl: 'D' },
            ];
        return {
          bars: seq.map((it) => {
            const midi = rig.strings[it.s] + it.f;
            return {
              label: it.lbl,
              deg: BT.degreeName(midi, 0),
              notes: [{ s: it.s, f: it.f, midi, finger: BT.fingerForFret(it.f, it.f >= 5 ? 3 : 1), role: 'root' }],
              events: [
                { t: 0, s: it.s, f: it.f, midi, len: 7.5, hand: 'Z', v: 0.86 },
                { t: 8, s: it.s, f: it.f, midi, len: 7.5, hand: 'M', v: 0.78 },
              ],
            };
          }),
        };
      },
    },
    {
      id: 'sustain',
      nr: '1.4',
      name: 'Ganze, Halbe & Tonende',
      short: 'Strophen-Fundament',
      bpm: 66,
      preset: 'warm',
      zone: 'neck',
      transposable: true,
      keyPc: 7,
      when: 'Ruhige Strophe im Worship oder einer Ballade: wenige, warme Töne mit bewusster Stille.',
      how: 'Zupfe nahe am Hals für einen runden, warmen Ton. Lass den Grundton 3 Schläge lang tragen und dämpfe ihn exakt auf Schlag 4 ab (Greifhand locker lösen, ohne die Saite zu verlassen). So atmet das Lied!',
      muteTip: 'Die Stille auf Schlag 4 gibt dem Übergang zum nächsten Akkord Klarheit und verhindert Wummern.',
      build(rigId, keyPc, BT) {
        const box = BT.worshipBox(rigId, keyPc);
        return {
          bars: box.map((b) => ({
            label: b.chord,
            deg: b.deg,
            notes: [{ s: b.s, f: b.f, midi: b.midi, finger: b.finger, role: 'root' }],
            events: [
              { t: 0, s: b.s, f: b.f, midi: b.midi, len: 11.5, hand: 'Z', v: 0.86 },
              { t: 12, mute: true, hand: 'M' },
            ],
          })),
        };
      },
    },
    {
      id: 'worshipbox',
      nr: '1.5',
      name: 'Die Worship-Box (I–V–vi–IV)',
      short: 'Geometrie in 12 Tonarten',
      bpm: 74,
      preset: 'warm',
      zone: 'mid',
      transposable: true,
      keyPc: 7,
      when: 'Die wichtigste Akkordfolge moderner Musik — als festes Griffbrett-Muster.',
      how: 'Weil Bass-Saiten rein in Quarten gestimmt sind, liegen 1 – 5 – 6m – 4 in fast jeder Tonart direkt beieinander. Probiere oben verschiedene Tonarten aus: das Muster wandert einfach mit!',
      muteTip: 'Halte die Hand ruhig in einer Lage. Minimale Wege bedeuten saubereres Timing und weniger Nebengeräusche.',
      build(rigId, keyPc, BT) {
        const box = BT.worshipBox(rigId, keyPc);
        return {
          bars: box.map((b) => ({
            label: b.chord,
            deg: b.deg,
            notes: [{ s: b.s, f: b.f, midi: b.midi, finger: b.finger, role: 'root' }],
            events: [
              { t: 0, s: b.s, f: b.f, midi: b.midi, len: 7.5, hand: 'Z', v: 0.88 },
              { t: 8, s: b.s, f: b.f, midi: b.midi, len: 5.5, hand: 'M', v: 0.78 },
              { t: 14, s: b.s, f: b.f, midi: b.midi, len: 1.8, hand: 'Z', v: 0.72 },
            ],
          })),
        };
      },
    },
    {
      id: 'slash',
      nr: '1.6',
      name: 'Slash-Chords lesen',
      short: 'Nach dem / steht dein Ton',
      bpm: 70,
      preset: 'warm',
      zone: 'neck',
      transposable: true,
      keyPc: 7,
      when: 'Überall im Worship-Liederbuch: D/F#, G/H, C/E. Der Bass erzeugt die absteigende Melodie.',
      how: 'Einfache Grundregel: Steht ein Schrägstrich im Akkord (z. B. D/F#), spielen Gitarre und Klavier D-Dur — du am Bass spielst den Ton HINTER dem Schrägstrich (F#). So entsteht die fließende Linie 1 → 5/7 → 6m → 4.',
      muteTip: 'Lass jeden Ton weich in den nächsten übergehen (Legato): erst loslassen, wenn der nächste Finger greift.',
      build(rigId, keyPc, BT) {
        const useFlats = BT.FLAT_KEYS.has(BT.normPc(keyPc));
        const n = (semi) => BT.noteName(keyPc + semi, useFlats);
        const chords = [
          { sym: n(0),               deg: '1',   pc: BT.normPc(keyPc) },
          { sym: n(7) + '/' + n(11), deg: '5/7', pc: BT.normPc(keyPc + 11), slash: true },
          { sym: n(9) + 'm',         deg: '6m',  pc: BT.normPc(keyPc + 9) },
          { sym: n(5),               deg: '4',   pc: BT.normPc(keyPc + 5) },
        ];
        const rootPos = BT.bestBassPosition(rigId, keyPc, { minFret: 0, maxFret: 7, preferFret: 3 });
        const prefer = Math.max(2, rootPos.f);
        return {
          bars: chords.map((ch) => {
            const pos = BT.bestBassPosition(rigId, ch.pc, { minFret: Math.max(0, prefer - 3), maxFret: prefer + 4, preferFret: prefer });
            return {
              label: ch.sym,
              deg: ch.deg,
              slash: !!ch.slash,
              notes: [{ s: pos.s, f: pos.f, midi: pos.midi, finger: BT.fingerForFret(pos.f, Math.max(1, prefer - 1)), role: ch.slash ? 'slash' : 'root' }],
              events: [
                { t: 0, s: pos.s, f: pos.f, midi: pos.midi, len: 7.6, hand: 'Z', v: 0.88 },
                { t: 8, s: pos.s, f: pos.f, midi: pos.midi, len: 7.6, hand: 'M', v: 0.8 },
              ],
            };
          }),
        };
      },
    },
    {
      id: 'eighths',
      nr: '1.7',
      name: 'Gleichmäßiger Achtel-Puls',
      short: 'Worship- & Rock-Motor',
      bpm: 78,
      preset: 'punch',
      zone: 'mid',
      transposable: true,
      keyPc: 7,
      when: 'Refrain, Bridge-Aufbau und treibende Pop/Rock-Stellen: Energie durch Konstanz, nicht durch Hektik.',
      how: '8 absolut gleichmäßige Achtel im Wechselschlag (Z–M–Z–M). Betone die 1 und die 3 minimal stärker, bleib aber entspannt. Übe den ganzen Durchlauf erst sehr leise (Strophe) und steigere dann gleichmäßig bis zum Refrain!',
      muteTip: 'Zupfe für mehr Definition leicht Richtung Steg. Nicht an den Saiten reißen — lieber den Amp lauter drehen.',
      build(rigId, keyPc, BT) {
        const box = BT.worshipBox(rigId, keyPc);
        return {
          bars: box.map((b) => ({
            label: b.chord,
            deg: b.deg,
            notes: [{ s: b.s, f: b.f, midi: b.midi, finger: b.finger, role: 'root' }],
            events: [0, 2, 4, 6, 8, 10, 12, 14].map((t, i) => ({
              t,
              s: b.s,
              f: b.f,
              midi: b.midi,
              len: 1.75,
              hand: i % 2 === 0 ? 'Z' : 'M',
              v: t === 0 ? 0.92 : (t === 8 ? 0.82 : 0.68),
            })),
          })),
        };
      },
    },
  ];

  // Bass Pedalboard definitions (signal chain: Bass -> Comp -> Octaver -> Drive w/ Clean-Blend -> Filter/Chorus -> Amp/DI)
  const PEDALS = [
    {
      id: 'comp',
      n: 'Kompressor',
      what: 'Macht tiefe und hohe Saiten gleich laut, gibt tragendes Fundament.',
      k: [['sus', 'Comp'], ['att', 'Attack'], ['lvl', 'Level']],
      tip: '<p><b>Comp:</b> 10 bis 12 Uhr für einen gleichmäßigen Worship-Fundamentton. Zu viel quetscht den Anschlag weg.</p><p><b>Attack:</b> Etwas langsamer (12–2 Uhr, ca. 20 ms) lässt den natürlichen Finger-Anschlag durch, bevor die Kompression greift.</p><p><b>Level:</b> An und aus gleich laut einstellen.</p>',
    },
    {
      id: 'oct',
      n: 'Octaver',
      what: 'Mischt eine tiefe Sub-Oktave (−1 Oktave) dazu — ideal für 4-Saiter und Down-Bridges.',
      k: [['sub', 'Sub −1'], ['dry', 'Dry']],
      tip: '<p><b>Dry hoch, Sub moderat (10–12 Uhr):</b> Macht den 4-Saiter warm und voll, ohne schwammig zu werden.</p><p><b>Sub voll, Dry zurück (9 Uhr) + Filter/Drive:</b> Der klassische Modern-Worship-Synth-Bass-Trick mit dem normalen E-Bass!</p><p><b>Tipp:</b> Funktioniert am saubersten ab dem 5. Bund (A-Saite / D-Saite aufwärts).</p>',
    },
    {
      id: 'drive',
      n: 'Preamp / Drive',
      what: 'Röhren-Wärme und Growl mit Clean-Blend — unten sauber, oben durchsetzungsfähig.',
      k: [['gain', 'Drive'], ['blend', 'Blend'], ['tone', 'Tone']],
      tip: '<p><b>Blend ist am Bass Pflicht!</b> 50–70 % Clean-Signal erhalten den klaren Tiefbass, während die Zerre in den Mitten knurrt und sich im vollen Refrain durchsetzt.</p><p><b>Drive:</b> 9–11 Uhr für warme Röhren-Sättigung, 1–2 Uhr für Rock- und Bridge-Drive.</p>',
    },
    {
      id: 'mod',
      n: 'Filter / Chorus',
      what: 'Tiefpass-Wärme für Synth/Vintage oder sanfter Chorus für Gebet und Flächen.',
      k: [['cut', 'Tone / Cut'], ['cho', 'Chorus']],
      tip: '<p><b>Tone / Cut:</b> Links für warmen, runden P-Bass-/Motown-Ton oder geschlossene Worship-Strophen; rechts für brillanten Modern-Punch.</p><p><b>Chorus:</b> Sehr sparsam (8–11 Uhr) für ruhige Intros, Gebetszeiten oder Balladen.</p>',
    },
    {
      id: 'amp',
      n: 'Amp / DI',
      what: 'Klangregelung für Bühne und Mischpult (inkl. High-Pass-Filter gegen Mulm).',
      k: [['bass', 'Bass'], ['mid', 'Mitten'], ['treb', 'Höhen'], ['hpf', 'HPF']],
      fixed: true,
      tip: '<p><b>Mitten machen dich hörbar!</b> Zu viel Bass macht den Raum nur schwammig. Leichte Mitten-Anhebung (120–400 Hz) sorgt dafür, dass man jeden Ton klar ortet.</p><p><b>HPF (High-Pass-Filter):</b> Schneidet unhörbaren Sub-Mulm unter 35–45 Hz ab — die Tontechnik wird dich lieben.</p>',
    },
  ];

  const BASE_FX = {
    comp:  { on: true,  sus: 0.42, att: 0.55, lvl: 0.55 },
    oct:   { on: false, sub: 0.45, dry: 0.85 },
    drive: { on: false, gain: 0.35, blend: 0.45, tone: 0.5 },
    mod:   { on: false, cut: 0.72, cho: 0.25 },
    amp:   { bass: 0.55, mid: 0.55, treb: 0.48, hpf: 0.25 },
  };

  const PRESETS = [
    {
      id: 'warm',
      n: 'Warm Worship',
      pickup: 'pbass',
      what: 'Runder, tragender P-Bass-Ton mit sanftem Kompressor. Passt für 80 % aller Worship-Lieder.',
      fx: { comp: { on: true, sus: 0.42, att: 0.55 }, oct: { on: false }, drive: { on: false }, mod: { on: true, cut: 0.48, cho: 0 }, amp: { bass: 0.62, mid: 0.54, treb: 0.36, hpf: 0.25 } },
    },
    {
      id: 'punch',
      n: 'Modern Punch',
      pickup: 'jbass',
      what: 'Knurriger J-Bass mit leichtem Preamp-Drive und Clean-Blend — setzt sich im vollen Refrain durch.',
      fx: { comp: { on: true, sus: 0.5, att: 0.45 }, oct: { on: false }, drive: { on: true, gain: 0.42, blend: 0.42, tone: 0.58 }, mod: { on: false, cut: 0.78, cho: 0 }, amp: { bass: 0.54, mid: 0.68, treb: 0.62, hpf: 0.3 } },
    },
    {
      id: 'sub',
      n: 'Sub-Octaver',
      pickup: 'pbass',
      what: 'Trockener Grundton plus warme Sub-Oktave (−1 Okt.) — macht den 4-Saiter in der Bridge riesig.',
      fx: { comp: { on: true, sus: 0.55, att: 0.5 }, oct: { on: true, sub: 0.58, dry: 0.75 }, drive: { on: false }, mod: { on: true, cut: 0.42, cho: 0 }, amp: { bass: 0.68, mid: 0.48, treb: 0.3, hpf: 0.2 } },
    },
    {
      id: 'synth',
      n: 'Moog Synth-Bass',
      pickup: 'synth',
      what: 'Analoger Worship-Synth-Bass (Sub-Sinus + Sägezahn durch Tiefpassfilter) für moderne Intros & Bridges.',
      fx: { comp: { on: true, sus: 0.5, att: 0.35 }, oct: { on: false }, drive: { on: true, gain: 0.28, blend: 0.35, tone: 0.4 }, mod: { on: true, cut: 0.44, cho: 0.15 }, amp: { bass: 0.72, mid: 0.5, treb: 0.38, hpf: 0.2 } },
    },
    {
      id: 'vintage',
      n: 'Palm-Mute Vintage',
      pickup: 'pbass',
      mute: true,
      what: 'Kurz, holzig und trocken wie Flatwound-Saiten — ideal für ruhige Strophen und Akustik-Sets.',
      fx: { comp: { on: true, sus: 0.45, att: 0.6 }, oct: { on: false }, drive: { on: false }, mod: { on: true, cut: 0.34, cho: 0 }, amp: { bass: 0.58, mid: 0.6, treb: 0.22, hpf: 0.3 } },
    },
    {
      id: 'slap',
      n: 'Funk & Slap',
      pickup: 'jbass',
      what: 'Schneller Kompressor, leichte Mitten-Delle und brillante Höhen für Funk, Pop & Upbeat-Praise.',
      fx: { comp: { on: true, sus: 0.62, att: 0.35 }, oct: { on: false }, drive: { on: false }, mod: { on: false, cut: 0.9, cho: 0 }, amp: { bass: 0.64, mid: 0.35, treb: 0.78, hpf: 0.3 } },
    },
    {
      id: 'prayer',
      n: 'Gebet & Fläche',
      pickup: 'pbass',
      what: 'Warmes Fundament mit subtilem Chorus — trägt ruhige Gebetszeiten und Übergänge ohne zu stören.',
      fx: { comp: { on: true, sus: 0.52, att: 0.65 }, oct: { on: true, sub: 0.35, dry: 0.85 }, drive: { on: false }, mod: { on: true, cut: 0.4, cho: 0.45 }, amp: { bass: 0.62, mid: 0.46, treb: 0.32, hpf: 0.22 } },
    },
  ];

  const GEAR = [
    {
      open: true,
      title: 'Das Minimum für die Band',
      html: '<p><b>4-Saiter E-Bass</b> (z. B. P-Bass für warmen Allround-Ton oder J-Bass für mehr Flexibilität). Frische Nickel-Roundwound-Saiten klingen klar und ausgewogen.</p><p><b>Stimmgerät-Pedal</b> ganz vorn in der Kette — schaltet den Bass beim Stimmen stumm.</p><p><b>Preamp / DI-Box</b> (z. B. SansAmp, Tone Hammer, HX Stomp oder einfache aktive DI-Box): geht direkt symmetrisch per XLR ins Mischpult. Auf modernen, leisen Bühnen schlägt ein guter Preamp oft einen schweren Verstärker.</p><p><b>Breiter, gepolsterter Gurt:</b> So einstellen, dass der Bass im Stehen genauso hoch hängt wie im Sitzen.</p>',
    },
    {
      title: '4-Saiter vs. 5-Saiter (ehrlich verglichen)',
      html: '<p><b>4-Saiter (E–A–D–G):</b> Schmalerer Hals, leichteres Abdämpfen, für Einsteiger ideal. Für Lieder in D reicht oft einfach <b>Drop D</b> (E-Saite einen Ganzton tiefer auf D) oder ein Sub-Octaver.</p><p><b>5-Saiter (H–E–A–D–G):</b> Tiefes D, C und H ohne Umstimmen — im modernen Worship extrem praktisch für große Refrains und enges Lagenspiel zwischen Bund 3 und 8. Erfordert dafür saubereres Abdämpfen der tiefen H-Saite.</p><p><b>Profi-Regel am 5-Saiter:</b> Das tiefe H/C/D ist ein <i>dynamischer Trumpf</i> für Refrain &amp; Bridge, kein Dauerzustand in Strophe 1.</p>',
    },
    {
      title: 'Reihenfolge der Bass-Pedale',
      html: '<p><b>Stimmgerät → Octaver / Envelope-Filter → Kompressor → Preamp / Drive (mit Clean-Blend) → Chorus → DI / Amp.</b></p><p><b>Warum Octaver ganz vorn?</b> Er braucht ein sauberes, unverzerrtes Signal, damit er die Tonhöhe sauber erkennt.</p><p><b>Warum Clean-Blend bei Drive?</b> Reine Gitarren-Verzerrer klauen am Bass das tiefe Fundament. Ein Bass-Overdrive mischt immer cleanen Tiefbass dazu.</p>',
    },
    {
      title: 'Im Gottesdienst & mit der Tontechnik',
      html: '<p><b>Mit der Kick-Drum verschmelzen:</b> Höre im In-Ear-Mix vor allem auf Schlagzeug (Kick + Klick) und Gesang — nicht nur auf dich selbst.</p><p><b>Platz lassen:</b> Wenn Strophe 1 nur mit Klavier und Gesang startet, ist <i>Nicht-Spielen (Tacet)</i> oft das stärkste Arrangement-Mittel. Dein Einsatz in Strophe 2 oder im Refrain hebt das ganze Lied.</p><p><b>Frequenzen &amp; Lautstärke:</b> Zu viel Bass-Regler am Amp macht es im Raum nur breiig. Etwas mehr Tiefmitten (150–350 Hz) + High-Pass-Filter bei 35–40 Hz machen dich klar hörbar.</p><p><b>Mit Synth-Bass / Tracks:</b> Wenn ein Synth-Bass unter 80 Hz spielt, wechsle in höhere Lagen (A-/D-Saite) oder pausiere in den reinen Synth-Strophen, statt dagegen anzuspielen.</p>',
    },
    {
      title: 'Häufige Fehler (und die schnelle Lösung)',
      html: '<p><b>Wummernde Leersaiten:</b> Immer mit dem Daumen der Zupfhand (Floating Thumb) und freien Greiffingern dämpfen.</p><p><b>Alles gleich lang spielen:</b> Achte bewusst auf den Moment, in dem ein Ton <i>endet</i> — genau dort entsteht Groove.</p><p><b>Über den Gesang füllen:</b> Fills und Läufe gehören ans <i>Zeilenende</i> oder in den Taktübergang, nie über neue Textzeilen.</p><p><b>Zu hart anschlagen:</b> Lieber entspannt und gleichmäßig zupfen und den Preamp/Amp die Lautstärke machen lassen.</p>',
    },
  ];


  // ------------------------------------------------------------------ Stage 2 & 3 builders
  // Lines: events with o = semitones from the tonic (tonic placed low and playable on the rig)
  function tonicMidi(BT, rigId, keyPc, lo, hi) {
    const rig = BT.getRig(rigId);
    const low = rig.strings[0], top = rig.strings[rig.strings.length - 1] + 12;
    let m = low + BT.normPc(keyPc - low);
    while (m + lo < low) m += 12;
    while (m + hi > top && m - 12 + lo >= low) m -= 12;
    return m;
  }
  function chordOf(BT, keyPc, deg, minor, bassDeg) {
    return BT.degreeChord(keyPc, deg, minor, bassDeg);
  }
  // bars: [{deg, minor?, bass?, lbl?, ev: [{t, len, o, v?, ghost?, mute?, hand?}]}]
  function lineBuild(rigId, keyPc, BT, bars, opts = {}) {
    const offs = bars.flatMap((b) => b.ev.filter((e) => e.o != null).map((e) => e.o));
    const lo = Math.min(0, ...offs), hi = Math.max(0, ...offs);
    const tonic = tonicMidi(BT, rigId, keyPc, lo, hi);
    const pref = Math.max(1, BT.placeMidi(rigId, tonic, 3) ? BT.placeMidi(rigId, tonic, 3).f : 3);
    const useFlats = BT.FLAT_KEYS.has(BT.normPc(keyPc));
    let hand = 'M';
    return {
      bars: bars.map((b) => {
        const ch = b.deg ? chordOf(BT, keyPc, b.deg, b.minor ?? null, b.bass || null) : null;
        const notes = [];
        const events = b.ev.map((e) => {
          if (e.mute) return { t: e.t, mute: true, hand: 'M' };
          const midi = tonic + e.o;
          const p = BT.placeMidi(rigId, midi, e.fret ?? opts.fret ?? pref) || { s: 0, f: 0 };
          hand = hand === 'Z' ? 'M' : 'Z';
          const pc = BT.normPc(midi);
          const role = ch ? (pc === ch.bass && ch.bass !== ch.root ? 'slash' : (pc === ch.root ? 'root' : 'tone')) : (e.o === 0 ? 'root' : 'tone');
          if (!e.ghost && !notes.some((n) => n.s === p.s && n.f === p.f)) notes.push({ s: p.s, f: p.f, midi, finger: BT.fingerForFret(p.f, Math.max(1, pref - 1)), role });
          return { t: e.t, s: p.s, f: p.f, midi, len: e.len ?? 2, hand: e.hand || hand, v: e.v ?? (e.t === 0 ? 0.9 : 0.78), ghost: !!e.ghost, stac: !!e.stac, slideTo: e.slide != null ? tonic + e.slide : undefined };
        });
        return {
          label: b.lbl || (ch ? ch.name : BT.noteName(tonic + (b.ev.find((e) => e.o != null) || { o: 0 }).o, useFlats)),
          deg: b.num || (b.deg ? BT.nashvillePcs(ch.root, ch.minor, ch.bass, keyPc) : ''),
          slash: !!(ch && ch.bass !== ch.root),
          chord: ch ? { root: ch.root, minor: ch.minor, bass: ch.bass } : null,
          notes,
          events,
        };
      }),
    };
  }
  // Role patterns over a progression: R root(or slash bass), 5, 8, 3, b7, 6, A chromatic approach to next root, g ghost
  // prog: [[deg, minor?, bassDeg?]], pat: [{t, len, r, v?}] (or a function of bar index)
  function progBuild(rigId, keyPc, BT, prog, pat, opts = {}) {
    const rig = BT.getRig(rigId);
    const useFlats = BT.FLAT_KEYS.has(BT.normPc(keyPc));
    const first = chordOf(BT, keyPc, prog[0][0], prog[0][1] ?? null, prog[0][2] || null);
    const rootPos = BT.bestBassPosition(rigId, first.bass, { minFret: 0, maxFret: 7, preferFret: opts.fret ?? 3 });
    const prefer = Math.max(2, rootPos.f);
    let prevMidi = rootPos.midi;
    const chords = prog.map(([d, m, b]) => chordOf(BT, keyPc, d, m ?? null, b || null));
    const roots = chords.map((c) => {
      const pos = BT.bestBassPosition(rigId, c.bass, { minFret: Math.max(0, prefer - 3), maxFret: prefer + 4, preferFret: prefer });
      return pos.midi;
    });
    let hand = 'M';
    return {
      bars: chords.map((c, bi) => {
        const r = roots[bi];
        const next = roots[(bi + 1) % roots.length];
        const third = r + (c.minor ? 3 : 4);
        const pick = (role) => ({ R: r, 5: r + 7, 8: r + 12, 3: third, b7: r + 10, 6: r + 9, '-5': r - 5, A: next + (next >= r ? -1 : 1), N: next, g: r })[role] ?? r;
        const notes = [];
        const P = typeof pat === 'function' ? pat(bi, c) : pat;
        const events = P.map((e) => {
          if (e.r === 'x') return { t: e.t, mute: true, hand: 'M' };
          let midi = pick(e.r);
          while (midi < rig.strings[0]) midi += 12;
          const p = BT.placeMidi(rigId, midi, prefer) || { s: 0, f: 0 };
          hand = hand === 'Z' ? 'M' : 'Z';
          const role = e.r === 'R' ? (c.bass !== c.root ? 'slash' : 'root') : 'tone';
          if (e.r !== 'g' && !notes.some((n) => n.s === p.s && n.f === p.f)) notes.push({ s: p.s, f: p.f, midi, finger: BT.fingerForFret(p.f, Math.max(1, prefer - 1)), role });
          return { t: e.t, s: p.s, f: p.f, midi, len: e.len ?? 2, hand: e.hand || hand, v: e.v ?? (e.t === 0 ? 0.9 : 0.76), ghost: e.r === 'g', stac: !!e.stac };
        });
        prevMidi = r;
        return {
          label: c.name,
          deg: BT.nashvillePcs(c.root, c.minor, c.bass, keyPc),
          slash: c.bass !== c.root,
          chord: { root: c.root, minor: c.minor, bass: c.bass },
          notes,
          events,
        };
      }),
    };
  }
  const BOX = [[1], [5], [6], [4]];
  const ev8 = (r, len = 1.6) => [0, 2, 4, 6, 8, 10, 12, 14].map((t) => ({ t, len, r }));
  const G = {   // drum grooves on the step grid (16tel or 12 for 6/8)
    ballad: { kick: [0, 10], snare: [8], hat: [0, 4, 8, 12], soft: true },
    mid: { kick: [0, 6, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    upbeat: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
    hymn68: { steps: 12, kick: [0], snare: [6], hat: [0, 2, 4, 6, 8, 10], soft: true },
    pop: { kick: [0, 6, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    rock: { kick: [0, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    funk: { kick: [0, 6, 10], snare: [4, 12], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], ghostSnare: [7, 15] },
    shuffle: { steps: 12, kick: [0, 6], snare: [3, 9], hat: [0, 2, 3, 5, 6, 8, 9, 11] },
    onedrop: { kick: [8], snare: [8], hat: [2, 6, 10, 14], rim: true },
    bossa: { kick: [0, 6, 8, 14], snare: [0, 6, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], rim: true, soft: true },
    walk: { kick: [0, 8], snare: [4, 12], hat: [0, 4, 8, 12], ride: true, soft: true },
    five4: { steps: 20, kick: [0, 12], snare: [8, 16], hat: [0, 4, 8, 12, 16] },
    seven8: { steps: 14, kick: [0, 4, 8], snare: [4, 10], hat: [0, 2, 4, 6, 8, 10, 12] },
    none: { kick: [], snare: [], hat: [] },
  };

  const S2 = [
    // ---- Technik
    { id: 'spider', cat: 'Technik', nr: '2.1', name: 'Spinnen-Übung 1–2–3–4', short: 'Unabhängige Finger', bpm: 60, preset: 'warm', zone: 'mid', transposable: false, keyPc: 4, groove: 'none',
      when: 'Fünf Minuten am Anfang jeder Übungszeit: Kraft, Ausdauer und saubere Saitenwechsel.',
      how: 'Ab dem 5. Bund ein Finger pro Bund: Zeigefinger (1) bis kleiner Finger (4). Jeder Finger bleibt liegen, bis der nächste greift. Dann eine Saite höher. Steigere das Tempo erst, wenn alles ohne Schnarren klingt (+4 BPM pro sauberem Durchlauf).',
      muteTip: 'Beim Saitenwechsel dämpft der Daumen der Zupfhand die tiefere Saite, die Greifhand die höhere.',
      build(rigId, _k, BT) {
        const rig = BT.getRig(rigId);
        const s0 = rig.id === '5' ? 1 : 0;
        return { bars: [0, 1, 2, 3].map((k) => {
          const s = Math.min(rig.strings.length - 1, s0 + k);
          const frets = [5, 6, 7, 8, 8, 7, 6, 5];
          const events = frets.map((f, i) => ({ t: i * 2, s, f, midi: rig.strings[s] + f, len: 1.8, hand: i % 2 ? 'M' : 'Z', v: i === 0 ? 0.88 : 0.74 }));
          return { label: rig.names[s] + '-Saite', deg: '1-2-3-4', notes: [5, 6, 7, 8].map((f, i) => ({ s, f, midi: rig.strings[s] + f, finger: i + 1, role: i ? 'tone' : 'root' })), events };
        }) };
      } },
    { id: 'lengths', cat: 'Technik', nr: '2.2', name: 'Notenlängen vergleichen', short: 'Legato · Normal · Staccato', bpm: 72, preset: 'warm', zone: 'mid', transposable: true, keyPc: 7, groove: 'mid',
      when: 'Der Groove entsteht dort, wo ein Ton endet. Höre im Pocket-Raster, wie lang jeder Balken ist.',
      how: 'Takt 1 Legato (100 %): jeder Ton klingt bis zum nächsten. Takt 2 Normal (75 %): kurz vor dem nächsten Ton lösen. Takt 3 Staccato (35 %): kurz und trocken, wie Palm-Mute. Takt 4: bewusste Pause (x) auf der Zwei und Vier.',
      muteTip: 'Zum Abdämpfen lockert die Greifhand nur den Druck, der Finger bleibt auf der Saite liegen.',
      build(rigId, k, BT) {
        return lineBuild(rigId, k, BT, [
          { deg: 1, lbl: 'Legato 100 %', num: '100 %', ev: [0, 4, 8, 12].map((t) => ({ t, len: 4, o: 0 })) },
          { deg: 1, lbl: 'Normal 75 %', num: '75 %', ev: [0, 4, 8, 12].map((t) => ({ t, len: 3, o: 0 })) },
          { deg: 1, lbl: 'Staccato 35 %', num: '35 %', ev: [0, 4, 8, 12].map((t) => ({ t, len: 1.4, o: 0, stac: true })) },
          { deg: 1, lbl: 'Pause x', num: 'x', ev: [{ t: 0, len: 3, o: 0 }, { t: 4, mute: true }, { t: 8, len: 3, o: 0 }, { t: 12, mute: true }] },
        ]);
      } },
    { id: 'ghost', cat: 'Technik', nr: '2.3', name: 'Ghost Notes (x)', short: 'Perkussive Zwischentöne', bpm: 76, preset: 'punch', zone: 'mid', transposable: true, keyPc: 9, groove: 'funk',
      when: 'Funk, Soul und schnelle Lobpreislieder: Ghost Notes füllen Lücken, ohne Tonhöhe zu haben.',
      how: 'Die Greifhand liegt locker auf der Saite, ohne sie herunterzudrücken. Der Anschlag erzeugt nur ein perkussives „tk“. Spiele Grundton – x – Grundton – x und achte darauf, dass die x leiser sind.',
      muteTip: 'Mehrere Finger der Greifhand flach auflegen: so klingt keine Flageolett-Obertöne mit.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[1], [4], [6], [5]], [
          { t: 0, len: 1.5, r: 'R' }, { t: 2, r: 'g' }, { t: 3, len: 0.8, r: 'R' }, { t: 6, len: 1.5, r: '8' }, { t: 7, r: 'g' },
          { t: 8, len: 1.5, r: 'R' }, { t: 10, r: 'g' }, { t: 11, len: 0.8, r: '5' }, { t: 14, len: 1.2, r: 'R' }, { t: 15, r: 'g' },
        ]);
      } },
    // ---- Modern Worship Grooves
    { id: 'w-ballad', cat: 'Worship', nr: '2.4', name: 'Worship-Ballade (68 BPM)', short: 'Ganze & Viertel', bpm: 68, preset: 'warm', zone: 'neck', transposable: true, keyPc: 2, groove: 'ballad', piano: true,
      when: 'Ruhige Anbetung, Strophe 1 und 2: viel Raum, tragende Grundtöne.',
      how: 'Grundton auf die Eins, lange halten, auf der Zwei-und-Drei (Schritt 10) mit der Kick noch einmal anschlagen. Variante: im zweiten Durchlauf Quinte statt Grundton auf Schritt 10.',
      muteTip: 'Lass die Töne voll klingen, aber dämpfe vor dem Akkordwechsel ab: kein Brummen zwischen den Akkorden.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, BOX, [{ t: 0, len: 9.5, r: 'R' }, { t: 10, len: 5.5, r: 'R', v: 0.7 }]); } },
    { id: 'w-mid', cat: 'Worship', nr: '2.5', name: 'Midtempo-Drive (76 BPM)', short: 'Achtel mit Oktave', bpm: 76, preset: 'punch', zone: 'mid', transposable: true, keyPc: 7, groove: 'mid', piano: true,
      when: 'Die meisten modernen Lobpreislieder im Refrain: gleichmäßig treibend, nicht hektisch.',
      how: 'Grundton auf der Eins, kurze Achtel mit der Kick, auf der Vier Oktave und Quinte als Weg zum nächsten Akkord.',
      muteTip: 'Oktave mit Zeigefinger und kleinem Finger (bzw. Ringfinger) greifen, die Saite dazwischen dämpft der Zeigefinger mit.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, BOX, [{ t: 0, len: 3.5, r: 'R' }, { t: 4, len: 1.5, r: 'R' }, { t: 6, len: 1.5, r: 'R' }, { t: 8, len: 3.5, r: 'R' }, { t: 12, len: 1.5, r: '8' }, { t: 14, len: 1.5, r: '5' }]); } },
    { id: 'w-up', cat: 'Worship', nr: '2.6', name: 'Upbeat-Praise (124 BPM)', short: 'Durchgehende Achtel', bpm: 124, preset: 'punch', zone: 'bridge', transposable: true, keyPc: 4, groove: 'upbeat', piano: true,
      when: 'Fröhliche, schnelle Lieder und Jubelteile: Vier-Viertel-Kick, der Bass treibt in Achteln.',
      how: 'Durchgehende Achtel auf dem Grundton, auf Schritt 14 die Oktave. Tempo zuerst auf 100 BPM sicher, dann steigern.',
      muteTip: 'Locker bleiben: kurze, gleich laute Achtel aus dem Handgelenk, Daumen ruht auf dem Pickup oder der tieferen Saite.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, BOX, [...[0, 2, 4, 6, 8, 10, 12].map((t) => ({ t, len: 1.5, r: 'R', v: t % 4 === 0 ? 0.86 : 0.7 })), { t: 14, len: 1.5, r: '8' }]); } },
    { id: 'w-hymn', cat: 'Worship', nr: '2.7', name: '6/8-Hymne', short: 'Wiegender Dreier', bpm: 54, steps: 12, sub: 6, preset: 'warm', zone: 'neck', transposable: true, keyPc: 0, groove: 'hymn68', piano: true,
      when: 'Hymnen und Balladen im 6/8-Takt (z. B. viele alte Choräle in neuer Fassung).',
      how: 'Zwei große Schläge pro Takt. Grundton auf der Eins, Quinte auf dem zweiten großen Schlag, kurzer Grundton als Auftakt.',
      muteTip: 'Nicht hetzen: der zweite große Schlag sitzt genau in der Mitte des Taktes.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1], [4], [6], [5]], [{ t: 0, len: 5.5, r: 'R' }, { t: 6, len: 3.5, r: '5' }, { t: 10, len: 1.5, r: 'R', v: 0.66 }]); } },
    // ---- Stil-Bibliothek
    { id: 'st-pop', cat: 'Stile', nr: '2.8', name: 'Pop / Indie (Synkope)', short: '3 + 3 + 2', bpm: 96, preset: 'punch', zone: 'mid', transposable: true, keyPc: 9, groove: 'pop',
      when: 'Pop, Indie-Worship, Lieder mit „vorgezogenen“ Akkorden.',
      how: 'Die Achtel werden als 3 + 3 + 2 gruppiert: Eins, Zwei-und, Vier. Das erzeugt Schwung ohne mehr Töne.',
      muteTip: 'Die Pausen sind Teil des Grooves: nach jedem Ton sauber abdämpfen.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[6], [4], [1], [5]], [{ t: 0, len: 2.5, r: 'R' }, { t: 3, len: 2.5, r: 'R' }, { t: 6, len: 1.5, r: '8' }, { t: 8, len: 2.5, r: 'R' }, { t: 11, len: 2.5, r: 'R' }, { t: 14, len: 1.5, r: '5' }]); } },
    { id: 'st-rock', cat: 'Stile', nr: '2.9', name: 'Rock (Achtel-Drive)', short: 'Gerade Achtel', bpm: 112, preset: 'punch', zone: 'bridge', transposable: true, keyPc: 4, groove: 'rock',
      when: 'Rock und laute Bridges: gerade Achtel, gleich laut, eng mit der Kick.',
      how: 'Acht gleich lange Achtel pro Takt auf dem Grundton. Kurz vor dem Wechsel die Quinte als Ankündigung.',
      muteTip: 'Mit Wechselschlag Z–M bleiben, auch wenn es schnell wird. Nicht mit einem Finger hämmern.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1], [7, false], [4], [1]], [...ev8('R').slice(0, 7), { t: 14, len: 1.5, r: '5' }]); } },
    { id: 'st-funk', cat: 'Stile', nr: '2.10', name: 'Funk / Soul', short: '16tel & Ghost Notes', bpm: 92, preset: 'slap', zone: 'bridge', transposable: true, keyPc: 4, groove: 'funk',
      when: 'Funk, Soul und Gospel-Grooves: der Bass ist die zweite Snare.',
      how: 'Grundton auf die Eins, Oktave auf der „e“, Ghost Notes (x) dazwischen, b7 als Farbe am Ende. Erst langsam mit 70 BPM.',
      muteTip: 'Kurze Töne! Funk lebt davon, dass zwischen den Noten Stille ist.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1, false], [4, false]], [{ t: 0, len: 1.2, r: 'R' }, { t: 2, r: 'g' }, { t: 3, len: 0.8, r: '8' }, { t: 6, len: 1, r: 'R' }, { t: 7, r: 'g' }, { t: 10, len: 1, r: '5' }, { t: 11, len: 0.8, r: 'R' }, { t: 13, r: 'g' }, { t: 14, len: 1, r: 'b7' }]); } },
    { id: 'st-blues', cat: 'Stile', nr: '2.11', name: 'Blues-Shuffle (12 Takte)', short: '1 – 3 – 5 – 6', bpm: 84, steps: 12, sub: 3, preset: 'vintage', zone: 'neck', transposable: true, keyPc: 9, groove: 'shuffle',
      when: 'Blues, Rock’n’Roll und Gospel-Shuffle: das 12-Takt-Schema.',
      how: 'Triolisches Gefühl: lang-kurz, lang-kurz. Pro Akkord die Box Grundton – Terz – Quinte – Sexte (zweimal). Schema: 4× I, 2× IV, 2× I, V, IV, I, V.',
      muteTip: 'Die kurzen Noten leicht leiser spielen, das gibt den Swing.',
      build(rigId, k, BT) {
        const prog = [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5].map((d) => [d, false]);
        return progBuild(rigId, k, BT, prog, [{ t: 0, len: 1.8, r: 'R' }, { t: 2, len: 0.9, r: 'R', v: 0.62 }, { t: 3, len: 1.8, r: '3' }, { t: 5, len: 0.9, r: '3', v: 0.62 }, { t: 6, len: 1.8, r: '5' }, { t: 8, len: 0.9, r: '5', v: 0.62 }, { t: 9, len: 1.8, r: '6' }, { t: 11, len: 0.9, r: '6', v: 0.62 }]);
      } },
    { id: 'st-reggae', cat: 'Stile', nr: '2.12', name: 'Reggae One-Drop', short: 'Die Eins weglassen!', bpm: 76, preset: 'warm', zone: 'neck', transposable: true, keyPc: 7, groove: 'onedrop',
      when: 'Reggae und entspannte Gemeindelieder mit Offbeat-Gitarre.',
      how: 'Auf der Eins bewusst NICHT spielen (x). Der Bass setzt danach ein, Kick und Rim kommen auf die Drei. Weniger ist mehr.',
      muteTip: 'Warm am Hals zupfen, Höhen zurück: Reggae-Bass ist rund und tief.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1], [4], [1], [5]], [{ t: 0, r: 'x' }, { t: 3, len: 0.9, r: 'R' }, { t: 4, len: 3.5, r: 'R' }, { t: 10, len: 1.5, r: '5' }, { t: 12, len: 3, r: 'R' }]); } },
    { id: 'st-bossa', cat: 'Stile', nr: '2.13', name: 'Latin / Bossa Nova', short: 'Grundton – Quinte', bpm: 120, preset: 'vintage', zone: 'neck', transposable: true, keyPc: 2, groove: 'bossa',
      when: 'Bossa Nova, Latin-Worship und leichte Sommerlieder.',
      how: 'Punktierte Viertel Grundton, Achtel Quinte, dann Quinte lang und ein Auftakt zum nächsten Grundton. Leise und gleichmäßig wie ein Herzschlag.',
      muteTip: 'Sehr weich anschlagen, fast wie ein Kontrabass. Kein Slap, kein Drive.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[2, true], [5, false], [1], [6, true]], [{ t: 0, len: 5.5, r: 'R' }, { t: 6, len: 1.8, r: '5' }, { t: 8, len: 5.5, r: '-5' }, { t: 14, len: 1.8, r: 'A' }]); } },
    // ---- Systematische Läufe
    { id: 'run-up', cat: 'Läufe', nr: '2.14', name: 'Walk-Up (C → D → Em)', short: 'Diatonisch aufwärts', bpm: 72, preset: 'warm', zone: 'mid', transposable: true, keyPc: 7, groove: 'mid', piano: true,
      when: 'Wenn das Lied von der Vier über die Fünf zur Sechs steigt (z. B. vor dem Refrain).',
      how: 'Die Töne der Tonleiter verbinden die Grundtöne: auf Schlag 3 und 4 läufst du Stufe für Stufe ins nächste Fundament. Ziel ist immer die Eins des nächsten Takts.',
      muteTip: 'Jeder Lauf-Ton darf kürzer sein als der Zielton. Das Ziel bekommt Gewicht.',
      build(rigId, k, BT) {
        return lineBuild(rigId, k, BT, [
          { deg: 1, ev: [{ t: 0, len: 7, o: 0 }, { t: 8, len: 3, o: 2 }, { t: 12, len: 3, o: 4 }] },
          { deg: 4, ev: [{ t: 0, len: 7, o: 5 }, { t: 8, len: 3, o: 5 }, { t: 12, len: 3, o: 6 }] },
          { deg: 5, ev: [{ t: 0, len: 7, o: 7 }, { t: 8, len: 3, o: 7 }, { t: 12, len: 3, o: 8 }] },
          { deg: 6, ev: [{ t: 0, len: 7, o: 9 }, { t: 8, len: 3, o: 7 }, { t: 12, len: 3, o: 4 }] },
        ]);
      } },
    { id: 'run-down', cat: 'Läufe', nr: '2.15', name: 'Walk-Down (G → F# → Em → D → C)', short: 'Stufenweise abwärts', bpm: 70, preset: 'warm', zone: 'neck', transposable: true, keyPc: 7, groove: 'ballad', piano: true,
      when: 'Die berühmte absteigende Basslinie in Strophen: 1 – 5/7 – 6m – 5 – 4.',
      how: 'Jeder Akkord nur zwei Schläge, der Bass geht Ton für Ton abwärts. Am Ende über 5 zurück zur Eins.',
      muteTip: 'Legato spielen: der neue Finger greift, bevor der alte loslässt.',
      build(rigId, k, BT) {
        return lineBuild(rigId, k, BT, [
          { deg: 1, lbl: `${BT.noteName(k)} → ${BT.noteName(k + 7)}/${BT.noteName(k + 11)}`, num: '1 · 5/7', ev: [{ t: 0, len: 7.5, o: 12 }, { t: 8, len: 7.5, o: 11 }] },
          { deg: 6, lbl: `${BT.noteName(k + 9)}m → ${BT.noteName(k + 7)}`, num: '6m · 5', ev: [{ t: 0, len: 7.5, o: 9 }, { t: 8, len: 7.5, o: 7 }] },
          { deg: 4, ev: [{ t: 0, len: 14, o: 5 }] },
          { deg: 5, ev: [{ t: 0, len: 7, o: 7 }, { t: 8, len: 3, o: 9 }, { t: 12, len: 3, o: 11 }] },
        ]);
      } },
    { id: 'run-chrom', cat: 'Läufe', nr: '2.16', name: 'Chromatische Annäherung', short: 'Halbton vor dem Ziel', bpm: 76, preset: 'warm', zone: 'mid', transposable: true, keyPc: 2, groove: 'mid', piano: true,
      when: 'Der universelle Übergang: passt in fast jeden Akkordwechsel, besonders 4 → 1.',
      how: 'Drei Viertel Grundton, auf der Vier ein Ton genau einen Halbton unter (oder über) dem nächsten Grundton. Das Ohr hört: gleich kommt das Ziel.',
      muteTip: 'Der Annäherungston ist kurz und leise, der Zielton auf der Eins kräftig.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1], [4], [6], [5]], [{ t: 0, len: 3.5, r: 'R' }, { t: 4, len: 3.5, r: 'R' }, { t: 8, len: 3.5, r: '5' }, { t: 12, len: 3, r: 'A', v: 0.66 }]); } },
    { id: 'run-inv', cat: 'Läufe', nr: '2.17', name: 'Terz- & Quint-Umkehrungen', short: '1 – 1/3 – 4 – 5/7', bpm: 70, preset: 'warm', zone: 'neck', transposable: true, keyPc: 7, groove: 'ballad', piano: true,
      when: 'Gospel- und Worship-Fluss: der Bass spielt Terz oder Quinte statt Grundton und macht die Linie weich.',
      how: '1/3 bedeutet: Akkord der Eins, im Bass die Terz. 5/7: Akkord der Fünf, im Bass deren Terz (= die Sieben der Tonart). So entsteht eine Linie in kleinen Schritten.',
      muteTip: 'Halte die Hand in einer Lage. Die Umkehrungen liegen fast immer direkt neben dem Grundton.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1], [1, false, 3], [4], [5, false, 7], [6], [4, false, 6], [5]], [{ t: 0, len: 7.5, r: 'R' }, { t: 8, len: 7.5, r: 'R', v: 0.74 }]); } },
    { id: 'run-fill', cat: 'Läufe', nr: '2.18', name: 'Zeilenende-Fill', short: '3 Takte ruhig, Takt 4 Fill', bpm: 74, preset: 'warm', zone: 'mid', transposable: true, keyPc: 2, groove: 'mid', piano: true,
      when: 'Am Ende einer Liedzeile oder vor dem Refrain. Fills nur dort, wo der Gesang Pause macht!',
      how: 'Drei Takte ganz ruhig mit Grundtönen. Im vierten Takt auf der Drei ein kurzer Lauf (5 – 6 – 7) zurück zur Eins.',
      muteTip: 'Ein Fill ist eine Einladung, kein Solo: kurz, rhythmisch klar, und dann wieder Fundament.',
      build(rigId, k, BT) {
        return lineBuild(rigId, k, BT, [
          { deg: 1, ev: [{ t: 0, len: 14, o: 0 }] },
          { deg: 4, ev: [{ t: 0, len: 14, o: 5 }] },
          { deg: 6, ev: [{ t: 0, len: 14, o: -3 }] },
          { deg: 5, num: '5 · Fill', ev: [{ t: 0, len: 7, o: -5 }, { t: 8, len: 1.5, o: -5 }, { t: 10, len: 1.5, o: -3 }, { t: 12, len: 1.5, o: -1 }, { t: 14, len: 1.5, o: -1, v: 0.6 }] },
        ]);
      } },
    { id: 'run-bridge', cat: 'Läufe', nr: '2.19', name: 'Bridge-Aufbau', short: 'Ganze → Viertel → Achtel', bpm: 76, preset: 'sub', zone: 'mid', transposable: true, keyPc: 9, groove: 'mid', piano: true,
      when: 'Wenn die Bridge sich steigert: erst Ganze, dann Viertel, dann Achtel, dann Oktaven.',
      how: 'Jeder Durchgang derselben Folge wird dichter. Die Lautstärke wächst mit, das Tempo bleibt gleich!',
      muteTip: 'Steigerung durch Dichte, nicht durch Hetzen. Behalte die Kick im Ohr.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[4], [1], [5], [6]], (bi) => (
          bi === 0 ? [{ t: 0, len: 15, r: 'R', v: 0.7 }]
            : bi === 1 ? [0, 4, 8, 12].map((t) => ({ t, len: 3.6, r: 'R', v: 0.76 }))
              : bi === 2 ? ev8('R', 1.7).map((e) => Object.assign(e, { v: 0.82 }))
                : [0, 2, 4, 6, 8, 10, 12, 14].map((t, i) => ({ t, len: 1.6, r: i % 2 ? '8' : 'R', v: 0.9 }))));
      } },
  ];

  const S3 = [
    { id: 'p-voice5', cat: 'Worship Pro', nr: '3.1', name: '5-Saiter Voice-Leading', short: 'Bund 3–8 ohne Sprünge', bpm: 70, preset: 'warm', zone: 'neck', transposable: true, keyPc: 2, groove: 'ballad', piano: true,
      when: 'Lieder in D, Eb oder E: das tiefe H macht die Eins riesig, ohne dass die Hand springt.',
      how: 'Bleib in einer Lage (Bund 3 bis 8) und wähle für jeden Akkord den nächstgelegenen Ton. Die tiefe H-Saite nutzt du für die großen Momente (z. B. die tiefe Eins im Refrain), nicht ständig.',
      muteTip: 'Am 5-Saiter dämpft der Daumen die H-Saite immer mit, wenn du höher spielst.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1], [5, false, 7], [6], [4], [1, false, 5], [5]], [{ t: 0, len: 7.5, r: 'R' }, { t: 8, len: 7.5, r: 'R', v: 0.74 }], { fret: 5 }); } },
    { id: 'p-nash', cat: 'Worship Pro', nr: '3.2', name: 'Spontan transponieren', short: 'Mit Nashville Numbers', bpm: 74, preset: 'warm', zone: 'mid', transposable: true, keyPc: 4, groove: 'mid', piano: true,
      when: 'Die Lobpreisleitung sagt kurzfristig: „Wir spielen es einen Ton tiefer!“',
      how: 'Denke in Stufen (1 – 5/7 – 6m – 4 – 1/3 – 4 – 5), nicht in Tonnamen. Wähle oben eine andere Tonart: das Muster auf dem Griffbrett bleibt gleich, es verschiebt sich nur.',
      muteTip: 'Merke dir das Griffmuster der Stufen relativ zum Grundton, nicht die Bundnummern.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1], [5, false, 7], [6], [4], [1, false, 3], [4], [5], [5]], [{ t: 0, len: 7.5, r: 'R' }, { t: 8, len: 3.5, r: 'R' }, { t: 12, len: 3, r: '5', v: 0.7 }]); } },
    { id: 'p-gospel', cat: 'Worship Pro', nr: '3.3', name: 'Gospel Passing Chords', short: '1 → 1/3 → 4 → #4° → 5', bpm: 66, preset: 'warm', zone: 'neck', transposable: true, keyPc: 0, groove: 'ballad', piano: true,
      when: 'Gospel, Balladen und Übergänge: eine aufsteigende Basslinie in Halbtönen.',
      how: 'Der Bass steigt chromatisch: 1 – 3 – 4 – #4 – 5 – 7 – 6m. Der #4°7 ist ein verminderter Akkord, im Bass einfach der Halbton zwischen 4 und 5. Am Ende IV/5 (z. B. F/G): Vier über Fünf, der weiche Gospel-Dominant.',
      muteTip: 'Halbtöne mit benachbarten Fingern, damit keine Lücke entsteht.',
      build(rigId, k, BT) {
        return lineBuild(rigId, k, BT, [
          { deg: 1, num: '1 · 1/3', lbl: `${BT.noteName(k)} → ${BT.noteName(k)}/${BT.noteName(k + 4)}`, ev: [{ t: 0, len: 7.5, o: 0 }, { t: 8, len: 7.5, o: 4 }] },
          { deg: 4, num: '4 · #4°7', lbl: `${BT.noteName(k + 5)} → ${BT.noteName(k + 6)}°7`, ev: [{ t: 0, len: 7.5, o: 5 }, { t: 8, len: 7.5, o: 6 }] },
          { deg: 5, num: '5 · 5/7', lbl: `${BT.noteName(k + 7)} → ${BT.noteName(k + 7)}/${BT.noteName(k + 11)}`, ev: [{ t: 0, len: 7.5, o: 7 }, { t: 8, len: 7.5, o: 11 }] },
          { deg: 6, num: '6m · 4/5', lbl: `${BT.noteName(k + 9)}m → ${BT.noteName(k + 5)}/${BT.noteName(k + 7)}`, ev: [{ t: 0, len: 7.5, o: 9 }, { t: 8, len: 7.5, o: 7 }] },
        ]);
      } },
    { id: 'p-synth', cat: 'Worship Pro', nr: '3.4', name: 'Synth-Bass-Hybrid', short: 'Ersetzen oder ergänzen', bpm: 72, preset: 'synth', zone: 'mid', transposable: true, keyPc: 9, groove: 'mid', piano: true,
      when: 'Moderne Worship-Arrangements mit Backing-Track oder Keys-Synth.',
      how: 'Zwei Rollen: (1) Der E-Bass ersetzt den Synth: Preset „Moog Synth-Bass“ oder Sub-Octaver, lange Töne. (2) Der E-Bass spielt ZUSAMMEN mit einem Synth vom Track: dann ganz oben im Register, kurze Töne, keine Sub-Oktave, damit es nicht matscht.',
      muteTip: 'Mit Track: Absprechen, wer die tiefe Oktave hat. Nie beide gleichzeitig.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[6], [4], [1], [5]], [{ t: 0, len: 7.5, r: 'R' }, { t: 8, len: 1.5, r: '8', stac: true }, { t: 10, len: 1.5, r: '8', stac: true }, { t: 12, len: 3.5, r: 'R' }]); } },
    { id: 'p-walk2', cat: 'Profi-Techniken', nr: '3.5', name: 'Walking Bass: 2-Feel', short: 'II – V – I', bpm: 100, preset: 'vintage', zone: 'neck', transposable: true, keyPc: 5, groove: 'walk',
      when: 'Jazz-Standards, Swing-Lieder und Big-Band-Arrangements: der erste Schritt zum Walking.',
      how: 'Zwei Töne pro Takt (Halbe): Grundton und Quinte. Über II – V – I: Gm7 – C7 – F. Das ist das „2-Feel“, das vor dem 4-Feel kommt.',
      muteTip: 'Jeder Ton klingt voll bis zum nächsten, wie ein Kontrabass.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[2, true], [5, false], [1], [1]], [{ t: 0, len: 7.6, r: 'R' }, { t: 8, len: 7.6, r: '5' }]); } },
    { id: 'p-walk4', cat: 'Profi-Techniken', nr: '3.6', name: 'Walking Bass: 4-Feel', short: 'Viertel über II – V – I', bpm: 110, preset: 'vintage', zone: 'neck', transposable: true, keyPc: 5, groove: 'walk',
      when: 'Swing im vollen Groove: vier Viertel pro Takt, der Bass „geht“.',
      how: 'Formel: Schlag 1 Grundton, 2 und 3 Akkord- oder Tonleiterton, 4 chromatische Annäherung an den nächsten Grundton.',
      muteTip: 'Alle vier Viertel gleich lang und gleich laut. Die Annäherung auf der Vier nicht betonen.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[2, true], [5, false], [1], [6, true]], [{ t: 0, len: 3.6, r: 'R' }, { t: 4, len: 3.6, r: '3' }, { t: 8, len: 3.6, r: '5' }, { t: 12, len: 3.6, r: 'A' }]); } },
    { id: 'p-modal', cat: 'Profi-Techniken', nr: '3.7', name: 'Modale Fills', short: 'Dorisch · Mixolydisch · Lydisch', bpm: 84, preset: 'punch', zone: 'mid', transposable: true, keyPc: 2, groove: 'pop',
      when: 'Fills mit Farbe: Dorisch über Moll (große Sexte), Mixolydisch über Dur-Dominanten (b7), Lydisch über die Vier (#4).',
      how: 'Takt 1 Dorisch über 2m (mit großer Sexte), Takt 2 Mixolydisch über 5 (mit b7), Takt 3 Lydisch über 4 (mit #4 = #11), Takt 4 Auflösung zur Eins.',
      muteTip: 'Der Farbton (6, b7, #4) ist kurz und landet auf einem Akkordton.',
      build(rigId, k, BT) {
        return lineBuild(rigId, k, BT, [
          { deg: 2, minor: true, num: 'Dorisch', ev: [{ t: 0, len: 7, o: 2 }, { t: 8, len: 1.5, o: 9 }, { t: 10, len: 1.5, o: 11 }, { t: 12, len: 1.5, o: 9 }, { t: 14, len: 1.5, o: 5 }] },
          { deg: 5, minor: false, num: 'Mixolydisch', ev: [{ t: 0, len: 7, o: 7 }, { t: 8, len: 1.5, o: 11 }, { t: 10, len: 1.5, o: 14 }, { t: 12, len: 1.5, o: 17 }, { t: 14, len: 1.5, o: 14 }] },
          { deg: 4, num: 'Lydisch', ev: [{ t: 0, len: 7, o: 5 }, { t: 8, len: 1.5, o: 9 }, { t: 10, len: 1.5, o: 11 }, { t: 12, len: 1.5, o: 12 }, { t: 14, len: 1.5, o: 11 }] },
          { deg: 1, ev: [{ t: 0, len: 14, o: 0 }] },
        ]);
      } },
    { id: 'p-double', cat: 'Profi-Techniken', nr: '3.8', name: 'Dezimen & Flageoletts', short: 'Double Stops 1 + 10', bpm: 66, preset: 'prayer', zone: 'neck', transposable: false, keyPc: 7, groove: 'ballad',
      when: 'Ruhige Intros und Gebetszeiten: zweistimmige Bass-Akkorde und glockige Flageoletts.',
      how: 'Dezime: Grundton auf der E-Saite plus die Terz eine Oktave höher auf der D-Saite (2 Saiten weiter, 1 Bund höher). Flageolett: Finger nur leicht über dem 12., 7. oder 5. Bundstäbchen auflegen, nicht drücken.',
      muteTip: 'Die Saite zwischen den beiden Tönen der Dezime dämpft der Zeigefinger der Greifhand.',
      build(rigId, _k, BT) {
        const rig = BT.getRig(rigId);
        const e = rig.id === '5' ? 1 : 0, d = e + 2;
        const mk = (lbl, num, ns) => ({ label: lbl, deg: num, notes: ns.map((n, i) => ({ s: n[0], f: n[1], midi: rig.strings[n[0]] + n[1], finger: i ? 4 : 1, role: i ? 'tone' : 'root' })),
          events: ns.map((n, i) => ({ t: 0, s: n[0], f: n[1], midi: rig.strings[n[0]] + n[1] + (n[2] || 0), harm: !!n[2], len: 14, hand: i ? 'M' : 'Z', v: i ? 0.7 : 0.82, poly: true })) });
        return { bars: [
          mk('G + H (Dezime)', '1 + 10', [[e, 3], [d, 4]]),
          mk('C + E (Dezime)', '4 + 10', [[e + 1, 3], [d + 1, 2]]),
          mk('Flageolett 12', '12. Bund', [[e, 12], [e + 1, 12]]),
          mk('Flageolett 7', '7. Bund', [[e + 2, 7, 12], [e + 3, 7, 12]]),
        ] };
      } },
    { id: 'p-slap', cat: 'Profi-Techniken', nr: '3.9', name: 'Slap & Pop', short: 'Daumen-Bounce, Oktav-Pop', bpm: 88, preset: 'slap', zone: 'bridge', transposable: true, keyPc: 4, groove: 'funk',
      when: 'Funk, Pop und fröhliche Lobpreislieder – sparsam eingesetzt eine große Wirkung.',
      how: 'Daumen (T) schlägt die tiefe Saite am Halsende und federt zurück (Bounce). Der Zeigefinger zieht die Oktave (P) und lässt sie gegen die Bünde schnalzen. Ghost-Slaps (x) mit der flach aufgelegten Greifhand.',
      muteTip: 'Die Greifhand dämpft nach jedem Pop sofort ab, sonst klingt es unsauber.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1, false], [1, false], [4, false], [5, false]], [{ t: 0, len: 1.2, r: 'R', hand: 'T' }, { t: 2, len: 1, r: '8', hand: 'P' }, { t: 3, r: 'g', hand: 'T' }, { t: 4, len: 1, r: 'R', hand: 'T' }, { t: 6, len: 1, r: '8', hand: 'P' }, { t: 8, len: 1.2, r: 'R', hand: 'T' }, { t: 10, r: 'g', hand: 'T' }, { t: 11, len: 0.8, r: 'b7', hand: 'P' }, { t: 12, len: 1, r: 'R', hand: 'T' }, { t: 14, len: 1, r: '8', hand: 'P' }]); } },
    { id: 'p-odd54', cat: 'Profi-Techniken', nr: '3.10', name: 'Ungerade Takte: 5/4', short: '3 + 2', bpm: 96, steps: 20, sub: 4, preset: 'punch', zone: 'mid', transposable: true, keyPc: 9, groove: 'five4',
      when: 'Moderne Arrangements und Jazz: fünf Schläge, gruppiert als 3 + 2.',
      how: 'Zähle laut 1-2-3-1-2. Der Bass betont den Anfang jeder Gruppe: Grundton auf 1, Quinte auf der 4.',
      muteTip: 'Nicht in einen 4/4 rutschen: die kurze Gruppe am Ende wirkt wie ein Stolpern, das ist gewollt.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[6], [4], [1], [5]], [{ t: 0, len: 7.5, r: 'R' }, { t: 8, len: 3.5, r: '8' }, { t: 12, len: 3.5, r: '5' }, { t: 16, len: 3.5, r: 'R', v: 0.7 }]); } },
    { id: 'p-odd78', cat: 'Profi-Techniken', nr: '3.11', name: 'Ungerade Takte: 7/8', short: '2 + 2 + 3', bpm: 92, steps: 14, sub: 4, preset: 'punch', zone: 'mid', transposable: true, keyPc: 4, groove: 'seven8',
      when: 'Progressive Lieder und Jazz: sieben Achtel, gruppiert als 2 + 2 + 3.',
      how: 'Zähle 1-2, 1-2, 1-2-3. Jede Gruppe beginnt mit einem Basston. Erst sehr langsam!',
      muteTip: 'Die längere Dreiergruppe am Ende gibt Zeit für den Wechsel.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, [[1], [7, false], [4], [1]], [{ t: 0, len: 3.5, r: 'R' }, { t: 4, len: 3.5, r: '8' }, { t: 8, len: 5.5, r: '5' }]); } },
    { id: 'p-live', cat: 'Profi-Techniken', nr: '3.12', name: 'Live-Mix & In-Ear', short: 'Gottesdienst-Praxis', bpm: 72, preset: 'warm', zone: 'mid', transposable: true, keyPc: 7, groove: 'mid', piano: true,
      when: 'Sonntagmorgen: was du im Ohr brauchst, und wie du der Tontechnik hilfst.',
      how: 'Im In-Ear: Kick und Klick laut, dann Gesang, dann du selbst, Gitarren leise. Ein DI-Signal VOR deinen Effekten gibt der Technik ein sauberes Signal. Spiele hier mit dem Schlagzeug und achte nur auf die Kick.',
      muteTip: 'Lautstärke an der Bühne gering halten: der Bass gehört in die Anlage, nicht in die erste Reihe.',
      build(rigId, k, BT) { return progBuild(rigId, k, BT, BOX, [{ t: 0, len: 5.5, r: 'R' }, { t: 6, len: 1.5, r: 'R' }, { t: 8, len: 3.5, r: 'R' }, { t: 12, len: 3.5, r: '5' }]); } },
  ];

  // Stage 4: Top 10 Riffs — 100 % rechtlich saubere, stil-archetypische Bass-Figuren (alle 12 Tonarten)
  const RIFFS = [
    { id: 'riff-blues', cat: 'Klassiker', nr: 'R1', name: 'Blues-Walking-Box', short: '1–3–5–6–♭7', bpm: 96, steps: 12, sub: 3, preset: 'vintage', zone: 'neck', transposable: true, keyPc: 9, groove: 'shuffle',
      when: 'Blues, Rock’n’Roll und Shuffle-Grooves — das zeitlose 8-Ton-Schema.',
      how: 'Spiele die klassische Blues-Box (1–3–5–6–♭7–6–5–3) über I–IV–I–V. Jeder Takt fließt nahtlos in den nächsten.',
      muteTip: 'Mit dem Ring- oder Kleinfinger sauber auf der ♭7 landen und nicht abreißen.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[1, false], [4, false], [1, false], [5, false]], [
          { t: 0, len: 2, r: 'R' }, { t: 2, len: 1, r: '3' }, { t: 3, len: 2, r: '5' }, { t: 5, len: 1, r: '6' },
          { t: 6, len: 2, r: 'b7' }, { t: 8, len: 1, r: '6' }, { t: 9, len: 2, r: '5' }, { t: 11, len: 1, r: '3' },
        ]);
      } },
    { id: 'riff-soul', cat: 'Klassiker', nr: 'R2', name: 'Soul-Syncopation', short: '1–5–6–8 Bounce', bpm: 104, preset: 'warm', zone: 'neck', transposable: true, keyPc: 7, groove: 'pop',
      when: '60er-Soul, Gospel und groovige Strophen mit warmem Vintage-Fundament.',
      how: 'Der typische Quint-Sext-Oktav-Bounce mit vorgezogener Synkope auf der 2+ und 4+ — locker, federnd, nach vorn.',
      muteTip: 'Am Hals zupfen und die Pausen mit der Greifhand sauber abdämpfen.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[1], [4], [6], [5]], [
          { t: 0, len: 2.5, r: 'R' }, { t: 3, len: 1.2, r: '5' }, { t: 6, len: 1.5, r: '6' },
          { t: 8, len: 2.5, r: '8' }, { t: 11, len: 1.2, r: '6' }, { t: 14, len: 1.5, r: '5' },
        ]);
      } },
    { id: 'riff-disco', cat: 'Groove', nr: 'R3', name: 'Disco-Oktav-Drive', short: 'R–8–R–8 Achtel', bpm: 118, preset: 'punch', zone: 'mid', transposable: true, keyPc: 4, groove: 'upbeat',
      when: 'Disco, Dance-Pop und energiegeladene Upbeat-Refrains.',
      how: 'Durchgehende Oktav-Wechsel (tief–hoch–tief–hoch) auf Achteln; am Taktende führt die kleine Septime zurück auf die Eins.',
      muteTip: 'Zeigefinger dämpft die tiefe Saite, sobald der kleine Finger die Oktave anschlägt.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[1, true], [4, true], [6], [5]], [
          { t: 0, len: 1.3, r: 'R' }, { t: 2, len: 1.3, r: '8' }, { t: 4, len: 1.3, r: 'R' }, { t: 6, len: 1.3, r: '8' },
          { t: 8, len: 1.3, r: 'R' }, { t: 10, len: 1.3, r: '8' }, { t: 12, len: 1.3, r: 'b7' }, { t: 14, len: 1.3, r: '8' },
        ]);
      } },
    { id: 'riff-funk', cat: 'Groove', nr: 'R4', name: 'Funk-Pocket (Pentatonik)', short: '16tel & Ghost Notes', bpm: 98, preset: 'slap', zone: 'bridge', transposable: true, keyPc: 4, groove: 'funk',
      when: 'Funk, Neo-Soul und perkussive Grooves im engen Zusammenspiel mit der Snare.',
      how: 'Kurze 16tel-Grundtöne wechseln mit Ghost Notes (x) und einem knackigen ♭7–8-Sprung aus der Moll-Pentatonik.',
      muteTip: 'Ghost Notes nur leicht auflegen (nicht drücken), damit ein trockenes „Tock“ entsteht.',
      build(rigId, k, BT) {
        return lineBuild(rigId, k, BT, [
          { deg: 1, minor: true, ev: [
            { t: 0, len: 1.2, o: 0, stac: true }, { t: 2, o: 0, ghost: true }, { t: 3, len: 0.9, o: 12, stac: true },
            { t: 6, len: 1.1, o: 0, stac: true }, { t: 7, o: 0, ghost: true }, { t: 10, len: 1.1, o: 10, stac: true },
            { t: 12, len: 1.1, o: 7, stac: true }, { t: 14, len: 1.4, o: 10 }, { t: 15, len: 0.9, o: 12 },
          ] },
          { deg: 4, minor: true, ev: [
            { t: 0, len: 1.2, o: 5, stac: true }, { t: 2, o: 5, ghost: true }, { t: 3, len: 0.9, o: 12, stac: true },
            { t: 6, len: 1.1, o: 5, stac: true }, { t: 7, o: 5, ghost: true }, { t: 10, len: 1.1, o: 7, stac: true },
            { t: 12, len: 1.1, o: 5, stac: true }, { t: 14, len: 1.5, o: 3 },
          ] },
        ]);
      } },
    { id: 'riff-rock', cat: 'Klassiker', nr: 'R5', name: 'Classic-Rock-Gallopp', short: '8tel + zwei 16tel', bpm: 124, preset: 'punch', zone: 'bridge', transposable: true, keyPc: 4, groove: 'rock',
      when: 'Classic Rock, Punk und druckvolle Bridges mit starkem Vorwärtsdrang.',
      how: 'Der klassische Galopp-Rhythmus (da–da-da) über I–♭VII–IV–I: sauber im Wechselschlag am Steg gespielt.',
      muteTip: 'Zupfhand nah am Steg für klaren Attack, ungespielte Saiten mit dem Daumen ruhig halten.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[1, false], [7, false], [4, false], [1, false]], [
          { t: 0, len: 1.5, r: 'R' }, { t: 2, len: 0.8, r: 'R' }, { t: 3, len: 0.8, r: 'R' },
          { t: 4, len: 1.5, r: 'R' }, { t: 6, len: 0.8, r: 'R' }, { t: 7, len: 0.8, r: 'R' },
          { t: 8, len: 1.5, r: 'R' }, { t: 10, len: 0.8, r: 'R' }, { t: 11, len: 0.8, r: 'R' },
          { t: 12, len: 1.5, r: '5' }, { t: 14, len: 1.5, r: 'b7' },
        ]);
      } },
    { id: 'riff-reggae', cat: 'Groove', nr: 'R6', name: 'Reggae-Roots-Drop', short: 'Raum auf der Eins', bpm: 78, preset: 'warm', zone: 'neck', transposable: true, keyPc: 7, groove: 'onedrop',
      when: 'Reggae, Dub und entspannte Half-Time-Grooves mit tiefem Sub-Fundament.',
      how: 'Die Eins bleibt bewusst frei — auf Beat 2+ und dem One-Drop (Beat 3) setzt der Bass warm und rund ein.',
      muteTip: 'Höhen am Bass etwas zurücknehmen, am Hals zupfen und lange Töne voll ausschwingen lassen.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[1], [5], [6], [4]], [
          { t: 4, len: 1.5, r: 'R', v: 0.78 }, { t: 6, len: 1.5, r: '5', v: 0.72 },
          { t: 8, len: 4.5, r: 'R', v: 0.94 }, { t: 14, len: 1.5, r: '8', v: 0.75 },
        ]);
      } },
    { id: 'riff-bossa', cat: 'Klassiker', nr: 'R7', name: 'Bossa-Nova-Pendel', short: 'Grundton–Quinte', bpm: 112, preset: 'warm', zone: 'neck', transposable: true, keyPc: 0, groove: 'bossa',
      when: 'Bossa Nova, Akustik-Sets und sanfte Latin-Arrangements.',
      how: 'Das klassische Muster „punktiertes Viertel + Achtel“ pendelt ruhig zwischen Grundton und tiefer/hoher Quinte.',
      muteTip: 'Weicher Daumen- oder Fingeranschlag am Hals, gleichmäßige Lautstärke auf allen Schlägen.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[1], [6], [2], [5]], [
          { t: 0, len: 4.8, r: 'R' }, { t: 6, len: 1.6, r: '5', v: 0.74 },
          { t: 8, len: 4.8, r: '5', v: 0.8 }, { t: 14, len: 1.6, r: 'R', v: 0.74 },
        ]);
      } },
    { id: 'riff-worship', cat: 'Worship & Pop', nr: 'R8', name: 'Worship-Anthem-Push', short: '8tel + vorgezogene 4+', bpm: 126, preset: 'punch', zone: 'mid', transposable: true, keyPc: 2, groove: 'upbeat', piano: true,
      when: 'Große Worship-Refrains und moderne Praise-Songs mit treibendem Puls.',
      how: 'Gerade Achtel auf dem Grundton, dann ein Oktav-Lift und der vorgezogene Zielton schon auf der 4+ in den nächsten Akkord.',
      muteTip: 'Die Eins und die vorgezogene 4+ fest mit der Kick verzahnen.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, BOX, [
          { t: 0, len: 1.6, r: 'R', v: 0.9 }, { t: 2, len: 1.6, r: 'R', v: 0.72 }, { t: 4, len: 1.6, r: 'R', v: 0.82 }, { t: 6, len: 1.6, r: 'R', v: 0.72 },
          { t: 8, len: 1.6, r: 'R', v: 0.86 }, { t: 10, len: 1.6, r: '5', v: 0.76 }, { t: 12, len: 1.6, r: '8', v: 0.82 }, { t: 14, len: 1.8, r: 'N', v: 0.88 },
        ]);
      } },
    { id: 'riff-pop', cat: 'Worship & Pop', nr: 'R9', name: 'Indie-Pop 3+3+2-Hook', short: 'Synkope & Walk-up', bpm: 108, preset: 'punch', zone: 'mid', transposable: true, keyPc: 9, groove: 'pop', piano: true,
      when: 'Moderner Pop, Indie und rhythmische Strophen (vi–IV–I–V).',
      how: 'Das 3+3+2-Groove-Raster akzentuiert 1, 2+ und 4 — im letzten Viertel führt die Quinte sauber weiter.',
      muteTip: 'Zwischen den Synkopen kurz abstoppen, damit der Groove luftig bleibt.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[6], [4], [1], [5]], [
          { t: 0, len: 2.4, r: 'R' }, { t: 3, len: 2.4, r: 'R' }, { t: 6, len: 1.5, r: '8' },
          { t: 8, len: 2.4, r: 'R' }, { t: 11, len: 1.8, r: '5' }, { t: 14, len: 1.6, r: 'A' },
        ]);
      } },
    { id: 'riff-jazz', cat: 'Klassiker', nr: 'R10', name: 'Jazz-Walking (ii–V–I)', short: 'Viertel + Leitton', bpm: 116, preset: 'vintage', zone: 'neck', transposable: true, keyPc: 5, groove: 'walk',
      when: 'Jazz, Swing und sanfte Übergänge mit fließender Melodieführung.',
      how: 'Vier gleichmäßige Viertel pro Takt über ii–V–I–vi: Grundton, Terz, Quinte und ein chromatischer Leitton auf Beat 4 in den nächsten Akkord.',
      muteTip: 'Legato verbinden — jeder Ton trägt voll bis zum nächsten Schlag.',
      build(rigId, k, BT) {
        return progBuild(rigId, k, BT, [[2], [5], [1], [6]], [
          { t: 0, len: 3.7, r: 'R' }, { t: 4, len: 3.7, r: '3' }, { t: 8, len: 3.7, r: '5' }, { t: 12, len: 3.7, r: 'A' },
        ]);
      } },
  ];

  for (const L of LESSONS) { L.stage = 1; L.cat = L.cat || 'Einstieg'; }
  for (const L of S2) L.stage = 2;
  for (const L of S3) L.stage = 3;
  for (const L of RIFFS) L.stage = 4;
  const ALL = [...LESSONS, ...S2, ...S3, ...RIFFS];
  const STAGES = [
    { id: 1, n: 'Einstieg' },
    { id: 2, n: 'Mittelstufe' },
    { id: 3, n: 'Profi' },
    { id: 4, n: 'Top 10 Riffs' },
  ];

  // Worship Dynamic Arc: a song's energy, section by section
  const ARC = [
    { id: 'intro', n: 'Intro / Tacet', e: 0.08, lesson: null, preset: 'prayer', zone: 'neck', what: 'Oft spielt der Bass im Intro gar nicht. Wenn doch: ein einzelner, langer Ton mit Volume-Swell.' },
    { id: 'v1', n: 'Strophe 1', e: 0.22, lesson: 'sustain', preset: 'warm', zone: 'neck', what: 'Ganze Noten, am Hals gezupft, viel Raum für den Gesang.' },
    { id: 'v2', n: 'Strophe 2', e: 0.38, lesson: 'w-ballad', preset: 'warm', zone: 'neck', what: 'Etwas mehr Bewegung: Viertel mit der Kick, Durchgänge zwischen den Akkorden.' },
    { id: 'pre', n: 'Pre-Chorus', e: 0.55, lesson: 'run-up', preset: 'warm', zone: 'mid', what: 'Steigerung: Walk-Ups und Achtel kündigen den Refrain an.' },
    { id: 'chorus', n: 'Refrain', e: 0.75, lesson: 'w-mid', preset: 'punch', zone: 'mid', what: 'Achtel-Puls mit Oktaven, mehr Mitten: hier trägst du die Band.' },
    { id: 'bridge', n: 'Bridge-Aufbau', e: 0.88, lesson: 'run-bridge', preset: 'sub', zone: 'mid', what: 'Von Ganzen über Viertel zu Achteln, Sub-Octaver für Größe.' },
    { id: 'big', n: 'Großer Refrain', e: 1.0, lesson: 'w-up', preset: 'punch', zone: 'bridge', what: 'Volle Energie: durchgehende Achtel, tiefe Eins, Drive mit Clean-Blend.' },
    { id: 'down', n: 'Down-Chorus / Gebet', e: 0.3, lesson: 'sustain', preset: 'prayer', zone: 'neck', what: 'Plötzlich leise: nur noch lange Grundtöne mit Chorus, oder ganz aussetzen.' },
  ];

  return { KEYS, LESSONS, S2, S3, RIFFS, ALL, STAGES, ARC, GROOVES: G, PEDALS, BASE_FX, PRESETS, GEAR, lineBuild, progBuild };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BassData;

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

  return { KEYS, LESSONS, PEDALS, BASE_FX, PRESETS, GEAR };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BassData;

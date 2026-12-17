// Üben › E-Gitarre: kommt erst beim ersten Öffnen (lzLoad in index.html) und läuft mit direktem eval im
// Hauptskript, sieht also dessen Namen. Gibt zurück, was das Hauptskript von hier aufruft.
(() => {
/* ================================================================
   Üben › E-Gitarre: modern (worship and pop) electric guitar accompaniment.
   Recorded electric guitar notes (modelled string only as a fallback while they load) run through a real
   Web Audio effect chain: compressor, overdrive, volume swell, chorus/tremolo, delay, reverb
   (with shimmer) and a clean amp with cabinet. Playing techniques loop over a short progression
   with the fitting sound; every knob is shown as a clock position, so a setting carries over
   to a real pedal.
   ================================================================ */
const EG_OPEN = [40, 45, 50, 55, 59, 64];   // E A D G H e
const EG_SUBS = { q: { n: 'Viertel', s: '♩', f: 1 }, d8: { n: 'Punktierte Achtel', s: '♪.', f: 0.75 }, e8: { n: 'Achtel', s: '♪', f: 0.5 } };
// the pedals in the order they sit on the floor (the amp comes last)
const EG_PEDALS = [
  { id: 'comp', n: 'Kompressor', what: 'Gleicht laut und leise an, Töne klingen länger.', k: [['sus', 'Sustain'], ['lvl', 'Level']],
    tip: '<p><b>Sustain</b> (manchmal „Comp“): wie stark er drückt. Für cleane Begleitung 9 bis 11 Uhr. Darüber klingt es gequetscht und das Rauschen steigt.</p><p><b>Level</b>: so einstellen, dass es an und aus gleich laut ist. Der Kompressor soll gleichmäßiger machen, nicht lauter.</p><p><b>Wofür:</b> Achtel-Puls, Zupfmuster und Dreiklänge klingen gleichmäßig. Bei Swells hilft er, die Töne länger stehen zu lassen.</p>' },
  { id: 'drive', n: 'Overdrive', what: 'Leichte Verzerrung, wie ein aufgedrehter Röhrenverstärker.', k: [['gain', 'Drive'], ['tone', 'Tone'], ['lvl', 'Level']],
    tip: '<p><b>Drive</b>: wie stark es zerrt. Crunch für Strophe oder Bridge 9 bis 11 Uhr, Lead im Refrain 12 bis 2 Uhr. Weniger ist meistens mehr: mit Hall und Delay klingt alles verzerrter, als es ist.</p><p><b>Tone</b>: dunkler oder heller. Um 12 Uhr anfangen, im Raum eher etwas dunkler, sonst wird es spitz.</p><p><b>Level</b>: an und aus gleich laut für Begleitung, etwas lauter (1 bis 2 Uhr) für Melodien, damit man sie hört.</p><p><b>Tipp:</b> Viele spielen zwei Stufen: ein leichter Drive bleibt fast immer an, ein zweiter kommt im großen Refrain dazu.</p>' },
  { id: 'swell', n: 'Volumenpedal', what: 'Blendet Töne ein statt sie anzuschlagen: Swells.', k: [['att', 'Swell-Zeit']],
    tip: '<p><b>Mit dem Fuß:</b> Pedal ganz zurück, Akkord anschlagen, dann langsam nach vorn treten. Der Anschlag verschwindet, der Ton wächst wie eine Streicherfläche.</p><p><b>Swell-Zeit</b>: hier macht die App das Treten für dich (wie ein Auto-Swell-Pedal). 10 bis 12 Uhr für einzelne Töne, ab 1 Uhr für Flächen.</p><p><b>Wo im Pedalbrett:</b> nach Kompressor und Overdrive, vor Delay und Hall. So klingt der Hall weiter, wenn du zurücknimmst.</p>' },
  { id: 'mod', n: 'Modulation', what: 'Chorus macht breiter, Tremolo lässt pulsieren.', k: [['rate', 'Rate'], ['depth', 'Depth'], ['mix', 'Mix']], modes: [['cho', 'Chorus'], ['trem', 'Tremolo']],
    tip: '<p><b>Chorus</b>: Rate langsam (8 bis 10 Uhr), Depth gering. Sonst klingt es nach Kirmes. Mix um 12 Uhr.</p><p><b>Tremolo</b>: die Lautstärke pulsiert. Für ein Intro oder eine stille Stelle. Rate passend zum Lied einstellen, ungefähr Achtel. Depth 12 bis 2 Uhr.</p><p><b>Sparsam:</b> Modulation ist Würze, nicht Grundklang. Meistens bleibt sie aus.</p>' },
  { id: 'delay', n: 'Delay', what: 'Echo im Tempo des Liedes. Das wichtigste Pedal im modernen Worship.', k: [['fb', 'Repeats'], ['mix', 'Mix'], ['tone', 'Tone']], sub: true,
    tip: '<p><b>Time</b>: immer passend zum Tempo. Die App rechnet die Millisekunden aus. Am Pedal per Tap-Taster im Takt tippen oder die ms einstellen.</p><p><b>Punktierte Achtel</b>: Du spielst Achtel, das Echo füllt die Sechzehntel dazwischen. So entsteht der typische rollende Klang. <b>Viertel</b> für Flächen und Melodien, <b>Achtel</b> für einen kurzen Nachklang.</p><p><b>Repeats</b> (Feedback): 9 bis 11 Uhr für Rhythmus, 12 bis 2 Uhr für Flächen. Ab 3 Uhr schaukelt es sich auf.</p><p><b>Mix</b>: das Echo leiser als der gespielte Ton, meist 9 bis 11 Uhr. Für punktierte Achtel etwas mehr, sonst hört man das Muster nicht.</p><p><b>Tone</b>: dunklere Echos stören weniger und lassen dem Gesang Platz.</p>' },
  { id: 'rev', n: 'Hall', what: 'Raum um den Ton. Von kleinem Zimmer bis zur Kathedrale.', k: [['size', 'Decay'], ['mix', 'Mix'], ['tone', 'Tone'], ['shim', 'Shimmer']],
    tip: '<p><b>Decay</b>: wie lange der Hall klingt. Für Begleitung 10 bis 12 Uhr, für Flächen 2 Uhr und mehr.</p><p><b>Mix</b>: 9 bis 11 Uhr für normale Lieder. Der Raum der Gemeinde hallt auch noch mit, also lieber weniger.</p><p><b>Tone</b>: dunkler Hall klingt weicher und weiter weg.</p><p><b>Shimmer</b>: der Hall bekommt eine Oktave darüber, es klingt wie ein Chor oder eine Orgel. Nur für Flächen und Gebetszeiten. In echten Pedalen erzeugt das Gerät die Oktave selbst.</p><p><b>Spillover:</b> Hall und Delay klingen hier aus, wenn du sie abschaltest. Viele Pedale können das auch (Einstellung „Trails“).</p>' },
  { id: 'amp', n: 'Verstärker', what: 'Sauber eingestellt, die Pedale machen den Klang.', k: [['gain', 'Gain'], ['bass', 'Bass'], ['mid', 'Middle'], ['treb', 'Treble'], ['vol', 'Volume']], fixed: true,
    tip: '<p><b>Clean einstellen:</b> Gain so, dass der Verstärker bei hartem Anschlag gerade nicht zerrt. Die Verzerrung kommt aus dem Overdrive-Pedal.</p><p><b>Bass</b> eher zurück (10 Uhr). Die Bassgitarre und die linke Hand vom Klavier brauchen den Platz.</p><p><b>Middle</b> um 12 Uhr oder etwas mehr: Hier sitzt die Gitarre im Gesamtklang. Ganz rausgedreht verschwindet sie.</p><p><b>Treble</b> nach Raum: in hallenden Räumen etwas zurück.</p><p><b>Ohne Verstärker</b> (Multieffekt oder Modeler direkt ins Mischpult): gleiche Regeln, dazu eine Lautsprecher-Simulation (Cab/IR) anschalten.</p>' },
];
// the knobs as they start (0…1, 12 o'clock = 0.5) and the sounds built from them
const EG_BASE = {
  comp: { on: false, sus: 0.4, lvl: 0.5 },
  drive: { on: false, gain: 0.35, tone: 0.5, lvl: 0.5 },
  swell: { on: false, att: 0.45 },
  mod: { on: false, type: 'cho', rate: 0.25, depth: 0.3, mix: 0.5 },
  delay: { on: false, sub: 'd8', fb: 0.35, mix: 0.35, tone: 0.45 },
  rev: { on: true, size: 0.35, mix: 0.3, tone: 0.5, shim: 0 },
  amp: { gain: 0.3, bass: 0.45, mid: 0.55, treb: 0.45, vol: 0.6 },
};
const EG_PRE = [
  { id: 'clean', n: 'Clean', what: 'Klarer Klang mit etwas Raum. Für Zupfmuster und leise Strophen.',
    fx: { comp: { on: true, sus: 0.35 }, rev: { on: true, size: 0.3, mix: 0.25 } } },
  { id: 'hall', n: 'Clean mit Hall', what: 'Weich und weit, ein leises Viertel-Echo dahinter. Der Grundklang für Dreiklänge.',
    fx: { comp: { on: true, sus: 0.35 }, delay: { on: true, sub: 'q', fb: 0.25, mix: 0.22, tone: 0.4 }, rev: { on: true, size: 0.6, mix: 0.4, tone: 0.45 } } },
  { id: 'dotted', n: 'Punktierte Achtel', what: 'Achtel spielen, das Echo füllt die Sechzehntel. Der rollende Klang vieler Worship-Lieder.',
    fx: { comp: { on: true, sus: 0.45 }, delay: { on: true, sub: 'd8', fb: 0.35, mix: 0.45, tone: 0.5 }, rev: { on: true, size: 0.55, mix: 0.35 } } },
  { id: 'pad', n: 'Swell-Teppich', what: 'Töne wachsen aus der Stille, langer Hall mit Oktave darüber. Für Gebet und Übergänge.',
    fx: { comp: { on: true, sus: 0.5 }, swell: { on: true, att: 0.6 }, delay: { on: true, sub: 'q', fb: 0.55, mix: 0.45, tone: 0.35 }, rev: { on: true, size: 0.92, mix: 0.6, tone: 0.4, shim: 0.45 } } },
  { id: 'crunch', n: 'Crunch', what: 'Leicht angezerrt, kurzes Echo. Für die Bridge oder eine treibende Strophe.',
    fx: { drive: { on: true, gain: 0.38, tone: 0.5, lvl: 0.5 }, delay: { on: true, sub: 'e8', fb: 0.15, mix: 0.18 }, rev: { on: true, size: 0.35, mix: 0.22 }, amp: { gain: 0.38 } } },
  { id: 'lead', n: 'Lead', what: 'Mehr Zerrung für Melodien und Oktaven im großen Refrain.',
    fx: { drive: { on: true, gain: 0.66, tone: 0.6, lvl: 0.62 }, delay: { on: true, sub: 'd8', fb: 0.32, mix: 0.3 }, rev: { on: true, size: 0.6, mix: 0.34 }, amp: { mid: 0.65 } } },
  { id: 'trem', n: 'Tremolo', what: 'Pulsierende Lautstärke für ein ruhiges Intro.',
    fx: { mod: { on: true, type: 'trem', rate: 0.45, depth: 0.65 }, rev: { on: true, size: 0.55, mix: 0.36 }, delay: { on: true, sub: 'q', fb: 0.2, mix: 0.18 } } },
];
// playing techniques: chord shapes [E A D G H e] (null = not played), a pattern in 16ths per bar
const EG_TECH = [
  { id: 'triad', n: 'Dreiklänge oben', snd: 'hall', bpm: 76, key: 'D-Dur',
    ch: [['D', [null, null, null, 7, 7, 5]], ['A', [null, null, null, 6, 5, 5]], ['Hm', [null, null, null, 7, 7, 7]], ['G', [null, null, null, 7, 8, 7]]],
    when: 'Refrain und volle Stellen, wenn Klavier oder Akustikgitarre die Akkorde schon spielen.',
    how: 'Nur die drei hohen Saiten. Die Griffe liegen nah beieinander, von Akkord zu Akkord wandert meist nur ein Finger. Rhythmus: 1, 2+, 4. Die Gitarre glänzt über dem Rest, statt ihn zu verdoppeln.',
    pat: [{ t: 0, st: 'D', v: 0.85 }, { t: 6, st: 'U', v: 0.55 }, { t: 12, st: 'D', v: 0.7 }] },
  { id: 'pulse', n: 'Achtel-Puls', snd: 'dotted', bpm: 72, key: 'D-Dur',
    ch: [['D', [null, null, null, 7, 7, 5]], ['A', [null, null, null, 6, 5, 5]], ['Hm', [null, null, null, 7, 7, 7]], ['G', [null, null, null, 7, 8, 7]]],
    when: 'Zweite Strophe oder Aufbau: bringt Bewegung, ohne laut zu werden.',
    how: 'Die Dreiklänge auf G-, H- und e-Saite einzeln in gleichmäßigen Achteln anschlagen: G, H, e, H und wieder von vorn. Das Delay auf punktierte Achtel füllt die Sechzehntel dazwischen, so entsteht das rollende Muster. Ganz gleichmäßig spielen, sonst stolpert das Echo.',
    pat: [3, 4, 5, 4, 3, 4, 5, 4].map((s, i) => ({ t: i * 2, s, v: i === 0 ? 0.85 : i % 2 ? 0.6 : 0.72, len: 3 })) },
  { id: 'swell', n: 'Swells', snd: 'pad', bpm: 64, key: 'D-Dur',
    ch: [['D', [null, null, 0, 7, 7, 5]], ['A', [null, 0, null, 6, 5, 5]], ['Hm', [null, 2, null, 7, 7, 7]], ['G', [3, null, null, 7, 8, 7]]],
    when: 'Intro, ruhige Strophe und Übergänge. Klingt wie eine Streicherfläche.',
    how: 'Volumenpedal zurück, Akkord leise anschlagen, dann langsam aufdrehen. Mit Delay und viel Hall verschwimmen die Akkorde ineinander. Statt Pedal geht auch der Lautstärkeknopf der Gitarre mit dem kleinen Finger.',
    pat: [{ t: 0, st: 'D', v: 0.6 }] },
  { id: 'dyad', n: 'Zweiklänge', snd: 'dotted', bpm: 80, key: 'D-Dur',
    ch: [['D', [null, null, null, null, 7, 5]], ['A', [null, null, null, null, 5, 5]], ['Hm', [null, null, null, null, 7, 7]], ['G', [null, null, null, null, 8, 7]]],
    when: 'Strophe, wenn Platz ist, oder als Gegenstimme zum Gesang.',
    how: 'Zwei Töne auf H- und e-Saite, Terz oder Quarte. Weniger Töne heißt mehr Platz für Klavier und Gesang. Rhythmisch spielen und kurz abdämpfen, die Pausen sind Teil des Musters.',
    pat: [{ t: 0, st: 'D', v: 0.8, len: 2.6 }, { t: 3, st: 'D', v: 0.55, len: 2 }, { t: 6, st: 'U', v: 0.6, len: 1.6 }, { t: 8, st: 'D', v: 0.75, len: 2.6 }, { t: 11, st: 'D', v: 0.55, len: 2 }, { t: 14, st: 'U', v: 0.5, len: 1.6 }] },
  { id: 'oct', n: 'Oktaven', snd: 'lead', bpm: 72, key: 'D-Dur',
    ch: [['D', null], ['A', null], ['Hm', null], ['G', null]],
    when: 'Großer Refrain, Zwischenspiel: eine Melodie, die man durch die Band hört.',
    how: 'Gleicher Ton zweimal: auf der D-Saite und drei Bünde höher auf der H-Saite. Die G-Saite dazwischen mit dem Finger abdämpfen, dann darf man über alle Saiten schlagen. Oktaven setzen sich mit Overdrive gut durch.',
    mel: [[[0, 57, 6], [6, 54, 2], [8, 52, 4], [12, 50, 4]], [[0, 52, 6], [6, 54, 2], [8, 57, 8]], [[0, 54, 6], [6, 57, 2], [8, 59, 4], [12, 57, 4]], [[0, 55, 6], [6, 54, 2], [8, 52, 8]]] },
  { id: 'open', n: 'Leere Saiten', snd: 'dotted', bpm: 74, key: 'E-Dur',
    ch: [['E', [0, 7, 9, 9, 0, 0]], ['Hsus4', [null, 2, 4, 4, 0, 0]], ['C#m7', [null, 4, 6, 6, 0, 0]], ['A2', [null, 0, 7, 6, 0, 0]]],
    when: 'Lieder in E oder D, Intro und Strophe. Die leeren Saiten klingen über alle Akkorde weiter.',
    how: 'Die hohen Saiten H und e bleiben leer, nur die Finger auf A-, D- und G-Saite wandern. So klingt jeder Akkord voller und die Übergänge verschwimmen schön. Mit Delay locker in Achteln anschlagen.',
    pat: [{ t: 0, st: 'D', v: 0.85 }, ...[4, 6, 8, 10, 12, 14].map((t, i) => ({ t, st: i % 2 ? 'U' : 'D', v: 0.45, top: 4 }))] },
  { id: 'pm', n: 'Palm-Mute', snd: 'crunch', bpm: 76, key: 'D-Dur',
    ch: [['D5', [null, 5, 7, null, null, null]], ['A5', [5, 7, null, null, null, null]], ['H5', [null, 2, 4, null, null, null]], ['G5', [3, 5, null, null, null, null]]],
    when: 'Bridge oder Aufbau vor dem letzten Refrain: treibt nach vorn.',
    how: 'Powerchord aus zwei Tönen, die Handkante liegt direkt am Steg auf den Saiten. Gleichmäßige Achtel nur abwärts. Zum Aufbauen die Hand Stück für Stück lösen, bis der Akkord offen klingt.',
    pat: [0, 2, 4, 6, 8, 10, 12, 14].map((t) => ({ t, st: 'D', v: t === 0 || t === 6 ? 0.95 : 0.65, len: 1.5, mute: true })) },
  { id: 'arp', n: 'Zupfmuster', snd: 'hall', bpm: 72, key: 'D-Dur',
    ch: [['D', [null, null, 0, 2, 3, 2]], ['A', [null, 0, 2, 2, 2, 0]], ['Hm', [null, 2, 4, 4, 3, 2]], ['G', [3, 2, 0, 0, 3, 3]]],
    when: 'Ruhige Strophe, wenn sonst wenig spielt. Ersetzt fast ein Klavier.',
    how: 'Akkord greifen und die Töne einzeln in Achteln spielen: unten anfangen, hoch und wieder runter. Alle Töne klingen lassen. Mit Viertel-Delay entsteht ein Glitzern zwischen den Tönen.',
    arp: [0, 2, 3, 4, 5, 4, 3, 2] },
  { id: 'fill', n: 'Fill zwischen Zeilen', snd: 'dotted', bpm: 72, key: 'D-Dur',
    ch: [['D', [null, null, null, 7, 7, 5]], ['A', [null, null, null, 6, 5, 5]], ['Hm', [null, null, null, 7, 7, 7]], ['G', [null, null, null, 7, 8, 7]]],
    when: 'Am Ende einer Liedzeile, wenn der Gesang Luft holt. Nie über den Text spielen.',
    how: 'Drei Takte nur einen Akkord anschlagen und klingen lassen. Im vierten Takt, wenn die Zeile zu Ende ist, eine kleine Melodie aus der Tonleiter: A, H (mit Hammer-on), A (Pull-off), Fis, E. Dann zurück zum Akkord.',
    pat: [{ t: 0, st: 'D', v: 0.75 }],
    last: [{ t: 0, st: 'D', v: 0.7 }, { t: 6, s: 5, f: 5, v: 0.8 }, { t: 8, s: 5, f: 7, v: 0.7, leg: true }, { t: 10, s: 5, f: 5, v: 0.62, leg: true }, { t: 11, s: 4, f: 7, v: 0.75 }, { t: 13, s: 4, f: 5, v: 0.7 }] },
];
// where in a song which technique fits (a worship song's arc, from quiet to full and back)
const EG_ARC = [
  ['Intro', 'swell', 'Fläche, die Band kommt dazu.'],
  ['Strophe 1', 'arp', 'Wenig spielen, der Text ist neu.'],
  ['Strophe 2', 'pulse', 'Bewegung dazu, noch leise.'],
  ['Refrain', 'triad', 'Hoch und offen, Platz für den Gesang.'],
  ['Zeilenende', 'fill', 'Kleine Antwort, wenn der Gesang Luft holt.'],
  ['Bridge', 'pm', 'Aufbauen, Hand langsam öffnen.'],
  ['Großer Refrain', 'oct', 'Melodie über der Band.'],
  ['Gebet, Ende', 'swell', 'Zurück in die Fläche.'],
];

const EG = loadSaved('egit.prefs', { mode: 'play', tech: 'triad', pre: 'hall', bpm: 76, drums: true, dry: false, pickup: 'neck', fx: {}, v: 0, slots: {} });
if (!['play', 'sound', 'gear'].includes(EG.mode)) EG.mode = 'play';
if (!EG_TECH.some((t) => t.id === EG.tech)) EG.tech = 'triad';
if (!EG_PRE.some((p) => p.id === EG.pre)) EG.pre = '';
if (!['neck', 'mid', 'bridge'].includes(EG.pickup) || EG.v < 2) { EG.pickup = 'neck'; EG.v = 2; }   // v2: warm neck pickup first (the bright one sounded nasal)
if (!EG.slots || typeof EG.slots !== 'object' || Array.isArray(EG.slots)) EG.slots = {};
EG.bpm = Math.max(40, Math.min(180, Math.round(EG.bpm) || 76));
for (const k of ['drums', 'dry']) EG[k] = EG[k] === true || EG[k] === 'true' || (k === 'drums' && EG[k] !== false && EG[k] !== 'false');
// knobs: start from the base and take only valid saved values
EG.fx = (function (saved) {
  const fx = JSON.parse(JSON.stringify(EG_BASE));
  for (const p in fx) for (const k in fx[p]) {
    const v = saved && saved[p] ? saved[p][k] : undefined;
    if (typeof fx[p][k] === 'number' && typeof v === 'number' && isFinite(v)) fx[p][k] = Math.max(0, Math.min(1, v));
    else if (typeof fx[p][k] === 'boolean' && typeof v === 'boolean') fx[p][k] = v;
  }
  const s = saved || {};
  if (s.mod && ['cho', 'trem'].includes(s.mod.type)) fx.mod.type = s.mod.type;
  if (s.delay && EG_SUBS[s.delay.sub]) fx.delay.sub = s.delay.sub;
  return fx;
})(EG.fx);
function egSave() { try { localStorage.setItem('egit.prefs', JSON.stringify(EG)); } catch (e) {} }
const egTech = () => EG_TECH.find((t) => t.id === EG.tech) || EG_TECH[0];
const egPre = (id) => EG_PRE.find((p) => p.id === id);
const egMs = (sub, bpm) => Math.round(60000 / bpm * EG_SUBS[sub].f);

// ---- the string: an electric guitar string (Karplus–Strong), picked up near the middle ----
const egBufs = {};
function egBuf(midi, kind) {
  const sr = ctx.sampleRate, key = midi + kind + EG.pickup;
  if (egBufs[key] && egBufs[key].sampleRate === sr) return egBufs[key];
  const f = 440 * Math.pow(2, (midi - 69) / 12), mute = kind === 'm';
  const dur = mute ? 0.4 : 4.6, n = Math.floor(sr * dur), x = new Float32Array(n);
  const b = mute ? 0.55 : 0.2;                          // loop filter: share of the previous sample (more = darker, shorter)
  const P = sr / f - b, Pi = Math.floor(P), frac = P - Pi, L = Pi + 3, line = new Float32Array(L);
  // excitation: a pick is a short, bright push; a hammer-on is softer
  const ex = SYN.biquad(SYN.noise(L), sr, 'lp', Math.min(sr / 2.3, kind === 'h' ? f * 3 : mute ? f * 5 : 6500));
  const pos = Math.max(1, Math.floor(P * 0.11));       // picking position, a little away from the bridge
  for (let i = 0; i < L; i++) line[i] = ex[i] - 0.75 * ex[(i - pos + L) % L];
  const t60 = mute ? 0.16 : Math.max(1.8, 5.2 - (midi - 40) * 0.07);   // electric strings ring long, high ones shorter
  const loss = Math.pow(0.001, 1 / (f * t60));
  let w = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    const r1 = line[(w - Pi + L) % L], r0 = line[(w - Pi - 1 + L) % L];
    const v = r1 + (r0 - r1) * frac;
    const y = loss * ((1 - b) * v + b * prev);
    prev = v; line[w] = y; w = (w + 1) % L; x[i] = y;
  }
  // the pickup hears the string at one spot (comb) and has its own resonance
  const pu = EG.pickup === 'neck' ? 0.26 : EG.pickup === 'bridge' ? 0.08 : 0.16;
  const d = Math.max(1, Math.round((P + b) * pu)), y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = x[i] - (i >= d ? x[i - d] : 0) * 0.85;
  SYN.biquad(y, sr, 'peak', EG.pickup === 'neck' ? 2600 : EG.pickup === 'bridge' ? 4200 : 3400, 1.6, EG.pickup === 'neck' ? 3 : 5);
  SYN.biquad(y, sr, 'lp', EG.pickup === 'neck' ? 5200 : 7500);
  SYN.biquad(y, sr, 'hp', 70);
  if (mute) SYN.biquad(y, sr, 'lp', Math.min(2400, f * 5));
  // a soft start keeps the attack from clicking; levels follow the pick, not the pitch
  for (let i = 0; i < 48 && i < n; i++) y[i] *= i / 48;
  return (egBufs[key] = SYN.buffer(SYN.fade(SYN.norm(y, kind === 'h' ? 0.36 : 0.5), sr, 80)));
}

// ---- real recordings: a Les Paul, neck pickup, straight into the desk (FlameStudios, GPL) ----
// Every whole tone E2–C6 let ring, and E2–F#4 muted with the palm. A note plays the nearest
// recording, at most a semitone up or down; the measured tuning of each is evened out here.
const EG_CENTS = { 40: 7.6, 42: 9.1, 44: 4.8, 46: 12.7, 48: 13.4, 50: -0.9, 52: 6, 54: -3, 56: 11.9, 58: 11.5, 60: 8.3, 62: 4.4, 64: -0.7, 66: 3.2, 68: -2.4, 70: -4.2, 72: 0.1, 74: 1.7, 76: -1.9, 78: -0.4, 80: 4.2, 82: 2.8, 84: 6.8 };
const egSmp = {}, egSmpM = {};
let egSmpP = null;
function egLoadSmp() {
  if (egSmpP) return egSmpP;
  let dc = null;
  try { const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (OC) dc = new OC(1, 1, 44100); } catch (e) {}
  const decode = (ab) => new Promise((res, rej) => {
    const c = dc || audioContext(); if (!c) { rej(new Error('no audio')); return; }
    const pr = c.decodeAudioData(ab, res, rej); if (pr && pr.then) pr.then(res, rej);
  });
  const one = async (file, into, m) => {
    try { const r = await fetch('sounds/' + file + '.mp3'); if (!fileOk(r)) return; into[m] = await decode(await r.arrayBuffer()); } catch (e) {}
  };
  const jobs = [];
  for (let m = 40; m <= 84; m += 2) jobs.push(one('egit-' + m, egSmp, m));
  for (let m = 40; m <= 66; m += 2) jobs.push(one('egit-m' + m, egSmpM, m));
  return (egSmpP = Promise.all(jobs));
}
const egReady = () => egLoadSmp().then(() => {}, () => {});
// the recording (or, while they load, the modelled string) for a note, with its playback speed
function egSrc(midi, kind) {
  const set = kind === 'm' ? egSmpM : egSmp, lo = 40, hi = kind === 'm' ? 66 : 84;
  const key = Math.max(lo, Math.min(hi, midi % 2 ? midi - 1 : midi));
  const b = set[key] || (kind === 'm' && egSmp[key]);
  if (!b || Math.abs(midi - key) > 2) return { buffer: egBuf(midi, kind), rate: 1, smp: false };
  return { buffer: b, rate: Math.pow(2, (midi - key) / 12 - (EG_CENTS[key] || 0) / 1200), smp: true };
}

// ---- the effect chain ----
let EGG = null;
function egCurve(fn, n = 4096) { const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = fn(i / (n - 1) * 2 - 1); return c; }
function egIR(size, tone) {   // algorithmic room: early reflections, then a decaying tail that darkens
  const sr = ctx.sampleRate, dec = 0.5 + Math.pow(size, 1.6) * 8.5, len = Math.floor(sr * Math.min(10, dec * 1.15 + 0.15));
  const ir = ctx.createBuffer(2, len, sr), cut = 1600 + tone * 6500;
  for (let c = 0; c < 2; c++) {
    const nb = SYN.noise(len), nd = SYN.biquad(SYN.biquad(SYN.noise(len), sr, 'lp', cut), sr, 'lp', cut * 0.7), o = ir.getChannelData(c);
    for (let i = 0; i < len; i++) {
      const t = i / sr, e = Math.exp(-6.9 * t / dec), mixd = Math.min(1, t / (dec * 0.35));
      o[i] = (nb[i] * (1 - mixd) * 0.5 + nd[i] * mixd * 1.6) * e * Math.min(1, t / 0.006);
    }
    for (let k = 0; k < 7; k++) {   // a few early reflections, different left and right
      const at = Math.floor(sr * (0.007 + k * 0.009 + Math.random() * 0.006 + c * 0.003));
      if (at < len) o[at] += (Math.random() < 0.5 ? -1 : 1) * (0.5 - k * 0.05) * (0.4 + 0.6 * (1 - size));
    }
  }
  return ir;
}
function egGraph() {
  if (EGG && EGG.ctx === ctx) return EGG;
  const C = ctx, G = (v = 1) => { const n = C.createGain(); n.gain.value = v; return n; };
  const F = (type, f, q = 0.707, gain = 0) => { const n = C.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; return n; };
  const g = { ctx: C, voices: [] };
  const chain = (...ns) => { for (let i = 0; i < ns.length - 1; i++) ns[i].connect(ns[i + 1]); return ns[ns.length - 1]; };
  // pickup: the recordings are the neck pickup; middle and bridge are brighter and thinner
  g.src = G(1.2); g.pu1 = F('lowshelf', 250, 0.7, 0); g.pu2 = F('peaking', 3000, 0.9, 0); g.pu3 = F('highshelf', 5000, 0.7, 0);
  g.in = G(1);
  chain(g.src, g.pu1, g.pu2, g.pu3, g.in);
  // compressor
  g.cD = G(1); g.cW = G(0); g.cOut = G(1); g.comp = C.createDynamicsCompressor(); g.comp.attack.value = 0.006; g.comp.release.value = 0.22; g.comp.knee.value = 8; g.cMk = G(1);
  chain(g.in, g.cD, g.cOut); chain(g.in, g.comp, g.cMk, g.cW, g.cOut);
  // overdrive: low cut and a mid hump before soft clipping, a tone filter after
  g.dD = G(1); g.dW = G(0); g.dOut = G(1);
  g.dHp = F('highpass', 170); g.dMid = F('peaking', 760, 0.9, 6); g.dPre = G(4);
  g.dSh = C.createWaveShaper(); g.dSh.oversample = '4x'; g.dSh.curve = egCurve((x) => x >= 0 ? Math.tanh(x * 1.6) : Math.tanh(x * 1.3) * 0.94);
  g.dTone = F('lowpass', 3500, 0.6); g.dLvl = G(0.5);
  g.dLow = F('lowpass', 260); g.dLowG = G(0.35);   // some clean low end, as the classic green pedals keep it
  chain(g.cOut, g.dD, g.dOut); chain(g.cOut, g.dHp, g.dMid, g.dPre, g.dSh, g.dTone, g.dLvl, g.dW, g.dOut); chain(g.cOut, g.dLow, g.dLowG, g.dW);
  // volume swell (automated per attack)
  g.sw = G(1); g.dOut.connect(g.sw);
  // modulation: tremolo (gain wobble), then chorus (short wobbling delay)
  g.tr = G(1); g.trLfo = C.createOscillator(); g.trLfo.type = 'sine'; g.trD = G(0); g.trLfo.connect(g.trD); g.trD.connect(g.tr.gain); g.trLfo.start();
  g.sw.connect(g.tr);
  g.chDel = C.createDelay(0.05); g.chDel.delayTime.value = 0.014; g.chLfo = C.createOscillator(); g.chLfo.frequency.value = 0.6; g.chD = G(0);
  g.chLfo.connect(g.chD); g.chD.connect(g.chDel.delayTime); g.chLfo.start();
  g.chW = G(0); g.mOut = G(1);
  g.chPan = C.createStereoPanner ? C.createStereoPanner() : G(1); if (g.chPan.pan) g.chPan.pan.value = 0.5;
  chain(g.tr, g.mOut); chain(g.tr, g.chDel, g.chW, g.chPan, g.mOut);
  // clean amp with a bit of headroom, tone stack and a 12" cabinet
  g.aPre = G(1); g.aSh = C.createWaveShaper(); g.aSh.oversample = '2x'; g.aSh.curve = egCurve((x) => Math.tanh(x));
  g.aBass = F('lowshelf', 130, 0.7, 0); g.aMid = F('peaking', 650, 0.8, 0); g.aTreb = F('highshelf', 2600, 0.7, 0);
  g.cab1 = F('highpass', 85, 0.8); g.cab2 = F('peaking', 2300, 1.2, 3); g.cab3 = F('lowpass', 5200, 0.9); g.cab4 = F('peaking', 180, 1, 2);
  g.aVol = G(0.6);
  chain(g.mOut, g.aPre, g.aSh, g.aBass, g.aMid, g.aTreb, g.cab1, g.cab4, g.cab2, g.cab3, g.aVol);
  // delay: the send closes when switched off, the echoes ring out (trails)
  g.eSend = G(0); g.eDel = C.createDelay(2.5); g.eTone = F('lowpass', 3000, 0.5); g.eHp = F('highpass', 160); g.eFb = G(0.3); g.eW = G(0.3);
  g.eLfo = C.createOscillator(); g.eLfo.frequency.value = 0.35; g.eLfoD = G(0.0005); g.eLfo.connect(g.eLfoD); g.eLfoD.connect(g.eDel.delayTime); g.eLfo.start();
  g.ePan = C.createStereoPanner ? C.createStereoPanner() : G(1); if (g.ePan.pan) g.ePan.pan.value = -0.3;
  g.eOut = G(1);
  chain(g.aVol, g.eOut); chain(g.aVol, g.eSend, g.eDel, g.eTone, g.eHp, g.eFb, g.eDel); chain(g.eHp, g.eW, g.ePan, g.eOut);
  // reverb (and the shimmer octave, which only feeds the reverb)
  g.rSend = G(1); g.rPre = C.createDelay(0.2); g.rPre.delayTime.value = 0.025; g.conv = C.createConvolver(); g.rTone = F('lowpass', 6000, 0.5); g.rW = G(0.3); g.out = G(0.9);
  g.shim = G(0); chain(g.shim, g.rSend);
  chain(g.eOut, g.out); chain(g.eOut, g.rSend, g.rPre, g.conv, g.rTone, g.rW, g.out);
  g.out.connect(master());
  g.irKey = '';
  EGG = g;
  egApply(true);
  return g;
}
function egSet(p, v, now) { const t = ctx.currentTime; if (now) { p.cancelScheduledValues(t); p.setValueAtTime(v, t); } else p.setTargetAtTime(v, t, 0.03); }
const egDb = (v) => (v - 0.5) * 24;   // a tone-stack knob: ±12 dB
function egApply(now) {
  const g = EGG; if (!g || !ctx) return;
  const fx = EG.fx, dry = EG.dry, on = (p) => !dry && fx[p].on;
  const pu = { neck: [0, 0, -1], mid: [-1.5, 2.5, 1.5], bridge: [-4, 4, 3] }[EG.pickup] || [0, 0, 0];
  egSet(g.pu1.gain, pu[0], now); egSet(g.pu2.gain, pu[1], now); egSet(g.pu3.gain, pu[2], now);
  // compressor: more sustain = lower threshold, higher ratio; level makes up the loss
  const c = fx.comp;
  egSet(g.comp.threshold, -8 - c.sus * 34, now); egSet(g.comp.ratio, 2 + c.sus * 10, now);
  egSet(g.cMk.gain, Math.pow(10, (-4.5 + 2.4 * c.sus) / 20) * (0.5 + c.lvl), now);   // the node adds its own make-up gain; this evens it out
  egSet(g.cW.gain, on('comp') ? 1 : 0, now); egSet(g.cD.gain, on('comp') ? 0 : 1, now);
  // overdrive
  const d = fx.drive, k = 1.2 + Math.pow(d.gain, 1.6) * 38;
  egSet(g.dPre.gain, k, now); egSet(g.dMid.gain, 3 + d.gain * 6, now);
  egSet(g.dTone.frequency, 900 + Math.pow(d.tone, 1.5) * 6500, now);
  egSet(g.dLvl.gain, (0.5 + d.lvl) * 0.43 * Math.pow(10, (2.7 - 16.5 * (1 - Math.exp(-4.5 * d.gain))) / 20), now);   // same loudness at Level 12 o'clock, whatever the drive egSet(g.dLowG.gain, 0.3 * (0.4 + d.lvl), now);
  egSet(g.dW.gain, on('drive') ? 1 : 0, now); egSet(g.dD.gain, on('drive') ? 0 : 1, now);
  if (!on('swell')) { egHold(g.sw.gain, ctx.currentTime); egSet(g.sw.gain, 1, true); }
  // modulation
  const m = fx.mod, trem = on('mod') && m.type === 'trem', cho = on('mod') && m.type === 'cho';
  egSet(g.trLfo.frequency, 1 + m.rate * 9, now); egSet(g.trD.gain, trem ? m.depth * 0.5 : 0, now); egSet(g.tr.gain, trem ? 1 - m.depth * 0.5 : 1, now);
  egSet(g.chLfo.frequency, 0.15 + m.rate * 3.5, now); egSet(g.chD.gain, 0.0003 + m.depth * 0.0045, now); egSet(g.chW.gain, cho ? m.mix * 0.9 : 0, now);
  // amp
  const a = fx.amp;
  egSet(g.aPre.gain, 0.6 + Math.pow(a.gain, 2) * 5, now);
  egSet(g.aBass.gain, egDb(a.bass), now); egSet(g.aMid.gain, egDb(a.mid) * 0.8, now); egSet(g.aTreb.gain, egDb(a.treb) * 0.8, now);
  egSet(g.aVol.gain, (0.2 + a.vol * 1.1) / (0.75 + Math.pow(0.3, 2) * 1.6) * Math.pow(10, -(a.gain > 0.3 ? 22 * (a.gain - 0.3) - 8 * Math.pow(a.gain - 0.3, 2) : 12 * (a.gain - 0.3)) / 20), now);
  // delay
  const e = fx.delay;
  egSet(g.eDel.delayTime, egMs(e.sub, EG.bpm) / 1000, now);
  egSet(g.eSend.gain, on('delay') ? 1 : 0, now); egSet(g.eFb.gain, Math.min(0.9, e.fb * 0.92), now); egSet(g.eW.gain, e.mix * 1.1, now);
  egSet(g.eTone.frequency, 900 + Math.pow(e.tone, 1.4) * 7000, now);
  // reverb
  const r = fx.rev;
  egSet(g.rSend.gain, on('rev') ? 1 : 0, now); egSet(g.rW.gain, r.mix * 1.4, now); egSet(g.rTone.frequency, 1500 + r.tone * 9000, now);
  egSet(g.shim.gain, on('rev') ? r.shim * 0.9 : 0, now);
  const irKey = Math.round(r.size * 40) + '|' + Math.round(r.tone * 10);
  if (irKey !== g.irKey) {
    g.irKey = irKey; clearTimeout(g.irT);
    const make = () => { try { g.conv.buffer = egIR(r.size, r.tone); } catch (er) {} };
    if (!g.conv.buffer) make(); else g.irT = setTimeout(make, 180);
  }
}
// a swell: the volume pedal goes from back to front
function egHold(p, t) {   // stop a running swell curve: later events must not overlap it
  try { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(Math.min(t, ctx.currentTime)); } catch (e) { p.cancelScheduledValues(0); }
}
function egSwell(t) {
  const g = EGG, len = 0.12 + Math.pow(EG.fx.swell.att, 1.4) * 2.6, p = g.sw.gain;
  egHold(p, t); p.setValueAtTime(0.0001, t);
  const top = Math.pow(10, (1 + 3 * EG.fx.swell.att) / 20);   // a swelled chord has lost its attack: the pedal ends higher to make up
  const n = 24, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1); c[i] = Math.max(0.0001, top * x * x * (3 - 2 * x)); }
  try { p.setValueCurveAtTime(c, t + 0.005, len); } catch (er) { try { p.linearRampToValueAtTime(top, t + len); } catch (e2) {} }
}

// ---- playing ----
const EGV = [];   // one voice per string: a new note stops the old one, as on a real string
function egRelease(v, t) { try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.025); v.src.stop(t + 0.25); } catch (e) {} }
function egNote(s, midi, t, o = {}) {
  const g = egGraph(), kind = o.mute ? 'm' : o.leg ? 'h' : 'n';
  const src = ctx.createBufferSource(), gn = ctx.createGain(), S = egSrc(midi, kind);
  src.buffer = S.buffer; src.playbackRate.value = S.rate;
  // a hammer-on has no pick attack: start the recording just after it
  const off = S.smp && kind === 'h' ? 0.02 : 0, dur = (S.buffer.duration - off) / S.rate;
  const lvl = S.smp ? (o.mute ? 1 : kind === 'h' ? 0.55 : 0.75) : (o.mute ? 1.5 : 0.55);
  gn.gain.setValueAtTime((o.v == null ? 0.8 : o.v) * lvl, t);
  src.connect(gn); gn.connect(g.src);
  if (EGV[s] && EGV[s].end > t) egRelease(EGV[s], t + 0.004);
  src.start(t, off); src.stop(t + dur);
  const v = { src, g: gn, end: t + dur };
  if (o.len) { egRelease(v, t + o.len); v.end = t + o.len; }
  EGV[s] = v;
  // shimmer: the octave above, only into the reverb, growing in slowly
  if (EG.fx.rev.on && EG.fx.rev.shim > 0.02 && !EG.dry && !o.mute) {
    const s2 = ctx.createBufferSource(), g2 = ctx.createGain(), S2 = egSrc(midi + 12, 'h');
    s2.buffer = S2.buffer; s2.playbackRate.value = S2.rate;
    g2.gain.setValueAtTime(0.0001, t); g2.gain.setTargetAtTime((o.v || 0.7) * (S2.smp ? 0.65 : 0.5), t + 0.05, 0.5);
    const d2 = S2.buffer.duration / S2.rate;
    s2.connect(g2); g2.connect(g.shim); s2.start(t); s2.stop(t + d2);
    g.voices.push({ src: s2, g: g2, end: t + d2 });
  }
}
function egStrum(v, t, dir, o = {}) {
  let ss = [0, 1, 2, 3, 4, 5].filter((s) => v[s] !== null && v[s] !== undefined);
  if (o.top) ss = ss.slice(-o.top);
  if (dir === 'U') ss.reverse();
  const gap = o.mute ? 0.006 : dir === 'U' ? 0.009 : 0.013;
  ss.forEach((s, i) => egNote(s, EG_OPEN[s] + v[s], t + i * gap, { v: (o.v || 0.8) * (dir === 'U' ? 0.85 : 1) * (1 - i * 0.03), len: o.len, mute: o.mute }));
  EGR.hits.push({ t, ss: ss.map((s) => s + ':' + v[s]) });
}
// ---- custom chord voicings for E-Gitarre (all 12 roots, realistic per technique, reusing Griffe for arpeggios) ----
const EG_TYPE_LABELS = { maj: 'Dur', min: 'Moll', sus4: 'sus4', sus2: 'sus2', '7': '7', m7: 'm7', maj7: 'maj7', add9: 'add9', '5': 'Powerchord', oct: 'Oktave' };
const EG_TYPE_SUFFIX = { maj: '', min: 'm', sus4: 'sus4', sus2: 'sus2', '7': '7', m7: 'm7', maj7: 'maj7', add9: 'add9', '5': '5', oct: ' (Okt.)' };
const EG_OPEN_SHAPES = {
  '4|maj':  [[0, 7, 9, 9, 0, 0], [0, 2, 2, 1, 0, 0]],
  '11|sus4': [[null, 2, 4, 4, 0, 0]],
  '11|maj': [[null, 2, 4, 4, 0, 0]],
  '1|m7':   [[null, 4, 6, 6, 0, 0]],
  '1|min':  [[null, 4, 6, 6, 0, 0]],
  '9|sus2': [[null, 0, 7, 6, 0, 0], [null, 0, 2, 2, 0, 0]],
  '9|maj':  [[null, 0, 7, 6, 0, 0], [null, 0, 2, 2, 0, 0]],
  '6|m7':   [[2, 4, 4, 2, 0, 0]],
  '6|min':  [[2, 4, 4, 2, 0, 0]],
  '8|m7':   [[4, 6, 6, 4, 0, 0]],
  '8|min':  [[4, 6, 6, 4, 0, 0]],
  '2|sus2': [[null, null, 0, 2, 3, 0], [null, 5, 7, 7, 0, 0]],
  '2|maj':  [[null, null, 0, 2, 3, 0]],
  '4|m7':   [[0, 2, 2, 0, 3, 0]],
  '4|min':  [[0, 2, 2, 0, 0, 0]],
  '7|maj':  [[3, 2, 0, 0, 0, 0], [3, 5, 5, 4, 0, 0]],
  '11|m7':  [[null, 2, 4, 2, 3, 0]],
  '11|min': [[null, 2, 4, 4, 3, 0]],
};
function egTypesFor(techId) {
  if (techId === 'pm') return ['5'];
  if (techId === 'oct') return ['oct'];
  if (techId === 'dyad') return ['maj', 'min', 'sus4', 'sus2'];
  if (techId === 'arp') return ['maj', 'min', '7', 'm7', 'maj7', 'sus2', 'sus4', 'add9'];
  if (techId === 'open') return ['maj', 'min', 'sus4', 'sus2', 'm7'];
  return ['maj', 'min', 'sus4', 'sus2', '7', 'm7'];
}
function egTopTriads(root, type) {
  const ivs = { maj: [0, 4, 7], min: [0, 3, 7], sus4: [0, 5, 7], sus2: [0, 2, 7], '7': [0, 4, 10], m7: [0, 3, 10] }[type] || [0, 4, 7];
  const want = ivs.map((i) => (root + i) % 12);
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const out = [], seen = new Set();
  for (const p of perms) {
    const t3 = want[p[0]], t4 = want[p[1]], t5 = want[p[2]];
    for (let f3 = 0; f3 <= 14; f3++) {
      if ((EG_OPEN[3] + f3) % 12 !== t3) continue;
      for (let f4 = Math.max(0, f3 - 3); f4 <= Math.min(14, f3 + 3); f4++) {
        if ((EG_OPEN[4] + f4) % 12 !== t4) continue;
        for (let f5 = Math.max(0, Math.min(f3, f4) - 3); f5 <= Math.min(14, Math.max(f3, f4) + 3); f5++) {
          if ((EG_OPEN[5] + f5) % 12 !== t5) continue;
          const nz = [f3, f4, f5].filter((x) => x > 0);
          if (nz.length && Math.max(...nz) - Math.min(...nz) > 3) continue;
          const key = `${f3},${f4},${f5}`;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push([null, null, null, f3, f4, f5]);
        }
      }
    }
  }
  out.sort((a, b) => Math.min(a[3], a[4], a[5]) - Math.min(b[3], b[4], b[5]));
  return out;
}
function egVoicingsFor(techId, root, type) {
  let note = '';
  if (techId === 'pm') {
    const out = [];
    for (let f = 0; f <= 10; f++) {
      if ((EG_OPEN[0] + f) % 12 === root) out.push([f, f + 2, null, null, null, null]);
      if ((EG_OPEN[1] + f) % 12 === root) out.push([null, f, f + 2, null, null, null]);
    }
    out.sort((a, b) => Math.min(...a.filter((x) => x !== null)) - Math.min(...b.filter((x) => x !== null)));
    return { list: out, note };
  }
  if (techId === 'oct') {
    const out = [];
    for (let f = 0; f <= 11; f++) {
      if ((EG_OPEN[2] + f) % 12 === root && f + 3 <= 14) out.push([null, null, f, null, f + 3, null]);
      if ((EG_OPEN[1] + f) % 12 === root && f + 2 <= 14) out.push([null, f, null, f + 2, null, null]);
    }
    out.sort((a, b) => Math.min(...a.filter((x) => x !== null)) - Math.min(...b.filter((x) => x !== null)));
    return { list: out, note };
  }
  if (techId === 'dyad') {
    const pairs = {
      maj: [[0, 4], [4, 7], [7, 0]],
      min: [[0, 3], [3, 7], [7, 0]],
      sus4: [[0, 5], [5, 7], [7, 0]],
      sus2: [[0, 2], [2, 7], [7, 0]],
    }[type] || [[0, 4], [4, 7], [7, 0]];
    const out = [], seen = new Set();
    for (const [a, b] of pairs) {
      for (const [t4, t5] of [[(root + a) % 12, (root + b) % 12], [(root + b) % 12, (root + a) % 12]]) {
        for (let f4 = 1; f4 <= 14; f4++) {
          if ((EG_OPEN[4] + f4) % 12 !== t4) continue;
          for (let f5 = Math.max(1, f4 - 3); f5 <= Math.min(14, f4 + 3); f5++) {
            if ((EG_OPEN[5] + f5) % 12 !== t5) continue;
            const k = `${f4},${f5}`; if (seen.has(k)) continue; seen.add(k);
            out.push([null, null, null, null, f4, f5]);
          }
        }
      }
    }
    out.sort((a, b) => Math.min(a[4], a[5]) - Math.min(b[4], b[5]));
    return { list: out, note };
  }
  if (techId === 'arp') {
    const raw = typeof chVoicings === 'function' ? chVoicings(root, type) : [];
    const out = raw.slice(0, 5).map((v) => (v.frets || []).map((x) => (x === 'x' || x === null ? null : x)));
    return { list: out.length ? out : egTopTriads(root, type), note };
  }
  if (techId === 'open') {
    const exact = EG_OPEN_SHAPES[`${root}|${type}`] || EG_OPEN_SHAPES[`${root}|maj`];
    if (exact && exact.length) {
      note = 'Hohe H- und e-Saite klingen leer mit.';
      return { list: exact, note };
    }
    note = 'Für diese Tonart am besten mit Kapodaster spielen – hier als hoher Dreiklang gezeigt.';
    return { list: egTopTriads(root, type), note };
  }
  let list = egTopTriads(root, type);
  if (techId === 'swell') {
    list = list.map((v) => {
      const c = v.slice();
      for (const s of [2, 1, 0]) {
        const f = ((root - EG_OPEN[s]) % 12 + 12) % 12;
        if (f <= 3) { c[s] = f; break; }
      }
      return c;
    });
  }
  return { list, note };
}
function egIsMinorType(type) { return type === 'min' || type === 'm7'; }
function egUseFlats(root, type, enh) {
  if (enh === 'flat') return true;
  if (enh === 'sharp') return false;
  // Auto: flat keys on the left side of the Circle of Fifths
  if (egIsMinorType(type)) return [2, 7, 0, 5, 10, 3].includes(root); // Dm, Gm, Cm, Fm, Bm, Ebm
  return [5, 10, 3, 8, 1].includes(root); // F, B, Eb, Ab, Db
}
function egParseChordName(name, techId) {
  const m = /^([A-H])([#♯b♭]?)(.*)$/.exec(String(name || 'D'));
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 10, H: 11 };
  let root = m && base[m[1]] != null ? base[m[1]] : 2;
  if (m && (m[2] === '#' || m[2] === '♯')) root = (root + 1) % 12;
  else if (m && (m[2] === 'b' || m[2] === '♭')) root = (root + 11) % 12;
  const suf = m ? m[3] : '';
  let want = 'maj';
  if (suf === 'm7') want = 'm7';
  else if (suf === 'maj7') want = 'maj7';
  else if (suf === 'm') want = 'min';
  else if (suf === 'sus4') want = 'sus4';
  else if (suf === 'sus2' || suf === '2') want = 'sus2';
  else if (suf === 'add9') want = 'add9';
  else if (suf === '7') want = '7';
  else if (suf === '5') want = '5';
  const types = egTypesFor(techId);
  const type = types.includes(want) ? want : (want === 'm7' && types.includes('min') ? 'min' : types[0]);
  return { root, type, v: 0, enh: 'auto' };
}
function egSlotCustom(T, bi) {
  const m = EG.slots && EG.slots[T.id];
  const s = m && m[bi];
  return (s && Number.isInteger(s.root)) ? s : null;
}
function egCustomChordFor(T, slot) {
  const types = egTypesFor(T.id);
  const root = ((slot.root % 12) + 12) % 12;
  const type = types.includes(slot.type) ? slot.type : types[0];
  const enh = ['auto', 'sharp', 'flat'].includes(slot.enh) ? slot.enh : 'auto';
  const { list, note } = egVoicingsFor(T.id, root, type);
  const count = Math.max(1, list.length);
  const idx = (((slot.v || 0) % count) + count) % count;
  const v = list[idx] || [null, null, null, 7, 7, 5];
  const flats = egUseFlats(root, type, enh);
  const rName = egNoteName(root, flats);
  const name = rName + (EG_TYPE_SUFFIX[type] ?? '');
  return { custom: true, name, v, root, count, idx, type, types, note, flats, enh };
}
function egSlotInfo(T, bi) {
  const i = ((bi % T.ch.length) + T.ch.length) % T.ch.length;
  const s = egSlotCustom(T, i);
  if (s) return egCustomChordFor(T, s);
  const [name, v] = T.ch[i];
  const parsed = egParseChordName(name, T.id);
  const C = egCustomChordFor(T, parsed);
  return { ...C, custom: false, name, v: v || C.v, raw: true };
}
const EGW = { built: false, pos: 0, drag: false, els: [] };
function egWheelBuild() {
  const host = $('egWheel'), ns = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  host.textContent = '';
  const svg = mk('svg', { viewBox: '-104 -108 208 208', 'aria-hidden': 'false' }, host);
  const rot = mk('g', { class: 'eg-wrot' }, svg);
  EGW.els = [];
  for (let i = 0; i < 12; i++) {
    const a0 = i * 30 - 15, a1 = i * 30 + 15, deg = i * 30;
    const majPc = EG_COF[i], minPc = (majPc + 9) % 12;
    const row = {};
    for (const [ring, r0, r1, rn, rd, fs, df, pc] of [
      ['maj', 67, 99, 85.5, 73.5, 13, 7.2, majPc],
      ['min', 38, 66, 55.5, 45.2, 9.6, 6.4, minPc],
    ]) {
      const g = mk('g', { class: 'eg-wseg ' + ring, 'data-i': i, 'data-r': pc, 'data-ring': ring }, rot);
      mk('path', { d: egWedgePath(r0, r1, a0, a1) }, g);
      const n = mk('text', { class: 'eg-wn', 'text-anchor': 'middle', 'font-size': fs, transform: `rotate(${deg}) translate(0 ${(-rn + fs * 0.35).toFixed(2)})` }, g);
      const d = mk('text', { class: 'eg-wd', 'text-anchor': 'middle', 'font-size': df, transform: `rotate(${deg}) translate(0 ${(-rd + df * 0.35).toFixed(2)})` }, g);
      row[ring] = { g, n, d };
    }
    EGW.els.push(row);
  }
  mk('polygon', { class: 'eg-wpin', points: '0,-100 -4.5,-107 4.5,-107' }, svg);
  EGW.svg = svg; EGW.rot = rot; EGW.built = true;
}
function egWheelApply(animate) {
  if (!EGW.built) return;
  EGW.rot.style.transition = animate && !reduceMotion ? 'transform .45s cubic-bezier(.3,1.25,.5,1)' : 'none';
  EGW.rot.style.transform = `rotate(${(-EGW.pos * 30).toFixed(2)}deg)`;
}
function egWheelPaint(C) {
  if (!EGW.built) egWheelBuild();
  const isMin = egIsMinorType(C.type);
  const curHr = ((Math.round(EGW.pos) % 12) + 12) % 12;
  const DEG_MAJ = { maj: ['IV', 'I', 'V'], min: ['ii', 'vi', 'iii'] };
  const DEG_MIN = { maj: ['VI', 'III', 'VII'], min: ['iv', 'i', 'v'] };
  const DG = isMin ? DEG_MIN : DEG_MAJ, FN = ['fn-s', 'fn-t', 'fn-d'];
  for (let i = 0; i < 12; i++) {
    const majPc = EG_COF[i], minPc = (majPc + 9) % 12;
    const off = ((i - curHr + 18) % 12) - 6;
    const dia = Math.abs(off) <= 1;
    const majLbl = (i === 6 && C.enh === 'flat') ? 'G♭' : (i === 7 && C.enh === 'sharp') ? 'C♯' : (i === 8 && C.enh === 'sharp') ? 'G♯' : (i === 9 && C.enh === 'sharp') ? 'D♯' : (i === 10 && C.enh === 'sharp') ? 'A♯' : EG_COF_MAJ_LBL[i];
    const minLbl = (i === 6 && C.enh === 'sharp') ? 'D♯m' : (i === 7 && C.enh === 'sharp') ? 'A♯m' : (i === 3 && C.enh === 'flat') ? 'G♭m' : (i === 4 && C.enh === 'flat') ? 'D♭m' : (i === 5 && C.enh === 'flat') ? 'A♭m' : EG_COF_MIN_LBL[i];
    for (const [ring, pc, lbl, deg] of [
      ['maj', majPc, majLbl, dia ? DG.maj[off + 1] : ''],
      ['min', minPc, minLbl, dia ? DG.min[off + 1] : ''],
    ]) {
      const { g, n, d } = EGW.els[i][ring];
      const isCur = (ring === 'min') === isMin && pc === C.root;
      g.classList.toggle('dia', dia);
      g.classList.toggle('cur', isCur);
      for (let k = 0; k < 3; k++) g.classList.toggle(FN[k], dia && off + 1 === k);
      if (n.textContent !== lbl) {
        n.textContent = lbl;
        n.setAttribute('font-size', ring === 'maj' ? (lbl.length > 1 ? 11.5 : 13) : (lbl.length > 2 ? 8.5 : 9.6));
      }
      if (d.textContent !== deg) d.textContent = deg;
    }
  }
}
function egWheelRender(C) {
  if (!EGW.built) egWheelBuild();
  if (!EGW.drag) {
    const isMin = egIsMinorType(C.type);
    const target = isMin ? EG_COF.indexOf((C.root + 3) % 12) : EG_COF.indexOf(C.root);
    const now = ((Math.round(EGW.pos) % 12) + 12) % 12;
    const diff = ((target - now + 18) % 12) - 6;
    if (diff !== 0 || Math.abs(EGW.pos - Math.round(EGW.pos)) > 0.01) {
      EGW.pos = Math.round(EGW.pos) + diff;
      egWheelApply(true);
    } else {
      egWheelApply(false);
    }
  }
  egWheelPaint(C);
}
function egPickerRender() {
  const T = egTech(), slot = EGR.editSlot;
  const open = Number.isInteger(slot) && slot >= 0 && slot < T.ch.length;
  $('egPicker').hidden = !open;
  for (const b of $('egChords').children) b.setAttribute('aria-expanded', open && +b.dataset.i === slot ? 'true' : 'false');
  if (!open) return;
  const C = egSlotInfo(T, slot);
  $('egPName').textContent = C.name;
  const eb = $('egPEnh');
  const isAcc = EG_BLACK_PCS.has(C.root);
  eb.hidden = !isAcc;
  if (isAcc) {
    const alt = egNoteName(C.root, !C.flats);
    eb.textContent = `↔ ${alt}`;
    eb.title = `Enharmonisch als ${alt} anzeigen`;
  }
  const vb = $('egPVoice');
  vb.hidden = C.count < 2;
  vb.textContent = `Lage ${C.idx + 1}/${C.count} ↻`;
  $('egPReset').hidden = !C.custom;
  egWheelRender(C);
  $('egPTypes').hidden = C.types.length < 2;
  $('egPTypes').innerHTML = C.types.map((tp) => `<button type="button" role="radio" data-tp="${tp}" aria-checked="${tp === C.type}">${EG_TYPE_LABELS[tp] || tp}</button>`).join('');
  $('egPNote').hidden = !C.note;
  $('egPNote').textContent = C.note || '';
}

// the events of one bar: [{t (16ths), strum or note}]
function egBar(T, bi) {
  const idx = ((bi % T.ch.length) + T.ch.length) % T.ch.length;
  const S = egSlotInfo(T, idx);
  if (S.custom) {
    const { v } = S;
    if (T.mel) return [{ t: 0, v, st: 'D', len: 5.5, vel: 0.85 }, { t: 6, v, st: 'D', len: 2, vel: 0.72 }, { t: 8, v, st: 'D', len: 3.8, vel: 0.82 }, { t: 12, v, st: 'D', len: 3.8, vel: 0.78 }];
    if (T.arp) {
      const ss = [0, 1, 2, 3, 4, 5].filter((s) => v[s] !== null);
      if (!ss.length) return [];
      return T.arp.map((ix, i) => ({ t: i * 2, s: ss[Math.min(ss.length - 1, ix)], f: v[ss[Math.min(ss.length - 1, ix)]], vel: i === 0 ? 0.85 : 0.62 }));
    }
    const pat = T.last && idx === T.ch.length - 1 ? T.last : T.pat;
    return pat.map((e) => e.st ? { t: e.t, v, st: e.st, vel: e.v, len: e.len, mute: e.mute, top: e.top }
      : { t: e.t, s: e.s, f: e.f == null ? v[e.s] : e.f, vel: e.v, len: e.len, leg: e.leg });
  }
  const [, v] = T.ch[idx];
  if (T.mel) {
    return T.mel[bi % T.mel.length].map(([t, m, l]) => ({ t, v: [null, null, m - 50, null, m - 47, null], st: 'D', len: l * 0.95, vel: 0.85 }));
  }
  if (T.arp) {
    const ss = [0, 1, 2, 3, 4, 5].filter((s) => v[s] !== null);
    return T.arp.map((ix, i) => ({ t: i * 2, s: ss[Math.min(ss.length - 1, ix)], f: v[ss[Math.min(ss.length - 1, ix)]], vel: i === 0 ? 0.85 : 0.62 }));
  }
  const pat = T.last && idx === T.ch.length - 1 ? T.last : T.pat;
  return pat.map((e) => e.st ? { t: e.t, v, st: e.st, vel: e.v, len: e.len, mute: e.mute, top: e.top }
    : { t: e.t, s: e.s, f: e.f == null ? v[e.s] : e.f, vel: e.v, len: e.len, leg: e.leg });
}
function egPlayEv(e, t, sd) {
  const len = e.len ? e.len * sd : 0;
  if (EG.fx.swell.on && !EG.dry && !e.leg) egSwell(t);
  if (e.st) egStrum(e.v, t, e.st, { v: e.vel, len, mute: e.mute, top: e.top });
  else { egNote(e.s, EG_OPEN[e.s] + e.f, t, { v: e.vel, len, leg: e.leg }); EGR.hits.push({ t, ss: [e.s + ':' + e.f] }); }
}

// ---- the loop: four bars, one chord each, drums optional ----
const EGS = { on: false, timer: 0, next: 0, j: 0, sd: 0.2, bar: [], t0: 0 };
const EGR = { hits: [], raf: 0, shownBar: -1, barAt: [] };
async function egStart() {
  if (EGS.on || !audioContext()) return;
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
  stopTone(); metroStop(); if (RH_OK) rhStop(); if (CJ_OK) cjStop();
  egGraph(); egApply(true);
  if (EGS.starting) return;
  EGS.starting = true;
  await Promise.race([egReady(), new Promise((r) => setTimeout(r, 3000))]);
  EGS.starting = false;
  if (EGS.on) return;
  if (EG.drums) { try { loadKit(); } catch (e) {} }
  Object.assign(EGS, { on: true, sd: 60 / EG.bpm / 4, j: 0, next: ctx.currentTime + 0.15 });
  EGS.t0 = EGS.next; EGR.barAt = [];
  if (!Object.keys(egSmp).length) egPrep(egTech());
  egTick(); EGS.timer = setInterval(egTick, 25);
  egCtlSync(); egRaf();
}
function egStop() {
  if (!EGS.on) return;
  EGS.on = false; clearInterval(EGS.timer);
  if (ctx) { const t = ctx.currentTime; for (const v of EGV) if (v) egRelease(v, t); if (EGG) for (const v of EGG.voices) egRelease(v, t); if (EGG) EGG.voices = []; }
  egCtlSync();
  EGR.shownBar = -1; egChordsMark(-1);
}
function egTick() {
  const T = egTech(), ahead = ctx.currentTime + 0.12;
  while (EGS.next < ahead) {
    const j = EGS.j, bi = Math.floor(j / 16), pos = j % 16, t = EGS.next;
    if (pos === 0) { EGS.bar = egBar(T, bi); EGR.barAt.push({ t, bi }); if (EGR.barAt.length > 8) EGR.barAt.shift(); }
    for (const e of EGS.bar) if (Math.floor(e.t) === pos) egPlayEv(e, t + (e.t - pos) * EGS.sd, EGS.sd);
    if (EG.drums && T.id !== 'swell') egDrum(pos, t);
    EGS.j++; EGS.next += EGS.sd;
  }
}
function egDrum(pos, t) {
  if (pos % 2 === 0) drumHit('hat', t, pos % 4 ? 0.22 : 0.3);
  if (pos === 0 || pos === 10) drumHit('kick', t, 0.6);
  if (pos === 4 || pos === 12) drumHit('snare', t, 0.45);
}
// one chord on its own, to hear the tail of delay and reverb
async function egStrike(optBi) {
  if (!audioContext()) return;
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
  egGraph(); egApply(true);
  await Promise.race([egReady(), new Promise((r) => setTimeout(r, 2000))]);
  const T = egTech(), t = ctx.currentTime + 0.03;
  let bi;
  if (Number.isInteger(optBi)) bi = ((optBi % T.ch.length) + T.ch.length) % T.ch.length;
  else if (!EGS.on && Number.isInteger(EGR.editSlot) && EGR.editSlot >= 0) bi = EGR.editSlot % T.ch.length;
  else bi = EGS.on ? 0 : (EGR.strikeBar = ((EGR.strikeBar ?? -1) + 1) % T.ch.length);
  const S = egSlotInfo(T, bi);
  const v = (!S.custom && T.mel) ? [null, null, T.mel[bi][0][1] - 50, null, T.mel[bi][0][1] - 47, null] : S.v;
  if (EG.fx.swell.on && !EG.dry) egSwell(t);
  egStrum(v, t, 'D', { v: 0.8 });
  if (!EGS.on) { egFbRender(bi); egChordsMark(bi); egRaf(); }
}
// prepare the strings of a technique ahead of time, a few per frame (each takes a few ms)
function egPrep(T) {
  const want = new Set();
  T.ch.forEach((_, bi) => { for (const e of egBar(T, bi)) {
    if (e.st) e.v.forEach((f, s) => { if (f !== null) want.add(EG_OPEN[s] + f + (e.mute ? 'm' : 'n')); });
    else want.add(EG_OPEN[e.s] + e.f + (e.leg ? 'h' : 'n'));
  } });
  for (const k of want) { const m = parseInt(k, 10); egBuf(m, k.slice(String(m).length)); }
}

// ---- screen ----
function egRaf() {
  cancelAnimationFrame(EGR.raf);
  const step = () => {
    if (!ctx) return;
    const now = ctx.currentTime - cjLatSafe();
    if (EGS.on) {
      let bi = -1; for (const b of EGR.barAt) if (b.t <= now) bi = b.bi;
      if (bi >= 0 && bi !== EGR.shownBar) {
        EGR.shownBar = bi;
        const idx = bi % egTech().ch.length;
        egFbRender(idx); egChordsMark(idx);
      }
    }
    const lit = new Set();
    EGR.hits = EGR.hits.filter((h) => h.t > now - 1);
    for (const h of EGR.hits) if (h.t <= now && now - h.t < 0.18) h.ss.forEach((k) => lit.add(k));
    for (const d of $('egFb').querySelectorAll('[data-sf]')) d.classList.toggle('hit', lit.has(d.dataset.sf));
    if (EGS.on || EGR.hits.length) EGR.raf = requestAnimationFrame(step);
  };
  EGR.raf = requestAnimationFrame(step);
}
function cjLatSafe() { return ctx ? Math.min(0.25, ctx.outputLatency || ctx.baseLatency || 0.02) : 0; }
const EG_PC = { C: 0, 'C#': 1, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11 };
const EG_NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'B', 'H'];
function egRootPc(name) { const m = /^([A-H])(#?)/.exec(name); return m ? (EG_PC[m[1]] + (m[2] ? 1 : 0)) % 12 : -1; }
// the neck from the player's view in tab order (high e on top), frets 0–15
function egFbRender(bi) {
  const T = egTech(), idx = ((bi % T.ch.length) + T.ch.length) % T.ch.length, ev = egBar(T, idx);
  const S = egSlotInfo(T, idx);
  const label = S.name;
  const root = S.root;
  const pos = new Map();
  for (const e of ev) {
    if (e.st) e.v.forEach((f, s) => { if (f !== null) pos.set(s + ':' + f, { s, f }); });
    else if (e.f !== null && e.f !== undefined) pos.set(e.s + ':' + e.f, { s: e.s, f: e.f });
  }
  // a window of frets around everything the technique plays (stays put while the chords change)
  let lo = 99, hi = 0;
  if (S.custom) {
    for (const { f } of pos.values()) if (f > 0) { lo = Math.min(lo, f); hi = Math.max(hi, f); }
  } else {
    T.ch.forEach((c, i) => { for (const e of egBar(T, i)) { const fs = e.st ? e.v.filter((f) => f !== null) : [e.f]; for (const f of fs) if (f > 0) { lo = Math.min(lo, f); hi = Math.max(hi, f); } } });
  }
  if (hi === 0) { lo = 1; hi = 5; }
  let f0 = Math.max(1, lo - 1), f1 = Math.max(hi + 1, f0 + 6); if (f1 > 15) { f1 = 15; f0 = Math.min(f0, 9); }
  const NF = f1 - f0 + 1, W = 480, H = 168, x0 = f0 === 1 ? 34 : 30, fw = (W - x0 - 8) / NF, y0 = 18, sh = (H - 2 * y0 - 6) / 5;
  const fx = (f) => f === 0 ? x0 - 17 : x0 + (f - f0 + 0.5) * fw, sy = (s) => y0 + (5 - s) * sh;
  let o = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Griffbrett: ${label}">`;
  const mid = y0 + sh * 2.5;
  for (const f of [3, 5, 7, 9, 15]) if (f >= f0 && f <= f1) o += `<circle cx="${x0 + (f - f0 + 0.5) * fw}" cy="${mid}" r="5" fill="var(--tick)"/>`;
  if (12 >= f0 && 12 <= f1) o += `<circle cx="${x0 + (12 - f0 + 0.5) * fw}" cy="${y0 + sh * 1.5}" r="5" fill="var(--tick)"/><circle cx="${x0 + (12 - f0 + 0.5) * fw}" cy="${y0 + sh * 3.5}" r="5" fill="var(--tick)"/>`;
  for (let k = 1; k <= NF; k++) o += `<line x1="${x0 + k * fw}" x2="${x0 + k * fw}" y1="${y0}" y2="${y0 + 5 * sh}" stroke="var(--tick)" stroke-width="2"/>`;
  o += f0 === 1 ? `<line x1="${x0}" x2="${x0}" y1="${y0 - 2}" y2="${y0 + 5 * sh + 2}" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/>`
    : `<line x1="${x0}" x2="${x0}" y1="${y0}" y2="${y0 + 5 * sh}" stroke="var(--tick)" stroke-width="2"/>`;
  for (let s = 0; s < 6; s++) o += `<line x1="${x0 - 26}" x2="${W - 4}" y1="${sy(s)}" y2="${sy(s)}" stroke="var(--muted)" stroke-width="${(1 + (5 - s) * 0.3).toFixed(2)}"/>`;
  for (let f = f0; f <= f1; f++) if ([1, 3, 5, 7, 9, 12, 15].includes(f) || f === f0) o += `<text x="${x0 + (f - f0 + 0.5) * fw}" y="${H - 2}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--muted)">${f}</text>`;
  for (const { s, f } of pos.values()) {
    const m = EG_OPEN[s] + f, isRoot = m % 12 === root, nm = S.custom ? egNoteName(m % 12, S.flats) : EG_NN[m % 12];
    o += `<g class="eg-dot${isRoot ? ' root' : ''}${f === 0 ? ' open' : ''}" data-sf="${s}:${f}"><circle cx="${fx(f)}" cy="${sy(s)}" r="13"/><text x="${fx(f)}" y="${sy(s) + 5}" text-anchor="middle" font-size="${nm.length > 1 ? 12 : 14}" font-weight="800">${nm}</text></g>`;
  }
  $('egFb').innerHTML = o + '</svg>';
}
function egChordsMark(bi) { for (const b of $('egChords').children) b.classList.toggle('cur', +b.dataset.i === bi); }
function egCtlSync() {
  $('egBpm').textContent = EG.bpm;
  const s = $('egStart'); s.classList.toggle('on', EGS.on); s.querySelector('span').textContent = EGS.on ? 'Stopp' : 'Start'; s.querySelector('use').setAttribute('href', EGS.on ? '#i-stop' : '#i-play');
  $('egTDry').setAttribute('aria-pressed', EG.dry ? 'false' : 'true');
  $('egTDrums').setAttribute('aria-pressed', EG.drums ? 'true' : 'false');
  for (const b of $('egPick').children) b.setAttribute('aria-checked', b.dataset.p === EG.pickup ? 'true' : 'false');
  egDelayMs();
}
function egTechRender() {
  const T = egTech();
  $('egTechs').innerHTML = EG_TECH.map((t) => `<button type="button" data-t="${t.id}" class="${t.id === T.id ? 'cur' : ''}">${t.n}</button>`).join('');
  const P = egPre(T.snd);
  const hasCustom = T.ch.some((_, i) => !!egSlotCustom(T, i));
  const keyLbl = hasCustom ? T.ch.map((_, i) => egSlotInfo(T, i).name).join(' · ') : T.key;
  $('egHow').innerHTML = `<b>${T.n}</b><span class="eg-key">${keyLbl}</span><p>${T.how}</p><p class="eg-when"><b>Wann:</b> ${T.when}</p>`
    + `<button type="button" class="eg-snd" data-pre="${T.snd}"><svg aria-hidden="true"><use href="#i-sliders"/></svg>Klang: ${P ? P.n : ''}<svg class="pr-chev" aria-hidden="true"><use href="#i-next"/></svg></button>`;
  $('egChords').innerHTML = T.ch.map((_, i) => {
    const nm = egSlotInfo(T, i).name;
    const exp = Number.isInteger(EGR.editSlot) && EGR.editSlot === i ? 'true' : 'false';
    return `<button type="button" data-i="${i}" aria-expanded="${exp}">${nm}<span class="eg-chv" aria-hidden="true">▾</span></button>`;
  }).join('');
  egPickerRender();
  const cur = $('egTechs').querySelector('.cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  const showBi = EGS.on ? (EGR.shownBar >= 0 ? EGR.shownBar % T.ch.length : 0) : (Number.isInteger(EGR.editSlot) && EGR.editSlot >= 0 ? EGR.editSlot : 0);
  egFbRender(showBi);
  egChordsMark(EGS.on ? (EGR.shownBar >= 0 ? EGR.shownBar % T.ch.length : -1) : (Number.isInteger(EGR.editSlot) && EGR.editSlot >= 0 ? EGR.editSlot : -1));
  $('egArc').innerHTML = EG_ARC.map(([sec, id, txt]) => { const t = EG_TECH.find((x) => x.id === id); return `<button type="button" data-t="${id}" class="${id === T.id ? 'cur' : ''}"><b>${sec}</b><span>${t.n}</span><small>${txt}</small></button>`; }).join('');
}
function egTechSet(id) {
  if (!EG_TECH.some((t) => t.id === id)) return;
  const was = EGS.on; if (was) egStop();
  EGR.editSlot = -1;
  EG.tech = id; const T = egTech(); EG.bpm = T.bpm; egPreApply(T.snd, true); egSave();
  egTechRender(); egCtlSync();
  if (was) egStart();
}
function egPreApply(id, quiet) {
  const P = egPre(id); if (!P) return;
  const fx = JSON.parse(JSON.stringify(EG_BASE));
  for (const p in P.fx) Object.assign(fx[p], P.fx[p]);
  EG.fx = fx; EG.pre = id; EG.dry = false; egSave();
  egApply(false); egPedalsRender(); egPreRender(); egCtlSync();
  if (!quiet && !EGS.on) egStrike();
}
function egPreRender() {
  $('egPres').innerHTML = EG_PRE.map((p) => `<button type="button" data-pre="${p.id}" class="${p.id === EG.pre ? 'cur' : ''}">${p.n}</button>`).join('');
  const P = egPre(EG.pre);
  // the recipe: every pedal that is on, with its knobs as clock positions
  const rows = [];
  for (const pd of EG_PEDALS) {
    const v = EG.fx[pd.id]; if (!pd.fixed && !v.on) continue;
    let ks = pd.k.filter(([k]) => !(pd.id === 'rev' && k === 'shim' && v.shim < 0.02)).map(([k, n]) => `${n} ${egClock(v[k])}`);
    if (pd.id === 'delay') ks.unshift(`${EG_SUBS[v.sub].n} = ${egMs(v.sub, EG.bpm)} ms`);
    if (pd.id === 'mod') ks.unshift(v.type === 'trem' ? 'Tremolo' : 'Chorus');
    if (pd.id === 'mod' && v.type === 'trem') ks = ks.filter((x) => !x.startsWith('Mix'));
    rows.push(`<li><b>${pd.n}</b> ${ks.join(', ')}</li>`);
  }
  $('egRecipe').innerHTML = `<b>${P ? P.n : 'Eigener Klang'}</b>${P ? `<p>${P.what}</p>` : ''}<p class="eg-rh">So stellst du es ein (bei ${EG.bpm} BPM):</p><ul>${rows.join('')}</ul>`;
}
function egPedalsRender() {
  $('egBoard').innerHTML = EG_PEDALS.map((pd) => {
    const v = EG.fx[pd.id], on = pd.fixed || v.on;
    const knobs = pd.k.filter(([k]) => !(pd.id === 'mod' && v.type === 'trem' && k === 'mix')).map(([k, n]) => `<div class="eg-knob" role="slider" tabindex="0" data-p="${pd.id}" data-k="${k}" aria-label="${pd.n} ${n}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v[k] * 100)}" aria-valuetext="${egClock(v[k])}">${egKnobSvg(v[k])}<b>${n}</b><small>${egClock(v[k])}</small></div>`).join('');
    const modes = pd.modes ? `<div class="segs eg-seg" data-p="${pd.id}" role="radiogroup" aria-label="Art">${pd.modes.map(([m, n]) => `<button type="button" role="radio" data-m="${m}" aria-checked="${v.type === m}">${n}</button>`).join('')}</div>` : '';
    const sub = pd.sub ? `<div class="segs eg-seg" data-p="delay" role="radiogroup" aria-label="Notenwert">${Object.entries(EG_SUBS).map(([s, o]) => `<button type="button" role="radio" data-sub="${s}" aria-checked="${v.sub === s}">${o.n}</button>`).join('')}</div>`
      + `<div class="eg-tap"><span><b id="egMs">${egMs(v.sub, EG.bpm)} ms</b><small id="egMsTxt">bei ${EG.bpm} BPM</small></span><button type="button" class="pillbtn" id="egTap">Tempo tippen</button></div>` : '';
    return `<section class="eg-pd${on ? ' on' : ''}" data-p="${pd.id}">`
      + `<header>${pd.fixed ? '<span class="eg-fs fixed" aria-hidden="true"><i></i></span>' : `<button type="button" class="eg-fs" data-p="${pd.id}" aria-pressed="${on}" aria-label="${pd.n} ${on ? 'aus' : 'an'}schalten"><i></i></button>`}<span><b>${pd.n}</b><small>${pd.what}</small></span></header>`
      + modes + `<div class="eg-knobs">${knobs}</div>` + sub
      + `<details class="eg-pt"><summary>So stellst du es ein</summary><div>${pd.tip}</div></details></section>`;
  }).join('');
}
function egKnobSet(el, v) {
  const p = el.dataset.p, k = el.dataset.k;
  v = Math.max(0, Math.min(1, Math.round(v * 200) / 200));
  if (EG.fx[p][k] === v) return;
  EG.fx[p][k] = v; EG.pre = '';
  el.innerHTML = egKnobSvg(v) + `<b>${el.querySelector('b').textContent}</b><small>${egClock(v)}</small>`;
  el.setAttribute('aria-valuenow', Math.round(v * 100)); el.setAttribute('aria-valuetext', egClock(v));
  egApply(false); clearTimeout(EGR.saveT); EGR.saveT = setTimeout(() => { egSave(); egPreRender(); }, 250);
}
function egDelayMs() { const a = $('egMs'), b = $('egMsTxt'); if (a) { a.textContent = egMs(EG.fx.delay.sub, EG.bpm) + ' ms'; b.textContent = 'bei ' + EG.bpm + ' BPM'; } }
function egTempo(bpm) {
  EG.bpm = Math.max(40, Math.min(180, Math.round(bpm)));
  EGS.sd = 60 / EG.bpm / 4; egSave(); egApply(false); egCtlSync(); egPreRender();
}
function egModeSet(m) {
  EG.mode = m; egSave();
  for (const b of $('egMode').children) b.setAttribute('aria-checked', b.dataset.m === m ? 'true' : 'false');
  $('egPlay').hidden = m !== 'play'; $('egSound').hidden = m !== 'sound'; $('egGear').hidden = m !== 'gear';
  $('egFoot').hidden = m === 'gear';
}
function egOpen() { egLoadSmp(); egTechRender(); egPedalsRender(); egPreRender(); egModeSet(EG.mode); egCtlSync(); }

// ---- wiring ----
$('egMode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) egModeSet(b.dataset.m); });
$('egTechs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) egTechSet(b.dataset.t); });
$('egArc').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { egTechSet(b.dataset.t); $('egHow').scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' }); } });
$('egHow').addEventListener('click', (e) => { if (e.target.closest('.eg-snd')) egModeSet('sound'); });
function egSlotMutate(fn, play = false) {
  const T = egTech();
  const slot = Number.isInteger(EGR.editSlot) && EGR.editSlot >= 0 ? EGR.editSlot % T.ch.length : 0;
  EGR.editSlot = slot;
  if (!EG.slots || typeof EG.slots !== 'object') EG.slots = {};
  if (!EG.slots[T.id] || typeof EG.slots[T.id] !== 'object') EG.slots[T.id] = {};
  const cur = egSlotInfo(T, slot);
  const next = { root: cur.root, type: cur.type, v: cur.idx, enh: cur.enh };
  fn(next, cur, T);
  EG.slots[T.id][slot] = next;
  egSave(); egTechRender();
  if (play && !EGS.on) egStrike(slot);
}
$('egChords').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.i;
  if (EGR.editSlot === i) {
    if (!EGS.on) egStrike(i);
    return;
  }
  EGR.editSlot = i;
  egTechRender();
});
$('egPClose').addEventListener('click', () => {
  EGR.editSlot = -1;
  egTechRender();
});
$('egPReset').addEventListener('click', () => {
  const T = egTech(), slot = EGR.editSlot;
  if (!Number.isInteger(slot) || slot < 0) return;
  if (EG.slots && EG.slots[T.id]) {
    delete EG.slots[T.id][slot];
    if (!Object.keys(EG.slots[T.id]).length) delete EG.slots[T.id];
  }
  egSave(); egTechRender();
});
(function egWheelInput() {
  const el = $('egWheel');
  let st = null, inert = 0;
  const angleOf = (e, cx, cy) => Math.atan2(e.clientX - cx, -(e.clientY - cy)) * 180 / Math.PI;
  const tick = () => { try { if (navigator.vibrate) navigator.vibrate(4); } catch (e) {} };
  const settle = (fromHr) => {
    EGW.drag = false;
    el.classList.remove('drag');
    const target = Math.round(EGW.pos);
    EGW.pos = target;
    egWheelApply(true);
    const hr = ((target % 12) + 12) % 12;
    if (hr !== fromHr) {
      egSlotMutate((s, cur) => {
        const isMin = egIsMinorType(cur.type);
        s.root = isMin ? (EG_COF[hr] + 9) % 12 : EG_COF[hr];
        s.v = 0; s.enh = 'auto';
      }, false);
    }
  };
  el.addEventListener('pointerdown', (e) => {
    if (!EGW.built) egWheelBuild();
    cancelAnimationFrame(inert);
    const r = (EGW.svg || el).getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const seg = e.target.closest && e.target.closest('.eg-wseg');
    const startHr = ((Math.round(EGW.pos) % 12) + 12) % 12;
    st = { seg, cx, cy, a: angleOf(e, cx, cy), x: e.clientX, y: e.clientY, moved: false, startHr, last: [[performance.now(), EGW.pos]], segIdx: Math.round(EGW.pos) };
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
  });
  el.addEventListener('pointermove', (e) => {
    if (!st) return;
    if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 7) return;
    if (!st.moved) { st.moved = true; EGW.drag = true; el.classList.add('drag'); egWheelApply(false); }
    const a = angleOf(e, st.cx, st.cy);
    let d = a - st.a;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    st.a = a;
    EGW.pos -= d / 30;
    egWheelApply(false);
    if (Math.round(EGW.pos) !== st.segIdx) { st.segIdx = Math.round(EGW.pos); tick(); }
    st.last.push([performance.now(), EGW.pos]);
    if (st.last.length > 6) st.last.shift();
  });
  const end = () => {
    if (!st) return;
    const s = st; st = null;
    if (!s.moved) {
      el.classList.remove('drag');
      if (s.seg) {
        if (s.seg.classList.contains('cur')) {
          if (!EGS.on) egStrike(EGR.editSlot);
          return;
        }
        egSlotMutate((sl, _cur, T) => {
          const types = egTypesFor(T.id);
          sl.root = +s.seg.dataset.r;
          sl.v = 0; sl.enh = 'auto';
          if (s.seg.dataset.ring === 'min') {
            if (!egIsMinorType(sl.type) && types.includes('min')) sl.type = 'min';
          } else if (egIsMinorType(sl.type) && types.includes('maj')) {
            sl.type = 'maj';
          }
        }, false);
      }
      return;
    }
    const [t0, p0] = s.last[0], [t1, p1] = s.last[s.last.length - 1];
    let v = t1 > t0 ? (p1 - p0) / (t1 - t0) : 0;
    if (reduceMotion || Math.abs(v) < 0.002) { settle(s.startHr); return; }
    let prev = performance.now(), segIdx = Math.round(EGW.pos);
    const step = (now) => {
      const dt = Math.min(40, now - prev); prev = now;
      EGW.pos += v * dt; v *= Math.pow(0.994, dt);
      egWheelApply(false);
      if (Math.round(EGW.pos) !== segIdx) { segIdx = Math.round(EGW.pos); tick(); }
      if (Math.abs(v) > 0.0015) inert = requestAnimationFrame(step);
      else settle(s.startHr);
    };
    inert = requestAnimationFrame(step);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', () => { if (st && st.moved) settle(st.startHr); st = null; });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const fromHr = ((Math.round(EGW.pos) % 12) + 12) % 12;
    EGW.pos = Math.round(EGW.pos) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
    settle(fromHr);
  });
})();
$('egPEnh').addEventListener('click', () => {
  egSlotMutate((s, cur) => { s.enh = cur.flats ? 'sharp' : 'flat'; }, false);
});
$('egPTypes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tp]'); if (!b) return;
  if (b.getAttribute('aria-checked') === 'true') {
    if (!EGS.on) egStrike(EGR.editSlot);
    return;
  }
  egSlotMutate((s) => { s.type = b.dataset.tp; s.v = 0; }, false);
});
$('egPVoice').addEventListener('click', () => {
  egSlotMutate((s, cur) => { if (cur.count >= 2) s.v = (cur.idx + 1) % cur.count; }, false);
});
$('egFromGriffe').addEventListener('click', () => {
  const srcRoot = typeof CH !== 'undefined' && Number.isInteger(CH.root) ? CH.root : 2;
  const srcType = typeof CH !== 'undefined' && CH.type ? CH.type : 'maj';
  egSlotMutate((s, _cur, T) => {
    const types = egTypesFor(T.id);
    s.root = ((srcRoot % 12) + 12) % 12;
    s.type = types.includes(srcType) ? srcType : (types.includes(srcType.startsWith('m') && srcType !== 'maj7' ? 'min' : 'maj') ? (srcType.startsWith('m') && srcType !== 'maj7' ? 'min' : 'maj') : types[0]);
    s.v = 0; s.enh = 'auto';
  }, false);
});
$('egPres').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) egPreApply(b.dataset.pre); });
$('egStart').addEventListener('click', () => (EGS.on ? egStop() : egStart()));
$('egStrike').addEventListener('click', egStrike);
$('egSlower').addEventListener('click', () => egTempo(EG.bpm - 2));
$('egFaster').addEventListener('click', () => egTempo(EG.bpm + 2));
$('egTDry').addEventListener('click', () => { EG.dry = !EG.dry; egSave(); egApply(false); egCtlSync(); });
$('egTDrums').addEventListener('click', () => { EG.drums = !EG.drums; egSave(); egCtlSync(); if (EG.drums && ctx) { try { loadKit(); } catch (e) {} } });
$('egPick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; EG.pickup = b.dataset.p; egSave(); egCtlSync(); egApply(false); if (!EGS.on) egStrike(); });
$('egBoard').addEventListener('click', (e) => {
  const fs = e.target.closest('button.eg-fs');
  if (fs) { const p = fs.dataset.p; EG.fx[p].on = !EG.fx[p].on; EG.pre = ''; if (EG.dry) EG.dry = false; egSave(); egApply(false); egPedalsRender(); egPreRender(); egCtlSync(); return; }
  const sb = e.target.closest('[data-sub]');
  if (sb) { EG.fx.delay.sub = sb.dataset.sub; EG.pre = ''; egSave(); egApply(false); for (const x of sb.parentNode.children) x.setAttribute('aria-checked', x === sb ? 'true' : 'false'); egDelayMs(); egPreRender(); return; }
  const mb = e.target.closest('[data-m]');
  if (mb && mb.closest('.eg-seg')) { EG.fx.mod.type = mb.dataset.m; EG.pre = ''; egSave(); egApply(false); egPedalsRender(); egPreRender(); return; }
  if (e.target.closest('#egTap')) {
    const now = performance.now(), T = EGR.taps = (EGR.taps || []).filter((x) => now - x < 2500); T.push(now);
    if (T.length >= 2) { const d = (T[T.length - 1] - T[0]) / (T.length - 1); if (d > 250 && d < 1500) egTempo(60000 / d); }
  }
});
// knobs: drag up or right to turn up; arrow keys step
let egDrag = null;
$('egBoard').addEventListener('pointerdown', (e) => {
  const k = e.target.closest('.eg-knob'); if (!k) return;
  e.preventDefault(); k.setPointerCapture(e.pointerId);
  egDrag = { k, x: e.clientX, y: e.clientY, v: EG.fx[k.dataset.p][k.dataset.k] };
  k.classList.add('drag');
});
$('egBoard').addEventListener('pointermove', (e) => {
  if (!egDrag) return;
  egKnobSet(egDrag.k, egDrag.v + ((egDrag.y - e.clientY) + (e.clientX - egDrag.x)) / 180);
});
const egDragEnd = () => { if (egDrag) { egDrag.k.classList.remove('drag'); egDrag = null; } };
$('egBoard').addEventListener('pointerup', egDragEnd);
$('egBoard').addEventListener('pointercancel', egDragEnd);
$('egBoard').addEventListener('keydown', (e) => {
  const k = e.target.closest('.eg-knob'); if (!k) return;
  const d = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.25, PageDown: -0.25, Home: -1, End: 1 }[e.key];
  if (d === undefined) return;
  e.preventDefault(); egKnobSet(k, EG.fx[k.dataset.p][k.dataset.k] + d);
});
EG_OK = true;
return { egStop, egOpen };
})()

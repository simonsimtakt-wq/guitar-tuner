'use strict';

// Local calendar days, including across daylight-saving changes.
const Practice = (() => {
  function dateKey(now, offset = 0) {
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + offset)).toISOString().slice(0, 10);
  }
  function validHistory(history) {
    return Array.isArray(history) && history.length <= 28 && history.every(entry =>
      entry && /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && Number.isInteger(entry.minutes) &&
      entry.minutes >= 0 && entry.minutes <= 15);
  }
  function lessonsFor(inst, stage, legacy) {
    if (inst === 'voice') {
      if (legacy || stage === 2) return [['pr:ear', 3], ['pr:sing', 5], ['pr:rhythm', 3], ['songs', 4]];
      return [['pr:sing', 6], ['pr:ear', 3], ['pr:rhythm', 2], ['songs', 4]];
    }
    if (inst === 'rhythm') {   // Rhythmus and Cajón have a plan of their own (LERNPLAN D)
      if (stage === 1) return [['pr:rhythm', 5], ['pr:cajon', 6], ['metro', 4]];
      if (stage === 2) return [['pr:cajon', 6], ['pr:rhythm', 5], ['songs', 4]];
      return [['metro', 3], ['pr:rhythm', 6], ['pr:cajon', 6]];
    }
    if (inst === 'bass') {
      if (stage === 1) return [['tuner-bass', 2], ['pr:bass', 5], ['pr:rhythm', 2], ['pr:ear', 2], ['songs', 4]];
      if (stage === 2) return [['pr:bass', 5], ['metro', 3], ['pr:ear', 3], ['songs', 4]];
      return [['tuner-bass', 2], ['pr:bass', 6], ['metro', 3], ['songs', 4]];
    }
    const guitar = inst === 'guitar';
    if (stage === 1) return [[guitar ? 'chords' : 'piano-inv', 2], ['pr:play', 3],
      ['pr:quiz', 3], ['pr:ear', 3], ['songs', 4]];
    return [[guitar ? 'tuner' : 'piano', 2], ['pr:play', 3], ['pr:strum', 3], ['pr:ear', 3], ['songs', 4]];
  }
  function coach(inst, saved, now) {
    const date = dateKey(now), day = now.toLocaleDateString('de-DE');
    const history = validHistory(saved.history) ? saved.history.filter(e => e.date >= dateKey(now, -27) && e.date < date) : [];
    const completed = history.filter(e => e.minutes === 15).length;
    const stage = completed < 2 ? 0 : completed < 5 ? 1 : 2;
    // Keep an in-progress v131 singing plan and its original durations until midnight.
    const legacy = saved.day === day && (saved.legacy === true || !saved.history?.length);
    const lessons = lessonsFor(inst, stage, legacy);
    const done = saved.day === day && Array.isArray(saved.done) ? saved.done : [];
    const guidance = inst === 'voice'
      ? ['Halte einen bequemen Ton und singe ihn nach.', 'Übe kleine Tonsprünge langsam und mit Pausen.', 'Singe eine ganze Strophe im gleichmäßigen Puls.']
      : inst === 'rhythm'
        ? ['Klopfe Viertel gleichmäßig zum Klick.', 'Spiele Bass und Slap im Wechsel, ohne schneller zu werden.', 'Halte einen Groove zwei Takte lang und zähle Pausen mit.']
      : inst === 'bass'
        ? ['Zupfe langsam im Wechselschlag (Z–M) und dämpfe ungespielte Saiten ab.', 'Spiele die Worship-Box mit sauberem Tonende auf Schlag 4.', 'Halte einen gleichmäßigen Achtel-Puls zusammen mit der Kick-Drum.']
        : ['Spiele zwei Akkorde langsam und sauber.', 'Wechsle die Akkorde alle vier Schläge ohne Pause.', 'Begleite eine Strophe und erhöhe das Tempo erst bei sicheren Wechseln.'];
    function record(ids) {
      const selected = lessons.filter(([id]) => ids.includes(id));
      const minutes = selected.reduce((sum, [, length]) => sum + length, 0);
      return {day, legacy, done: selected.map(([id]) => id), history: [...history, { date, minutes }]};
    }
    const week = history.filter(e => e.date >= dateKey(now, -6));
    return { day, lessons, done, record, stage, goal: guidance[stage],
      previousMinutes: week.reduce((n, e) => n + e.minutes, 0), previousDays: week.filter(e => e.minutes > 0).length };
  }
  // ---- Lektionen (LERNPLAN C). Plan values only: stable id, revision, instrument, goal and ordered steps.
  // The screens translate pattern, hand and voicing into what the app can show and play.
  const LESSONS = [{
    id: 'piano.d-g.01', revision: 1, instrument: 'piano', kind: 'piano',
    title: 'Ruhige Begleitung in D-Dur', goal: 'Acht Takte D und G mit beiden Händen, ein Akkord je Takt.',
    requires: [], meter: [4, 4], pulse: 'quarter', pattern: 'p-whole', chords: ['D', 'G'], barsPerChord: 1,
    startBpm: 52, targetBpm: 80, focus: 2, nextPattern: 'Viertel mit kurzen Wegen', nextGo: 'pr:strum',
    // Fixed for this lesson: the bass follows the left hand, the D stays under the right hand.
    voicing: { D: { left: [50], right: [62, 66, 69] }, G: { left: [55], right: [62, 67, 71] } },
    steps: [
      { id: 'bass', minutes: 2, hand: 'left', title: 'Links: D und G',
        task: 'Schlage links D und G abwechselnd auf Schlag 1 an. Halte jeden Ton vier Schläge.',
        help: 'Höre erst zwei Takte zu. Spiele dann vier Takte mit Klick.',
        success: 'Die Eins kommt ohne zusätzliche Pause.', listenBars: 2, clickBars: 4 },
      { id: 'chords', minutes: 3, hand: 'right', title: 'Rechts: D und G',
        task: 'Greife rechts D–Fis–A, dann D–G–H und zurück. Das D bleibt liegen.',
        help: 'Übe den Griff erst ohne Puls mit „Nächster Schlag“. Spiele dann vier Wechsel mit Klick.',
        success: 'Vier Wechsel im Puls, das D bleibt unten liegen.', listenBars: 2, clickBars: 4 },
      { id: 'together', minutes: 4, hand: 'both', title: 'Beide Hände',
        task: 'Spiele beide Hände im 4/4-Takt, ein Akkord je Takt. Ein Takt wird eingezählt.',
        help: 'Wenn es hakt, übe mit „Nächster Schlag“ nur Schlag 4 und die folgende 1.',
        success: 'Vier Wechsel ohne Unterbrechung.', listenBars: 4, clickBars: 4 },
      { id: 'apply', minutes: 4, hand: 'both', title: 'Acht Takte',
        task: 'Spiele D–G–D–G zweimal hintereinander, also acht Takte.',
        help: 'Eine Runde mit Hörbeispiel, danach eine Runde nur mit Klick.',
        success: 'Acht Takte ohne Hörbeispiel.', listenBars: 8, clickBars: 8, song: true },
      { id: 'review', minutes: 2, hand: 'both', title: 'Unsicherster Wechsel',
        task: 'Wiederhole den Wechsel, der noch am meisten hakt. Schätze dich danach selbst ein.',
        help: 'Langsam ist richtig. Der Wechsel zählt, nicht das Tempo.',
        success: '', listenBars: 2, clickBars: 4, rate: true },
    ],
  },
  // ---- One complete lesson per further instrument (LERNPLAN D). kind 'pulse': bars of cells on a click.
  // cells: one token per cell, '.' rest, '-' keep sounding. quiet: the app stays silent there, mute: no click (count inside).
  {
    id: 'keys.hold-sound.01', revision: 1, instrument: 'keys', plan: 'piano', kind: 'pulse', sound: 'keys',
    title: 'Keys: einen ruhigen Klang halten', goal: 'Gadd9 und Hm7 je einen Takt halten, das A bleibt liegen.',
    meter: [4, 4], startBpm: 60, targetBpm: 72, nextPattern: 'Altar Call mit Pad', nextGo: 'pr:pray',
    tones: { Gadd9: [43, 62, 67, 69], Hm7: [47, 62, 66, 69] },
    steps: [
      { id: 'g', minutes: 2, div: 1, title: 'Gadd9 halten', legend: 'Rechts D–G–A, links G.',
        task: 'Schlage Gadd9 auf der 1 an und halte den Klang vier Schläge. Zähle leise mit.',
        help: 'Höre erst zu. Lass die Hände nach dem Anschlag ruhig liegen.', success: 'Der Klang steht vier Schläge ohne neuen Anschlag.',
        bars: [{ label: 'Gadd9', cells: 'Gadd9 - - -' }], listen: 2, click: 4 },
      { id: 'h', minutes: 2, div: 1, title: 'Hm7 halten', legend: 'Rechts D–Fis–A, links H.',
        task: 'Schlage Hm7 auf der 1 an und halte vier Schläge.',
        help: 'Vergleiche mit Gadd9: Nur das G wandert zum Fis, links geht G zum H.', success: 'Der Klang steht vier Schläge.',
        bars: [{ label: 'Hm7', cells: 'Hm7 - - -' }], listen: 2, click: 4 },
      { id: 'change', minutes: 4, div: 1, title: 'Wechsel: das A bleibt liegen', legend: 'Gadd9 → Hm7: A bleibt, G geht zum Fis.',
        task: 'Wechsle auf jeder 1 zwischen Gadd9 und Hm7. Der Finger auf dem A bleibt unten.',
        help: 'Bereite den Wechsel auf der 4 vor. Bewege nur den Finger vom G zum Fis und die linke Hand.', success: 'Vier Wechsel auf der 1.',
        bars: [{ label: 'Gadd9', cells: 'Gadd9 - - -' }, { label: 'Hm7', cells: 'Hm7 - - -' }], listen: 2, click: 2 },
      { id: 'review', minutes: 2, div: 1, title: 'Vier Takte ohne Hörbeispiel', legend: 'Gadd9 → Hm7: A bleibt, G geht zum Fis.',
        task: 'Spiele Gadd9–Hm7–Gadd9–Hm7 nur mit Klick. Schätze dich danach selbst ein.',
        help: 'Ruhig bleiben. Ein Anschlag je Takt genügt.', success: 'Der Wechsel kommt auf der 1, das A klingt durch.',
        bars: [{ label: 'Gadd9', cells: 'Gadd9 - - -' }, { label: 'Hm7', cells: 'Hm7 - - -' }], listen: 1, click: 2, rate: true },
    ],
  }, {
    id: 'guitar.mute-quarters.01', revision: 1, instrument: 'guitar', kind: 'pulse', sound: 'guitar',
    title: 'Gitarre: Abschläge auf Viertel', goal: 'Vier ruhige Abschläge je Takt, erst gedämpft, dann mit D und G.',
    meter: [4, 4], startBpm: 60, targetBpm: 80, nextPattern: 'Schlagmuster mit Achteln', nextGo: 'pr:strum',
    steps: [
      { id: 'mute', minutes: 2, div: 1, title: 'Gedämpfte Abschläge', legend: '✕ = gedämpfter Abschlag',
        task: 'Lege die Greifhand locker über alle Saiten. Schlage auf jede Zählzeit einmal nach unten.',
        help: 'Der Arm schwingt gleichmäßig weiter. Zähle laut 1, 2, 3, 4.', success: 'Vier Takte, jeder Schlag auf dem Klick.',
        bars: [{ label: 'gedämpft', cells: 'x x x x' }], listen: 2, click: 4 },
      { id: 'd', minutes: 3, div: 1, title: 'D-Dur: vier Abschläge', legend: '↓ = Abschlag',
        task: 'Greife D-Dur. Schlage auf jede Zählzeit einmal nach unten.',
        help: 'Bei D-Dur nur die oberen vier Saiten anschlagen. Schnarrt ein Ton, rücke den Finger näher an den Bund.', success: 'Vier Takte ohne Unterbrechung.',
        bars: [{ label: 'D', chord: [2, 'maj'], cells: '↓ ↓ ↓ ↓' }], listen: 2, click: 4 },
      { id: 'change', minutes: 4, div: 1, title: 'D und G im Wechsel', legend: '↓ = Abschlag',
        task: 'Spiele einen Takt D und einen Takt G im Wechsel. Der Wechsel beginnt nach dem Schlag auf der 4.',
        help: 'Die Schlaghand läuft weiter, auch wenn der Griff noch nicht ganz steht. Übe langsam.', success: 'Vier Wechsel, die 1 kommt ohne Pause.',
        bars: [{ label: 'D', chord: [2, 'maj'], cells: '↓ ↓ ↓ ↓' }, { label: 'G', chord: [7, 'maj'], cells: '↓ ↓ ↓ ↓' }], listen: 2, click: 2 },
      { id: 'review', minutes: 2, div: 1, title: 'Vier Takte nur mit Klick', legend: '↓ = Abschlag',
        task: 'Spiele D–G–D–G ohne Hörbeispiel. Schätze dich danach selbst ein.',
        help: 'Langsam ist richtig. Der gleichmäßige Arm zählt.', success: 'Vier Takte, kein Schlag fehlt beim Wechsel.',
        bars: [{ label: 'D', chord: [2, 'maj'], cells: '↓ ↓ ↓ ↓' }, { label: 'G', chord: [7, 'maj'], cells: '↓ ↓ ↓ ↓' }], listen: 1, click: 2, rate: true },
    ],
  }, {
    id: 'bass.roots-d-g.01', revision: 1, instrument: 'bass', kind: 'pulse', sound: 'bass',
    title: 'Bass: D und G als Grundtöne', goal: 'Die Grundtöne D und G auf der 1, alle anderen Saiten bleiben still.',
    meter: [4, 4], startBpm: 60, targetBpm: 80, nextPattern: 'Viertel mit bewusstem Tonende', nextGo: 'pr:bass',
    tones: { D: [38], G: [31] },
    steps: [
      { id: 'd', minutes: 2, div: 1, title: 'D halten', legend: 'D: A-Saite, 5. Bund.',
        task: 'Zupfe das D auf der 1 und lass es vier Schläge klingen.',
        help: 'Der Daumen ruht auf der tiefsten Saite. Die freien Finger der Greifhand liegen locker auf den übrigen Saiten.', success: 'Nur das D klingt, vier Schläge lang.',
        bars: [{ label: 'D', cells: 'D - - -' }], listen: 2, click: 4 },
      { id: 'g', minutes: 2, div: 1, title: 'G halten', legend: 'G: E-Saite, 3. Bund.',
        task: 'Zupfe das G auf der 1 und lass es vier Schläge klingen.',
        help: 'Beim Fünfsaiter bleibt die H-Saite unter dem Daumen stumm.', success: 'Nur das G klingt, vier Schläge lang.',
        bars: [{ label: 'G', cells: 'G - - -' }], listen: 2, click: 4 },
      { id: 'change', minutes: 4, div: 1, title: 'D und G im Wechsel', legend: 'D: A-Saite, 5. Bund · G: E-Saite, 3. Bund.',
        task: 'Spiele einen Takt D und einen Takt G. Beende den alten Ton erst kurz vor der neuen 1.',
        help: 'Dämpfe die verlassene Saite mit dem Zupffinger oder der Greifhand ab.', success: 'Vier Wechsel, jeder Ton beginnt auf der 1.',
        bars: [{ label: 'D', cells: 'D - - -' }, { label: 'G', cells: 'G - - -' }], listen: 2, click: 2 },
      { id: 'review', minutes: 2, div: 1, title: 'Vier Takte nur mit Klick', legend: 'D: A-Saite, 5. Bund · G: E-Saite, 3. Bund.',
        task: 'Spiele D–G–D–G ohne Hörbeispiel. Schätze dich danach selbst ein.',
        help: 'Höre auf das Tonende: Klingt eine andere Saite mit?', success: 'Jeder Grundton beginnt auf der 1, keine andere Saite klingt mit.',
        bars: [{ label: 'D', cells: 'D - - -' }, { label: 'G', cells: 'G - - -' }], listen: 1, click: 2, rate: true },
    ],
  }, {
    id: 'rhythm.quarters.01', revision: 1, instrument: 'rhythm', kind: 'pulse', sound: 'clap',
    title: 'Rhythmus: Viertel mit Klick', goal: 'Viertel gleichmäßig klopfen und einen Takt ohne Klick weiterzählen.',
    meter: [4, 4], startBpm: 60, targetBpm: 80, nextPattern: 'Achtel und Viertelpausen', nextGo: 'pr:rhythm',
    steps: [
      { id: 'quarters', minutes: 2, div: 1, title: 'Viertel klopfen', legend: '● = klopfen oder klatschen',
        task: 'Klopfe auf jede Zählzeit. Zähle laut 1, 2, 3, 4.',
        help: 'Höre erst zwei Takte zu. Dein Schlag soll mit dem Klick verschmelzen.', success: 'Vier Takte, dein Schlag liegt auf dem Klick.',
        bars: [{ label: '', cells: 'x x x x' }], listen: 2, click: 4 },
      { id: 'rest', minutes: 3, div: 1, title: 'Pause auf der Vier', legend: '● = klopfen · leer = Pause',
        task: 'Klopfe auf 1, 2 und 3. Auf der 4 bleibt die Hand in der Luft, du zählst weiter.',
        help: 'Sprich die 4 leise mit. Die Pause ist so lang wie ein Schlag.', success: 'Vier Takte, die 1 kommt nach der Pause pünktlich.',
        bars: [{ label: '', cells: 'x x x .' }], listen: 2, click: 4 },
      { id: 'inner', minutes: 4, div: 1, title: 'Ein Takt ohne Klick', legend: 'Im dritten Takt schweigt der Klick.',
        task: 'Klopfe drei Takte durch. Im dritten Takt hörst du keinen Klick und zählst innerlich weiter.',
        help: 'Bewege den Fuß oder den Oberkörper im Puls mit.', success: 'Nach dem stillen Takt triffst du die nächste 1.',
        bars: [{ label: 'mit Klick', cells: 'x x x x' }, { label: 'mit Klick', cells: 'x x x x' }, { label: 'ohne Klick', cells: 'x x x x', mute: true }], listen: 1, click: 3 },
      { id: 'review', minutes: 2, div: 1, title: 'Noch einmal ohne Klick', legend: 'Im dritten Takt schweigt der Klick.',
        task: 'Wiederhole die drei Takte dreimal. Schätze dich danach selbst ein.',
        help: 'Wenn du zu früh bist, zähle langsamer und atme aus.', success: 'Nach dem stillen Takt triffst du die nächste 1 zusammen mit dem Klick.',
        bars: [{ label: 'mit Klick', cells: 'x x x x' }, { label: 'mit Klick', cells: 'x x x x' }, { label: 'ohne Klick', cells: 'x x x x', mute: true }], listen: 1, click: 3, rate: true },
    ],
  }, {
    id: 'cajon.bass-slap.01', revision: 1, instrument: 'cajon', plan: 'rhythm', kind: 'pulse', sound: 'cajon',
    title: 'Cajón: Bass und Slap', goal: 'Bass und Slap einzeln sauber anschlagen, dann im Wechsel.',
    meter: [4, 4], startBpm: 60, targetBpm: 80, nextPattern: 'Grooves mit Achteln', nextGo: 'pr:cajon',
    steps: [
      { id: 'bass', minutes: 2, div: 1, title: 'Bass', legend: 'B = Bass, flache Hand etwa eine Handbreit unter der Kante',
        task: 'Schlage auf jede Zählzeit einen Bass. Die Hand federt sofort zurück.',
        help: 'Wechsle die Hände ab: rechts, links, rechts, links.', success: 'Vier Takte, jeder Bass klingt tief und rund.',
        bars: [{ label: '', cells: 'B B B B' }], listen: 2, click: 4 },
      { id: 'slap', minutes: 2, div: 1, title: 'Slap', legend: 'S = Slap, Finger an der oberen Kante',
        task: 'Schlage auf jede Zählzeit einen Slap mit den Fingern an der oberen Kante.',
        help: 'Lockeres Handgelenk. Der Slap ist hell und kurz.', success: 'Vier Takte, jeder Slap klingt hell.',
        bars: [{ label: '', cells: 'S S S S' }], listen: 2, click: 4 },
      { id: 'change', minutes: 4, div: 1, title: 'Bass und Slap im Wechsel', legend: 'B = Bass · S = Slap',
        task: 'Spiele Bass auf 1 und 3, Slap auf 2 und 4.',
        help: 'Sprich mit: „Bass, Slap, Bass, Slap“.', success: 'Vier Takte, Bass und Slap klingen deutlich verschieden.',
        bars: [{ label: '', cells: 'B S B S' }], listen: 2, click: 4 },
      { id: 'review', minutes: 2, div: 1, title: 'Vier Takte nur mit Klick', legend: 'B = Bass · S = Slap',
        task: 'Spiele vier Takte Bass und Slap ohne Hörbeispiel. Schätze dich danach selbst ein.',
        help: 'Bleib leise. Gleichmäßig ist wichtiger als laut.', success: 'Vier Takte, Bass und Slap klingen verschieden und liegen auf dem Klick.',
        bars: [{ label: '', cells: 'B S B S' }], listen: 1, click: 4, rate: true },
    ],
  }, {
    id: 'voice.comfort-tone.01', revision: 1, instrument: 'voice', kind: 'pulse', sound: 'voice',
    title: 'Gesang: einen bequemen Ton nachsingen', goal: 'Einen Ton hören, nachsingen und vier Schläge halten.',
    meter: [4, 4], startBpm: 60, targetBpm: 60, nextPattern: 'Töne treffen', nextGo: 'pr:sing',
    tones: { T: [0] },   // relative to the comfortable tone, which the singer may move
    steps: [
      { id: 'hum', minutes: 2, div: 1, title: 'Hören und summen', legend: 'Erster Takt: zuhören. Zweiter Takt: du.',
        task: 'Höre den Ton einen Takt lang. Summe ihn im nächsten Takt nach.',
        help: 'Ist der Ton unbequem, stelle ihn mit „tiefer“ oder „höher“ um. Lockerer Kiefer, ruhig atmen.', success: 'Dein Summen verschmilzt beim Vergleich mit dem Ton.',
        bars: [{ label: 'hören', cells: 'T - - -' }, { label: 'summen', cells: 'T - - -', quiet: true }], listen: 2, click: 2 },
      { id: 'la', minutes: 3, div: 1, title: 'Auf „la“ halten', legend: 'Erster Takt: zuhören. Zweiter Takt: du.',
        task: 'Singe den Ton auf „la“ und halte ihn vier Schläge.',
        help: 'Atme im Hörtakt ein. Beginne leise und ohne Druck.', success: 'Der Ton bleibt vier Schläge ruhig.',
        bars: [{ label: 'hören', cells: 'T - - -' }, { label: 'singen', cells: 'T - - -', quiet: true }], listen: 2, click: 2 },
      { id: 'twice', minutes: 3, div: 1, title: 'Zweimal ansetzen', legend: 'Erster Takt: zuhören. Zweiter Takt: du.',
        task: 'Setze den Ton im zweiten Takt auf 1 und auf 3 neu an.',
        help: 'Zwischen den Tönen kurz lösen, nicht nach Luft schnappen.', success: 'Beide Einsätze treffen dieselbe Tonhöhe.',
        bars: [{ label: 'hören', cells: 'T - T -' }, { label: 'singen', cells: 'T - T -', quiet: true }], listen: 2, click: 2 },
      { id: 'review', minutes: 2, div: 1, title: 'Einmal hören, dann allein', legend: 'Ein Takt Ton, drei Takte du.',
        task: 'Höre den Ton einmal. Singe ihn danach drei Takte lang allein. Schätze dich danach selbst ein.',
        help: 'Prüfe am Ende mit dem Hörbeispiel, ob du noch auf dem Ton bist.', success: 'Du triffst den Ton nach einmaligem Hören und hältst ihn vier Schläge.',
        bars: [{ label: 'hören', cells: 'T - - -' }, { label: 'singen', cells: 'T - - -', quiet: true }, { label: 'singen', cells: 'T - - -', quiet: true }, { label: 'singen', cells: 'T - - -', quiet: true }], listen: 1, click: 1, rate: true },
    ],
  }];
  const lesson = (id) => LESSONS.find((l) => l.id === id) || null;
  // the lessons shown in the day's plan of an instrument (Keys sits beside Klavier, Cajón beside Rhythmus)
  const lessonsOf = (inst) => LESSONS.filter((l) => (l.plan || l.instrument) === inst);
  const HAND_WORD = { left: 'Links', right: 'Rechts', both: 'Beide Hände' };

  // ---- Lernstand: one versioned key per instrument, practice.skills.v1.<instrument>.
  // Only stable ids, state, tempo, aids, the source of the rating, the last attempts and the next date. No audio.
  const SKILL_KEY = 'practice.skills.v1.', RATINGS = ['unsure', 'help', 'solo'], MAX_ATTEMPTS = 20;
  const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  function skillBlank(l) {
    return { rev: l.revision, step: 0, bpm: l.startBpm, level: '', source: 'self', aids: { demo: true, click: true }, voices: 'full',
      passes: 0, reviews: 0, next: '', offer: '', pattern: '', skip: '', sec: 0, attempts: [], resume: null };
  }
  function validSkillItem(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return false;
    if (!int(x.rev, 1, 999) || !int(x.step, 0, 30) || !int(x.bpm, 20, 300) || !int(x.sec, 0, 9e6)) return false;
    if (x.level !== '' && !RATINGS.includes(x.level)) return false;
    if (x.source !== 'self' && x.source !== 'midi' && x.source !== 'mic') return false;
    if (!x.aids || typeof x.aids.demo !== 'boolean' || typeof x.aids.click !== 'boolean') return false;
    if (x.voices !== 'full' && x.voices !== 'single') return false;
    if (!int(x.passes, 0, 999) || !int(x.reviews, 0, 999)) return false;
    if (![x.next, x.skip].every((d) => d === '' || isDate(d)) || (x.offer !== '' && x.offer !== 'choose')) return false;
    if (typeof x.pattern !== 'string' || x.pattern.length > 24) return false;
    if (!Array.isArray(x.attempts) || x.attempts.length > MAX_ATTEMPTS) return false;
    if (!x.attempts.every((a) => a && isDate(a.date) && Number.isFinite(a.t) && int(a.step, 0, 30) &&
      RATINGS.includes(a.rating) && int(a.bpm, 20, 300) && int(a.sec, 0, 86400))) return false;
    const r = x.resume;
    return r === null || (!!r && typeof r === 'object' && int(r.step, 0, 30) && int(r.beat, 0, 999) &&
      ['left', 'right', 'both'].includes(r.hand) && int(r.bpm, 20, 300) && isDate(r.date));
  }
  function validSkills(data) {
    return !!data && typeof data === 'object' && !Array.isArray(data) && data.v === 1 &&
      !!data.items && typeof data.items === 'object' && !Array.isArray(data.items) && Object.keys(data.items).length <= 40 &&
      Object.entries(data.items).every(([id, item]) => /^[a-z0-9][a-z0-9.-]{2,39}$/.test(id) && validSkillItem(item));
  }
  // A damaged or foreign record never stops the plan: broken entries are dropped, the sound ones stay.
  const SKILL_ID = /^[a-z0-9][a-z0-9.-]{2,39}$/;
  function skillsRead(raw) {
    try {
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (validSkills(data)) return data;
      if (data && data.v === 1 && data.items && typeof data.items === 'object' && !Array.isArray(data.items)) {
        const items = {};
        for (const [id, item] of Object.entries(data.items).slice(0, 40)) if (SKILL_ID.test(id) && validSkillItem(item)) items[id] = item;
        return { v: 1, items };
      }
    } catch (e) {}
    return { v: 1, items: {} };
  }
  // Written by a newer app (other format, or a later revision of this lesson): readable as "new", never overwritten.
  function skillsNewer(raw, l) {
    try {
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!data || typeof data !== 'object') return false;
      if (Number.isInteger(data.v) && data.v > 1) return true;
      const x = l && data.items && data.items[l.id];
      return !!x && Number.isInteger(x.rev) && x.rev > l.revision;
    } catch (e) { return false; }
  }
  // An older revision of a lesson starts fresh: its steps may no longer match.
  function skillItem(state, l) {
    const x = state.items[l.id];
    return x && x.rev === l.revision ? x : skillBlank(l);
  }
  // Starting values for the trial (LERNPLAN D), all in one place.
  const REVIEW_DAYS = [1, 3, 7], PAUSE_DAYS = 14, BPM_STEP = 4;
  const slowFloor = (l) => Math.max(40, l.startBpm - 12);   // below this, isolate the movement instead of slowing down
  const clampBpm = (n) => Math.max(20, Math.min(300, Math.round(n)));
  const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const deDate = (d) => d.slice(8) + '.' + d.slice(5, 7) + '.';
  // Where the lesson opens next. kind: start | resume | return | offer | review | wait | again.
  function skillEntry(item, l, now) {
    const r = item.resume, steps = l.steps, n = steps.length, today = dateKey(now || new Date());
    const base = { step: 0, beat: 0, hand: steps[0].hand || 'both', bpm: item.bpm, demo: item.aids.demo, voices: item.voices,
      due: false, skipped: item.skip === today };
    if (r && steps[r.step]) {
      const hand = steps[r.step].hand;
      return { ...base, kind: 'resume', due: true, step: r.step, beat: r.beat, hand: hand || 'both', bpm: r.bpm,
        text: `Weiter bei Schritt ${r.step + 1} von ${n}` + (hand ? ` · ${HAND_WORD[hand]}` : '') + ` · ${r.bpm} BPM` + (r.beat ? ` · Anschlag ${r.beat + 1}` : '') };
    }
    const last = item.attempts[item.attempts.length - 1];
    if (!last) return { ...base, kind: 'start', text: `${n} Schritte · ${steps.reduce((m, s) => m + s.minutes, 0)} Min. Planzeit · ${item.bpm} BPM` };
    const idle = daysBetween(last.date, today), focus = Math.min(n - 1, l.focus ?? 2);
    if (idle >= PAUSE_DAYS) {
      const bpm = Math.max(Math.min(item.bpm, slowFloor(l)), item.bpm - BPM_STEP);
      return { ...base, kind: 'return', due: true, bpm, demo: true, text: `Wiedereinstieg nach ${idle} Tagen Pause · ${bpm} BPM · mit Hörbeispiel` };
    }
    if (item.offer === 'choose') return { ...base, kind: 'offer', due: true, step: focus,
      text: 'Zweimal selbstständig gespielt. Wähle: 4 BPM schneller oder ein neues Muster.' };
    if (item.level === 'solo') {
      if (item.next && today >= item.next) return { ...base, kind: 'review', due: true, step: n - 1,
        text: `Kurze Wiederholung fällig (${['nach 1 Tag', 'nach 3 Tagen', 'nach 7 Tagen'][Math.min(2, item.reviews)]}) · ${item.bpm} BPM` };
      if (item.next) return { ...base, kind: 'wait', text: `Selbstständig gespielt. Nächste kurze Wiederholung am ${deDate(item.next)}` };
      return { ...base, kind: 'again', text: `Selbstständig gespielt, die Wiederholungen nach 1, 3 und 7 Tagen sind geschafft · ${item.bpm} BPM` };
    }
    if (item.level === 'unsure') return { ...base, kind: 'again', due: true, step: item.voices === 'single' ? 0 : focus,
      text: (item.voices === 'single' ? 'Noch einmal mit weniger auf einmal' : 'Noch einmal derselbe Wechsel') + ` · ${item.bpm} BPM` };
    return { ...base, kind: 'again', due: true, step: focus,
      text: `Gleiches Tempo ${item.bpm} BPM · ${item.aids.demo ? 'mit' : 'ohne'} Hörbeispiel, mit Klick` };
  }
  function skillResume(item, l, at, now) {
    return { ...item, rev: l.revision, step: Math.max(item.step, at.step), sec: item.sec + (at.sec || 0),
      resume: { step: at.step, beat: Math.max(0, Math.min(999, at.beat | 0)), hand: l.steps[at.step].hand || 'both', bpm: clampBpm(at.bpm), date: dateKey(now) } };
  }
  // The rating is the player's own. It closes the run and changes exactly one thing for the next one.
  // Nothing rises by itself: after two independent passes the player is asked (offer), see skillChoose.
  function skillAssess(item, l, rating, now, at) {
    if (!RATINGS.includes(rating)) return item;
    const today = dateKey(now), bpm = clampBpm(at.bpm);
    const attempt = { date: today, t: now.getTime(), step: at.step, rating, bpm, sec: Math.min(86400, Math.max(0, at.sec | 0)) };
    const next = { ...item, rev: l.revision, step: 0, bpm, level: rating, source: 'self', sec: item.sec + (at.add || 0), skip: '',
      attempts: [...item.attempts, attempt].slice(-MAX_ATTEMPTS), resume: null };
    if (rating === 'unsure') {
      // 4 BPM slower. At a very slow tempo the tempo stays and the task gets fewer voices instead.
      if (bpm - BPM_STEP >= slowFloor(l)) next.bpm = bpm - BPM_STEP; else next.voices = 'single';
      next.passes = 0; next.reviews = 0; next.next = ''; next.offer = '';
    } else if (rating === 'help') {
      // the tempo stays, exactly one aid goes: the demo. The click stays for now.
      if (item.aids.demo) next.aids = { ...item.aids, demo: false };
      next.passes = 0; next.next = ''; next.offer = '';
    } else if (item.voices === 'single') {
      next.voices = 'full'; next.passes = 0;   // first back to the whole task
    } else {
      next.passes = Math.min(999, item.passes + 1);
      if (item.next === '') { if (item.reviews < REVIEW_DAYS.length) next.next = dateKey(now, REVIEW_DAYS[item.reviews]); }
      else if (today >= item.next) {
        next.reviews = Math.min(REVIEW_DAYS.length, item.reviews + 1);
        next.next = next.reviews < REVIEW_DAYS.length ? dateKey(now, REVIEW_DAYS[next.reviews]) : '';
      }
      if (next.passes >= 2 && item.pattern === '') next.offer = 'choose';
    }
    return next;
  }
  // The answer to the offer: faster | pattern | keep. Only this raises the tempo.
  function skillChoose(item, l, choice) {
    if (item.offer !== 'choose') return item;
    const next = { ...item, offer: '', passes: 0 };
    if (choice === 'faster') next.bpm = clampBpm(item.bpm + BPM_STEP);
    else if (choice === 'pattern') next.pattern = 'next';
    return next;
  }
  const skillSkip = (item, now) => ({ ...item, skip: dateKey(now) });
  // Active lesson seconds of one local day, one key for all plans: practice.active.v1 = { date, sec: { <plan>: n } }.
  // Fed with the growth of the lesson's sec at each write, so every active second counts once.
  const ACTIVE_KEY = 'practice.active.v1';
  function activeRead(raw, now) {
    try {
      const d = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (d && d.date === dateKey(now) && d.sec && typeof d.sec === 'object' && !Array.isArray(d.sec)) {
        const sec = {};
        for (const [k, v] of Object.entries(d.sec)) if (/^[a-z]{2,12}$/.test(k) && int(v, 0, 86400)) sec[k] = v;
        return { date: d.date, sec };
      }
    } catch (e) {}
    return { date: dateKey(now), sec: {} };
  }
  function activeAdd(raw, plan, add, now) {
    const d = activeRead(raw, now);
    d.sec[plan] = Math.min(86400, (d.sec[plan] || 0) + Math.max(0, Math.min(86400, add | 0)));
    return d;
  }
  // Without a day record (data from before it): the rated runs of today, a lower bound.
  function skillToday(item, now) {
    const today = dateKey(now);
    return item.attempts.filter((a) => a.date === today).reduce((n, a) => n + a.sec, 0);
  }
  // Rated today and nothing left open: finished for today.
  function skillDoneToday(item, now) {
    const last = item.attempts[item.attempts.length - 1];
    return !item.resume && !!last && last.date === dateKey(now);
  }
  // Mein Start: the day of one plan (Tagesplan instrument). itemOf(lesson) reads the stored state.
  // Ticked plan minutes and active lesson time are separate sources: the day goal counts the larger one, never the sum.
  const GOAL_MIN = 15;
  function learnDay(inst, saved, itemOf, now, activeRaw) {
    const plan = coach(inst, saved, now);
    const ticked = plan.record(plan.done).history[plan.record(plan.done).history.length - 1].minutes;
    const rows = lessonsOf(inst).map((l) => {
      const item = itemOf(l), entry = skillEntry(item, l, now);
      return { lesson: l, item, entry, done: skillDoneToday(item, now), sec: skillToday(item, now) };
    });
    const logged = activeRead(activeRaw, now).sec[inst];
    const activeSec = Number.isInteger(logged) ? logged : rows.reduce((n, r) => n + r.sec, 0), activeMin = Math.floor(activeSec / 60);
    const open = rows.filter((r) => !r.entry.skipped && !r.done);
    const rank = { resume: 0, review: 1, return: 1, offer: 2, again: 2 };
    const going = open.filter((r) => r.entry.due && r.entry.kind in rank).sort((a, b) => rank[a.entry.kind] - rank[b.entry.kind]);
    const fresh = open.find((r) => r.entry.kind === 'start');
    const primary = going[0] ? { ...going[0], mode: 'continue' } : fresh ? { ...fresh, mode: 'start' } : null;
    const due = open.filter((r) => r.entry.kind === 'review' || r.entry.kind === 'return');
    return { goal: GOAL_MIN, ticked, activeSec, activeMin, counted: Math.min(GOAL_MIN, Math.max(ticked, activeMin)),
      stage: plan.stage, rows, due, primary, skipped: rows.filter((r) => r.entry.skipped), done: rows.filter((r) => r.done) };
  }

  // Accept a note only after a sustained, stable pitch. A brief octave error cannot expand the range.
  function capture() {
    let candidate = null, since = 0, last = -Infinity;
    const notes = new Set();
    return (pitch, time) => {
      const note = Number.isFinite(pitch) ? Math.round(pitch) : null;
      if (note !== candidate || time - last > 150) { candidate = note; since = time; }
      last = time;
      if (note !== null && note >= 24 && note <= 96 && time - since >= 400) notes.add(note);
      return { note, count: notes.size, low: Math.min(...notes), high: Math.max(...notes) };
    };
  }
  return { coach, dateKey, validHistory, capture, LESSONS, lesson, lessonsOf, HAND_WORD, SKILL_KEY, RATINGS,
    skillBlank, validSkills, skillsRead, skillsNewer, skillItem, skillEntry, skillResume, skillAssess, skillChoose, skillSkip,
    skillToday, skillDoneToday, learnDay, ACTIVE_KEY, activeRead, activeAdd };
})();

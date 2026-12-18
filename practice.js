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
    startBpm: 52, targetBpm: 80,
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
  }];
  const lesson = (id) => LESSONS.find((l) => l.id === id) || null;
  const lessonsOf = (inst) => LESSONS.filter((l) => l.instrument === inst);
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
  // A damaged or foreign record never stops the plan: it reads as empty.
  function skillsRead(raw) {
    try { const data = typeof raw === 'string' ? JSON.parse(raw) : raw; if (validSkills(data)) return data; } catch (e) {}
    return { v: 1, items: {} };
  }
  function skillItem(state, l) {
    const x = state.items[l.id];
    return x && x.rev === l.revision ? x : skillBlank(l);
  }
  // Where the lesson opens next: an unfinished run continues at its step, beat, hand and tempo.
  function skillEntry(item, l) {
    const r = item.resume, steps = l.steps;
    if (r && steps[r.step]) return { kind: 'resume', step: r.step, beat: r.beat, hand: steps[r.step].hand, bpm: r.bpm,
      text: `Weiter bei Schritt ${r.step + 1} von ${steps.length} · ${HAND_WORD[steps[r.step].hand]} · ${r.bpm} BPM` + (r.beat ? ` · Anschlag ${r.beat + 1}` : '') };
    return { kind: item.attempts.length ? 'again' : 'start', step: 0, beat: 0, hand: steps[0].hand, bpm: item.bpm,
      text: `${steps.length} Schritte · ${steps.reduce((n, s) => n + s.minutes, 0)} Min. Planzeit · ${item.bpm} BPM` };
  }
  function skillResume(item, l, at, now) {
    return { ...item, rev: l.revision, step: Math.max(item.step, at.step), sec: item.sec + (at.sec || 0),
      resume: { step: at.step, beat: Math.max(0, Math.min(999, at.beat | 0)), hand: l.steps[at.step].hand, bpm: at.bpm, date: dateKey(now) } };
  }
  // The rating is the player's own. It closes the run, the next one starts at the first step again.
  function skillAssess(item, l, rating, now, at) {
    if (!RATINGS.includes(rating)) return item;
    const attempt = { date: dateKey(now), t: now.getTime(), step: at.step, rating, bpm: at.bpm, sec: Math.min(86400, at.sec | 0) };
    return { ...item, rev: l.revision, step: 0, level: rating, source: 'self', sec: item.sec + (at.add || 0),
      attempts: [...item.attempts, attempt].slice(-MAX_ATTEMPTS), resume: null };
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
    skillBlank, validSkills, skillsRead, skillItem, skillEntry, skillResume, skillAssess };
})();

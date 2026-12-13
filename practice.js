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
      return [['tuner-voice', 2], ['pr:ear', 2], ['pr:sing', 5], ['pr:rhythm', 2], ['songs', 4]];
    }
    if (inst === 'bass') {
      if (stage === 1) return [['tuner-bass', 2], ['pr:bass', 5], ['pr:rhythm', 2], ['pr:ear', 2], ['songs', 4]];
      if (stage === 2) return [['pr:bass', 5], ['pr:metro', 3], ['pr:ear', 3], ['songs', 4]];
      return [['tuner-bass', 2], ['pr:bass', 6], ['pr:metro', 3], ['songs', 4]];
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
  return { coach, dateKey, validHistory, capture };
})();

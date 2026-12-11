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
  function lessonsFor(inst, stage) {
    if (inst === 'voice') return [['pr:ear', 3], ['pr:sing', 5], ['pr:rhythm', 3], ['songs', 4]];
    const guitar = inst === 'guitar';
    return [[guitar ? 'tuner' : 'piano', 2], ['pr:play', 3],
      [stage === 1 ? (guitar ? 'pr:detect' : 'pr:quiz') : 'pr:strum', 3], ['pr:ear', 3], ['songs', 4]];
  }
  function coach(inst, saved, now) {
    const date = dateKey(now), day = now.toLocaleDateString('de-DE');
    const history = validHistory(saved.history) ? saved.history.filter(e => e.date >= dateKey(now, -27) && e.date < date) : [];
    const completed = history.filter(e => e.minutes === 15).length;
    const stage = completed < 2 ? 0 : completed < 5 ? 1 : 2;
    const lessons = lessonsFor(inst, stage);
    const done = saved.day === day && Array.isArray(saved.done) ? saved.done : [];
    const guidance = inst === 'voice'
      ? ['Halte einen bequemen Ton und singe ihn nach.', 'Übe kleine Tonsprünge langsam und mit Pausen.', 'Singe eine ganze Strophe im gleichmäßigen Puls.']
      : ['Spiele zwei Akkorde langsam und sauber.', 'Wechsle die Akkorde alle vier Schläge ohne Pause.', 'Begleite eine Strophe und erhöhe das Tempo erst bei sicheren Wechseln.'];
    function record(ids) {
      const selected = lessons.filter(([id]) => ids.includes(id));
      const minutes = selected.reduce((sum, [, length]) => sum + length, 0);
      return {day, done: selected.map(([id]) => id), history: [...history, { date, minutes }]};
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

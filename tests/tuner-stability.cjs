// Stimmgerät: ruhige Anzeige. Run from the repository root: node --test tests/tuner-stability.cjs
// Runs the app's own pitch code (the <yin> block and the tracker in index.html) over synthetic
// plucked strings (inharmonic partials, faster decay of high partials, the sharp start of a pluck
// from tension modulation, two polarisations, pick noise) through a simulated phone microphone
// (high-pass, noise, hum, room echo), frame by frame as frame()/render() do.
// Bench with real recordings: tests/tuner/README.md
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./tuner/load.cjs'), S = require('./tuner/sig.cjs'), { run, metrics } = require('./tuner/sim.cjs');
const api = load('index.html');
const MIDI = [40, 45, 50, 55, 59, 64];
function note(i, off, mic) {
  S.setSeed(10 + i);
  const x = S.pluck(440 * Math.pow(2, (MIDI[i] - 69) / 12), { dur: 5 });
  return run(api, S.phone(x, mic || {}), { off });
}
test('"Gestimmt" never flips back to red while one note rings', () => {
  for (let i = 0; i < 6; i++) for (const off of [0, 2, 3, 4]) {
    const m = metrics(note(i, off), 1.3, 5.5);
    assert.equal(m.exits, 0, `string ${MIDI[i]}, ${off} ct`);
  }
});
test('no octave slips in the fading tail (the note stays on its string)', () => {
  for (let i = 0; i < 6; i++) for (const mic of [{}, { gain: 0.15, noise: 0.002, fc: 200 }]) {
    const r = note(i, 0, mic).filter((x) => x.live);
    assert.ok(r.every((x) => x.str === MIDI[i] && Math.abs(x.cents) < 40), `string ${MIDI[i]}`);
  }
});
test('a string 6 ct off is never shown as tuned, one within 2 ct gets its tick', () => {
  for (let i = 0; i < 6; i++) {
    assert.equal(metrics(note(i, 6), 1.3, 5.5).goodFrac, 0, `string ${MIDI[i]} at 6 ct`);
    assert.equal(metrics(note(i, -6), 1.3, 5.5).goodFrac, 0, `string ${MIDI[i]} at -6 ct`);
    const r = note(i, 1.5); const g = r.find((x) => x.good);
    assert.ok(g && g.t < 1 + 2.5, `string ${MIDI[i]} at 1.5 ct: tick after ${g && g.t - 1} s`);
  }
});
test('a pluck sliding through the zone does not light up green', () => {
  // a hard pluck rings 25 ct sharp and slides down onto -6 ct: on the way it crosses 0
  for (const m of [40, 50, 59]) {
    S.setSeed(3 + m);
    const x = S.pluck(440 * Math.pow(2, (m - 69) / 12), { dur: 5, glide: 25, a0: 0.9 });
    const r = run(api, S.phone(x, {}), { off: -6 });
    assert.ok(!r.some((q) => q.good), `string ${m}`);
  }
});
test('a fading note stays on screen longer with the tolerant tail look, and its pitch is not moved by it', () => {
  let longer = 0;
  for (let i = 0; i < 6; i++) {
    const quiet = { gain: 0.15, noise: 0.002, fc: 200 };
    S.setSeed(10 + i);
    const x = S.pluck(440 * Math.pow(2, (MIDI[i] - 69) / 12), { dur: 5 });
    const y = S.phone(x, quiet);
    const last = (rec) => { const l = rec.filter((q) => q.live); return l.length ? l[l.length - 1].t : 0; };
    const strict = run(api, y, { off: 0, noTail: true }), tail = run(api, y, { off: 0 });
    if (last(tail) > last(strict) + 0.05) longer++;
    assert.ok(last(tail) >= last(strict) - 0.05, `string ${MIDI[i]}`);
    assert.ok(tail.filter((q) => q.live).every((q) => q.str === MIDI[i] && Math.abs(q.cents) < 15), `string ${MIDI[i]} pitch`);
  }
  assert.ok(longer >= 3, `longer on ${longer} of 6 strings`);
});
test('room hiss alone never shows a note', () => {
  const y = S.phone(new Float32Array(48000 * 4), { noise: 0.004, hum: 0 });
  assert.ok(!run(api, y, { off: 0 }).some((q) => q.live));
});

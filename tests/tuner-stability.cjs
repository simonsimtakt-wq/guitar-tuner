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
// ---- what a real phone showed (three takes, Dec 2026): room noise ten times the old gate, a steady room
// tone near 1036 Hz, readings 12-45 ct sharp in the tail, slips to sub-harmonics, a needle 0.4 s behind the peg ----
const room = (y, noise, tone) => {   // a loud room on top of a clean take
  S.setSeed(77); const z = S.phone(new Float32Array(y.length - 48000), { noise, hum: 0.002 });
  for (let i = 0; i < y.length; i++) y[i] += z[i] + tone * Math.sin(2 * Math.PI * 1036 * i / 48000);
  return y;
};
test('in a loud room with a steady tone the pitch stays right into the tail', () => {
  for (let i = 0; i < 6; i++) {
    S.setSeed(10 + i);
    const x = S.pluck(440 * Math.pow(2, (MIDI[i] - 69) / 12), { dur: 4 });
    const r = run(api, room(S.phone(x, { noise: 0, hum: 0 }), 0.008, 0.004), { off: 0 }).filter((q) => q.live);
    assert.ok(r.length > 60, `string ${MIDI[i]} shown`);
    assert.ok(r.every((q) => q.str === MIDI[i] && Math.abs(q.cents) < 8), `string ${MIDI[i]}: ${Math.max(...r.map((q) => Math.abs(q.cents))).toFixed(1)} ct`);
    assert.ok(r.filter((q) => q.t > 2).every((q) => Math.abs(q.cents) < 4.5), `string ${MIDI[i]} tail`);
    assert.ok(r.some((q) => q.good), `string ${MIDI[i]} tick`);
  }
});
test('the room alone (hiss and a steady tone) never shows a note', () => {
  assert.ok(!run(api, room(new Float32Array(48000 * 5), 0.008, 0.006), { off: 0 }).some((q) => q.live));
});
test('a tone that starts (tuning fork, flute) is shown although it has no overtones', () => {
  const x = new Float32Array(48000 * 3); for (let i = 0; i < x.length; i++) x[i] = 0.1 * Math.sin(2 * Math.PI * 440 * i / 48000) * Math.min(1, i / 2000);
  const r = run(api, S.phone(x, {}), { off: 0, strings: [69] }).filter((q) => q.live);
  assert.ok(r.length > 100 && r.every((q) => Math.abs(q.cents) < 1) && r.some((q) => q.good));
});
test('a guess at a sub-harmonic is moved up to the note that sounds', () => {
  // G3 with its overtones; the period search sometimes names C2 (a third of it) or G2 (half)
  const fs = 48000, f = 196, x = new Float32Array(8192);
  for (let i = 0; i < x.length; i++) for (let h = 1; h <= 5; h++) x[i] += 0.05 / h * Math.sin(2 * Math.PI * f * h * i / fs + h);
  api.hxSpectrum(x);
  for (const k of [2, 3, 4]) assert.ok(Math.abs(api.hxFold(fs, f / k) / f - 1) < 0.001, `1/${k}`);
  assert.ok(Math.abs(api.hxFold(fs, f) / f - 1) < 0.001, 'the right guess stays');
  // a low E whose fundamental the phone hardly hears keeps its place: its odd overtones are there
  x.fill(0); for (let i = 0; i < x.length; i++) for (const [h, a] of [[1, 0.002], [2, 0.05], [3, 0.04], [4, 0.02], [5, 0.02]]) x[i] += a * Math.sin(2 * Math.PI * 82.4 * h * i / fs + h);
  api.hxSpectrum(x);
  assert.ok(Math.abs(api.hxFold(fs, 82.4) / 82.4 - 1) < 0.001, 'weak fundamental');
});
test('the needle follows the peg and the tick comes soon after the string is there', () => {
  // G string 12 ct flat, turned up to pitch within one second while it rings
  S.setSeed(4);
  const x = S.pluck(196 * Math.pow(2, -12 / 1200), { dur: 5, bend: { c: 12, t: 0.6, d: 1.0 }, glide: 2, a0: 0.5 });
  const r = run(api, S.phone(x, {}), { off: 0 });
  const at = (t) => r.find((q) => q.t >= 1 + t);
  for (const t of [0.9, 1.1, 1.3, 1.5]) { const want = -12 + 12 * (t - 0.6), q = at(t); assert.ok(q.live && Math.abs(q.cents - want) < 3.5, `at ${t} s: ${q.cents.toFixed(1)} for ${want.toFixed(1)}`); }
  assert.ok(!r.some((q) => q.good && q.t < 1 + 1.45), 'no tick on the way');
  const g = r.find((q) => q.good); assert.ok(g && g.t < 1 + 2.4, `tick ${g && (g.t - 1).toFixed(2)} s`);
});
test('an in-tune string gets its tick within a second of the pluck', () => {
  for (let i = 0; i < 6; i++) {
    S.setSeed(20 + i);
    const x = S.pluck(440 * Math.pow(2, (MIDI[i] - 69) / 12), { dur: 4, glide: 3 });
    const g = run(api, S.phone(x, {}), { off: 0 }).find((q) => q.good);
    assert.ok(g && g.t < 1 + 1.0, `string ${MIDI[i]}: ${g && (g.t - 1).toFixed(2)} s`);
  }
});
test('bass: the low strings are read from their overtones', () => {
  const B5 = [23, 28, 33, 38, 43];
  for (const m of B5) {
    S.setSeed(5);
    const x = S.pluck(440 * Math.pow(2, (m - 69) / 12), { dur: 5, B: 3e-4 });
    const r = run(api, S.phone(x, { fc: 150 }), { off: 0, bass: true, strings: B5 }).filter((q) => q.live);
    assert.ok(r.length > 100 && r.every((q) => q.str === m && Math.abs(q.cents) < 9), `string ${m}`);
    assert.ok(r.filter((q) => q.t > 2.5).every((q) => Math.abs(q.cents) < 4.5), `string ${m} at rest`);
  }
});
test('room hiss alone never shows a note', () => {
  const y = S.phone(new Float32Array(48000 * 4), { noise: 0.004, hum: 0 });
  assert.ok(!run(api, y, { off: 0 }).some((q) => q.live));
});
test('a peg turned while the note fades still moves the needle', () => {
  // D string, 8 ct sharp, turned down to pitch 3 s after the pluck in a room with some noise
  S.setSeed(57);
  const x = S.pluck(146.83 * Math.pow(2, 8 / 1200), { dur: 5, bend: { c: -8, t: 3.0, d: 0.2 }, glide: 0, a0: 0.5, amp: 0.2 });
  const r = run(api, S.phone(x, { noise: 0.004 }), { gap: 50 });
  const q = r.find((v) => v.t >= 1 + 3.6);
  assert.ok(q.live && Math.abs(q.cents) < 2.5, `0.4 s after the turn: ${q.live ? q.cents.toFixed(1) : 'gone'}`);
});
test('the needle keeps up with a quick turn of the peg', () => {
  // A string 30 ct flat, turned up at 100 ct/s
  S.setSeed(52);
  const x = S.pluck(110 * Math.pow(2, -30 / 1200), { dur: 5, bend: { c: 30, t: 0.5, d: 0.3 }, glide: 0, a0: 0.5, amp: 0.2 });
  const r = run(api, S.phone(x, { noise: 0.004 }), { gap: 50 });
  for (const v of r) if (v.t > 1.72 && v.t < 1.8) assert.ok(v.live && Math.abs(v.cents - (-30 + 100 * (v.t - 1.5))) < 12, `at ${(v.t - 1).toFixed(2)} s: ${v.cents.toFixed(1)}`);
  const q = r.find((v) => v.t >= 1 + 1.0); assert.ok(Math.abs(q.cents) < 2, `after the turn: ${q.cents.toFixed(1)}`);
});
test('a string plucked too hard is noticed, a normal pluck is not', () => {
  const hard = (glide) => { S.setSeed(61); const x = S.pluck(82.41 * Math.pow(2, 6 / 1200), { dur: 4, glide, a0: 0.9, amp: 0.2 }); let h = false;
    run(api, S.phone(x, {}), { gap: 50 }); return api.track.hard; };
  assert.ok(hard(26), 'sinks by 26 ct');
  assert.ok(!hard(5), 'sinks by 5 ct');
});

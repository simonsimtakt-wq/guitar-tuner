/* Gesangserkennung (aus Musikwerkzeug app-v177, index.html <yin>-Block).
   Braucht detectPitch(buf, fs, work, W, fmin, floor, aper) aus dem YIN-Teil der App
   (liefert {freq, rms, clarity}). Siehe README.md. */
// ---- Singing voice ----
// A voice wanders: vibrato (4-7 Hz, up to a semitone either way), scoops into the note, consonants.
// The long multi-period fine step above is made for steady strings and drops such a sound, so the
// voice gets a short look (~32 ms) and plain YIN with its parabola; the calm comes from voiceStep.
const V_FMIN = 65, V_FMAX = 1400;     // deep bass C2 up to a high soprano (F6)
const V_APER = 0.5;                   // breathy and soft singing is less periodic than a string; voiceStep filters the rest
let vBuf = new Float32Array(0);
function detectVoice(buf, fs, work, floor) {
  const W = Math.round(fs * 0.032), need = W + Math.floor(fs / V_FMIN) + 2, pre = Math.round(fs * 0.004);
  const n = Math.min(buf.length, need + pre);
  const x = buf.subarray(buf.length - n);
  if (vBuf.length < n) vBuf = new Float32Array(n);
  const y = vBuf.subarray(0, n);
  // low-pass ~1.5 kHz: keeps the fundamental and low overtones, drops hiss and sibilants (s, sch, t)
  const g = 1 - Math.exp(-2 * Math.PI * 1500 / fs);
  let s1 = x[0], s2 = x[0];
  for (let i = 0; i < n; i++) { s1 += g * (x[i] - s1); s2 += g * (s1 - s2); y[i] = s2; }
  const r = detectPitch(y, fs, work, W, V_FMIN, floor, V_APER);
  if (r.freq && (r.freq > V_FMAX || r.freq < V_FMIN * 1.03)) r.freq = null;
  r.conf = r.freq ? r.clarity : 0;
  return r;
}
// From single readings to the note that is meant. midi readings in, state out:
//   V.line  running pitch (midi, fractional): the smoothed mean of the last ~400 ms (two vibrato cycles),
//           counted from ~120 ms after the note began (attack, consonant and scoop left out)
//   V.raw   the latest reading (octave-corrected), for drawing the vibrato
//   V.settled  true once the attack is over and the mean rests on real readings
// A reading an octave off the running line is taken as an octave slip and folded back unless that
// octave keeps coming (votes); two readings in a row far off the line (more than any vibrato) start a new note.
const V_ATTACK = 120, V_AVG = 400, V_GAP = 160, V_OCT = 3, V_JUMP = 1.3;   // ms, ms, ms, votes, semitones
function voiceNew() { return { pts: [], line: null, raw: null, onset: 0, last: -1e9, ov: 0, ok: 0, jump: 0, settled: false, prev: 0, prevT: 0 }; }
function voiceStep(V, m, t) {
  if (m === null || m === undefined) {
    if (t - V.last > V_GAP) { V.pts = []; V.line = null; V.raw = null; V.ov = 0; V.jump = 0; V.settled = false; }
    return V;
  }
  const gap = t - V.last > V_GAP;
  if (V.line !== null && !gap) {
    const k = Math.round((V.line - m) / 12);
    if (k && Math.abs(m + 12 * k - V.line) < 1.5) {
      // an octave off the line: one side is a slip. Readings vote; the octave that keeps coming wins
      // (also when the line itself started on a slip), so the note and its history move over to it.
      V.ov = V.ok === k ? V.ov + 1 : 1; V.ok = k;
      if (V.ov < V_OCT) m += 12 * k;
      else { for (const p of V.pts) p.m -= 12 * k; V.line -= 12 * k; V.ov = 0; }
    } else if (V.ov > 0) V.ov -= 0.5;
  }
  if (V.line === null || gap) { V.pts = []; V.onset = t; V.jump = 0; }
  else if (Math.abs(m - V.line) > V_JUMP) {
    const dir = Math.sign(m - V.line);
    // the first far reading waits outside the mean; a second one close to it starts the new note there
    if (Math.sign(V.jump) === dir && Math.abs(m - V.prev) < 1) {
      V.pts = [{ t: V.prevT, m: V.prev }]; V.onset = V.prevT; V.jump = 0;
    } else { V.jump = dir; V.prev = m; V.prevT = t; return V; }
  } else V.jump = 0;
  V.last = t; V.raw = m;
  V.pts.push({ t, m });
  while (V.pts.length && V.pts[0].t < t - V_ATTACK - V_AVG) V.pts.shift();
  // smooth (Hann-shaped) weights over the window: a plain mean of a part-cycle still sways with the vibrato
  const from = Math.max(V.onset + V_ATTACK, t - V_AVG), span = t - from + 40;
  let s = 0, w = 0, c = 0;
  for (const p of V.pts) if (p.t >= from) { const k = 0.5 - 0.5 * Math.cos(2 * Math.PI * (p.t - from + 20) / span); s += p.m * k; w += k; c++; }
  V.settled = t - V.onset >= V_ATTACK && c >= 2 && w > 0;
  if (V.settled) V.line = s / w;
  else { const a = V.pts.map((p) => p.m).sort((u, w) => u - w); V.line = a[a.length >> 1]; }
  return V;
}

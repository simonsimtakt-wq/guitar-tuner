'use strict';

// Concert pitch includes the capo in the source. Fingering follows the player's capo.
function songPitch(fc, capo, tr) {
  const sound = fc + tr;
  return { fc, capo, tr, sound, shape: sound - capo };
}

// Return the smallest shift that fits both ends of a known melody.
function vocalShift(low, high, melodyLow, melodyHigh) {
  const min = low - melodyLow;
  const max = high - melodyHigh;
  if (low > high || melodyLow > melodyHigh || min > max) return null;
  return Math.max(min, Math.min(0, max));
}

const PRD_TYPES = { maj: [0, 4, 7], min: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus2: [0, 2, 7], sus4: [0, 5, 7], dim: [0, 3, 6], aug: [0, 4, 8], '6': [0, 4, 7, 9], add9: [0, 2, 4, 7], '9': [0, 2, 4, 7, 10], '7sus4': [0, 5, 7, 10], m7b5: [0, 3, 6, 10] };
let prdMag = null, prdWh = null;
// spectrum (dB, as AnalyserNode gives it) → { chroma[12] (sum 1), bass pc | -1, energy }
function prdAnalyse(db, fs, a4) {
  const n = db.length, hz = fs / (2 * n);
  if (!prdMag || prdMag.length !== n) { prdMag = new Float32Array(n); prdWh = new Float32Array(n); }
  const lo = Math.floor(60 / hz), hi = Math.min(n - 2, Math.ceil(2600 / hz));
  let e = 0, mx = 0;
  for (let i = lo; i <= hi; i++) { const m = Math.pow(10, db[i] / 20); prdMag[i] = m; e += m * m; if (m > mx) mx = m; }
  const floor = mx * 0.006;   // 44 dB below the loudest partial: room noise, not strings
  // whitening: each bin against the mean of its third of an octave, so the guitar's body and the
  // microphone's tilt do not decide which strings count
  for (let i = lo; i <= hi; i++) {
    const w = Math.max(3, Math.round(i * 0.06));
    let s = 0, c = 0;
    for (let j = Math.max(lo, i - w); j <= Math.min(hi, i + w); j++) { s += prdMag[j]; c++; }
    const r = prdMag[i] / (s / c + 1e-9);
    // only clear peaks count; a peak's level (compressed) keeps loud strings ahead of faint ones
    prdWh[i] = r > 1.6 && prdMag[i] > floor && prdMag[i] >= prdMag[i - 1] && prdMag[i] >= prdMag[i + 1] ? (r - 1.6) * Math.pow(prdMag[i], 0.25) : 0;
  }
  const peakAt = (f) => {   // strongest peak within ±35 cents of f
    const c = f / hz, d = Math.max(1.5, c * 0.0204);
    let b = 0; for (let i = Math.max(lo, Math.floor(c - d)); i <= Math.min(hi, Math.ceil(c + d)); i++) if (prdWh[i] > b) b = prdWh[i];
    return b;
  };
  // note salience E2 … E5 from its first harmonics; without its fundamental a note counts half
  const sal = new Float32Array(37); let top = 0;
  for (let k = 0; k < 37; k++) {
    const f0 = a4 * Math.pow(2, (40 + k - 69) / 12);
    let s = 0;
    for (let h = 1; h <= 6; h++) { const p = peakAt(f0 * h); s += p * Math.pow(0.8, h - 1); if (h === 1 && p === 0) s *= 0.5; }
    sal[k] = s; if (s > top) top = s;
  }
  const chroma = new Float32Array(12); let bass = -1, notes = 0;
  if (top <= 0) return { chroma, bass, energy: e, notes };
  // a note that is only a lower note's overtone (fifth or third above its octave) loses weight
  for (let k = 0; k < 37; k++) {
    let s = sal[k]; if (s < top * 0.12) continue;
    for (const st of [19, 24, 28]) { const j = k - st; if (j >= 0 && sal[j] > s * 0.9) s *= 0.55; }
    chroma[(40 + k) % 12] += s;
    if (bass < 0 && sal[k] > top * 0.35) bass = (40 + k) % 12;
  }
  // independent notes: clearly there (own fundamental) and not an overtone of a lower one.
  // A single string counts 1, a strummed chord 2 or more
  const keep = [];
  for (let k = 0; k < 37; k++) {
    if (sal[k] < top * 0.4 || !peakAt(a4 * Math.pow(2, (40 + k - 69) / 12))) continue;
    if (keep.some((j) => [12, 19, 24, 28, 31, 34, 36].includes(k - j))) continue;
    keep.push(k);
  }
  notes = keep.length;
  let sum = 0; for (let i = 0; i < 12; i++) sum += chroma[i];
  for (let i = 0; i < 12; i++) chroma[i] /= sum || 1;
  return { chroma, bass, energy: e, notes };
}
// how well a chroma fits root+type: cosine with a template (root strongest), small bonus for the bass
function prdScore(chroma, bass, root, type) {
  const iv = PRD_TYPES[type] || PRD_TYPES.maj;
  const t = new Float32Array(12);
  iv.forEach((x, i) => { t[(root + x) % 12] = i === 0 ? 1 : (i < 3 ? 0.85 : 0.7); });
  let d = 0, a = 0, b = 0;
  for (let i = 0; i < 12; i++) { d += chroma[i] * t[i]; a += chroma[i] * chroma[i]; b += t[i] * t[i]; }
  return d / Math.sqrt(a * b + 1e-12) + (bass === root ? 0.06 : 0);
}
// ranked guesses among the chords one strums first (major, minor, 7, m7)
function prdRank(an, types) {
  const out = [];
  for (const ty of types || ['maj', 'min', '7', 'm7']) for (let r = 0; r < 12; r++) {
    const iv = PRD_TYPES[ty];
    // a four-note chord only when its extra note is really there (the 7th harmonic of a string sounds like a 7th)
    if (iv.length > 3 && an.chroma[(r + iv[3]) % 12] < 0.09) continue;
    out.push({ root: r, type: ty, s: prdScore(an.chroma, an.bass, r, ty) - (iv.length > 3 ? 0.07 : 0) });
  }
  return out.sort((x, y) => y.s - x.s);
}
// does the sound fit the chord one should play? Lenient for learners: a 7 or add9 also counts as
// its plain triad, so a missing extra note is no "wrong"
const PRD_BASE = { '7': 'maj', maj7: 'maj', '6': 'maj', add9: 'maj', '9': 'maj', m7: 'min', m7b5: 'dim', '7sus4': 'sus4' };
function prdFits(an, root, type) {
  const own = Math.max(prdScore(an.chroma, an.bass, root, type), PRD_BASE[type] ? prdScore(an.chroma, an.bass, root, PRD_BASE[type]) : 0);
  let other = 0;
  const mine = new Set((PRD_TYPES[type] || PRD_TYPES.maj).map((x) => (root + x) % 12));
  for (const ty of ['maj', 'min']) for (let r = 0; r < 12; r++) {
    if (r === root && (ty === type || ty === PRD_BASE[type])) continue;
    if (PRD_TYPES[ty].every((x) => mine.has((r + x) % 12))) continue;   // C maj7 holds E minor: that is no rival
    const s = prdScore(an.chroma, an.bass, r, ty); if (s > other) other = s;
  }
  return { ok: own >= 0.62 && own >= other - 0.02, own, other };
}

function sbChordText(c, shift, names) {
  const r = (c.root + shift + 120) % 12;
  return names[r] + c.suf + (c.bass !== null ? '/' + names[(c.bass + shift + 120) % 12] : '');
}

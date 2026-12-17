'use strict';

// t is an absolute Web Audio time. U is the duration of a meter unit in seconds.
// mix.bassVoice: 'piano' (left hand, default) | 'ebass' (electric bass track via bassNote) | 'off' (play-along without bass)
function playBandStep({ SBA, mix, PN_READY, pnNote, drumHit, bassNote }, it, t, U, b, first) {
  const M = SBA.meter, v = it.v, bar = U * M.n, J = () => (Math.random() - 0.5) * 0.008;
  const strong = b === 0 || (M.n === 4 && b === 2) || (M.comp && M.n >= 12 && b === 6);
  const beat = b % M.grp === 0;
  const bv = mix.bassVoice === 'ebass' || mix.bassVoice === 'off' ? mix.bassVoice : 'piano';
  if (bv === 'ebass' && bassNote && mix.bass && (strong || first)) {
    let m = v.lo - 12; while (m < 26) m += 12;
    const len = M.n === 4 && b === 0 && !first ? bar / 2 : bar;
    bassNote(m, t + J(), len * 0.96, (b === 0 ? 0.9 : 0.75) * mix.bass / 100);
    if (mix.style === 'pulse' && beat && !M.comp) bassNote(m, t + U / 2, U * 0.4, 0.45 * mix.bass / 100);
  }
  if (SBA.snd !== 'pad' && PN_READY) {
    const pv = SBA.snd === 'both' ? 0.75 : 1;
    const chord = (vel) => mix.piano && v.up.forEach((m, k) => pnNote(m, t + k * 0.006 + J(), Math.min(0.9, vel * pv * mix.piano / 100 * (k === v.up.length - 1 ? 1.1 : 1)), U * M.grp * 0.95));
    if (bv === 'piano' && mix.bass && (strong || first)) { pnNote(v.lo, t + J(), 0.36 * pv * mix.bass / 100, bar); if (M.n === 3 || M.comp) pnNote(v.lo + 12, t + 0.01, 0.2 * pv * mix.bass / 100, bar); }
    if (mix.style === 'quiet') {
      if (first || b === 0) chord(0.24);
    } else if (mix.style === 'pulse') {
      if (beat && mix.piano) {
        chord(strong ? 0.26 : 0.18);
        // In compound meter use the last eighth of each group of three.
        const offbeat = t + (M.comp ? 2 * U : U / 2);
        v.up.forEach((m, k) => pnNote(m, offbeat + k * 0.005, 0.13 * pv * mix.piano / 100, U * M.grp * 0.43));
      }
    } else if (M.comp) { if (beat) chord(b === 0 || first ? 0.27 : 0.2); }
    else if (M.n === 3) { if (b > 0 || first) chord(b === 0 ? 0.25 : 0.2); }
    else if (M.n === 2) { if (b === 1 || first) chord(0.22); }
    else chord(b === 0 || first ? 0.26 : 0.18);
  }
  if (SBA.drum && mix.drums) {
    const hit = (name, time, velocity) => drumHit(name, time, velocity * mix.drums / 100);
    if (mix.style === 'quiet') {
      if (beat) hit(b === 0 ? 'kick' : 'hat', t, b === 0 ? 0.35 : 0.3);
    } else if (M.comp) {
      if (b === 0) hit('kick', t, 0.5);
      if (b === 3 && M.n === 6 || b === 6) hit('rim', t, 0.35);
      hit('hat', t, b % 3 === 0 ? 0.42 : 0.28);
    } else {
      if (b === 0 || (M.n === 4 && b === 2)) hit('kick', t, b === 0 ? 0.55 : 0.42);
      if ((M.n === 4 && (b === 1 || b === 3)) || (M.n === 3 && b > 0) || (M.n === 2 && b === 1)) hit('rim', t, 0.32);
      hit('hat', t, 0.42); hit('hat', t + U / 2, 0.28);
    }
  }
}

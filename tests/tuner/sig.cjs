// signals: synthetic plucked string (inharmonic partials, frequency-dependent decay, tension-modulation glide,
// two polarisations), real Les Paul DI recordings, and a phone-mic path (high-pass, noise, hum, room echo)
const fs = require('fs');
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / Math.SQRT2 * 1.0; };
function pluck(f0, o) {
  o = Object.assign({ fs: 48000, dur: 4, bend: null, B: f0 < 100 ? 1.6e-4 : f0 < 160 ? 1e-4 : 6e-5, glide: 6, amp: 0.25, beta: 0.17, a0: f0 < 120 ? 0.7 : 1.1, detune: 0.4 }, o);
  const N = Math.round(o.fs * o.dur), x = new Float32Array(N), P = Math.min(30, Math.floor(5000 / f0));
  const parts = [];
  for (let n = 1; n <= P; n++) {
    const fn = n * f0 * Math.sqrt(1 + o.B * n * n);
    const am = Math.abs(Math.sin(n * Math.PI * o.beta)) / (n * n) * (1 + 0.3 * rnd());
    const sig = o.a0 + 1.5e-5 * fn * fn * (f0 < 120 ? 1.5 : 1);
    parts.push({ fn, am, sig, ph: rnd() * 6.28, ph2: rnd() * 6.28 });
  }
  let norm = 0; for (const p of parts) norm += p.am;
  for (const p of parts) {
    let ph = p.ph, ph2 = p.ph2;
    for (let i = 0; i < N; i++) {
      const t = i / o.fs, e = Math.exp(-p.sig * t);
      // tension modulation: pitch rises with the square of the vibration amplitude (fundamental decay)
      let g = Math.pow(2, o.glide * Math.exp(-2 * o.a0 * t) / 1200);
      if (o.bend) g *= Math.pow(2, o.bend.c * Math.min(1, Math.max(0, (t - o.bend.t) / o.bend.d)) / 1200);
      ph += 2 * Math.PI * p.fn * g / o.fs;
      ph2 += 2 * Math.PI * p.fn * g * Math.pow(2, o.detune / 1200) / o.fs;
      x[i] += o.amp * e * p.am / norm * (Math.sin(ph) * 0.7 + Math.sin(ph2) * 0.3);
    }
  }
  // pick noise at the attack
  for (let i = 0; i < 0.012 * o.fs; i++) x[i] += o.amp * 0.3 * gauss() * Math.exp(-i / (0.003 * o.fs));
  return x;
}
function real(midi) {
  const b = fs.readFileSync(process.env.REAL_DIR + '/egit-' + midi + '.f32');
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice();
}
// phone microphone: 2nd-order high-pass (fc), white noise + hum at given RMS, a room echo, then gain
function phone(x, o) {
  o = Object.assign({ fs: 48000, fc: 150, noise: 0.0015, hum: 0.0005, gain: 1, echo: 0.25 }, o);
  const y = new Float32Array(x.length + o.fs);   // 1 s of room noise before the pluck
  const w = 2 * Math.PI * o.fc / o.fs, q = Math.SQRT1_2, al = Math.sin(w) / (2 * q), c = Math.cos(w);
  const b0 = (1 + c) / 2 / (1 + al), b1 = -(1 + c) / (1 + al), a1 = -2 * c / (1 + al), a2 = (1 - al) / (1 + al);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const d = Math.round(0.023 * o.fs);
  for (let i = 0; i < y.length; i++) {
    const j = i - o.fs; let v = j >= 0 && j < x.length ? x[j] * o.gain : 0;
    if (j - d >= 0 && j - d < x.length) v += o.echo * x[j - d] * o.gain;
    const h = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = h;
    y[i] = h + o.noise * gauss() + o.hum * Math.sin(2 * Math.PI * 50 * i / o.fs) * 0.5;
  }
  return y;
}
module.exports = { pluck, real, phone, setSeed: (s) => { seed = s; } };

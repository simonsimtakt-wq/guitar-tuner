// Replays a "Stimmgerät-Messung" file (Einstellungen › Hilfe; WAV with the app's own log in the chunk "mwdg")
// through the pitch code of an index.html, look by look at the times the phone looked, and prints what the
// tuner would have shown. The recordings are private and not part of the repository.
//   node tests/tuner/replay.cjs <messung.wav> [index.html] [show]
const fs = require('fs'), load = require('./load.cjs');
function wav(fn) {
  const b = fs.readFileSync(fn); let o = 12; const d = {};
  while (o < b.length - 8) {
    const id = b.toString('latin1', o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === 'fmt ') d.rate = b.readUInt32LE(o + 12);
    if (id === 'data') d.x = new Float32Array(b.buffer.slice(b.byteOffset + o + 8, b.byteOffset + o + 8 + n - (n % 4)));
    if (id === 'mwdg') d.m = JSON.parse(b.toString('utf8', o + 8, o + 8 + n));
    o += 8 + n + (n & 1);
  }
  return d;
}
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nm = (m) => { const n = Math.round(m), c = (m - n) * 100; return NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1) + (c >= 0 ? '+' : '') + c.toFixed(0); };
const d = wav(process.argv[2]), m = d.m, fsr = d.rate, x = d.x;
const api = load(process.argv[3] || 'index.html', m.a4), tk = api.track;
const N = 8192, buf = new Float32Array(N), work = new Float32Array(2 * (Math.floor(fsr / api.F_MIN_BASS) + 2)), half = new Float32Array(N / 2);
const STD = [40, 45, 50, 55, 59, 64], lp = Math.max(1500, 4 * m.a4 * Math.pow(2, (64 - 69) / 12));
api.resetT();
// the recording and the log do not start at the same instant: shift until the logged levels fit the samples
let t0 = m.looks[0][0]; { let best = Infinity, at = 0;
  for (let off = -400; off <= 400; off += 10) { let e = 0, c = 0;
    for (let i = 0; i < m.looks.length; i += 3) { const L = m.looks[i], s = Math.round((L[0] - t0 + off) / 1000 * fsr); if (s < N || s > x.length) continue;
      let q = 0; for (let j = s - N; j < s; j += 4) q += x[j] * x[j]; e += Math.abs(Math.log((Math.sqrt(q / (N / 4)) + 1e-4) / (L[2] + 1e-4))); c++; }
    if (c && e / c < best) { best = e / c; at = off; } }
  t0 -= at; }
let floor = 0.001, shown = 0, green = 0, hits = 0, far = 0, tail = 0; const rows = []; let hard = 0;
for (const L of m.looks) {
  const t = L[0], s = Math.round((t - t0) / 1000 * fsr);
  if (s < N || s > x.length) continue;
  buf.set(x.subarray(s - N, s));
  const r = api.tunerLook(buf, fsr, work, half, t, !!m.low, m.low ? 0 : lp, floor, false); floor = r.floor;
  const live = tk.cur !== null && t - tk.lastGood < api.HOLD_MS;
  let good = false;
  if (live) { let tg = STD[0]; for (const q of STD) if (Math.abs(tk.cur - q) < Math.abs(tk.cur - tg)) tg = q; good = api.tuneGood((tk.cur - tg) * 100, tg, t, api.IN_TUNE_CENTS); shown++; if (good) green++; }
  const rm = r.freq ? 69 + 12 * Math.log2(r.freq / m.a4) : null, pm = L[1] ? 69 + 12 * Math.log2(L[1] / m.a4) : null;
  if (rm !== null) { hits++; if (live && Math.abs(rm - tk.cur) > 0.5) far++; }
  rows.push(`${String(t).padStart(5)} ${r.rms.toFixed(3)} ${(pm !== null ? nm(pm) : '-').padEnd(7)}${L[7] ? 'G' : ' '} | ${(rm !== null ? nm(rm) + (r.weak ? 'w' : '') + ' n' + r.n : '-').padEnd(11)}| ${(live ? nm(tk.cur) : '-').padEnd(7)}${good ? 'G' : ' '}${live && tk.hard && t - tk.onT < 4000 ? ' hard' : ''}`);
  if (live && tk.hard && t - tk.onT < 4000) hard++;
}
console.log(`${m.app || ''} ${m.device || ''} a4 ${m.a4}: looks ${rows.length}, phone then: ${m.looks.filter((L) => L[1]).length} readings, ${m.looks.filter((L) => L[7]).length} green; now: ${hits} readings, needle on ${shown}, green ${green}, readings far from the needle ${far}, looks with the hard-pluck hint ${hard}`);
if (process.argv[4]) { console.log('   ms   rms  phone then | now        | needle'); for (const r of rows) console.log(r); }

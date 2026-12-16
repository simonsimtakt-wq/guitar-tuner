// runs a tuner pipeline frame by frame over a signal, the way frame()/render() do in the app
const STD = [40, 45, 50, 55, 59, 64];
function run(api, y, o) {
  o = Object.assign({ fs: 48000, gap: 60, off: 0, from: 1.3, to: null }, o);   // off: shift readings by off cents (string tuned off)
  const N = 8192, buf = new Float32Array(N), work = new Float32Array(2 * (Math.floor(o.fs / api.F_MIN_BASS) + 2)), half = new Float32Array(N / 2);
  api.resetT(); if (api.ex) api.ex.reset();
  let floorRms = 0.001, last = -1e9, out = [];
  const lp = Math.max(1500, 4 * 440 * Math.pow(2, (64 - 69) / 12));
  const k = Math.pow(2, o.off / 1200);
  let pin = 0;
  for (let t = 16.7; t < y.length / o.fs * 1000; t += 16.7) {
    const s = Math.round(t / 1000 * o.fs);
    if (s >= N && t - last >= o.gap) {
      last = t;
      buf.set(y.subarray(s - N, s));
      const tk = api.track;
      // off: the string is off by this many cents (the buffer is read as if the sample rate were that much different)
      const r = api.tunerLook(buf, o.fs * k, work, half, t, !!o.bass, o.bass ? 0 : lp, floorRms, false);
      floorRms = r.floor;
    }
    const tr = api.track;
    const live = tr.cur !== null && t - tr.lastGood < api.HOLD_MS;
    let rec = { t: t / 1000, live };
    if (live) {
      const list = o.strings || STD; let best = list[0]; for (const m of list) if (Math.abs(tr.cur - m) < Math.abs(tr.cur - best)) best = m;
      const cents = (tr.cur - best) * 100;
      const good = api.ex && api.ex.good ? api.ex.good(cents, best, t) : Math.abs(cents) <= api.IN_TUNE_CENTS;
      pin += (cents - pin) * 0.3;
      Object.assign(rec, { slope: tr.slope != null ? +tr.slope.toFixed(1) : null, cents, good, str: best, shown: Math.round(api.ex && api.ex.shown ? api.ex.shown(cents) : cents) });
    }
    out.push(rec);
  }
  return out;
}
// metrics over the part where the note sounds (from o.from s after signal start incl. 1 s room noise)
function metrics(rec, from, to) {
  const r = rec.filter((x) => x.t >= from && (to == null || x.t <= to));
  const L = r.filter((x) => x.live);
  let flips = 0, exits = 0, drop = 0, shownCh = 0, prev = null, prevLive = null, prevShown = null;
  for (const x of r) {
    if (prevLive === true && !x.live) drop++;
    if (x.live) { if (prev !== null && prev !== x.good) { flips++; if (prev) exits++; } prev = x.good; if (prevShown !== null && prevShown !== x.shown) shownCh++; prevShown = x.shown; }
    prevLive = x.live;
  }
  const c = L.map((x) => x.cents);
  const mean = c.reduce((a, b) => a + b, 0) / (c.length || 1);
  const sd = Math.sqrt(c.reduce((a, b) => a + (b - mean) ** 2, 0) / (c.length || 1));
  // frame-to-frame jitter (only distinct detector updates matter; take changes)
  const d = []; for (let i = 1; i < c.length; i++) if (c[i] !== c[i - 1]) d.push(c[i] - c[i - 1]);
  const jit = Math.sqrt(d.reduce((a, b) => a + b * b, 0) / (d.length || 1));
  const dur = r.length ? r[r.length - 1].t - r[0].t : 1;
  return { exits, liveFrac: L.length / (r.length || 1), flips, flipsPerS: flips / dur, drops: drop, shownChPerS: shownCh / dur, mean, sd, jit, goodFrac: L.filter((x) => x.good).length / (L.length || 1) };
}
module.exports = { run, metrics, STD };

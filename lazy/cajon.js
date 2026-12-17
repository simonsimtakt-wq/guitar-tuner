// Üben › Cajon: kommt erst beim ersten Öffnen (lzLoad in index.html) und läuft mit direktem eval im
// Hauptskript, sieht also dessen Namen. Gibt zurück, was das Hauptskript von hier aufruft.
(() => {
// ===================== Üben › Cajon =====================
// A cajon drawn in 3D (own small renderer on a canvas: perspective box, wood grain as projected lines),
// hands as pictures (our own 3D model, rendered in Blender) that swing in, strike and spring back in time with
// the recorded cajon (VCSL, CC0). Strokes to learn, grooves in five levels, a learning path per groove,
// playing along by tapping the cajon on screen or on a real cajon through the microphone.
const CJ_IMG_SRC = { hand: 'data:image/webp;base64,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', fist: 'data:image/webp;base64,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' };
const CJ_IMG = {};
for (const k in CJ_IMG_SRC) { const im = new Image(); im.onload = () => cjDirty(); im.src = CJ_IMG_SRC[k]; CJ_IMG[k] = im; }
// x, y: where the stroke lands on the front plate (cm from the middle and from the floor), right hand on the
// player's right. lift: how far the hand swings out (cm). anchor: the point of the picture that touches.
const CJ_ST = {
  B: { n: 'Bass', img: 'hand', x: 4.5, y: 30, lift: 11, anchor: [0.475, 0.33], snd: 'bass', vel: 1,
    where: 'Mitte der Spielfläche, eine Handbreit unter der Kante.',
    how: 'Ganze Hand flach und locker, Finger zusammen. Aus dem Arm fallen lassen, mit der Handfläche treffen und sofort zurückfedern. Dann klingt es tief und rund.' },
  S: { n: 'Slap', img: 'hand', x: 9, y: 44, lift: 8, anchor: [0.48, 0.78], snd: 'slap', vel: 1,
    where: 'Oben an der Kante, nah an der Ecke.',
    how: 'Die Handfläche bleibt über der Kante, nur die lockeren Finger klatschen auf die Platte. Aus dem Handgelenk peitschen, nicht drücken. Das ist der helle Snare-Schlag.' },
  g: { n: 'Ghost', img: 'hand', x: 8, y: 42, lift: 2.5, anchor: [0.48, 0.86], snd: 'ghost', vel: 1,
    where: 'Oben, wo auch der Slap landet.',
    how: 'Nur die Fingerspitzen, ganz leise. Ghostnotes halten den Fluss zwischen den lauten Schlägen; man spürt sie mehr, als man sie hört.' },
  F: { n: 'Faust', img: 'fist', x: 3.5, y: 27, lift: 12, anchor: [0.47, 0.5], snd: 'tone', vel: 1,
    where: 'Mitte, etwas tiefer als der Bass.',
    how: 'Lockere Faust, mit den unteren Fingergliedern treffen und gleich wieder weg. Ein satter, trockener Bass für Betonungen und Schlüsse.' },
};
const CJ_LVLS = ['Erste Schläge', 'Grundgrooves', 'Sechzehntel', 'Stile', 'Triolen'];
// s: one character per step ('-' rest), g: steps per beat, beats per bar, bpm: target tempo, h: hands (else alternating)
const CJ_GR = [
  { id: 'q1', l: 0, n: 'Bass im Puls', g: 2, beats: 4, s: 'B-B-B-B-', h: 'R-L-R-L-', bpm: 80, tip: 'Vier gleiche Bässe, Hände im Wechsel. Locker bleiben, jeder Schlag federt zurück.' },
  { id: 'q2', l: 0, n: 'Bass und Slap', g: 2, beats: 4, s: 'B-S-B-S-', h: 'R-L-R-L-', bpm: 80, tip: 'Der Grundschlag: Bass auf 1 und 3, Slap auf 2 und 4. Rechts unten, links oben.' },
  { id: 'q3', l: 0, n: 'Achtel im Wechsel', g: 2, beats: 4, s: 'BSBSBSBS', bpm: 80, tip: 'Rechts Bass, links Slap, gleichmäßig wie ein Uhrwerk. Erst langsam, dann schneller.' },
  { id: 'q4', l: 0, n: 'Mit der Faust', g: 2, beats: 4, s: 'F-S-B-S-', h: 'R-L-R-L-', bpm: 76, tip: 'Die Faust auf der 1 betont den Taktanfang, danach wie gewohnt.' },
  { id: 'pop', l: 1, n: 'Pop-Rock', g: 2, beats: 4, s: 'BgSgBgSg', bpm: 96, tip: 'Der Groove für fast jedes Lied. Ghostnotes leise dazwischen, Bass und Slap tragen.' },
  { id: 'pop2', l: 1, n: 'Pop mit Doppelbass', g: 2, beats: 4, s: 'BgSgBBSg', bpm: 92, tip: 'Auf 3 und 3+ zwei Bässe, das schiebt nach vorn. Die linke Hand spielt den zweiten Bass.' },
  { id: 'rock', l: 1, n: 'Rock-Variation', g: 2, beats: 4, s: 'BgSBgBSg', bpm: 100, tip: 'Der Bass auf 2+ zieht zur 3. Kräftig spielen, Ghostnotes trotzdem leise.' },
  { id: 'ball', l: 1, n: 'Worship-Ballade', g: 4, beats: 4, s: 'B--gS--gB-BgS--g', bpm: 68, tip: 'Ruhig und weit. Viel Platz lassen, Slap nicht zu hart, damit der Gesang vorn bleibt.' },
  { id: 'six', l: 2, n: 'Sechzehntel-Pop', g: 4, beats: 4, s: 'BgggSgggBgggSggg', bpm: 84, tip: 'Durchgehende Sechzehntel, rechts und links im Wechsel. Akzente laut, alles andere flüstern.' },
  { id: 'funk', l: 2, n: 'Funk', g: 4, beats: 4, s: 'Bg-gS-gB-gB-Sg-g', bpm: 92, tip: 'Die Lücken sind der Groove. Hände laufen weiter in Sechzehnteln, auch wenn sie nicht treffen.' },
  { id: 'ghost', l: 2, n: 'Ghost-Groove', g: 4, beats: 4, s: 'BgggSgBgggBgSggg', bpm: 88, tip: 'Der Bass auf 2+ und 3+ springt zwischen die Ghostnotes. Langsam anfangen.' },
  { id: 'reg', l: 3, n: 'Reggae', g: 2, beats: 4, s: 'gSgSBSgS', bpm: 76, tip: 'Slaps auf den Offbeats, der Bass fällt erst auf die 3 (One Drop). Entspannt hinter dem Schlag bleiben.' },
  { id: 'bossa', l: 3, n: 'Bossa Nova', g: 4, beats: 4, s: 'B-gSg-BgB-SggSBg', bpm: 110, tip: 'Bass punktiert (1, 2+, 3, 4+), Slaps auf den Clave-Stellen. Weich und leise spielen.' },
  { id: 'rumba', l: 3, n: 'Rumba', g: 4, beats: 4, s: 'B-gSg-S-B-gSg-S-', bpm: 104, tip: 'Latin-Gefühl: der Slap auf 1a und 2+ treibt. Bass rund und kurz.' },
  { id: 'shuf', l: 4, n: 'Shuffle', g: 3, beats: 4, s: 'B-gS-gB-gS-g', bpm: 92, tip: 'Triolen: Schlag, Pause, Ghost. Das gibt den Shuffle-Schwung, „lang-kurz“.' },
  { id: 'six8', l: 4, n: '6/8-Ballade', g: 3, beats: 2, s: 'BggSgg', bpm: 52, tip: 'Zwei Schläge pro Takt, je drei Achtel. Bass auf 1, Slap auf 4. Wiegend spielen.' },
  { id: 'blues', l: 4, n: '12/8-Blues', g: 3, beats: 4, s: 'BggSggBgBSgg', bpm: 60, tip: 'Langsamer Blues: Bass auf 1 und 3, ein Extra-Bass auf der letzten Triole vor der 4.' },
];
const CJ_STEPS = [
  { n: 'Nur Bass', ks: 'BF', slow: true },
  { n: 'Bass + Slap', ks: 'BFS', slow: true },
  { n: 'Alles, langsam', ks: 'BFSg', slow: true },
  { n: 'Im Tempo', ks: 'BFSg', slow: false },
];
const CJ_VIEWS = {
  front: { yaw: 0, pitch: 8, dist: 160, ty: 31, tz: 8 },
  angle: { yaw: 34, pitch: 20, dist: 160, ty: 31, tz: 8 },
  side: { yaw: 90, pitch: 6, dist: 160, ty: 29, tz: 12 },
  player: { yaw: 180, pitch: 66, dist: 135, ty: 34, tz: 12 },   // from above and behind, as the player sees it
};
const CJ = loadSaved('cajon.prefs', { mode: 'strokes', view: 'angle', lvl: 1, gr: 'pop', step: 0, bpm: 0, play: false, guide: true, click: false, sel: 'B', done: {}, cal: {}, drills: {} });
if (!['strokes', 'grooves'].includes(CJ.mode)) CJ.mode = 'strokes';
if (!CJ_VIEWS[CJ.view]) CJ.view = 'angle';
if (!CJ_GR.some((g) => g.id === CJ.gr)) CJ.gr = 'pop';
if (!CJ_ST[CJ.sel]) CJ.sel = 'B';
CJ.lvl = Math.max(0, Math.min(CJ_LVLS.length - 1, Math.round(CJ.lvl) || 0));
CJ.step = Math.max(0, Math.min(CJ_STEPS.length - 1, Math.round(CJ.step) || 0));
for (const k of ['play', 'guide', 'click']) CJ[k] = CJ[k] === true || CJ[k] === 'true' || (k === 'guide' && CJ[k] !== false && CJ[k] !== 'false');
function cjSave() { return saveEntries([['cajon.prefs', JSON.stringify(CJ)]]); }
const cjCur = () => CJ_GR.find((g) => g.id === CJ.gr) || CJ_GR[0];
function cjHand(G, i) {
  if (G.h && G.h[i] && G.h[i] !== '-') return G.h[i];
  return G.g === 3 ? (i % 2 ? 'L' : 'R') : ((i % G.g) % 2 ? 'L' : 'R');
}
const cjOn = (k) => CJ.mode !== 'grooves' || CJ_STEPS[CJ.step].ks.includes(k);
function cjBpmFor(G, step) { return CJ_STEPS[step].slow ? Math.max(48, Math.round(G.bpm * 0.7 / 2) * 2) : G.bpm; }
function cjLat() { return ctx ? Math.min(0.25, (ctx.outputLatency || ctx.baseLatency || 0.02)) : 0; }

// ---- sound: recorded cajon (VCSL, CC0) ----
const CJ_SND = { bass: [1, 2], slap: [1, 2], ghost: [1, 2], tone: [1] };
const CJ_LEVEL = { bass: 0.95, slap: 1.05, ghost: 1.5, tone: 1.05 };
const cjBufs = {}, cjTake = {};
let cjLoadP = null;
function cjLoad() {
  if (cjLoadP) return cjLoadP;
  let dc = null;
  try { const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (OC) dc = new OC(1, 1, 44100); } catch (e) {}
  const decode = (ab) => new Promise((res, rej) => {
    const c = dc || audioContext(); if (!c) { rej(new Error('no audio')); return; }
    const pr = c.decodeAudioData(ab, res, rej); if (pr && pr.then) pr.then(res, rej);
  });
  const jobs = [];
  for (const k in CJ_SND) for (const n of CJ_SND[k]) jobs.push((async () => {
    const r = await fetch('sounds/cajon-' + k + '-' + n + '.mp3'); if (!fileOk(r)) throw new Error('missing ' + k);
    const b = await decode(await r.arrayBuffer());
    const d = b.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
    let on = 0; while (on < d.length && Math.abs(d[on]) < pk * 0.03) on++;
    (cjBufs[k] || (cjBufs[k] = [])).push({ b, off: Math.max(0, on - Math.round(b.sampleRate * 0.001)) / b.sampleRate });
  })());
  cjLoadP = Promise.all(jobs).catch(() => { cjLoadP = null; });
  return cjLoadP;
}
function cjSound(k, t, vel = 1) {
  const st = CJ_ST[k]; if (!st || !audioContext()) return;
  const L = cjBufs[st.snd];
  if (!L || !L.length) { drumHit(k === 'S' || k === 'g' ? 'rim' : 'kick', t, (k === 'g' ? 0.3 : 0.9) * vel); return; }
  const s = L[(cjTake[st.snd] = ((cjTake[st.snd] || 0) + 1)) % L.length];
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = s.b; g.gain.value = CJ_LEVEL[st.snd] * vel;
  src.connect(g); g.connect(drumBus());
  src.start(t, s.off); src.stop(t + s.b.duration); pending.push({ o: src, t });
}
function cjClick(t, acc) {
  const s = CLICK_SRC[M.sound] ? M.sound : 'wood';
  const src = ctx.createBufferSource(); src.buffer = clickBuf(s, acc ? 'accent' : 'beat');
  const g = ctx.createGain(); g.gain.value = (s === 'bell' ? 0.1 : 0.16) * (acc ? 0.9 : 0.6);
  src.connect(g); out(g, 0); play(src, t, src.buffer.duration);
}

// ---- 3D ----
const CJR = { cv: null, c: null, w: 0, h: 0, dpr: 1, dirty: true, raf: 0, cam: Object.assign({}, CJ_VIEWS[CJ.view]), tgt: null, drag: null, col: {}, ripples: [], ev: [], until: 0, proj: null };
const v3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const CJ_FACES = [   // origin, U, V (cm), normal, wood, grain direction (true = along V)
  { k: 'front', o: [-15, 0, 15], u: [30, 0, 0], v: [0, 48, 0], n: [0, 0, 1], wood: 'tapa', gv: true },
  { k: 'back', o: [15, 0, -15], u: [-30, 0, 0], v: [0, 48, 0], n: [0, 0, -1], wood: 'body', gv: true },
  { k: 'left', o: [-15, 0, -15], u: [0, 0, 30], v: [0, 48, 0], n: [-1, 0, 0], wood: 'body', gv: true },
  { k: 'right', o: [15, 0, 15], u: [0, 0, -30], v: [0, 48, 0], n: [1, 0, 0], wood: 'body', gv: true },
  { k: 'top', o: [-15, 48, 15], u: [30, 0, 0], v: [0, 0, -30], n: [0, 1, 0], wood: 'body', gv: false },
];
const CJ_WOOD = { tapa: ['#8a4f2c', 'rgba(40,16,4,.30)'], body: ['#d3a56c', 'rgba(110,62,24,.22)'] };
(function cjGrain() {   // wavy grain lines per face, fixed seed so the wood never flickers
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const f of CJ_FACES) {
    f.grain = [];
    const n = f.wood === 'tapa' ? 30 : 22;
    for (let i = 0; i < n; i++) {
      const a = 0.003 + rnd() * 0.012, fr = 0.6 + rnd() * 1.8, ph = rnd() * 6.3, base = (i + rnd() * 0.8) / n, pts = [];
      for (let j = 0; j <= 16; j++) { const t = j / 16; pts.push([base + a * Math.sin(t * fr * 6.283 + ph) + a * 0.5 * Math.sin(t * 9.1 + ph * 2), t]); }
      f.grain.push({ pts, w: 0.5 + rnd() * 1.1 });
    }
  }
})();
const CJ_SCREWS = [[-12.8, 45.6], [12.8, 45.6], [-13.4, 34], [13.4, 34], [-13.4, 22], [13.4, 22], [-13.4, 10], [13.4, 10], [-12.8, 2.4], [12.8, 2.4]];
function cjDirty() { CJR.dirty = true; cjLoop(); }
function cjLoop() { if (!CJR.raf && CJR.cv && !$('prCajon').hidden) CJR.raf = requestAnimationFrame(cjFrame); }
function cjColors() {
  const cs = getComputedStyle($('prCajon'));
  for (const k of ['fg', 'muted', 'card', 'accent', 'soft', 'ok']) CJR.col[k] = cs.getPropertyValue('--' + k).trim() || '#888';
  CJR.dark = matchMedia('(prefers-color-scheme: dark)').matches && !document.documentElement.dataset.theme || /dark/.test(document.documentElement.dataset.theme || '');
}
function cjResize() {
  const cv = CJR.cv; if (!cv) return;
  const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
  if (!r.width || !r.height) return;
  CJR.w = r.width; CJR.h = r.height; CJR.dpr = dpr;
  const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cjDirty();
}
function cjCamera() {
  const c = CJR.cam, yw = c.yaw * Math.PI / 180, pt = c.pitch * Math.PI / 180, W = CJR.w, H = CJR.h;
  const T = [0, c.ty, c.tz];
  const C = [T[0] + c.dist * Math.sin(yw) * Math.cos(pt), T[1] + c.dist * Math.sin(pt), T[2] + c.dist * Math.cos(yw) * Math.cos(pt)];
  const f = v3.norm(v3.sub(T, C)), r = v3.norm([-f[2], 0, f[0]]), u = v3.cross(r, f);
  const F = c.dist * Math.min(W / 72, H / 86), cx = W / 2, cy = H / 2;
  const p = (P) => { const d = v3.sub(P, C), z = Math.max(1, v3.dot(d, f)); return [cx + F * v3.dot(d, r) / z, cy - F * v3.dot(d, u) / z, z]; };
  return { C, f, r, u, F, cx, cy, p };
}
function cjFacePt(f, a, b) { return [f.o[0] + f.u[0] * a + f.v[0] * b, f.o[1] + f.u[1] * a + f.v[1] * b, f.o[2] + f.u[2] * a + f.v[2] * b]; }
function cjPoly(c, pts) { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); }
function cjCircle3(cam, ctr, ax, ay, r, n = 28) {   // a circle on a plane spanned by ax, ay
  const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, ca = Math.cos(a) * r, sa = Math.sin(a) * r; pts.push(cam.p([ctr[0] + ax[0] * ca + ay[0] * sa, ctr[1] + ax[1] * ca + ay[1] * sa, ctr[2] + ax[2] * ca + ay[2] * sa])); }
  return pts;
}
function cjRayBox(o, d) {   // does the segment o → o + d pass through the cajon?
  let t0 = 0, t1 = 1;
  const mn = [-15, 0, -15], mx = [15, 48, 15];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < mn[i] || o[i] > mx[i]) return false; continue; }
    let a = (mn[i] - o[i]) / d[i], b = (mx[i] - o[i]) / d[i]; if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false;
  }
  return t1 > 0.001 && t0 < 0.999;
}
const cjEase = (x) => x * x * (3 - 2 * x);
// where each hand is at time t: from the strokes around it (played groove or single strokes)
function cjEventsNear(now) {
  if (!CJS.on) return CJR.ev;
  const G = CJS.G, sd = CJS.sd, L = G.s.length, out = [];
  const j0 = Math.max(0, Math.floor((now - 1.2 - CJS.t0) / sd)), j1 = Math.floor((now + 1.2 - CJS.t0) / sd);
  for (let j = j0; j <= j1; j++) {
    const i = j % L, k = G.s[i];
    if (k === '-' || !cjOn(k)) continue;
    out.push({ t: CJS.t0 + j * sd, k, h: cjHand(G, i) });
  }
  return out;
}
function cjHandAt(hand, now, evs) {
  const sg = hand === 'R' ? -1 : 1;
  const rest = { x: sg * 8, y: 38, k: 'B' };
  let p = null, n = null;
  for (const e of evs) { if (e.h !== hand) continue; if (e.t <= now) p = e; else { n = e; break; } }
  const from = p ? { x: sg * CJ_ST[p.k].x, y: CJ_ST[p.k].y, k: p.k } : rest;
  const to = n ? { x: sg * CJ_ST[n.k].x, y: CJ_ST[n.k].y, k: n.k } : from;
  const gap = n ? n.t - (p ? p.t : now - 0.8) : 1;
  let u = 0;
  if (n) { const mw = Math.min(0.42, gap * 0.85); u = cjEase(Math.max(0, Math.min(1, 1 - (n.t - now) / mw))); }
  const x = from.x + (to.x - from.x) * u, y = from.y + (to.y - from.y) * u;
  const kk = u > 0.5 ? to.k : from.k, A = CJ_ST[from.k].anchor, B = CJ_ST[to.k].anchor;
  const hold = n ? CJ_ST[n.k].lift * Math.max(0.3, Math.min(1, gap / 0.42)) : 5;
  let h = hold;
  if (p) { const reb = n ? Math.min(0.15, gap * 0.4) : 0.2, r = (now - p.t) / reb; if (r < 1) h = hold * (1 - (1 - r) * (1 - r)); }
  if (n) { const app = Math.min(0.22, gap * 0.55), s = (n.t - now) / app; if (s < 1) h = Math.min(h, hold * s * s); }
  if (!p && !n) h = 5;
  const sq = p && now - p.t < 0.07 ? 0.94 + 0.06 * (now - p.t) / 0.07 : 1;
  return { x, y, h, k: kk, img: CJ_ST[kk].img, anchor: [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], sq, mirror: hand === 'L', hit: p && now - p.t < 0.25 ? p : null };
}
function cjFrame() {
  CJR.raf = 0;
  if (!CJR.cv || $('prCajon').hidden) return;
  const now = ctx ? ctx.currentTime - cjLat() : performance.now() / 1000;
  let anim = CJS.on || CJR.drag || now < CJR.until || CJR.ripples.length > 0;
  if (CJR.tgt) {   // glide to a chosen view
    const c = CJR.cam, t = CJR.tgt; let done = true;
    for (const k of ['yaw', 'pitch', 'dist', 'ty', 'tz']) {
      let d = t[k] - c[k]; if (k === 'yaw') d = ((d + 540) % 360) - 180;
      if (Math.abs(d) > 0.05) { c[k] += d * 0.16; done = false; } else c[k] = k === 'yaw' ? t[k] : t[k];
    }
    if (done) CJR.tgt = null; anim = true;
  }
  if (CJR.dirty || anim) { cjDraw(now); CJR.dirty = false; }
  if (CJS.on) cjPlayFrame(now);
  if (CJM.on) cjMicFrame();
  if (anim || CJM.on) CJR.raf = requestAnimationFrame(cjFrame);
}
function cjDraw(now) {
  const c = CJR.c, W = CJR.w, H = CJR.h, cam = cjCamera(); CJR.proj = cam;
  c.setTransform(CJR.dpr, 0, 0, CJR.dpr, 0, 0); c.clearRect(0, 0, W, H);
  // floor shadow
  const sh = [[-17, 0, 17], [17, 0, 17], [17, 0, -17], [-17, 0, -17]].map(cam.p);
  c.save(); c.filter = 'blur(' + Math.round(Math.max(4, cam.F / cam.C[1] * 3)) + 'px)'; c.fillStyle = CJR.dark ? 'rgba(0,0,0,.45)' : 'rgba(40,30,20,.16)'; cjPoly(c, sh); c.fill(); c.restore();
  const L = v3.norm([-0.45, 0.85, 0.55]);
  const vis = CJ_FACES.filter((f) => v3.dot(f.n, v3.sub(cam.C, cjFacePt(f, 0.5, 0.5))) > 0);
  vis.sort((a, b) => cam.p(cjFacePt(b, 0.5, 0.5))[2] - cam.p(cjFacePt(a, 0.5, 0.5))[2]);
  let front = null;
  for (const f of vis) {
    const q = [cjFacePt(f, 0, 0), cjFacePt(f, 1, 0), cjFacePt(f, 1, 1), cjFacePt(f, 0, 1)].map(cam.p);
    const [base, gcol] = CJ_WOOD[f.wood];
    c.save(); cjPoly(c, q); c.fillStyle = base; c.fill(); c.clip();
    c.strokeStyle = gcol;
    for (const g of f.grain) {   // grain lines in perspective
      c.lineWidth = g.w; c.beginPath();
      g.pts.forEach((pt, i) => { const P = cam.p(f.gv ? cjFacePt(f, pt[0], pt[1]) : cjFacePt(f, pt[1], pt[0])); i ? c.lineTo(P[0], P[1]) : c.moveTo(P[0], P[1]); });
      c.stroke();
    }
    if (f.k !== 'top') {   // darker toward the floor, light from above
      const a = cam.p(cjFacePt(f, 0.5, 0)), b = cam.p(cjFacePt(f, 0.5, 1)), gr = c.createLinearGradient(a[0], a[1], b[0], b[1]);
      gr.addColorStop(0, 'rgba(0,0,0,.22)'); gr.addColorStop(0.5, 'rgba(0,0,0,.04)'); gr.addColorStop(1, 'rgba(255,255,255,.05)');
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
    }
    const lit = Math.max(0, v3.dot(f.n, L)), dk = 0.42 * (1 - lit);
    if (dk > 0.01) { c.fillStyle = `rgba(20,10,0,${dk.toFixed(3)})`; c.fillRect(0, 0, W, H); }
    // the front plate is a separate board: its edge shows on the sides and on top
    if (f.k === 'left' || f.k === 'right') { const e = f.k === 'left' ? [[29.2 / 30, 0], [1, 0], [1, 1], [29.2 / 30, 1]] : [[0, 0], [0.8 / 30, 0], [0.8 / 30, 1], [0, 1]]; cjPoly(c, e.map((x) => cam.p(cjFacePt(f, x[0], x[1])))); c.fillStyle = 'rgba(70,35,15,.75)'; c.fill(); }
    if (f.k === 'top') { cjPoly(c, [[0, 0], [1, 0], [1, 0.8 / 30], [0, 0.8 / 30]].map((x) => cam.p(cjFacePt(f, x[0], x[1])))); c.fillStyle = 'rgba(70,35,15,.75)'; c.fill(); }
    c.restore();
    c.lineJoin = 'round'; c.strokeStyle = 'rgba(40,20,5,.45)'; c.lineWidth = 1.1; cjPoly(c, q); c.stroke();
    if (f.k === 'back') { const hole = cjCircle3(cam, [0, 30, -15.01], [1, 0, 0], [0, 1, 0], 6.2); cjPoly(c, hole); c.fillStyle = '#1d120a'; c.fill(); c.strokeStyle = 'rgba(255,230,190,.25)'; c.lineWidth = 1.2; c.stroke(); }
    if (f.k === 'front') front = f;
  }
  if (front) cjDrawFront(c, cam, now);
  // hands: real pictures facing the viewer, with the direction "down the plate" as their down
  const evs = cjEventsNear(now);
  for (const hand of ['R', 'L']) {
    const s = cjHandAt(hand, now, evs), im = CJ_IMG[s.img];
    if (!im || !im.complete || !im.naturalWidth) continue;
    const Wp = [s.x, s.y, 15.6 + s.h], p = cam.p(Wp), top = CJR.cam.pitch > 50, dn = cam.p(top ? [s.x, s.y, 21.6 + s.h] : [s.x, s.y - 6, 15.6 + s.h]);   // seen from above: fingers point away
    let dx = dn[0] - p[0], dy = dn[1] - p[1]; if (Math.hypot(dx, dy) < 2) { dx = 0; dy = 1; }
    const size = cam.F * 18.5 / p[2] * s.sq * (s.img === 'fist' ? 0.72 : 1), th = Math.atan2(-dx, dy);
    const hidden = !top && cjRayBox(cam.C, v3.sub(Wp, cam.C));
    c.save(); c.globalAlpha = hidden ? 0.35 : 1;
    c.translate(p[0], p[1]); c.rotate(th); if (s.mirror) c.scale(-1, 1);
    c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 6 + s.h; c.shadowOffsetY = 2 + s.h * 0.3;
    c.drawImage(im, -s.anchor[0] * size, -s.anchor[1] * size, size, size);
    c.restore();
  }
}
function cjDrawFront(c, cam, now) {
  const zf = 15.02, onP = (x, y) => cam.p([x, y, zf]);
  // screws
  for (const [x, y] of CJ_SCREWS) {
    const pts = cjCircle3(cam, [x, y, zf], [1, 0, 0], [0, 1, 0], 0.5, 12);
    cjPoly(c, pts); c.fillStyle = '#2b2520'; c.fill();
    const hl = onP(x - 0.15, y + 0.15); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(hl[0] - 0.6, hl[1] - 0.6, 1.2, 1.2);
  }
  // playing zones
  const showZ = CJ.mode === 'strokes' || CJ.play || !CJS.on;
  if (showZ) {
    const sel = CJ.mode === 'strokes' ? CJ.sel : '';
    const z = (k) => (sel === k ? 1 : sel ? 0.35 : 0.6);
    c.save(); c.setLineDash([4, 4]); c.lineWidth = 1.4;
    c.strokeStyle = `rgba(255,236,200,${0.7 * z('B')})`; cjPoly(c, cjCircle3(cam, [0, 30, zf], [1, 0, 0], [0, 1, 0], 8)); c.stroke();
    if (sel === 'F') { c.strokeStyle = 'rgba(255,236,200,.85)'; cjPoly(c, cjCircle3(cam, [0, 27, zf], [1, 0, 0], [0, 1, 0], 5.5)); c.stroke(); }
    const za = Math.max(z('S'), z('g'));
    c.strokeStyle = `rgba(255,236,200,${0.7 * za})`;
    for (const sg of [-1, 1]) { cjPoly(c, [[sg * 4, 47.2], [sg * 14.2, 47.2], [sg * 14.2, 40], [sg * 4, 40]].map((q) => onP(q[0], q[1]))); c.stroke(); }
    c.restore();
    if (cam.F / cam.C[2] > 0) {}
    const lbl = (txt, x, y, a) => { const p = onP(x, y); c.fillStyle = `rgba(255,240,215,${a})`; c.font = `700 ${Math.max(10, Math.min(14, cam.F * 2.2 / p[2]))}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, p[0], p[1]); };
    if (v3.dot([0, 0, 1], v3.norm(v3.sub(cam.C, [0, 30, 15]))) > 0.35) {
      lbl('Bass', 0, 19.5, 0.85 * z('B'));
      lbl(sel === 'g' ? 'Ghost' : 'Slap', 0, 43.6, 0.85 * za);
    }
  }
  // contact shadows of the hands and ripples where they land
  const evs = cjEventsNear(now);
  for (const hand of ['R', 'L']) {
    const s = cjHandAt(hand, now, evs), a = Math.max(0, 0.32 * (1 - s.h / 12));
    if (a < 0.02) continue;
    const ay = s.k === 'S' || s.k === 'g' ? s.y + 1.5 : s.y - 2;
    cjPoly(c, cjCircle3(cam, [s.x, ay, zf], [1, 0, 0], [0, 1, 0], 3.5 + s.h * 0.35, 18)); c.fillStyle = `rgba(20,8,0,${a.toFixed(3)})`; c.fill();
  }
  const nowR = performance.now();
  CJR.ripples = CJR.ripples.filter((r) => nowR - r.t0 < 420);
  for (const r of CJR.ripples) {
    const age = (nowR - r.t0) / 420; if (age < 0) continue;
    const rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - age) * (1 - age));
    cjPoly(c, cjCircle3(cam, [r.x, r.y, zf], [1, 0, 0], [0, 1, 0], rad, 30));
    c.strokeStyle = r.you ? `rgba(255,255,255,${(0.9 * (1 - age)).toFixed(3)})` : `rgba(255,214,150,${(0.85 * (1 - age)).toFixed(3)})`; c.lineWidth = r.k === 'g' ? 1.2 : 2.4; c.stroke();
  }
}
function cjRipple(k, hand, delayMs, you, x, y) {
  const st = CJ_ST[k], sg = hand === 'R' ? -1 : 1;
  CJR.ripples.push({ k, x: x != null ? x : sg * st.x, y: y != null ? y : (k === 'S' || k === 'g' ? st.y + 1 : st.y - 2), r0: 1, r1: k === 'g' ? 4 : k === 'S' ? 6.5 : 10, t0: performance.now() + delayMs, you });
  cjLoop();
}
// screen point → spot on the front plate (or null)
function cjPick(px, py) {
  const cam = CJR.proj; if (!cam) return null;
  if (v3.dot([0, 0, 1], v3.sub(cam.C, [0, 24, 15])) <= 0) return null;
  const x = (px - cam.cx) / cam.F, y = -(py - cam.cy) / cam.F;
  const d = [cam.f[0] + cam.r[0] * x + cam.u[0] * y, cam.f[1] + cam.r[1] * x + cam.u[1] * y, cam.f[2] + cam.r[2] * x + cam.u[2] * y];
  if (Math.abs(d[2]) < 1e-6) return null;
  const t = (15 - cam.C[2]) / d[2]; if (t <= 0) return null;
  const X = cam.C[0] + d[0] * t, Y = cam.C[1] + d[1] * t;
  if (X < -16 || X > 16 || Y < -1 || Y > 49) return null;
  return { x: X, y: Y, k: Y >= 38.5 ? 'S' : 'B' };
}
function cjView(v) {
  CJ.view = v; cjSave();
  CJR.tgt = Object.assign({}, CJ_VIEWS[v]);
  for (const b of $('cjViews').children) b.setAttribute('aria-checked', b.dataset.v === v ? 'true' : 'false');
  cjLoop();
}

// ---- single strokes (Schläge, free playing) ----
function cjStrike(k, hand, t) {   // a stroke at audio time t: sound, hand, ripple
  if (!audioContext()) return;
  cjSound(k, t);
  CJR.ev.push({ t: t, k, h: hand }); CJR.ev.sort((a, b) => a.t - b.t);
  const now = ctx.currentTime; CJR.ev = CJR.ev.filter((e) => e.t > now - 3);
  CJR.until = Math.max(CJR.until, t + 0.6);
  cjRipple(k, hand, Math.max(0, (t - now + cjLat()) * 1000), false);
}
const cjPreviewNotes = [];
let cjPreviewId = 0;
async function cjDemo(k) {   // four strokes, hands in turn, with time to see the swing
  if (!audioContext()) return;
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
  const id = ++cjPreviewId;
  await Promise.race([cjLoad(), new Promise((r) => setTimeout(r, 800))]);
  if (id !== cjPreviewId || CJ.mode !== 'strokes' || $('prCajon').hidden) return;
  cjStop(); CJR.ev = [];
  const firstSource = pending.length;
  const t0 = ctx.currentTime + 0.5, gap = 60 / 72;
  for (let i = 0; i < 4; i++) cjStrike(k, i % 2 ? 'L' : 'R', t0 + i * gap);
  cjPreviewNotes.push(...pending.splice(firstSource));
  cjLoop();
}

// ---- grooves: play, count in, judge ----
const CJS = { request: 0, on: false, G: null, sd: 0.25, t0: 0, next: 0, j: 0, timer: 0, taps: [], judged: -1, marks: {}, good: 0, stat: { ok: 0, n: 0 }, hiKey: '' };
// One complete bar per groove and step. Save recurring weak spots, not raw taps.
function cjCount(G, i) {
  if (G.id === 'six8') return String(i + 1);
  const suffix = { 2: ['', '+'], 3: ['', 'tri', 'ol'], 4: ['', 'e', '+', 'a'] };
  return (1 + Math.floor(i / G.g)) + suffix[G.g][i % G.g];
}
function cjDrillKey() { return CJ.gr + ':' + CJ.step; }
function cjDrillTempo(bpm) { return Math.max(40, Math.round(bpm * 0.8)); }
function cjValidDrill(key, d) {
  if (!Number.isInteger(d?.step) || !CJ_STEPS[d.step]) return false;
  const G = CJ_GR.find(g => key === g.id + ':' + d.step);
  return G &&
    Number.isInteger(d.i) && d.i >= 0 && d.i < G.s.length &&
    Number.isInteger(d.bpm) && d.bpm >= 40 && d.bpm <= 200 &&
    ['wrong','miss','early','late','extra'].includes(d.reason) &&
    (d.reason === 'extra' || (G.s[d.i] !== 'g' && CJ_STEPS[d.step].ks.includes(G.s[d.i])));
}
for (const [key, d] of Object.entries(CJ.drills)) if (!cjValidDrill(key, d)) delete CJ.drills[key];
function cjAdvice(G, d) {
  const count = cjCount(G, d.i);
  const stroke = G.s[d.i];
  if (d.reason === 'extra') {
    if (stroke === 'g' && CJ_STEPS[d.step].ks.includes('g')) return count + ' · Ghostnote nur leicht antippen.';
    return count + (CJ_STEPS[d.step].ks.includes(stroke) ? ' · Nur einmal anschlagen.' : ' · Pause lassen und weiterzählen.');
  }
  const action = { wrong: 'Schlagart beachten', miss: 'Schlag fehlt', early: 'etwas später', late: 'etwas früher' };
  return count + ' · ' + CJ_ST[stroke].n + ' ' + (cjHand(G, d.i) === 'R' ? 'rechts' : 'links') + ' · ' + action[d.reason];
}
function cjCoachRender() {
  const active = CJ.drills[cjDrillKey()], list = $('cjDrills');
  const message = !CJ.play ? 'Aktiviere „Mitspielen“, um schwierige Stellen zu finden.' :
    active ? (CJS.ready ? 'Bereit fürs Zieltempo.' : CJS.slow ? 'Spiele zwei sichere Takte am Stück.' :
      'Triff die markierte Stelle zwei Takte in Folge bei ' + active.bpm + ' BPM.') :
    'Wenn dieselbe Stelle zweimal hakt, kannst du den Takt hier langsamer üben.';
  if ($('cjHint').textContent !== message) $('cjHint').textContent = message;
  for (const cell of $('cjRow').querySelectorAll('.cj-cell')) {
    cell.classList.toggle('focus', CJ.play && +cell.dataset.i === active?.i);
  }
  $('cjTip').textContent = active && CJ.play ? 'Fokus auf ' + cjAdvice(cjCur(), active) : cjCur().tip;
  list.replaceChildren();
  for (const [key, d] of Object.entries(CJ.drills)) {
    const G = CJ_GR.find(g => key === g.id + ':' + d.step);
    const current = key === cjDrillKey();
    if (CJS.slow && !current) continue;
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.key = key;
    b.textContent = current && (CJS.slow || CJS.ready) ? 'Zurück zu ' + d.bpm + ' BPM' :
      (current ? 'Takt wiederholen' : G.n + ' · Schritt ' + (d.step + 1) + ' · ' + cjCount(G, d.i)) + ' · ' + cjDrillTempo(d.bpm) + ' BPM';
    if (current) list.prepend(b); else list.append(b);
  }
}
function cjRepeat(key) {
  const d = CJ.drills[key];
  if (!d || CJM.pending) return;
  if (CJM.calStage) { toast('Bitte zuerst Bass und Slap einmessen.'); return; }
  const slow = !CJS.slow && !(CJS.ready && key === cjDrillKey()) && cjDrillTempo(d.bpm) < d.bpm;
  cjStop();
  CJ.step = d.step; CJ.bpm = d.bpm; CJ.play = true;
  CJ.gr = key.split(':')[0]; CJ.lvl = cjCur().l;
  cjSave(); cjModeSet('grooves'); cjStart(slow);
  $('cjRow').scrollIntoView({ block: 'start' });
}
$('cjDrills').addEventListener('click', e => {
  const button = e.target.closest('button');
  if (button) cjRepeat(button.dataset.key);
});
function cjLearn(errors, fine) {
  const key = cjDrillKey(), current = CJ.drills[key];
  const repeated = errors.find(e => CJS.previous.some(p => p.i === e.i));
  CJS.previous = errors;
  if (!current && repeated) {
    CJ.drills[key] = { ...repeated, step: CJ.step, bpm: CJ.bpm };
    cjSave(); cjCoachRender();
  }
  const target = CJ.drills[key];
  const secure = fine && (!target || !errors.some(e => e.i === target.i));
  CJS.good = secure ? CJS.good + 1 : 0;
  if (CJS.good < 2) return false;
  if (CJS.slow || (target && CJ.bpm < target.bpm)) {
    if (!CJS.ready) {
      CJS.ready = true; cjCoachRender();
      $('cjStatus').textContent = 'Zwei sichere Takte. Unten zum Zieltempo zurückkehren.';
    }
    return false;
  }
  if (target) { delete CJ.drills[key]; cjSave(); cjCoachRender(); }
  if (CJS.awarded) return false;
  CJS.awarded = true;
  return true;
}
async function cjStart(slow = false) {
  if (CJS.on || !audioContext()) return;
  if (CJM.calStage) { toast('Bitte zuerst Bass und Slap einmessen.'); return; }
  const request = ++CJS.request;
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) { return; } }
  if (request !== CJS.request) return;
  cjLoad(); stopTone(); metroStop(); if (RH_OK) rhStop();
  const G = cjCur();
  const bpm = slow ? cjDrillTempo(CJ.bpm) : CJ.bpm;
  $('cjBpm').textContent = bpm;
  Object.assign(CJS, { on: true, G, slow, ready: false, awarded: false, previous: [], sd: 60 / bpm / G.g, taps: [], judged: -1, marks: {}, good: 0, stat: { ok: 0, n: 0 } });
  const barLen = G.s.length * CJS.sd, beat = G.g * CJS.sd;
  const tc = ctx.currentTime + 0.25;
  for (let b = 0; b < G.beats; b++) cjClick(tc + b * beat, b === 0);   // one bar to count in
  CJS.count = tc; CJS.t0 = tc + barLen; CJS.next = CJS.t0; CJS.j = 0;
  CJR.ev = [];
  cjTick(); CJS.timer = setInterval(cjTick, 25);
  const s = $('cjStart'); s.classList.add('on'); s.querySelector('span').textContent = 'Stopp'; s.querySelector('use').setAttribute('href', '#i-stop');
  $('cjStatus').textContent = CJ.play ? (CJM.on ? 'Spiel auf deinem Cajon mit.' : 'Tipp unten Bass, oben Slap: auf dem Cajon oder den Flächen.') : '';
  cjRowMarks(); cjCoachRender();
  lockScreen(); cjLoop();
}
function cjStop() {
  CJS.request++;
  cjPreviewId++;
  if (cjPreviewNotes.length) {
    stopPreview(cjPreviewNotes);
    CJR.ev = []; CJR.ripples = [];
  }
  if (!CJS.on) return;
  CJS.on = false; clearInterval(CJS.timer);
  CJS.slow = false; CJS.ready = false; $('cjBpm').textContent = CJ.bpm; cjCoachRender();
  for (const x of pending) if (ctx && x.t > ctx.currentTime) { try { x.o.stop(); } catch (e) {} }
  pending.length = 0;
  const s = $('cjStart'); s.classList.remove('on'); s.querySelector('span').textContent = 'Start'; s.querySelector('use').setAttribute('href', '#i-play');
  $('cjPhase').textContent = ''; cjRowHi(-1);
  if (CJS.stat.n) $('cjStatus').textContent = `Insgesamt ${CJS.stat.ok} von ${CJS.stat.n} genau (${Math.round(CJS.stat.ok / CJS.stat.n * 100)} %)`;
  CJR.ev = []; cjDirty();
}
function cjRestart() { if (CJS.on) { cjStop(); cjStart(); } }
function cjTick() {
  if (!CJS.on) return;
  while (pending.length && pending[0].t < ctx.currentTime - 0.3) pending.shift();
  const G = CJS.G, L = G.s.length, sd = CJS.sd;
  while (CJS.next < ctx.currentTime + 0.15) {
    const t = CJS.next, i = CJS.j % L, k = G.s[i];
    if (k !== '-' && cjOn(k) && CJ.guide && !CJM.on) cjSound(k, t, CJ.play ? 0.55 : 1);
    if (CJ.click && i % G.g === 0) cjClick(t, i === 0);
    CJS.j++; CJS.next = CJS.t0 + CJS.j * sd;
  }
}
function cjPlayFrame(now) {
  const G = CJS.G, L = G.s.length, sd = CJS.sd;
  if (now < CJS.t0) {
    const b = Math.floor((now - CJS.count) / (G.g * sd));
    $('cjPhase').textContent = b >= 0 ? 'Einzählen  ' + (b + 1) : '';
    cjRowHi(-1); return;
  }
  const j = Math.floor((now - CJS.t0) / sd), i = j % L, bar = Math.floor(j / L);
  const ph = CJ.mode === 'grooves' ? `Schritt ${CJ.step + 1} · ${CJ_STEPS[CJ.step].n}` : '';
  if ($('cjPhase').textContent !== ph) $('cjPhase').textContent = ph;
  cjRowHi(G.s[i] !== '-' && cjOn(G.s[i]) ? i : -1, i);

  // judge each bar shortly after it ends
  if (CJ.play) for (let b = CJS.judged + 1; b < bar; b++) cjJudge(b);
  for (const e of CJR.ev) if (e.you && !e.rip && e.t <= now + cjLat()) e.rip = true;
}
function cjExpected(b) {
  const G = CJS.G, L = G.s.length, sd = CJS.sd, ex = [];
  for (let i = 0; i < L; i++) {
    const k = G.s[i]; if (k === '-' || !cjOn(k)) continue;
    ex.push({ i, k: k === 'S' ? 'S' : k === 'g' ? 'g' : 'B', t: CJS.t0 + (b * L + i) * sd });
  }
  return ex;
}
function cjInput(k, x, y, hand) {   // a stroke from the screen, keys or the microphone
  if (!audioContext()) return;
  if (ctx.state !== 'running') ctx.resume();
  const src = x === 'mic' ? 'mic' : 'tap';
  if (src !== 'mic') {
    cjSound(k === '?' ? 'B' : k, ctx.currentTime);
    if (!CJS.on) { cjStrike0(k, x, y, hand); return; }
    cjRipple(k === '?' ? 'B' : k, x != null && x !== 'mic' ? (x < 0 ? 'R' : 'L') : (k === 'S' ? 'L' : 'R'), 0, true, typeof x === 'number' ? x : null, typeof y === 'number' ? y : null);
  } else if (!CJS.on) { cjStrike0(k === '?' ? 'B' : k, null, null, null, true); return; }
  else cjRipple(k === '?' ? 'B' : k, k === 'S' ? 'L' : 'R', 0, true);
  if (!CJ.play) return;
  const t = src === 'mic' ? y : ctx.currentTime - cjLat() - 0.012;
  CJS.taps.push({ t, k });
}
function cjStrike0(k, x, y, hand, silent) {   // free playing while stopped: the nearer hand plays
  const h = hand || (typeof x === 'number' ? (x < 0 ? 'R' : 'L') : (k === 'S' ? 'L' : 'R'));
  const t = ctx.currentTime;
  CJR.ev.push({ t: t - 0.001, k, h }); CJR.ev = CJR.ev.filter((e) => e.t > t - 3);
  CJR.until = Math.max(CJR.until, t + 0.6);
  cjRipple(k, h, 0, true, typeof x === 'number' ? x : null, typeof y === 'number' ? y : null);
  if (silent) return;
}
function cjJudge(b) {
  CJS.judged = b;
  const ex = cjExpected(b), G = CJS.G, sd = CJS.sd, L = G.s.length;
  const b0 = CJS.t0 + b * L * sd - sd * 0.5, b1 = b0 + L * sd;
  const taps = CJS.taps.filter((x) => x.t >= b0 && x.t < b1);
  CJS.taps = CJS.taps.filter(x => x.t >= b1);
  if (!taps.length) { CJS.previous = []; CJS.marks = {}; cjRowMarks(); $('cjStatus').textContent = CJM.on ? 'Ich höre nichts. Näher ans Handy oder neu einmessen.' : 'Mitspielen: unten tippen für Bass, oben für Slap.'; CJS.good = 0; return; }
  const used = new Set(), marks = {}, c = { ok: 0, early: 0, late: 0, wrong: 0, miss: 0 };
  const win = Math.min(0.14, sd * 0.5), good = Math.max(0.04, Math.min(0.065, sd * 0.3));
  const must = ex.filter((e) => e.k !== 'g');
  for (const e of must) {
    let best = -1, bd = Infinity;
    taps.forEach((x, n) => { if (used.has(n)) return; const d = Math.abs(x.t - e.t); if (d < bd && d <= win) { bd = d; best = n; } });
    if (best < 0) { marks[e.i] = 'miss'; c.miss++; continue; }
    used.add(best);
    const x = taps[best], d = x.t - e.t;
    if (x.k !== '?' && x.k !== e.k && !(x.k === 'g' && e.k === 'S')) { marks[e.i] = 'wrong'; c.wrong++; continue; }
    const r = Math.abs(d) <= good ? 'ok' : d < 0 ? 'early' : 'late';
    marks[e.i] = r; c[r]++;
  }
  const errors = must.filter(e => marks[e.i] !== 'ok').map(e => ({ i: e.i, reason: marks[e.i] }));
  let extra = 0;
  taps.forEach((x, n) => {
    if (used.has(n) || ex.some(e => e.k === 'g' && Math.abs(x.t - e.t) < win)) return;
    extra++;
    const i = Math.min(L - 1, Math.floor((x.t - b0) / sd));
    errors.push({ i, reason: 'extra' });
  });
  CJS.marks = marks; cjRowMarks();
  const n = must.length; CJS.stat.ok += c.ok; CJS.stat.n += n + extra;
  const parts = [];
  if (c.early) parts.push(`${c.early} zu früh`); if (c.late) parts.push(`${c.late} zu spät`);
  if (c.wrong) parts.push(`${c.wrong} falscher Schlag`); if (c.miss) parts.push(`${c.miss} fehlt`); if (extra) parts.push(`${extra} zu viel`);
  $('cjStatus').textContent = !parts.length ? `Alles genau, ${n} von ${n}!` : `${c.ok} von ${n} genau, ` + parts.join(', ');
  const fine = !c.miss && !c.wrong && !extra && c.ok >= n * 0.8;
  if (CJ.mode === 'grooves' && cjLearn(errors, fine)) {
    const G2 = cjCur(), was = CJ.done[G2.id] || 0;
    if (CJ.step + 1 > was) { CJ.done[G2.id] = CJ.step + 1; cjSave(); cjStepsRender(); cjListRender(); }
    if (CJ.step < CJ_STEPS.length - 1) toast(`Schritt ${CJ.step + 1} sitzt!`, 'Weiter', () => cjStepSet(CJ.step + 1, true));
    else toast(`${G2.n} sitzt im Tempo!`);
  }
}

// ---- notation row ----
function cjRowHtml(G) {
  let s = '';
  for (let b = 0; b < G.beats; b++) {
    s += '<span class="cj-beat">';
    for (let q = 0; q < G.g; q++) {
      const i = b * G.g + q, k = G.s[i], on = k !== '-' && cjOn(k);
      s += `<span class="cj-cell${on ? '' : ' off'}" data-i="${i}"><small>${G.id === 'six8' || q === 0 ? cjCount(G, i) : cjCount(G, i).slice(1)}</small>`
        + (k === '-' ? '<i class="cj-k rest"></i>' : `<i class="cj-k k${k === 'g' ? 'g' : k}">${k === 'g' ? 'g' : k}</i>`)
        + `<em>${k === '-' ? '' : cjHand(G, i)}</em></span>`;
    }
    s += '</span>';
  }
  return s;
}
function cjRowRender() { const G = cjCur(); const r = $('cjRow'); r.innerHTML = cjRowHtml(G); r.classList.toggle('dense', G.s.length > 12); CJS.hiKey = ''; CJS.marks = {}; cjRowMarks(); cjCoachRender(); }
function cjRowHi(i, pos) {
  const key = i + ':' + (pos == null ? -1 : pos); if (CJS.hiKey === key) return; CJS.hiKey = key;
  for (const e of $('cjRow').querySelectorAll('.cj-cell')) { const n = +e.dataset.i; e.classList.toggle('on', n === i); e.classList.toggle('now', n === pos); }
}
function cjRowMarks() {
  for (const e of $('cjRow').querySelectorAll('.cj-cell')) { e.classList.remove('ok', 'early', 'late', 'wrong', 'miss'); const m = CJS.marks[e.dataset.i]; if (m) e.classList.add(m); }
}

// ---- screens ----
function cjModeSet(m) {
  if (m !== CJ.mode) cjStop();
  if (m !== 'grooves' && (CJM.on || CJM.pending)) cjMicOff();
  CJ.mode = m; cjSave();
  for (const b of $('cjMode').children) b.setAttribute('aria-checked', b.dataset.m === m ? 'true' : 'false');
  $('cjStrokes').hidden = m !== 'strokes'; $('cjGrooves').hidden = m !== 'grooves';
  if (m === 'strokes') cjStrokesRender(); else { cjLvlsRender(); cjListRender(); cjStepsRender(); cjRowRender(); cjTogsSync(); }
  cjDirty();
}
function cjStrokesRender() {
  $('cjCards').innerHTML = Object.keys(CJ_ST).map((k) => `<button type="button" class="cj-card${k === CJ.sel ? ' cur' : ''}" data-k="${k}" aria-pressed="${k === CJ.sel}"><i class="cj-k k${k}">${k}</i><span><b>${CJ_ST[k].n}</b><small>${CJ_ST[k].where}</small></span></button>`).join('');
  const st = CJ_ST[CJ.sel];
  $('cjHow').innerHTML = `<b>${st.n}</b><p>${st.how}</p>`;
}
function cjLvlsRender() {
  $('cjLvls').innerHTML = CJ_LVLS.map((n, i) => {
    const all = CJ_GR.filter((g) => g.l === i), done = all.length && all.every((g) => (CJ.done[g.id] || 0) >= 4);
    return `<button type="button" data-l="${i}" class="${i === CJ.lvl ? 'cur' : ''}${done ? ' ok' : ''}" aria-pressed="${i === CJ.lvl}">${i + 1} ${n}</button>`;
  }).join('');
  const c = $('cjLvls').querySelector('.cur'); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function cjListRender() {
  $('cjList').innerHTML = CJ_GR.filter((g) => g.l === CJ.lvl).map((g) => `<button type="button" data-g="${g.id}" class="${g.id === CJ.gr ? 'cur' : ''}${(CJ.done[g.id] || 0) >= 4 ? ' ok' : ''}" aria-pressed="${g.id === CJ.gr}">${g.n}</button>`).join('');
}
function cjStepsRender() {
  const G = cjCur(), d = CJ.done[G.id] || 0;
  $('cjSteps').innerHTML = CJ_STEPS.map((s, i) => `<button type="button" data-s="${i}" class="${i === CJ.step ? 'cur' : ''}${i < d ? ' ok' : ''}" aria-pressed="${i === CJ.step}"><b>${i + 1}</b><span>${s.n}</span></button>`).join('');
  $('cjBpm').textContent = CJS.slow ? cjDrillTempo(CJ.bpm) : CJ.bpm;
}
function cjGrooveSet(id) {
  CJ.gr = id; const G = cjCur(); CJ.step = Math.min(CJ.done[id] || 0, CJ_STEPS.length - 1); CJ.bpm = cjBpmFor(G, CJ.step); cjSave();
  cjListRender(); cjStepsRender(); cjRowRender(); $('cjStatus').textContent = '';
  cjRestart(); cjDirty();
}
function cjStepSet(i, go) {
  CJ.step = i; CJ.bpm = cjBpmFor(cjCur(), i); cjSave(); cjStepsRender(); cjRowRender();
  if (CJS.on) cjRestart(); else if (go) cjStart(); else $('cjStatus').textContent = '';
}
function cjTempo(d) { if (CJS.slow) { toast('Für Tempoänderungen erst die Wiederholung stoppen.'); return; } CJ.bpm = Math.max(40, Math.min(200, CJ.bpm + d)); $('cjBpm').textContent = CJ.bpm; cjSave(); cjRestart(); }
function cjTogsSync() {
  $('cjTPlay').setAttribute('aria-pressed', CJ.play ? 'true' : 'false');
  $('cjTGuide').setAttribute('aria-pressed', CJ.guide && !CJM.on ? 'true' : 'false');
  $('cjTClick').setAttribute('aria-pressed', CJ.click ? 'true' : 'false');
  $('cjTMic').setAttribute('aria-pressed', CJM.on ? 'true' : 'false');
  $('cjPads').hidden = !CJ.play || CJM.on;
  cjCoachRender();
}
function cjOpen() {
  if (!CJR.cv) {
    CJR.cv = $('cjCv'); CJR.c = CJR.cv.getContext('2d');
    if (window.ResizeObserver) new ResizeObserver(cjResize).observe(CJR.cv); else addEventListener('resize', cjResize);
  }
  cjColors();
  if (!CJ.bpm) CJ.bpm = cjBpmFor(cjCur(), CJ.step);
  for (const b of $('cjViews').children) b.setAttribute('aria-checked', b.dataset.v === CJ.view ? 'true' : 'false');
  cjModeSet(CJ.mode); cjResize(); cjLoad();
}
$('cjMode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) cjModeSet(b.dataset.m); });
$('cjViews').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) cjView(b.dataset.v); });
$('cjCards').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; CJ.sel = b.dataset.k; cjSave(); cjStrokesRender(); cjDemo(CJ.sel); cjDirty(); });
$('cjAgain').addEventListener('click', () => cjDemo(CJ.sel));
$('cjLvls').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; CJ.lvl = +b.dataset.l; cjSave(); cjLvlsRender(); const g = CJ_GR.find((x) => x.l === CJ.lvl); if (g) cjGrooveSet(g.id); });
$('cjList').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) cjGrooveSet(b.dataset.g); });
$('cjSteps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) cjStepSet(+b.dataset.s, false); });
$('cjStart').addEventListener('click', () => (CJS.on ? cjStop() : cjStart()));
$('cjSlower').addEventListener('click', () => cjTempo(-4));
$('cjFaster').addEventListener('click', () => cjTempo(4));
$('cjTPlay').addEventListener('click', () => { CJ.play = !CJ.play; const resume = CJS.on; if (resume) cjStop(); if (!CJ.play && (CJM.on || CJM.pending)) cjMicOff(); cjSave(); cjTogsSync(); CJS.marks = {}; cjRowMarks(); $('cjStatus').textContent = CJ.play ? 'Tipp unten Bass, oben Slap: auf dem Cajon oder den Flächen.' : ''; if (resume) cjStart(); cjDirty(); });
$('cjTGuide').addEventListener('click', () => { if (CJM.on) { toast('Mit Mikrofon spielt die App nur den Klick, sonst hört sie sich selbst.'); return; } CJ.guide = !CJ.guide; cjSave(); cjTogsSync(); });
$('cjTClick').addEventListener('click', () => { CJ.click = !CJ.click; cjSave(); cjTogsSync(); });
$('cjTMic').addEventListener('click', () => (CJM.on ? cjMicOff() : cjMicOn()));
for (const b of $('cjPads').children) b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 90); cjInput(b.dataset.k); });
// the canvas: tap the plate to play it, drag beside it to turn the cajon
(function () {
  const cv = $('cjCv');
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, hit = cjPick(x, y);
    if (hit) { e.preventDefault(); cjInput(hit.k, hit.x, hit.y); return; }
    CJR.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    cjLoop();
  });
  cv.addEventListener('pointermove', (e) => {
    const d = CJR.drag; if (!d || d.id !== e.pointerId) return;
    const c = CJR.cam; CJR.tgt = null;
    c.yaw = (c.yaw - (e.clientX - d.x) * 0.45 + 360) % 360;
    c.pitch = Math.max(-4, Math.min(84, c.pitch + (e.clientY - d.y) * 0.35));
    d.x = e.clientX; d.y = e.clientY;
    if (CJ.view) { CJ.view = ''; for (const b of $('cjViews').children) b.setAttribute('aria-checked', 'false'); }
    cjDirty();
  });
  const end = (e) => { if (CJR.drag && CJR.drag.id === e.pointerId) { CJR.drag = null; } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
})();
document.addEventListener('keydown', (e) => {
  if (e.repeat || document.querySelector('.sheet-bg:not([hidden])') || $('prCajon').hidden || !isPrV(view) || (e.target.closest && e.target.closest('input, textarea'))) return;
  if (e.target.closest?.('#cjPads button') && (e.key === ' ' || e.key === 'Enter')) {
    e.preventDefault(); cjInput(e.target.dataset.k); return;
  }
  const k = { f: 'B', F: 'B', ArrowLeft: 'B', j: 'S', J: 'S', ArrowRight: 'S' }[e.key];
  if (k) { e.preventDefault(); cjInput(k); }
});

// ---- microphone: a real cajon (bass and slap told apart by how bright the hit is) ----
const CJM = { request: 0, pending: false, on: false, stream: null, own: false, an: null, buf: null, last: 0, floor: 0.01, pend: null, lastOn: 0, cal: null, calN: { B: [], S: [] } };
function cjFft(re, im) {   // in place, length a power of two
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, ai = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k + len / 2] = re[i + k] - ar; im[i + k + len / 2] = im[i + k] - ai; re[i + k] += ar; im[i + k] += ai;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function cjFeature(seg, sr) {   // log ratio of bright (1.2–6 kHz) to low (50–250 Hz) energy in the first 40 ms
  const n = 2048, re = new Float32Array(n), im = new Float32Array(n), m = Math.min(n, seg.length);
  for (let i = 0; i < m; i++) re[i] = seg[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / m));
  cjFft(re, im);
  let lo = 1e-9, hi = 1e-9; const bw = sr / n;
  for (let k = 1; k < n / 2; k++) { const f = k * bw, p = re[k] * re[k] + im[k] * im[k]; if (f >= 50 && f <= 250) lo += p; else if (f >= 1200 && f <= 6000) hi += p; }
  return Math.log10(hi / lo);
}
async function cjMicOn() {
  if (!audioContext() || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('Das Mikrofon geht nur über eine sichere (https) Adresse.'); return; }
  if (CJM.pending || CJM.on) return;
  const request = ++CJM.request;
  CJM.pending = true;
  $('cjTMic').disabled = true;
  try {
    if (ctx.state !== 'running') await ctx.resume();
    if (request !== CJM.request) return;
    const shared = stream && stream.active;
    const st = shared ? stream : await navigator.mediaDevices.getUserMedia({ audio: {
      echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (request !== CJM.request || document.hidden || $('prCajon').hidden || CJ.mode !== 'grooves') {
      if (!shared) st.getTracks().forEach(track => track.stop());
      return;
    }
    CJM.own = !shared;
    CJM.stream = st; CJM.an = ctx.createAnalyser(); CJM.an.fftSize = 8192; CJM.an.smoothingTimeConstant = 0;
    CJM.source = ctx.createMediaStreamSource(st);
    CJM.source.connect(CJM.an);
    CJM.buf = new Float32Array(CJM.an.fftSize); CJM.last = ctx.currentTime; CJM.on = true; CJM.pend = null;
  } catch (e) {
    if (request === CJM.request) { cjMicOff(); toast('Mikrofon nicht verfügbar. Bitte die Berechtigung prüfen.'); }
    return;
  } finally {
    if (request === CJM.request) { CJM.pending = false; $('cjTMic').disabled = false; }
  }
  CJ.play = true; cjSave(); cjTogsSync();
  const cal = CJ.cal && Number.isFinite(CJ.cal.B) && Number.isFinite(CJ.cal.S) && Number.isFinite(CJ.cal.pk) ? CJ.cal : null;
  if (cal) { CJM.cal = cal; $('cjStatus').textContent = 'Mikrofon an. Kopfhörer für den Klick sind am besten.'; $('cjCal').hidden = false; }
  else cjCalStart();
  cjLoop();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (CJM.on || CJM.pending)) { cjStop(); cjMicOff(); }
});
function cjMicOff() {
  CJM.request++; CJM.pending = false; $('cjTMic').disabled = false;
  CJM.source?.disconnect(); CJM.source = null;
  $('cjStatus').textContent = 'Mikrofon aus.';
  CJM.on = false; CJM.calStage = null;
  if (CJM.own && CJM.stream) for (const t of CJM.stream.getTracks()) t.stop();
  CJM.stream = null; CJM.an = null; $('cjCal').hidden = true; cjTogsSync();
}
function cjCalStart() {
  cjStop();
  CJM.calStage = 'B'; CJM.calN = { B: [], S: [] }; CJM.cal = null;
  $('cjCal').hidden = false;
  $('cjStatus').textContent = 'Einmessen: spiel 4 Bässe in der Mitte, mit Pausen.';
}
function cjCalAdd(f, pk) {
  const L = CJM.calN[CJM.calStage]; L.push({ f, pk });
  if (CJM.calStage === 'B') {
    $('cjStatus').textContent = L.length < 4 ? `Bass ${L.length} von 4 …` : 'Jetzt 4 Slaps oben an der Kante.';
    if (L.length >= 4) CJM.calStage = 'S';
  } else {
    $('cjStatus').textContent = L.length < 4 ? `Slap ${L.length} von 4 …` : '';
    if (L.length >= 4) {
      const mean = (a) => a.reduce((s, x) => s + x.f, 0) / a.length, B = mean(CJM.calN.B), S = mean(CJM.calN.S);
      const pk = Math.min(...CJM.calN.B.map((x) => x.pk), ...CJM.calN.S.map((x) => x.pk));
      CJM.calStage = null;
      if (S - B < 0.25) { $('cjStatus').textContent = 'Bass und Slap klingen für das Mikrofon zu ähnlich. Ich werte nur das Timing.'; CJM.cal = { B, S: B + 10, pk, same: true }; }
      else { CJM.cal = { B, S, pk }; $('cjStatus').textContent = 'Eingemessen. Jetzt Start tippen und mitspielen.'; }
      CJ.cal = CJM.cal; cjSave();
    }
  }
}
function cjMicFrame() {
  const an = CJM.an; if (!an) return;
  const sr = ctx.sampleRate, buf = CJM.buf, N = buf.length, end = ctx.currentTime;
  an.getFloatTimeDomainData(buf);
  const fresh = Math.min(N, Math.round((end - CJM.last) * sr)); CJM.last = end;
  // a waiting hit: classify once 40 ms after its start are in
  if (CJM.pend && end - CJM.pend.t >= 0.045) {
    const st = N - Math.round((end - CJM.pend.t) * sr);
    if (st >= 0) {
      const seg = buf.subarray(st, Math.min(N, st + Math.round(0.04 * sr)));
      let pk = 0; for (let i = 0; i < seg.length; i++) pk = Math.max(pk, Math.abs(seg[i]));
      const f = cjFeature(seg, sr);
      if (CJM.calStage) cjCalAdd(f, pk);
      else if (CJM.cal && pk >= CJM.cal.pk * 0.25) {
        const c = CJM.cal, mid = (c.B + c.S) / 2, sure = Math.abs(f - mid) > (c.S - c.B) * 0.15;
        const k = c.same || !sure ? '?' : f > mid ? 'S' : 'B';
        cjInput(k, 'mic', CJM.pend.t - cjLat() - 0.02);
      }
    }
    CJM.pend = null;
  }
  if (CJM.pend) return;
  let rms = 0, env = CJM.env || 0;
  const thr = Math.max(0.03, CJM.floor * 5, CJM.cal && !CJM.calStage ? CJM.cal.pk * 0.2 : 0), dec = Math.exp(-1 / (0.03 * sr)), D = Math.round(0.005 * sr);
  for (let i = N - fresh; i < N; i++) {
    const a = Math.abs(buf[i]); rms += a * a;
    // a new hit rises well above what is still ringing from the last one
    if (a > thr && a > env * 2.2 && !CJM.pend) {
      const t = end - (N - i) / sr;
      if (t - CJM.lastOn > 0.07) { CJM.lastOn = t; CJM.pend = { t: t - 0.002 }; }
    }
    env = Math.max(Math.abs(buf[Math.max(0, i - D)]), env * dec);   // what rang 5 ms ago
  }
  CJM.env = env;
  const fr = Math.sqrt(rms / Math.max(1, fresh));   // background level: falls fast, rises slowly (ringing hits don't count)
  CJM.floor = fr < CJM.floor ? CJM.floor * 0.8 + fr * 0.2 : CJM.floor * 0.995 + fr * 0.005;
}
$('cjCalBtn').addEventListener('click', cjCalStart);
CJ_OK = true;
return { cjStop, cjOpen, CJM, cjMicOff };
})()

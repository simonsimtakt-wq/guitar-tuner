// Üben › Rhythmus: kommt erst beim ersten Öffnen (lzLoad in index.html) und läuft mit direktem eval im
// Hauptskript, sieht also dessen Namen. Gibt zurück, was das Hauptskript von hier aufruft.
(() => {
/* ================================================================
   Üben › Rhythmus: Rhythmus-Bausteine (je ein Schlag) mit Silben, Übersichtstafel,
   Bausteine und zusammengesetzte Takte vorspielen und nachklopfen.
   Ein Baustein ist das Raster eines Schlags: vier Sechzehntel ('1010') oder drei
   Triolenachtel ('t101'). Wie auf Schlagzeug-Lesetafeln klingt ein Ton bis zum nächsten,
   Pausen stehen nur vorn. Alle 16 Sechzehntel-Kombinationen kommen vor.
   ================================================================ */
const RH_LVLS = [
  { n: 'Viertel & Achtel', b: ['1000', '1010', '0000'] },
  { n: 'Sechzehntel', b: ['1111', '1011', '1110'] },
  { n: 'Punktiert', b: ['1001', '1100', '1101'] },
  { n: 'Nach der Pause', b: ['0010', '0011', '0111', '0110'] },
  { n: 'Zwischen den Achteln', b: ['0100', '0001', '0101'] },
  { n: 'Triolen', b: ['t111', 't101', 't110', 't011'] },
];
const RH_SYL = {
  gordon: { n: 'Gordon', 4: ['du', 'ta', 'de', 'ta'], 3: ['du', 'da', 'di'] },
  taka: { n: 'Takadimi', 4: ['ta', 'ka', 'di', 'mi'], 3: ['ta', 'ki', 'da'] },
  count: { n: 'Zählen', 4: ['#', 'e', '+', 'e'], 3: ['#', 'tri', 'ol'] },
};
const RH = loadSaved('rhythm.prefs', { mode: 'chart', syl: 'gordon', bpm: 70, demo: true, ramp: false, lvl: 0, upto: 1, best: {} });
if (!RH_SYL[RH.syl]) RH.syl = 'gordon';
if (!['chart', 'blocks', 'bars'].includes(RH.mode)) RH.mode = 'chart';
RH.bpm = Math.max(40, Math.min(160, Math.round(RH.bpm) || 70));
for (const k of ['lvl', 'upto']) RH[k] = Math.max(0, Math.min(RH_LVLS.length - 1, Math.round(RH[k]) || 0));
RH.demo = RH.demo !== false && RH.demo !== 'false'; RH.ramp = RH.ramp === true || RH.ramp === 'true';
function rhSave() { return saveEntries([['rhythm.prefs', JSON.stringify(RH)]]); }

function rhGrid(id) {
  const div = id[0] === 't' ? 3 : 4, s = div === 3 ? id.slice(1) : id;
  const hits = [...s].map((c) => c === '1');
  const notes = [];
  hits.forEach((h, i) => { if (h) notes.push({ s: i, d: 0 }); });
  notes.forEach((n, i) => { n.d = (i + 1 < notes.length ? notes[i + 1].s : div) - n.s; });
  return { div, hits, notes, lead: notes.length ? notes[0].s : div };
}
const rhX = (s, div) => (s + 0.5) * 100 / div;
function rhSylOf(beat, s, div) { const v = RH_SYL[RH.syl][div][s]; return v === '#' ? String(beat + 1) : v; }

// one beat in notation, 100 × 68 units, drawn in currentColor
function rhSvg(id, o = {}) {
  const g = rhGrid(id), div = g.div, HY = 52, TOP = 17, SW = 1.7;
  let s = '';
  const head = (x, i) => `<ellipse class="h" data-s="${i}" cx="${x}" cy="${HY}" rx="6.4" ry="4.7" transform="rotate(-22 ${x} ${HY})" fill="currentColor"/>`;
  const r8 = (x) => `<circle cx="${x - 2.5}" cy="30" r="2.9" fill="currentColor"/><path d="M${x - 2.5} 32.5 Q${x + 1.5} 33.5 ${x + 5} 28.5 L${x} 47" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
  const r16 = (x) => `<circle cx="${x - 1.5}" cy="27" r="2.7" fill="currentColor"/><circle cx="${x - 3.5}" cy="36" r="2.7" fill="currentColor"/><path d="M${x - 1.5} 29.3 Q${x + 2.5} 30 ${x + 6} 24.5 L${x - 1} 52 M${x - 3.5} 38.3 Q${x + .5} 39 ${x + 3.8} 34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
  const r4 = (x) => `<path d="M${x - 3} 22 L${x + 4} 31 L${x - 2} 37 L${x + 4} 44 Q${x - 5} 41 ${x} 51" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  // rests in front
  if (!g.notes.length) s += r4(50);
  else if (div === 4) { if (g.lead === 1) s += r16(rhX(0, 4)); else if (g.lead === 2) s += r8(rhX(0.5, 4)); else if (g.lead === 3) s += r8(rhX(0, 4)) + r16(rhX(2, 4)); }
  else if (g.lead === 1) s += r8(rhX(0, 3)); else if (g.lead === 2) s += r8(rhX(0, 3)) + r8(rhX(1, 3));
  // value of each note: 4 = quarter (no beam), 2 = eighth, 1 = sixteenth; dotted if 3 sixteenths
  const val = (n) => (div === 4 ? (n.d === 4 ? 4 : n.d === 1 ? 1 : 2) : (n.d >= 2 ? 4 : 2));
  const bm = g.notes.filter((n) => val(n) < 4);
  const sx = (n) => rhX(n.s, div) + 5.7;
  for (const n of g.notes) {
    const x = rhX(n.s, div);
    s += head(x, n.s) + `<line x1="${x + 5.7}" y1="${HY - 1}" x2="${x + 5.7}" y2="${TOP}" stroke="currentColor" stroke-width="${SW}"/>`;
    if (div === 4 && n.d === 3) s += `<circle cx="${x + 11}" cy="${HY + 1}" r="1.9" fill="currentColor"/>`;
    if (o.marks && o.marks[n.s]) s += `<circle class="mk ${o.marks[n.s]}" cx="${x}" cy="${HY + 11}" r="3.2"/>`;
  }
  const flag = (x, y) => `<path d="M${x} ${y} q1 6 7 9 q2 3 -1 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`;
  if (bm.length === 1) {
    const n = bm[0]; s += flag(sx(n), TOP); if (val(n) === 1) s += flag(sx(n), TOP + 7);
  } else if (bm.length > 1) {
    const a = sx(bm[0]) - SW / 2, b = sx(bm[bm.length - 1]) + SW / 2;
    s += `<rect x="${a}" y="${TOP}" width="${b - a}" height="4.2" fill="currentColor"/>`;
    bm.forEach((n, i) => {
      if (val(n) !== 1) return;
      const nx = bm[i + 1];
      if (nx && val(nx) === 1) { s += `<rect x="${sx(n) - SW / 2}" y="${TOP + 7}" width="${sx(nx) - sx(n) + SW}" height="4.2" fill="currentColor"/>`; return; }
      if (i > 0 && val(bm[i - 1]) === 1) return;   // already joined to the left
      const left = i === bm.length - 1, w = 7;
      s += `<rect x="${left ? sx(n) - w : sx(n) - SW / 2}" y="${TOP + 7}" width="${w + SW / 2}" height="4.2" fill="currentColor"/>`;
    });
  }
  if (div === 3) s += `<text x="50" y="10" text-anchor="middle" font-size="11" font-weight="700" font-style="italic" fill="currentColor">3</text><path d="M14 8v3h24M62 11h24v-3" fill="none" stroke="currentColor" stroke-width="1.1"/>`;
  return `<svg class="rh-n" viewBox="0 0 100 68" aria-hidden="true">${s}</svg>`;
}
function rhSyHtml(id, beat) {
  const g = rhGrid(id);
  return '<div class="rh-sy">' + g.hits.map((h, i) => `<span data-s="${i}"${h ? ' class="hit"' : ''}>${rhSylOf(beat, i, g.div)}</span>`).join('') + '</div>';
}
function rhSpoken(id, beat = 0) { const g = rhGrid(id); const w = g.notes.map((n) => rhSylOf(beat, n.s, g.div)); return w.length ? w.join('-') : 'Pause'; }

// ---- Übersicht (Tafel) ----
function rhChartRender() {
  $('rhSyls').innerHTML = Object.keys(RH_SYL).map((k) => `<button type="button" role="radio" data-syl="${k}" aria-checked="${k === RH.syl}">${RH_SYL[k].n}</button>`).join('');
  $('rhChartBody').innerHTML = RH_LVLS.map((L, li) => `<section class="rh-lv"><h3>${li + 1} ${L.n}<small>${L.b.length} Bausteine</small></h3><div class="rh-grid">` +
    L.b.map((id) => `<button type="button" class="rh-card" data-b="${id}" aria-label="${rhSpoken(id)}, vorspielen">${rhSvg(id)}${rhSyHtml(id, 0)}</button>`).join('') + '</div></section>').join('');
  $('rhSylLbl').textContent = RH_SYL[RH.syl].n;
}
const rhPreviewNotes = [];
let rhPrevT = [];
function rhPreview(card) {
  if (!audioContext()) return;
  rhStop(); ctx.resume && ctx.resume(); loadKit(); stopTone(); metroStop();
  for (const t of rhPrevT) clearTimeout(t); rhPrevT = [];
  const firstSource = pending.length;
  const id = card.dataset.b, g = rhGrid(id), bd = 60 / RH.bpm, t0 = ctx.currentTime + 0.1, lat = rhLat();
  card.classList.add('rh-go');
  const els = (s) => card.querySelectorAll(`[data-s="${s}"]`);
  for (let r = 0; r < 3; r++) {
    const tb = t0 + r * bd;
    rhClick(tb, r === 0);
    for (const n of g.notes) {
      const t = tb + n.s * bd / g.div;
      drumHit('snare', t, n.s === 0 ? 0.75 : 0.55);
      const ms = (t + lat - ctx.currentTime) * 1000;
      rhPrevT.push(setTimeout(() => { for (const e of els(n.s)) e.classList.add('on'); }, ms));
      rhPrevT.push(setTimeout(() => { for (const e of els(n.s)) e.classList.remove('on'); }, ms + Math.min(220, n.d * bd / g.div * 1000 * 0.8)));
    }
  }
  rhPreviewNotes.push(...pending.splice(firstSource));
  rhPrevT.push(setTimeout(() => card.classList.remove('rh-go'), (3 * bd + 0.2 + lat) * 1000));
}

// ---- Training: Bausteine / Takte ----
const RHS = { request: 0, on: false, timer: 0, raf: 0, next: 0, queue: [], bars: [], cur: null, hi: [], blk: 0, rep: 0, taps: [], stat: { ok: 0, n: 0 } };
function rhClick(t, acc) {
  const snd = CLICK_SRC[M.sound] ? M.sound : 'wood';
  const src = ctx.createBufferSource(); src.buffer = clickBuf(snd, acc ? 'accent' : 'beat');
  const g = ctx.createGain(); g.gain.value = (snd === 'bell' ? 0.12 : 0.2) * (acc ? 1 : 0.7);
  src.connect(g); g.connect(master()); src.start(t); src.stop(t + src.buffer.duration); pending.push({ o: src, t });
}
let rhMeasurement = null;
function rhSetOffset(ms, save = true) {
  rhTiming.ms = Math.max(-250, Math.min(250, Math.round(ms)));
  const label = (rhTiming.ms > 0 ? '+' : '') + rhTiming.ms + ' ms';
  $('rhMs').textContent = label;
  $('rhOffset').value = rhTiming.ms;
  $('rhOffset').setAttribute('aria-valuetext', label);
  if (save) saveEntries([['rhythm.device', JSON.stringify(rhTiming)]]);
}
function rhInputTime() { return ctx.currentTime - rhLat() - 0.012; }
function rhEstimate(samples) {
  const values = samples.filter(Number.isFinite).sort((a, b) => a - b);
  const median = a => (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2;
  if (values.length < 5) return null;
  const mid = median(values);
  const stable = values.filter(v => Math.abs(v - mid) <= 55);
  if (stable.length < 5) return null;
  const ms = Math.round(median(stable));
  return Math.abs(ms) <= 250 ? ms : null;
}
function rhEndMeasure(finish = false) {
  const m = rhMeasurement;
  if (!m) return;
  rhMeasurement = null;
  clearInterval(m.timer); stopPreview(m.notes);
  if (document.activeElement === $('rhMeasurePad')) $('rhMeasure').focus({ preventScroll: true });
  $('rhMeasurePad').hidden = true;
  $('rhMeasure').textContent = 'Einmessen';
  $('rhResult').textContent = '';
  if (!finish) return;
  const ms = rhEstimate(m.samples);
  if (ms === null) {
    $('rhResult').textContent = 'Zu wenige gleichmäßige Schläge. Bisheriger Wert bleibt erhalten.';
  } else {
    rhSetOffset(ms);
    $('rhResult').textContent = 'Korrektur für dieses Gerät übernommen. Spiele zur Kontrolle einen Takt.';
  }
}
function rhMeasureTap() {
  const m = rhMeasurement;
  if (!m || !m.first) return;
  const t = rhInputTime() - m.first, i = Math.round(t / 0.75);
  const delta = t - i * 0.75;
  if (i < 0 || i >= 8 || Math.abs(delta) > 0.30 || m.samples[i] !== undefined) return;
  m.samples[i] = delta * 1000;
  $('rhMeasurePad').querySelector('small').textContent = m.samples.filter(Number.isFinite).length + ' von 8 erfasst';
}
async function rhBeginMeasure() {
  if (rhMeasurement) { rhEndMeasure(); return; }
  rhStop(); metroStop(); stopTone();
  if (!audioContext()) return;
  $('rhResult').textContent = '';
  const m = rhMeasurement = { samples: [], notes: [] };
  $('rhMeasure').textContent = 'Abbrechen';
  try { if (ctx.state !== 'running') await ctx.resume(); }
  catch { if (m === rhMeasurement) rhEndMeasure(); return; }
  if (m !== rhMeasurement) return;
  const pad = $('rhMeasurePad');
  pad.hidden = false;
  pad.querySelector('small').textContent = '4 Klicks zuhören, dann 8-mal mitklopfen';
  pad.focus({ preventScroll: true });
  pad.scrollIntoView({ block: 'center' });
  const start = ctx.currentTime + 0.4, from = pending.length;
  m.first = start + 4 * 0.75;
  for (let i = 0; i < 12; i++) rhClick(start + i * 0.75, i % 4 === 0);
  m.notes = pending.splice(from);
  m.timer = setInterval(() => {
    const t = rhInputTime() - m.first;
    if (t >= 7 * 0.75 + 0.32) rhEndMeasure(true);
    else if (t >= -0.30 && !m.started) {
      m.started = true;
      if (!m.samples.length) pad.querySelector('small').textContent = 'Jetzt 8-mal im Puls';
    }
  }, 40);
}
rhSetOffset(rhTiming.ms, false);
$('rhMeasure').addEventListener('click', rhBeginMeasure);
$('rhMeasurePad').addEventListener('pointerdown', e => { e.preventDefault(); rhMeasureTap(); });
$('rhAdjust').addEventListener('toggle', () => { if (!$('rhAdjust').open) rhEndMeasure(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) rhEndMeasure(); });
function rhManualOffset(ms) {
  rhStop(); rhSetOffset(ms);
  $('rhResult').textContent = '';
}
$('rhOffset').addEventListener('input', e => rhManualOffset(+e.target.value));
$('rhReset').addEventListener('click', () => rhManualOffset(0));
function rhPool() { const p = []; for (let i = 0; i <= RH.upto; i++) p.push(...RH_LVLS[i].b); return p; }
function rhRandBar() {
  const pool = rhPool(), top = RH_LVLS[RH.upto].b, pick = (a) => a[Math.floor(Math.random() * a.length)];
  let c;
  for (let k = 0; k < 30; k++) {
    c = [0, 1, 2, 3].map(() => pick(pool));
    c[Math.floor(Math.random() * 4)] = pick(top);   // something from the newest step in every bar
    if (c.filter((x) => x === '0000').length > 1 || c[0] === '0000' || new Set(c).size < 2) continue;
    if (RHS.lastC && c.join() === RHS.lastC.join()) continue;
    break;
  }
  return c;
}
function rhCycle() {   // the next bar to learn: 4 beats
  let c;
  if (RH.mode === 'blocks') {
    const L = RH_LVLS[RH.lvl].b, id = L[RHS.blk % L.length];
    c = [id, id, id, id];
    if (++RHS.rep >= 2) { RHS.rep = 0; RHS.blk = (RHS.blk + 1) % L.length; }
  } else c = RHS.lastC = rhRandBar();
  if (RH.demo) RHS.queue.push({ k: 'demo', c });
  RHS.queue.push({ k: 'you', c });
}
function rhTick() {
  if (!RHS.on) return;
  while (pending.length && pending[0].t < ctx.currentTime - 0.3) pending.shift();
  const ahead = ctx.currentTime + 0.3 + Math.max(0, -rhTiming.ms / 1000);
  while (RHS.next < ahead) {
    if (!RHS.queue.length) rhCycle();
    const b = RHS.queue.shift(), bd = 60 / RH.bpm;
    Object.assign(b, { t: RHS.next, bd, end: RHS.next + 4 * bd, exp: [], extra: 0, done: false, taps: 0 });
    for (let i = 0; i < 4; i++) {
      const tb = b.t + i * bd;
      rhClick(tb, i === 0);
      if (b.k === 'count') continue;
      const g = rhGrid(b.c[i]);
      for (const n of g.notes) {
        const t = tb + n.s * bd / g.div;
        if (b.k === 'demo') drumHit('snare', t, n.s === 0 ? 0.75 : 0.55);
        else b.exp.push({ t, beat: i, s: n.s, slot: bd / g.div, r: '' });
      }
    }
    RHS.bars.push(b); RHS.next = b.end;
  }
}
function rhBarHtml(c) { return c.map((id, i) => `<div class="rh-beat">${rhSvg(id)}${rhSyHtml(id, i)}</div>`).join(''); }
function rhShowBar(b) {
  const st = $('rhStage');
  st.classList.toggle('demo', b.k === 'demo'); st.classList.toggle('you', b.k === 'you');
  $('rhBar').innerHTML = rhBarHtml(b.c);
  if (b.k === 'you') for (const e of b.exp) if (e.r) rhMark(e);
  $('rhPhase').textContent = b.k === 'count' ? 'Einzählen' : b.k === 'demo' ? 'Hör zu, sprich mit' : 'Jetzt du';
  if (RH.mode === 'blocks') rhBlksSync(b.c[0]);
}
function rhMark(e) {
  const beat = $('rhBar').children[e.beat]; if (!beat) return;
  const svg = beat.querySelector('svg'), h = svg.querySelector(`.h[data-s="${e.s}"]`); if (!h) return;
  let m = svg.querySelector(`.mk[data-s="${e.s}"]`);
  if (!m) { m = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); m.setAttribute('data-s', e.s); m.setAttribute('r', '3.2'); m.setAttribute('cx', h.getAttribute('cx')); m.setAttribute('cy', '63'); svg.appendChild(m); }
  m.setAttribute('class', 'mk ' + e.r);
}
function rhHi(i, s) {
  const key = i + ':' + s; if (RHS.hiKey === key) return; RHS.hiKey = key;
  for (const e of RHS.hi) e.classList.remove('on');
  RHS.hi = [];
  const beat = $('rhBar').children[i]; if (!beat || i < 0) return;
  for (const e of beat.querySelectorAll(`[data-s="${s}"]`)) { if (e.classList.contains('mk')) continue; e.classList.add('on'); RHS.hi.push(e); }
}
function rhFrame() {
  if (!RHS.on) return;
  RHS.raf = requestAnimationFrame(rhFrame);
  const now = ctx.currentTime - rhLat();
  for (const b of RHS.bars) if (b.k === 'you' && !b.done && now >= b.end + Math.max(0, rhTiming.ms / 1000) + 0.012) rhJudge(b);
  while (RHS.bars.length > 4 && RHS.bars[0].end < now - 1) RHS.bars.shift();
  const b = RHS.bars.find((x) => now >= x.t && now < x.end);
  if (!b) return;
  if (b !== RHS.cur) { RHS.cur = b; RHS.hiKey = ''; RHS.hi = []; rhShowBar(b); }
  const i = Math.floor((now - b.t) / b.bd);
  if (b.k === 'count') { $('rhPhase').textContent = 'Einzählen  ' + (i + 1); rhHi(-1, 0); return; }
  const g = rhGrid(b.c[i]), s = Math.floor((now - b.t - i * b.bd) / (b.bd / g.div));
  rhHi(i, g.hits[s] ? s : -1);
}
function rhTap() {
  const pad = $('rhPad'); pad.classList.add('hit'); setTimeout(() => pad.classList.remove('hit'), 90);
  if (!audioContext()) return;
  if (ctx.state !== 'running') ctx.resume();
  drumHit('rim', ctx.currentTime, 0.8);
  if (!RHS.on) return;
  const t = rhInputTime() - rhTiming.ms / 1000;
  let best = null, bd = Infinity, bar = null;
  for (const b of RHS.bars) {
    if (b.k !== 'you' || b.done) continue;
    for (const e of b.exp) { if (e.r) continue; const d = Math.abs(t - e.t); if (d < bd && d <= Math.min(0.14, e.slot * 0.5)) { bd = d; best = e; bar = b; } }
  }
  const tb = best ? bar : RHS.bars.find((b) => b.k === 'you' && !b.done && t >= b.t - 0.1 && t < b.end);
  if (tb) tb.taps++;
  if (!best) { if (tb) tb.extra++; return; }
  const d = t - best.t, good = Math.max(0.035, Math.min(0.06, best.slot * 0.3));
  best.r = Math.abs(d) <= good ? 'ok' : d < 0 ? 'early' : 'late';
  if (RHS.cur === bar) rhMark(best);
}
function rhJudge(b) {
  b.done = true;
  if (!b.exp.length) {
    $('rhStatus').textContent = b.taps ? 'Pausentakt · Lass alle vier Schläge still.' : 'Pause gehalten · weiterzählen!';
    return;
  }
  if (!b.taps) { $('rhStatus').textContent = RH.demo ? 'Sprich die Silben mit und klopf auf die Fläche.' : 'Lies mit, sprich und klopf auf die Fläche.'; return; }
  const n = b.exp.length, c = { ok: 0, early: 0, late: 0, miss: 0 };
  for (const e of b.exp) { if (!e.r) { e.r = 'miss'; if (RHS.cur === b) rhMark(e); } c[e.r]++; }
  RHS.stat.ok += c.ok; RHS.stat.n += n + b.extra;
  const parts = [];
  if (c.early) parts.push(`${c.early} zu früh`); if (c.late) parts.push(`${c.late} zu spät`);
  if (c.miss) parts.push(`${c.miss} fehlt`); if (b.extra) parts.push(`${b.extra} zu viel`);
  const st = $('rhStatus');
  const perfect = !c.miss && !b.extra && c.ok + c.early + c.late === n && c.ok >= n * 0.75;
  st.textContent = !parts.length ? `Alles genau, ${n} von ${n}!` : `${c.ok} von ${n} genau, ` + parts.join(', ');
  if (perfect && RH.ramp && RH.bpm < 160) { rhTempo(4, true); st.textContent += ` · jetzt ${RH.bpm} BPM`; }
  const key = RH.mode === 'blocks' ? 'b' + RH.lvl : 'k' + RH.upto, pct = Math.round(RHS.stat.ok / RHS.stat.n * 100);
  if (RHS.stat.n >= 12 && pct > (RH.best[key] || 0)) { RH.best[key] = pct; rhSave(); rhLvlsRender(); }
}
async function rhStart() {
  rhEndMeasure();
  if (RHS.on) return;
  if (!audioContext()) return;
  const request = ++RHS.request;
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) { return; } }
  if (request !== RHS.request) return;
  for (const t of rhPrevT) clearTimeout(t);
  loadKit(); stopTone(); metroStop();
  const first = RH.mode === 'bars' ? RHS.lastC : null;
  Object.assign(RHS, { on: true, queue: [], bars: [], cur: null, hi: [], hiKey: '', rep: 0, stat: { ok: 0, n: 0 } });
  if (first) { if (RH.demo) RHS.queue.push({ k: 'demo', c: first }); RHS.queue.push({ k: 'you', c: first }); } else rhCycle();
  RHS.queue.unshift({ k: 'count', c: RHS.queue[0].c });
  RHS.next = ctx.currentTime + 0.15;
  $('rhStatus').textContent = '';
  if (document.activeElement === $('rhStart')) $('rhPad').focus({ preventScroll: true });
  rhTick(); RHS.timer = setInterval(rhTick, 25); RHS.raf = requestAnimationFrame(rhFrame);
  const s = $('rhStart'); s.classList.add('on'); s.querySelector('span').textContent = 'Stopp'; s.querySelector('use').setAttribute('href', '#i-stop');
  lockScreen();
}
function rhStop() {
  RHS.request++;
  rhEndMeasure();
  stopPreview(rhPreviewNotes);
  for (const c of document.querySelectorAll('.rh-card.rh-go')) {
    c.classList.remove('rh-go');
    for (const e of c.querySelectorAll('.on')) e.classList.remove('on');
  }
  for (const t of rhPrevT) clearTimeout(t); rhPrevT = [];
  if (!RHS.on) return;
  RHS.on = false; clearInterval(RHS.timer); cancelAnimationFrame(RHS.raf);
  for (const x of pending) if (ctx && x.t > ctx.currentTime) { try { x.o.stop(); } catch (e) {} }
  pending.length = 0;
  const s = $('rhStart'); s.classList.remove('on'); s.querySelector('span').textContent = 'Start'; s.querySelector('use').setAttribute('href', '#i-play');
  $('rhStage').classList.remove('demo', 'you'); $('rhPhase').textContent = 'Bereit';
  for (const e of RHS.hi) e.classList.remove('on'); RHS.hi = [];
  if (RHS.stat.n) $('rhStatus').textContent = `Insgesamt ${RHS.stat.ok} von ${RHS.stat.n} genau (${Math.round(RHS.stat.ok / RHS.stat.n * 100)} %)`;
  rhIdle();
}
function rhRestart() { if (RHS.on) { rhStop(); rhStart(); } else rhIdle(); }
function rhIdle() {   // what the stage shows while stopped
  if (RHS.on) return;
  const c = RH.mode === 'blocks' ? Array(4).fill(RH_LVLS[RH.lvl].b[RHS.blk % RH_LVLS[RH.lvl].b.length]) : (RHS.lastC || null);
  if (c) $('rhBar').innerHTML = rhBarHtml(c);
  else { RHS.lastC = rhRandBar(); $('rhBar').innerHTML = rhBarHtml(RHS.lastC); }
  if (RH.mode === 'blocks') rhBlksSync(c[0]);
}
function rhTempo(d, quiet) { RH.bpm = Math.max(40, Math.min(160, RH.bpm + d)); $('rhBpm').textContent = RH.bpm; rhSave(); }
function rhLvlsRender() {
  const bl = RH.mode === 'blocks', sel = bl ? RH.lvl : RH.upto;
  $('rhLvls').innerHTML = RH_LVLS.map((L, i) => {
    const key = (bl ? 'b' : 'k') + i, done = (RH.best[key] || 0) >= 90;
    return `<button type="button" data-l="${i}" class="${i === sel ? 'cur' : ''}${done ? ' done' : ''}" aria-pressed="${i === sel}">${bl ? `${i + 1} ${L.n}` : i === 0 ? '1 ' + L.n : `bis ${i + 1} ${L.n}`}</button>`;
  }).join('');
  $('rhBlks').innerHTML = bl ? RH_LVLS[RH.lvl].b.map((id, i) => `<button type="button" data-i="${i}" aria-label="${rhSpoken(id)}">${rhSvg(id)}</button>`).join('') : '';
  const c = $('rhLvls').querySelector('.cur'); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function rhBlksSync(id) { for (const b of $('rhBlks').children) b.classList.toggle('cur', RH_LVLS[RH.lvl].b[+b.dataset.i] === id); }
function rhModeSet(m) {
  if (m !== RH.mode) rhStop();
  RH.mode = m; rhSave();
  for (const b of $('rhMode').children) b.setAttribute('aria-checked', b.dataset.m === m ? 'true' : 'false');
  $('rhChart').hidden = m !== 'chart'; $('rhTrain').hidden = m === 'chart'; $('rhShare').hidden = m !== 'chart';
  if (m === 'chart') rhChartRender();
  else { RHS.lastC = null; RHS.blk = 0; rhLvlsRender(); $('rhStatus').textContent = ''; rhIdle(); }
}
function rhOpen() {
  $('rhBpm').textContent = RH.bpm; $('rhSylLbl').textContent = RH_SYL[RH.syl].n;
  $('rhTDemo').setAttribute('aria-pressed', RH.demo ? 'true' : 'false'); $('rhTRamp').setAttribute('aria-pressed', RH.ramp ? 'true' : 'false');
  rhModeSet(RH.mode); loadKit();
}
$('rhMode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) rhModeSet(b.dataset.m); });
$('rhSyls').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; RH.syl = b.dataset.syl; rhSave(); rhChartRender(); });
$('rhChartBody').addEventListener('click', (e) => { const c = e.target.closest('.rh-card'); if (c) rhPreview(c); });
$('rhLvls').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.l; if (RH.mode === 'blocks') RH.lvl = i; else RH.upto = i;
  rhSave(); RHS.blk = 0; RHS.rep = 0; RHS.lastC = null; rhLvlsRender(); $('rhStatus').textContent = ''; rhRestart();
});
$('rhBlks').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; RHS.blk = +b.dataset.i; RHS.rep = 0; rhRestart(); });
$('rhStart').addEventListener('click', () => (RHS.on ? rhStop() : rhStart()));
$('rhSlower').addEventListener('click', () => rhTempo(-4));
$('rhFaster').addEventListener('click', () => rhTempo(4));
$('rhTDemo').addEventListener('click', () => { RH.demo = !RH.demo; rhSave(); $('rhTDemo').setAttribute('aria-pressed', RH.demo ? 'true' : 'false'); if (RHS.on) { const c = RHS.queue.filter((q) => q.k === 'you'); RHS.queue = []; for (const q of c) { if (RH.demo) RHS.queue.push({ k: 'demo', c: q.c }); RHS.queue.push(q); } } });
$('rhTRamp').addEventListener('click', () => { RH.ramp = !RH.ramp; rhSave(); $('rhTRamp').setAttribute('aria-pressed', RH.ramp ? 'true' : 'false'); });
$('rhTSyl').addEventListener('click', () => {
  const k = Object.keys(RH_SYL); RH.syl = k[(k.indexOf(RH.syl) + 1) % k.length]; rhSave();
  $('rhSylLbl').textContent = RH_SYL[RH.syl].n;
  if (RHS.on && RHS.cur) { RHS.cur = null; } else rhIdle();
  toast('Silben: ' + RH_SYL[RH.syl].n);
});
$('rhPad').addEventListener('pointerdown', (e) => { e.preventDefault(); rhTap(); });
$('rhPad').addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); rhTap(); } });
document.addEventListener('keydown', (e) => {
  if (rhMeasurement && (e.key === ' ' || e.key === 'Enter') && e.target === $('rhMeasurePad')) {
    e.preventDefault(); if (!e.repeat) rhMeasureTap(); return;
  }
  if (e.key !== ' ' || e.repeat || !RHS.on || $('prRhythm').hidden || e.target.closest('input, textarea, button')) return;
  e.preventDefault(); rhTap();
});

// ---- die Tafel als Bild (DIN A4 hoch) ----
function rhSheetSvg() {
  const W = 1240, P = 70, C = { fg: '#1b1d1f', muted: '#6b7075', acc: '#17707c', soft: '#e3f0f1', line: '#e4e6e8' };
  let s = '', y = P + 20;
  s += `<text x="${P}" y="${y}" font-size="44" font-weight="800" fill="${C.fg}">Rhythmus-Bausteine</text>`;
  y += 40;
  s += `<text x="${P}" y="${y}" font-size="20" fill="${C.muted}">Ein Baustein = ein Schlag (Viertel). Silben: ${RH_SYL[RH.syl].n}. Kräftige Kästchen klingen, blasse denkst du mit.</text>`;
  y += 30;
  const cols = 4, gap = 18, cw = (W - 2 * P - gap * (cols - 1)) / cols, nh = cw * 0.5, ch = nh + 54;
  RH_LVLS.forEach((L, li) => {
    y += 46;
    s += `<text x="${P}" y="${y}" font-size="24" font-weight="800" fill="${C.fg}">${li + 1}  ${L.n}</text>`;
    y += 16;
    L.b.forEach((id, i) => {
      const x = P + i * (cw + gap), g = rhGrid(id);
      s += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="16" fill="#fff" stroke="${C.line}" stroke-width="2"/>`;
      const inner = rhSvg(id).replace('<svg class="rh-n" viewBox="0 0 100 68" aria-hidden="true">', '').replace('</svg>', '');
      s += `<svg x="${x + 14}" y="${y + 6}" width="${cw - 28}" height="${nh}" viewBox="0 0 100 68"><g style="color:${C.fg}">${inner}</g></svg>`;
      const bw = (cw - 28 - (g.div - 1) * 6) / g.div;
      g.hits.forEach((h, k) => {
        const bx = x + 14 + k * (bw + 6), by = y + nh + 12;
        s += `<rect x="${bx}" y="${by}" width="${bw}" height="32" rx="8" fill="${h ? C.soft : '#f4f5f6'}"/>`;
        s += `<text x="${bx + bw / 2}" y="${by + 22}" text-anchor="middle" font-size="18" font-weight="${h ? 800 : 500}" fill="${h ? C.fg : '#a4a8ac'}">${rhSylOf(0, k, g.div)}</text>`;
      });
    });
    y += ch;
  });
  y += 50;
  const tips = ['So übst du: 1. Antippen und mitsprechen. 2. Klatschen und sprechen, blasse Silben nur denken.', '3. Bausteine einzeln nachmachen. 4. Zufällige Takte aus allem, was sicher sitzt, erst mit Vorspielen, dann nur lesen.'];
  for (const t of tips) { s += `<text x="${P}" y="${y}" font-size="19" fill="${C.fg}">${t}</text>`; y += 30; }
  y += 10;
  s += `<text x="${W - P}" y="${y}" text-anchor="end" font-size="16" font-weight="600" fill="${C.muted}">Musikwerkzeug · Rhythmus</text>`;
  const H = Math.max(Math.ceil(y + P / 2), 1754);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"><rect width="100%" height="100%" fill="#fff"/>${s}</svg>`, w: W, h: H };
}
function rhPng() {
  const S = rhSheetSvg();
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'), k = 2; c.width = S.w * k; c.height = S.h * k;
      const g = c.getContext('2d'); g.scale(k, k); g.drawImage(img, 0, 0);
      c.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png');
    };
    img.onerror = () => rej(new Error('svg'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(S.svg);
  });
}
async function rhExport() {
  let blob;
  try { blob = await rhPng(); } catch (e) { toast('Bild ging nicht. Mach ein Bildschirmfoto.'); return; }
  const name = 'rhythmus-bausteine.png';
  const file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
  if (file && navigator.canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Rhythmus-Bausteine' }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(`Gespeichert als ${name}`);
}
$('rhShare').addEventListener('click', rhExport);
RH_OK = true;
return { rhStop, rhOpen };
})()

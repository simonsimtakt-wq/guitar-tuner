// Üben › Improvisieren: kommt erst beim ersten Öffnen (lzLoad in index.html) und läuft mit direktem eval im
// Hauptskript, sieht also dessen Namen. Gibt zurück, was das Hauptskript von hier aufruft.
(() => {
/* ================================================================ */
/* Üben › Improvisieren: großes Griffbrett, Akkordtöne, Skalen, Läufe */
const IM = loadSaved('impro.prefs', { mode: 'chord', song: 'b:camp', scale: 'penta', only: 'all', pos: -2, bpm: 80, bars: 1, piano: true, drums: true, deg: false, lick: 0, inst: 'guitar' });
if (IM.inst !== 'bass') IM.inst = 'guitar';
const imBass = () => IM.inst === 'bass';
const imTun = () => (imBass() ? BassTheory.getRig(BS.rig).strings : CH_TUNING);
if (!['chord', 'scale', 'licks'].includes(IM.mode)) IM.mode = 'chord';
if (!['root', 'all'].includes(IM.only)) IM.only = 'all';
if (IM.bars !== 1 && IM.bars !== 2) IM.bars = 1;
IM.bpm = Math.max(40, Math.min(160, Math.round(IM.bpm) || 80));
for (const k of ['piano', 'drums', 'deg']) IM[k] = IM[k] === true || IM[k] === 'true';
const imSave = () => { try { const { mode, song, scale, only, pos, bpm, bars, piano, drums, deg, lick, inst } = IM; localStorage.setItem('impro.prefs', JSON.stringify({ mode, song, scale, only, pos, bpm, bars, piano, drums, deg, lick, inst })); } catch (e) {} };
// scales: steps above the tonic, for a major and a minor key ('chord' = pentatonic of each chord as it comes)
const IM_SCALES = [
  { id: 'penta', name: 'Pentatonik', maj: [0, 2, 4, 7, 9], min: [0, 3, 5, 7, 10] },
  { id: 'diat', name: 'Tonleiter', maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'blues', name: 'Blues', maj: [0, 2, 3, 4, 7, 9], min: [0, 3, 5, 6, 7, 10] },
  { id: 'chord', name: 'Je Akkord', maj: [0, 2, 4, 7, 9], min: [0, 3, 5, 7, 10] },
];
if (!IM_SCALES.some((x) => x.id === IM.scale)) IM.scale = 'penta';
let imSongs = [], imCur = 0, imKeyV = { t: 7, minor: false }, imBeat = -1, imLickList = [], imSeed = 1, imTap = null, imActive = -1;
const imSong = () => imSongs.find((s) => s.id === IM.song) || imSongs[0];
const imChordPcs = (c) => new Set((CH_TYPES.find((x) => x[0] === c.type) || CH_TYPES[0])[3].map((x) => (c.root + x) % 12));
const imMinorish = (c) => { const q = CH_QUAL[c.type]; return q === 'min' || q === 'dim'; };
function imName(pc, minor) { return chPcName(pc, !!minor, chKeyFifths(imKeyV)); }
function imChordName(c) { const t = CH_TYPES.find((x) => x[0] === c.type); return imName(c.root, imMinorish(c)) + (t ? t[1] : ''); }
function imScaleOf(c) {
  const sc = IM_SCALES.find((x) => x.id === IM.scale) || IM_SCALES[0];
  if (sc.id === 'chord') { const m = imMinorish(c); return { tonic: c.root, minor: m, pcs: new Set((m ? sc.min : sc.maj).map((x) => (c.root + x) % 12)) }; }
  return { tonic: imKeyV.t, minor: imKeyV.minor, pcs: new Set((imKeyV.minor ? sc.min : sc.maj).map((x) => (imKeyV.t + x) % 12)) };
}
function imScaleName() {
  const sc = IM_SCALES.find((x) => x.id === IM.scale) || IM_SCALES[0], k = imKeyV;
  const kn = k.minor ? imName(k.t, true).toLowerCase() + '-Moll' : imName(k.t, false) + '-Dur';
  if (sc.id === 'chord') return 'Pentatonik vom jeweiligen Akkord';
  if (sc.id === 'blues') return (k.minor ? imName(k.t, true).toLowerCase() + '-Moll' : imName(k.t, false) + '-Dur') + '-Blues-Tonleiter';
  return kn + (sc.id === 'penta' ? '-Pentatonik' : '-Tonleiter');
}
// the five positions ("Lagen"): a 5-fret window that starts one fret below each note of the key's pentatonic on the low E string
function imPositions() {
  const k = imKeyV, pen = (k.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]).map((x) => (k.t + x) % 12), box1 = k.minor ? k.t : (k.t + 9) % 12;
  const out = [];
  const T0 = imTun()[imBass() && imTun().length === 5 ? 1 : 0];   // positions from the E string (also on a 5-string)
  for (let f = 0; f <= 12 && out.length < 5; f++) if (pen.includes((T0 + f) % 12)) out.push({ f, a: Math.max(0, f - 1), b: Math.max(0, f - 1) + 4, home: (T0 + f) % 12 === box1 });
  return out;
}
function imWindow() {
  const ps = imPositions();
  if (IM.pos === -1) return null;   // whole neck
  if (IM.pos < 0 || IM.pos >= ps.length) { const h = ps.findIndex((p) => p.home); return ps[h >= 0 ? h : 0]; }
  return ps[IM.pos];
}
function imLickWindow() { const w = imWindow(); if (w) return w; const ps = imPositions(); return ps.find((p) => p.home) || ps[0]; }
function imLabel(pc, c) { return IM.deg ? IM_IV[(pc - c.root + 12) % 12] : imName(pc, imMinorish(c) && pc === c.root); }
function imDots(c) {
  const ct = imChordPcs(c), sc = imScaleOf(c), win = imWindow(), out = [];
  const nIdx = imNextIdx(), n = imSong().chords[nIdx], nct = imChordPcs(n), soon = imBeat >= 0 && imBeat === imSlotBeats() - 1 && nIdx !== imCur;
  const lick = IM.mode === 'licks' ? imLickList[IM.lick] : null;
  const T = imTun();
  for (let s = 0; s < T.length; s++) for (let f = 0; f <= IM_FRETS; f++) {
    const pc = (T[s] + f) % 12, isCt = ct.has(pc), isRoot = pc === c.root;
    let cls;
    if (IM.mode === 'chord') { if (IM.only === 'root' ? !isRoot : !isCt) continue; cls = isRoot ? 'd-root' : 'd-ct'; }
    else { if (!sc.pcs.has(pc) && !isCt) continue; if (!sc.pcs.has(pc)) continue; cls = isRoot ? 'd-root' : isCt ? 'd-ct' : 'd-sc'; }
    const inWin = !win || (f >= win.a && f <= win.b);
    if (lick) {   // runs: the path stands out, the rest of the scale stays faint
      const k = lick.notes.findIndex((x) => x.s === s && x.f === f);
      if (k < 0) { out.push({ s, f, cls: cls + ' d-out', label: imLabel(pc, c) }); continue; }
      const on = imActive >= 0 && lick.notes[imActive].s === s && lick.notes[imActive].f === f;
      const ords = lick.notes.map((x, i) => (x.s === s && x.f === f ? i + 1 : 0)).filter(Boolean);
      out.push({ s, f, cls: cls + ' d-path' + (on ? ' d-on' : ''), label: on ? String(lick.notes[imActive].fi) : imLabel(pc, c), ord: on ? 0 : ords[0] });
      continue;
    }
    const tap = imTap && imTap.s === s && imTap.f === f;
    out.push({ s, f, cls: cls + (inWin ? '' : ' d-out') + (tap ? ' d-tap' : ''), label: imLabel(pc, c), ring: soon && nct.has(pc) && inWin });
  }
  if (soon && IM.mode !== 'licks') {   // the next chord is coming: its tones get a dashed ring, also where nothing is drawn yet
    for (let s = 0; s < T.length; s++) for (let f = 0; f <= IM_FRETS; f++) {
      const pc = (T[s] + f) % 12; if (!nct.has(pc) || (win && (f < win.a || f > win.b))) continue;
      if (IM.mode === 'chord' && IM.only === 'root' && pc !== n.root) continue;
      if (!out.some((d) => d.s === s && d.f === f)) out.push({ s, f, cls: 'd-sc d-next', label: '', ring: true });
    }
    for (const d of out) if (d.ring) d.cls += ' d-next';
  }
  return out;
}
let imScrolledFor = '';
function imBoardDraw() {
  const s = imSong(); if (!s) return;
  const c = s.chords[imCur % s.chords.length], box = $('imBoard');
  const win = IM.mode === 'licks' ? imLickWindow() : imWindow();
  box.innerHTML = fbSvg(imDots(c), win, { label: (imBass() ? 'Bass-Griffbrett, ' : 'Griffbrett, ') + '15 Bünde, ' + imChordName(c), strings: imTun().length });
  // fit: the whole neck when the screen is wide enough, else readable size and scroll to the position
  const svg = box.firstChild, W = +svg.getAttribute('width'), H = +svg.getAttribute('height');
  const avail = box.clientWidth || 360, maxH = Math.max(170, Math.min(300, innerHeight * (innerHeight < 520 ? 0.5 : 0.34)));
  let k = Math.min(avail / W, maxH / H);
  if (W * k < avail && k < maxH / H) k = Math.min(maxH / H, avail / W);
  k = Math.max(k, (innerHeight < 520 ? 140 : 170) / H);
  svg.setAttribute('width', Math.round(W * k)); svg.setAttribute('height', Math.round(H * k));
  const key = (win ? win.a : 'all') + '|' + IM.mode + '|' + Math.round(W * k);
  if (win && key !== imScrolledFor) {
    imScrolledFor = key;
    const x = (FB.X0 + (Math.max(0, win.a - 1)) * FB.FW) * k, w = 6 * FB.FW * k;
    box.scrollTo({ left: Math.max(0, x - (avail - w) / 2), behavior: 'smooth' });
  }
}

// ---- screen ----
function imRender() {
  for (const b of $('imInst').children) b.setAttribute('aria-checked', b.dataset.i === IM.inst ? 'true' : 'false');
  $('prImpro').classList.toggle('bass', imBass());
  imSongs = prSongs();
  const s = imSong(); if (!s) return;
  IM.song = s.id;
  imKeyV = chGuessKey(s.chords, s.chords[0]);
  if (imCur >= s.chords.length) imCur = 0;
  for (const b of $('imMode').children) b.setAttribute('aria-checked', b.dataset.m === IM.mode ? 'true' : 'false');
  const sel = $('imSong');
  const sig = imSongs.map((x) => x.id).join('|');
  if (sel.dataset.sig !== sig) {
    sel.dataset.sig = sig; sel.textContent = '';
    const groups = [['Eigene Folgen', imSongs.filter((x) => x.id.startsWith('b:'))], ['Aus dem Liederbuch', imSongs.filter((x) => !x.id.startsWith('b:'))]];
    for (const [label, list] of groups) {
      if (!list.length) continue;
      const og = document.createElement('optgroup'); og.label = label;
      for (const x of list) { const o = document.createElement('option'); o.value = x.id; o.textContent = x.name; og.appendChild(o); }
      sel.appendChild(og);
    }
  }
  sel.value = s.id;
  $('imKey').textContent = chKeyName(imKeyV);
  const seq = $('imSeq');
  const sigSeq = s.id + ':' + s.chords.map(imChordName).join(' ');
  if (seq.dataset.sig !== sigSeq) {
    seq.dataset.sig = sigSeq; seq.textContent = '';
    s.chords.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.textContent = imChordName(c); seq.appendChild(b); });
  }
  // options: chord tones (root only / all) or the scale
  const opts = $('imOpts'); opts.textContent = '';
  if (IM.mode === 'chord') {
    opts.setAttribute('aria-label', 'Welche Töne');
    for (const [v, t] of [['root', 'Nur Grundton'], ['all', 'Alle Akkordtöne']]) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.o = v; b.textContent = t; b.setAttribute('aria-checked', IM.only === v ? 'true' : 'false'); opts.appendChild(b); }
  } else {
    opts.setAttribute('aria-label', 'Skala');
    for (const x of IM_SCALES) {
      if (IM.mode === 'licks' && x.id === 'chord') continue;
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.o = x.id;
      b.textContent = x.id === 'penta' || x.id === 'diat' ? x.name + ' ' + (imKeyV.minor ? 'Moll' : 'Dur') : x.name;
      b.setAttribute('aria-checked', IM.scale === x.id ? 'true' : 'false'); opts.appendChild(b);
    }
    if (IM.mode === 'licks' && IM.scale === 'chord') IM.scale = 'penta';
  }
  const pos = $('imPos'); pos.textContent = '';
  const ps = imPositions(), w = IM.mode === 'licks' ? imLickWindow() : imWindow();
  if (IM.mode !== 'licks') { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.p = -1; b.textContent = 'Ganzes Griffbrett'; b.setAttribute('aria-checked', w ? 'false' : 'true'); pos.appendChild(b); }
  ps.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.p = i; b.innerHTML = `Lage ${i + 1}<small>${p.a === 0 ? 'offen' : p.f + '. Bund'}</small>`; b.setAttribute('aria-checked', w && w.a === p.a ? 'true' : 'false'); pos.appendChild(b); });
  $('imLicks').hidden = $('imDemo').hidden = IM.mode !== 'licks';
  $('imBpm').textContent = IM.bpm;
  $('imTPiano').setAttribute('aria-pressed', IM.piano); $('imTDrums').setAttribute('aria-pressed', IM.drums);
  $('imTDeg').setAttribute('aria-pressed', IM.deg); $('imTBars').setAttribute('aria-pressed', IM.bars === 2);
  const leg = IM.mode === 'chord' ? (IM.only === 'root' ? [['root', 'Grundton']] : [['root', 'Grundton'], ['ct', 'Akkordton']])
    : IM.mode === 'scale' ? [['root', 'Grundton'], ['ct', 'Akkordton'], ['sc', 'Skalenton']] : [['ct', 'Lauf'], ['fing', '1', 'Finger beim Vorspielen']];
  if (IM.mode !== 'licks' && imRun.on) leg.push(['next', 'Nächster Akkord']);
  $('imLegend').innerHTML = leg.map(([c, a, b]) => `<span><i class="${c}">${c === 'fing' ? a : ''}</i>${c === 'fing' ? b : a}</span>`).join('');
  imChordRender();
}
function imTipText(c) {
  const n = imChordName(c);
  if (IM.mode === 'chord') return IM.only === 'root'
    ? `Spiel zu jedem Akkord nur seinen Grundton, erst auf die Eins, dann im Rhythmus. Jetzt: ${imName(c.root, imMinorish(c))}.`
    : `Alle Punkte gehören zu ${n} und klingen immer richtig. Bleib in einer Lage und spiel zu jedem Akkord zwei, drei seiner Töne.`;
  if (IM.mode === 'scale') return `${imScaleName()}: alle Punkte passen. Auf den gefüllten (Töne von ${n}) ausruhen, die hellen sind Wege dazwischen.`;
  const L = imLickList[IM.lick];
  return L ? `${L.name}: ${L.how} Hör es dir an, spiel es nach und verändere dann den Rhythmus oder den letzten Ton.` : '';
}
function imChordRender() {
  const s = imSong(); if (!s) return;
  const c = s.chords[imCur % s.chords.length], nIdx = imNextIdx(), n = s.chords[nIdx];
  [...$('imSeq').children].forEach((b, i) => b.classList.toggle('cur', i === imCur));
  const cb = $('imSeq').children[imCur]; if (cb && cb.scrollIntoView && imRun.on) cb.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  $('imNow').textContent = imChordName(c);
  const t = CH_TYPES.find((x) => x[0] === c.type);
  $('imNowKind').textContent = (IM.mode === 'chord' ? [...imChordPcs(c)].length + ' Töne: ' + (CH_TYPES.find((x) => x[0] === c.type) || CH_TYPES[0])[3].map((x) => imName((c.root + x) % 12, imMinorish(c))).join(' ') : t ? t[4] : '');
  const soon = imRun.on && imBeat === imSlotBeats() - 1;
  $('imNext').textContent = s.chords.length > 1 ? (soon ? 'gleich ' : 'dann ') + imChordName(n) : '';
  $('imNext').classList.toggle('soon', soon);
  if (IM.mode === 'licks') imLicksBuild(c, n);
  $('imTip').textContent = imTipText(c);
  imBoardDraw();
}
function imNextIdx() { const s = imSong(); return s ? (imCur + 1) % s.chords.length : 0; }
const imSlotBeats = () => 4 * IM.bars;

// ---- runs ("Läufe"): built from rules on the notes of the chosen position, never copied ----
function imPool(win, pcs) {
  const out = [];
  const T = imTun();
  for (let s = 0; s < T.length; s++) for (let f = win.a; f <= win.b; f++) {
    const m = T[s] + f; if (!pcs.has(m % 12)) continue;
    const dup = out.findIndex((x) => x.m === m);
    if (dup >= 0) { if (s > out[dup].s) out.splice(dup, 1); else continue; }   // same pitch twice: take the higher string
    out.push({ s, f, m, fi: f === 0 ? 0 : Math.max(1, Math.min(4, f - win.a)) });
  }
  return out.sort((a, b) => a.m - b.m);
}
function imRand() { imSeed = (imSeed * 16807) % 2147483647; return (imSeed - 1) / 2147483646; }
function imLicksBuild(c, n) {
  const win = imLickWindow(), sc = imScaleOf(c), P = imPool(win, sc.pcs);
  const key = [win.a, IM.scale, imSong().id, imCur, imSeed].join('|');
  if (imLicksBuild.key === key && imLickList.length) { imLicksCards(); return; }
  imLicksBuild.key = key;
  if (imBass()) {   // bass: curated runs and worship transitions from the bass theory
    const kp = imKeyV.minor ? (imKeyV.t + 3) % 12 : imKeyV.t;
    imLickList = BassTheory.bassLicks(BS.rig, { root: c.root, minor: imMinorish(c) }, { root: n.root, minor: imMinorish(n) }, kp, win);
    if (IM.lick >= imLickList.length) IM.lick = 0;
    imLicksCards(); return;
  }
  const ct = imChordPcs(c), nct = imChordPcs(n), L = P.length, mid = Math.floor(L / 2);
  const isCt = (i) => i >= 0 && i < L && ct.has(P[i].m % 12), isRoot = (i) => i >= 0 && i < L && P[i].m % 12 === c.root;
  const near = (from, test, dir) => { for (let d = 0; d < L; d++) for (const s of dir ? [dir] : [1, -1]) { const i = from + s * d; if (i >= 0 && i < L && test(i)) return i; } return -1; };
  const pick = (list) => list[Math.floor(imRand() * list.length)];
  const roots = P.map((_, i) => i).filter(isRoot), cts = P.map((_, i) => i).filter(isCt);
  const lo = roots.filter((i) => i <= mid + 1), hi = roots.filter((i) => i >= 3);
  const mk = (id, name, how, seq) => {   // seq: [[index, beats], …], index null = rest
    let t = 0; const notes = [];
    for (const [i, d] of seq) { if (i !== null && i >= 0 && i < L) notes.push({ ...P[i], at: t, d }); t += d; }
    return notes.length >= 3 ? { id, name, how, notes, len: t } : null;
  };
  const out = [];
  // 1 chord tones up: root, then the next three chord tones
  { const r = lo.length ? pick(lo) : cts[0]; const up = cts.filter((i) => i > r).slice(0, 3);
    out.push(mk('arp', 'Akkordtöne hoch', `Die Töne von ${imChordName(c)} nacheinander, vom Grundton aufwärts.`, [[r, 1], ...up.map((i, k) => [i, k === 2 ? 2 : 1])].slice(0, 4).map((x, k, a) => (k === a.length - 1 ? [x[0], 1] : x)))); }
  // 2 run down to the root
  { const r = hi.length ? pick(hi) : roots[roots.length - 1]; const top = Math.min(L - 1, r + 4);
    const seq = []; for (let i = top; i > r; i--) seq.push([i, 0.5]); seq.push([r, 4 - 0.5 * seq.length]);
    out.push(mk('down', 'Lauf zum Grundton', 'Stufe für Stufe abwärts, Ziel ist der Grundton auf der Eins des nächsten Takts.', seq)); }
  // 3 lead-in to the next chord: three steps up into one of its tones
  if (imSong().chords.length > 1) {
    const tg = near(Math.min(L - 1, Math.max(3, mid + Math.round((imRand() - 0.5) * 4))), (i) => i >= 3 && nct.has(P[i].m % 12));
    if (tg >= 3) { const r = out.push(mk('lead', `Anlauf zu ${imChordName(n)}`, `Auf der Zwei geht es los, auf der Eins von ${imChordName(n)} landest du auf seinem Ton.`, [[null, 1], [tg - 3, 1], [tg - 2, 1], [tg - 1, 1], [tg, 2]])); void r; }
  }
  // 4 neighbour tones around a chord tone
  { const x = pick(cts.filter((i) => i > 0 && i < L - 1).length ? cts.filter((i) => i > 0 && i < L - 1) : cts);
    out.push(mk('nb', 'Umspielen', 'Ein Akkordton, ein Schritt hoch, zurück, ein Schritt runter, zurück.', [[x, 0.5], [x + 1, 0.5], [x, 0.5], [x - 1, 0.5], [x, 2]])); }
  // 5 groups of three going up
  { const st = Math.max(0, Math.min(L - 6, Math.floor(imRand() * Math.max(1, L - 6))));
    const seq = []; for (let g = 0; g < 3; g++) for (let k = 0; k < 3; k++) seq.push([st + g + k, 1 / 3]);
    const end = near(st + 5, isCt, 0); seq.push([end, 2]);
    out.push(mk('three', 'Dreiergruppen', 'Drei Töne aufwärts, einen Ton weiter, wieder drei: eine Sequenz. Endet auf einem Akkordton.', seq)); }
  // 6 question and answer: up from a root, rest, then down back to it
  { const rs = roots.filter((i) => i + 3 < L), r = rs.length ? pick(rs) : 0;
    out.push(mk('qa', 'Frage und Antwort', 'Drei Töne als Frage nach oben, Pause, dann die Antwort zurück zum Grundton.', [[r, 0.5], [r + 1, 0.5], [r + 2, 1], [null, 1], [r + 3, 0.5], [r + 2, 0.5], [r + 1, 1], [r, 2]])); }
  imLickList = out.filter(Boolean);
  if (IM.lick >= imLickList.length) IM.lick = 0;
  imLicksCards();
}
function imLicksCards() {
  const box = $('imLicks'); box.textContent = '';
  const c = imSong().chords[imCur];
  imLickList.forEach((L, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'im-lick' + (i === IM.lick ? ' cur' : ''); b.dataset.i = i;
    b.innerHTML = `<b>${L.name}</b><em>${L.notes.map((x) => imLabel(x.m % 12, c)).join(' ')}</em>`;
    b.setAttribute('aria-label', `${L.name}: ${L.notes.map((x) => imName(x.m % 12)).join(', ')}`);
    box.appendChild(b);
  });
}

// ---- sound ----
let imVoices = [], imDemoT = [];
function imPluck(m, t, dur = 1.6, vel = 0.5) {
  if (imBass()) { BassAudio.loadSamples(ctx); bsApplyAudio(); BassAudio.playNote(ctx, m, t, { dur: Math.min(dur, 2.2), vel: Math.min(1, vel * 1.6), fx: bsActiveFx() }); return; }
  const o = ctx.createBufferSource(); o.buffer = stringBuf(A4 * Math.pow(2, (m - 69) / 12), Math.max(1.2, dur), 0.55);
  const g = ctx.createGain(); g.gain.value = vel; o.connect(g); g.connect(master()); o.start(t);
  imVoices.push(o); if (imVoices.length > 40) imVoices.shift();
}
function imPianoChord(c, t, beats) {
  const iv = (CH_TYPES.find((x) => x[0] === c.type) || CH_TYPES[0])[3];
  const r = 48 + ((c.root + 12 - 4) % 12) + 4 - 12, when = Math.max(0, t - ctx.currentTime), dur = beats * 60 / IM.bpm * 0.92;
  if (!imBass()) pnNote(r, when, 0.42, dur);   // with the bass the piano leaves the low root to you
  for (const x of iv.slice(0, 4)) { let m = c.root + x; while (m < 55) m += 12; while (m > 69) m -= 12; pnNote(m, when + 0.01, 0.32, dur); }
}
function imDrums(t, b) {
  const e = 30 / IM.bpm;
  if (b % 2 === 0) drumHit('kick', t, b === 0 ? 0.7 : 0.55); else drumHit('snare', t, 0.45);
  drumHit('hat', t, 0.35); drumHit('hat', t + e, 0.2);
}
const imRun = { on: false, timer: 0, nextT: 0, beat: 0, marks: [], raf: 0 };
async function imStart() {
  if (imRun.on) return;
  if (!audioContext()) return;
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
  imDemoStop(); stopTone(); metroStop(); chStopSound();
  if (IM.drums) loadKit(); if (IM.piano) loadPiano();
  Object.assign(imRun, { on: true, nextT: ctx.currentTime + 0.15, beat: 0, marks: [] });
  imSchedule(); imRun.timer = setInterval(imSchedule, 25);
  const b = $('imStart'); b.classList.add('on'); b.querySelector('span').textContent = 'Stopp'; b.querySelector('use').setAttribute('href', '#i-stop');
  imRun.raf = requestAnimationFrame(imFollow);
  lockScreen(); imRender();
}
function imStop() {
  if (!imRun.on) return;
  imRun.on = false; clearInterval(imRun.timer); cancelAnimationFrame(imRun.raf);
  if (PN_READY) pnSilence();
  const b = $('imStart'); b.classList.remove('on'); b.querySelector('span').textContent = 'Begleitung'; b.querySelector('use').setAttribute('href', '#i-play');
  imBeat = -1; imRender();
}
function imSchedule() {
  if (!imRun.on) return;
  const s = imSong(), per = imSlotBeats(), bd = 60 / IM.bpm;
  while (imRun.nextT < ctx.currentTime + 0.12) {
    const k = imRun.beat, slot = Math.floor(k / per), inSlot = k % per, ci = (imCur0 + slot) % s.chords.length;
    if (IM.drums) imDrums(imRun.nextT, inSlot % 4); else prClick(imRun.nextT, inSlot % 4 === 0);
    if (inSlot === 0 && IM.piano) imPianoChord(s.chords[ci], imRun.nextT, per);
    imRun.marks.push({ t: imRun.nextT, ci, b: inSlot });
    imRun.nextT += bd; imRun.beat++;
  }
}
let imCur0 = 0;
function imFollow() {
  if (!imRun.on) return;
  let m = null;
  while (imRun.marks.length && imRun.marks[0].t <= ctx.currentTime + 0.02) m = imRun.marks.shift();
  if (m) {
    const changed = m.ci !== imCur, soon = (m.b === imSlotBeats() - 1) !== (imBeat === imSlotBeats() - 1);
    imCur = m.ci; imBeat = m.b;
    if (changed || soon) { imTap = null; imChordRender(); }
  }
  imRun.raf = requestAnimationFrame(imFollow);
}
// demo of a run: the chord on the piano, the run on the guitar, the finger shown on each note
function imDemoStop() { for (const t of imDemoT) clearTimeout(t); imDemoT = []; for (const o of imVoices) { try { o.stop(); } catch (e) {} } imVoices = []; if (imBass() && ctx) BassAudio.stopAll(); imActive = -1; for (const id of ['imPlayLick', 'imSlowLick']) $(id).classList.remove('on'); }
async function imDemo(slow) {
  const L = imLickList[IM.lick]; if (!L) return;
  const was = imActive >= 0; imDemoStop(); if (was) { imBoardDraw(); return; }
  imStop();
  if (!audioContext()) return;
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
  if (IM.piano) await Promise.race([loadPiano(), new Promise((r) => setTimeout(r, 1500))]);
  const s = imSong(), c = s.chords[imCur], n = s.chords[imNextIdx()], bd = 60 / (IM.bpm * (slow ? 0.65 : 1)), t0 = ctx.currentTime + 0.12;
  if (IM.piano) { const keep = IM.bpm; IM.bpm = 60 / bd; imPianoChord(c, t0, 4); if (L.len > 4) imPianoChord(L.id === 'lead' ? n : c, t0 + 4 * bd, 4); IM.bpm = keep; }
  L.notes.forEach((x, i) => {
    imPluck(x.m, t0 + x.at * bd, x.d * bd + 0.6, 0.55);
    imDemoT.push(setTimeout(() => { imActive = i; imBoardDraw(); }, Math.max(0, (t0 - ctx.currentTime + x.at * bd) * 1000)));
  });
  const end = (t0 - ctx.currentTime + Math.max(L.len, 4) * bd) * 1000 + 250;
  imDemoT.push(setTimeout(() => { imActive = -1; for (const id of ['imPlayLick', 'imSlowLick']) $(id).classList.remove('on'); imBoardDraw(); }, end));
  $(slow ? 'imSlowLick' : 'imPlayLick').classList.add('on');
}
function imOpen() {
  // coming from Üben › Bass the board turns into the bass neck (and back from Gitarre)
  if (PRF === 'bass' && !imBass()) { IM.inst = 'bass'; imScrolledFor = ''; imSave(); }
  else if (PRF === 'guitar' && imBass()) { IM.inst = 'guitar'; imScrolledFor = ''; imSave(); }
  if (imBass() && ctx) BassAudio.loadSamples(ctx);
  imRender();
}
function imClose() { imStop(); imDemoStop(); }

// ---- input ----
$('imInst').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b || b.dataset.i === IM.inst) return; imStop(); imDemoStop(); IM.inst = b.dataset.i; imScrolledFor = ''; imSeed = (imSeed * 48271 + 11) % 2147483647 || 7; imSave(); imRender(); });
$('imMode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; imDemoStop(); IM.mode = b.dataset.m; imScrolledFor = ''; imSave(); imRender(); });
$('imSong').addEventListener('change', (e) => { imStop(); imDemoStop(); IM.song = e.target.value; imCur = 0; imScrolledFor = ''; imSave(); imRender(); });
$('imSeq').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (imRun.on) return;   // while the band plays, the band decides
  imDemoStop(); imCur = +b.dataset.i; imTap = null; imChordRender();
  if (audioContext() && IM.piano) { loadPiano().then(() => imPianoChord(imSong().chords[imCur], ctx.currentTime + 0.02, 2)); }
});
$('imOpts').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  imDemoStop();
  if (IM.mode === 'chord') IM.only = b.dataset.o; else IM.scale = b.dataset.o;
  imSave(); imRender();
});
$('imPos').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; imDemoStop(); IM.pos = +b.dataset.p; imScrolledFor = ''; imSave(); imRender(); });
$('imLicks').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; imDemoStop(); IM.lick = +b.dataset.i; imSave(); imLicksCards(); $('imTip').textContent = imTipText(imSong().chords[imCur]); imBoardDraw(); imDemo(false); });
$('imPlayLick').addEventListener('click', () => imDemo(false));
$('imSlowLick').addEventListener('click', () => imDemo(true));
$('imNewLicks').addEventListener('click', () => { imDemoStop(); imSeed = (imSeed * 48271 + 11) % 2147483647 || 7; imChordRender(); });
$('imBoard').addEventListener('click', (e) => {
  const g = e.target.closest('.fb-dot'); if (!g || !audioContext()) return;
  if (ctx.state !== 'running') ctx.resume();
  const s = +g.dataset.s, f = +g.dataset.f;
  imPluck(imTun()[s] + f, ctx.currentTime + 0.01, 1.4, 0.55);
  if (IM.mode !== 'licks') { imTap = { s, f }; imBoardDraw(); clearTimeout(imBoardDraw.t); imBoardDraw.t = setTimeout(() => { imTap = null; imBoardDraw(); }, 450); }
});
$('imStart').addEventListener('click', () => { if (imRun.on) imStop(); else { imCur0 = imCur; imStart(); } });
const imTempo = (d) => { IM.bpm = Math.max(40, Math.min(160, IM.bpm + d)); $('imBpm').textContent = IM.bpm; imSave(); };
$('imSlower').addEventListener('click', () => imTempo(-4));
$('imFaster').addEventListener('click', () => imTempo(4));
$('imTPiano').addEventListener('click', () => { IM.piano = !IM.piano; imSave(); imRender(); if (IM.piano) loadPiano(); });
$('imTDrums').addEventListener('click', () => { IM.drums = !IM.drums; imSave(); imRender(); if (IM.drums) loadKit(); });
$('imTDeg').addEventListener('click', () => { IM.deg = !IM.deg; imSave(); imRender(); });
$('imTBars').addEventListener('click', () => { const on = imRun.on; imStop(); IM.bars = IM.bars === 2 ? 1 : 2; imSave(); imRender(); if (on) { imCur0 = imCur; imStart(); } });
addEventListener('resize', () => { if (prScreen === 'impro' && !$('prImpro').hidden) { imScrolledFor = ''; imBoardDraw(); } });
IM_OK = true;
return { imOpen, imClose };
})()

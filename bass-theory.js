'use strict';

// Pure bass guitar music theory, fretboard geometry, fingering, Nashville numbers,
// transitions, and pocket timing logic. Used by both index.html and Node tests.
const BassTheory = (() => {
  // Rig definitions: low string -> high string (MIDI sounding pitch)
  const RIGS = {
    '4':  { id: '4',  name: '4 Saiten', short: '4-Saiter', strings: [28, 33, 38, 43], names: ['E', 'A', 'D', 'G'], tunerBass: '4', tunerKey: 'std' },
    '4d': { id: '4d', name: 'Drop D',   short: 'Drop D',   strings: [26, 33, 38, 43], names: ['D', 'A', 'D', 'G'], tunerBass: '4', tunerKey: 'dropd' },
    '5':  { id: '5',  name: '5 Saiten', short: '5-Saiter', strings: [23, 28, 33, 38, 43], names: ['H', 'E', 'A', 'D', 'G'], tunerBass: '5', tunerKey: 'std' },
  };

  // German note names (H = B natural, B = Bb)
  const NOTES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'B', 'H'];
  const NOTES_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'B', 'H'];
  const FLAT_KEYS   = new Set([5, 10, 3, 8, 1]); // F, Bb, Eb, Ab, Db
  const DEGREES     = ['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'];
  const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
  const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];

  const PC_MAP = {
    C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5,
    'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 10, H: 11,
  };

  function getRig(rigId) {
    return RIGS[rigId] || RIGS['4'];
  }

  function normPc(pc) {
    return ((pc % 12) + 12) % 12;
  }

  function noteName(pcOrMidi, useFlats = false) {
    const pc = normPc(pcOrMidi);
    return (useFlats ? NOTES_FLAT : NOTES_SHARP)[pc];
  }

  function parseNotePc(str) {
    if (!str || typeof str !== 'string') return -1;
    const m = /^([A-H])([#b]?)/.exec(str.trim());
    if (!m) return -1;
    const key = m[1] + (m[2] || '');
    return Object.prototype.hasOwnProperty.call(PC_MAP, key) ? PC_MAP[key] : -1;
  }

  // Parse a chord symbol like "D/F#", "G/H", "Em7", "Cadd9", "Hm", "Bbmaj7/D"
  function parseChord(symbol) {
    if (!symbol || typeof symbol !== 'string') return null;
    const s = symbol.trim();
    const parts = s.split('/');
    const main = parts[0].trim();
    const m = /^([A-H][#b]?)(.*)$/.exec(main);
    if (!m) return null;
    const root = parseNotePc(m[1]);
    if (root < 0) return null;
    const qual = m[2].trim();
    const bassStr = parts[1] ? parts[1].trim() : '';
    const slashPc = bassStr ? parseNotePc(bassStr) : -1;
    const isSlash = slashPc >= 0 && slashPc !== root;
    const minor = /^m(?!aj)/i.test(qual);
    return {
      symbol: s,
      rootName: m[1],
      root,
      qual,
      minor,
      bass: isSlash ? slashPc : root,
      bassName: isSlash ? bassStr : m[1],
      isSlash,
    };
  }

  // Nashville number for a chord relative to a major key (e.g., G major: D/F# -> "5/7", Em -> "6m")
  function nashvilleChord(symbol, keyPc) {
    const c = typeof symbol === 'string' ? parseChord(symbol) : symbol;
    if (!c) return '';
    const rDeg = DEGREES[normPc(c.root - keyPc)];
    const mTag = c.minor ? 'm' : (/dim|°/.test(c.qual) ? '°' : '');
    if (!c.isSlash) return rDeg + mTag;
    const bDeg = DEGREES[normPc(c.bass - keyPc)];
    return `${rDeg}${mTag}/${bDeg}`;
  }

  // Degree label of a single pitch class relative to keyPc
  function degreeName(pcOrMidi, keyPc) {
    return DEGREES[normPc(pcOrMidi - keyPc)];
  }

  // MIDI pitch on (rig, stringIndex, fret)
  function fretMidi(rigId, stringIndex, fret) {
    const rig = getRig(rigId);
    if (stringIndex < 0 || stringIndex >= rig.strings.length) return -1;
    return rig.strings[stringIndex] + fret;
  }

  // Recommended left-hand finger for a fret in a given hand position anchor (1-2-4 contrabass in frets 1..4)
  function fingerForFret(fret, anchorFret = 1) {
    if (fret <= 0) return 0; // open string
    const base = Math.max(1, anchorFret);
    const d = fret - base;
    if (base <= 4) {
      // Contrabass 1-2-4 fingering prevents hand over-stretching in low frets
      if (d <= 0) return 1;
      if (d === 1) return 2;
      if (d === 2) return 4;
      return 4;
    }
    // One-finger-per-fret from 5th fret upward
    if (d <= 0) return 1;
    if (d === 1) return 2;
    if (d === 2) return 3;
    return 4;
  }

  // Find all fretboard positions for a pitch class up to maxFret
  function positionsForPc(rigId, pc, maxFret = 12) {
    const rig = getRig(rigId);
    const target = normPc(pc);
    const out = [];
    for (let s = 0; s < rig.strings.length; s++) {
      for (let f = 0; f <= maxFret; f++) {
        const midi = rig.strings[s] + f;
        if (normPc(midi) === target) out.push({ s, f, midi });
      }
    }
    return out;
  }

  // Pick the most playable bass position for a target pitch class near a preferred fret window
  function bestBassPosition(rigId, pc, opts = {}) {
    const { minFret = 0, maxFret = 9, preferFret = 3, preferLow = true } = opts;
    const all = positionsForPc(rigId, pc, maxFret).filter((p) => p.f >= minFret);
    if (!all.length) return positionsForPc(rigId, pc, 12)[0] || { s: 0, f: 0, midi: getRig(rigId).strings[0] };
    all.sort((a, b) => {
      const score = (p) => {
        const dist = Math.abs(p.f - preferFret);
        const openBonus = p.f === 0 && preferFret <= 3 ? -0.6 : 0;
        const lowBonus = preferLow ? p.midi * 0.18 : 0;
        const highStringPenalty = p.s >= getRig(rigId).strings.length - 1 ? 2.5 : 0;
        return dist + openBonus + lowBonus + highStringPenalty;
      };
      return score(a) - score(b);
    });
    return all[0];
  }

  // Build Worship Box (I - V - vi - IV) fretboard positions in any major key
  function worshipBox(rigId, keyPc) {
    const rig = getRig(rigId);
    const useFlats = FLAT_KEYS.has(normPc(keyPc));
    // Find a comfortable root on one of the two lowest playable strings (preferring frets 0..7)
    const rootPos = bestBassPosition(rigId, keyPc, { minFret: 0, maxFret: 7, preferFret: 3, preferLow: true });
    const preferFret = Math.max(2, rootPos.f);
    const specs = [
      { deg: '1',  pc: normPc(keyPc),     minor: false },
      { deg: '5',  pc: normPc(keyPc + 7), minor: false },
      { deg: '6m', pc: normPc(keyPc + 9), minor: true  },
      { deg: '4',  pc: normPc(keyPc + 5), minor: false },
    ];
    return specs.map((sp) => {
      const pos = bestBassPosition(rigId, sp.pc, {
        minFret: Math.max(0, preferFret - 3),
        maxFret: Math.min(10, preferFret + 4),
        preferFret,
        preferLow: true,
      });
      const anchor = Math.max(1, Math.min(pos.f || 1, preferFret));
      return {
        deg: sp.deg,
        chord: noteName(sp.pc, useFlats) + (sp.minor ? 'm' : ''),
        note: noteName(sp.pc, useFlats),
        pc: sp.pc,
        s: pos.s,
        f: pos.f,
        midi: pos.midi,
        finger: fingerForFret(pos.f, anchor),
        stringName: rig.names[pos.s],
      };
    });
  }

  // Generate diatonic or chromatic transition notes from one MIDI bass note to another
  function buildTransition(fromMidi, toMidi, keyPc, style = 'diatonic') {
    if (fromMidi === toMidi) return [];
    const dir = toMidi > fromMidi ? 1 : -1;
    if (style === 'chromatic') {
      return [toMidi - dir];
    }
    const scaleSet = new Set(MAJOR_SCALE.map((x) => normPc(keyPc + x)));
    const between = [];
    for (let m = fromMidi + dir; dir > 0 ? m < toMidi : m > toMidi; m += dir) {
      if (scaleSet.has(normPc(m))) between.push(m);
    }
    if (between.length) return between.slice(0, 3);
    return [toMidi - dir];
  }

  // Evaluate pocket timing deviation in milliseconds relative to target beat/kick
  function evalPocket(deltaMs, toleranceMs = 35) {
    const abs = Math.abs(deltaMs);
    if (abs <= toleranceMs) {
      return { zone: 'pocket', label: 'Im Pocket', score: Math.round(100 - (abs / toleranceMs) * 20), deltaMs: Math.round(deltaMs) };
    }
    if (deltaMs < 0) {
      return { zone: 'early', label: 'Etwas früh (treibend)', score: Math.max(0, Math.round(80 - (abs - toleranceMs) * 0.8)), deltaMs: Math.round(deltaMs) };
    }
    return { zone: 'late', label: 'Etwas spät (laid-back)', score: Math.max(0, Math.round(80 - (abs - toleranceMs) * 0.8)), deltaMs: Math.round(deltaMs) };
  }


  // ---------------------------------------------------------------- Phase 2–4 helpers

  const INTERVALS = {
    0: 'Prime', 1: 'kleine Sekunde', 2: 'große Sekunde', 3: 'kleine Terz', 4: 'große Terz', 5: 'Quarte',
    6: 'Tritonus', 7: 'Quinte', 8: 'kleine Sexte', 9: 'große Sexte', 10: 'kleine Septime (b7)', 11: 'große Septime', 12: 'Oktave',
  };
  function intervalName(semi) {
    const a = Math.abs(semi);
    if (a === 12) return INTERVALS[12];
    return INTERVALS[a % 12] || '';
  }

  // Nashville number from pitch classes (used by the songbook, where chords are already parsed)
  function nashvillePcs(rootPc, minor, bassPc, keyPc, qual = '') {
    const r = DEGREES[normPc(rootPc - keyPc)];
    const tag = minor ? 'm' : (/dim|°/.test(qual) ? '°' : '');
    if (bassPc == null || bassPc < 0 || normPc(bassPc) === normPc(rootPc)) return r + tag;
    return `${r}${tag}/${DEGREES[normPc(bassPc - keyPc)]}`;
  }

  // Signed delta (ms) from an onset time to the nearest target time (both in seconds)
  function nearestDelta(t, times) {
    let best = null;
    for (const x of times || []) {
      const d = (t - x) * 1000;
      if (best === null || Math.abs(d) < Math.abs(best)) best = d;
    }
    return best;
  }

  // Pocket grid for one bar: which step starts a note, how long it rings, rests and mutes
  // events: [{t, len, mute, ghost}] in steps; returns [{start, ring, mute, ghost}] for each step
  function pocketGrid(events, steps = 16) {
    const cells = Array.from({ length: steps }, () => ({ start: false, ring: false, mute: false, ghost: false }));
    for (const ev of events || []) {
      const t = Math.round(ev.t);
      if (t < 0 || t >= steps) continue;
      if (ev.mute) { cells[t].mute = true; continue; }
      cells[t].start = true;
      if (ev.ghost) { cells[t].ghost = true; continue; }
      const end = Math.min(steps, t + Math.max(1, Math.round(ev.len || 1)));
      for (let i = t; i < end; i++) cells[i].ring = true;
    }
    return cells;
  }

  // How long notes ring compared to the space they own (100 % legato, ~75 % normal, ~35 % staccato)
  function noteLengthPct(events, steps = 16) {
    const ev = (events || []).filter((e) => !e.mute && !e.ghost).sort((a, b) => a.t - b.t);
    if (!ev.length) return 0;
    let sum = 0;
    ev.forEach((e, i) => {
      const room = (i + 1 < ev.length ? ev[i + 1].t : steps) - e.t;
      sum += Math.min(1, (e.len || 0) / Math.max(1, room));
    });
    return Math.round((sum / ev.length) * 100);
  }

  // A bass position near a fret window, or the nearest fallback
  function posNear(rigId, pc, prefer, lo = 0, hi = 12) {
    return bestBassPosition(rigId, pc, { minFret: Math.max(0, lo), maxFret: Math.min(15, hi), preferFret: prefer });
  }

  // MIDI note for a pitch class in the bass register close to a reference MIDI note
  function nearMidi(pc, ref) {
    let m = ref - normPc(ref - pc);
    if (ref - m > 6) m += 12;
    return m;
  }

  // Map a MIDI pitch onto a playable (string, fret) on the rig, preferring a fret window
  function placeMidi(rigId, midi, prefer = 3) {
    const rig = getRig(rigId);
    let best = null;
    for (let s = 0; s < rig.strings.length; s++) {
      const f = midi - rig.strings[s];
      if (f < 0 || f > 15) continue;
      const score = Math.abs(f - prefer) + (s === rig.strings.length - 1 ? 1.5 : 0);
      if (!best || score < best.score) best = { s, f, midi, score };
    }
    if (!best) return null;
    return { s: best.s, f: best.f, midi };
  }

  // Check a user-drawn run (draw drill): notes in order between from and to
  // kind: 'up' | 'down' | 'chrom'
  function checkRun(notes, fromMidi, toMidi, keyPc, kind = 'up') {
    const list = (notes || []).filter((m) => Number.isFinite(m));
    if (!list.length) return { ok: false, msg: 'Tippe die Durchgangstöne zwischen Start und Ziel an.' };
    const dir = toMidi > fromMidi ? 1 : -1;
    if (kind === 'chrom') {
      if (list.length !== 1) return { ok: false, msg: 'Eine chromatische Annäherung ist genau ein Ton: einen Halbton vor dem Ziel.' };
      const d = toMidi - list[0];
      if (Math.abs(d) !== 1) return { ok: false, msg: `Der Ton muss genau einen Halbton unter oder über ${noteName(toMidi)} liegen.` };
      return { ok: true, msg: 'Richtig! Ein Halbton führt zielsicher ins Ziel.' };
    }
    const scale = new Set(MAJOR_SCALE.map((x) => normPc(keyPc + x)));
    let prev = fromMidi;
    for (const m of list) {
      if ((m - prev) * dir <= 0) return { ok: false, msg: dir > 0 ? 'Ein Walk-Up geht Schritt für Schritt aufwärts.' : 'Ein Walk-Down geht Schritt für Schritt abwärts.' };
      if (Math.abs(m - prev) > 2) return { ok: false, msg: `Von ${noteName(prev)} nach ${noteName(m)} ist ein Sprung. Nimm die Töne dazwischen.` };
      if (!scale.has(normPc(m))) return { ok: false, msg: `${noteName(m)} gehört nicht zur Tonart. Bleib auf der Tonleiter.` };
      prev = m;
    }
    if (Math.abs(toMidi - prev) > 2) return { ok: false, msg: `Bis ${noteName(toMidi)} fehlt noch ein Ton.` };
    if (prev === toMidi) return { ok: false, msg: 'Das Ziel selbst gehört nicht dazu: nur die Töne davor.' };
    return { ok: true, msg: 'Richtig! Der Lauf führt Schritt für Schritt ins Ziel.' };
  }

  // Bass line for chord loops (prayer, band). chords: [{root, bass?}] pitch classes
  // style: 'root' (ganze Noten) | 'pedal' (Orgelpunkt auf keyPc) | 'swell' | 'puls' (Achtel) | 'r58' (Grundton-Quinte-Oktave)
  // Returns per chord: [{t, len, midi, s, f, swell?}] in eighths (8 per bar)
  function bassLine(chords, style, keyPc, rigId, steps = 8) {
    const rig = getRig(rigId);
    const low = rig.strings[0];
    const tonic = nearMidi(keyPc, low + 7);
    let prev = tonic;
    return (chords || []).map((c) => {
      const pc = style === 'pedal' ? normPc(keyPc) : normPc(c.bass != null && c.bass >= 0 ? c.bass : c.root);
      let m = style === 'pedal' ? tonic : nearMidi(pc, prev);
      while (m < low) m += 12;
      while (m > low + 19) m -= 12;
      prev = m;
      const at = (midi) => { const p = placeMidi(rigId, midi, 4) || { s: 0, f: Math.max(0, midi - low) }; return { s: p.s, f: p.f }; };
      const ev = (t, len, midi, extra) => Object.assign({ t, len, midi }, at(midi), extra || {});
      if (style === 'puls') return Array.from({ length: steps }, (_, i) => ev(i, 0.8, m));
      if (style === 'r58') {
        const fifth = m + 7 <= low + 24 ? m + 7 : m - 5;
        return [ev(0, 3, m), ev(3, 1, fifth), ev(4, 2, m + 12 <= low + 24 ? m + 12 : m), ev(6, 2, fifth)];
      }
      return [ev(0, steps - 0.3, m, style === 'swell' ? { swell: true } : null)];
    });
  }

  // Key change approach for the bass: a run into the new tonic
  // kind 'half' (chromatischer Leitton), 'dom' (V7-Auftakt: 5 dann Leitton)
  function modApproach(fromKey, toKey, rigId, kind = 'dom') {
    const rig = getRig(rigId);
    const low = rig.strings[0];
    let target = nearMidi(toKey, low + 7);
    while (target < low + 1) target += 12;
    const lead = target - 1;
    const out = kind === 'half'
      ? [{ midi: nearMidi(fromKey, target), lbl: 'alte 1' }, { midi: lead, lbl: 'Leitton' }, { midi: target, lbl: 'neue 1' }]
      : [{ midi: nearMidi(fromKey, target), lbl: 'alte 1' }, { midi: nearMidi(normPc(toKey + 7), target), lbl: 'neue 5' }, { midi: lead, lbl: 'Leitton' }, { midi: target, lbl: 'neue 1' }];
    return out.map((x) => { const p = placeMidi(rigId, x.midi, 4); return Object.assign(x, p ? { s: p.s, f: p.f } : { s: 0, f: Math.max(0, x.midi - low) }); });
  }

  // Curated bass runs for the improvisation screen (built from rules, all playable)
  // cur/next: {root, minor}, win: {a, b} fret window
  function bassLicks(rigId, cur, next, keyPc, win) {
    const rig = getRig(rigId);
    const a = win ? win.a : 0, b = win ? win.b : 7, pref = Math.round((a + b) / 2);
    const scale = MAJOR_SCALE.map((x) => normPc(keyPc + x));
    const place = (midi) => placeMidi(rigId, midi, pref) || { s: 0, f: Math.max(0, midi - rig.strings[0]), midi };
    const rootPos = posNear(rigId, cur.root, pref, a, b);
    const r = rootPos.midi;
    const nRoot = nearMidi(next.root, r);
    const third = r + (cur.minor ? 3 : 4);
    const mk = (id, name, how, seq) => {
      let t = 0;
      const notes = [];
      for (const [m, d] of seq) {
        if (m !== null) { const p = place(m); notes.push({ s: p.s, f: p.f, m, at: t, d, fi: fingerForFret(p.f, Math.max(1, a)) }); }
        t += d;
      }
      return { id, name, how, notes, len: t };
    };
    const up = [];
    for (let m = r + 1; m < nRoot && up.length < 3; m++) if (scale.includes(normPc(m))) up.push(m);
    const down = [];
    for (let m = r - 1; m > nRoot && down.length < 3; m--) if (scale.includes(normPc(m))) down.push(m);
    const walk = nRoot > r ? up : down;
    const out = [
      mk('r58', 'Grundton – Quinte – Oktave', 'Das Fundament: Grundton auf die Eins, Quinte und Oktave als Weg zurück.', [[r, 1.5], [r + 7, 0.5], [r + 12, 1], [r + 7, 1]]),
      mk('ct', 'Akkordtöne (1 – 3 – 5 – 3)', 'Grundton, Terz, Quinte: Der Bass zeichnet den Akkord nach.', [[r, 1], [third, 1], [r + 7, 1], [third, 1]]),
      mk('walk', `Walk zu ${noteName(next.root)}`, 'Auf Schlag 3 losgehen und Schritt für Schritt auf der Tonleiter ins nächste Fundament laufen.', (() => { const w = walk.slice(-2); return [[r, 4 - w.length], ...w.map((m) => [m, 1]), [nRoot, 2]]; })()),
      mk('chrom', `Chromatisch zu ${noteName(next.root)}`, 'Auf der Vier ein Halbton vor dem Ziel: der sicherste Weg in jeden Akkordwechsel.', [[r, 1], [r, 1], [r + 7 <= r + 12 ? r + 7 : r, 1], [nRoot + (nRoot > r ? -1 : 1), 1], [nRoot, 2]]),
      mk('pass', 'Durchgang über die Terz', 'Worship-Übergang: zwischen zwei Akkorden die Terz im Bass (wie 1 → 1/3 → 4).', [[r, 2], [third, 2], [nRoot, 2]]),
      mk('oct', 'Oktav-Puls', 'Achtel im Wechsel tief und hoch: Energie für Refrain und Bridge.', [[r, 0.5], [r + 12, 0.5], [r, 0.5], [r + 12, 0.5], [r, 0.5], [r + 12, 0.5], [r, 0.5], [r + 12, 0.5]]),
    ];
    return out.filter((x) => x.notes.length >= 3);
  }

  // A worship turnaround in a key: chords for the arc / gospel passing / walking lines
  function degreeChord(keyPc, deg, minor = null, bassDeg = null) {
    const steps = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11 };
    const isMin = minor === null ? [2, 3, 6].includes(deg) : minor;
    const root = normPc(keyPc + steps[deg]);
    const bass = bassDeg ? normPc(keyPc + steps[bassDeg]) : root;
    const useFlats = FLAT_KEYS.has(normPc(keyPc));
    return { root, minor: isMin, bass, name: noteName(root, useFlats) + (isMin ? 'm' : '') + (bass !== root ? '/' + noteName(bass, useFlats) : '') };
  }

  return {
    RIGS,
    NOTES_SHARP,
    NOTES_FLAT,
    FLAT_KEYS,
    DEGREES,
    MAJOR_SCALE,
    MINOR_SCALE,
    getRig,
    normPc,
    noteName,
    parseNotePc,
    parseChord,
    nashvilleChord,
    degreeName,
    fretMidi,
    fingerForFret,
    positionsForPc,
    bestBassPosition,
    worshipBox,
    buildTransition,
    evalPocket,
    INTERVALS,
    intervalName,
    nashvillePcs,
    nearestDelta,
    pocketGrid,
    noteLengthPct,
    posNear,
    nearMidi,
    placeMidi,
    checkRun,
    bassLine,
    modApproach,
    bassLicks,
    degreeChord,
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BassTheory;

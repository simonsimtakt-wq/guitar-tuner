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
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BassTheory;

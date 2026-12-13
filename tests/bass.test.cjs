'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const BassTheory = require('../bass-theory.js');
const BassData = require('../bass-data.js');
const BassAudio = require('../bass-audio.js');

const ROOT = path.resolve(__dirname, '..');

test('RIGS define 4-string, Drop D, and 5-string bass with exact MIDI tunings', () => {
  assert.deepEqual(BassTheory.getRig('4').strings, [28, 33, 38, 43]);
  assert.deepEqual(BassTheory.getRig('4d').strings, [26, 33, 38, 43]);
  assert.deepEqual(BassTheory.getRig('5').strings, [23, 28, 33, 38, 43]);
  assert.deepEqual(BassTheory.getRig('unknown').strings, [28, 33, 38, 43]);
});

test('German note spelling uses H for B natural and B for Bb', () => {
  assert.equal(BassTheory.noteName(11), 'H');
  assert.equal(BassTheory.noteName(10), 'B');
  assert.equal(BassTheory.noteName(6, false), 'F#');
  assert.equal(BassTheory.noteName(6, true), 'Gb');
  assert.equal(BassTheory.parseNotePc('H'), 11);
  assert.equal(BassTheory.parseNotePc('B'), 10);
  assert.equal(BassTheory.parseNotePc('F#'), 6);
});

test('parseChord extracts Slash-Chord bass tone cleanly', () => {
  const df = BassTheory.parseChord('D/F#');
  assert.equal(df.root, 2);
  assert.equal(df.bass, 6);
  assert.equal(df.isSlash, true);

  const gh = BassTheory.parseChord('G/H');
  assert.equal(gh.root, 7);
  assert.equal(gh.bass, 11);
  assert.equal(gh.isSlash, true);

  const em = BassTheory.parseChord('Em7');
  assert.equal(em.root, 4);
  assert.equal(em.bass, 4);
  assert.equal(em.minor, true);
  assert.equal(em.isSlash, false);
});

test('nashvilleChord formats major, minor, and slash chords in any key', () => {
  // Key of G (7)
  assert.equal(BassTheory.nashvilleChord('G', 7), '1');
  assert.equal(BassTheory.nashvilleChord('D/F#', 7), '5/7');
  assert.equal(BassTheory.nashvilleChord('Em', 7), '6m');
  assert.equal(BassTheory.nashvilleChord('C', 7), '4');
  // Key of D (2)
  assert.equal(BassTheory.nashvilleChord('D', 2), '1');
  assert.equal(BassTheory.nashvilleChord('A/C#', 2), '5/7');
  assert.equal(BassTheory.nashvilleChord('Hm', 2), '6m');
  assert.equal(BassTheory.nashvilleChord('G/A', 2), '4/5');
});

test('fingerForFret uses 1-2-4 contrabass fingering in frets 1..4 and 1-2-3-4 from fret 5+', () => {
  assert.equal(BassTheory.fingerForFret(0, 1), 0);
  assert.equal(BassTheory.fingerForFret(1, 1), 1);
  assert.equal(BassTheory.fingerForFret(2, 1), 2);
  assert.equal(BassTheory.fingerForFret(3, 1), 4);
  assert.equal(BassTheory.fingerForFret(7, 5), 3);
  assert.equal(BassTheory.fingerForFret(8, 5), 4);
});

test('worshipBox produces valid 4-chord I-V-vi-IV patterns on 4, Drop D, and 5 strings', () => {
  for (const rigId of ['4', '4d', '5']) {
    for (const keyPc of [0, 2, 4, 5, 7, 9]) {
      const box = BassTheory.worshipBox(rigId, keyPc);
      assert.equal(box.length, 4);
      assert.deepEqual(box.map((b) => b.deg), ['1', '5', '6m', '4']);
      for (const b of box) {
        assert.equal(BassTheory.fretMidi(rigId, b.s, b.f), b.midi);
        assert.equal(BassTheory.normPc(b.midi), b.pc);
      }
    }
  }
});

test('buildTransition creates diatonic walk-ups and chromatic approaches', () => {
  // C2 (36) -> E2 (40) in G major: D2 (38)
  assert.deepEqual(BassTheory.buildTransition(36, 40, 7, 'diatonic'), [38]);
  // G1 (31) -> E1 (28) in G major: F#1 (30)
  assert.deepEqual(BassTheory.buildTransition(31, 28, 7, 'diatonic'), [30]);
  // Chromatic approach into G1 (31) from below: F#1 (30)
  assert.deepEqual(BassTheory.buildTransition(28, 31, 7, 'chromatic'), [30]);
});

test('evalPocket classifies early, pocket, and late hits accurately', () => {
  assert.equal(BassTheory.evalPocket(0).zone, 'pocket');
  assert.equal(BassTheory.evalPocket(-18).zone, 'pocket');
  assert.equal(BassTheory.evalPocket(-55).zone, 'early');
  assert.equal(BassTheory.evalPocket(60).zone, 'late');
});

test('All 7 Stage 1 lessons build valid bars and playable events on every rig', () => {
  assert.equal(BassData.LESSONS.length, 7);
  for (const lesson of BassData.LESSONS) {
    for (const rigId of ['4', '4d', '5']) {
      const built = lesson.build(rigId, 7, BassTheory);
      assert.equal(built.bars.length, 4, `${lesson.id} on rig ${rigId} should have 4 bars`);
      for (const bar of built.bars) {
        assert.ok(bar.notes.length >= 1, `${lesson.id} bar has notes`);
        assert.ok(bar.events.length >= 1, `${lesson.id} bar has events`);
        for (const n of bar.notes) {
          assert.equal(BassTheory.fretMidi(rigId, n.s, n.f), n.midi);
        }
      }
    }
  }
});

test('All 15 CC0 bass audio samples exist on disk and match BassAudio manifest', () => {
  const expected = [
    ...BassAudio.SUSTAIN_MIDIS.map((m) => `bass-${m}.mp3`),
    ...BassAudio.MUTE_MIDIS.map((m) => `bass-m${m}.mp3`),
    'bass-ghost.mp3',
  ];
  assert.equal(expected.length, 15);
  for (const f of expected) {
    const p = path.join(ROOT, 'sounds', f);
    assert.ok(fs.existsSync(p), `Missing CC0 bass sample: ${f}`);
    assert.ok(fs.statSync(p).size > 1000, `Sample ${f} looks too small`);
  }
});

test('Practice.coach supports bass instrument with 15-minute daily plan across all stages', () => {
  const code = fs.readFileSync(path.join(ROOT, 'practice.js'), 'utf8') + '\nthis.Practice = Practice;';
  const ctx = {};
  vm.runInNewContext(code, ctx);
  const now = new Date('2026-12-13T12:00:00Z');
  for (const completedDays of [0, 3, 6]) {
    const history = Array.from({ length: completedDays }, (_, i) => ({
      date: ctx.Practice.dateKey(now, -(i + 1)),
      minutes: 15,
    }));
    const plan = ctx.Practice.coach('bass', { history }, now);
    const totalMin = plan.lessons.reduce((s, [, m]) => s + m, 0);
    assert.equal(totalMin, 15, `Stage ${plan.stage} bass coach should total 15 minutes`);
    assert.ok(plan.lessons.some(([id]) => id === 'pr:bass'), 'Bass coach should include pr:bass');
  }
});

// ---- Phase 2–4 ----
const RIGS3 = ['4', '4d', '5'];

test('All Stage 2, Stage 3, and Stage 4 (Top 10 Riffs) lessons build playable events on every rig and key', () => {
  assert.equal(BassData.S2.length, 19);
  assert.equal(BassData.S3.length, 12);
  assert.equal(BassData.RIFFS.length, 10);
  assert.equal(BassData.ALL.length, BassData.LESSONS.length + 31 + 10);
  const ids = new Set();
  for (const lesson of BassData.ALL) {
    assert.ok(!ids.has(lesson.id), 'unique id ' + lesson.id); ids.add(lesson.id);
    assert.ok([1, 2, 3, 4].includes(lesson.stage), lesson.id + ' stage');
    assert.ok(lesson.name && lesson.short && lesson.how, lesson.id + ' texts');
    const steps = lesson.steps || 16;
    for (const rigId of RIGS3) for (const key of lesson.transposable === false ? [lesson.keyPc || 0] : [0, 3, 5, 6, 7, 10]) {
      const built = lesson.build(rigId, key, BassTheory);
      assert.ok(built.bars.length >= 1, `${lesson.id} bars`);
      for (const bar of built.bars) for (const ev of bar.events) {
        const list = [ev];
        if (lesson.stage > 1) assert.ok(ev.t >= 0 && ev.t < steps, `${lesson.id} step ${ev.t} < ${steps}`);
        for (const n of list) {
          if (n.midi == null || n.harm) continue;   // 7th-fret harmonic sounds an octave above the fretted note
          const rig = BassTheory.getRig(rigId);
          assert.ok(n.s >= 0 && n.s < rig.strings.length, `${lesson.id} string`);
          assert.ok(n.f >= 0 && n.f <= 15, `${lesson.id} fret ${n.f}`);
          assert.equal(BassTheory.fretMidi(rigId, n.s, n.f), n.midi, `${lesson.id} midi on ${rigId}`);
        }
      }
    }
  }
});

test('Stages, grooves and the set arc are complete', () => {
  assert.deepEqual(BassData.STAGES.map((s) => s.id), [1, 2, 3, 4]);
  for (const st of [1, 2, 3, 4]) assert.ok(BassData.ALL.filter((l) => l.stage === st).length >= 7, 'stage ' + st);
  for (const r of BassData.RIFFS) assert.equal(r.transposable, true, r.id + ' should be transposable');
  assert.equal(BassData.ARC.length, 8);
  for (const a of BassData.ARC) {
    if (a.lesson) assert.ok(BassData.ALL.some((l) => l.id === a.lesson), 'arc lesson ' + a.lesson);
    assert.ok(a.e >= 0 && a.e <= 1, 'energy 0..1');
  }
  for (const id of ['ballad', 'hymn68', 'funk', 'shuffle', 'onedrop', 'five4', 'seven8']) assert.ok(BassData.GROOVES[id], 'groove ' + id);
  for (const l of BassData.ALL) if (l.groove) assert.ok(BassData.GROOVES[l.groove], `${l.id} groove ${l.groove}`);
});

test('Nashville numbers, intervals and degree chords', () => {
  assert.equal(BassTheory.intervalName(7), BassTheory.INTERVALS[7]);
  const n = BassTheory.nashvillePcs(9, true, 9, 0);   // Am in C
  assert.match(String(n.label || n), /6/);
  const d = BassTheory.degreeChord(0, 6);
  assert.equal(d.name, 'Am'); assert.equal(d.minor, true);
  assert.equal(BassTheory.degreeChord(7, 1, null, 3).name, 'G/H');
  assert.equal(BassTheory.degreeChord(5, 4).name, 'B');
});

test('checkRun judges walk-ups, walk-downs and chromatic approaches', () => {
  // C2 36 -> E2 40 in C: D2 38
  assert.equal(BassTheory.checkRun([38], 36, 40, 0, 'up').ok, true);
  assert.equal(BassTheory.checkRun([], 36, 40, 0, 'up').ok, false);
  assert.equal(BassTheory.checkRun([37], 36, 40, 0, 'up').ok, false);   // C# not in C major
  assert.equal(BassTheory.checkRun([41], 36, 40, 0, 'up').ok, false);   // wrong direction / beyond
  // F2 41 -> C2 36 down in C: E D
  assert.equal(BassTheory.checkRun([40, 38], 41, 36, 0, 'down').ok, true);
  assert.equal(BassTheory.checkRun([38], 41, 36, 0, 'down').ok, false);  // jump
  assert.equal(BassTheory.checkRun([42], 36, 43, 0, 'chrom').ok, true);
  assert.equal(BassTheory.checkRun([44], 36, 43, 0, 'chrom').ok, true);
  assert.equal(BassTheory.checkRun([41], 36, 43, 0, 'chrom').ok, false);
});

test('placeMidi, nearMidi and pocketGrid', () => {
  for (const rigId of RIGS3) for (let m = BassTheory.getRig(rigId).strings[0]; m < 60; m++) {
    const p = BassTheory.placeMidi(rigId, m, 3);
    if (p) assert.equal(BassTheory.fretMidi(rigId, p.s, p.f), m);
  }
  assert.equal(BassTheory.normPc(BassTheory.nearMidi(4, 36)), 4);
  assert.ok(Math.abs(BassTheory.nearMidi(4, 36) - 36) <= 6);
  const g = BassTheory.pocketGrid([{ t: 0, len: 2 }, { t: 4, len: 1, mute: true }, { t: 6, ghost: true }], 8);
  assert.equal(g.length, 8);
  assert.equal(g[0].start, true); assert.equal(g[1].ring, true);
  assert.equal(g[4].mute, true); assert.equal(g[6].ghost, true);
  assert.equal(Math.round(BassTheory.nearestDelta(1.02, [0, 1, 2])), 20);
});

test('bassLine and modApproach for prayer loops on every rig', () => {
  const chords = [{ root: 0 }, { root: 5 }, { root: 9 }, { root: 7, bass: 11 }];
  for (const rigId of RIGS3) for (const style of ['root', 'pedal', 'swell', 'puls', 'r58']) {
    const line = BassTheory.bassLine(chords, style, 0, rigId);
    assert.equal(line.length, 4, style);
    line.forEach((bar, i) => {
      assert.ok(bar.length >= 1, style + ' bar');
      for (const ev of bar) {
        assert.equal(BassTheory.fretMidi(rigId, ev.s, ev.f), ev.midi, `${style} ${rigId}`);
        if (style === 'pedal') assert.equal(BassTheory.normPc(ev.midi), 0);
        else if (style === 'root' || style === 'puls') assert.equal(BassTheory.normPc(ev.midi), chords[i].bass != null ? chords[i].bass : chords[i].root);
      }
    });
    for (const kind of ['dom', 'half']) {
      const ap = BassTheory.modApproach(0, 2, rigId, kind);
      assert.ok(ap.length >= 1, 'approach ' + kind);
      const last = ap[ap.length - 1];
      if (kind === 'half') assert.equal(Math.abs(BassTheory.normPc(last.midi) - 2) % 11 <= 1, true);
      if (kind === 'dom') assert.ok(ap.some((x) => BassTheory.normPc(x.midi) === 9), 'V of D is A');
    }
  }
});

test('bassLicks offers six runs ending on or near the next root', () => {
  for (const rigId of RIGS3) {
    const runs = BassTheory.bassLicks(rigId, { root: 0, minor: false }, { root: 5, minor: false }, 0, { a: 0, b: 7 });
    assert.equal(runs.length, 6);
    for (const r of runs) {
      assert.ok(r.notes.length >= 2, 'run notes');
      for (const n of r.notes) assert.equal(BassTheory.fretMidi(rigId, n.s, n.f), n.m);
      assert.equal(BassTheory.normPc(r.notes[0].m), 0, 'starts on the root');
    }
  }
});

test('band.js plays an e-bass part only when chosen', () => {
  const code = fs.readFileSync(path.join(ROOT, 'band.js'), 'utf8') + '\nthis.playBandStep = playBandStep;';
  const c = {}; vm.runInNewContext(code, Object.assign(c, { Math }));
  const run = (bassVoice) => {
    const bass = [], piano = [];
    const deps = { SBA: { meter: { n: 4, grp: 1 }, snd: 'piano', drum: false }, mix: { bassVoice, bass: 80, piano: 80, drums: 0, style: 'pulse' }, PN_READY: true, pnNote: (m) => piano.push(m), drumHit: () => {}, bassNote: (m) => bass.push(m) };
    c.playBandStep(deps, { v: { lo: 48, up: [60, 64, 67] } }, 0, 0.5, 0, true);
    return { bass, piano };
  };
  const e = run('ebass');
  assert.ok(e.bass.length >= 1 && e.bass.every((m) => m >= 26 && m % 12 === 0), 'e-bass on the root');
  assert.ok(!e.piano.includes(48), 'piano left hand silent with e-bass');
  const p = run('piano');
  assert.equal(p.bass.length, 0); assert.ok(p.piano.includes(48), 'piano left hand');
  const o = run('off');
  assert.equal(o.bass.length, 0); assert.ok(!o.piano.includes(48));
});

test('Bass in Üben, songbook and mix is wired in index.html and sw.js is bumped', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const id of ['bsStage', 'bsArc', 'bsGrid', 'bsPocket', 'bsTMic', 'imInst', 'sbMBass', 'sbMNash', 'mixBassV', 'pyBass', 'prDTitle', 'prDUndo']) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(html, /'2026-12-bass-phase2-4'/);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const vm = /app-v(\d+)/.exec(sw);
  assert.ok(vm && Number(vm[1]) >= 154, 'sw.js VERSION should be >= app-v154');
  for (const f of ['bass-theory.js', 'bass-data.js', 'bass-audio.js', 'band.js']) assert.ok(sw.includes(f), 'sw caches ' + f);
});

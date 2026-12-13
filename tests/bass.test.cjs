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

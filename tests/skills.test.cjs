// Lernstand and lessons (LERNPLAN C and D): rules of the self-rating, reviews, day change, damaged and newer records, backup.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const Practice = vm.runInNewContext(fs.readFileSync('practice.js', 'utf8') + '\nPractice');
const html = fs.readFileSync('index.html', 'utf8');
const plain = (x) => JSON.parse(JSON.stringify(x));
const day = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min);
const piano = Practice.lesson('piano.d-g.01');
const rate = (item, l, rating, now, bpm) => Practice.skillAssess(item, l, rating, now, { step: l.steps.length - 1, bpm: bpm ?? item.bpm, sec: 30, add: 30 });

test('every instrument has exactly one complete lesson with a clear success criterion', () => {
  const by = {};
  for (const l of Practice.LESSONS) by[l.instrument] = (by[l.instrument] || 0) + 1;
  assert.deepEqual(plain(by), { piano: 1, keys: 1, guitar: 1, bass: 1, rhythm: 1, cajon: 1, voice: 1 });
  assert.deepEqual(plain(Practice.LESSONS.map((l) => l.instrument)), ['piano', 'keys', 'guitar', 'bass', 'rhythm', 'cajon', 'voice'], 'order of the plan');
  const ids = new Set();
  for (const l of Practice.LESSONS) {
    assert.match(l.id, /^[a-z0-9][a-z0-9.-]{2,39}$/, l.id); assert.ok(!ids.has(l.id)); ids.add(l.id);
    assert.ok(Number.isInteger(l.revision) && l.revision >= 1, l.id);
    assert.ok(l.title && l.goal && l.nextPattern && l.nextGo, l.id + ' texts');
    assert.ok(l.startBpm >= 40 && l.startBpm <= l.targetBpm && l.targetBpm <= 120, l.id + ' tempo');
    assert.ok(l.steps.length >= 4 && l.steps.length <= 6, l.id + ' steps');
    const minutes = l.steps.reduce((n, s) => n + s.minutes, 0);
    assert.ok(minutes >= 8 && minutes <= 15, l.id + ' plan minutes ' + minutes);
    assert.equal(l.steps.filter((s) => s.rate).length, 1, l.id + ' one self-rating');
    assert.ok(l.steps.at(-1).rate, l.id + ' rating at the end');
    assert.ok(l.steps.some((s) => s.success), l.id + ' success criterion');
    assert.ok(l.steps.at(-1).success || l.kind === 'piano', l.id + ' the last step says when it is done');
    for (const s of l.steps) {
      assert.ok(s.id && s.title && s.task && s.help && Number.isInteger(s.minutes) && s.minutes >= 1, l.id + ' ' + s.id);
      if (l.kind !== 'pulse') continue;
      assert.ok(s.listen >= 1 && s.click >= 1 && (s.div === 1 || s.div === 2), l.id + ' ' + s.id + ' run lengths');
      for (const bar of s.bars) {
        const toks = bar.cells.split(' ');
        assert.equal(toks.length, l.meter[0] * s.div, l.id + ' ' + s.id + ' complete bar');
        assert.notEqual(toks[0], '-', l.id + ' ' + s.id + ' a bar never starts with a hold');
        for (const tok of toks) {
          if (tok === '.' || tok === '-') continue;
          if (l.tones) assert.ok(l.tones[tok], l.id + ' ' + s.id + ' tone for ' + tok);
          if (l.sound === 'guitar') assert.ok(tok === 'x' || (tok === '↓' && Array.isArray(bar.chord)), l.id + ' ' + s.id + ' stroke ' + tok);
          if (l.sound === 'cajon') assert.ok(tok === 'B' || tok === 'S', l.id + ' ' + tok);
        }
      }
    }
  }
  // where the cards appear: Keys beside Klavier, Cajón beside Rhythmus
  assert.deepEqual(plain(Practice.lessonsOf('piano').map((l) => l.instrument)), ['piano', 'keys']);
  assert.deepEqual(plain(Practice.lessonsOf('rhythm').map((l) => l.instrument)), ['rhythm', 'cajon']);
  for (const inst of ['guitar', 'bass', 'voice']) assert.equal(Practice.lessonsOf(inst).length, 1, inst);
  // the music itself
  assert.deepEqual(plain(piano.voicing), { D: { left: [50], right: [62, 66, 69] }, G: { left: [55], right: [62, 67, 71] } });
  const keys = Practice.lesson('keys.hold-sound.01').tones;
  assert.deepEqual(plain(keys.Gadd9.filter((m) => keys.Hm7.includes(m))), [62, 69], 'D and A stay, G moves to F sharp');
  assert.deepEqual(plain(Practice.lesson('bass.roots-d-g.01').tones), { D: [38], G: [31] });
});

test('the rhythm plan has 15 minutes at every stage and the old plans are unchanged', () => {
  for (const days of [0, 2, 5]) {
    const history = Array.from({ length: days }, (_, i) => ({ date: Practice.dateKey(day(2027, 3, 10), -(i + 1)), minutes: 15 }));
    const plan = Practice.coach('rhythm', { day: '', done: [], history }, day(2027, 3, 10));
    assert.equal(plan.lessons.reduce((n, [, m]) => n + m, 0), 15, 'rhythm stage ' + plan.stage);
    assert.ok(plan.lessons.every(([id]) => ['metro', 'pr:rhythm', 'pr:cajon', 'songs'].includes(id)));
    assert.ok(plan.goal.length > 10);
  }
  const guitar = Practice.coach('guitar', { day: '', done: [], history: [] }, day(2027, 3, 10));
  assert.deepEqual(plain(guitar.lessons.map(([id]) => id)), ['tuner', 'pr:play', 'pr:strum', 'pr:ear', 'songs']);
});

test('„Noch unsicher“: 4 BPM slower, at a very slow tempo fewer voices instead, never both', () => {
  let item = Practice.skillBlank(piano);
  assert.equal(item.bpm, 52);
  item = rate(item, piano, 'unsure', day(2027, 3, 10));
  assert.deepEqual([item.bpm, item.voices, item.aids.demo, item.aids.click], [48, 'full', true, true], 'only the tempo changed');
  let entry = Practice.skillEntry(item, piano, day(2027, 3, 11));
  assert.deepEqual([entry.kind, entry.step, entry.bpm, entry.due], ['again', 2, 48, true], 'the same change opens again');
  assert.match(entry.text, /derselbe Wechsel · 48 BPM/);
  item = rate(item, piano, 'unsure', day(2027, 3, 11));
  item = rate(item, piano, 'unsure', day(2027, 3, 12));
  assert.deepEqual([item.bpm, item.voices], [40, 'full'], 'down to the floor');
  item = rate(item, piano, 'unsure', day(2027, 3, 13));
  assert.deepEqual([item.bpm, item.voices], [40, 'single'], 'at the floor the movement is isolated, the tempo stays');
  entry = Practice.skillEntry(item, piano, day(2027, 3, 14));
  assert.deepEqual([entry.step, entry.voices, entry.bpm], [0, 'single', 40]);
  item = rate(item, piano, 'unsure', day(2027, 3, 14));
  assert.deepEqual([item.bpm, item.voices], [40, 'single'], 'nothing below that');
  // a good run first brings the whole task back, and counts as no pass yet
  item = rate(item, piano, 'solo', day(2027, 3, 15));
  assert.deepEqual([item.voices, item.passes, item.bpm, item.offer], ['full', 0, 40, '']);
});

test('„Mit Hilfe“: the tempo stays, exactly one aid goes, the click stays', () => {
  let item = rate(Practice.skillBlank(piano), piano, 'help', day(2027, 3, 10), 56);
  assert.deepEqual([item.bpm, item.aids.demo, item.aids.click, item.voices], [56, false, true, 'full']);
  const entry = Practice.skillEntry(item, piano, day(2027, 3, 10));
  assert.deepEqual([entry.kind, entry.demo, entry.bpm, entry.step], ['again', false, 56, 2]);
  assert.match(entry.text, /Gleiches Tempo 56 BPM · ohne Hörbeispiel, mit Klick/);
  item = rate(item, piano, 'help', day(2027, 3, 11), 56);
  assert.deepEqual([item.bpm, item.aids.demo, item.aids.click], [56, false, true], 'the click is not taken away');
});

test('„Selbstständig“: an offer after two passes, nothing rises by itself, reviews after 1, 3 and 7 days', () => {
  let item = rate(Practice.skillBlank(piano), piano, 'solo', day(2027, 3, 10));
  assert.deepEqual([item.passes, item.bpm, item.offer, item.next, item.reviews], [1, 52, '', '2027-03-11', 0]);
  let entry = Practice.skillEntry(item, piano, day(2027, 3, 10, 23, 59));
  assert.deepEqual([entry.kind, entry.due], ['wait', false]);
  assert.match(entry.text, /Wiederholung am 11\.03\./);
  // day change in local time: one minute later the review is due
  entry = Practice.skillEntry(item, piano, day(2027, 3, 11, 0, 1));
  assert.deepEqual([entry.kind, entry.due, entry.step], ['review', true, piano.steps.length - 1]);
  assert.match(entry.text, /nach 1 Tag/);
  item = rate(item, piano, 'solo', day(2027, 3, 11, 0, 5));
  assert.deepEqual([item.passes, item.bpm, item.offer, item.reviews, item.next], [2, 52, 'choose', 1, '2027-03-14'], 'second pass: an offer, the tempo is untouched');
  entry = Practice.skillEntry(item, piano, day(2027, 3, 11, 0, 6));
  assert.equal(entry.kind, 'offer');
  assert.equal(entry.bpm, 52, 'no automatic increase');
  const faster = Practice.skillChoose(item, piano, 'faster');
  assert.deepEqual([faster.bpm, faster.offer, faster.passes, faster.pattern], [56, '', 0, '']);
  const pattern = Practice.skillChoose(item, piano, 'pattern');
  assert.deepEqual([pattern.bpm, pattern.offer, pattern.pattern], [52, '', 'next']);
  const keep = Practice.skillChoose(item, piano, 'keep');
  assert.deepEqual([keep.bpm, keep.offer, keep.pattern], [52, '', '']);
  assert.equal(Practice.skillChoose(faster, piano, 'faster').bpm, 56, 'without an offer nothing changes');
  // the reviews go on: 3 days, then 7, then done
  item = faster;
  assert.equal(Practice.skillEntry(item, piano, day(2027, 3, 13)).kind, 'wait');
  item = rate(item, piano, 'solo', day(2027, 3, 14));
  assert.deepEqual([item.reviews, item.next], [2, '2027-03-21']);
  assert.match(Practice.skillEntry(item, piano, day(2027, 3, 21)).text, /nach 7 Tagen/);
  item = rate(item, piano, 'solo', day(2027, 3, 22));
  assert.deepEqual([item.reviews, item.next], [3, '']);
  assert.equal(item.offer, 'choose', 'two more passes: the player is asked again');
  item = Practice.skillChoose(item, piano, 'keep');
  assert.match(Practice.skillEntry(item, piano, day(2027, 3, 23)).text, /nach 1, 3 und 7 Tagen sind geschafft/);
  // a pass before the date does not move the date
  let early = rate(Practice.skillBlank(piano), piano, 'solo', day(2027, 3, 10));
  early = rate(early, piano, 'solo', day(2027, 3, 10, 18));
  assert.deepEqual([early.next, early.reviews, early.passes], ['2027-03-11', 0, 2]);
  // „Noch unsicher“ after that starts the reviews again
  const back = rate(item, piano, 'unsure', day(2027, 3, 24));
  assert.deepEqual([back.reviews, back.next, back.passes, back.bpm], [0, '', 0, 52]);
});

test('re-entry after a pause, skipping for today, and the daylight-saving night', () => {
  let item = rate(Practice.skillBlank(piano), piano, 'help', day(2027, 3, 10), 60);
  let entry = Practice.skillEntry(item, piano, day(2027, 3, 23));
  assert.equal(entry.kind, 'again', '13 days are no pause yet');
  entry = Practice.skillEntry(item, piano, day(2027, 3, 24));
  assert.deepEqual([entry.kind, entry.bpm, entry.demo, entry.step, entry.due], ['return', 56, true, 0, true], 'after 14 days: from the start, a little slower, with the demo');
  assert.match(entry.text, /Wiedereinstieg nach 14 Tagen Pause/);
  assert.equal(item.bpm, 60, 'the stored tempo is not lowered by looking at the plan');
  // skip for today: the card says so, tomorrow it is due again, nothing else changed
  const skipped = Practice.skillSkip(item, day(2027, 3, 10, 23, 30));
  assert.equal(Practice.skillEntry(skipped, piano, day(2027, 3, 10, 23, 59)).skipped, true);
  assert.equal(Practice.skillEntry(skipped, piano, day(2027, 3, 11, 0, 0)).skipped, false, 'a new local day');
  assert.deepEqual({ ...plain(skipped), skip: '' }, plain(item));
  assert.equal(rate(skipped, piano, 'solo', day(2027, 3, 10, 23, 40)).skip, '', 'practising clears the skip');
  // 28 March 2027: the clocks go forward in Germany. The review after one day stays one calendar day.
  const dst = rate(Practice.skillBlank(piano), piano, 'solo', day(2027, 3, 27, 23, 30));
  assert.equal(dst.next, '2027-03-28');
  assert.equal(Practice.skillEntry(dst, piano, day(2027, 3, 28, 3, 30)).kind, 'review');
});

test('resume keeps step, beat, hand and tempo, a rating ends the run, at most 20 attempts', () => {
  let item = Practice.skillResume(Practice.skillBlank(piano), piano, { step: 2, beat: 1, bpm: 60, sec: 40 }, day(2027, 3, 10));
  assert.deepEqual(plain(item.resume), { step: 2, beat: 1, hand: 'both', bpm: 60, date: '2027-03-10' });
  assert.equal(item.sec, 40);
  const entry = Practice.skillEntry(item, piano, day(2027, 3, 12));
  assert.deepEqual([entry.kind, entry.step, entry.beat, entry.hand, entry.bpm], ['resume', 2, 1, 'both', 60]);
  const guitar = Practice.lesson('guitar.mute-quarters.01');
  const g = Practice.skillResume(Practice.skillBlank(guitar), guitar, { step: 1, beat: 0, bpm: 64, sec: 5 }, day(2027, 3, 10));
  assert.equal(g.resume.hand, 'both');
  assert.match(Practice.skillEntry(g, guitar, day(2027, 3, 10)).text, /^Weiter bei Schritt 2 von 4 · 64 BPM$/);
  assert.ok(Practice.validSkills({ v: 1, items: { [guitar.id]: g, [piano.id]: item } }));
  for (let i = 0; i < 25; i++) item = rate(item, piano, i % 2 ? 'help' : 'unsure', new Date(day(2027, 3, 10).getTime() + i * 60000), 60);
  assert.equal(item.attempts.length, 20);
  assert.equal(item.resume, null);
  assert.equal(item.sec, 40 + 25 * 30, 'active seconds add up, plan minutes are not involved');
  assert.ok(Practice.validSkills({ v: 1, items: { [piano.id]: item } }));
  assert.equal(JSON.stringify(item).includes('audio'), false);
  assert.deepEqual(Object.keys(item).sort(), ['aids', 'attempts', 'bpm', 'day', 'level', 'next', 'offer', 'passes', 'pattern', 'resume', 'rev', 'reviews', 'sec', 'skip', 'source', 'step', 'voices']);
  assert.equal(rate(item, piano, 'great', day(2027, 3, 11)), item, 'an unknown rating changes nothing');
});

test('damaged records, an older and a newer revision, a later format', () => {
  const good = rate(Practice.skillBlank(piano), piano, 'help', day(2027, 3, 10));
  const key = { v: 1, items: { [piano.id]: good, 'guitar.mute-quarters.01': { rev: 'x' } } };
  assert.equal(Practice.validSkills(key), false, 'strict for a backup');
  const read = Practice.skillsRead(JSON.stringify(key));
  assert.deepEqual(Object.keys(read.items), [piano.id], 'the sound entry survives, the broken one reads as new');
  for (const raw of [null, '', 'x', '[]', '{"v":1}', '{"v":1,"items":[]}', '{"v":1,"items":{"a":1}}', 42]) {
    assert.deepEqual(plain(Practice.skillsRead(raw)), { v: 1, items: {} }, String(raw));
  }
  for (const bad of [{ bpm: 500 }, { level: 'expert' }, { attempts: Array(21).fill(good.attempts[0]) }, { resume: { step: 1 } }, { next: 'morgen' }, { aids: {} }, { sec: -1 }, { source: 'cloud' }]) {
    assert.equal(Practice.validSkills({ v: 1, items: { [piano.id]: { ...good, ...bad } } }), false, JSON.stringify(bad).slice(0, 40));
  }
  assert.equal(Practice.validSkills({ v: 1, items: { 'Not An Id': good } }), false);
  // an older revision starts fresh, a newer one is recognised and left alone
  const older = { v: 1, items: { [piano.id]: { ...good, rev: 1 } } };
  const next = { ...piano, revision: 2 };
  assert.equal(Practice.skillItem(older, next).attempts.length, 0, 'old revision: fresh start');
  assert.equal(Practice.skillsNewer(JSON.stringify(older), next), false);
  const newer = JSON.stringify({ v: 1, items: { [piano.id]: { ...good, rev: 7 } } });
  assert.equal(Practice.skillsNewer(newer, piano), true);
  assert.equal(Practice.skillItem(Practice.skillsRead(newer), piano).attempts.length, 0, 'shown as new');
  assert.equal(Practice.skillsNewer('{"v":2,"items":{}}', piano), true, 'a later format');
  assert.equal(Practice.skillsNewer('{"v":1,"items":{}}', piano), false);
  assert.equal(Practice.skillsNewer('kaputt', piano), false);
  // entries of lessons this version does not know stay in the record
  const foreign = Practice.skillsRead(JSON.stringify({ v: 1, items: { 'piano.future.09': good } }));
  assert.deepEqual(Object.keys(foreign.items), ['piano.future.09']);
});

test('backup: the learning record is validated, old backups and later formats pass', () => {
  const offset = html.indexOf('function validBackupEntry('), limit = html.indexOf('(() => {', offset);
  const ctx = { Practice };
  vm.runInNewContext(html.slice(offset, limit) + '\nthis.validBackupEntry = validBackupEntry;', ctx);
  const good = rate(Practice.skillBlank(piano), piano, 'solo', day(2027, 3, 10));
  const ok = JSON.stringify({ v: 1, items: { [piano.id]: good } });
  assert.equal(ctx.validBackupEntry('practice.skills.v1.piano', ok), true);
  assert.equal(ctx.validBackupEntry('practice.skills.v1.piano', '{"v":1,"items":{}}'), true);
  assert.equal(ctx.validBackupEntry('practice.skills.v1.piano', JSON.stringify({ v: 1, items: { [piano.id]: { ...good, bpm: 'schnell' } } })), false);
  assert.equal(ctx.validBackupEntry('practice.skills.v1.piano', '{"v":2,"items":{}}'), false, 'wrong format under the v1 key');
  assert.equal(ctx.validBackupEntry('practice.skills.v1.Piano!', ok), false);
  assert.throws(() => ctx.validBackupEntry('practice.skills.v1.piano', '{kaputt'), 'the restore catches this and reports a damaged backup');
  assert.equal(ctx.validBackupEntry('practice.skills.v2.piano', '{"anything":true}'), true, 'a later format has its own key');
  // an old backup simply has no such key; its plan records are still accepted
  assert.equal(ctx.validBackupEntry('practice.coach.piano', '{"day":"10.3.2027","done":["pr:play"]}'), true);
  assert.equal(ctx.validBackupEntry('practice.coach.rhythm', '{"day":"","done":[],"history":[{"date":"2027-03-09","minutes":15}]}'), true);
  assert.equal(ctx.validBackupEntry('practice.filter', 'piano'), true);
  // the backup collects and restores the key
  assert.match(html, /const rx = \/\^\(\?:guide\$\|\(\?:cajon\|rhythm\)\\\.prefs\$\|\(\?:app\|tuner\|metro\|chords\|strum\|piano\|practice\|pray\|songbook\)\\\.\)\//);
});

test('Mein Start counts current-day practice once, even after rating and ticking the plan', () => {
  const now = day(2027,3,10), next = day(2027,3,11);
  const resume = Practice.skillResume(Practice.skillBlank(piano), piano, {step:2,beat:1,bpm:64,sec:135}, now);
  const item = rate(resume,piano,'solo',now,64);
  assert.equal(Practice.skillToday(item,now),165);
  assert.equal(Practice.skillToday(item,next),0);
  const plan = Practice.coach('piano',{},now);
  const saved = plan.record([plan.lessons[0][0]]);
  const result = Practice.learnDay('piano',saved,l=>l.id===piano.id?item:Practice.skillBlank(l),now);
  assert.equal(result.activeMin,2);
  assert.equal(result.counted,Math.max(2,plan.lessons[0][1]));
  assert.notEqual(result.primary?.lesson.id,piano.id);
});

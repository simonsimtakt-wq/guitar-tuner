// Guided lesson piano.d-g.01 (LERNPLAN C): from the first left hand to eight bars with both hands,
// restart after step 2, microphone denied, return from a song, profile without songs, free settings kept.
// Run from the repository root: node tests/lesson.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), http = require('node:http');

const NEWS = [...fs.readFileSync('index.html', 'utf8').matchAll(/\{ id:'(20\d\d-[\w-]+)'/g)].map((m) => m[1]);
const server = http.createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!fs.existsSync(path) || fs.statSync(path).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.setHeader('content-type', path.endsWith('.js') ? 'application/javascript' : path.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream');
  res.end(fs.readFileSync(path));
});
const KEY = 'practice.skills.v1.piano', ID = 'piano.d-g.01', CARD = '.ls-card[data-lesson="piano.d-g.01"]';
const FREE = { inst: 'piano', src: 'd', ppat: 'p-altbass', phand: 'r', pstage: 1, pfast: true, every: 2, own: {} };

server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  let failed = false;
  const errors = [];
  try {
    // no microphone permission in this context: every request is refused and counted
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 375, height: 667 }, permissions: [] });
    const p = await context.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { sessionStorage.setItem('mic', '1'); return Promise.reject(new DOMException('denied', 'NotAllowedError')); };
    });
    await p.goto(url);
    await p.evaluate(([news, free]) => {
      localStorage.clear();
      localStorage.setItem('app.startMode','last');
      localStorage.setItem('guide', JSON.stringify({ done: 1, inst: 'piano', goal: 'learn', seen: [] }));
      localStorage.setItem('mw.tour', JSON.stringify({ done: 1, news }));
      localStorage.setItem('app.view', 'practice');
      localStorage.setItem('practice.filter', 'piano');
      localStorage.setItem('practice.prefs', JSON.stringify({ inst: 'piano' }));
      localStorage.setItem('strum.state', JSON.stringify(free));
    }, [NEWS, FREE]);
    await p.reload(); await p.waitForTimeout(600);
    const stored = () => p.evaluate(() => { const o = {}; for (const k of Object.keys(localStorage).sort()) if (!k.startsWith('practice.skills.')) o[k] = localStorage.getItem(k); return JSON.stringify(o); });
    const freeBefore = await p.evaluate(() => localStorage.getItem('strum.state'));
    const allBefore = await stored();

    const coach = async () => {
      if (await p.isVisible('#coachSheet')) return;
      await p.evaluate(() => { let sec = null; for (const el of document.getElementById('prList').children) { if (el.matches('.pr-sec')) sec = el; else if (el.dataset.go === 'coach') break; } if (sec && sec.classList.contains('closed')) sec.click(); });
      await p.click('#prList [data-go="coach"]');
      await p.waitForSelector('#coachSheet:not([hidden])');
    };
    const state = () => p.evaluate(() => {
      const $ = (id) => document.getElementById(id), strum = $('viewStrum');
      const hand = document.querySelector('#psHands [aria-checked="true"]');
      const cur = document.querySelector('#psPulse .current');
      return {
        on: strum.classList.contains('lesson') && !strum.hidden,
        view: !strum.hidden ? 'strum' : !$('viewPractice').hidden ? 'practice' : !$('viewSongs').hidden ? 'songs' : 'other',
        title: $('lsTitle').textContent, bpm: +$('stBpm').textContent, hand: hand ? hand.dataset.v : '', name: $('stName').textContent,
        demo: $('psOpen').getAttribute('aria-pressed') === 'true', click: $('lsClick').getAttribute('aria-pressed') === 'true',
        clock: $('lsTime').querySelector('span') ? $('lsTime').querySelector('span').textContent : '', chord: $('stCName').textContent,
        tick: cur ? +cur.dataset.tick : -1, cue: $('psCue').textContent,
      };
    });
    const sec = (s) => { const [m, x] = s.clock.split(':').map(Number); return m * 60 + x; };
    const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
    const tempo = async (bpm) => { for (let n = 0; n < 200; n++) { const now = (await state()).bpm; if (now === bpm) return; await p.focus(now < bpm ? '#stPlus' : '#stMinus'); await p.keyboard.press('Enter'); } };
    const toPractice = async () => { await p.click('.tabs [data-view="practice"]'); await p.waitForTimeout(300); };

    // --- start from the day's plan: one card with one button, the free choice stays below
    await coach();
    assert.equal(await p.locator(CARD).count(), 1, 'the piano lesson has its card');
    assert.equal(await p.locator('#coachLesson .ls-card').first().getAttribute('data-lesson'), ID, 'the piano lesson comes first');
    assert.equal(await p.locator('#coachFree').isVisible(), true, 'free choice keeps its heading');
    assert.ok(await p.locator('#coachLessons .lesson').count() >= 3, 'free plan still listed');
    assert.match(await p.locator(CARD + ' .ls-go').textContent(), /Lektion starten/);
    await p.click(CARD + ' .ls-go'); await p.waitForTimeout(500);
    let s = await state();
    let freeName = '';
    assert.deepEqual([s.on, s.view, s.hand, s.bpm, s.chord], [true, 'strum', 'l', 52, 'D'], 'step 1: left hand, D, 52 BPM');
    assert.match(s.title, /^1\/5 · Links/);
    const lessonName = s.name;
    assert.equal(s.demo || s.click, false, 'no sound before the player taps');
    assert.equal(s.clock, '0:00', 'clock waits for the first beat');
    assert.equal(await p.evaluate(() => localStorage.getItem('strum.state')), freeBefore, 'free settings untouched while the lesson runs');
    // one screen, nothing to search: task, keys, next beat, click, demo, clock and Weiter are in view
    for (const id of ['lsTask', 'stKeys', 'psStep', 'lsClick', 'lsNext', 'psOpen', 'lsTime', 'lsPlan']) {
      const ok = await p.evaluate((id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height > 0 && r.bottom <= innerHeight && !!top && (e.contains(top) || top.contains(e)); }, id);
      assert.ok(ok, id + ' visible on the lesson screen at 375×667');
    }
    for (const id of ['psStep', 'lsClick', 'lsNext', 'psOpen', 'lsTime', 'lsPlan']) {
      const r = await p.evaluate((id) => { const b = document.getElementById(id).getBoundingClientRect(); return [b.width, b.height]; }, id);
      assert.ok(r[0] >= 44 && r[1] >= 44, id + ' is a 44 px target: ' + r.map(Math.round).join('×'));
    }
    assert.ok(await p.evaluate(() => { const v = document.getElementById('viewStrum'); return v.scrollHeight - v.clientHeight; }) <= 1, 'lesson screen does not scroll');

    // --- step by step with „Nächster Schlag“: bar 1 D, bar 2 G
    await p.click('#psStep'); await p.waitForTimeout(150);
    assert.match((await state()).cue, /D/);
    await p.click('#psStep');
    await p.waitForTimeout(150);
    s = await state();
    assert.equal(s.chord, 'G', 'the next tap reaches the G bar');

    // --- active time: counts while playing, not during the demo, not in a pause
    await p.waitForTimeout(2300);
    const t1 = sec(await state());
    assert.ok(t1 >= 1, 'active time runs after the first beat');
    await p.click('#psOpen'); await p.waitForTimeout(2600);
    s = await state();
    assert.equal(s.demo, true, 'demo plays');
    assert.ok(sec(s) - t1 <= 1, 'no active time while the app demonstrates');
    await p.waitForFunction(() => document.getElementById('psOpen').getAttribute('aria-pressed') !== 'true', null, { timeout: 20000 });   // two bars, then it stops by itself
    await p.click('#lsTime');
    const t2 = sec(await state());
    await p.waitForTimeout(2200);
    assert.equal(sec(await state()), t2, 'pause stops the clock');
    assert.match(await p.locator('#lsTime').textContent(), /Pause/);
    await p.click('#lsTime');
    // background: no active time while the page is hidden
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    const t3 = sec(await state());
    await p.waitForTimeout(2200);
    assert.equal(sec(await state()), t3, 'no active time in the background');
    await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });

    // --- with click only: silent piano, never two runs at once
    await p.click('#lsClick'); await p.waitForTimeout(700);
    s = await state();
    assert.deepEqual([s.click, s.demo], [true, false], 'click run without the demo');
    await p.click('#psOpen'); await p.waitForTimeout(300);
    s = await state();
    assert.deepEqual([s.click, s.demo], [false, false], 'Vorspielen during the click run stops it, no second run');
    assert.equal(await p.evaluate(() => sessionStorage.getItem('mic')), null, 'the lesson never asks for the microphone');

    // --- own tempo inside the lesson stays in the lesson
    await tempo(60);
    await p.click('#lsNext'); await p.waitForTimeout(300);
    s = await state();
    assert.match(s.title, /^2\/5 · Rechts/);
    assert.deepEqual([s.hand, s.bpm], ['r', 60], 'step 2: right hand, tempo kept');
    await p.click('#psStep'); await p.click('#psStep'); await p.waitForTimeout(150);
    await p.click('#lsNext'); await p.waitForTimeout(300);
    s = await state();
    assert.match(s.title, /^3\/5 · Beide/);
    assert.equal(s.hand, 'both', 'step 3: both hands');
    await p.click('#psStep'); await p.click('#psStep'); await p.waitForTimeout(200);
    assert.equal((await state()).chord, 'G');
    const tick = (await state()).tick;
    assert.ok(tick >= 0, 'a beat is marked');

    // --- restart after step 2: the plan offers „Weiter bei Schritt 3“ with hand, tempo and beat
    await p.evaluate(() => dispatchEvent(new Event('pagehide')));
    let rec = (await saved()).items[ID];
    assert.deepEqual([rec.resume.step, rec.resume.hand, rec.resume.bpm, rec.resume.beat], [2, 'both', 60, 1], 'resume point saved');
    await p.reload(); await p.waitForTimeout(700);
    s = await state();
    freeName = s.name;
    assert.deepEqual([s.on, s.view, s.hand], [false, 'strum', 'r'], 'after a restart the free screen shows the free choice');
    assert.notEqual(freeName, lessonName, 'the free pattern is not the lesson pattern');
    assert.equal(await p.evaluate(() => ['lsBar', 'lsClick', 'lsNext', 'lsPrev', 'lsMore'].every((id) => document.getElementById(id).hidden)), true, 'no lesson parts on the free screen');
    assert.equal(await p.evaluate(() => localStorage.getItem('strum.state')), freeBefore, 'free settings survive the restart');
    await toPractice(); await coach();
    assert.match(await p.locator(CARD + ' .ls-entry').textContent(), /Weiter bei Schritt 3 von 5 · Beide Hände · 60 BPM · Anschlag 2/);
    assert.match(await p.locator(CARD + ' .ls-go').textContent(), /Weiter bei Schritt 3/);
    assert.equal(await p.locator(CARD + ' [data-ls="first"]').count(), 1, 'starting over stays possible');
    await p.click(CARD + ' .ls-go'); await p.waitForTimeout(500);
    s = await state();
    assert.match(s.title, /^3\/5/);
    assert.deepEqual([s.on, s.hand, s.bpm, s.demo, s.click, s.tick], [true, 'both', 60, false, false, tick], 'resumes at step 3, same beat, without sound');
    assert.equal(s.chord, 'G', 'the G bar is shown again');

    // --- profile without songs: step 4 keeps the loop, no song is offered
    await p.click('#lsNext'); await p.waitForTimeout(300);
    s = await state();
    assert.match(s.title, /^4\/5 · Acht Takte/);
    await p.click('#psMoreBtn');
    assert.equal(await p.isVisible('#lsSong'), false, 'no song offered without a fitting one');
    assert.match(await p.locator('#lsHelp').textContent(), /passt noch kein Lied/);
    await p.click('#psMoreBtn');
    // eight bars with both hands: the demo runs D–G–D–G twice and stops by itself
    await tempo(140);
    await p.click('#psOpen');
    const bars = await p.evaluate(() => new Promise((done) => {
      const seen = [], on = () => document.getElementById('psOpen').getAttribute('aria-pressed') === 'true';
      const iv = setInterval(() => {
        const m = /^(\S+) · Takt (\d+)/.exec(document.getElementById('psCue').textContent);
        if (m && on() && seen[seen.length - 1] !== m[1] + m[2]) seen.push(m[1] + m[2]);
        if (!on() && seen.length) { clearInterval(iv); done(seen); }
      }, 30);
      setTimeout(() => { clearInterval(iv); done(seen.concat('timeout')); }, 30000);
    }));
    assert.deepEqual(bars, ['D1', 'G2', 'D3', 'G4', 'D5', 'G6', 'D7', 'G8'], 'eight bars D–G, then the run ends');
    await tempo(60);

    // --- to the plan and back: the open step is kept, the free settings and every other record return
    await p.click('#lsPlan'); await p.waitForTimeout(500);
    s = await state();
    assert.deepEqual([s.on, s.view], [false, 'practice']);
    assert.equal(await p.isVisible('#coachSheet'), true, '„Plan“ opens the day\'s plan');
    assert.match(await p.locator(CARD + ' .ls-entry').textContent(), /Weiter bei Schritt 4 von 5/);
    assert.equal(await stored(), allBefore, 'nothing but the lesson record changed: free pattern, metronome and plan ticks are as before');
    // the free piano screen opens with its own values (first free row that leads there)
    const rows = await p.locator('#coachLessons .lesson:not(.missing) button').count();
    let freeSeen = false;
    for (let i = 0; i < rows && !freeSeen; i++) {
      await coach();
      await p.locator('#coachLessons .lesson:not(.missing) button').nth(i).click(); await p.waitForTimeout(400);
      s = await state();
      if (s.view === 'strum') { freeSeen = true; assert.deepEqual([s.on, s.hand, s.name], [false, 'r', freeName], 'free screen from memory, not a lesson'); }
      await toPractice();
      if (await p.isHidden('#prHome')) await p.locator('#viewPractice .pr-back:visible').first().click();
    }
    assert.ok(freeSeen, 'the free piano screen is reachable from the plan');
    assert.notEqual(lessonName, freeName);

    // --- a fitting song: offered in step 4, the way back leads into the same step
    await p.evaluate(() => localStorage.setItem('songbook.songs', JSON.stringify({ songs: [
      { id: 'tl1', src: '{title: Testlied D G}\n{key: D}\n{time: 4/4}\n[D]Eins zwei drei [G]vier\n[D]Eins zwei drei [G]vier' },
      { id: 'tl2', src: '{title: Testlied mit A}\n{key: D}\n[D]Eins [A]zwei [G]drei' },
    ] })));
    await p.reload(); await p.waitForTimeout(700);
    await coach(); await p.click(CARD + ' .ls-go'); await p.waitForTimeout(500);
    s = await state();
    assert.match(s.title, /^4\/5/);
    await p.click('#psMoreBtn');
    assert.equal(await p.isVisible('#lsSong'), true, 'fitting song offered');
    assert.match(await p.locator('#lsSong').textContent(), /Testlied D G/, 'only the song with exactly D and G');
    await p.click('#lsSong'); await p.waitForTimeout(700);
    s = await state();
    assert.deepEqual([s.view, s.on], ['songs', false], 'song view open, lesson put aside');
    assert.match(await p.locator('#viewSongs').innerText(), /Testlied D G/);
    await p.goBack().catch(() => {}); await p.waitForTimeout(700);
    s = await state();
    assert.deepEqual([s.view, s.on, s.bpm], ['strum', true, 60], 'back from the song: the lesson again, same tempo');
    assert.match(s.title, /^4\/5/, 'same step after the song');
    assert.equal(s.demo || s.click, false);

    // --- step 5: self-rating, saved apart from plan time and active time
    await p.click('#lsNext'); await p.waitForTimeout(300);
    assert.match(await p.locator('#lsNext').textContent(), /Einschätzen/);
    await p.click('#psStep'); await p.waitForTimeout(1300);
    await p.click('#lsNext');
    await p.waitForSelector('#lsRate:not([hidden])');
    assert.equal(await p.locator('#lsRates [data-rate]').count(), 3);
    await p.click('#lsRates [data-rate="help"]');
    assert.match(await p.locator('#lsRateNext').textContent(), /Selbsteinschätzung: Mit Hilfe/);
    rec = (await saved()).items[ID];
    assert.equal(rec.resume, null, 'a rated run is finished');
    assert.deepEqual([rec.level, rec.source, rec.attempts.length, rec.attempts[0].rating], ['help', 'self', 1, 'help']);
    assert.ok(rec.sec >= 2 && rec.sec < 120, 'active seconds are real seconds, not plan minutes: ' + rec.sec);
    await p.click('#lsRatePlan'); await p.waitForTimeout(500);
    s = await state();
    assert.deepEqual([s.on, s.view], [false, 'practice']);
    const card = await p.locator(CARD).innerText();
    assert.match(card, /Planzeit\s*15 Min\./); assert.match(card, /Aktiv geübt/); assert.match(card, /Selbsteinschätzung\s*Mit Hilfe/);
    assert.match(await p.locator(CARD + ' .ls-go').textContent(), /noch einmal/);
    assert.equal(await p.evaluate(() => localStorage.getItem('practice.coach.piano')), null, 'the 15-minute ticks stay their own record');

    // --- full storage: the rating is reported as not saved, the stored record stays
    await p.click(CARD + ' .ls-go'); await p.waitForTimeout(400);
    // „Mit Hilfe“: the next run opens at the change itself, same tempo, without the demo, the click stays
    s = await state();
    assert.match(s.title, /^3\/5/, 'the next run opens at the change');
    assert.equal(s.bpm, 60, 'the tempo stays after „Mit Hilfe“');
    assert.equal(await p.isVisible('#psOpen'), false, 'exactly one aid is gone: the demo');
    assert.equal(await p.isVisible('#lsClick'), true, 'the click stays');
    for (let i = 0; i < 6 && !/Einschätzen/.test(await p.locator('#lsNext').textContent()); i++) { await p.click('#lsNext'); await p.waitForTimeout(150); }
    await p.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; });
    await p.click('#lsNext'); await p.waitForSelector('#lsRate:not([hidden])');
    await p.click('#lsRates [data-rate="solo"]');
    assert.match(await p.locator('#lsRateNext').textContent(), /Nicht gespeichert/);
    await p.evaluate(() => { Storage.prototype.setItem = window.__set; });
    assert.equal((await saved()).items[ID].level, 'help', 'the stored record is unchanged');
    await p.click('#lsRateClose');

    // --- a damaged record reads as a fresh lesson
    await toPractice();
    await p.evaluate((k) => localStorage.setItem(k, '{"v":1,"items":{"piano.d-g.01":{"rev":"x"}}}'), KEY);
    await coach();
    assert.match(await p.locator(CARD + ' .ls-go').textContent(), /Lektion starten/);
    // --- „Noch unsicher“ at the slowest tempo: fewer voices, the same change, the tempo stays (LERNPLAN D)
    await p.evaluate((k) => {
      const l = Practice.lesson('piano.d-g.01');
      let item = { ...Practice.skillBlank(l), bpm: 40 };
      item = Practice.skillAssess(item, l, 'unsure', new Date(), { step: 4, bpm: 40, sec: 10, add: 10 });
      localStorage.setItem(k, JSON.stringify({ v: 1, items: { [l.id]: item } }));
    }, KEY);
    await p.click('#coachClose'); await p.waitForSelector('#coachSheet', { state: 'hidden' });
    await coach();
    assert.match(await p.locator(CARD + ' .ls-entry').textContent(), /Noch einmal mit weniger auf einmal · 40 BPM/);
    assert.equal(await p.locator(CARD + ' [data-ls="skip"]').count(), 1, '„Heute überspringen“ stays possible');
    await p.click(CARD + ' .ls-go'); await p.waitForTimeout(500);
    s = await state();
    assert.match(s.title, /^1\/5/, 'the movements are isolated from the first step');
    assert.equal(s.bpm, 40);
    await p.click('#psMoreBtn');
    assert.match(await p.locator('#lsHelp').textContent(), /Vereinfacht: rechts nur zwei Töne/);
    await p.click('#psMoreBtn');
    await p.click('#lsNext'); await p.waitForTimeout(300);
    await p.click('#lsPlan'); await p.waitForTimeout(400);
    assert.equal(await p.evaluate(() => sessionStorage.getItem('mic')), null, 'no microphone request in the whole run');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('lesson.cjs OK · piano.d-g.01: 5 Schritte, Neustart, Lied, ohne Lieder, Selbsteinschätzung, voller Speicher');
  } catch (e) { failed = true; console.error(e); if (errors.length) console.error('pageerrors', errors); }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
});

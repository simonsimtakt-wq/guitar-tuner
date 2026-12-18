// One playable lesson per further instrument and the learning record (LERNPLAN D).
// Keys, Gitarre, Bass, Rhythmus, Cajón, Gesang: start from the day's plan, demo, click, steps, self-rating.
// Then day change, skipping, the offer after two passes, two tabs at once, a newer revision, backups.
// Run from the repository root: node tests/lessons.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), http = require('node:http');

const NEWS = [...fs.readFileSync('index.html', 'utf8').matchAll(/\{ id:'(20\d\d-[\w-]+)'/g)].map((m) => m[1]);
const server = http.createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname.slice(1)) || 'index.html';
  if (!fs.existsSync(path) || fs.statSync(path).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.setHeader('content-type', path.endsWith('.js') ? 'application/javascript' : path.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream');
  res.end(fs.readFileSync(path));
});
// lesson id, where its plan lives (filter of Üben or the Rhythmus list), instrument of the record, a cell text of step 1
const LESSONS = [
  ['keys.hold-sound.01', 'piano', 'keys', '●'],
  ['guitar.mute-quarters.01', 'guitar', 'guitar', '✕'],
  ['bass.roots-d-g.01', 'bass', 'bass', 'D'],
  ['rhythm.quarters.01', 'rhythm', 'rhythm', '●'],
  ['cajon.bass-slap.01', 'rhythm', 'cajon', 'B'],
  ['voice.comfort-tone.01', 'voice', 'voice', 'A'],
];

server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  let failed = false;
  const errors = [];
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 375, height: 667 }, permissions: [] });
    const p = await context.newPage();
    const watch = (page) => {
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push('console ' + m.text()); });
    };
    watch(p);
    await context.addInitScript(() => {
      if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { sessionStorage.setItem('mic', '1'); return Promise.reject(new DOMException('denied', 'NotAllowedError')); };
    });
    await p.goto(url);
    const seed = async (page, plan, extra = {}, keep = false) => {
      await page.evaluate(([news, plan, extra, keep]) => {
        if (!keep) localStorage.clear();
        const inst = plan === 'rhythm' ? 'guitar' : plan;
        localStorage.setItem('app.startMode','last');
        localStorage.setItem('guide', JSON.stringify({ done: 1, inst, goal: 'learn', seen: [] }));
        localStorage.setItem('mw.tour', JSON.stringify({ done: 1, news }));
        localStorage.setItem('app.view', plan === 'rhythm' ? 'rhythm' : 'practice');
        localStorage.setItem('practice.filter', inst);
        if (inst === 'guitar' || inst === 'piano') localStorage.setItem('practice.prefs', JSON.stringify({ inst }));
        for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
      }, [NEWS, plan, extra, keep]);
      await page.reload(); await page.waitForSelector('#prHome:not([hidden])');
    };
    const coach = async (page) => {
      // an open plan is closed first, so it is drawn again (a closing sheet stays visible while it slides out)
      await page.evaluate(() => { if (!document.getElementById('coachSheet').hidden) document.getElementById('coachClose').click(); });
      await page.waitForSelector('#coachSheet', { state: 'hidden' });
      await page.evaluate(() => { let sec = null; for (const el of document.getElementById('prList').children) { if (el.matches('.pr-sec')) sec = el; else if (el.dataset.go === 'coach') break; } if (sec && sec.classList.contains('closed')) sec.click(); });
      await page.click('#prList [data-go="coach"]:not(.pr-off)');
      await page.waitForSelector('#coachSheet:not([hidden])');
    };
    const card = (id) => `.ls-card[data-lesson="${id}"]`;
    const tempo = async (page, bpm) => { for (let n = 0; n < 200 && +(await page.textContent('#lxBpm')) !== bpm; n++) { await page.focus(+(await page.textContent('#lxBpm')) < bpm ? '#lxPlus' : '#lxMinus'); await page.keyboard.press('Enter'); } };
    const sec = async (page) => { const [m, s] = (await page.textContent('#lxTime span')).split(':').map(Number); return m * 60 + s; };
    const saved = (page, inst) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), 'practice.skills.v1.' + inst);
    // run a lesson to its rating; from = step to start counting at
    const toRating = async (page) => { for (let i = 0; i < 8 && !/Einschätzen/.test(await page.textContent('#lxNext')); i++) await page.click('#lxNext'); await page.click('#lxNext'); await page.waitForSelector('#lsRate:not([hidden])'); };
    const rateRun = async (page, id, rating) => {
      await coach(page); await page.click(card(id) + ' .ls-go'); await page.waitForSelector('#lxSheet:not([hidden])');
      await toRating(page); await page.click(`#lsRates [data-rate="${rating}"]`);
      await page.waitForSelector('#lsRateDone:not([hidden])'); await page.click('#lsRatePlan'); await page.waitForSelector('#coachSheet:not([hidden])');
    };

    // ---- every lesson: card, start, demo, click, steps, rating ----
    for (const [id, plan, inst, cell] of LESSONS) {
      await seed(p, plan);
      await coach(p);
      if (plan === 'rhythm') {
        const rows = await p.locator('#coachLessons .lesson').evaluateAll((els) => els.map((el) => [el.dataset.id, parseInt(el.querySelector('small').textContent, 10), el.classList.contains('missing')]));
        assert.equal(rows.reduce((n, r) => n + r[1], 0), 15, 'Rhythmus has a 15-minute plan of its own');
        assert.deepEqual(rows.filter((r) => r[2]), [], 'every target of the rhythm plan exists');
      }
      assert.equal(await p.locator(card(id)).count(), 1, id + ': card in the plan of ' + plan);
      assert.match(await p.textContent(card(id) + ' .ls-go'), /Lektion starten/);
      assert.equal(await p.locator(card(id) + ' [data-ls="skip"]').count(), 0, id + ': nothing to skip before the first run');
      await p.click(card(id) + ' .ls-go');
      await p.waitForSelector('#lxSheet:not([hidden])');
      await p.waitForSelector('#coachSheet', {state:'hidden',timeout:2000});
      assert.match(await p.textContent('#lxTitle'), /^1\/4 · /, id);
      assert.ok((await p.textContent('#lxTask')).length > 20, id + ': a task is written out');
      assert.match(await p.textContent('#lxGoal'), /Geschafft, wenn: .+ Planzeit \d Min\./, id + ': success criterion and plan time');
      assert.ok((await p.locator('#lxGrid .lx-bar span.hit').allTextContents()).includes(cell), id + ': bar shows ' + cell);
      assert.equal(await p.isVisible('#lxTone'), inst === 'voice', id + ': tone choice only for the voice');
      assert.equal(await sec(p), 0);
      // nothing sounds, nothing is marked before the player taps
      assert.deepEqual([await p.getAttribute('#lxDemo', 'aria-pressed'), await p.getAttribute('#lxClick', 'aria-pressed'), await p.locator('#lxGrid .now').count()], ['false', 'false', 0]);
      // the sheet fits the phone: no sideways scrolling, every control is a 44 px target
      const fit = await p.evaluate(() => { const s = document.querySelector('#lxSheet .sheet'); return [s.scrollWidth <= s.clientWidth + 1, document.documentElement.scrollWidth <= innerWidth]; });
      assert.deepEqual(fit, [true, true], id + ': no sideways scrolling');
      for (const b of ['lxClose', 'lxTime', 'lxMinus', 'lxPlus', 'lxDemo', 'lxClick', 'lxNext']) {
        const r = await p.evaluate((b) => { const x = document.getElementById(b).getBoundingClientRect(); return [x.width, x.height]; }, b);
        assert.ok(r[0] >= 43.9 && r[1] >= 43.9, `${id}: ${b} is ${r.join('×')}`);   // sub-pixel layout
      }
      if (inst === 'voice') {
        await p.click('#lxHigh'); assert.match(await p.textContent('#lxToneName'), /Ton Bb/);
        await p.click('#lxLow'); await p.click('#lxLow'); assert.match(await p.textContent('#lxToneName'), /Ton Ab/);
        assert.ok((await p.locator('#lxGrid .lx-bar span.hit').allTextContents()).includes('Ab'), 'the bars show the chosen tone');
        await p.click('#lxHigh');
        assert.equal(await p.locator('#lxGrid .lx-bar.quiet').count(), 1, 'one bar belongs to the singer');
      }
      // demo: one bar counted in, then the cells light up, no active time, it ends by itself
      await tempo(p, 150);
      await p.click('#lxDemo');
      await p.waitForSelector('#lxDemo[aria-pressed="true"]');
      await p.waitForFunction(() => /Einzählen/.test(document.getElementById('lxCue').textContent), null, { timeout: 5000 });
      await p.waitForSelector('#lxGrid .now', { timeout: 8000 });
      assert.match(await p.textContent('#lxCue'), /^Takt 1 · /);
      await p.waitForSelector('#lxDemo[aria-pressed="false"]', { timeout: 20000 });
      assert.equal(await p.locator('#lxGrid .now').count(), 0, id + ': marks are gone after the demo');
      assert.equal(await sec(p), 0, id + ': no active time for the demo');
      // click: the player's own time counts; a second tap stops; never two runs at once
      await p.click('#lxClick'); await p.waitForSelector('#lxClick[aria-pressed="true"]');
      await p.click('#lxDemo'); await p.waitForSelector('#lxDemo[aria-pressed="true"]');
      assert.equal(await p.getAttribute('#lxClick', 'aria-pressed'), 'false', id + ': the demo replaces the click run');
      await p.click('#lxDemo'); await p.waitForSelector('#lxDemo[aria-pressed="false"]');
      await p.click('#lxClick'); await p.waitForTimeout(2300);
      assert.ok(await sec(p) >= 1, id + ': active time runs with the click');
      await p.click('#lxClick');
      await p.click('#lxTime'); const paused = await sec(p); await p.waitForTimeout(1300);
      assert.equal(await sec(p), paused, id + ': pause'); await p.click('#lxTime');
      await tempo(p, 66);
      // leave in step 2 and come back: step and tempo are kept
      await p.click('#lxNext'); assert.match(await p.textContent('#lxTitle'), /^2\/4 · /);
      assert.equal(await p.isVisible('#lxPrev'), true);
      await p.click('#lxClose'); await p.waitForSelector('#coachSheet:not([hidden])');
      await p.waitForSelector('#lxSheet', { state: 'hidden' });
      assert.match(await p.textContent(card(id) + ' .ls-entry'), /Weiter bei Schritt 2 von 4 · 66 BPM/, id);
      let rec = (await saved(p, inst)).items[id];
      assert.deepEqual([rec.resume.step, rec.resume.bpm, rec.rev], [1, 66, 1], id + ': stored under practice.skills.v1.' + inst);
      await p.reload(); await p.waitForSelector('#prHome:not([hidden])');
      await coach(p); await p.click(card(id) + ' .ls-go'); await p.waitForSelector('#lxSheet:not([hidden])');
      assert.match(await p.textContent('#lxTitle'), /^2\/4 · /, id + ': resumes after a restart');
      assert.equal(await p.textContent('#lxBpm'), '66');
      // on to the self-rating
      await toRating(p);
      assert.match(await p.textContent('#lsRateT'), /Wie lief es\?/);
      assert.match(await p.textContent('#lsRateHint'), /hört hier nicht zu/);
      await p.click('#lsRates [data-rate="help"]');
      assert.match(await p.textContent('#lsRateNext'), /Selbsteinschätzung: Mit Hilfe[\s\S]*Gleiches Tempo 66 BPM · ohne Hörbeispiel, mit Klick/, id);
      await p.click('#lsRatePlan'); await p.waitForSelector('#coachSheet:not([hidden])');
      await p.waitForSelector('#lxSheet', { state: 'hidden' });
      rec = (await saved(p, inst)).items[id];
      assert.deepEqual([rec.level, rec.bpm, rec.aids.demo, rec.aids.click, rec.resume, rec.attempts.length], ['help', 66, false, true, null, 1], id);
      const text = await p.innerText(card(id));
      assert.match(text, /Selbsteinschätzung\s*Mit Hilfe/); assert.match(text, /Planzeit\s*1\d Min\./); assert.match(text, /Aktiv geübt/);
      // the next run: the change itself, the demo is gone, the click stays
      await p.click(card(id) + ' .ls-go'); await p.waitForSelector('#lxSheet:not([hidden])');
      assert.match(await p.textContent('#lxTitle'), /^3\/4 · /, id + ': opens at the change');
      assert.deepEqual([await p.isVisible('#lxDemo'), await p.isVisible('#lxClick'), await p.textContent('#lxBpm')], [false, true, '66'], id + ': one aid less');
      assert.match(await p.textContent('#lxHelp'), /Diesmal ohne Hörbeispiel/);
      // leaving the area ends the lesson and its sound
      await p.click('#lxClick'); await p.waitForSelector('#lxClick[aria-pressed="true"]');
      await p.keyboard.press('Escape').catch(() => {});
      await p.evaluate(() => document.querySelector('.tabs [data-view="metro"]').click());
      await p.waitForSelector('#lxSheet', { state: 'hidden' }).catch(() => { throw Error(id + ': the lesson did not close with its area'); });
      assert.equal(await p.evaluate(() => sessionStorage.getItem('mic')), null, id + ': no microphone');
      console.log('ok', id);
    }

    // ---- day change in local time, skipping, the offer after two passes ----
    const G = 'guitar.mute-quarters.01';
    await p.clock.setFixedTime(new Date(2027, 2, 10, 23, 40));
    await seed(p, 'guitar');
    await rateRun(p, G, 'solo');
    assert.match(await p.textContent(card(G) + ' .ls-entry'), /Nächste kurze Wiederholung am 11\.03\./);
    assert.equal(await p.locator(card(G) + ' [data-ls="skip"]').count(), 0, 'nothing is due today');
    assert.equal((await saved(p, 'guitar')).items[G].bpm, 60, 'no tempo change by itself');
    await p.clock.setFixedTime(new Date(2027, 2, 11, 0, 5));
    await coach(p);
    assert.match(await p.textContent(card(G) + ' .ls-entry'), /Kurze Wiederholung fällig \(nach 1 Tag\)/, 'due after midnight local time');
    assert.match(await p.textContent(card(G) + ' .ls-go'), /Kurz wiederholen/);
    await p.click(card(G) + ' [data-ls="skip"]');
    assert.match(await p.textContent(card(G) + ' .ls-entry'), /Für heute übersprungen/);
    assert.match(await p.textContent(card(G) + ' .ls-go'), /Trotzdem üben/);
    assert.equal((await saved(p, 'guitar')).items[G].skip, '2027-03-11');
    await p.reload(); await p.waitForSelector('#prHome:not([hidden])'); await coach(p);
    assert.match(await p.textContent(card(G) + ' .ls-entry'), /Für heute übersprungen/, 'the skip survives a restart');
    await p.clock.setFixedTime(new Date(2027, 2, 12, 8, 0));
    await coach(p);
    assert.doesNotMatch(await p.textContent(card(G) + ' .ls-entry'), /übersprungen/, 'next day: due again');
    // the short review opens at the last step
    await p.click(card(G) + ' .ls-go'); await p.waitForSelector('#lxSheet:not([hidden])');
    assert.match(await p.textContent('#lxTitle'), /^4\/4 · /, 'a review is short');
    await p.click('#lxNext'); await p.waitForSelector('#lsRate:not([hidden])');
    await p.click('#lsRates [data-rate="solo"]'); await p.click('#lsRatePlan'); await p.waitForSelector('#coachSheet:not([hidden])');
    let g = (await saved(p, 'guitar')).items[G];
    assert.deepEqual([g.passes, g.offer, g.bpm, g.reviews, g.next], [2, 'choose', 60, 1, '2027-03-15'], 'second pass: an offer, 3 days to the next review');
    assert.match(await p.textContent(card(G) + ' .ls-entry'), /Wähle: 4 BPM schneller oder ein neues Muster/);
    assert.deepEqual(await p.locator(card(G) + ' .ls-alt button').allTextContents(), ['4 BPM schneller', 'Neues Muster', 'So lassen', 'Heute überspringen']);
    await p.click(card(G) + ' [data-ls="faster"]');
    g = (await saved(p, 'guitar')).items[G];
    assert.deepEqual([g.bpm, g.offer, g.passes], [64, '', 0], 'the player chose 4 BPM more');
    assert.equal(await p.locator(card(G) + ' [data-ls="faster"]').count(), 0);
    // „Neues Muster“ leads to the free exercise
    await p.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.items['guitar.mute-quarters.01'].offer = 'choose'; localStorage.setItem(k, JSON.stringify(d)); }, 'practice.skills.v1.guitar');
    await coach(p);
    await p.click(card(G) + ' [data-ls="pattern"]');
    assert.equal((await saved(p, 'guitar')).items[G].pattern, 'next');
    assert.match(await p.textContent(card(G) + ' [data-ls="next"]'), /Neues Muster üben · Schlagmuster mit Achteln/);
    await p.click(card(G) + ' [data-ls="next"]');
    await p.waitForSelector('#viewStrum:not([hidden])');
    assert.equal(await p.evaluate(() => document.getElementById('viewStrum').classList.contains('lesson')), false, 'the free pattern screen, not a lesson');
    // re-entry after a pause
    await p.clock.setFixedTime(new Date(2027, 3, 20, 9, 0));
    await p.click('.tabs [data-view="practice"]'); await p.waitForSelector('#prHome:not([hidden])'); await coach(p);
    assert.match(await p.textContent(card(G) + ' .ls-entry'), /Wiedereinstieg nach 39 Tagen Pause · 60 BPM · mit Hörbeispiel/);
    await p.click(card(G) + ' .ls-go'); await p.waitForSelector('#lxSheet:not([hidden])');
    assert.deepEqual([await p.textContent('#lxBpm'), await p.isVisible('#lxDemo')], ['60', true]);
    assert.match(await p.textContent('#lxTitle'), /^1\/4/);
    await p.click('#lxClose');

    // ---- two tabs at once: both ratings are kept ----
    await p.clock.setFixedTime(new Date(2027, 3, 21, 9, 0));
    const C = 'cajon.bass-slap.01';
    await seed(p, 'rhythm');
    const q = await context.newPage(); watch(q);
    await q.clock.setFixedTime(new Date(2027, 3, 21, 9, 1));
    await q.goto(url); await q.waitForSelector('#prHome:not([hidden])');
    for (const page of [p, q]) { await coach(page); await page.click(card(C) + ' .ls-go'); await page.waitForSelector('#lxSheet:not([hidden])'); }
    await toRating(p); await toRating(q);
    await p.click('#lsRates [data-rate="unsure"]');
    await q.click('#lsRates [data-rate="help"]');
    let c = (await saved(q, 'cajon')).items[C];
    assert.deepEqual(c.attempts.map((a) => a.rating), ['unsure', 'help'], 'both tabs are in the record');
    assert.deepEqual(c.attempts.map((a) => a.bpm), [60, 60]);
    assert.deepEqual([c.bpm, c.aids.demo], [60, false], 'the later rating counts: „Mit Hilfe“ keeps the tempo it was played at and drops the demo');
    await p.click('#lsRatePlan'); await p.waitForSelector('#coachSheet:not([hidden])');
    assert.match(await p.innerText(card(C)), /Selbsteinschätzung\s*Mit Hilfe/, 'the first tab shows the stored state');
    // the rhythm lesson of the same plan has its own record
    assert.equal(await saved(p, 'rhythm'), null);
    await q.close();

    // ---- a newer revision: shown, practised, never overwritten ----
    const future = JSON.stringify({ v: 1, items: { [C]: { ...c, rev: 9, bpm: 72 } } });
    await p.evaluate((v) => localStorage.setItem('practice.skills.v1.cajon', v), future);
    await coach(p);
    assert.match(await p.textContent(card(C) + ' .ls-note'), /neueren App-Version/);
    assert.equal(await p.locator(card(C) + ' [data-ls="skip"]').count(), 0);
    await p.click(card(C) + ' .ls-go'); await p.waitForSelector('#lxSheet:not([hidden])');
    assert.match(await p.textContent('#lxHelp'), /wird nicht gespeichert/);
    await toRating(p); await p.click('#lsRates [data-rate="solo"]');
    assert.match(await p.textContent('#lsRateNext'), /Nicht gespeichert: Dein Lernstand stammt aus einer neueren App-Version/);
    await p.click('#lsRatePlan'); await p.waitForSelector('#coachSheet:not([hidden])');
    assert.equal(await p.evaluate(() => localStorage.getItem('practice.skills.v1.cajon')), future, 'the newer record is untouched');
    // a damaged entry beside a sound one: the plan opens, the sound one stays
    await p.evaluate(([k, c]) => localStorage.setItem(k, JSON.stringify({ v: 1, items: { 'cajon.bass-slap.01': { rev: 1, bpm: 'x' }, 'cajon.later.02': c } })), ['practice.skills.v1.cajon', c]);
    await coach(p);
    assert.match(await p.textContent(card(C) + ' .ls-go'), /Lektion starten/, 'a damaged entry reads as new');
    await rateRun(p, C, 'help');
    c = await saved(p, 'cajon');
    assert.deepEqual(Object.keys(c.items).sort(), ['cajon.bass-slap.01', 'cajon.later.02'], 'the unknown lesson stays in the record');

    // ---- full storage while leaving a lesson: nothing breaks, the old record stays ----
    const before = await p.evaluate(() => localStorage.getItem('practice.skills.v1.cajon'));
    await p.click(card(C) + ' .ls-go'); await p.waitForSelector('#lxSheet:not([hidden])');
    await p.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; });
    await p.click('#lxNext'); await p.click('#lxClose'); await p.waitForSelector('#coachSheet:not([hidden])');
    await p.evaluate(() => { Storage.prototype.setItem = window.__set; });
    assert.equal(await p.evaluate(() => localStorage.getItem('practice.skills.v1.cajon')), before);

    // ---- backups: old without the record, with the record, damaged ----
    const backup = (keys) => ({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'Musikwerkzeug', format: 'backup-v1', exportedAt: '2027-04-21T09:00:00.000Z', keys })) });
    await p.click('#coachClose');
    // 1. an old backup knows nothing of the record: it stays as it is
    await p.setInputFiles('#appRestoreFile', backup({ 'practice.coach.guitar': JSON.stringify({ day: '1.3.2027', done: ['pr:play'] }), 'metro.state': '{"bpm":92}' }));
    await p.waitForLoadState('load'); await p.waitForTimeout(1200); await p.waitForSelector('#prHome:not([hidden])');
    assert.equal(await p.evaluate(() => localStorage.getItem('practice.skills.v1.cajon')), before, 'an old backup leaves the record alone');
    assert.match(await p.evaluate(() => localStorage.getItem('practice.coach.guitar')), /pr:play/);
    // 2. a damaged record in the backup: nothing is restored
    await p.setInputFiles('#appRestoreFile', backup({ 'practice.skills.v1.cajon': '{"v":1,"items":{"cajon.bass-slap.01":{"rev":1}}}', 'metro.state': '{"bpm":140}' }));
    await p.waitForTimeout(900);
    assert.match(await p.textContent('.toast, [role="status"].toast, #toast').catch(() => p.evaluate(() => document.body.innerText)), /Sicherung beschädigt/);
    assert.equal(await p.evaluate(() => localStorage.getItem('practice.skills.v1.cajon')), before, 'a damaged backup changes nothing');
    assert.equal(await p.evaluate(() => localStorage.getItem('metro.state')), '{"bpm":92}');
    // 3. a sound backup brings the record back, also onto an empty device
    const full = await p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^(practice|guide|app|metro|strum)\b/.test(k)) o[k] = localStorage.getItem(k); } return o; });
    assert.ok(full['practice.skills.v1.cajon'] && full['practice.skills.v1.guitar'] === undefined);
    await p.evaluate(() => { localStorage.removeItem('practice.skills.v1.cajon'); });
    await p.setInputFiles('#appRestoreFile', backup(full));
    await p.waitForLoadState('load'); await p.waitForTimeout(1200); await p.waitForSelector('#prHome:not([hidden])');
    assert.equal(await p.evaluate(() => localStorage.getItem('practice.skills.v1.cajon')), before, 'the record is restored');
    await coach(p);
    assert.match(await p.innerText(card(C)), /Selbsteinschätzung\s*Mit Hilfe/);

    assert.deepEqual(errors, [], 'no page errors');
    console.log('lessons.cjs OK · 6 Lektionen, Tageswechsel, Überspringen, Angebot, zwei Tabs, neuere Revision, Backups');
  } catch (e) { failed = true; console.error(e); if (errors.length) console.error('pageerrors', errors); }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
});

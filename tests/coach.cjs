// Tagesplan „15 Minuten üben“ with real navigation. Run from the repository root: node tests/coach.cjs
// 4 instruments and the Rhythmus list x 3 stages = 15 plans. Every plan must hold 15 plan minutes and every target must open
// the right place for the instrument. Each target starts again from the seeded state.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), http = require('node:http');
const NEWS = [...fs.readFileSync('index.html', 'utf8').matchAll(/\{ id:'(20\d\d-[\w-]+)'/g)].map((m) => m[1]);
const server = http.createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!/^(index.html|music.js|practice.js|band.js|bass-theory.js|bass-data.js|bass-audio.js|manifest.webmanifest|(?:icons|sounds|lazy)\/[\w.-]+)$/.test(path) || !fs.existsSync(path)) { res.writeHead(404); res.end(); return; }
  res.setHeader('content-type', path.endsWith('.js') ? 'application/javascript' : path.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream');
  res.end(fs.readFileSync(path));
});
const INSTS = ['guitar', 'piano', 'bass', 'voice', 'rhythm'], DAYS = [0, 2, 5];   // Rhythmus: the plan of its own list (LERNPLAN D)
const filterOf = (inst) => (inst === 'rhythm' ? 'guitar' : inst);   // Rhythmus is a list, the instrument of Üben stays behind it
// where a plan target has to arrive: [visible element, checked radio or '']
function target(id, inst) {
  const filter = `#prInst [data-inst="${inst}"][aria-checked="true"]`;
  const map = {
    tuner: ['#viewTuner', '#inst [data-grp="guitar"][aria-checked="true"]'],
    'tuner-bass': ['#viewTuner', '#inst [data-grp="bass"][aria-checked="true"]'],
    chords: ['#viewChords', ''], piano: ['#viewPiano', ''], 'piano-inv': ['#viewPiano', ''],
    songs: ['#viewSongs', ''], metro: ['#viewMetro', ''],
    'pr:play': ['#prPlay', filter], 'pr:quiz': ['#prDrill', filter], 'pr:ear': ['#prDrill', filter],
    'pr:strum': ['#viewStrum', `#stInst [data-inst="${inst}"][aria-checked="true"]`],
    'pr:sing': ['#prSing', filter], 'pr:bass': ['#prBass', filter], 'pr:rhythm': ['#prRhythm', ''], 'pr:cajon': ['#prCajon', ''],
  };
  assert.ok(map[id], 'unknown plan target ' + id);
  return map[id];
}
server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];
  let checked = 0;
  try {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    p.setDefaultTimeout(8000);
    await p.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
    p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push('console ' + m.text()); });
    await p.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => { const ac = new AudioContext(); return ac.createMediaStreamDestination().stream; };
    });
    await p.goto(url);
    // seeded profile: the guide is done, Üben is open, `days` finished days before today
    const seed = async (inst, days, extra = {}) => {
      await p.evaluate(([inst, days, news, extra]) => {
        localStorage.clear(); sessionStorage.clear();
        localStorage.setItem('app.startMode','last');
        localStorage.setItem('guide', JSON.stringify({ done: 1, inst, goal: 'learn', seen: [] }));
        localStorage.setItem('mw.tour', JSON.stringify({ done: 1, news }));
        localStorage.setItem('app.view', inst === 'rhythm' ? 'rhythm' : 'practice');
        localStorage.setItem('practice.filter', inst === 'rhythm' ? 'guitar' : inst);
        if (inst === 'guitar' || inst === 'piano') localStorage.setItem('practice.prefs', JSON.stringify({ inst }));
        const history = [];
        for (let i = days; i >= 1; i--) history.push({ date: Practice.dateKey(new Date(), -i), minutes: 15 });
        if (days !== null) localStorage.setItem('practice.coach.' + inst, JSON.stringify({ day: '', done: [], history, legacy: false }));
        for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
      }, [inst, days, NEWS, extra]);
      await p.reload();
      await p.waitForSelector('#prHome:not([hidden])');
    };
    const openPlan = async () => {
      await p.evaluate(() => { let sec = null; for (const el of document.getElementById('prList').children) { if (el.matches('.pr-sec')) sec = el; else if (el.dataset.go === 'coach') break; } if (sec && sec.classList.contains('closed')) sec.click(); });
      await p.click('#prList [data-go="coach"]');
      await p.waitForSelector('#coachSheet:not([hidden])');
    };
    const rows = () => p.locator('#coachLessons .lesson').evaluateAll((els) => els.map((el) => ({
      id: el.dataset.id, missing: el.classList.contains('missing'), minutes: parseInt(el.querySelector('small').textContent, 10),
      checked: el.querySelector('input').checked, disabled: el.querySelector('button').disabled })));

    // ---- 12 plans, every target on its own ----
    for (const inst of INSTS) for (const days of DAYS) {
      await seed(inst, days);
      const expect = await p.evaluate(([inst]) => {
        const plan = Practice.coach(inst, JSON.parse(localStorage.getItem('practice.coach.' + inst)), new Date());
        return { stage: plan.stage, lessons: plan.lessons };
      }, [inst]);
      assert.equal(expect.stage, DAYS.indexOf(days), `${inst} after ${days} days: stage`);
      await openPlan();
      const list = await rows();
      const name = `${inst} · ${days} Vortage`;
      assert.deepEqual(list.map((r) => r.id), expect.lessons.map(([id]) => id), name);
      assert.equal(list.reduce((n, r) => n + r.minutes, 0), 15, name + ': 15 plan minutes');
      assert.deepEqual(list.filter((r) => r.missing || r.disabled), [], name + ': every target exists');
      assert.match(await p.innerText('#coachSummary'), /0 von 15 Minuten/);
      for (let i = 0; i < list.length; i++) {
        if (i) { await seed(inst, days); await openPlan(); }
        const id = list[i].id, [place, radio] = target(id, inst);
        await p.locator('#coachLessons .lesson button').nth(i).click();
        await p.waitForSelector(place, { state: 'visible' }).catch(() => { throw Error(`${name}: ${id} did not open ${place}`); });
        await p.waitForSelector('#coachSheet', {state:'hidden',timeout:2000}).catch(() => { throw Error(name+' '+id+' Tagesplan bleibt offen'); });
        if (radio) assert.equal(await p.locator(radio).count(), 1, `${name}: ${id} at the wrong instrument (${radio})`);
        // the instrument of Üben stays what it was, also after a visit to Rhythmus
        assert.equal(await p.evaluate(() => localStorage.getItem('practice.filter')), filterOf(inst), `${name}: ${id} changed the instrument`);
        if (id === 'pr:rhythm' && inst !== 'rhythm') {
          // Rhythmus is a list of its own (tab bar leads back) or, for Bass, an exercise inside Üben (back button)
          await p.click('.tabs [data-view="practice"]');
          if (await p.isHidden('#prHome')) await p.click('#prRhythm .pr-back');
          await p.waitForSelector('#prHome:not([hidden])');
          assert.equal(await p.locator('#prInst [aria-checked="true"]').getAttribute('data-inst'), inst, name + ': filter after Rhythmus');
        }
        checked++;
      }
      console.log('ok', name, list.map((r) => r.id).join(' '));
    }

    // ---- ticking: 15 minutes, restart keeps them ----
    await seed('bass', 5);
    await openPlan();
    for (const box of await p.locator('#coachLessons input').all()) await box.check();
    assert.match(await p.innerText('#coachSummary'), /Tagesplan geschafft/);
    await p.reload(); await p.waitForSelector('#prHome:not([hidden])'); await openPlan();
    assert.ok((await rows()).every((r) => r.checked), 'ticks survive a restart');
    assert.equal(await p.locator('#prInst [aria-checked="true"]').getAttribute('data-inst'), 'bass');

    // ---- old save without history (v131 singing plan) ----
    await seed('voice', null);
    await p.evaluate(() => localStorage.setItem('practice.coach.voice', JSON.stringify({ day: new Date().toLocaleDateString('de-DE'), done: ['pr:ear'] })));
    await p.reload(); await p.waitForSelector('#prHome:not([hidden])'); await openPlan();
    let list = await rows();
    assert.equal(list.length, 4);
    assert.deepEqual(list.filter((r) => r.checked).map((r) => r.id), ['pr:ear']);
    assert.match(await p.innerText('#coachSummary'), /3 von 15 Minuten/);

    // ---- a missing target: the row says so, the others work ----
    await seed('guitar', 0);
    await p.evaluate(() => document.querySelector('#prList [data-go="ear"]').remove());
    await openPlan();
    list = await rows();
    assert.equal(list.length, 5, 'no empty plan');
    assert.deepEqual(list.filter((r) => r.missing).map((r) => r.id), ['pr:ear']);
    assert.match(await p.innerText('#coachLessons .lesson.missing'), /Übung nicht verfügbar[\s\S]*fehlt in dieser Version/);
    assert.equal(await p.locator('#coachLessons .lesson.missing input').isDisabled(), true);
    assert.doesNotMatch(await p.innerText('#coachGoal'), /Lade die App neu/);
    for (const box of await p.locator('#coachLessons .lesson:not(.missing) input').all()) await box.check();
    assert.match(await p.innerText('#coachSummary'), /12 von 15 Minuten/, 'a missing row is not counted as done');
    await p.locator('#coachLessons .lesson:not(.missing) button').first().click();
    await p.waitForSelector('#viewTuner', { state: 'visible' });

    // ---- simulated write failure: the tick goes back, nothing is claimed ----
    await seed('piano', 2);
    await openPlan();
    await p.evaluate(() => {
      const set = Storage.prototype.setItem;
      window.restoreStore = () => { Storage.prototype.setItem = set; };
      Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('practice.coach.')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); };
    });
    await p.locator('#coachLessons input').first().click();
    assert.equal(await p.locator('#coachLessons input').first().isChecked(), false);
    assert.match(await p.innerText('#coachSummary'), /0 von 15 Minuten/);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('practice.coach.piano')).done.length), 0);
    await p.evaluate(() => window.restoreStore());
    await p.locator('#coachLessons input').first().click();
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('practice.coach.piano')).done.length), 1);

    // ---- day change while the plan is open ----
    await p.clock.setFixedTime(new Date(2027, 2, 10, 23, 50));
    await seed('guitar', 0);
    await openPlan();
    await p.locator('#coachLessons input').first().check();
    assert.match(await p.innerText('#coachSummary'), /2 von 15 Minuten/);
    await p.clock.setFixedTime(new Date(2027, 2, 11, 0, 5));
    await p.locator('#coachLessons input').nth(1).click();
    list = await rows();
    assert.deepEqual(list.filter((r) => r.checked), [], 'the new day starts empty');
    assert.match(await p.innerText('#coachSummary'), /0 von 15 Minuten/);
    await p.locator('#coachLessons input').nth(1).check();
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('practice.coach.guitar')));
    assert.deepEqual(saved.history.map((e) => [e.date, e.minutes]), [['2027-03-10', 2], ['2027-03-11', 3]]);
    await p.clock.setFixedTime(new Date());

    // ---- first start: Bass stays Bass after a restart, the piano choice survives a visit to Bass ----
    await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await p.reload();
    await p.click('#gdBody [data-inst="bass"]');
    await p.waitForSelector('#gdSheet', { state: 'hidden' });
    await p.click('.tabs [data-view="practice"]');
    assert.equal(await p.locator('#prInst [aria-checked="true"]').getAttribute('data-inst'), 'bass');
    await p.reload(); await p.waitForSelector('#prHome:not([hidden])');
    assert.equal(await p.locator('#prInst [aria-checked="true"]').getAttribute('data-inst'), 'bass', 'Bass after a restart');
    await openPlan();
    assert.equal((await rows()).length, 4, 'bass plan opens');
    await p.click('#coachClose');
    await p.click('#gdOpen'); await p.click('#gdBody [data-inst="piano"]'); await p.click('#gdClose');
    assert.equal(await p.locator('#prInst [aria-checked="true"]').getAttribute('data-inst'), 'piano');
    await p.click('#gdOpen'); await p.click('#gdBody [data-inst="bass"]'); await p.click('#gdClose');
    assert.equal(await p.locator('#prInst [aria-checked="true"]').getAttribute('data-inst'), 'bass');
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('practice.prefs')).inst), 'piano', 'the piano stays chosen behind Bass');
    await p.reload(); await p.waitForSelector('#prHome:not([hidden])');
    await p.click('#prInst [data-inst="piano"]');
    await p.reload(); await p.waitForSelector('#prHome:not([hidden])');
    assert.equal(await p.locator('#prInst [aria-checked="true"]').getAttribute('data-inst'), 'piano', 'Klavier after a restart');

    // ---- tempo: fresh piano profile starts slowly, the metronome keeps its own tempo ----
    await seed('piano', 0, { 'metro.state': JSON.stringify({ bpm: 120 }) });
    await p.click('#prList [data-go="strum"]');
    await p.waitForSelector('#viewStrum', { state: 'visible' });
    assert.match(await p.innerText('#stName'), /Akkord halten/);
    assert.equal(await p.innerText('#stBpm'), '52', 'guided start: Zusammen langsam');
    assert.equal(await p.locator('#psHands [data-v="both"]').getAttribute('aria-checked'), 'true', 'Zusammen is a hand choice');
    assert.equal(await p.locator('#psPace [data-v="slow"]').getAttribute('aria-checked'), 'true');
    assert.match(await p.innerText('#psPace [data-v="slow"]'), /52 BPM/);
    assert.match(await p.innerText('#psPace [data-v="target"]'), /Zieltempo\s*80 BPM/);
    await p.click('#psPace [data-v="target"]');
    assert.equal(await p.innerText('#stBpm'), '80', 'Zieltempo is a tempo action');
    await p.click('#psHands [data-v="l"]');
    assert.equal(await p.innerText('#stBpm'), '80', 'a hand choice leaves the tempo alone');
    await p.click('#psHands [data-v="both"]');
    assert.doesNotMatch(await p.innerText('.st-bpm'), /Eigenes Tempo/);
    await p.locator('#stPlus').dispatchEvent('pointerdown'); await p.locator('#stPlus').dispatchEvent('pointerup');
    assert.equal(await p.innerText('#stBpm'), '81');
    assert.match(await p.innerText('.st-bpm'), /Eigenes Tempo/);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('metro.state')).bpm), 120, 'the lesson tempo is not saved as metronome tempo');
    await p.reload(); await p.waitForSelector('#viewStrum', { state: 'visible' });
    assert.equal(await p.innerText('#stBpm'), '81', 'own tempo after a restart');
    await p.click('.tabs [data-view="metro"]');
    assert.equal(await p.innerText('#bpm'), '120', 'metronome tempo is back');
    await p.click('.tabs [data-view="practice"]');
    await p.click('#prList [data-go="strum"]');
    assert.equal(await p.innerText('#stBpm'), '81');
    assert.equal(await p.locator('#psPace [aria-checked="true"]').count(), 0, 'own tempo: neither Langsam nor Zieltempo');
    await p.click('#psPace [data-v="slow"]');
    assert.equal(await p.innerText('#stBpm'), '52');
    assert.doesNotMatch(await p.innerText('.st-bpm'), /Eigenes Tempo/);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('metro.state')).bpm), 120);

    assert.deepEqual(errors, []);
    assert.ok(checked >= 50, 'targets checked: ' + checked);
    console.log('coach OK ·', checked, 'targets in', INSTS.length * DAYS.length, 'plans');
  } catch (e) { console.error(e); if (errors.length) console.error(errors); process.exitCode = 1; } finally { await browser.close(); server.close(); }
});

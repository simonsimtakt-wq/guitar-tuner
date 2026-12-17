// Browser check for the bass areas (Phase 2–4). Run from the repository root: node tests/bass-browser.cjs
// Uses Playwright's Chromium on localhost only, fails on any page error, console error or failed request.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
// every "Neu in dieser Version" entry counts as seen, so the news card never covers the page
// Design-Prüfung 4 (J9): sections after the first are folded; open the one that holds the entry, then tap it
async function openGo(p, go) {
  await p.evaluate((g) => { let sec = null; for (const el of document.getElementById('prList').children) { if (el.matches('.pr-sec')) sec = el; else if (el.dataset.go === g) break; } if (sec && sec.classList.contains('closed')) sec.click(); }, go);
  await p.click(`#prList [data-go="${go}"]`);
}
const NEWS = [...fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').matchAll(/\{ id:'(20\d\d-[\w-]+)'/g)].map((m) => m[1]);

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1) || 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream');
  res.end(fs.readFileSync(f));
});

server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port;
  const problems = [];
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const sizes = [[360, 640], [390, 844], [1280, 860]];
  try {
    for (const [w, h] of sizes) {
      const p = await browser.newPage({ serviceWorkers: 'block', viewport: { width: w, height: h } });
      p.setDefaultTimeout(6000);
      await p.route('**/*', (r) => (new URL(r.request().url()).origin === url ? r.continue() : r.abort()));
      p.on('pageerror', (e) => problems.push(`${w}: pageerror ${e.message}`));
      p.on('console', (m) => { if (m.type() === 'error') problems.push(`${w}: console ${m.text()}`); });
      p.on('requestfailed', (r) => { if (new URL(r.url()).origin === url) problems.push(`${w}: request ${r.url()} ${r.failure() && r.failure().errorText}`); });
      p.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).origin === url) problems.push(`${w}: HTTP ${r.status()} ${r.url()}`); });
      await p.addInitScript(() => {
        navigator.mediaDevices.getUserMedia = async () => {
          const ac = new AudioContext(); await ac.resume();
          const dest = ac.createMediaStreamDestination();
          return dest.stream;
        };
      });
      await p.goto(url);
      await p.evaluate((news) => {
        localStorage.setItem('guide', JSON.stringify({ done: 1, inst: 'bass', goal: 'learn' }));
        localStorage.setItem('mw.tour', JSON.stringify({ done: 1, news }));
        localStorage.setItem('app.view', 'practice');
        localStorage.setItem('practice.filter', 'bass');
      }, NEWS);
      await p.reload();
      await p.waitForSelector('#prHome:not([hidden])');
      // the bass list shows the new entries
      for (const go of ['bass', 'impro', 'play', 'memo', 'pray', 'quiz', 'ear', 'draw']) {
        assert.equal(await p.locator(`#prList [data-go="${go}"]:not(.pr-off)`).count(), 1, `${go} visible for bass`);
      }
      // Bass-Studio: stages, lessons, grid, arc
      await openGo(p, 'bass');
      await p.waitForSelector('#prBass:not([hidden])');
      // stage and lesson live behind one picker button (Design-Prüfung 4, J2)
      const lesOpen = async () => { if (await p.isHidden('#bsLesPanel')) await p.click('#bsLesBtn'); };
      assert.equal(await p.isVisible('#bsStage'), false, 'lesson choices folded away');
      assert.match(await p.innerText('#bsLesBtn'), /1\.1 Basis & Haltung/);
      await lesOpen();
      for (const st of ['2', '3', '1']) {
        await p.click(`#bsStage [data-st="${st}"]`);
        const n = await p.locator('#bsLessons [data-l]').count();
        assert.ok(n >= 7, `stage ${st} has lessons (${n})`);
        assert.equal(await p.isVisible('#bsArc'), st === '3');
      }
      await p.click('#bsStage [data-st="2"]');
      for (const id of ['st-blues', 'w-hymn', 'st-reggae', 'run-down']) {
        await lesOpen();
        await p.click(`#bsLessons [data-l="${id}"]`);
        assert.equal(await p.isVisible('#bsLesPanel'), false, 'picking a lesson folds the list');
        assert.match(await p.innerText('#bsLesSub'), /Mittelstufe · Lektion \d+ von \d+/);
        assert.ok(await p.locator('#bsGrid svg rect').count() > 10, 'pocket grid drawn');
        if (w === 390) await p.locator('#bsPlay').screenshot({ path: `/tmp/bt/play-${id}.png` }).catch(() => {});
      }
      await p.click('#bsStart'); await p.waitForTimeout(700); await p.click('#bsStart');
      await p.click('#bsTMic'); await p.waitForTimeout(500);
      assert.equal(await p.isVisible('#bsPocket'), true);
      await p.click('#bsTMic'); if (await p.evaluate(() => document.querySelector('#bsStart span').textContent === 'Stopp')) await p.click('#bsStart');
      await p.screenshot({ path: `/tmp/bt/studio2-${w}.png`, fullPage: true }).catch(() => {});
      await lesOpen();
      await p.click('#bsStage [data-st="3"]');
      await p.click('#bsArc [data-a="chorus"]'); await p.waitForTimeout(400);
      assert.match(await p.innerText('#bsArc p'), /Refrain/);
      await p.screenshot({ path: `/tmp/bt/studio3-${w}.png` }).catch(() => {});
      await p.click('#bsStart');
      for (const rig of ['5', '4d', '4']) {
        await p.click('#bsRigBtn'); await p.click(`#bsRig [data-rig="${rig}"]`);
        assert.equal(await p.isVisible('#bsRig'), false);
      }
      assert.equal(await p.innerText('#bsRigName'), '4 Saiten');
      await p.click('#prBass [data-back]');
      console.log(w, 'Bass-Studio OK');
      // Improvisieren on the bass neck
      await openGo(p, 'impro');
      await p.waitForSelector('#prImpro:not([hidden])');
      assert.equal(await p.getAttribute('#imInst [data-i="bass"]', 'aria-checked'), 'true');
      assert.match(await p.getAttribute('#imBoard svg', 'aria-label'), /Bass-Griffbrett/);
      assert.equal(await p.locator('#imBoard .fb-str').count(), 4);
      await p.click('#imMode [data-m="licks"]');
      assert.ok(await p.locator('#imLicks .im-lick').count() >= 4, 'bass runs offered');
      await p.click('#imPlayLick'); await p.waitForTimeout(300);
      await p.click('#imBoard .fb-dot');
      if (w === 390) await p.locator('#prImpro').screenshot({ path: '/tmp/bt/impro.png' }).catch(() => {});
      await p.click('#imInst [data-i="guitar"]');
      assert.equal(await p.locator('#imBoard .fb-str').count(), 6);
      await p.click('#imInst [data-i="bass"]');
      await p.click('#prImpro [data-back]');
      // Mitspielen with the bass picture and bass mic check
      await openGo(p, 'play');
      await p.waitForSelector('#prPlay:not([hidden])');
      assert.equal(await p.locator('#prNowFig .pr-bassfig').count(), 1, 'bass picture instead of guitar grip');
      assert.match(await p.innerText('#prPlayStatus'), /Bass/);
      await p.click('#prStart'); await p.waitForTimeout(600); await p.click('#prStart');
      if (w === 390) await p.locator('#prPlay').screenshot({ path: '/tmp/bt/play.png' }).catch(() => {});
      await p.click('#prPlay [data-back]');
      // list words change for bass
      assert.match(await p.innerText('#prList [data-go="draw"] b'), /Übergang zeichnen/);
      assert.match(await p.innerText('#prList [data-go="quiz"] b'), /Griffbrett-Finder/);
      // Untermalung: bass line, styles, approach into the new key
      await openGo(p, 'pray');
      await p.waitForSelector('#pyBass:not([hidden])');
      for (const bs of ['pedal', 'swell', 'puls', 'root']) { await p.click(`#pyBassStyle [data-bs="${bs}"]`); assert.ok(await p.locator('#pyBLine *').count() > 0, 'bass line ' + bs); }
      await p.click('#pyStart'); await p.waitForTimeout(800); await p.click('#pyStart');
      await p.click('#pyMode [data-m="mod"]');
      for (const bm of ['half', 'dom']) { await p.click(`#pyBassMod [data-bm="${bm}"]`); assert.ok(await p.locator('#pyBLine *').count() > 0, 'approach ' + bm); }
      await p.click('#pyStart'); await p.waitForTimeout(600); await p.click('#pyStart');
      await p.click('#pyMode [data-m="loop"]');
      if (w === 390) await p.locator('#prPray').screenshot({ path: '/tmp/bt/pray.png' }).catch(() => {});
      await p.click('#prPray [data-back]');
      // Griffbrett-Finder: tap a fret, wrong or right, the board answers
      await openGo(p, 'quiz');
      await p.waitForSelector('#prDrill:not([hidden])');
      assert.equal(await p.innerText('#prDrillTitle'), 'Griffbrett-Finder');
      for (const l of ['ball', 'bfind']) {
        await p.click(`#prLvl [data-l="${l}"]`);
        assert.ok(await p.locator('#prQ .bq-hit').count() >= 52, 'tap targets');
        await p.locator('#prQ .bq-hit[data-s="0"][data-f="3"]').click({ force: true }); await p.waitForTimeout(200);
      }
      if (w === 390) await p.locator('#prDrill').screenshot({ path: '/tmp/bt/quiz.png' }).catch(() => {});
      await p.click('#prDrill [data-back]');
      // Bass-Gehörtraining: three levels with answers
      await openGo(p, 'ear');
      await p.waitForSelector('#prDrill:not([hidden])');
      assert.equal(await p.innerText('#prDrillTitle'), 'Bass-Gehörtraining');
      for (const l of ['bslash', 'bint', 'broot']) {
        await p.click(`#prLvl [data-l="${l}"]`);
        assert.ok(await p.locator('#prAns button').count() >= 2, 'answers ' + l);
        await p.locator('#prAns button').first().click(); await p.waitForTimeout(150);
      }
      await p.click('#prDrill [data-back]');
      // Übergang zeichnen: wrong twice shows the solution, right counts
      await openGo(p, 'draw');
      await p.waitForSelector('#prDraw:not([hidden])');
      assert.equal(await p.innerText('#prDTitle'), 'Übergang zeichnen');
      for (const l of ['wdown', 'chrom', 'wup']) {
        await p.click(`#prDLvl [data-l="${l}"]`);
        assert.match(await p.innerText('#prDName'), /→/);
        await p.click('#prDCheck'); await p.click('#prDCheck');
        assert.ok(await p.locator('#prDBoard .d-on').count() >= 1, 'solution shown ' + l);
        await p.click('#prDCheck');
        await p.locator('#prDBoard .bq-hit[data-s="1"][data-f="2"]').click({ force: true });
        assert.equal(await p.locator('#prDBoard .d-tap').count(), 1);
        await p.click('#prDUndo');
        assert.equal(await p.locator('#prDBoard .d-tap').count(), 0);
      }
      if (w === 390) await p.locator('#prDraw').screenshot({ path: '/tmp/bt/draw.png' }).catch(() => {});
      await p.click('#prDraw [data-back]');
      // guitar filter: the draw panel is the chord grip again
      await p.click('#prInst [data-inst="guitar"]');
      await openGo(p, 'draw');
      assert.equal(await p.innerText('#prDTitle'), 'Akkord zeichnen');
      assert.equal(await p.isVisible('#prDUndo'), false);
      await p.click('#prDraw [data-back]');
      assert.match(await p.innerText('#prList [data-go="draw"] b'), /Akkord zeichnen/);
      await p.click('#prInst [data-inst="bass"]');
      // Songbook: bass view with bass notes, Nashville numbers and the bass popover; Mix with E-Bass
      await p.click('.tabs [data-view="songs"]');
      await p.waitForSelector('#sbItems .sb-item');
      await p.locator('#sbItems .sb-item').first().click();
      await p.waitForSelector('#sbSongPane:not([hidden])');
      // Lied-Menü: Mehr › Ansicht für Bass, dann Akkorde › Stufen statt Namen
      await p.click('#sbBarMore'); await p.click('#sbFRole [data-r="bass"]');
      if (await p.isVisible('#sbFMore')) await p.click('#sbBarMore');
      await p.click('#sbBarChords'); assert.equal(await p.isVisible('#sbFNash'), true); await p.click('#sbFNash');
      if (await p.isVisible('#sbFChords')) await p.click('#sbBarChords');
      assert.match(await p.innerText('#sbBody'), /\b[1-7]m?\b/);
      await p.locator('#sbBody button.sb-ch').first().click();
      await p.waitForSelector('#sbPop:not([hidden])');
      assert.equal(await p.locator('#sbPop svg[aria-label="Bass-Griffbrett"]').count(), 1, 'bass neck in the popover');
      if (w === 390) await p.screenshot({ path: '/tmp/bt/songbook.png' }).catch(() => {});
      await p.keyboard.press('Escape');
      if (await p.isVisible('#sbPop')) await p.mouse.click(5, h - 5);
      if (await p.isVisible('#sbMixer')) {
        await p.click('#sbMixer');
        await p.waitForSelector('#mixBassV');
        await p.click('#mixBassV [data-bv="ebass"]');
        assert.match(await p.innerText('#mixHint'), /E-Bass/);
        await p.click('#mixBassV [data-bv="piano"]');
        await p.keyboard.press('Escape');
      }
      await p.screenshot({ path: `/tmp/bt/studio-${w}.png` }).catch(() => {});
      await p.close();
    }
  } catch (e) {
    problems.push('assert: ' + (e && e.stack || e));
  } finally {
    await browser.close();
    server.close();
  }
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('Bass browser check OK: 0 page, console or network errors on', sizes.map((s) => s.join('×')).join(', '));
});

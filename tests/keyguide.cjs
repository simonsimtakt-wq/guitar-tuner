// Tastenführung (v197): the accompaniment keys show „Jetzt“ (strike), „Halten“ (keep the finger down) and „Danach“ (next).
// Guided lesson piano.d-g.01: step 2 right hand D–G with the D lying, step 3 with the bass, playback without flicker,
// MIDI with and without the held D, a wrong key, the pedal, stop/leave, screen sizes and reduced motion.
// Run from the repository root: node tests/keyguide.cjs   (KG_SHOTS=dir writes the before/during/after pictures)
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
const CARD = '.ls-card[data-lesson="piano.d-g.01"]', SHOTS = process.env.KG_SHOTS;

server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  let failed = false;
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 375, height: 667 }, deviceScaleFactor: SHOTS ? 2 : 1 });
    const p = await context.newPage();
    p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {   // a MIDI keyboard the test can play
      const port = Object.assign(new EventTarget(), { name: 'Test', id: 'keys', state: 'connected', type: 'input' });
      const access = Object.assign(new EventTarget(), { inputs: new Map([[port.id, port]]) });
      navigator.requestMIDIAccess = async () => access;
      window.send = (data) => port.dispatchEvent(Object.assign(new Event('midimessage'), { data }));
    });
    await p.goto(url);
    await p.evaluate((news) => {
      localStorage.clear();
      localStorage.setItem('app.startMode', 'last');
      localStorage.setItem('guide', JSON.stringify({ done: 1, inst: 'piano', goal: 'learn', seen: [] }));
      localStorage.setItem('mw.tour', JSON.stringify({ done: 1, news }));
      localStorage.setItem('app.view', 'practice');
      localStorage.setItem('practice.filter', 'piano');
      localStorage.setItem('practice.prefs', JSON.stringify({ inst: 'piano' }));
    }, NEWS);
    await p.reload(); await p.waitForTimeout(600);
    // connect the MIDI keyboard in the settings, then open the lesson from the day's plan
    await p.evaluate(() => { for (const s of ['#storeHintX', '#themeOpen', '#midiBtn']) document.querySelector(s)?.click(); });
    await p.waitForFunction(() => document.getElementById('midiTxt').textContent.includes('Test'));
    await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#setClose, #themeClose, .sheet:not([hidden]) .close')?.click());
    const coach = async () => {
      if (await p.isVisible('#coachSheet')) return;
      await p.evaluate(() => { let sec = null; for (const el of document.getElementById('prList').children) { if (el.matches('.pr-sec')) sec = el; else if (el.dataset.go === 'coach') break; } if (sec && sec.classList.contains('closed')) sec.click(); });
      await p.click('#prList [data-go="coach"]');
      await p.waitForSelector('#coachSheet:not([hidden])');
    };
    if (!(await p.isVisible('#viewPractice'))) await p.click('.tabs [data-view="practice"]');
    await coach();
    await p.click(CARD + ' .ls-go'); await p.waitForTimeout(500);
    assert.match(await p.textContent('#lsTitle'), /^1\/5/);

    // the keys by state: now (strike), hold (keep down), next (contour), again (strike once more), stay (will stay down), wrong
    const keys = () => p.evaluate(() => {
      const o = {};
      for (const c of ['g-now', 'g-hold', 'g-next', 'g-again', 'g-stay', 'g-wrong', 'g-lift', 'hit', 'held'])
        o[c.replace('g-', '')] = [...document.querySelectorAll('#stKeysSvg rect.' + c)].map((r) => +r.dataset.m).sort((a, b) => a - b);
      o.sym = document.querySelectorAll('#stKeysGd .gs').length;
      return o;
    });
    const step = async () => { await p.click('#psStep'); await p.waitForTimeout(120); return keys(); };
    const toStep = async (n) => { for (let c = parseInt(await p.textContent('#lsTitle')); c !== n; c = parseInt(await p.textContent('#lsTitle'))) { await p.click(c < n ? '#lsNext' : '#lsPrev'); await p.waitForTimeout(300); } };

    // --- step 1, left hand only (hand filter of the lesson): D3 now, G3 next, nothing tied
    let k = await step();
    assert.deepEqual([k.now, k.next, k.stay], [[50], [55], []], 'left only: D3 now, G3 next');
    // --- step 2, right hand, „Nächster Schlag“: D4 stays, F#4 and A4 let go, G4 and B4 are shown before
    await toStep(2);
    assert.equal((await keys()).hit.length, 0, 'nothing lit before the first tap');
    k = await step();
    assert.deepEqual([k.now, k.hold], [[62, 66, 69], []], 'D: strike D4 F#4 A4');
    assert.deepEqual([k.next, k.stay, k.again], [[67, 71], [62], []], 'D: G4 and B4 come next, D4 stays down');
    assert.ok(k.sym >= 5, 'every state has its own sign');
    assert.deepEqual(await p.locator('#stKeys .keep[data-m]').evaluateAll(rs => rs.map(r=>+r.dataset.m)),[62]);
    assert.equal(await p.locator('#stKeys image').count(),0);
    await p.waitForSelector('#stKeys.modeled #pianoScene');
    assert.ok(await p.evaluate(()=>stKeysSvg.clientWidth/(stKeysSvg.viewBox.baseVal.width/10)>38),'at least 38px per white key');
    for (const angle of [2,0,1]) {
      await p.click('#keyView');
      assert.equal(await p.evaluate(()=>localStorage.getItem('piano.angle')),String(angle));
      await p.waitForTimeout(320);
      if (SHOTS) await p.screenshot({path:SHOTS+'/winkel-'+angle+'.png'});
    }
    await p.waitForTimeout(1650);
    if (SHOTS) await p.screenshot({ path: SHOTS + '/1-schritt-d.png' });
    k = await step();
    assert.deepEqual([k.now, k.hold], [[67, 71], [62]], 'G: D4 is held, not struck again; strike G4 and B4');
    assert.deepEqual([k.next, k.stay], [[66, 69], [62]], 'G: the way back is shown before');
    k = await step();
    assert.deepEqual([k.now, k.hold], [[66, 69], [62]], 'back to D: D4 still held, F#4 and A4 struck');
    assert.match(await p.textContent('#stKeys .keyBar'), /Jetzt.*Halten.*Danach/, 'compact legend in the existing line');

    // --- step 3, both hands: the bass changes D3 → G3, nothing tied in the left hand
    await toStep(3);
    k = await step();
    await p.waitForTimeout(500);
    if(SHOTS)await p.screenshot({path:SHOTS+'/beide.png'});
    assert.deepEqual([k.now, k.next, k.stay], [[50, 62, 66, 69], [55, 67, 71], [62]], 'both hands on D, G3 next');
    k = await step();
    assert.deepEqual([k.now, k.hold], [[55, 67, 71], [62]], 'both hands on G: bass and G4/B4 struck, D4 held');
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#stKeysSvg rect.g-now.bass-key')].map((r) => +r.dataset.m)), [55], 'the bass keeps its left-hand assignment');
    // --- playback: the D4 is never struck again and never goes dark at the bar line, the next keys show during the bar
    await toStep(2);
    await p.evaluate(() => {
      window.kgLog = [];
      window.fadeLog = [];
      const canvas=document.querySelector('#pianoScene').getContext('2d');
      const stroke=canvas.stroke;
      canvas.stroke=function(...args){
        if(this.strokeStyle==='#5833aa' && document.querySelector('#stKeys [data-m="67"].g-next'))
          window.fadeLog.push(this.globalAlpha);
        return stroke.apply(this,args);
      };
      const t0 = performance.now();
      const tick = () => {
        const get = (c) => [...document.querySelectorAll('#stKeysSvg rect.' + c)].map((r) => +r.dataset.m).sort((a, b) => a - b).join();
        window.kgLog.push({ t: performance.now() - t0, now: get('g-now'), hold: get('g-hold'), next: get('g-next'), stay: get('g-stay') });
        if (window.kgLog.length < 900) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    // a quick tempo keeps the test short
    for (let n = 0; n < 40 && +(await p.textContent('#stBpm')) < 100; n++) { await p.focus('#stPlus'); await p.keyboard.press('Enter'); }
    await p.click('#psOpen');
    let shot = 0;
    const deadline = Date.now() + 9000;
    while (Date.now() < deadline && shot < 3) {   // before, during and after the change D → G
      const s = await keys();
      if (shot === 0 && s.hold.join() === '62,66,69' && s.next.join() === '67,71') { if (SHOTS) { await p.waitForTimeout(310); await p.screenshot({ path: SHOTS + '/2-vor-dem-wechsel.png' }); } shot = 1; }
      else if (shot === 1 && s.now.join() === '67,71' && s.hold.join() === '62') { if (SHOTS) await p.screenshot({ path: SHOTS + '/3-beim-wechsel.png' }); shot = 2; }
      else if (shot === 2 && s.hold.join() === '62,67,71') { if (SHOTS) await p.screenshot({ path: SHOTS + '/4-nach-dem-wechsel.png' }); shot = 3; }
      await p.waitForTimeout(25);
    }
    assert.equal(shot, 3, 'playback shows: D held with G next, then G4/B4 struck with D4 held, then G held');
    const fade=await p.evaluate(()=>window.fadeLog);
    assert.ok(fade.some(a=>a>0 && a<.9) && fade.includes(1),'next notes fade to full opacity before the change: '+fade);
    console.log('Vorschau', [...new Set(fade.map(a=>a.toFixed(2)))].join(' '));
    const log = await p.evaluate(() => window.kgLog);
    const first = log.findIndex((x) => x.now.includes('62'));
    assert.ok(first >= 0, 'the first bar strikes D4');
    const count = log.slice(0, first);
    assert.ok(count.some((x) => x.next === '62,66,69'), 'during the count-in the first chord shows as next');
    const after = log.slice(first);
    const g = after.findIndex((x) => x.now.includes('67'));
    assert.ok(g > 0, 'G arrives');
    const early = after.slice(0, g).filter((x) => x.next).length / g;
    assert.ok(after[0].next === '' && early < 0.4, 'the next keys appear only in the last beat of the bar: ' + early.toFixed(2));
    const gap = after.slice(0, g + 20).filter((x) => !(x.now + ',' + x.hold).split(',').includes('62'));
    assert.equal(gap.length, 0, 'D4 stays lit across the bar line (no flicker): ' + JSON.stringify(gap.slice(0, 3)));
    assert.ok(!after.slice(g, g + 20).some((x) => x.now.split(',').includes('62')), 'D4 is never shown as struck again at the change');
    // stop: nothing hangs
    await p.click('#psOpen'); await p.waitForTimeout(200);
    k = await keys();
    assert.deepEqual([k.hit, k.next, k.stay, k.sym], [[], [], [], 0], 'stop clears every mark');

    // --- MIDI: the keys still needed, the keys really held, a wrong key, the pedal
    const midi = async (...data) => { await p.evaluate((d) => window.send(d), data.flat()); await p.waitForTimeout(60); return keys(); };
    k = await midi([144, 62, 80]);
    assert.deepEqual([k.hold, k.now], [[62], [66, 69]], 'MIDI D4 down: held, F#4 and A4 still to strike');
    k = await midi([144, 64, 80]);
    assert.deepEqual(k.wrong, [64], 'a wrong key is marked');
    assert.match(await p.textContent('#psCue'), /E4 loslassen/);
    k = await midi([128, 64, 0]);
    assert.deepEqual(k.wrong, [], 'the wrong key is gone when released');
    k = await midi([144, 66, 80], [144, 69, 80]);
    assert.deepEqual([k.hold, k.now, k.next, k.lift, k.wrong], [[62], [67, 71], [66, 69], [66, 69], []], 'chord complete: on to G, D4 really held, G4 B4 to strike, F#4 A4 to lift (not wrong)');
    assert.match(await p.textContent('#psCue'), /✓/);
    k = await midi([128, 66, 0], [128, 69, 0]);
    assert.deepEqual([k.hold, k.now, k.lift], [[62], [67, 71], []], 'F#4 and A4 let go');
    k = await midi([144, 67, 80], [144, 71, 80]);
    assert.deepEqual([k.hold, k.now, k.lift], [[62], [66, 69], [67, 71]], 'G with the D held: back to D, G4 B4 to lift');
    // without the held D: let everything go, the D has to be struck again
    k = await midi([128, 62, 0], [128, 67, 0], [128, 71, 0]);
    assert.deepEqual([k.hold, k.now], [[], [62, 66, 69]], 'nothing held: all three keys to strike');
    // the pedal sustains the sound, never the finger
    k = await midi([176, 64, 127], [144, 62, 80], [128, 62, 0]);
    assert.deepEqual([k.hold, k.now], [[], [62, 66, 69]], 'pedal down, D4 released: shown as to strike, not as held');
    k = await midi([144, 62, 80], [144, 66, 80], [144, 69, 80]);
    assert.deepEqual(k.now, [67, 71], 'with the pedal the chord still counts once the keys are down');
    await midi([128, 62, 0], [128, 66, 0], [128, 69, 0], [176, 64, 0]);

    // --- screen sizes and reduced motion: still unambiguous, nothing wider than the screen
    for (const [w, h] of [[320, 568], [375, 667], [667, 375], [1024, 768]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(200);
      k = await step();
      assert.ok(k.now.length && k.next.length, w + '×' + h + ': strike and next shown');
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w, w + '×' + h + ': no sideways scrolling');
      const fits = await p.evaluate(() => { const r = document.getElementById('stKeys').getBoundingClientRect(); return r.height >= 60 && r.right <= innerWidth + 1; });
      assert.ok(fits, w + '×' + h + ': the keys keep their size');
      assert.ok(await p.evaluate(()=>document.querySelector('#stKeysSvg').getBoundingClientRect().bottom <= document.querySelector('.keyBar').getBoundingClientRect().top + 1),'legend clear of keys');
      if (SHOTS) await p.screenshot({ path: SHOTS + `/groesse-${w}x${h}.png` });
    }
    await p.setViewportSize({ width: 375, height: 667 });
    await p.emulateMedia({ reducedMotion: 'reduce' });
    k = await step();
    const still = await p.evaluate(() => { const r = document.querySelector('#stKeysSvg rect.g-now').closest('.kk'); const s = getComputedStyle(r); return [s.transform !== 'none', /transform|all/.test(s.transitionProperty), document.querySelector('#stKeysGd .shade') ? getComputedStyle(document.querySelector('#stKeysGd .shade')).animationName : 'none']; });
    assert.deepEqual(still, [true, false, 'none'], 'reduced motion: the key sits lower without moving, the signs stay');
    assert.ok(k.sym > 0 && k.now.length && k.next.length, 'reduced motion: static signs');
    await p.emulateMedia({ reducedMotion: 'no-preference' });

    // --- leaving the screen: nothing stays lit
    await p.click('#psOpen'); await p.waitForTimeout(600);
    await p.click('.tabs [data-view="practice"]'); await p.waitForTimeout(300);
    assert.equal(await p.locator('#stKeysSvg .hit, #stKeysSvg .g-next').count(), 0, 'leaving clears the keys');

    // --- free patterns (Lernen): the same chord again is struck again, rhythmic and broken patterns never tie,
    // a key shown as next is never one that is down (that would be „again“), each hand alone works too
    const openFree = async (ppat, src, every = 1) => {
      await p.evaluate(([ppat, src, every]) => {
        localStorage.setItem('strum.state', JSON.stringify({ inst: 'piano', src, ppat, phand: 'both', pstage: 2, pfast: false, every, own: {}, fingers: true, pianoTone: true }));
        localStorage.setItem('app.view', 'practice');
      }, [ppat, src, every]);
      await p.reload(); await p.waitForTimeout(500);
      await p.evaluate(() => { let sec = null; for (const el of document.getElementById('prList').children) { if (el.matches('.pr-sec')) sec = el; else if (el.dataset.go === 'strum') break; } if (sec && sec.classList.contains('closed')) sec.click(); });
      await p.click('#prList [data-go=strum]'); await p.waitForTimeout(300);
    };
    const sound = (k) => { for (const m of k.next) assert.ok(!k.hit.includes(m), 'a key that is down is never shown as plain next: ' + m); for (const m of k.again) assert.ok(k.hit.includes(m), 'again only on a key that is down'); assert.ok(k.now.length + k.hold.length > 0, 'every step shows what to play'); };
    await openFree('p-whole', 'cur');
    k = await step();
    assert.deepEqual([k.again, k.next, k.stay], [k.now, [], []], 'one chord: the same keys are struck again, no tie');
    k = await step();
    assert.deepEqual(k.hold, [], 'one chord again: nothing held over');
    for (const [pat, src, every] of [['p-quarter', 'c', 1], ['p-worship', 'praise', 1], ['p-alberti', 'g', 1], ['p-arpr', 'praise', 2]]) {
      await openFree(pat, src, every);
      for (const hand of ['both', 'r', 'l']) {
        const b = p.locator('#psHands [data-v=' + hand + ']');
        if (await b.isDisabled()) continue;
        await b.click(); await p.waitForTimeout(120);
        for (let n = 0; n < 18; n++) {
          k = await step(); sound(k);
          // Alberti: the right hand lies a whole bar, its shared tone may stay; the broken left hand never ties
          if (pat === 'p-alberti') assert.ok(k.stay.every((m) => m >= 59), pat + ' ' + hand + ': only the lying right hand keeps a tone');
          else assert.deepEqual(k.stay, [], pat + ' ' + hand + ': rhythmic or broken strokes are never tied');
        }
      }
    }
    // Üben: the step button of the Lernweg shows strike and next as well
    await openFree('p-worship', 'praise');
    await p.click('#psMoreBtn'); await p.click('#psMode [data-v=listen]'); await p.waitForTimeout(200);
    for (let n = 0; n < 6; n++) { await p.click('#stStepBtn'); await p.waitForTimeout(120); k = await keys(); sound(k); assert.ok(k.next.length + k.again.length > 0, 'Üben step ' + n + ': next shown'); }
    assert.equal(await p.locator('#stKeys .keyBar').isVisible(), true, 'Üben: visible legend below keyboard');
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 375);

    // --- free keyboard: a key comes up when the finger lifts, the pedal tail is shown apart
    await p.click('.tabs [data-view="practice"]').catch(() => {});
    await p.evaluate(() => { localStorage.setItem('piano.state', JSON.stringify({ pedal: true })); localStorage.setItem('app.view', 'piano'); });
    await p.reload(); await p.waitForTimeout(800);
    if (await p.isVisible('#pnKb')) {
      const box = await p.locator('#pnKb').boundingBox();
      await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.9); await p.mouse.down(); await p.waitForTimeout(250);
      assert.equal(await p.locator('#pnKb .pk.down').count() > 0, true, 'touch: the key goes down');
      await p.mouse.up(); await p.waitForTimeout(80);
      assert.equal(await p.locator('#pnKb .pk.down').count(), 0, 'touch with pedal: the key comes up at once');
      assert.ok(await p.locator('#pnKb .pk.ring').count() > 0, 'touch with pedal: the tail is shown apart from the key');
    } else console.log('free keyboard not shown here, MIDI pedal is covered by tests/midi.cjs');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('keyguide.cjs OK · Jetzt/Halten/Danach, D–G mit liegendem D, Bass, Vorspiel ohne Flackern, MIDI, Pedal, Größen, reduzierte Bewegung');
  } catch (e) {
    failed = true; console.error(e); if (errors.length) console.error(errors);
  } finally {
    await browser.close(); server.close();
    if (failed) process.exitCode = 1;
  }
});

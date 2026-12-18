// Store hint: shown in a browser only (not in the store app, Einklang, the sing-along page, the demo), closes for good with ×,
// Android sees "in Vorbereitung" while STORE.play is empty. Run from the repository root with Playwright and Chrome.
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
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];
  async function open(hash, opt = {}, native = false) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, ...opt });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(([news, native]) => {
      if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('guide', JSON.stringify({ done: 1, inst: 'guitar', goal: 'church' })); localStorage.setItem('mw.tour', JSON.stringify({ done: 1, news })); }
      Object.defineProperty(navigator, 'platform', { get: () => /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'Linux armv8l' });
      if (native) window.Capacitor = { isNativePlatform: () => true };
    }, [NEWS, native]);
    await p.goto(url + hash); await p.waitForTimeout(600);
    return { p, ctx };
  }
  const shown = (p) => p.evaluate(() => { const e = document.getElementById('storeHint'); return !!e && !e.hidden && e.getBoundingClientRect().height > 0; });
  try {
    let { p, ctx } = await open('', { userAgent: IPHONE });
    assert.equal(await shown(p), true, 'hint in the iPhone browser');
    assert.equal(await p.locator('#storeLinks a').getAttribute('href'), 'https://apps.apple.com/de/app/id6846776086');
    // the official badge, or (file missing) a plain button with the same words
    assert.match(await p.locator('#storeLinks a').evaluate((a) => a.querySelector('img')?.alt || a.textContent), /App Store/);
    assert.ok((await p.locator('#storeLinks a').boundingBox()).height >= 40, 'badge at least 40 px high');
    await p.click('#storeHintX');
    assert.equal(await shown(p), false);
    await p.evaluate(()=>localStorage.setItem('app.startMode','last'));
    await p.reload(); await p.waitForTimeout(400);
    assert.equal(await shown(p), false, 'stays closed');
    await p.click('#themeOpen');
    assert.equal(await p.locator('#storeGroup').isVisible(), true, 'link stays in the settings');
    await ctx.close();

    ({ p, ctx } = await open('', { userAgent: ANDROID }));
    assert.equal(await shown(p), true);
    assert.match(await p.locator('#storeHint').innerText(), /Google Play: in Vorbereitung/);
    assert.equal(await p.locator('#storeLinks').isHidden(), true, 'no badge on Android until Google Play opens');
    await ctx.close();

    for (const [hash, why, native] of [['', 'store app', true], ['#einklang', 'Einklang'], ['#mitsingen/x', 'sing-along page'], ['?demo', 'demo']]) {
      ({ p, ctx } = await open(hash, { userAgent: IPHONE }, native));
      assert.equal(await shown(p), false, 'no hint in the ' + why);
      await ctx.close();
    }
    assert.deepEqual(errors, []);
    console.log('store hint OK');
  } finally { await browser.close(); server.close(); }
});

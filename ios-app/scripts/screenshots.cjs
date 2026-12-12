const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
// Store screenshots (iPhone 6.9" 1320x2868, iPad 13" 2064x2752) of the app in demo mode.
// Usage: npm run web && node scripts/screenshots.cjs <output folder>   (needs Playwright: npm i -g playwright)
const root = path.resolve(__dirname, '..', 'www'), out = path.resolve(process.argv[2] || 'screenshots');
fs.mkdirSync(out, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', mp3: 'audio/mpeg', png: 'image/png', webmanifest: 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname.slice(1)) || 'index.html'); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[p.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html?demo';
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const [dev, vp, dpr] of [['iphone-6.9', { width: 440, height: 956 }, 3], ['ipad-13', { width: 1032, height: 1376 }, 2]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, serviceWorkers: 'block', hasTouch: true, isMobile: dev.startsWith('iphone') });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, nativePromise: () => Promise.resolve() }; });
    await p.goto(url); await p.waitForTimeout(1200);
    const tab = async (v) => { await p.click(`.tabs button[data-view="${v}"]`); await p.waitForTimeout(900); };
    const shot = async (n) => { await p.screenshot({ path: path.join(out, `${dev}-${n}.png`) }); };
    await tab('tuner');
    if (await p.isVisible('#gateBtn')) { await p.click('#gateBtn'); await p.waitForTimeout(800); }
    await p.evaluate(() => window.__DEMO.tone(110, -14, 1500, 6000)); await p.waitForTimeout(1300); await shot('1-stimmen');
    await tab('metro'); await shot('2-metronom');
    await tab('chords'); await shot('3-griffe');
    await tab('piano'); await shot('4-klavier');
    await tab('songs'); await shot('5-lieder');
    await tab('practice'); await shot('6-ueben');
    console.log(dev, 'errors', errs);
    await ctx.close();
  }
  await b.close(); srv.close();
});

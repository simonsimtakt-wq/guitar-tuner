const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
// Google Play graphics of the app in demo mode:
//   phone-*.png     1080x1920 (9:16, Play wants at most 2:1 and at least 1080 px for promotion)
//   tablet7-*.png   1080x1920, tablet10-*.png 1620x2880
//   funktionsgrafik.png 1024x500 (Feature Graphic), symbol-512.png (app icon for the store listing)
// Usage: npm run web && node scripts/play-grafik.cjs <output folder>   (needs Playwright)
const root = path.resolve(__dirname, '..', 'www'), out = path.resolve(process.argv[2] || 'play-grafik');
fs.mkdirSync(out, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', mp3: 'audio/mpeg', png: 'image/png', svg: 'image/svg+xml', webmanifest: 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname.slice(1)) || 'index.html'); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[p.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); });

const devices = [
  ['phone', { width: 360, height: 640 }, 3, true],
  ['tablet7', { width: 540, height: 960 }, 2, true],
  ['tablet10', { width: 810, height: 1440 }, 2, true],
];

async function shots(b, base) {
  for (const [dev, vp, dpr, mobile] of devices) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, serviceWorkers: 'block', hasTouch: true, isMobile: mobile,
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', nativePromise: () => Promise.resolve() }; });
    await p.goto(base + '/index.html?demo'); await p.waitForTimeout(1200);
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
    console.log(dev, errs.length ? errs : 'ok');
    await ctx.close();
  }
}

async function feature(b, base) {
  // Phone shot of the tuner, placed on the right of the banner.
  const shot = fs.readFileSync(path.join(out, 'phone-1-stimmen.png')).toString('base64');
  const icon = fs.readFileSync(path.join(root, 'icons', 'maskable-512.png')).toString('base64');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;width:1024px;height:500px;overflow:hidden}
    body{font-family:Roboto,"Segoe UI",Arial,sans-serif;color:#fff;
      background:radial-gradient(120% 140% at 0% 0%,#2f6fe0 0%,#5b3bd6 45%,#a12fa8 100%);position:relative}
    .txt{position:absolute;left:64px;top:0;bottom:0;width:520px;display:flex;flex-direction:column;justify-content:center;gap:18px}
    .row{display:flex;align-items:center;gap:22px}
    .row img{width:92px;height:92px;border-radius:22px;box-shadow:0 10px 30px rgba(0,0,0,.25)}
    h1{margin:0;font-size:50px;font-weight:800;letter-spacing:-1px}
    p{margin:0;font-size:27px;line-height:1.35;font-weight:500;opacity:.95}
    small{font-size:21px;opacity:.85;font-weight:500}
    .ph{position:absolute;right:70px;top:46px;width:270px;height:480px;border-radius:34px;background:#111;padding:9px;
      box-shadow:0 24px 60px rgba(0,0,0,.35);transform:rotate(-4deg)}
    .ph img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:26px;display:block}
  </style></head><body>
    <div class="txt"><div class="row"><img src="data:image/png;base64,${icon}"><h1>Musikwerkzeug</h1></div>
      <p>Stimmgerät, Metronom, Griffe, Klavier, Liederbuch und Üben</p>
      <small>Werbefrei · ohne Konto · offline</small></div>
    <div class="ph"><img src="data:image/png;base64,${shot}"></div>
  </body></html>`;
  const ctx = await b.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(out, 'funktionsgrafik.png') });
  // Store icon: 512x512 PNG, Play applies its own rounded mask.
  fs.copyFileSync(path.join(root, 'icons', 'maskable-512.png'), path.join(out, 'symbol-512.png'));
  await ctx.close();
}

srv.listen(0, '127.0.0.1', async () => {
  const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  try { await shots(b, base); await feature(b, base); }
  finally { await b.close(); srv.close(); }
});

// Run from the repository root with Chrome, Playwright and v131 in the local Git history.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const previous = Object.fromEntries(['index.html','sw.js','music.js'].map(file => [
  file, execFileSync('git',['show','673286b:'+file],{maxBuffer:3000000})
]));
// The v131 drum kit was replaced in v190. Serve the historical samples
// from that revision just like its HTML, so the old cache can install.
for (const [,path] of previous['sw.js'].toString().matchAll(/'\.\/(sounds\/[\w.-]+)'/g)) {
  if (!fs.existsSync(path)) previous[path] = execFileSync('git',['show','673286b:'+path]);
}
let release = 'old';
const server = http.createServer((req,res) => {
  const path = new URL(req.url,'http://localhost').pathname.slice(1) || 'index.html';
  if (!/^(index.html|music.js|practice.js|band.js|bass-theory.js|bass-data.js|bass-audio.js|sw.js|manifest.webmanifest|liederbuch.webmanifest|(?:icons|sounds|lazy)\/[\w.-]+)$/.test(path)
      || (!fs.existsSync(path) && !(release==='old' && previous[path])) || (path === 'band.js' && release === 'broken')) {
    res.writeHead(404); res.end(); return;
  }
  res.setHeader('content-type',path.endsWith('.js')?'application/javascript':path.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream');
  res.end(release==='old' && previous[path] || fs.readFileSync(path));
});
server.listen(0,'127.0.0.1',async () => {
  let browser;
  try {
    browser = await chromium.launch({channel:'chrome',headless:true});
    const p = await browser.newPage(), errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(10000);
    const url = 'http://127.0.0.1:'+server.address().port+'/';
    await p.goto(url);
    await p.waitForFunction(()=>navigator.serviceWorker.controller);
    await p.click('#gdClose');
    await p.click('[data-view=songs]');
    await p.locator('#sbItems .sb-item').filter({hasText:'Alle Jahre wieder'}).first().click();
    await p.waitForSelector('#sbAccBtn');
    release = 'broken';
    const failed = await p.evaluate(async()=>{
      const reg = await navigator.serviceWorker.ready;
      const done = new Promise(resolve=>reg.addEventListener('updatefound',()=>{
        const w = reg.installing;
        w.addEventListener('statechange',()=>{if (['redundant','installed'].includes(w.state)) resolve(w.state);});
      }, {once:true}));
      await reg.update();
      return done;
    });
    assert.equal(failed,'redundant');
    await p.context().setOffline(true);
    await p.reload();
    assert.equal(await p.evaluate(()=>typeof playBandStep),'undefined');
    await p.waitForSelector('#sbAccBtn');
    console.log('Missing band.js kept v131 usable offline');
    release = 'current';
    await p.context().setOffline(false);
    await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
    await p.waitForSelector('#update');
    await Promise.all([p.waitForEvent('load'),p.click('#update')]);
    // the update shows what is new once
    await p.click('#mwTourClose');
    await p.context().setOffline(true);
    await p.reload();
    assert.equal(await p.evaluate(()=>typeof playBandStep),'function');
    await p.click('#gdClose');
    assert.equal(await p.evaluate(()=>typeof Practice.coach),'function');
    await p.click('#sbBarMore'); await p.click('#sbAccBtn');
    for (const [width,height] of [[320,568],[375,667],[568,320],[667,375],[844,390],[932,430],[1024,768]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(360);
      const blocked = await p.evaluate(()=>{
        const box = document.querySelector('#sbAcc').getBoundingClientRect();
        const buttons = [...document.querySelectorAll('#sbAcc button')].filter(e=>e.offsetWidth);
        if (buttons.length !== 12) return ['incomplete'];
        return buttons.filter(e=>{
          const r=e.getBoundingClientRect();
          return r.left<box.left || r.right>box.right || !e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).map(e=>e.id||e.textContent);
      });
      assert.deepEqual(blocked,[],String(width));
    }
    console.log('Full update, offline modules and all 12 controls at seven sizes OK');
    const guest = await browser.newPage();
    // Exercise the lite guest cache without contacting the public Live service.
    await guest.goto(url+'#mitsingen/');
    await guest.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.includes('lite=1'));
    await guest.goto(url);
    await guest.waitForSelector('#update');
    await guest.click('#gdClose');
    await Promise.all([guest.waitForEvent('load'), guest.click('#update')]);
    await guest.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'));
    assert.equal(await guest.evaluate(async()=> (await caches.keys()).some(k=>k.endsWith(':full'))),true);
    console.log('Guest to full update OK');
    assert.deepEqual(errors,[]);
  } catch(e) { console.error(e); process.exitCode = 1; }
  finally { await browser?.close(); server.close(); }
});

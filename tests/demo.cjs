// Run from the repository root with Chrome and Playwright. Optional argument: demo HTML under review.
const {chromium} = require('playwright');
const fs = require('node:fs');
const http = require('node:http');
const assert = require('node:assert/strict');
const demo = fs.readFileSync(process.argv[2] || 'demo/index.html');
const server = http.createServer((req,res)=>{
  const path = new URL(req.url,'http://localhost').pathname.slice(1);
  if (!/^(demo\/|index.html|music.js|band.js|bass-theory.js|bass-data.js|bass-audio.js|practice.js|manifest.webmanifest|(?:icons|sounds|lazy)\/[\w.-]+)$/.test(path) || !fs.existsSync(path)) {
    res.writeHead(404); res.end(); return;
  }
  res.setHeader('content-type',path.endsWith('.js')?'application/javascript':path.endsWith('.mp3')?'audio/mpeg':'text/html; charset=utf-8');
  res.end(path==='demo/'?demo:fs.readFileSync(path));
});
server.listen(0,'127.0.0.1',async()=>{
  let browser;
  try {
    browser = await chromium.launch({channel:'chrome',headless:true});
    const p = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
    const errors = [];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{ if(m.type()==='warning' && m.text().includes('Vorführung')) errors.push(m.text()); });
    await p.addInitScript(()=>{
      if (window===window.top) {
        const delay = window.setTimeout;
        window.setTimeout = (fn,ms,...args)=>delay(fn,ms/3,...args);
      }
    });
    await p.goto('http://127.0.0.1:'+server.address().port+'/demo/#weg');
    await p.click('#coverPlay');
    for (const [inst,minutes] of [['guitar',5],['piano',2],['voice',15]]) {
      await p.waitForFunction(([inst,minutes])=>{
        const doc=document.querySelector('#app').contentDocument;
        return !doc.querySelector('#coachSheet').hidden &&
          doc.querySelector('#prInst [aria-checked=true]').dataset.inst===inst &&
          doc.querySelector('#coachProgress').value===minutes;
      },[inst,minutes],{timeout:18000}).catch(async e=>{
        console.log(await p.evaluate(()=>[state.idx,state.paused,location.hash,document.querySelector('#app').contentDocument.querySelector('#coachSheet').innerText.slice(0,350)]));
        throw e;
      });
      console.log(inst,minutes,'min');
    }
    assert.equal(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('practice.'))),false);
    await p.goto('http://127.0.0.1:'+server.address().port+'/demo/?check=pad#ueben');
    await p.click('#coverPlay');
    const app = p.frameLocator('#app');
    await app.locator('#pyPadBtn[aria-pressed=true]').waitFor({timeout:22000});
    assert.equal(await app.locator('#pyProgName').innerText(),'Altar Call');
    assert.equal(await app.locator('#pySheet .py-fig svg').count(),4);
    await app.locator('#pySheet [data-i="1"].cur').waitFor();
    await app.locator('#prInst [data-inst=guitar][aria-checked=true]').waitFor();
    assert.equal(await app.locator('#pyPadBtn').getAttribute('aria-pressed'),'false');
    console.log('Altar Call uses keyboard diagrams and manual pad, then returns to guitar');
    assert.deepEqual(errors,[]);
  } catch(e) { console.error(e); process.exitCode=1; }
  finally {await browser?.close();server.close();}
});

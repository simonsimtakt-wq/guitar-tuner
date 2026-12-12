const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const server=require('http').createServer((req,res)=>{
 const path=req.url.split('?')[0].slice(1)||'index.html';
 if(!/^(index.html|music.js|band.js|practice.js|manifest.webmanifest|(?:icons|sounds)\/[\w.-]+)$/.test(path)||!fs.existsSync(path)){res.writeHead(404);res.end();return}
 res.setHeader('content-type',path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.js')?'application/javascript':'application/octet-stream');
 res.end(fs.readFileSync(path))
});
server.listen(0,'127.0.0.1',async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
const p=await browser.newPage({viewport:{width:375,height:667},serviceWorkers:'block'}), errors=[];
p.setDefaultTimeout(10000);p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
const click=sel=>p.click(sel);
try{
await p.addInitScript(()=>{
 const connect=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(dest,...args){
  if(dest===this.context.destination && this instanceof DynamicsCompressorNode){
   const meter=this.context.createAnalyser();
   connect.call(this,meter);
   window.peak=()=>{
    const samples=new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(samples);
    return Math.max(...samples.map(Math.abs));
   };
  }
  return connect.call(this,dest,...args);
 };
});
await p.goto('http://127.0.0.1:'+server.address().port+'/');
for (let i=0;i<5;i++) await click('#mtNext');await click('#mtDemo [data-way]');
await click('#gdBody [data-inst=piano]');
await click('#gdBody [data-goal=church]');
await click('#gdBody [data-id=songs]');
await click('[data-view=practice]');
await click('#prList [data-go=strum]');
const shot=async name=>{if(process.env.PS_SHOTS)await p.screenshot({path:process.env.PS_SHOTS+'/'+name+'.png'})};
await p.reload();
await p.waitForSelector('#stKeysSvg');
await shot('start');
assert.equal(await p.innerText('#psMode [data-v=read]'),'Lernen');
assert.equal(await p.isVisible('#psScore'),false);
await click('#psFingers');assert.equal(await p.isVisible('#stHandsG .f'),false);
await click('#psFingers');
assert.ok(await p.isVisible('#stKeysSvg'));
await click('#psStep');
assert.ok(await p.locator('#stKeysSvg .hit').count()>0);
assert.equal(await p.evaluate(()=>window.peak?.()||0),0);
await shot('step');
assert.match(await p.innerText('#psCue'), /Takt 1/);
await click('#psStep');
assert.match(await p.innerText('#psCue'), /Takt 2/);
assert.equal(await p.isVisible('#stPlay'),false);
await click('#stOpen');
assert.equal(await p.locator('#stList .st-item').count(),14);
await click('#stList .ps-scope');
assert.equal(await p.locator('#stList .st-item').count(),36);
await p.evaluate(()=>{
 for(let i=0;i<36;i++){
  document.querySelectorAll('#stList .st-item')[i].click();
  document.querySelector('#psStep').click();
  if(!document.querySelector('#stKeys .hit') || document.querySelector('#psScore').textContent.includes('undefined')) throw Error('Pattern '+i);
  document.querySelector('#psOpen').click();
  const cards=[...document.querySelectorAll('#psCopy article')];
  if (!cards.length || cards.some(card=>card.childNodes.length!==2 ||
      !card.querySelector(':scope > h3:only-of-type + svg.ps-keyboard:last-child')) ||
      document.querySelector('#psCopy footer').offsetHeight) throw Error('Spielen '+i);
  document.querySelector('#psClose').click();
  document.querySelector('#stOpen').click();
 }
});
await click('#stList .ps-scope');
if(!await p.isVisible('#stList'))await click('#stOpen');
await p.locator('#stList .st-item').filter({hasText:'Lobpreis'}).first().click();
await click('#stChordBtn');
await p.locator('#stSrc button').filter({hasText:'Lobpreis'}).click();
await click('#stEvery [data-v="2"]');
await click('#stChordClose');
const choosePiano=async name=>{
 await click('#stOpen');await p.locator('#stList .st-item').filter({hasText:name}).click();
};
await choosePiano('Glockenton');
const keysOn=async cls=>p.locator('#stKeysSvg rect.'+cls).evaluateAll(els=>els.map(el=>Number(el.dataset.m)).sort((a,b)=>a-b));
await click('#psDetails summary');await p.locator('#psScore .ps-repeat').nth(1).click();
assert.match(await p.innerText('#psCue'),/^Gadd9 · Takt 1/);
assert.deepEqual(await keysOn('hit'),[43,59,62,67]);
await click('#psStep');
assert.match(await p.innerText('#psCue'),/2 \+ · Links halten$/);
assert.deepEqual(await keysOn('held'),[43]);
assert.deepEqual(await keysOn('hit'),[43,69]);
await shot('glockenton');
await click('#psOpen');
assert.equal(await p.locator('#psCopy .ps-block:visible').count(),2);
assert.equal(await p.locator('#psCopy button').count(),0);
await click('#psClose');
assert.deepEqual(await keysOn('held'),[43]);
for(let i=0;i<3;i++)await click('#psStep');
assert.match(await p.innerText('#psCue'),/^Hm7 · Takt 2/);
assert.deepEqual(await keysOn('hit'),[47,59,62,66]);
for(let i=0;i<4;i++)await click('#psStep');
assert.match(await p.innerText('#psCue'),/^Gadd9 · Takt 1/);
await click('#psHands [data-v=l]');
assert.deepEqual(await keysOn('hit'),[43]);
await click('#psStep');
assert.deepEqual(await keysOn('hit'),[47]);
await click('#psHands [data-v=both]');
await click('#psResume');
assert.equal(await p.isVisible('#psResume'),false);
await click('#psDetails summary');await p.locator('#psScore .ps-repeat').last().click();
for(let i=0;i<4;i++)await click('#psStep');
assert.match(await p.innerText('#psCue'),/^Dadd9 · Takt 2/);
for(let i=0;i<4;i++)await click('#psStep');
assert.match(await p.innerText('#psCue'),/^Asus4 · Takt 1/);
await choosePiano('Handwechsel');
assert.equal(await p.isVisible('#psResume'),false);
for(let i=0;i<4;i++)await click('#psStep');
assert.match(await p.innerText('#psCue'),/4 · Links halten$/);
assert.deepEqual(await keysOn('held'),[50]);
await click('#psStep');assert.match(await p.innerText('#psCue'),/6 · Links halten$/);
assert.deepEqual(await keysOn('hit'),[50,69]);
await click('#psHands [data-v=r]');await click('#psStep');
assert.deepEqual(await keysOn('held'),[]);
assert.deepEqual(await keysOn('hit'),[62,64,66]);
await click('#psHands [data-v=both]');
await click('#stChordBtn');await click('#stEvery [data-v="1"]');await click('#stChordClose');
await click('#psStep');
for(const [width,height] of [[320,568],[375,667],[667,375],[1024,768]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(170);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
 assert.deepEqual(await keysOn('hit'),[38]);
 await shot('wechsel'+width);
}
await p.setViewportSize({width:375,height:667});
assert.equal(await p.evaluate(()=>window.peak?.()||0),0);
await choosePiano('Lobpreis · offene Quinte');
await click('#psHands [data-v=l]');
assert.equal(await p.locator('#psPulse .ps-right').count(),0);
await click('#psHands [data-v=both]');
await click('#psOpen');
assert.equal(await p.locator('#psCopy .ps-block').count(),4);
assert.equal(await p.locator('#psCopy button').count(),0);
await shot('pult');
assert.deepEqual(await p.locator('#psCopy h3').allTextContents(),['Dadd9','Gadd9','Hm7','Asus4']);
assert.equal(await p.isVisible('#psCopy footer'),false);
await click('#psTiming');
assert.deepEqual(await p.locator('#psCopy .ps-pulse .ps-left').allTextContents(),['L','●','–','●','●','–','●','–','–']);
await click('#psTiming');
const checkCards=async selector=>{
 const bad=await p.locator(selector).evaluateAll(cards=>cards.filter(card=>{
   const keys=card.querySelector('svg'), title=card.querySelector('h3');
   const b=card.getBoundingClientRect(), k=keys.getBoundingClientRect(), t=title.getBoundingClientRect();
   const overlap=[...keys.querySelectorAll('circle[data-order]')].some(c=>
     Number(c.getAttribute('cy'))-Number(c.getAttribute('r')) < (c.dataset.white==='true'?Number(c.dataset.edge)+.5:0));
   return overlap || t.bottom>k.top+1 || k.bottom>b.bottom+1 || k.width<b.width*.85 ||
     card.children.length!==2 || title.querySelector('span') || card.scrollWidth>card.clientWidth+1;
 }).map(card=>card.querySelector('h3').textContent));
 assert.deepEqual(bad,[],selector+' at '+p.viewportSize().width);
};
await checkCards('#psCopy article');
for(const [width,height] of [[320,568],[667,375],[375,667]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(100);
 await shot('spiel'+width);
 await checkCards('#psCopy article');
 const numbers=await p.locator('#psCopy article').evaluateAll(cards=>cards.map(c=>[...c.querySelectorAll('[data-order]')].map(e=>Number(e.dataset.order)).sort().join('')));
 assert.deepEqual(numbers,Array(4).fill('1234'));
 const fits=await p.locator('#psPage').evaluate(el=>{
   const box=el.getBoundingClientRect();
   const keys=[...el.querySelectorAll('.ps-keyboard')];
   return keys.length===4 && keys.every(k=>k.getBoundingClientRect().height>25 && k.getBoundingClientRect().bottom<=box.bottom) &&
     el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1;
 });
 assert.ok(fits,'stand '+width);
}
await p.setViewportSize({width:1024,height:768});
await p.waitForTimeout(300);
await shot('tablet');
const print=async name=>{
 const pdf=await p.pdf({format:'A4',margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});
 assert.ok(pdf.length>9000);
 if(process.env.PS_SHOTS)fs.writeFileSync(process.env.PS_SHOTS+'/'+name+'.pdf',pdf);
};
await print('muster');
await click('#psClose');
await shot('side');
assert.ok(await p.isVisible('#stSide'));
await p.setViewportSize({width:375,height:667});
await click('#psMode [data-v=listen]');
await click('#stOpen');
await p.locator('#stList .st-item').filter({hasText:'Popballade'}).click();
assert.deepEqual(await p.locator('#stCard .rh text').allTextContents(),['D','E','F#','A','F#','E']);
await click('#stOpen');
await p.locator('#stList .st-item').first().click();
await click('#stTCount');
await click('#stTClick');
await click('#stTGuitar');
assert.equal(await p.innerText('#psSound'),'Lautlos');
await click('#stTCount');
await click('#stPlay');
await p.waitForSelector('#stKeys .hit');
await shot('lautlos');
assert.equal(await p.evaluate(()=>window.peak?.()||0),0);
await click('#stPlay');
await click('#stTCount');
await click('#stTClick');
assert.equal(await p.innerText('#psSound'),'Nur Klick');
await click('#stPlay');
await p.waitForFunction(()=>window.peak?.()>0.001);
await p.waitForSelector('#stKeys .hit');
await click('#stPlay');await click('#stTClick');await click('#stTGuitar');
await click('#stPlay');
await p.waitForFunction(()=>window.peak?.()>0.03);
await click('#stPlay');
await p.waitForTimeout(450);
const peak=await p.evaluate(()=>window.peak());
console.log('450ms after stop',peak);
assert.ok(peak<0.0001);
await click('#psMode [data-v=read]');
await click('#stBack');
await click('#prList [data-go=pray]');
await click('#pyAltar');
assert.ok(await p.isVisible('#pySheet .py-fig'));
await shot('alstart');
assert.equal(await p.locator('#pySheet .py-hand:visible').count(),0);
assert.equal(await p.innerText('#pyStand'),'Selbst spielen · 8 Muster');
// Inspect the actual sheet sent to the PNG encoder, including rows below the keys.
await p.evaluate(()=>{
 const draw=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
  if (img.src?.startsWith('data:image/svg+xml')) window.sheet=decodeURIComponent(img.src.split(',')[1]);
  return draw.call(this,img,...args);
 };
});
const [download]=await Promise.all([p.waitForEvent('download'),click('#pyShare')]);
assert.equal(await download.failure(),null);
const sheet=await p.evaluate(()=>window.sheet);
assert.equal((sheet.match(/<svg x=/g)||[]).length,4);
assert.doesNotMatch(sheet,/<\/svg>\s*<text[^>]+>\s*(links|rechts) /i);
await click('#pyStand');
for(const [width,height] of [[320,568],[375,667],[667,375],[1024,768]]){
 await p.setViewportSize({width,height});
 for(let i=0;i<8;i++){
  await p.selectOption('#psPattern',{index:i});
  if(i===4) await shot('altar'+width);
  assert.equal(await p.locator('#psCards .ps-keyboard').count(),4);
  assert.equal(await p.locator('#psCards article').count(),4);
  await checkCards('#psCards article');
  const size=await p.locator('#psPage').evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight]);
  assert.equal(size[0],size[1]);assert.equal(size[2],size[3]);
 }
}
await click('#psPad');
await p.waitForFunction(()=>window.peak?.()>0.001);
await p.locator('#psCards article').nth(2).click();
await p.selectOption('#psPattern',{index:5});
assert.equal(await p.locator('#psCards article').nth(2).getAttribute('aria-pressed'),'true');
await shot('intensitaet');
await click('#psPad');
await print('altar');
await click('#psClose');
assert.deepEqual(errors,[]);
} catch(e){console.error(e);process.exitCode=1}finally{await browser.close();server.close()}
});

const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const server=require('http').createServer((req,res)=>{
 const path=req.url.split('?')[0].slice(1)||'index.html';
 if(!/^(index.html|music.js|band.js|bass-theory.js|bass-data.js|bass-audio.js|practice.js|manifest.webmanifest|(?:icons|sounds|lazy)\/[\w.-]+)$/.test(path)||!fs.existsSync(path)){res.writeHead(404);res.end();return}
 res.setHeader('content-type',path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.js')?'application/javascript':'application/octet-stream');
 res.end(fs.readFileSync(path))
});
server.listen(0,'127.0.0.1',async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
const p=await browser.newPage({viewport:{width:375,height:667},serviceWorkers:'block'}), errors=[];
p.setDefaultTimeout(10000);p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
// Design-Prüfung 4: Rhythmus is a pill in Üben (J4), sections after the first are folded (J9)
const click=async sel=>{
 if(sel==='[data-view=rhythm]'&&!(await p.isVisible(sel))){await p.click('[data-view=practice]');return p.click('#prInst [data-inst=rhythm]');}
 const m=/^#prList \[data-go=(\w+)\]$/.exec(sel);
 if(m)await p.evaluate(g=>{let sec=null;for(const el of document.getElementById('prList').children){if(el.matches('.pr-sec'))sec=el;else if(el.dataset.go===g)break;}if(sec&&sec.classList.contains('closed'))sec.click();},m[1]);
 return p.click(sel);
};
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
// first start: one question; the answer opens the place to start, the guide then asks for the goal
await p.evaluate(()=>localStorage.setItem('app.startMode','last'));
await click('#gdBody [data-inst=piano]');await p.waitForSelector('#gdSheet',{state:'hidden'});await click('#gdOpen');
await click('#gdBody [data-inst=piano]');
await click('#gdBody [data-goal=church]');
await click('#gdBody [data-id=songs]');
await click('[data-view=practice]');
await click('#prList [data-go=strum]');
const shot=async name=>{if(process.env.PS_SHOTS)await p.screenshot({path:process.env.PS_SHOTS+'/'+name+'.png'})};
// Lernen keeps view, sound, hints and single chord changes behind „Mehr“
const more=async open=>{if(await p.isVisible('#psMore')!==open)await click('#psMoreBtn')};
// LERNPLAN B: keys and controls lie inside the usable area between header and tab bar, nothing covers a control
const layout=async label=>{
 const bad=await p.evaluate(()=>{
  const out=[], view=document.getElementById('viewStrum'), W=innerWidth;
  const top=document.querySelector('.apphead').getBoundingClientRect().bottom, bottom=document.querySelector('.tabs').getBoundingClientRect().top;
  if(view.scrollTop||document.scrollingElement.scrollTop)out.push('scrolled: view '+view.scrollTop+', page '+document.scrollingElement.scrollTop+', content '+view.scrollHeight+' in '+view.clientHeight);
  if(view.scrollHeight>view.clientHeight+1)out.push('needs scrolling '+view.scrollHeight+'>'+view.clientHeight);
  if(document.documentElement.scrollWidth>W)out.push('wider than the screen');
  const hint=document.getElementById('storeHint');
  if(hint&&hint.getBoundingClientRect().height)out.push('store hint on the practice screen');
  const box=sel=>{const el=document.querySelector(sel);if(!el)return out.push('missing '+sel),null;const r=el.getBoundingClientRect();
   if(!r.width||!r.height)out.push('hidden '+sel);
   if(r.top<top-1||r.bottom>bottom+1||r.left<-1||r.right>W+1)out.push('outside '+sel+' '+Math.round(r.top)+'–'+Math.round(r.bottom)+' of '+Math.round(top)+'–'+Math.round(bottom));
   return {el,r}};
  for(const sel of ['#stKeys','#stKeysSvg','#psPulse','#psCue'])box(sel);
  if(document.getElementById('stKeys').getBoundingClientRect().height<90)out.push('keys too small');
  const hit=document.querySelector('#stKeysSvg .hit');
  if(!hit)out.push('no key lit');else{const r=hit.getBoundingClientRect();if(r.top<top||r.bottom>bottom)out.push('lit key outside')}
  const buttons=['#stBack','#stOpen','#stChordBtn','#psStep','#psOpen','#psMoreBtn','#stMinus','#stPlus',
   ...[...document.querySelectorAll('#psHands button,#psPace button')].map(b=>'#'+b.parentElement.id+' [data-v="'+b.dataset.v+'"]')];
  for(const sel of buttons){const b=box(sel);if(!b)continue;
   if(b.r.height<44||b.r.width<44)out.push('touch target '+sel+' '+Math.round(b.r.width)+'×'+Math.round(b.r.height));
   const at=document.elementFromPoint(b.r.left+b.r.width/2,b.r.top+b.r.height/2);
   if(!at||!b.el.contains(at))out.push('covered '+sel+' by '+(at&&(at.id||at.className)))}
  return out;
 });
 assert.deepEqual(bad,[],label);
};
const storeHint=await p.evaluate(()=>!document.getElementById('storeHint').hidden);   // shown in this browser at all?
await p.reload();
await p.waitForSelector('#stKeysSvg');
assert.equal(await p.isVisible('#storeHint'),false);
await shot('start');
assert.equal(await p.textContent('#psMode [data-v=read]'),'Lernen');
assert.equal(await p.isVisible('#psScore'),false);
await more(true);
await click('#psFingers');assert.equal(await p.isVisible('#stHandsG .f'),false);
await click('#psFingers');
await more(false);
// four steps on every size without scrolling, keys and controls in view; a turn keeps chord, beat, hand and tempo
await click('#psPace [data-v=target]');await click('#psHands [data-v=l]');
assert.equal(await p.innerText('#stBpm'),'80','a hand choice leaves the tempo alone');
await click('#psHands [data-v=both]');
assert.equal(await p.locator('#psPace [data-v=target]').getAttribute('aria-checked'),'true');
for(const [width,height] of [[320,568],[375,667],[390,844],[667,375],[1024,768]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(170);
 for(let n=1;n<=4;n++){await click('#psStep');await layout(width+'×'+height+' step '+n)}
 await shot('lernen'+width);
}
await p.setViewportSize({width:375,height:667});await p.waitForTimeout(170);
await click('#psHands [data-v=r]');await click('#psStep');await click('#psStep');
const state=()=>p.evaluate(()=>[document.getElementById('psCue').textContent,document.getElementById('stBpm').textContent,
 document.querySelector('#psHands [aria-checked=true]').dataset.v,document.getElementById('stCName').textContent,
 [...document.querySelectorAll('#stKeysSvg rect.hit')].map(el=>el.dataset.m).join()]);
const before=await state();
await p.setViewportSize({width:667,height:375});await p.waitForTimeout(170);
assert.deepEqual(await state(),before,'turned to landscape');await layout('turned');
await p.setViewportSize({width:375,height:667});await p.waitForTimeout(170);
assert.deepEqual(await state(),before,'turned back');
// dark colours and a much larger text: nothing is covered, details may scroll, no control gets smaller
await p.emulateMedia({colorScheme:'dark'});await click('#psStep');await layout('dark');await shot('lernen-dunkel');
await p.emulateMedia({colorScheme:'light'});
// like the text zoom of a WebView: every font 1.3 times as large, the layout width stays
await p.evaluate(()=>{
 const els=[...document.querySelectorAll('#viewStrum *,.tabs *,.apphead *')].filter(el=>el instanceof HTMLElement);
 const sizes=els.map(el=>parseFloat(getComputedStyle(el).fontSize)*1.3);
 els.forEach((el,i)=>{el.dataset.fs=el.style.fontSize;el.style.fontSize=sizes[i]+'px'});
});
await p.waitForTimeout(170);
await click('#psStep');await click('#psHands [data-v=l]');await click('#psHands [data-v=both]');await click('#psOpen');await click('#psOpen');
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('viewStrum').scrollWidth<=document.getElementById('viewStrum').clientWidth+1),'large text: no sideways scrolling');
assert.ok(await p.evaluate(()=>parseFloat(getComputedStyle(document.getElementById('psStep')).fontSize)>=14*1.3),'large text: the font is not reduced');
assert.ok(await p.evaluate(()=>document.getElementById('stKeys').getBoundingClientRect().height>=90),'large text: the keys keep their height');
await shot('lernen-gross');
await p.evaluate(()=>{for(const el of document.querySelectorAll('[data-fs]')){el.style.fontSize=el.dataset.fs;delete el.dataset.fs}});await p.waitForTimeout(170);
await click('#psPace [data-v=slow]');
assert.equal(await p.innerText('#stBpm'),'52');
await click('#psStep');await layout('after large text');
await click('#psHands [data-v=both]');   // a hand choice starts the pattern again at the first beat
assert.ok(await p.isVisible('#stKeysSvg'));
await click('#psStep');
assert.ok(await p.locator('#stKeysSvg .hit').count()>0);
await p.waitForFunction(()=>window.peak?.()>0.001);
await shot('step');
assert.match(await p.innerText('#psCue'), /Takt 1/);
await click('#psStep');
assert.match(await p.innerText('#psCue'), /Takt 2/);
assert.equal(await p.isVisible('#stPlay'),false);
// Spielen plays here: keys, hands and grid stay, the column moves, and it sounds.
assert.equal(await p.innerText('#psOpen'),'Vorspielen');
await click('#psOpen');
await p.waitForSelector('#psPulse .now');
await p.waitForFunction(()=>window.peak?.()>0.01);
assert.equal(await p.locator('#psDesk[open]').count(),0);
assert.ok(await p.isVisible('#stKeysSvg'));assert.ok(await p.isVisible('#psPulse'));
assert.ok(await p.isVisible('#psTempo .st-tempo'));assert.ok(await p.isVisible('#psHands'));assert.ok(await p.isVisible('#psPace'));
assert.equal(await p.isVisible('#stLearn'),false);
for(const id of ['stTGuitar','stTClick','stTCount','stTRamp'])assert.equal(await p.locator('#psMore #psCtl #'+id).count(),1,id);
assert.match(await p.innerText('#psCue'),/Takt \d+ · /);
assert.equal(await p.innerText('#psOpen'),'Stopp');
assert.equal(await p.locator('#psOpen.going use').getAttribute('href'),'#i-stop');
await shot('spielen');
await click('#psOpen');
assert.equal(await p.innerText('#psOpen'),'Vorspielen');
assert.equal(await p.locator('#psPulse .now').count(),0);
await click('#stOpen');
assert.equal(await p.locator('#stList .st-item').count(),14);
await click('#stList .ps-scope');
assert.equal(await p.locator('#stList .st-item').count(),36);
await p.evaluate(()=>{
 for(let i=0;i<36;i++){
  document.querySelectorAll('#stList .st-item')[i].click();
  document.querySelector('#psStep').click();
  if(!document.querySelector('#stKeys .hit') || document.querySelector('#psScore').textContent.includes('undefined')) throw Error('Pattern '+i);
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
await more(true);await click('#psDetails summary');await p.locator('#psScore .ps-repeat').nth(1).click();
assert.equal(await p.isVisible('#psMore'),false);
assert.match(await p.innerText('#psCue'),/^Gadd9 · Takt 1/);
assert.deepEqual(await keysOn('hit'),[43,59,62,67]);
await click('#psStep');
assert.match(await p.innerText('#psCue'),/2 \+ · Links halten$/);
assert.deepEqual(await keysOn('held'),[43]);
assert.deepEqual(await keysOn('hit'),[43,69]);
await shot('glockenton');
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
await more(true);await click('#psDetails summary');await p.locator('#psScore .ps-repeat').last().click();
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
await choosePiano('Lobpreis · offene Quinte');
await click('#psHands [data-v=l]');
assert.equal(await p.locator('#psPulse .ps-right').count(),0);
await click('#psHands [data-v=both]');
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
const print=async name=>{
 const pdf=await p.pdf({format:'A4',margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});
 assert.ok(pdf.length>9000);
 if(process.env.PS_SHOTS)fs.writeFileSync(process.env.PS_SHOTS+'/'+name+'.pdf',pdf);
};
await p.setViewportSize({width:1024,height:768});
await p.waitForTimeout(300);
await shot('tablet');
await shot('side');
assert.ok(await p.isVisible('#stSide'));
await p.setViewportSize({width:375,height:667});
await more(true);await click('#psMode [data-v=listen]');
assert.equal(await p.locator('#psCtl > *').count(),0);assert.equal(await p.locator('#psTop > *').count(),0);
assert.ok(await p.isVisible('#storeHint')===storeHint,'the store hint only rests on the Lernen screen');assert.ok(await p.isVisible('#stLearn'));assert.ok(await p.isVisible('#stPlay'));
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

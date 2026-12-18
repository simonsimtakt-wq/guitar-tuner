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
 await p.click(sel);
 // Rhythmus, Cajon, E-Gitarre and Improvisieren load on first open (lazy/*.js)
 if(m&&['rhythm','cajon','egit','impro'].includes(m[1]))await p.waitForSelector(`html[data-lz~=${m[1]}]`,{state:'attached'});
};
try{
await p.addInitScript(()=>{
 // Previous versions could save Altar Call while playing guitar.
 if (!localStorage.getItem('pray.prefs')) localStorage.setItem('pray.prefs',JSON.stringify({prog:'altar',volume:63}));
 window.samples=0;
 const start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){
  window.samples++;
  if(window.listenForClicks) window.listenForClicks(this.context,args[0]);
  return start.apply(this,args)
 };
 // Simulate fingers on the actual pads, relative to the scheduled audio clock.
 window.followClicks=(kind)=>{
  let clicks=0;
  window.listenForClicks=(clock,t)=>{
   const at=(time,selector)=>setTimeout(()=>{
    document.querySelector(selector).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
   },1000*(time-clock.currentTime+Math.min(.25,clock.outputLatency||clock.baseLatency||.02)+.012));
   if(kind==='measure'){
    if(++clicks>4) at(t+.095,'#rhMeasurePad');
    if(clicks===12) window.listenForClicks=null;
   } else {
    window.listenForClicks=null;
    const beat=60/Number(document.querySelector('#cjBpm').textContent);
    for(let i=2;i<6;i++) at(t+i*beat,kind==='miss'||i%2===0?'#cjPads [data-k=B]':'#cjPads [data-k=S]');
   }
  };
 };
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
 navigator.mediaDevices.getUserMedia=async()=>{await new Promise(r=>setTimeout(r,700));const ac=new AudioContext();return window.micStream=ac.createMediaStreamDestination().stream};
});
await p.goto('http://127.0.0.1:'+server.address().port+'/');
// first start: one question; the answer opens the place to start, the guide then asks for the goal
await p.evaluate(()=>localStorage.setItem('app.startMode','last'));
await click('#gdBody [data-inst=guitar]');await p.waitForSelector('#gdSheet',{state:'hidden'});await click('#gdOpen');
await click('#gdBody [data-inst=guitar]');await click('#gdBody [data-goal=church]');await click('#gdBody [data-id=songs]');
await click('[data-view=rhythm]');await click('#prList [data-go=rhythm]');
assert.equal(await p.locator('.rh-card').count(),20);
await click('#rhSyls [data-syl=count]');await p.locator('.rh-card').first().click();
for (const mode of ['blocks','bars']){
 await click('#rhMode [data-m='+mode+']');await click('#rhFaster');await click('#rhStart');
 await p.waitForSelector('#rhStart.on');await p.keyboard.press('Space');
 assert.equal(await p.isVisible('#rhStart.on'),true);await click('#rhPad');await click('#rhStart');
 console.log(mode,await p.innerText('#rhBpm'));
}
await click('#rhAdjust summary');
assert.equal(await p.isVisible('#rhMeasurePad'),false);
await p.evaluate(()=>window.followClicks('measure'));await click('#rhMeasure');
await p.waitForFunction(()=>document.querySelector('#rhResult').textContent.includes('übernommen'),null,{timeout:13000});
const measured=await p.evaluate(()=>JSON.parse(localStorage.getItem('rhythm.device')).ms);
assert.ok(measured>=70&&measured<=125,'95 ms simulated offset measured as '+measured);
await click('#rhReset');assert.equal(await p.innerText('#rhMs'),'0 ms');
await p.locator('#rhOffset').focus();await p.keyboard.press('ArrowLeft');
assert.equal(await p.innerText('#rhMs'),'-1 ms');
await click('#rhMeasure');await p.waitForSelector('#rhMeasurePad');
await click('#prRhythm [data-back]');await click('#prList [data-go=cajon]');
console.log('latency',measured,'ms, reset and manual adjustment OK');
await click('#cjCards [data-k=S]');await click('#cjViews [data-v=player]');await click('#cjMode [data-m=grooves]');
assert.equal(await p.evaluate(()=>{let n=0;for(let i=0;i<5;i++){document.querySelectorAll('#cjLvls button')[i].click();n+=document.querySelectorAll('#cjList button').length}return n}),17);
await click('#cjSteps [data-s="3"]');await click('#cjTPlay');await click('#cjStart');await p.waitForSelector('#cjStart.on');
await click('#cjPads [data-k=B]');await p.keyboard.press('j');await click('#cjStart');
assert.equal(await p.evaluate(()=>window.micStream?.active),undefined);
await click('#cjList [data-g=six8]');await click('#cjSteps [data-s="3"]');
assert.deepEqual(await p.locator('#cjRow small').allTextContents(),['1','2','3','4','5','6']);
async function playTwoBars(kind,button){
 await p.evaluate(k=>window.followClicks(k),kind);
 await click(button);await p.waitForSelector('#cjStart.on');
}
await playTwoBars('miss','#cjStart');
await p.waitForSelector('#cjDrills button');
assert.match(await p.innerText('#cjTip'),/4 · Slap links/);
assert.equal(await p.locator('#cjRow .focus').getAttribute('data-i'),'3');
await click('#cjStart');
await click('#cjList [data-g=blues]');
assert.equal(await p.locator('#cjRow .focus').count(),0);
await playTwoBars('good','#cjDrills button');
assert.equal(await p.innerText('#cjBpm'),'42');
await p.waitForFunction(()=>document.querySelector('#cjHint').textContent.includes('Bereit fürs Zieltempo'),null,{timeout:13000});
assert.equal(await p.locator('#cjSteps .ok').count(),0);
await playTwoBars('good','#cjDrills button');
assert.equal(await p.innerText('#cjBpm'),'52');
await p.waitForSelector('#cjSteps .ok');
assert.equal(await p.locator('#cjDrills button').count(),0);
await click('#cjStart');
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('cajon.prefs')).done.six8),4);
console.log('6/8 coach, 42 BPM repeat, 52 BPM return and completion OK');
await click('#cjTMic');await p.evaluate(()=>document.querySelector('#prCajon [data-back]').click());await p.waitForTimeout(1000);
assert.equal(await p.evaluate(()=>window.micStream?.active),false);
await click('#themeOpen');
const [file]=await Promise.all([p.waitForEvent('download'),click('#appBackup')]);
const data=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
assert.equal(JSON.parse(data.keys['rhythm.prefs']).bpm,78);
assert.equal(data.keys['rhythm.device'],undefined);
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('rhythm.device')).ms),-1);
assert.equal(JSON.parse(data.keys['cajon.prefs']).step,3);
console.log('Cajon, rhythm and backup OK');
await click('#themeClose');await click('[data-view=practice]');
const openPrayer=async inst=>{
 await click('#prInst [data-inst='+inst+']');
 await click('#prList [data-go=pray]');
};
const closePrayer=()=>click('#prPray [data-back]');
const checkGuitar=async()=>{
 assert.equal(await p.isVisible('#pyQuick'),false);
 assert.equal(await p.locator('#pyProgs [data-p=altar],#pyChips [data-p=altar]').count(),0);
 assert.equal(await p.isVisible('#pySheet.gtr'),true);
};
await openPrayer('guitar');
await checkGuitar();
assert.equal(await p.innerText('#pyProgName'),'Lobpreis-Schleife');
assert.equal(await p.inputValue('#pyVolume'),'63');
await click('#pyProgBtn');await click('#pyProgs [data-p=wiegen]');
await click('#pyStart');await p.waitForSelector('#pyStart.on');
await p.waitForFunction(()=>window.peak?.()>0.001);
await click('#pyStart');await closePrayer();
await openPrayer('piano');
assert.equal(await p.innerText('#pyProgName'),'Altar Call');
await click('#pyProgBtn');await click('#pyProgs [data-p=altar]');
assert.equal(await p.textContent('#pyBpm'),'56');
await click('#pyProgBtn');await click('#pyProgs [data-p=schleife]');
await click('#pyOptBtn');await click('#pyFaster');await click('#pyOptBtn');await click('#pyAltar');
assert.equal(await p.innerText('#pyProgName'),'Altar Call');
assert.equal(await p.textContent('#pyBpm'),'56');
for(const [width,height] of [[320,568],[375,667],[667,375],[1024,768]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(360);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
 assert.equal(await p.locator('#pySheet [data-i]').count(),4);
}
await p.setViewportSize({width:375,height:667});
await click('#pyPadBtn');
await p.waitForFunction(()=>window.peak?.()>0.001);
const before=await p.evaluate(()=>window.samples);
await click('#pySheet [data-i="2"]');
await p.waitForSelector('#pySheet [data-i="2"].cur');
assert.match(await p.innerText('#pyNow'),/Nur das Pad/);
assert.equal(await p.evaluate(()=>window.samples),before);
await click('#pyStart');await p.waitForSelector('#pyStart.on');
await p.waitForFunction(()=>window.peak?.()>0.001);
await click('#pyHold');await click('#pySheet [data-i="2"]');
await p.waitForSelector('#pySheet [data-i="2"].cur');
console.log('chord',await p.innerText('#pyNow'));
await p.locator('#pyVolume').fill('37');
await click('#pyFade');await p.waitForTimeout(900);await click('#pyFade');
assert.equal(await p.isEnabled('#pyVolume'),true);
await p.waitForTimeout(7900);
assert.ok(await p.isVisible('#pySheet [data-i="2"].cur'));
await click('#pyHold');await click('#pyFade');
await p.waitForSelector('#pyStart.on',{state:'hidden',timeout:8500});
assert.equal(await p.getAttribute('#pyPadBtn','aria-pressed'),'false');
await p.waitForFunction(()=>window.peak()<0.0001);
console.log('hold, fade, undo and stop OK');
await closePrayer();
await openPrayer('guitar');
await checkGuitar();
assert.equal(await p.innerText('#pyProgName'),'Zwei Akkorde wiegen');
await closePrayer();await openPrayer('piano');
assert.equal(await p.innerText('#pyProgName'),'Altar Call');
await click('#pyStart');await p.waitForSelector('#pyStart.on');await click('#pySheet [data-i="1"]');
await p.waitForSelector('#pySheet [data-i="1"].cur');
await p.waitForFunction(()=>window.peak()>0.001);
await click('#pyStart');await click('#pyMode [data-m=mod]');
await click('#pyStart');await p.waitForSelector('#pyStart.on');assert.equal(await p.isVisible('#pyHold'),false);await click('#pyStart');
await p.reload();await click('#prList [data-go=pray]');
assert.equal(await p.inputValue('#pyVolume'),'37');
assert.deepEqual(errors,[]);
console.log('piano, modulation and saved volume OK');
} catch(e){console.error(e.message);process.exitCode=1}finally{await browser.close();server.close()}
});

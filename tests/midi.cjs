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
try {
for(const native of [false,true]){
 await p.addInitScript(native=>{
   const port=Object.assign(new EventTarget(),{name:'Test',id:'keys',state:'connected',type:'input'});
   const access=Object.assign(new EventTarget(),{inputs:new Map([[port.id,port]])});
   navigator.requestMIDIAccess=async()=>access;
   const handlers={};
   if(native)window.Capacitor={isNativePlatform:()=>true,nativeCallback:(_,method,opt,f)=>handlers[opt.eventName]=f,
    nativePromise:async()=>({devices:[{id:'keys',name:'Test'}]})};
   window.pauseAudio=()=>handlers.pause({route:true});
   window.send=data=>native?handlers.packet({id:'keys',data,age:1}):port.dispatchEvent(Object.assign(new Event('midimessage'),{data}));
   window.unplug=()=>{port.state='disconnected';access.inputs.clear();if(native)handlers.devices({devices:[]});else access.dispatchEvent(new Event('statechange'))};
 },native);
 await p.goto('http://127.0.0.1:'+server.address().port+'/');
 await p.evaluate(()=>{for(const s of ['#gdBody [data-inst=piano]','#storeHintX','#themeOpen','#midiBtn'])document.querySelector(s)?.click()});
 await p.waitForFunction(()=>midiTxt.textContent.includes('Test'));
 const check=async(data,n)=>{const actual=await p.evaluate(d=>{send(d);return new Set([...document.querySelectorAll('#pnKb .down')].map(k=>k.offsetLeft)).size},data);assert.equal(actual,n,String(data))};
 await check([144,60,95],1);assert.match(await p.locator('#pnKb .down .nm').first().textContent(),/C4/);
 await check([144,60,100],1);await check([144,60,0],0);
 await check([144,60,85,64,100,67,90],3);
 // under the pedal the keys come up at once, the sound rings on (shown apart as .ring); lifting the pedal ends it
 await check([176,64,127,128,60,0,64,0,67,0],0);
 assert.equal(await p.locator('#pnKb .ring').evaluateAll(els=>new Set(els.map(k=>k.offsetLeft)).size),3,'pedal tails shown apart from the keys');
 await check([176,64,0],0);
 assert.equal(await p.locator('#pnKb .ring').count(),0,'pedal up: no tail left');await check([144,60,80,145,60,80,128,60,0],1);
 if(native){
   await p.evaluate(()=>pauseAudio());
   assert.equal(await p.locator('#pnKb .down').count(),0);
   await check([144,60,90],1);
 }
 await p.evaluate(()=>unplug());assert.equal(await p.locator('#pnKb .down').count(),0);
 await check([144,60,100],0);
 await p.evaluate(()=>{
   localStorage.clear();
   localStorage.setItem('app.startMode','last');
   localStorage.setItem('guide', JSON.stringify({done:1,inst:'piano',goal:'learn',seen:[]}));
   localStorage.setItem('app.view','practice');
   localStorage.setItem('practice.filter','piano');
   localStorage.setItem('practice.prefs',JSON.stringify({inst:'piano'}));
 });
 await p.reload();
 await p.evaluate(()=>{midiBtn.click();document.querySelector('#prList [data-go=coach]').click()});
 await p.waitForFunction(()=>midiTxt.textContent.includes('Test'));
 await p.locator('#coachLesson .ls-go').first().evaluate(b=>b.click());
 await p.waitForSelector('#lsTitle');
 const play=async data=>p.evaluate(d=>{send(d);return [stCName.textContent,psCue.textContent]},data);
 assert.equal((await play([144,62,90]))[0],'D');
 assert.equal((await play([128,62,0,144,50,90]))[0],'G');
 await play([128,50,0]);
 await p.evaluate(()=>lsNext.click());
 assert.equal((await play([144,62,80,69,80]))[0],'D');
 assert.match((await play([144,54,80]))[1],/loslassen/);
 assert.equal((await play([128,54,0,144,66,80]))[0],'G');
 assert.equal((await play([128,66,0,69,0,144,67,80,71,80]))[0],'D');
 if(native){
   await p.evaluate(()=>pauseAudio());
   assert.equal(await p.getAttribute('#lsTime','aria-pressed'),'true');
 }
 await p.evaluate(()=>localStorage.setItem('app.view','practice'));
 await p.reload();
 await p.evaluate(()=>{
   midiBtn.click();
   navigator.mediaDevices.getUserMedia=async()=>{window.micRequested=true;throw Error('mic')};
   document.querySelector('#prList [data-go=play]').click();
 });
 await p.waitForFunction(()=>midiTxt.textContent.includes('Test'));
 await p.evaluate(()=>{if(prTWait.getAttribute('aria-pressed')!=='true')prTWait.click();prStart.click()});
 await p.waitForSelector('#prStart.on');
 assert.equal(await p.evaluate(()=>!!window.micRequested),false);
 assert.equal(await p.textContent('#prNowName'),'G');
 await play([144,59,80,62,80]);
 assert.match(await p.textContent('#prNowMark'),/fehlt/);
 await play([144,67,80]);
 await p.waitForFunction(()=>prNowName.textContent==='D');
 await p.evaluate(()=>unplug());
 assert.equal(await p.locator('#prStart.on').count(),0);
 await p.evaluate(()=>localStorage.clear());
}
assert.deepEqual(errors,[]);console.log('MIDI web + native OK');
} catch(e){console.error(e);process.exitCode=1}finally{await browser.close();server.close()}
});

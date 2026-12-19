// iPhone/iPad: silent <audio> anchor keeps sound on with the silent switch and the metronome in the background;
// the native "pause" event from going to the background must not stop the metronome (calls still do).
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const server=require('http').createServer((req,res)=>{
 const path=req.url.split('?')[0].slice(1)||'index.html';
 if(!/^(index.html|music.js|band.js|bass-theory.js|bass-data.js|bass-audio.js|practice.js|manifest.webmanifest|(?:icons|sounds|lazy)\/[\w.-]+)$/.test(path)||!fs.existsSync(path)){res.writeHead(404);res.end();return}
 res.setHeader('content-type',path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.js')?'application/javascript':'application/octet-stream');
 res.end(fs.readFileSync(path))
});
server.listen(0,'127.0.0.1',async()=>{
const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
let failed=false;
try {
 for(const native of [false,true]){
  const p=await browser.newPage({viewport:{width:375,height:667},serviceWorkers:'block'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(native=>{
   Object.defineProperty(Navigator.prototype,'platform',{get:()=>'iPhone'});
   let hidden=false;
   Object.defineProperty(Document.prototype,'hidden',{get:()=>hidden});
   Object.defineProperty(Document.prototype,'visibilityState',{get:()=>hidden?'hidden':'visible'});
   window.setHidden=h=>{hidden=h;document.dispatchEvent(new Event('visibilitychange'))};
   const handlers={};
   if(native)window.Capacitor={isNativePlatform:()=>true,nativeCallback:(_,m,opt,f)=>handlers[opt.eventName]=f,nativePromise:async()=>({devices:[]})};
   window.nativePause=d=>handlers.pause&&handlers.pause(d);
   window.anchors=[];
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO'&&/^blob:/.test(this.src)&&!anchors.includes(this))anchors.push(this);return play.call(this)};
   window.anchorOn=()=>anchors.some(a=>!a.paused);
   window.mOn=()=>document.querySelector('#playBtn span').textContent==='Stopp';
   // WebKit on iOS: navigator.audioSession, and recording only works in play-and-record
   const as={type:'auto'};navigator.audioSession=as;window.sessionLog=[];
   navigator.mediaDevices.getUserMedia=async()=>{
    sessionLog.push(as.type);
    if(as.type!=='play-and-record')throw new DOMException('AudioSession category is not compatible with audio capture.','InvalidStateError');
    const c=new AudioContext(),o=c.createOscillator(),d=c.createMediaStreamDestination();o.connect(d);o.start();return d.stream};
  },native);
  await p.goto('http://127.0.0.1:'+server.address().port+'/');
  await p.waitForTimeout(800);
  await p.evaluate(()=>{for(const s of ['#gdBody [data-inst=guitar]','#storeHintX'])document.querySelector(s)?.click()});
  await p.evaluate(()=>{document.querySelector('[data-view=metro]').click();document.getElementById('playBtn').click()});
  await p.waitForFunction(()=>anchorOn()&&mOn());
  await p.evaluate(()=>document.getElementById('playBtn').click());
  await p.waitForFunction(()=>!mOn());
  // hidden without metronome: anchor stops
  await p.evaluate(()=>setHidden(true));
  assert.equal(await p.evaluate(()=>anchorOn()),false,'anchor pauses in background');
  await p.evaluate(()=>setHidden(false));
  await p.evaluate(()=>document.getElementById('playBtn').click());
  await p.waitForFunction(()=>anchorOn()&&mOn());
  if(native){
   // didEnterBackground arrives before the page is hidden
   await p.evaluate(()=>nativePause({route:false,background:true}));
   assert.equal(await p.evaluate(()=>mOn()),true,'native background keeps metronome');
  }
  await p.evaluate(()=>setHidden(true));
  assert.equal(await p.evaluate(()=>mOn()&&anchorOn()),true,'metronome + anchor keep running hidden');
  if(native){
   await p.evaluate(()=>nativePause({route:false}));   // phone call while locked
   assert.equal(await p.evaluate(()=>mOn()),true,'hidden: call interruption counts as background');
   await p.evaluate(()=>setHidden(false));
   await p.evaluate(()=>nativePause({route:false}));   // call in the foreground stops it
   assert.equal(await p.evaluate(()=>mOn()),false,'foreground interruption stops metronome');
  } else {
   await p.evaluate(()=>document.getElementById('playBtn').click());
   assert.equal(await p.evaluate(()=>anchorOn()),false,'anchor stops when metronome stops in background');
  }
  // microphone (tuner): opens in play-and-record; a reference tone while listening keeps it there
  await p.evaluate(()=>{ if(mOn()) document.getElementById('playBtn').click(); });
  await p.evaluate(()=>setHidden(false));
  await p.evaluate(()=>document.querySelector('[data-view=tuner]').click());
  await p.evaluate(()=>{const b=document.getElementById('gateBtn');if(b&&b.offsetParent)b.click()});
  await p.waitForFunction(()=>sessionLog.length>0);
  await p.waitForTimeout(500);
  assert.deepEqual(await p.evaluate(()=>sessionLog),['play-and-record'],'getUserMedia runs in play-and-record');
  assert.equal(await p.evaluate(()=>document.getElementById('hint').textContent.includes('startet nicht')),false,'no mic error');
  await p.evaluate(()=>document.querySelector('#refs button')?.click());
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>navigator.audioSession.type),'play-and-record','reference tone keeps recording session');
  assert.equal(await p.evaluate(()=>anchorOn()),false,'no anchor while the mic listens');
  assert.deepEqual(errors,[]);
  console.log((native?'native':'web')+': ok');
  await p.close();
 }
} catch(e){failed=true;console.error(e)}
await browser.close();server.close();process.exit(failed?1:0);
});

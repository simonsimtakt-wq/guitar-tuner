// Actual AudioWorklet stereo output on first use and offline. Run from repository root.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const requests=[];
const server=require('node:http').createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(!/^(?:[\w.-]+\.(?:html|js|webmanifest)|(?:icons|sounds|sounds\/grand|lazy)\/[\w.-]+)$/.test(path)||!fs.existsSync(path)){
    res.writeHead(404);res.end();return;
  }
  if(path.startsWith('sounds/grand/')) requests.push(path);
  res.setHeader('content-type',path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.js')?'application/javascript':path.endsWith('.mp3')?'audio/mpeg':'application/octet-stream');
  res.end(fs.readFileSync(path));
});
server.listen(0,'127.0.0.1',async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const p=await browser.newPage(),errors=[];
    p.setDefaultTimeout(12000);p.on("pageerror",e=>console.error(e.message));p.on("requestfailed",r=>console.error(r.url(),r.failure()));
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(destination,...args){
        if(this instanceof AudioWorkletNode){
          window.tap=this.context.createAnalyser();
          connect.call(this,tap);
        }
        return connect.call(this,destination,...args);
      };
      const input=Object.assign(new EventTarget(),{name:'Grand',id:'keys',state:'connected'});
      navigator.requestMIDIAccess=async()=>Object.assign(new EventTarget(),{inputs:new Map([['keys',input]])});
      window.press=v=>input.dispatchEvent(Object.assign(new Event('midimessage'),{data:[144,60,v]}));
    });
    await p.goto('http://127.0.0.1:'+server.address().port+'/');
    await p.waitForFunction(()=>navigator.serviceWorker.controller);
    assert.deepEqual(requests,[],'no grand during startup or service worker installation');
    await p.click('#gdBody [data-inst=piano]');
    for(let i=0;i<2;i++){
      await p.waitForFunction(()=>document.documentElement.dataset.pianoEngine==='physical');
      await p.evaluate(()=>{midiBtn.click();midiSound.checked=true});
      await p.waitForFunction(()=>midiTxt.textContent.includes('Grand'));
      await p.evaluate(()=>press(85));
      await p.waitForFunction(()=>window.tap);
      const peak=await p.evaluate(async()=>{
        const a=new Float32Array(tap.fftSize);let peak=0;
        for(let i=0;i<15;i++){
          await new Promise(r=>setTimeout(r,25));
          tap.getFloatTimeDomainData(a);
          peak=Math.max(peak,...a.map(Math.abs));
        }
        return peak;
      });
      console.log(i?'offline':'online',peak);
      assert.ok(peak>.001 && peak<1);
      assert.ok(!requests.some(r=>r.endsWith('.mp3')));
      if(!i){
        await p.evaluate(()=>localStorage.setItem('app.startMode','last'));
        await p.context().setOffline(true);await p.reload();
      }
    }
    assert.deepEqual(errors,[]);
  }catch(e){console.error(e,requests);process.exitCode=1}
  finally{await browser.close();server.close()}
});

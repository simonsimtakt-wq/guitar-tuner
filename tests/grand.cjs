// Real MP3 decode, velocity switching, first use and cached use. Run from repository root.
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
      window.Worker=undefined; // exercise the sample fallback
      const input=Object.assign(new EventTarget(),{name:'Grand',id:'keys',state:'connected'});
      navigator.requestMIDIAccess=async()=>Object.assign(new EventTarget(),{inputs:new Map([['keys',input]])});
      window.press=v=>input.dispatchEvent(Object.assign(new Event('midimessage'),{data:[144,60,v]}));
      const decode=OfflineAudioContext.prototype.decodeAudioData;
      window.layers=[];
      OfflineAudioContext.prototype.decodeAudioData=function(bytes,...args){
        const size=bytes.byteLength,result=decode.call(this,bytes,...args);
        if(size>1000000 && this.sampleRate===24000)result.then(b=>layers.push(b));
        if(size>1000000 && this.sampleRate!==24000)result.then(b=>{window.hallReady=b.numberOfChannels===4});
        return result;
      };
      const start=AudioBufferSourceNode.prototype.start;
      window.notes=[];
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(destination,...args){
        if(destination instanceof ConvolverNode) window.roomActive=destination.buffer?.numberOfChannels===4 && destination.buffer.sampleRate===this.context.sampleRate;
        if(this instanceof AudioBufferSourceNode && destination instanceof GainNode)this.testGain=destination;
        return connect.call(this,destination,...args);
      };
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.buffer?.duration>100)notes.push([layers.indexOf(this.buffer),...args,this.testGain.gain.value]);
        return start.apply(this,args);
      };
    });
    await p.goto('http://127.0.0.1:'+server.address().port+'/');
    await p.waitForFunction(()=>navigator.serviceWorker.controller);
    assert.deepEqual(requests,[],'no grand during startup or service worker installation');
    await p.click('#gdBody [data-inst=piano]');
    for(let i=0;i<2;i++){
      await p.waitForFunction(()=>layers.length===3 && window.hallReady);
      await p.evaluate(()=>{midiBtn.click();midiSound.checked=true});
      await p.waitForFunction(()=>midiTxt.textContent.includes('Grand'));
      const played=await p.evaluate(()=>{for(const v of [30,70,110])press(v);return notes});
      assert.equal(new Set(played.map(n=>n[0])).size,3);
      assert.ok(played.every(([layer,t,offset,duration])=>layer>=0&&offset>0&&duration>1));
      const levels=await p.evaluate(()=>notes.map(([layer,t,offset,duration,gain])=>{
        const buf=layers[layer],a=buf.getChannelData(0),start=Math.round(offset*buf.sampleRate);
        const rms=a.slice(start,start+12000).reduce((sum,x)=>sum+x*x,0)/12000;
        return Math.sqrt(rms)*gain;
      }));
      assert.ok(levels[0]>0 && levels[0]<levels[1] && levels[1]<levels[2],String(levels));
      assert.equal(await p.evaluate(()=>window.roomActive),true);
      assert.equal(requests.length,5);
      console.log(i?'offline':'online',played);
      if(!i){
        await p.evaluate(()=>localStorage.setItem('app.startMode','last'));
        await p.context().setOffline(true);await p.reload();
      }
    }
    assert.deepEqual(errors,[]);
  }catch(e){console.error(e,requests);process.exitCode=1}
  finally{await browser.close();server.close()}
});

// Run from the repository root with Playwright and Chrome. Only localhost is used.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
// every "Neu in dieser Version" entry counts as seen, so the news card never covers the page
const NEWS = [...fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8').matchAll(/\{ id:'(20\d\d-[\w-]+)'/g)].map((m) => m[1]);
const http = require('node:http');
const startLive = require('./live-helper.cjs');
let live;
const server = http.createServer(async (req,res) => {
  const path = new URL(req.url,'http://localhost').pathname.slice(1) || 'index.html';
  if (!/^(index.html|music.js|practice.js|band.js|bass-theory.js|bass-data.js|bass-audio.js|manifest.webmanifest|(?:icons|sounds|lazy)\/[\w.-]+)$/.test(path) || !fs.existsSync(path)) {
    res.writeHead(404); res.end(); return;
  }
  res.setHeader('content-type',path.endsWith('.js')?'application/javascript':path.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream');
  if (path==='index.html') return res.end(fs.readFileSync(path,'utf8').replace(/const LIVE_ORIGIN = '[^']*';/,'const LIVE_ORIGIN = '+JSON.stringify(live.base)+';'));
  res.end(fs.readFileSync(path));
});
server.listen(0,'127.0.0.1',async () => {
  const url = 'http://127.0.0.1:' + server.address().port;
  const errors = [];
  let browser;
  try {
    live = await startLive(url);
    browser = await chromium.launch({ channel:'chrome', headless:true });
    async function client() {
      const p = await browser.newPage({serviceWorkers:'block', viewport:{width:375,height:667}});
      await p.route('**/*', route => [url,live.base].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort());
      p.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
      p.setDefaultTimeout(5000);
      await p.addInitScript(() => {
        // Feed Web Audio through a stream, exercising the real analyser and recognition logic.
        navigator.mediaDevices.getUserMedia = async () => {
          const ac = new AudioContext();
          await ac.resume();
          const dest = ac.createMediaStreamDestination();
          let sources = [];
          window.playNotes = notes => {
            sources.forEach(s => s.stop());
            sources = notes.map(m => {
              const osc = ac.createOscillator(), gain = ac.createGain();
              osc.setPeriodicWave(ac.createPeriodicWave(new Float32Array(7),Float32Array.from([0,1,.48,.3,.2,.1,.06])));
              osc.frequency.value = 440 * 2 ** ((m-69)/12);
              gain.gain.value = 0.1;
              osc.connect(gain); gain.connect(dest); osc.start();
              return osc;
            });
          };
          window.fakeStream = dest.stream;
          return dest.stream;
        };
      });
      return p;
    }
    const home = await client();
    await home.goto(url);
    await home.evaluate((news)=>{
      localStorage.setItem('guide',JSON.stringify({done:1,inst:'guitar',goal:'church'}));
      localStorage.setItem('mw.tour',JSON.stringify({done:1,news}));
      localStorage.setItem('app.startMode','home');
      localStorage.setItem('app.lastSong','deleted');
      localStorage.setItem('app.tabsHidden','["songs","piano"]');
      localStorage.setItem('app.view','practice');
    },NEWS);
    await home.reload();
    await home.waitForSelector('#gdBody [data-id=songs]');
    assert.equal(await home.locator('[data-gd=resume]').count(),0);
    assert.equal(await home.locator('#gdBody .gd-tile').count(),4);
    await home.click('#gdBody [data-id=songs]');
    await home.waitForSelector('#sbListPane');
    assert.equal(await home.isVisible('[data-view=songs]'),false);
    await home.click('#gdOpen');
    await home.click('#gdBody [data-gd=restart]');
    await home.click('#gdBody [data-inst=voice]');
    await home.click('#gdBody [data-goal=train]');
    assert.equal(await home.innerText('#gdTitle'),'Mein Start');
    await home.click('#gdBody [data-id="pr:coach"]');
    assert.equal(await home.locator('#coachLessons input').count(),4);
    await home.keyboard.press('Escape');
    await home.waitForFunction(()=>!history.state?.mwBack);
    await home.reload();
    await home.waitForSelector('#gdSheet');
    await home.goBack();
    await home.waitForSelector('#gdSheet',{state:'hidden'});
    await home.goto(url+'/?demo');
    assert.equal(await home.isVisible('#gdSheet'),false);
    await home.close();
    console.log('Home, deleted song, hidden tab, voice profile, back and demo OK');
    const p = await client();
    await p.goto(url);
    // First start: one question, without the microphone question; the introduction is a link
    await p.waitForSelector('#gdSheet:not([hidden])');
    assert.equal(await p.isVisible('#mwTour'),false);
    assert.equal(await p.innerText('#gdTitle'),'Willkommen');
    assert.equal(await p.isVisible('#guideBook'),false);
    await p.click('#gdBody [data-gd=tour]');
    await p.waitForSelector('#mwTour:not([hidden])');
    assert.equal(await p.innerText('#mtTitle'),'Stimmen');
    assert.equal(await p.locator('#mtWhere [data-open]').count(),1);
    await p.click('#mtDemo [data-tune]');await p.click('#mtDemo [data-tune]');await p.click('#mtDemo [data-tune]');
    assert.match(await p.innerText('#mtDemo .mt-say'),/stimmt/);
    await p.click('#mtNext');await p.click('#mtDemo [data-chord=C]');
    assert.equal(await p.getAttribute('#mtDemo svg','aria-label'),'Griffbild C');
    await p.click('#mtNext');await p.click('#mtDemo [data-piano=F]');
    assert.equal(await p.locator('#mtDemo .mt-keys .on').count(),3);
    await p.click('#mtNext');await p.click('#mtDemo [data-key="1"]');
    assert.match(await p.innerText('#mtDemo .mt-chords'),/A♭/);
    await p.click('#mtNext');await p.click('#mtDemo [data-metro]');await p.click('#mtDemo [data-metro]');
    await p.click('#mtNext');await p.click('#mtDemo [data-head=set]');
    assert.match(await p.innerText('#mtDemo .mt-say'),/Hilfe/);
    assert.equal(await p.innerText('#mtNext'),'Was spielst du? ›');
    assert.equal(await p.innerText('#mwTourClose'),'Fertig');
    assert.equal(await p.evaluate(()=>!!window.fakeStream),false);
    await p.click('#mtNext');
    await p.waitForSelector('#mwTour',{state:'hidden'});
    assert.equal(JSON.parse(await p.evaluate(()=>localStorage.getItem('mw.tour'))).done,1);
    assert.equal(await p.innerText('#gdTitle'),'Willkommen');
    assert.equal(await p.locator('#gdBody [data-gd=tour]').count(),0);
    // the answer opens the place to start: guitar stays on the tuner, the microphone card explains first
    await p.click('#gdBody [data-inst=guitar]');
    await p.waitForSelector('#gdSheet',{state:'hidden'});
    assert.equal(await p.innerText('#gateBtn'),'Mikrofon starten');
    assert.equal(await p.evaluate(()=>!!window.fakeStream),false);
    await p.click('#gateBtn');
    await p.waitForFunction(()=>!!window.fakeStream);
    await p.evaluate(()=>localStorage.setItem('app.startMode','last'));
    await p.click('#gdOpen');
    await p.click('#gdBody [data-inst=guitar]');
    await p.click('#gdBody [data-goal=church]');
    assert.equal(await p.innerText('#gdTitle'),'Dein Start');
    assert.equal(await p.locator('#gdBody .gd-step').count(),3);
    await p.click('#gdClose');
    await p.click('[data-view=practice]');
    await p.click('#prList [data-go=coach]');
    await p.locator('#coachLessons input').first().check();
    await p.reload();
    await p.click('#prList [data-go=coach]');
    assert.match(await p.innerText('#coachWeek'), /2 Min/);
    await p.click('#coachClose');
    // closing a card takes back its history entry: let that finish before reloading
    await p.waitForFunction(()=>!(history.state && history.state.mwBack));
    console.log('Coach resumed');
    // After an update: only the news, once, then the chosen start screen
    await p.evaluate((news)=>{localStorage.setItem('mw.tour',JSON.stringify({done:1,news}));localStorage.setItem('app.startMode','home');},NEWS.slice(0,-2));
    await p.reload();
    await p.waitForSelector('#mwTour:not([hidden])');
    assert.equal(await p.innerText('#mtHead'),'Neu in dieser Version');
    assert.equal(await p.isVisible('#mtWhere'),false);
    assert.equal(await p.isVisible('#gdSheet'),false);
    for (let i=0;i<20 && await p.innerText('#mtNext')!=='Verstanden';i++) await p.click('#mtNext');
    assert.equal(await p.innerText('#mtNext'),'Verstanden');
    await p.click('#mtNext');
    await p.waitForSelector('#gdSheet:not([hidden])');
    assert.equal(await p.innerText('#gdTitle'),'Mein Start');
    await p.click('#gdClose');
    await p.waitForFunction(()=>!(history.state && history.state.mwBack));
    await p.evaluate(()=>localStorage.setItem('app.startMode','last'));
    await p.reload();await p.waitForTimeout(300);
    assert.equal(await p.isVisible('#mwTour'),false);
    await p.click('#themeOpen');await p.click('#mtSettings');
    assert.equal(await p.innerText('#mtTitle'),'Stimmen');
    await p.keyboard.press('Escape');
    await p.waitForSelector('#mwTour',{state:'hidden'});
    await p.waitForFunction(()=>!history.state?.mwBack);
    await p.click('[data-view=practice]');
    console.log('Introduction, news after update and settings OK');
    await p.click('#prList [data-go=detect]');
    await p.selectOption('#chordMode','round');
    await p.click('#chordListen');
    await p.waitForFunction(()=>window.playNotes);
    for(const [i, notes] of [[48,52,55,60,64],[43,47,50,55,59,67],[50,57,62,66],[45,52,57,60,64],[40,47,52,55,59,64]].entries()) {
      const t = Date.now();
      await p.evaluate(n => window.playNotes(n), notes);
      await p.waitForFunction(i => document.querySelector('#chordFeedback').textContent.includes(i===4?'Geschafft':(i+1)+' von 5'), i);
      console.log('Chord', i+1, Date.now()-t,'ms');
      await p.evaluate(()=>window.playNotes([]));
      await p.waitForTimeout(800);
    }
    await p.click('#detectClose');
    await p.click('[data-view=songs]');
    await p.locator('#sbItems .sb-item').filter({hasText:'Alle Jahre wieder'}).first().click();
    await p.click('#sbBarKey');
    await p.click('#rangeOpen');
    await p.click('#rangeMic');
    await p.waitForFunction(()=>document.querySelector('#rangeMic').textContent.includes('übernehmen'));
    for (const note of [57,72]) {
      await p.evaluate(n=>window.playNotes([n]),note);
      await p.waitForTimeout(1450);
      await p.evaluate(()=>window.playNotes([]));
      await p.waitForTimeout(400);
    }
    await p.click('#rangeMic');
    assert.equal(await p.inputValue('#voiceLow'),'57');
    assert.equal(await p.inputValue('#voiceHigh'),'72');
    assert.equal(await p.evaluate(()=>window.fakeStream.active),false);
    await p.selectOption('#melodyLow','60');
    await p.selectOption('#melodyHigh','74');
    assert.match(await p.innerText('#rangeResult'), /C-Dur/);
    await p.click('#rangeClose');
    console.log('Range A3–C5, target C');
    await p.click('#sbBarMore'); await p.click('#sbAccBtn'); await p.click('#sbMixer');
    await p.selectOption('#mixStyle','pulse');
    assert.equal(await p.locator('#mixLevels input').count(),4);
    await p.click('#mixClose');
    await p.click('#sbAccDrum');
    const trace = await p.context().newCDPSession(p);
    await trace.send('Performance.enable');
    const metrics = async () => Object.fromEntries((await trace.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
    await p.evaluate(()=>{
      const step = window.playBandStep;
      window.beats = []; window.audioPeaks={}; window.audioErrors=[];
      const probes=[];
      function probe(name,node) {
        const meter=node.context.createAnalyser();
        node.connect(meter);
        probes.push([name,meter,new Float32Array(meter.fftSize)]);
        window.audioPeaks[name]=0;
      }
      const read=()=>{
        for(const [name,meter,data] of probes){
          meter.getFloatTimeDomainData(data);
          for(const sample of data) window.audioPeaks[name]=Math.max(window.audioPeaks[name],Math.abs(sample));
        }
        if(window.beats.length<8) requestAnimationFrame(read);
      };
      requestAnimationFrame(read);
      window.playBandStep = (env,it,t,...args) => {
        window.beats.push(t);
        if(env.SBA.padE && !('pad' in audioPeaks))probe('pad',env.SBA.padE.bus);
        const pnNote=(m,at,...rest)=>{
          const voice=env.pnNote(m,at,...rest);
          if(!voice)throw Error('Missing sample for '+m);
          const name=m===it.v.lo||m===it.v.lo+12?'bass':'piano';
          if(!(name in audioPeaks))probe(name,voice.g);
          window.audioErrors.push(Math.abs(voice.t-at));
          return voice;
        };
        const drumHit=(...args)=>{
          const connect=AudioNode.prototype.connect;
          AudioNode.prototype.connect=function(node,...rest){
            if(this instanceof AudioBufferSourceNode && !('drums' in audioPeaks))probe('drums',node);
            return connect.call(this,node,...rest);
          };
          try{return env.drumHit(...args);}finally{AudioNode.prototype.connect=connect;}
        };
        return step({...env,pnNote,drumHit},it,t,...args);
      };
    });
    await p.click('#sbAccPlay');
    await p.waitForFunction(()=>window.beats.length>0);
    const start = await metrics();
    await p.waitForFunction(()=>window.beats.length>=8);
    const end = await metrics();
    const beats = await p.evaluate(()=>window.beats);
    const audio = await p.evaluate(()=>({peaks:audioPeaks,timing:audioErrors}));
    console.log('Band peaks',audio.peaks,'worst piano delay',Math.max(...audio.timing));
    for (const track of ['piano','bass','pad','drums'])assert.ok(audio.peaks[track]>.0001,track);
    assert.ok(audio.timing.length>12 && Math.max(...audio.timing)<.06);
    console.log('Audio step times',beats.map(x=>x.toFixed(3)), 'main thread busy %',
      (100*(end.TaskDuration-start.TaskDuration)/(end.Timestamp-start.Timestamp)).toFixed(2));
    for(let i=1;i<beats.length;i++) assert.ok(Math.abs(beats[i]-beats[i-1]-60/90)<0.001);
    await p.click('#sbAccPlay');
    await p.click('#sbAccClose');
    await p.click('#sbBarMore'); await p.click('#sbFShare'); await p.click('#sbMSing'); await p.click('#sbGoLive');
    if(process.env.PS_SHOTS)await p.screenshot({path:process.env.PS_SHOTS+'/gemeindecode.png'});
    assert.match(await p.innerText('#sbGoLive'),/24 Stunden/);
    await p.fill('#sbLiveCode','wrong'); await p.click('#sbLiveSubmit');
    await p.getByText(/Gemeindecode stimmt nicht/).waitFor();
    assert.equal(await p.inputValue('#sbLiveCode'),'');
    assert.equal(await p.evaluate(()=>localStorage.getItem('live.grant')),null);
    if(process.env.PS_SHOTS)await p.screenshot({path:process.env.PS_SHOTS+'/code.png'});
    await p.fill('#sbLiveCode',live.code); await p.click('#sbLiveSubmit');
    await p.waitForSelector('#sbLiveSheet');
    assert.equal(await p.evaluate(code=>JSON.stringify(localStorage).includes(code),live.code),false);
    assert.ok(await p.evaluate(()=>localStorage.getItem('live.grant')));
    assert.ok(await p.evaluate(()=>{
      const {exp}=JSON.parse(localStorage.getItem('live.session'));
      const day=new Date(exp).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric'});
      return Math.abs(exp-Date.now()-86400000)<15000 && document.querySelector('#sbLiveSub').textContent.includes(day);
    }));
    await p.click('#sbLiveQr');
    await p.waitForSelector('#sbQrBigCanvas');
    assert.equal(await p.locator('#sbQrBig').evaluate(el=>el.inert),false);
    await p.click('#sbQrBigClose');
    await p.waitForSelector('#sbQrBig',{state:'hidden'});
    assert.equal(await p.locator('#sbLiveSheet').evaluate(el=>el.inert),false);
    const guest = await client();
    const link = await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('live.session'));return location.origin+'/#live/'+s.room+'.'+s.key;});
    await guest.addInitScript(()=>localStorage.setItem('app.startMode','book'));
    await guest.goto(link);
    await guest.waitForSelector('.sg-blk.now[data-b="0"]');
    assert.equal(await guest.isVisible('#lbTour'),false);
    assert.equal(await guest.isVisible('#gdSheet'),false);
    await guest.getByRole('button',{name:'Schrift größer'}).click();
    if(process.env.PS_SHOTS)await guest.screenshot({path:process.env.PS_SHOTS+'/gast.png'});
    await p.context().setOffline(true);
    await p.click('#sbLiveNext');
    await p.waitForFunction(()=>document.querySelector('#sbLiveSub').textContent.includes('Offline'));
    assert.ok(await guest.isVisible('.sg-blk.now[data-b="0"]'));
    await p.context().setOffline(false);
    await guest.waitForSelector('.sg-blk.now[data-b="1"]');
    await guest.context().setOffline(true);
    await guest.evaluate(()=>window.dispatchEvent(new Event('offline')));
    await guest.waitForSelector('.sg-lstat[data-on="0"]');
    assert.ok(await guest.isVisible('.sg-blk.now[data-b="1"]'));
    await p.click('#sbLivePrev');
    await guest.context().setOffline(false);
    await guest.evaluate(()=>window.dispatchEvent(new Event('online')));
    await guest.waitForSelector('.sg-blk.now[data-b="0"]');
    await p.click('#sbLiveEnd'); await p.click('#sbLiveEnd');
    await guest.getByText('Die Sitzung ist beendet').waitFor();
    assert.equal(await guest.evaluate(()=>localStorage.getItem('live.grant')),null);
    await p.click('#sbBarMore'); await p.click('#sbFShare'); await p.click('#sbMSing'); await p.click('#sbGoLive');
    await p.waitForSelector('#sbLiveSheet');
    await p.click('#sbLiveEnd'); await p.click('#sbLiveEnd');
    await p.click('#sbBarMore'); await p.click('#sbFShare'); await p.click('#sbMSing'); await p.click('#sbLiveForget');
    assert.equal(await p.evaluate(()=>localStorage.getItem('live.grant')),null);
    await p.click('#sbGoLive'); await p.waitForSelector('#sbLiveCode');
    await p.uncheck('#sbLiveRemember');
    await p.fill('#sbLiveCode',live.code);
    await p.click('#sbLiveSubmit'); await p.waitForSelector('#sbLiveSheet');
    assert.equal(await p.evaluate(()=>localStorage.getItem('live.grant')),null);
    await p.click('#sbLiveEnd'); await p.click('#sbLiveEnd');
    await p.waitForSelector('#sbLiveSheet',{state:'hidden'});
    console.log('Live reconnect, remembered and one-time access, session end OK');
    assert.deepEqual(errors,[]);
  } catch(e) { console.error(e); process.exitCode = 1; }
  finally { await browser?.close(); await live?.worker.dispose(); server.close(); }
});

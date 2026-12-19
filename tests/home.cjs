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
const news=[...fs.readFileSync('index.html','utf8').matchAll(/\{ id:'(20\d\d-[\w-]+)'/g)].map(m=>m[1]);
const url='http://127.0.0.1:'+server.address().port+'/';
try {
 await p.addInitScript(()=>{
   navigator.mediaDevices.getUserMedia=async()=>{sessionStorage.mic='yes';throw Error('mic')};
 });
 await p.goto(url);
 const open=async(inst='piano',mode='start')=>{
   await p.goto(url+'?seed');
   await p.evaluate(({inst,mode,news})=>{
     localStorage.clear();sessionStorage.clear();
     localStorage.guide=JSON.stringify({done:1,inst,goal:'learn',seen:[]});
     localStorage['mw.tour']=JSON.stringify({done:1,news});
     localStorage['app.startMode']='home';
     localStorage['app.view']='practice';
     localStorage['practice.filter']=inst==='cajon'?'guitar':inst;
     const l=Practice.lesson('piano.d-g.01'),now=new Date(),y=new Date();
     y.setDate(now.getDate()-1);
     let item=Practice.skillBlank(l);
     if(mode==='resume')item=Practice.skillResume(item,l,{step:2,beat:1,bpm:64,sec:135},now);
     if(mode==='review'||mode==='skip')item=Practice.skillAssess(item,l,'solo',y,{step:4,bpm:52,sec:120,add:120});
     if(mode==='skip')item=Practice.skillSkip(item,now);
     if(mode!=='start')localStorage[Practice.SKILL_KEY+'piano']=JSON.stringify({v:1,items:{[l.id]:item}});
   },{inst,mode,news});
   await p.goto(url);
   await p.waitForSelector('#homeLearn');
   assert.equal(await p.evaluate(()=>sessionStorage.mic),undefined);
   console.log(inst,mode,(await p.innerText('#homeLearn')).replace(/\s+/g,' '));
 };
 // without a choice the app opens where it was left, Mein Start only when chosen in the settings
 await p.goto(url+'?seed');
 await p.evaluate((news)=>{
   localStorage.clear();sessionStorage.clear();
   localStorage.guide=JSON.stringify({done:1,inst:'piano',goal:'learn',seen:[]});
   localStorage['mw.tour']=JSON.stringify({done:1,news});
   localStorage['app.view']='practice';localStorage['practice.filter']='piano';
 },news);
 await p.goto(url);
 await p.waitForSelector('#prHome');
 await p.waitForSelector('#homeLearn');
 await p.click('#gdClose');
 assert.equal(await p.getAttribute('#startMode [data-mode=home]','aria-checked'),'true');
 assert.equal(await p.evaluate(()=>localStorage.getItem('app.startMode')),null);
 await p.click('#themeOpen');
 await p.click('#startMode [data-mode=last]');
 await p.reload();
 await p.waitForSelector('#prHome');
 assert.ok(await p.isHidden('#gdSheet'));
 await p.click('#themeOpen');
 await p.click('#startMode [data-mode=home]');
 await p.reload();
 await p.waitForSelector('#homeLearn');
 await p.click('#gdClose');
 await open();
 for(const [width,height] of [[320,568],[375,667],[667,375],[1024,768]]){
   await p.setViewportSize({width,height});
   await p.emulateMedia({colorScheme:width%2?'light':'dark'});
   await p.waitForTimeout(300);
   if(width===375)await p.screenshot({path:require('os').tmpdir()+'/home192.png'});
   assert.ok(await p.evaluate(()=>homeLearn.scrollWidth<=homeLearn.clientWidth+1),String(width));
   for(const id of ['homeContinue','homePlan']){
     const b=p.locator('#'+id);await b.scrollIntoViewIfNeeded();
     const rect=await b.boundingBox();assert.ok(rect.height>=44 && rect.x>=0 && rect.x+rect.width<=width+1,id+' '+JSON.stringify(rect));
     await b.click({trial:true});
   }
 }
 await p.setViewportSize({width:375,height:667});
 await p.click('#homePlan');await p.waitForSelector('#coachSheet');
 await p.waitForSelector('#gdSheet',{state:'hidden'});
 await open('piano','resume');
 assert.match(await p.innerText('#homeContinue'),/Weiterüben/i);
 await p.click('#homeContinue');await p.waitForSelector('#lsTitle');
 assert.match(await p.innerText('#lsTitle'),/^3\/5/);
 assert.equal(await p.innerText('#stBpm'),'64');
 assert.equal(await p.evaluate(()=>sessionStorage.mic),undefined);
 await open('piano','review');
 assert.match(await p.innerText('#homeLearn'),/wiederhol|fällig/i);
 await open('piano','skip');
 assert.doesNotMatch(await p.innerText('#homeLearn'),/heute fällig.*D-Dur/i);
 for(const inst of ['guitar','cajon','bass','voice']){
   await open(inst);
   await p.click('#homeContinue');await p.waitForSelector('#lxSheet');
   await p.waitForSelector('#gdSheet',{state:'hidden'});
 }
 assert.deepEqual(errors,[]);console.log('Mein Start OK');
} catch(e){console.error(e);process.exitCode=1}
finally{await browser.close();server.close()}
});

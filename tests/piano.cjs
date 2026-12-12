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
await click('#gdBody [data-inst=piano]');
await click('#gdBody [data-goal=church]');
await click('#gdBody [data-id=songs]');
await click('[data-view=practice]');
await click('#prList [data-go=strum]');
const shot=async name=>{if(process.env.PS_SHOTS)await p.screenshot({path:process.env.PS_SHOTS+'/'+name+'.png'})};
await p.reload();
await p.waitForSelector('#stKeysSvg');
await shot('start');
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
assert.equal(await p.locator('#stList .st-item').count(),12);
await click('#stList .ps-scope');
assert.equal(await p.locator('#stList .st-item').count(),34);
await p.evaluate(()=>{
 for(let i=0;i<34;i++){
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
await click('#stEvery [data-v="1"]');
await click('#stChordClose');
await click('#psHands [data-v=l]');
assert.equal(await p.locator('#psScore .right').count(),0);
await click('#psHands [data-v=both]');
await click('#psOpen');
assert.equal(await p.locator('#psCopy .ps-block').count(),4);
await shot('pult');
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
await click('#pyStand');
for(const [width,height] of [[320,568],[375,667],[667,375],[1024,768]]){
 await p.setViewportSize({width,height});
 for(let i=0;i<6;i++){
  await p.selectOption('#psPattern',{index:i});
  if(i===4) await shot('altar'+width);
  assert.equal(await p.locator('#psCards .ps-keyboard').count(),4);
  assert.equal(await p.locator('#psCards article').count(),4);
  const size=await p.locator('#psPage').evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight]);
  assert.equal(size[0],size[1]);assert.equal(size[2],size[3]);
 }
}
await print('altar');
await click('#psClose');
assert.deepEqual(errors,[]);
} catch(e){console.error(e);process.exitCode=1}finally{await browser.close();server.close()}
});

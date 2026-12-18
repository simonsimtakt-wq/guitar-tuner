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
   window.send=data=>native?handlers.packet({id:'keys',data,age:1}):port.dispatchEvent(Object.assign(new Event('midimessage'),{data}));
   window.unplug=()=>{port.state='disconnected';access.inputs.clear();if(native)handlers.devices({devices:[]});else access.dispatchEvent(new Event('statechange'))};
 },native);
 await p.goto('http://127.0.0.1:'+server.address().port+'/');
 await p.evaluate(()=>{for(const s of ['#gdBody [data-inst=piano]','#storeHintX','#themeOpen','#midiBtn'])document.querySelector(s)?.click()});
 await p.waitForFunction(()=>midiTxt.textContent.includes('Test'));
 const check=async(data,n)=>{const actual=await p.evaluate(d=>{send(d);return new Set([...document.querySelectorAll('#pnKb .down')].map(k=>k.offsetLeft)).size},data);assert.equal(actual,n,String(data))};
 await check([144,60,95],1);assert.match(await p.locator('#pnKb .down .nm').first().textContent(),/C4/);
 await check([144,60,100],1);await check([144,60,0],0);
 await check([144,60,85,64,100,67,90],3);await check([176,64,127,128,60,0,64,0,67,0],3);
 await check([176,64,0],0);await check([144,60,80,145,60,80,128,60,0],1);
 await p.evaluate(()=>unplug());assert.equal(await p.locator('#pnKb .down').count(),0);
 await check([144,60,100],0);
 await p.evaluate(()=>localStorage.clear());
}
assert.deepEqual(errors,[]);console.log('MIDI web + native OK');
} catch(e){console.error(e);process.exitCode=1}finally{await browser.close();server.close()}
});

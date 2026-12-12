// Launch the two entries in the same profile. No requests to the production service.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const server=http.createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(!/^(index\.html|music\.js|band\.js|practice\.js|sw\.js|(?:liederbuch|manifest)\.webmanifest|(?:icons|sounds)\/[\w.-]+)$/.test(path)||!fs.existsSync(path)){
    res.writeHead(404);res.end();return;
  }
  const mime={html:'text/html; charset=utf-8',js:'application/javascript',webmanifest:'application/manifest+json',png:'image/png'};
  res.setHeader('content-type',mime[path.split('.').pop()]||'application/octet-stream');
  res.end(fs.readFileSync(path));
});
server.listen(0,'127.0.0.1',async()=>{
  const base='http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try {
    browser=await chromium.launch({channel:'chrome',headless:true});
    const context=await browser.newContext({viewport:{width:375,height:667}});
    const p=await context.newPage();
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    p.setDefaultTimeout(5000);
    const shot=async n=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))); if(process.env.PS_SHOTS)await p.screenshot({path:process.env.PS_SHOTS+'/'+n+'.png'})};
    const click=sel=>p.click(sel);
    const visible=sel=>p.waitForSelector(sel);
    const check=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#lbHome,#lbNav,#lbSongNav,#sbListPane,#sbSongPane')].filter(el=>el.clientWidth && (el.scrollWidth>el.clientWidth+1 || el.getBoundingClientRect().bottom>innerHeight+1)).map(el=>el.id)),[]);
    await p.goto(base+'#liederbuch');
    await visible('#lbHome');
    await shot('lb-first');
    assert.equal(await p.title(),'Mein Liederbuch');
    assert.equal(await p.isVisible('#gdSheet'),false);
    assert.equal(await p.isVisible('.tabs'),false);
    assert.equal(await p.evaluate(()=>localStorage.getItem('app.view')),null);
    assert.ok((await p.getAttribute('link[rel="manifest"]','href')).endsWith('liederbuch.webmanifest'));
    await p.evaluate(()=>{
      localStorage.setItem('guide',JSON.stringify({done:1,goal:'church',inst:'piano'}));
      localStorage.setItem('app.view','practice');
      localStorage.setItem('app.startMode','home');
      localStorage.setItem('app.tabsHidden','["songs"]');
      localStorage.setItem('songbook.state',JSON.stringify({cur:'',plain:false,fs:3}));
      localStorage.setItem('songbook.songs',JSON.stringify({songs:[
        {id:'custom1',src:'{title: Ein neuer Morgen}\n{artist: Unsere Gemeinde}\n{key: D}\n{start_of_verse: Strophe 1}\n[D]Hinter den Wolken steht das [G]Licht\n[A]Wir gehen los und [D]singen.\n{end_of_verse}\n\n{start_of_chorus: Refrain}\n[G]Ein neuer Morgen [A]fängt jetzt [D]an.\n{end_of_chorus}'},
        {id:'custom2',src:'{title: Abendgebet}\nEin Lied nur mit Text.'}
      ]}));
      localStorage.setItem('songbook.lists',JSON.stringify({cur:'all',fav:['custom1'],lists:[
        {id:'sun',name:'Sonntagsgottesdienst',ids:['custom2','custom1']},
        {id:'prayer',name:'Gebetsabend',ids:['custom2']}
      ]}));
      localStorage.setItem('app.lastSong','custom1');
    });
    const manifest=JSON.parse(fs.readFileSync('liederbuch.webmanifest'));
    await p.goto(new URL(manifest.start_url,base).href);
    await visible('#lbLast button');
    for(const [width,height] of [[320,568],[375,667],[667,375],[1024,768]]){
      await p.setViewportSize({width,height}); await check();
      assert.equal(await p.locator('#lbNav button').evaluateAll(tabs=>tabs.every(b=>{
        const r=b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) && r.height>=44;
      })),true);
      await shot('lb'+width);
    }
    await p.setViewportSize({width:390,height:844});await shot('lb390');
    await click('#lbLive');await visible('#sbShFound button');
    await p.locator('#sbShFound button').first().click();
    await p.waitForSelector('#sbGoLive:enabled');await click('#sbShareClose');
    await click('#lbFav');assert.equal(await p.locator('#sbItems .sb-item').count(),1);
    await click('#sbItems .sb-item');
    await visible('#lbSongNav');await shot('lb-read');
    assert.equal(await p.isVisible('#sbChordRow'),false);
    await click('#sbFsUp'); await click('#lbPlay');
    await visible('#sbChordRow');await check();await shot('lb-play');
    await click('#lbLead'); await visible('#sbGoLive');
    await click('#sbShareClose');await click('#lbPlain');await click('#sbBack');
    await click('#lbNav [data-page=home]');
    await p.fill('#lbSearch','Wolken');await click('#lbResults button');
    await click('#sbBack');assert.equal(await p.inputValue('#lbSearch'),'Wolken');
    await click('#lbNav [data-page=lists]');
    await p.locator('#lbListRows button').first().click();
    assert.deepEqual(await p.locator('#sbItems .sb-item b').allTextContents(),['Abendgebet','Ein neuer Morgen']);
    await click('#lbNav [data-page=live]');
    await visible('#sbShareSheet');
    assert.equal(await p.locator('#sbShList [aria-checked=true]').count(),2);
    await click('#sbShareClose');
    await p.locator('#sbItems .sb-item').first().click();
    await visible('#sbFsUp');assert.equal(await p.isVisible('#lbPlay'),false);
    await click('#sbFav');await click('#sbBack');
    await click('#lbNav [data-page=lists]');await click('#lbNewList');
    await p.fill('#sbLEditName','Kinderchor');await click('#sbLEditSave');await visible('#sbListPane');
    await click('#lbNav [data-page=home]');
    assert.equal(await p.innerText('#lbFav strong'),'2');
    assert.equal(await p.locator('#lbListRows button').count(),3);
    const chooser=p.waitForEvent('filechooser');await click('#lbImport');
    await (await chooser).setFiles({name:'Testlied.cho',mimeType:'text/plain',buffer:Buffer.from('{title: Neue Melodie}\n[C]Unsere neue Melodie')});
    await visible('#sbSongPane');await click('#sbBack');
    await click('#lbNav [data-page=more]');await visible('#lbMore a');
    await p.emulateMedia({colorScheme:'dark'});await click('#lbNav [data-page=home]');
    await p.waitForSelector('.toast:visible',{state:'hidden',timeout:8500});
    await shot('lb-dark');
    const old=await p.evaluate(()=>[localStorage.getItem('app.view'),localStorage.getItem('app.tabsHidden'),JSON.parse(localStorage.getItem('songbook.state')).plain]);
    assert.deepEqual(old,['practice','["songs"]',false]);
    await p.evaluate(async()=>{await navigator.serviceWorker.ready;});
    await p.context().setOffline(true);
    await p.reload();await visible('#lbHome');await visible('#lbLast button');
    assert.equal(await p.innerText('#lbLast b'),'Neue Melodie');
    assert.ok(await p.evaluate(()=>document.querySelector('#lbHome img').naturalWidth>0));
    await p.goto(base);await visible('#gdSheet');assert.equal(await p.title(),'Musikwerkzeug');
    await click('#gdClose');await click('#themeOpen');await click('#lbEntry a');await visible('#lbHome');
    await click('#lbNav [data-page=more]');await click('#lbMore a');await visible('#gdSheet');
    await click('#gdClose');await click('#themeOpen');await click('#startMode [data-mode=book]');
    assert.equal(await p.evaluate(()=>localStorage.getItem('app.startMode')),'book');
    await click('#themeClose');await p.waitForFunction(()=>!history.state?.mwBack);
    await p.goto(base);await visible('#lbHome');
    await p.reload();await visible('#lbHome');
    assert.equal(await p.innerText('#lbFav strong'),'2');
    const other=await p.context().newPage();
    await other.goto(base+'#musikwerkzeug');
    assert.equal(await other.title(),'Musikwerkzeug');
    await other.evaluate(()=>{
      const k='songbook.lists', data=JSON.parse(localStorage.getItem(k));
      data.fav.pop();localStorage.setItem(k,JSON.stringify(data));
    });
    await p.waitForFunction(()=>document.querySelector('#lbFav strong').innerText==='1');
    const singUrl=await other.evaluate(async base=>window.MWSING.pack({
      name:'Probe',exp:Date.now()+3600000,lic:'',songs:[{t:'Nur zum Mitsingen',x:'Eine Testzeile'}]
    },base),base);
    await other.goto(singUrl);
    await other.waitForSelector('#sing .sg-blk');
    assert.equal(await other.isVisible('#lbHome'),false);
    assert.equal(await other.isVisible('#lbNav'),false);
    await other.close();
    await click('#lbSettings');await click('#startMode [data-mode=last]');await click('#themeClose');
    await p.waitForFunction(()=>!history.state?.mwBack);
    await p.reload();await visible('#viewPractice');assert.equal(await p.title(),'Musikwerkzeug');
    assert.deepEqual(errors,[]);
    console.log('Home, search, song modes, lists, live selection, import, normal launch and offline OK');
  }catch(e){console.error(e);process.exitCode=1}
  finally{await browser?.close();server.close()}
});

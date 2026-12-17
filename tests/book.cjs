// Launch the two entries in the same profile. No requests to the production service.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
// every "Neu in dieser Version" entry counts as seen, so the news card never covers the page
const NEWS = [...fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8').matchAll(/\{ id:'(20\d\d-[\w-]+)'/g)].map((m) => m[1]);
const http=require('node:http');
const server=http.createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(!/^(index\.html|music\.js|band\.js|practice\.js|bass-(?:theory|data|audio)\.js|sw\.js|(?:liederbuch|manifest)\.webmanifest|(?:icons|sounds|lazy)\/[\w.-]+)$/.test(path)||!fs.existsSync(path)){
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
    async function checkSwitch(id) {
      await visible(id);
      const issues=await p.locator(id).evaluate(el=>{
        const r=el.getBoundingClientRect();
        const errors=[];
        if (r.height<44 || r.width<44 || r.left<0 || r.right>innerWidth) errors.push('size');
        for (const x of [r.left+4,r.right-4]) {
          if (!el.contains(document.elementFromPoint(x,r.top+r.height/2))) errors.push('covered');
        }
        for(const sibling of el.parentNode.children) {
          if(sibling===el || !sibling.clientWidth) continue;
          const b=sibling.getBoundingClientRect();
          if(b.left<r.right-1 && b.right>r.left+1) errors.push(sibling.id||sibling.tagName);
        }
        if(el.parentNode.scrollWidth>el.parentNode.clientWidth+1) errors.push('overflow');
        return errors;
      });
      assert.deepEqual(issues,[],id+' at '+p.viewportSize().width);
    }
    await p.goto(base+'#liederbuch');
    await visible('#lbHome');
    await visible('#ltFind');
    const tourCheck=async name=>{
      await p.waitForFunction(()=>!document.querySelector('#lbTour .sheet').getAnimations().length);
      assert.equal(await p.locator('#lbTour .sheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1),true,name);
      await shot('lb-tour-'+name);
    };
    assert.equal(await p.title(),'Einklang');
    assert.equal(await p.getAttribute('meta[name=apple-mobile-web-app-title]','content'),'Einklang');
    await tourCheck('start');
    await p.fill('#ltQuery','xyz');
    assert.ok(await p.isVisible('#ltEmpty'));
    await p.fill('#ltQuery','wir singen');
    await click('#ltSong');
    await click('#ltUp');await click('#ltMode');
    assert.ok(await p.isVisible('#ltLyrics b'));
    assert.equal(await p.locator('#ltLyrics').evaluate(el=>getComputedStyle(el).fontSize),'25px');
    await tourCheck('song');
    await click('#ltNext');
    await tourCheck('live');
    await click('#ltLead');
    assert.match(await p.innerText('#ltPart'),/Refrain/);
    await click('#ltBack');await click('#ltMode');await click('#ltDown');
    assert.equal(await p.isVisible('#ltLyrics b'),false);
    await click('#ltNext');await click('#ltNext');
    await p.waitForFunction(()=>!history.state?.mwBack);
    await p.waitForSelector('#lbTour',{state:'hidden'});   // the sheet fades out for 200 ms
    assert.equal(await p.evaluate(()=>localStorage.getItem('guide')),null);
    await shot('lb-first');
    assert.equal(await p.isVisible('#gdSheet'),false);
    assert.equal(await p.isVisible('.tabs'),false);
    assert.equal(await p.evaluate(()=>localStorage.getItem('app.view')),null);
    assert.ok((await p.getAttribute('link[rel="manifest"]','href')).endsWith('liederbuch.webmanifest'));
    await p.evaluate((news)=>{
      localStorage.setItem('guide',JSON.stringify({done:1,goal:'church',inst:'piano'}));
      localStorage.setItem('mw.tour',JSON.stringify({done:1,news}));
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
    },NEWS);
    const manifest=JSON.parse(fs.readFileSync('liederbuch.webmanifest'));
    assert.equal(manifest.name,'Einklang');
    assert.equal(manifest.short_name,'Einklang');
    assert.equal(manifest.id,'./?liederbuch=1');
    await p.goto(new URL(manifest.start_url,base).href);
    await p.waitForSelector('#lbTour',{state:'hidden'});   // the sheet fades out for 200 ms
    await visible('#lbLast button');
    for(const [width,height] of [[320,568],[375,667],[667,375],[1024,768]]){
      await p.setViewportSize({width,height}); await check();
      assert.equal(await p.locator('#lbNav button').evaluateAll(tabs=>tabs.every(b=>{
        const r=b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) && r.height>=44;
      })),true);
      await checkSwitch('#toMusic');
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
    const snapshot=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('songbook.') || k==='app.lastSong')));
    await click('#lbNav [data-page=more]');
    const before=await snapshot();
    await click('#lbTourOpen');
    for (const [width,height] of [[320,568],[667,375],[1024,768]]) {
      await p.setViewportSize({width,height});
      await tourCheck(width+'-1');await click('#ltNext');
      await click('#ltMode');await click('#ltUp');await click('#ltUp');
      await tourCheck(width+'-2');await click('#ltNext');
      await tourCheck(width+'-3');await click('#ltLead');
      await p.keyboard.press('Escape');
      assert.ok(await p.isVisible('#lbMore'));
      await click('#lbTourOpen');
    }
    await click('#lbTourClose');
    assert.deepEqual(await snapshot(),before);
    await p.setViewportSize({width:390,height:844});
    await click('#lbNav [data-page=home]');
    await click('#toMusic');await visible('#gdSheet');
    assert.equal(await p.title(),'Musikwerkzeug');
    await p.waitForFunction(()=>!document.querySelector('#gdSheet .sheet').getAnimations().length);
    await checkSwitch('#guideBook');await shot('lb-switch-home');
    await click('#guideBook');await visible('#lbHome');
    assert.equal(await p.title(),'Einklang');
    await click('#toMusic');await visible('#gdSheet');await click('#gdClose');
    await p.waitForFunction(()=>!history.state?.mwBack);
    for(const width of [320,375,390,768]){
      await p.setViewportSize({width,height:width===320 ? 568 : 844});
      await checkSwitch('#toBook');await shot('lb-switch-'+width);
    }
    await p.setViewportSize({width:390,height:844});
    await click('#toBook');await visible('#lbHome');
    assert.equal(await p.evaluate(()=>localStorage.getItem('app.startMode')),'home');
    assert.equal(await p.innerText('#lbLast b'),'Neue Melodie');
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
      name:'Probe',exp:Date.now()+3600000,lic:'',songs:[{t:'Nur zum Mitsingen',x:'Eine Testzeile'},{t:'Ein zweites Lied',x:'Noch eine Zeile'}]
    },base),base);
    await other.evaluate(()=>localStorage.removeItem('einklang.tourSeen'));
    await other.goto(singUrl);
    await other.waitForSelector('#sing .sg-blk');
    assert.equal(await other.isVisible('#lbHome'),false);
    assert.equal(await other.isVisible('#lbNav'),false);
    assert.equal(await other.locator('.app-switch:visible').count(),0);
    assert.equal(await other.isVisible('#lbTour'),false);
    assert.deepEqual(await other.locator('#sing h1').allTextContents(),['Nur zum Mitsingen','Ein zweites Lied']);
    await other.click('#sing .sg-next');
    await other.waitForSelector('.sg-chips button:nth-child(2)[aria-current=true]');
    await other.goto(base+'#einklang');
    await other.waitForSelector('#ltFind');
    await other.click('#lbTourClose');
    await other.waitForFunction(()=>!history.state?.mwBack);
    await other.reload();await other.waitForSelector('#lbHome');
    assert.equal(await other.isVisible('#lbTour'),false);
    await other.close();
    await click('#lbSettings');await click('#startMode [data-mode=last]');await click('#themeClose');
    await p.waitForFunction(()=>!history.state?.mwBack);
    await p.reload();await visible('#viewPractice');assert.equal(await p.title(),'Musikwerkzeug');
    assert.deepEqual(errors,[]);
    console.log('Home, search, song modes, lists, live selection, import, normal launch and offline OK');
  }catch(e){console.error(e);process.exitCode=1}
  finally{await browser?.close();server.close()}
});

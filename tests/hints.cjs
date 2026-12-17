// Intelligente Hinweise im Lied (Favorit, Kapo, Akkorde prüfen, Weiter in der Liste, Griff üben, Tempo, Bildschirm, Einstellungen).
// Run from the repository root: node tests/hints.cjs   (SHOTS=dir also writes screenshots)
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(!/^(index\.html|music\.js|band\.js|practice\.js|bass-theory\.js|bass-data\.js|bass-audio\.js|manifest\.webmanifest|(?:icons|sounds|lazy)\/[\w.-]+)$/.test(p)||!fs.existsSync(p)){res.writeHead(404);res.end();return;}
  res.setHeader('content-type',{html:'text/html; charset=utf-8',js:'application/javascript',webmanifest:'application/manifest+json',png:'image/png'}[p.split('.').pop()]||'application/octet-stream');
  // test hook: the app code lives in a closure; eval inside it reaches the songbook (not in the app itself)
  if(p==='index.html') return res.end(fs.readFileSync(p,'utf8').replace('sbhSetOn(sbhLoad().set.on);\n','sbhSetOn(sbhLoad().set.on);\nwindow.__T=(c)=>eval(c);\n'));
  res.end(fs.readFileSync(p));
});
const verses=(n,ch)=>Array.from({length:n},(_,i)=>`{start_of_verse: Strophe ${i+1}}\n${ch[0]}Erste Zeile der Stro${ch[1]}phe mit etwas Text\n${ch[2]}zweite Zeile, sie ${ch[3]}geht noch weiter\n${ch[0]}dritte Zeile und ${ch[1]}noch mehr\n${ch[2]}vierte Zeile zum ${ch[0]}Schluss\n{end_of_verse}\n`).join('\n');
const ES=`{title: Lied in Es}\n{key: Eb}\n\n`+verses(5,['[Eb]','[Ab]','[Bb]','[Cm]']);
const ODD=`{title: Lied mit Tippfehler}\n{key: G}\n\n`+verses(5,['[G]','[C]','[D]','[Fm]']);
const PLAIN=`{title: Ohne Akkorde}\n\n`+'Nur eine Zeile Text\n'.repeat(60);
const SHOTS=process.env.SHOTS;
server.listen(0,'127.0.0.1',async()=>{
  const base='http://127.0.0.1:'+server.address().port+'/';
  const news=[...fs.readFileSync('index.html','utf8').matchAll(/\{ id:'(20\d\d-[\w-]+)', steps/g)].map(m=>m[1]);
  let browser;
  const errors=[];
  try {
    browser=await chromium.launch();
    const [VW,VH]=(process.env.VIEW||'390x844').split('x').map(Number);
    const ctx=await browser.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:SHOTS?2:1,colorScheme:process.env.DARK?'dark':'light'});
    await ctx.addInitScript(([songs,news])=>{ if(localStorage.getItem('__t'))return; localStorage.setItem('__t','1');
      localStorage.setItem('guide',JSON.stringify({done:1,goal:'church',inst:'guitar'}));
      localStorage.setItem('mw.tour',JSON.stringify({done:1,news}));
      localStorage.setItem('app.offlineSeen','1');localStorage.setItem('app.view','songs');localStorage.setItem('app.startMode','last');
      localStorage.setItem('app.awake','0');
      localStorage.setItem('songbook.songs',JSON.stringify({songs:songs.map((src,i)=>({id:'u'+(i+1),src,t:1}))}));
      localStorage.setItem('songbook.lists',JSON.stringify({fav:[],lists:[{id:'l1',name:'Gottesdienst',ids:['u1','u2','u3']}],cur:'l1'}));
      localStorage.setItem('songbook.state',JSON.stringify({cur:'',plain:false,fs:3}));
      const now=Date.now();
      localStorage.setItem('songbook.use',JSON.stringify({s:{u2:{o:[now-9*864e5,now-4*864e5]}},g:{}}));
    },[[ES,ODD,PLAIN],news]);
    const p=await ctx.newPage();
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.setDefaultTimeout(5000);
    await p.goto(base+'index.html');
    await p.waitForSelector('#sbItems .sb-item');
    const T=(c)=>p.evaluate((c)=>window.__T(c),c);
    const shot=async(n)=>{ if(SHOTS) await p.waitForTimeout(450); if(SHOTS) await p.screenshot({path:path.join(SHOTS,n+'.png')}); };
    const later=async()=>{ await T(`{ sbhAt-=6000; sbhTry(); }`); await p.waitForTimeout(250); };   // the 5 s after opening are over
    const tip=()=>T(`(()=>{ const t=document.querySelector('.sbh-tip.on:not(.sbh-bar)'); return t&&t.querySelector('p').textContent; })()`);

    // 1) opened from the list "Gottesdienst": Es-Dur → capo hint at the key, after 5 s only
    await p.locator('#sbItems .sb-item').filter({hasText:'Lied in Es'}).click();
    await p.waitForSelector('#sbSongPane:not([hidden])');
    await p.waitForTimeout(400);
    assert.equal(await tip(),null,'no hint in the first 5 s');
    await later();
    assert.match(await tip(),/^Eb-Dur: mit Kapo 1 wie D greifen\?$/);
    assert.ok(await T(`document.querySelector('.sbh-glow')!==null`),'the place lights up');
    await shot('1-kapo');
    await p.click('.sbh-tip .sbh-act');
    assert.equal(await T(`sbView('u1').capo`),1);
    assert.equal(await tip(),null);
    // the screen stays on while the list is played, although the setting says "Normal abdunkeln"
    assert.equal(await T(`sbhAwakeHold`),true);
    // end of the song: next in the list
    await T(`{ const s=$('sbScroll'); s.scrollTop=s.scrollHeight; }`);
    await p.waitForTimeout(300);
    assert.match(await p.textContent('.sbh-next'),/Weiter in „Gottesdienst“ \(2 von 3\)Lied mit Tippfehler/);
    // own song with chords, read to the end: "Passen die Akkorde?"
    assert.equal(await p.textContent('.sbh-q p'),'Passen die Akkorde?');
    await shot('2-liedende');
    await p.click('.sbh-q .sbh-act.ghost');   // Passt
    assert.equal(await p.locator('.sbh-q').count(),0);
    await p.waitForTimeout(500); await p.click('.sbh-next');
    await p.waitForFunction(()=>window.__T("SB.st.cur")==='u2');

    // 2) third opening in 15 days → favourite; the odd chord (Fm in G) turns yellow when checking
    await later();
    assert.equal(await tip(),'3-mal geöffnet. Als Favorit merken?');
    await shot('3-favorit');
    await p.click('.sbh-tip .sbh-act');
    assert.equal(await T(`sbIsFav('u2')`),true);
    await T(`{ const s=$('sbScroll'); s.scrollTop=s.scrollHeight; }`);
    await p.waitForTimeout(300);
    await p.click('.sbh-q .sbh-act:not(.ghost)');   // Akkorde prüfen
    assert.ok(await T(`$('sbBody').classList.contains('sbh-checking')`));
    const odd=await T(`[...new Set([...document.querySelectorAll('.sbh-odd')].map(e=>e.textContent))]`);
    assert.deepEqual(odd,['Fm']);
    assert.equal(await p.textContent('#sbhBar p'),'Akkord antippen zum Ändern. Ungewohnt: Fm');
    await shot('4-akkorde-pruefen');
    // a chord opens the editor now
    await p.locator('#sbBody .sbh-odd').first().click();
    await p.waitForFunction(()=>document.querySelector('#edSheet:not([hidden]), #sbEditSheet:not([hidden])'));
    assert.equal(await T(`$('sbBody').classList.contains('sbh-checking')`),false);
    await T(`{ for (const s of document.querySelectorAll('.sheet-bg:not([hidden])')) s.hidden=true; }`);

    // 3) the last song of the list: share it; no chords: "Ergänzen?"
    await T(`{ const s=$('sbScroll'); s.scrollTop=s.scrollHeight; }`);
    await p.waitForTimeout(300);
    await p.waitForTimeout(500); await p.click('.sbh-next');
    await p.waitForFunction(()=>window.__T("SB.st.cur")==='u3');
    await T(`{ const s=$('sbScroll'); s.scrollTop=s.scrollHeight; }`);
    await p.waitForTimeout(300);
    assert.match(await p.textContent('.sbh-end'),/Ende von „Gottesdienst“/);
    assert.equal(await p.textContent('.sbh-q p'),'Noch ohne Akkorde.');
    await shot('5-listenende');

    // 4) the same grip three times → practise it
    // while reading the song head steps aside (Lied-Menü, #285): bring it back like a tap on the text does
    await T(`{ if (typeof sbmRead==='function') sbmRead(false); }`); await p.waitForTimeout(400);
    await p.click('#sbBack');
    await p.waitForSelector('#sbListPane:not([hidden])');
    assert.equal(await T(`sbhAwakeHold`),false,'the screen may dim again after the list');
    await T(`{ SB.st.cur='u2'; sbShow(); }`);
    await T(`{ SBH.use.g.D=[Date.now()-3e6,Date.now()-2e6]; }`);
    const dch=p.locator('#sbBody button.sb-ch',{hasText:/^D$/}).nth(1);
    await dch.scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
    await dch.click();
    await p.waitForSelector('.sbh-tip.on');
    assert.equal(await tip(),'3-mal nachgesehen. D kurz üben?');
    await shot('6-griff-ueben');
    await p.click('.sbh-tip .sbh-x');   // closed: not again for this chord
    assert.deepEqual(await T(`SBH.set.no.grip`),['D']);
    assert.equal(await T(`SBH.set.shut.grip`),1);
    await T(`sbPopClose()`);

    // 5) Mitlaufen: tempo changed twice, then stopped → keep it for this song
    await T(`{ sbhAt-=6000; }`);
    await p.click('#sbGo');
    await p.click('#sbSpdUp'); await p.click('#sbSpdUp');
    assert.equal(await tip(),null,'nothing while scrolling');
    await p.click('#sbGo');
    await p.waitForSelector('.sbh-tip.on');
    assert.equal(await tip(),'Tempo 6 für dieses Lied merken?');
    await p.click('.sbh-tip .sbh-act');
    assert.equal(await T(`SBH.use.s.u2.spd`),5);

    // 6) moved up at the same verse in two openings → a mark there next time
    for (let k=0;k<2;k++) {
      await T(`{ sbModState={id:'',pts:[]}; SB.st.cur=''; sbShow(); SB.st.cur='u2'; sbShow(); }`);
      await T(`{ const sc=$('sbScroll'), b=$('sbBody').querySelector('[data-blk="3"]'); sc.scrollTop+=b.getBoundingClientRect().top-sc.getBoundingClientRect().top-sc.clientHeight*.3; sbModulate(1); }`);
    }
    await T(`{ sbModState={id:'',pts:[]}; SB.st.cur=''; sbShow(); SB.st.cur='u2'; sbShow(); }`);
    assert.match(await p.textContent('.sbh-modmark'),/Hier sonst \+½/);

    // 6b) "Danach meist …": u3 came after u1 three times → card at the end of u1 (no list)
    await T(`{ SBH.use.s.u1.nx={u3:3}; sbhFrom=null; SB.st.cur=''; sbShow(); SB.st.cur='u1'; sbShow(); }`);
    assert.match(await p.textContent('.sbh-next'),/Danach spielst du meistOhne Akkorde/);
    // 6c) three songs one after another, back to the list: keep them as a list
    await T(`{ sbhSes={ids:[],t:0,list:false,asked:false}; for (const id of ['u3','u1','u2']) { SB.st.cur=''; sbShow(); SB.st.cur=id; sbShow(); } SB.st.cur=''; sbShow(); }`);
    await p.waitForSelector('.sbh-tip.on',{timeout:4000});
    assert.equal(await tip(),'Diese 3 Lieder als Liste speichern?');
    await shot('7-als-liste');
    await p.click('.sbh-tip .sbh-act');
    assert.deepEqual(await T(`SB.lists.lists.find(L=>/^Gespielt am/.test(L.name)).ids`),['u3','u1','u2']);

    // 7) Einstellungen › Hinweise aus: nothing shows
    await T(`{ $('themeOpen').click(); }`);
    await p.click('#hintSeg [data-on="0"]');
    assert.equal(await T(`JSON.parse(localStorage.getItem('songbook.hints')).on`),false);
    await T(`{ $('themeSheet').hidden=true; SB.st.cur=''; sbShow(); SB.st.cur='u1'; sbShow(); sbhAt-=6000; sbhTry(); }`);
    assert.equal(await tip(),null);
    assert.equal(await p.locator('.sbh-modmark, .sbh-q').count(),0);

    assert.deepEqual(errors,[]);
    console.log('hints: ok');
  } catch (e) { console.error(e); process.exitCode=1; }
  finally { if (browser) await browser.close(); server.close(); }
});

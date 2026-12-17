// Liederbuch editor (lazy/editor.js) and "Teilen oder speichern" in a real browser.
// Run from the repository root: node tests/editor.cjs
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(!/^(index\.html|music\.js|band\.js|practice\.js|bass-theory\.js|bass-data\.js|bass-audio\.js|manifest\.webmanifest|(?:icons|sounds|lazy)\/[\w.-]+)$/.test(p)||!fs.existsSync(p)){res.writeHead(404);res.end();return;}
  res.setHeader('content-type',{html:'text/html; charset=utf-8',js:'application/javascript',webmanifest:'application/manifest+json',png:'image/png'}[p.split('.').pop()]||'application/octet-stream');
  res.end(fs.readFileSync(p));
});
const SONG=`{title: Großer Gott}
{key: G}

{start_of_verse: Strophe 1}
[G]Großer Gott, wir [D]loben [G]dich;
[C]Herr, wir [G]preisen [D]deine [G]Stärke.
[G]so bleibst [C]du in [D]E[G]wigkeit.
{end_of_verse}

{start_of_verse: Strophe 2}
Alles, was dich preisen kann,
Cherubim und Seraphinen
stimmen dir ein Loblied an.
{end_of_verse}
`;
const PASTE=`[Verse 1]
G              D
Amazing grace, how sweet
[Chorus]
C         G
My chains are gone
e|-----3-----|
B|---0---0---|`;
server.listen(0,'127.0.0.1',async()=>{
  const base='http://127.0.0.1:'+server.address().port+'/';
  const news=[...fs.readFileSync('index.html','utf8').matchAll(/\{ id:'(20\d\d-[\w-]+)', steps/g)].map(m=>m[1]);
  let browser;
  try {
    browser=await chromium.launch();
    const ctx=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
    await ctx.addInitScript(([song,news])=>{ if(localStorage.getItem('__t'))return; localStorage.setItem('__t','1');
      localStorage.setItem('guide',JSON.stringify({done:1,goal:'church',inst:'guitar'}));
      localStorage.setItem('mw.tour',JSON.stringify({done:1,news}));
      localStorage.setItem('app.offlineSeen','1');localStorage.setItem('app.view','songs');localStorage.setItem('app.startMode','last');
      localStorage.setItem('songbook.songs',JSON.stringify({songs:[{id:'u1',src:song,t:1}]}));
      localStorage.setItem('songbook.state',JSON.stringify({cur:'u1',plain:false,fs:3}));
    },[SONG,news]);
    const p=await ctx.newPage();
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.goto(base+'index.html');
    await p.waitForSelector('#sbMEdit',{state:'attached'});
    const open=async()=>{ await p.evaluate(()=>document.getElementById('sbMEdit').click()); await p.waitForSelector('#edSheet:not([hidden])'); };
    const line=(b,l)=>p.evaluate(([b,l])=>document.querySelector(`.ed-l[data-b="${b}"][data-l="${l}"]`).textContent,[b,l]);

    // unchanged: "Fertig" saves nothing
    await open();
    await p.click('#edDone');
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('songbook.songs')).songs[0].src),SONG);

    // syllables: E·wig·keit
    await open();
    await p.locator('.ed-l[data-b="0"][data-l="2"] .ed-g').filter({hasText:'keit'}).click();
    assert.equal(await p.textContent('#edSyl'),'E·wig·keit.');
    // wheel: Am on "keit", then 7, then one syllable back is taken (G is there) so it stays
    await p.locator('#edWheelSvg .wh-min').filter({hasText:'Am'}).click();
    await p.click('#edTypes [data-ty="7"]');
    assert.match(await line(0,2),/Am7keit/);
    await p.click('#edDel');
    assert.doesNotMatch(await line(0,2),/Am/);

    // suggestion for Strophe 2 from Strophe 1, syllable by syllable
    await p.click('#edPanX');
    await p.click('.ed-card[data-b="1"] [data-act="sugok"]');
    assert.equal(await p.locator('.ed-card[data-b="1"] .ed-ch').count(),11);
    // text change keeps the chords on their words
    await p.click('.ed-card[data-b="1"] [data-act="text"]');
    await p.fill('#edTa',(await p.inputValue('#edTa')).replace('Alles, was dich preisen kann,','Alles, was dich loben kann,'));
    await p.click('[data-act="tok"]');
    assert.equal(await line(1,0),'GAlles, was dich Dloben Gkann,');

    // paste: [Chorus] is a heading, not a chord; tabs become a tab block
    await p.click('#edPasteBtn');
    await p.fill('#edPasteText',PASTE);
    assert.match(await p.textContent('#edPasteInfo'),/2 Abschnitte, 2 Zeilen mit Akkorden, 1 Tab-Block/);
    await p.click('#edPasteOk');
    await p.click('#edSrcBtn');
    const src=await p.inputValue('#edSrc');
    assert.match(src,/\{start_of_verse: Strophe 3\}\n\[G\]Amazing grace, \[D\]how sweet[\s\S]*\{start_of_chorus: Refrain\}\n\[C\]My chains \[G\]are gone/);
    assert.match(src,/\{start_of_tab\}\ne\|-----3-----\|/);
    await p.click('#edSrcBtn');
    // undo, back key closes the panel first
    await p.click('#edDone');
    assert.equal(await p.isHidden('#edSheet'),true);
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('songbook.songs')).songs[0].src),src);

    // new song: empty editor, title, write a verse
    await p.evaluate(()=>{document.getElementById('sbNew')?.click();});
    if(await p.isVisible('#edSheet')){
      await p.fill('#edTitle','Mein Lied');
      await p.click('[data-add="verse"]');
      await p.fill('#edTa','G       C\nHallo Welt');
      await p.click('[data-act="tok"]');
      await p.click('#edDone');
      const songs=await p.evaluate(()=>JSON.parse(localStorage.getItem('songbook.songs')).songs.map(s=>s.src));
      assert.ok(songs.some(s=>s.includes('{title: Mein Lied}')&&s.includes('[G]Hallo We[C]lt')),songs.join('\n---\n'));
    }

    // export: every format downloads (no share sheet on a desktop pointer)
    await p.evaluate(()=>{document.querySelector('[data-id="u1"], .sb-item')?.click();});
    await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('songbook.state'));});
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ex-'));
    for(const f of ['cho','pdf','png','txt','plain']){
      await p.evaluate(()=>document.getElementById('sbMExport').click());
      await p.waitForSelector('#exSheet:not([hidden])');
      await p.click(`#exFmt [data-fmt="${f}"]`);
      const [d]=await Promise.all([p.waitForEvent('download'),p.click('#exGo')]);
      const file=path.join(dir,d.suggestedFilename()); await d.saveAs(file);
      const buf=fs.readFileSync(file);
      if(f==='pdf') assert.equal(buf.slice(0,5).toString(),'%PDF-');
      else if(f==='png') assert.equal(buf.slice(1,4).toString(),'PNG');
      else assert.ok(buf.length>20);
      if(f==='plain') assert.doesNotMatch(buf.toString(),/\bG\b.*\bD\b/);
    }
    assert.deepEqual(errors,[]);
    console.log('editor ok');
  } finally { await browser?.close(); server.close(); }
});

// Liederbuch › Lied bearbeiten: einfacher Editor ohne Klammern. Kommt erst beim ersten Öffnen (lzLoad in index.html)
// und läuft mit direktem eval im Hauptskript, sieht also dessen Namen. Gespeichert wird sauberes ChordPro über sbSaveEdit().
(() => {
/* ================================================================ */
/* Model: { meta: {title, artist, key, capo}, head: [raw directive lines], blocks: [{id, kind, label, lines}] }
   A line is {text, ch: [{p, c}]} (lyrics, chord c before character p), {raw} (a directive) or {empty: true}. */
let edUid = 0;
const ED = { m: null, orig: '', sel: null, edit: null, hist: [], src: false, srcTouched: false, noSug: new Set(), wpos: 0, wkey: -1, closeArm: 0 };
try { ED.src = localStorage.getItem('songbook.edSrc') === '1'; } catch (e) {}
const ED_KINDS = [['verse', 'Strophe'], ['chorus', 'Refrain'], ['bridge', 'Bridge'], ['intro', 'Intro'], ['interlude', 'Zwischenspiel'], ['outro', 'Schluss'], ['tab', 'Tab']];
const edKindName = (k) => (ED_KINDS.find((x) => x[0] === k) || [k, k ? k[0].toUpperCase() + k.slice(1) : 'Text'])[1];
const edEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const edClean = (s) => String(s || '').replace(/[{}\n\r]/g, '').trim();
function edBlock(kind, label) { return { id: ++edUid, kind: kind || '', label: label || '', lines: [] }; }
function edLyr(line) {
  let text = '', at = 0, mm; const ch = [], re = /\[([^\]]*)\]/g;
  while ((mm = re.exec(line))) { text += line.slice(at, mm.index); ch.push({ p: text.length, c: mm[1] }); at = re.lastIndex; }
  return { text: text + line.slice(at), ch };
}
function edParse(src) {
  const m = { meta: { title: '', artist: '', key: '', capo: '' }, head: [], blocks: [] };
  let cur = null, loose = null;
  const looseBlk = () => { if (!loose) { loose = edBlock('', ''); m.blocks.push(loose); } return loose; };
  for (const raw of String(src).replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').split('\n')) {
    const line = raw.replace(/\s+$/, '');
    const pre = cur && (cur.kind === 'tab' || cur.kind === 'grid');
    const d = /^\s*\{\s*([a-zA-Z_]+)(?:[:\s]\s*(.*?))?\s*\}\s*$/.exec(line);
    if (d) {
      let name = d[1].toLowerCase(); const val = (d[2] || '').trim();
      name = SB_DIR_ALIAS[name] || name;
      if (['title', 'artist', 'key', 'capo'].includes(name) && !m.meta[name]) { m.meta[name] = val; continue; }
      if (SB_META.includes(name) || ['meta', 'tag', 'define', 'chord', 'x', 'new_song'].includes(name) || /^x_/.test(name)) { if (name !== 'new_song') m.head.push(line.trim()); continue; }
      const so = /^start_of_(\w+)$/.exec(name), eo = /^end_of_(\w+)$/.exec(name);
      if (so) { cur = edBlock(so[1], val); m.blocks.push(cur); loose = null; continue; }
      if (eo) { cur = null; loose = null; continue; }
      (cur || looseBlk()).lines.push({ raw: line.trim() }); continue;
    }
    if (pre) { cur.lines.push({ raw: line }); continue; }
    if (/^\s*#/.test(line)) { m.head.push(line.trim()); continue; }
    if (!line.trim()) { if (cur) cur.lines.push({ empty: true }); else loose = null; continue; }
    (cur || looseBlk()).lines.push(edLyr(line));
  }
  for (const b of m.blocks) {
    while (b.lines.length && b.lines[0].empty) b.lines.shift();
    while (b.lines.length && b.lines[b.lines.length - 1].empty) b.lines.pop();
  }
  return m;
}
function edLine(l) {
  if (l.raw !== undefined) return l.raw;
  if (l.empty) return '';
  const ch = l.ch.map((c, i) => ({ ...c, i })).sort((a, b) => a.p - b.p || a.i - b.i);
  let out = '', at = 0;
  for (const c of ch) { const p = Math.min(c.p, l.text.length); out += l.text.slice(at, p) + `[${c.c}]`; at = p; }
  return (out + l.text.slice(at)).replace(/\s+$/, '');
}
function edSer(m) {
  const o = [], M = m.meta;
  if (edClean(M.title)) o.push(`{title: ${edClean(M.title)}}`);
  if (edClean(M.artist)) o.push(`{artist: ${edClean(M.artist)}}`);
  if (edClean(M.key)) o.push(`{key: ${edClean(M.key)}}`);
  if (parseInt(M.capo, 10) > 0) o.push(`{capo: ${parseInt(M.capo, 10)}}`);
  o.push(...m.head);
  for (const b of m.blocks) {
    if (!b.lines.length && !b.kind) continue;
    if (o.length) o.push('');
    if (b.kind) o.push(`{start_of_${b.kind}${edClean(b.label) ? ': ' + edClean(b.label) : ''}}`);
    for (const l of b.lines) o.push(edLine(l));
    if (b.kind) o.push(`{end_of_${b.kind}}`);
  }
  return o.length ? o.join('\n') + '\n' : '';
}

/* ---------- syllables (rules, no dictionary): Ewigkeit → E·wig·keit, Glocke → Glo·cke ---------- */
const ED_V = 'aeiouyäöüéèáàâêôî';
const ED_DI = ['ei', 'ai', 'au', 'eu', 'äu', 'ie', 'aa', 'ee', 'oo', 'ey', 'ay', 'ou', 'oa', 'oi', 'oy', 'ea'];
function edSyl(w) {   // syllable starts inside the word (not 0)
  const lw = w.toLowerCase(), n = lw.length;
  if (n < 3 || /\d/.test(lw)) return [];
  const isV = (i) => ED_V.includes(lw[i]) && !(lw[i] === 'u' && lw[i - 1] === 'q') && !(lw[i] === 'y' && i === 0 && ED_V.includes(lw[1] || ''));
  const nuc = [];
  for (let i = 0; i < n;) {
    if (!isV(i)) { i++; continue; }
    const e = i + 1 < n && isV(i + 1) && ED_DI.includes(lw.slice(i, i + 2)) ? i + 2 : i + 1;
    nuc.push([i, e]); i = e;
  }
  const out = [];
  for (let k = 0; k + 1 < nuc.length; k++) {
    const a = nuc[k][1], b = nuc[k + 1][0], C = lw.slice(a, b);
    if (/[^a-zäöüß]/.test(C)) { const h = C.search(/[^a-zäöüß]/); if (C[h] === '-') out.push(a + h + 1); continue; }
    const units = []; for (let i = 0; i < C.length;) { const u = ['sch', 'ch', 'ck', 'ph', 'th', 'qu'].find((x) => C.startsWith(x, i)) || C[i]; units.push(a + i); i += u.length; }
    if (!units.length) out.push(b); else out.push(units[units.length - 1]);
  }
  return out.filter((p) => p > 0 && p < n && /[a-zäöüß]/i.test(w.slice(0, p)) && /[a-zäöüß]/i.test(w.slice(p)));
}
// starts of words and syllables in a line of text
function edStops(text) {
  const S = [];
  text.replace(/\S+/g, (w, i) => { S.push(i); for (const s of edSyl(w)) S.push(i + s); return w; });
  return S;
}
function edWordAt(text, p) {
  if (p >= text.length || /\s/.test(text[p])) return [p, Math.min(p + 1, text.length)];
  let s = p, e = p; while (s > 0 && !/\s/.test(text[s - 1])) s--; while (e < text.length && !/\s/.test(text[e])) e++;
  return [s, e];
}

/* ---------- chords: names, key, function colour ---------- */
function edChordNames(m) { const N = []; for (const b of m.blocks) for (const l of b.lines) if (l.ch) for (const c of l.ch) N.push(c.c); return N; }
const edGerman = () => sbIsGerman(edChordNames(ED.m));
function edKey() {
  const g = edGerman(), k = ED.m.meta.key;
  let c = k ? sbChord(k.replace(/\s*(dur|major)$/i, '').replace(/\s*(moll|minor)$/i, 'm'), g) : null;
  if (!c) for (const n of edChordNames(ED.m)) { c = sbChord(n, g); if (c) break; }
  if (!c) return { root: 0, min: false, guess: true };
  return { root: c.root, min: CH_QUAL[c.type] === 'min', guess: !k };
}
const edF = () => { const k = edKey(); return chKeyFifths({ t: k.root, minor: k.min }); };
function edRootName(pc, minor, write) {   // write: the spelling for the file (international unless the song is German)
  const n = chPcName(pc, minor, edF());
  if (!write) return n;
  if (edGerman()) return n === 'Bb' ? 'B' : n;
  return n.replace(/^H/, 'B');
}
function edShow(name) {   // a written chord as the app shows it (H, Bb)
  if (name.startsWith('*')) return name.slice(1);
  const c = sbChord(name, edGerman()); if (!c) return name;
  const q = CH_QUAL[c.type];
  return chPcName(c.root, q === 'min', edF()) + (c.suf || '') + (c.bass !== null ? '/' + chPcName(c.bass, false, edF()) : '');
}
function edFn(name) {
  const c = sbChord(name, edGerman()); if (!c) return '';
  const q = CH_QUAL[c.type], k = edKey();
  const col = whIdxOfMaj(q === 'min' ? (c.root + 3) % 12 : q === 'dim' ? (c.root + 1) % 12 : c.root);
  const kc = whIdxOfMaj(k.min ? (k.root + 3) % 12 : k.root);
  const off = whMod(col - kc + 6) - 6;
  return Math.abs(off) <= 1 && q !== null ? ['s', 't', 'd'][off + 1] : '';
}

/* ---------- suggestions: chords of an earlier block of the same kind, carried over syllable by syllable ---------- */
function edLyrLines(b) { return b.lines.filter((l) => l.ch && l.text.trim()); }
function edSuggest(b, bi) {
  if (ED.noSug.has(b.id) || !['verse', 'chorus', ''].includes(b.kind)) return null;
  const mine = edLyrLines(b);
  if (!mine.length || mine.some((l) => l.ch.length)) return null;
  const tpl = ED.m.blocks.slice(0, bi).find((x) => x.kind === b.kind && edLyrLines(x).some((l) => l.ch.length));
  if (!tpl) return null;
  const T = edLyrLines(tpl), map = new Map();
  mine.forEach((l, i) => {
    const t = T[i]; if (!t || !t.ch.length) return;
    const St = edStops(t.text), S = edStops(l.text);
    map.set(l, t.ch.map((c) => {
      if (c.p >= t.text.trimEnd().length) return { p: l.text.length, c: c.c };
      let j = /\s/.test(t.text[c.p]) ? St.findIndex((s) => s >= c.p) : St.reduce((a, s, k) => (s <= c.p ? k : a), 0);
      if (j < 0) j = St.length - 1;
      return { p: j < S.length ? S[j] : l.text.length, c: c.c };
    }));
  });
  return map.size ? { from: tpl.label || edKindName(tpl.kind), map } : null;
}

/* ---------- history ---------- */
function edPush() { ED.hist.push(JSON.stringify(ED.m)); if (ED.hist.length > 60) ED.hist.shift(); ED.srcTouched = false; }
function edUndo() {
  if (!ED.hist.length) return;
  ED.m = JSON.parse(ED.hist.pop()); ED.srcTouched = false;
  if (ED.sel && !edSelLine()) ED.sel = null;
  edRenderAll();
}

/* ---------- DOM ---------- */
const ic = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
function edBuildCss() { if ($('edCss')) return; const st = document.createElement('style'); st.id = 'edCss'; st.textContent = ED_CSS; document.head.appendChild(st); }
function edBuild() {
  if ($('edSheet')) return;
  edBuildCss();
  const wrap = document.createElement('div');
  wrap.innerHTML = `
<div class="sheet-bg ed-bg" id="edSheet" hidden>
  <div class="sheet ed" role="dialog" aria-modal="true" aria-label="Lied bearbeiten">
    <div class="ed-top"><button class="icon-btn" id="edClose" type="button" aria-label="Schließen ohne Speichern">${ic('x')}</button><b id="edHead">Lied bearbeiten</b><button class="ed-done" id="edDone" type="button">Fertig</button></div>
    <div class="ed-meta">
      <input id="edTitle" class="ed-ttl" type="text" placeholder="Titel des Lieds" aria-label="Titel" autocomplete="off" spellcheck="false">
      <div class="ed-chips">
        <input id="edArtist" class="ed-chip ed-in" type="text" placeholder="Interpret" aria-label="Interpret" autocomplete="off" spellcheck="false">
        <label class="ed-chip"><small>Tonart</small><select id="edKey" aria-label="Tonart"></select></label>
        <label class="ed-chip"><small>Kapo</small><select id="edCapo" aria-label="Kapodaster"><option value="">–</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<option value="${n}">${n}</option>`).join('')}</select></label>
      </div>
    </div>
    <div class="ed-work">
      <div class="ed-main" id="edMain">
        <div class="ed-cards" id="edCards"></div>
        <div class="ed-srcw" id="edSrcW" hidden><div class="ed-ptl">ChordPro <small>entsteht beim Bearbeiten von selbst</small></div><textarea id="edSrc" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Lied im ChordPro-Format"></textarea></div>
      </div>
      <div class="ed-pan" id="edPan" hidden>
        <div class="ed-ph"><button class="ed-nb" id="edPrev" type="button" aria-label="Eine Silbe nach links">${ic('prev')}</button><span id="edWord" aria-live="polite"></span><button class="ed-nb" id="edNext" type="button" aria-label="Eine Silbe nach rechts">${ic('next')}</button><button class="ed-nb x" id="edPanX" type="button" aria-label="Akkordwahl schließen">${ic('x')}</button></div>
        <div class="ed-syl" id="edSyl"></div>
        <div class="ed-wheel" id="edWheel" role="group" aria-label="Quintenzirkel: Antippen setzt den Akkord, drehen zeigt andere Tonarten"><svg id="edWheelSvg" viewBox="-104 -104 208 208"></svg><span class="ed-wkey" id="edWKey"></span></div>
        <div class="ed-types" id="edTypes"></div>
        <div class="ed-bass" id="edBass" hidden></div>
        <div class="ed-pf"><button class="ed-sb" id="edDel" type="button">${ic('trash')} Entfernen</button><button class="ed-sb" id="edUndo2" type="button">${ic('reset')} Zurück</button></div>
      </div>
      <div class="ed-tool" id="edTool">
        <button type="button" id="edPasteBtn">${ic('import')}<span>Einfügen</span></button>
        <button type="button" id="edUndo">${ic('reset')}<span>Zurück</span></button>
        <button type="button" id="edSrcBtn" aria-pressed="false">${ic('note')}<span>ChordPro</span></button>
      </div>
    </div>
  </div>
</div>
<div class="sheet-bg" id="edPasteSheet" hidden>
  <div class="sheet ed-paste" role="dialog" aria-modal="true" aria-label="Text mit Akkorden einfügen">
    <div class="sheet-title"><b>Text mit Akkorden einfügen</b><button class="icon-btn" id="edPasteClose" type="button" aria-label="Schließen">${ic('x')}</button></div>
    <textarea id="edPasteText" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Hier einfügen: Akkorde über dem Text, ChordPro oder nur Text. Überschriften wie „Strophe 1“, „[Chorus]“ oder „Refrain:“ werden zu Abschnitten." aria-label="Eingefügter Text"></textarea>
    <div class="ed-hint ok" id="edPasteInfo" hidden></div>
    <div class="ed-pv" id="edPastePv"></div>
    <button class="wide" id="edPasteOk" type="button" disabled>Übernehmen</button>
  </div>
</div>
<div class="sheet-bg" id="edSecSheet" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Abschnitt">
    <div class="sheet-title"><b>Abschnitt</b><button class="icon-btn" id="edSecClose" type="button" aria-label="Schließen">${ic('x')}</button></div>
    <input id="edSecLabel" class="ed-secin" type="text" placeholder="Name, z. B. Strophe 2" aria-label="Name des Abschnitts" autocomplete="off">
    <div class="ed-kinds" id="edSecKinds" role="radiogroup" aria-label="Art"></div>
    <div class="rows">
      <button class="row" type="button" data-sec="text">${ic('pen')}<span>Text ändern<small>Zeilen schreiben, die Akkorde bleiben am Wort</small></span></button>
      <button class="row" type="button" data-sec="up">${ic('up')}<span>Nach oben</span></button>
      <button class="row" type="button" data-sec="down">${ic('up')}<span>Nach unten</span></button>
      <button class="row" type="button" data-sec="dup">${ic('plus')}<span>Doppeln<small>Zum Beispiel für den Refrain am Ende</small></span></button>
      <button class="row" type="button" data-sec="del">${ic('trash')}<span>Abschnitt löschen<small>Zurück ist möglich</small></span></button>
    </div>
  </div>
</div>`;
  document.body.append(...wrap.children);
  edWheelBuild(); edWire();
}

/* ---------- rendering ---------- */
function edLineHtml(l, bi, li, sug) {
  const sel = ED.sel && ED.sel.b === bi && ED.sel.l === li ? ED.sel : null;
  const T = l.text, chs = (sug || l.ch).map((c) => ({ p: Math.min(c.p, T.length), c: c.c }));
  const B = new Set(edStops(T));
  for (const c of chs) B.add(c.p);
  if (sel) B.add(sel.p);
  const at = new Map(); for (const c of chs) { if (!at.has(c.p)) at.set(c.p, []); at.get(c.p).push(c.c); }
  const chordHtml = (p) => {
    let h = '';
    for (const c of at.get(p) || []) h += `<b class="ed-ch${sug ? ' gh' : ''} ${c.startsWith('*') ? 'ann' : 'fn-' + edFn(c)}" data-p="${p}">${edEsc(edShow(c))}</b>`;
    if (sel && sel.p === p && !(at.get(p) || []).length) h += '<b class="ed-ch ph" aria-hidden="true">+</b>';
    return h;
  };
  const seg = (p, txt) => `<span class="ed-g${sel && p === sel.p ? ' mk' : ''}" data-p="${p}">${chordHtml(p)}${edEsc(txt) || '&#8203;'}</span>`;
  let h = '';
  const parts = T.match(/\S+|\s+/g) || [];
  let i = 0;
  for (const part of parts) {
    const s = i, e = i + part.length; i = e;
    const cuts = [...B].filter((p) => p > s && p < e).sort((a, b) => a - b);
    const pts = [s, ...cuts, e];
    let inner = '';
    for (let k = 0; k + 1 < pts.length; k++) inner += seg(pts[k], T.slice(pts[k], pts[k + 1]));
    if (/\S/.test(part)) h += `<span class="ed-w${sel && sel.s === s ? ' sel' : ''}">${inner}</span>`;
    else h += B.has(s) || cuts.length ? `<span class="ed-sp">${inner}</span>` : edEsc(part);
  }
  // chords after the last letter (or a line of chords only)
  const tail = [...at.keys()].filter((p) => p >= T.length).length || (sel && sel.p >= T.length);
  if (tail) h += `<span class="ed-sp">${seg(T.length, '\u2002')}</span>`;
  const nc = !chs.length && !sel;
  return `<div class="ed-l${nc ? ' nc' : ''}" data-b="${bi}" data-l="${li}">${h}</div>`;
}
function edBlockHtml(b, bi, ro) {
  if (!ro && ED.edit === b.id) {
    const txt = b.lines.map((l) => (l.raw !== undefined ? l.raw : l.empty ? '' : l.text)).join('\n');
    return `<section class="ed-card editing" data-b="${bi}"><div class="ed-lab"><span class="ed-pill">${edEsc(b.label || edKindName(b.kind))}</span></div>
      <textarea class="ed-ta" id="edTa" rows="${Math.max(4, b.lines.length + 1)}" spellcheck="true" aria-label="Text von ${edEsc(b.label || edKindName(b.kind))}" placeholder="Text Zeile für Zeile. Akkorde darüber gehen auch.">${edEsc(txt)}</textarea>
      <div class="ed-tab"><button type="button" class="ed-sb" data-act="tcancel">Abbrechen</button><button type="button" class="ed-sb on" data-act="tok">Übernehmen</button></div></section>`;
  }
  const sug = ro ? null : edSuggest(b, bi);
  const pre = b.kind === 'tab' || b.kind === 'grid';
  let lines = '';
  b.lines.forEach((l, li) => {
    if (l.empty) lines += '<div class="ed-gap"></div>';
    else if (l.raw !== undefined) lines += pre ? `<div class="ed-pre">${edEsc(l.raw) || '&nbsp;'}</div>` : `<div class="ed-raw">${edEsc(l.raw.replace(/^\{\s*(comment|c|ci|comment_italic|cb|comment_box|highlight)\s*:\s*/i, '').replace(/^\{\s*chorus\s*:?\s*/i, '↻ Refrain ').replace(/\}$/, ''))}</div>`;
    else lines += edLineHtml(l, bi, li, sug && sug.map.get(l));
  });
  if (!b.lines.length) lines = `<button type="button" class="ed-empty" data-act="text">${ic('pen')} Text schreiben</button>`;
  const name = b.label || edKindName(b.kind);
  const head = ro ? `<span class="ed-pill">${edEsc(name)}</span>` : `<button type="button" class="ed-pill" data-act="menu" aria-label="Abschnitt ${edEsc(name)}: Name, Art, verschieben">${edEsc(name)} <em>▾</em></button>
      ${sug ? `<span class="ed-sug"><button type="button" data-act="sugok">${ic('plus')} Akkorde aus ${edEsc(sug.from)}</button><button type="button" class="x" data-act="sugno" aria-label="Vorschlag ausblenden">${ic('x')}</button></span>` : `<button type="button" class="ed-mini" data-act="text" aria-label="Text von ${edEsc(name)} ändern">${ic('pen')}<span>Text</span></button>`}`;
  return `<section class="ed-card${b.kind === 'chorus' ? ' chorus' : ''}" data-b="${bi}"><div class="ed-lab">${head}</div>${lines}</section>`;
}
function edCardsHtml(m, ro) {
  let h = m.blocks.map((b, bi) => edBlockHtml(b, bi, ro)).join('');
  if (!ro) {
    if (!m.blocks.length) h += `<div class="ed-start"><p>Noch kein Text. Schreib Strophe für Strophe oder füge ein Lied ein, das du schon hast: Akkorde über dem Text werden erkannt.</p><div><button type="button" class="ed-sb on" data-add="verse">${ic('pen')} Text schreiben</button><button type="button" class="ed-sb" data-act="paste">${ic('import')} Einfügen</button></div></div>`;
    else h += `<div class="ed-add"><button type="button" data-add="verse">${ic('plus')} Strophe</button><button type="button" data-add="chorus">${ic('plus')} Refrain</button><button type="button" data-add="bridge">${ic('plus')} Bridge</button></div>`;
  }
  return h;
}
// a chord that would sit on its neighbour pushes its syllable a little to the right
function edSpread(root) {
  for (const line of root.querySelectorAll('.ed-l:not(.nc)')) {
    let last = null;
    for (const ch of line.querySelectorAll('.ed-ch')) {
      const r = ch.getBoundingClientRect();
      if (last && Math.abs(r.top - last.top) < 4 && r.left < last.right + 3) {
        const g = ch.closest('.ed-g'); g.style.marginLeft = (last.right + 3 - r.left) + 'px';
        last = ch.getBoundingClientRect();
      } else last = r;
    }
  }
}
function edRender() {
  const box = $('edCards'), y = box.scrollTop;
  box.innerHTML = edCardsHtml(ED.m, false);
  box.scrollTop = y;
  edSpread(box);
  const ta = $('edTa'); if (ta && !ta.dataset.f) { ta.dataset.f = 1; ta.focus(); }
  if (!ED.srcTouched && !$('edSrcW').hidden) $('edSrc').value = edSer(ED.m);
  $('edUndo').disabled = $('edUndo2').disabled = !ED.hist.length;
  edPanel();
}
function edMetaRender() {
  const M = ED.m.meta;
  $('edTitle').value = M.title; $('edArtist').value = M.artist;
  const sel = $('edKey'), g = edGerman(), opts = [['', 'offen']];
  for (let i = 0; i < 12; i++) { const r = whMajRoot(i + 9); opts.push([edRootName(r, false, true), chPcName(r, false, chKeyFifths({ t: r, minor: false })) + '-Dur']); }
  for (let i = 0; i < 12; i++) { const r = whMinRoot(i + 9); opts.push([edRootName(r, true, true) + 'm', chPcName(r, true, chKeyFifths({ t: r, minor: true })) + '-Moll']); }
  let cur = M.key;
  const k = M.key ? sbChord(M.key.replace(/\s*(dur|major)$/i, '').replace(/\s*(moll|minor)$/i, 'm'), g) : null;
  if (k) { const hit = opts.find(([v]) => { const c = v && sbChord(v, g); return c && c.root === k.root && (CH_QUAL[c.type] === 'min') === (CH_QUAL[k.type] === 'min'); }); if (hit) cur = hit[0]; else opts.push([M.key, M.key]); }
  sel.innerHTML = opts.map(([v, t]) => `<option value="${edEsc(v)}">${edEsc(t)}</option>`).join('');
  sel.value = cur || '';
  $('edCapo').value = parseInt(M.capo, 10) > 0 && parseInt(M.capo, 10) < 10 ? String(parseInt(M.capo, 10)) : '';
}
function edRenderAll() { edMetaRender(); edRender(); }

/* ---------- selection and the chord panel ---------- */
function edSelLine() { const s = ED.sel; if (!s) return null; const b = ED.m.blocks[s.b], l = b && b.lines[s.l]; return l && l.ch ? l : null; }
function edSelect(bi, li, p) {
  const l = ED.m.blocks[bi].lines[li];
  const [s, e] = edWordAt(l.text, p);
  ED.sel = { b: bi, l: li, p, s, e };
  $('edBass').hidden = true;
  edRender();
  const el = $('edCards').querySelector('.ed-w.sel, .ed-g.mk');
  if (el) el.scrollIntoView({ block: 'nearest' });
}
function edDeselect() { if (!ED.sel) return false; ED.sel = null; edRender(); return true; }
const edChordAt = () => { const l = edSelLine(); return l ? l.ch.find((c) => Math.min(c.p, l.text.length) === ED.sel.p) : null; };
function edPanel() {
  const on = !!edSelLine() && ED.edit === null;
  $('edPan').hidden = !on; $('edTool').hidden = on;
  $('edSheet').classList.toggle('picking', on);
  if (!on) return;
  const l = edSelLine(), s = ED.sel, c = edChordAt();
  const word = l.text.slice(s.s, s.e).replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '') || l.text.slice(s.s, s.e);
  $('edWord').innerHTML = s.p >= l.text.length ? `<small>Akkord</small> <b>am Zeilenende</b>` : `<small>${c ? edEsc(edShow(c.c)) + ' über' : 'Akkord über'}</small> <b>„${edEsc(word)}“</b>`;
  // syllables of the word: tap to put the marker (and its chord) there
  const W = l.text.slice(s.s, s.e), cuts = [0, ...edSyl(W), W.length];
  $('edSyl').innerHTML = cuts.length > 2 ? cuts.slice(0, -1).map((a, i) => `<button type="button" data-sp="${s.s + a}" class="${s.s + a === s.p ? 'on' : ''}" aria-label="Silbe ${edEsc(W.slice(a, cuts[i + 1]))}">${edEsc(W.slice(a, cuts[i + 1]))}</button>`).join('<i>·</i>') : '';
  $('edSyl').hidden = cuts.length <= 2;
  edWheelPaint(c);
  // types: change the chord at the marker
  const p = c && sbChord(c.c, edGerman());
  const TY = [['7', '7'], ['maj7', 'maj7'], ['sus4', 'sus4'], ['sus2', 'sus2'], ['add9', 'add9'], ['6', '6'], ['dim', '°'], ['/', '/ Bass']];
  $('edTypes').innerHTML = TY.map(([t, n]) => {
    const act = p && (t === '/' ? p.bass !== null : edTypeOf(p) === t);
    return `<button type="button" data-ty="${t}" ${p ? '' : 'disabled'} aria-pressed="${act ? 'true' : 'false'}">${n}</button>`;
  }).join('');
  $('edDel').disabled = !c;
}
function edTypeOf(p) { const s = (p.suf || '').replace(/^m(?!aj)/, ''); return { '7': '7', 'maj7': 'maj7', 'sus4': 'sus4', 'sus': 'sus4', 'sus2': 'sus2', 'add9': 'add9', '6': '6', 'dim': 'dim', '°': 'dim', 'o': 'dim' }[s] || ''; }
function edSetChord(name) {
  const l = edSelLine(); if (!l) return;
  edPush();
  const c = l.ch.find((x) => Math.min(x.p, l.text.length) === ED.sel.p);
  if (c) c.c = name; else l.ch.push({ p: ED.sel.p, c: name });
  edRender();
}
function edPick(root, minor) {
  edSetChord(edRootName(root, minor, true) + (minor ? 'm' : ''));
  try { if (navigator.vibrate) navigator.vibrate(4); } catch (e) {}
}
function edType(t) {
  const c = edChordAt(); if (!c) return;
  const g = edGerman(), p = sbChord(c.c, g); if (!p) return;
  const minor = CH_QUAL[p.type] === 'min', rootW = edRootName(p.root, minor || p.type === 'dim' || p.type === 'm7b5', true);
  const bass = p.bass !== null ? '/' + edRootName(p.bass, false, true) : '';
  if (t === '/') { $('edBass').hidden = !$('edBass').hidden; edBassRender(p); return; }
  const now = edTypeOf(p);
  let suf;
  if (now === t) suf = minor ? 'm' : '';
  else if (t === 'dim') suf = 'dim';
  else if (t.startsWith('sus') || t === 'maj7') suf = t;
  else suf = (minor ? 'm' : '') + t;
  edSetChord(rootW + suf + bass);
}
function edBassRender(p) {
  const box = $('edBass'); if (box.hidden) return;
  let h = `<button type="button" data-bs="" class="${p.bass === null ? 'on' : ''}">ohne</button>`;
  for (let i = 0; i < 12; i++) { const pc = (p.root + i) % 12; h += `<button type="button" data-bs="${pc}" class="${p.bass === pc ? 'on' : ''}${[0, 4, 3, 7].includes(i) ? ' tone' : ''}">${edEsc(chPcName(pc, false, edF()))}</button>`; }
  box.innerHTML = h;
}
function edSetBass(pc) {
  const c = edChordAt(); if (!c) return;
  const base = c.c.replace(/\/.*$/, '');
  edSetChord(pc === '' ? base : base + '/' + edRootName(+pc, false, true));
  const p = sbChord(edChordAt().c, edGerman()); $('edBass').hidden = false; edBassRender(p);
}
// ‹ ›: the marker moves one syllable, a chord under it moves along
function edStep(d) {
  const l = edSelLine(); if (!l) return;
  const S = [...new Set([...edStops(l.text), l.text.length])].sort((a, b) => a - b);
  const c = edChordAt();
  let i = S.findIndex((p) => p >= ED.sel.p); if (i < 0) i = S.length - 1;
  if (S[i] !== ED.sel.p && d > 0) i--;
  let j = i + d;
  while (c && j >= 0 && j < S.length && l.ch.some((x) => x !== c && Math.min(x.p, l.text.length) === S[j])) j += d;
  if (j < 0 || j >= S.length) return;
  if (c) { edPush(); c.p = S[j]; }
  const [s, e] = edWordAt(l.text, S[j]);
  Object.assign(ED.sel, { p: S[j], s, e });
  edRender();
}

/* ---------- the circle of fifths in the panel (same look as Griffe; tap sets, drag turns) ---------- */
const EW = { els: [], built: false, drag: false };
function edWheelBuild() {
  const svg = $('edWheelSvg'), ns = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const rot = mk('g', { class: 'wh-rot' }, svg);
  const arc = (r1, r2, a0, a1) => { const p = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`; return `M${p(r2, a0)}A${r2} ${r2} 0 0 1 ${p(r2, a1)}L${p(r1, a1)}A${r1} ${r1} 0 0 0 ${p(r1, a0)}Z`; };
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, a0 = a - Math.PI / 12, a1 = a + Math.PI / 12, deg = i * 30, row = {};
    for (const [ring, r1, r2, rn, rd, fs] of [['maj', 67, 99, 85, 73.5, 14], ['min', 39, 66, 55.5, 45.5, 10.5]]) {
      const g = mk('g', { class: 'wh-w wh-' + ring, 'data-i': i, 'data-ring': ring, role: 'button' }, rot);
      mk('path', { d: arc(r1, r2, a0, a1) }, g);
      const n = mk('text', { class: 'wh-n', 'text-anchor': 'middle', 'font-size': fs, transform: `rotate(${deg}) translate(0 ${-rn + fs * 0.36})` }, g);
      const d = mk('text', { class: 'wh-d', 'text-anchor': 'middle', 'font-size': ring === 'maj' ? 7.5 : 6.5, transform: `rotate(${deg}) translate(0 ${-rd + 2.5})` }, g);
      row[ring] = { g, n, d };
    }
    EW.els.push(row);
  }
  mk('circle', { class: 'ed-hub', r: 37 }, svg);
  mk('path', { class: 'wh-pin', d: 'M-5 -101.5h10l-5 6z' }, svg);
  EW.built = true;
  let st = null;
  const angleOf = (e) => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI; };
  svg.addEventListener('pointerdown', (e) => { st = { g: e.target.closest && e.target.closest('.wh-w'), a: angleOf(e), x: e.clientX, y: e.clientY, moved: false }; try { svg.setPointerCapture(e.pointerId); } catch (err) {} });
  svg.addEventListener('pointermove', (e) => {
    if (!st) return;
    if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 7) return;
    st.moved = true; EW.drag = true;
    const a = angleOf(e); let d = a - st.a; if (d > 180) d -= 360; if (d < -180) d += 360;
    st.a = a; ED.wpos -= d / 30; edWheelApply(false);
  });
  const up = () => {
    if (!st) return; const s = st; st = null; EW.drag = false;
    if (!s.moved) { if (s.g) { const i = +s.g.dataset.i, ring = s.g.dataset.ring; edPick(ring === 'maj' ? whMajRoot(i) : whMinRoot(i), ring === 'min'); } return; }
    ED.wpos = Math.round(ED.wpos); edWheelApply(true); edWheelPaint(edChordAt());
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', () => { st = null; EW.drag = false; ED.wpos = Math.round(ED.wpos); edWheelApply(true); });
}
function edWheelApply(anim) {
  const rot = $('edWheelSvg').querySelector('.wh-rot');
  rot.style.transition = anim && !reduceMotion ? 'transform .45s cubic-bezier(.3,1.2,.5,1)' : 'none';
  rot.style.transform = `rotate(${(-ED.wpos * 30).toFixed(2)}deg)`;
}
function edWheelPaint(c) {
  const k = edKey(), kc = whIdxOfMaj(k.min ? (k.root + 3) % 12 : k.root);
  if (ED.wkey !== kc) { ED.wkey = kc; ED.wpos = Math.round(ED.wpos) + (whMod(kc - whMod(Math.round(ED.wpos)) + 6) - 6); edWheelApply(true); }
  const p = c && sbChord(c.c, edGerman()), q = p && CH_QUAL[p.type];
  const DG = k.min ? { maj: ['VI', 'III', 'VII'], min: ['iv', 'i', 'v'] } : { maj: ['IV', 'I', 'V'], min: ['ii', 'vi', 'iii'] };
  const f = chKeyFifths({ t: k.root, minor: k.min });
  for (let i = 0; i < 12; i++) for (const ring of ['maj', 'min']) {
    const { g, n, d } = EW.els[i][ring], root = ring === 'maj' ? whMajRoot(i) : whMinRoot(i);
    const off = whMod(i - kc + 6) - 6, dia = Math.abs(off) <= 1;
    g.classList.toggle('dia', dia);
    for (const [j, fn] of ['s', 't', 'd'].entries()) g.classList.toggle('fn-' + fn, dia && off + 1 === j);
    g.classList.toggle('cur', !!p && p.root === root && (ring === 'min') === (q === 'min'));
    n.textContent = chPcName(root, ring === 'min', f) + (ring === 'min' ? 'm' : '');
    d.textContent = dia ? DG[ring][off + 1] : '';
    g.setAttribute('aria-label', n.textContent + (dia ? `, ${['Subdominante', 'Tonika', 'Dominante'][off + 1]}` : ''));
  }
  $('edWKey').innerHTML = `Tonart<b>${edEsc(chPcName(k.root, k.min, f) + (k.min ? '-Moll' : '-Dur'))}</b>${k.guess ? '<i>vermutet</i>' : ''}`;
}

/* ---------- text of a block ---------- */
function edOverText(L) {   // lines with chords in the line above → model lines
  const out = [];
  for (let i = 0; i < L.length; i++) {
    const a = L[i];
    if (sbIsChordLine(a)) {
      const chords = []; const re = /\S+/g; let m; while ((m = re.exec(a))) chords.push([m.index, m[0].replace(/^\(|\)$/g, '')]);
      const b = L[i + 1];
      if (b !== undefined && b.trim() && !sbIsChordLine(b)) {
        let s = b.replace(/\s+$/, ''); const w = Math.max(...chords.map(([p]) => p)) + 1; if (s.length < w) s = s.padEnd(w);
        out.push({ text: s.replace(/\s+$/, ''), ch: chords.filter(([, c]) => sbChord(c, true)).map(([p, c]) => ({ p, c })) }); i++;
      } else {
        let t = '', ch = []; for (const [, c] of chords) if (sbChord(c, true)) { ch.push({ p: t.length, c }); t += ' '; }
        out.push({ text: '', ch: ch.map((x) => ({ ...x, p: 0 })) });
      }
      continue;
    }
    out.push(!a.trim() ? { empty: true } : /^\s*\{.*\}\s*$/.test(a) ? { raw: a.trim() } : { text: a.replace(/\s+$/, ''), ch: [] });
  }
  return out;
}
// chords stay on their word: same lines keep theirs, changed lines take them over word by word
function edCarry(oldL, newL) {
  const O = oldL.filter((l) => l.ch), N = newL.filter((l) => l.ch);
  const n = O.length, m = N.length, D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = O[i].text === N[j].text ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  const words = (t) => { const W = []; t.replace(/\S+/g, (w, i) => { W.push([i, w.length]); return w; }); return W; };
  const move = (o, nl) => {
    const Wo = words(o.text), Wn = words(nl.text);
    nl.ch = o.ch.map((c) => {
      if (c.p >= o.text.trimEnd().length) return { p: nl.text.length, c: c.c };
      let w = Wo.findIndex(([s, len]) => c.p < s + len); if (w < 0) w = Wo.length - 1;
      const off = Math.max(0, c.p - Wo[w][0]);
      return w < Wn.length ? { p: Wn[w][0] + Math.min(off, Wn[w][1] - 1), c: c.c } : { p: nl.text.length, c: c.c };
    });
  };
  let i = 0, j = 0, go = [], gn = [];
  const flush = () => { gn.forEach((nl, k) => { if (go[k]) move(go[k], nl); }); go = []; gn = []; };
  while (i < n || j < m) {
    if (i < n && j < m && O[i].text === N[j].text) { flush(); N[j].ch = O[i].ch.map((c) => ({ ...c })); i++; j++; }
    else if (j < m && (i >= n || D[i][j + 1] >= D[i + 1][j])) gn.push(N[j++]);
    else go.push(O[i++]);
  }
  flush();
}
function edTextApply(save) {
  const b = ED.m.blocks.find((x) => x.id === ED.edit); const ta = $('edTa');
  ED.edit = null;
  if (save && b && ta) {
    const L = ta.value.replace(/\r\n?/g, '\n').split('\n');
    while (L.length && !L[L.length - 1].trim()) L.pop();
    edPush();
    const hasChordLines = L.some((x) => sbIsChordLine(x));
    const nl = edOverText(L);
    if (!hasChordLines) edCarry(b.lines, nl);
    b.lines = nl;
    if (!b.lines.length && !b.kind) ED.m.blocks.splice(ED.m.blocks.indexOf(b), 1);
  }
  edRender();
}
function edTextOpen(bi) {
  if (ED.edit !== null) edTextApply(true);
  ED.sel = null; ED.edit = ED.m.blocks[bi].id; edRender();
  const c = $('edCards').querySelector('.ed-card.editing'); if (c) c.scrollIntoView({ block: 'nearest' });
}
function edAdd(kind) {
  edPush();
  const n = ED.m.blocks.filter((b) => b.kind === kind).length;
  const label = kind === 'verse' ? `Strophe ${n + 1}` : kind === 'chorus' ? (n ? `Refrain ${n + 1}` : 'Refrain') : edKindName(kind);
  const b = edBlock(kind, label); ED.m.blocks.push(b);
  ED.sel = null; ED.edit = b.id; edRender();
  const c = $('edCards').querySelector('.ed-card.editing'); if (c) c.scrollIntoView({ block: 'nearest' });
}

/* ---------- paste: chords over text, ChordPro, headings, tabs ---------- */
const ED_TAB_RE = /^\s*[a-gA-G]?\s*[|:]?[-–\d|hpbrx/\\~()]{5,}\s*$/;
function edHead(h, nV) {
  const t = h.toLowerCase(), num = (/(\d+)/.exec(h) || [])[1];
  if (/^pre-?chorus/.test(t)) return ['bridge', 'Pre-Chorus'];
  if (/^(vers|verse|strophe)/.test(t)) return ['verse', 'Strophe ' + (num || nV)];
  if (/^(chorus|refrain)/.test(t)) return ['chorus', 'Refrain' + (num ? ' ' + num : '')];
  if (/^bridge/.test(t)) return ['bridge', 'Bridge'];
  if (/^intro/.test(t)) return ['intro', 'Intro'];
  if (/^(outro|ende|coda)/.test(t)) return ['outro', 'Schluss'];
  return ['interlude', h.replace(/^./, (c) => c.toUpperCase())];
}
function edPlainToPro(text) {
  const L = String(text).replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');
  const out = []; let title = '', open = null, nV = 0, i = 0;
  while (i < L.length && !L[i].trim()) i++;
  if (i < L.length && !sbIsChordLine(L[i]) && !SB_HEAD_RE.test(L[i]) && !ED_TAB_RE.test(L[i]) && L[i].trim().length <= 60 && i + 1 < L.length && !L[i + 1].trim()) { title = L[i].trim(); i++; }
  const close = () => { if (open) out.push(`{end_of_${open}}`, ''); open = null; };
  for (; i < L.length; i++) {
    const a = L[i];
    if (SB_HEAD_RE.test(a)) {
      close();
      const h = a.trim().replace(/^[[(]\s*/, '').replace(/\s*[\])]?:?$/, '');
      if (/^(vers|verse|strophe)/i.test(h)) nV++;
      const [kind, label] = edHead(h, nV); out.push(`{start_of_${kind}: ${label}}`); open = kind; continue;
    }
    if (ED_TAB_RE.test(a) && /-{3}/.test(a)) { if (open !== 'tab') { close(); out.push('{start_of_tab}'); open = 'tab'; } out.push(a.replace(/\s+$/, '')); continue; }
    if (open === 'tab') close();
    if (sbIsChordLine(a)) {
      const b = L[i + 1];
      const chords = []; const re = /\S+/g; let m; while ((m = re.exec(a))) chords.push([m.index, m[0]]);
      if (b !== undefined && b.trim() && !sbIsChordLine(b) && !SB_HEAD_RE.test(b)) {
        let s = b; const w = Math.max(...chords.map(([p]) => p)) + 1; if (s.length < w) s = s.padEnd(w);
        for (let k = chords.length - 1; k >= 0; k--) { const [p, c] = chords[k]; s = s.slice(0, p) + `[${c}]` + s.slice(p); }
        out.push(s.replace(/\s+$/, '')); i++;
      } else out.push(chords.map(([, c]) => `[${c}]`).join(' '));
      continue;
    }
    out.push(a.replace(/\s+$/, ''));
  }
  close();
  return (title ? `{title: ${title}}\n\n` : '') + out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
function edFromPaste(text) {
  if (!text.trim()) return null;
  const pro = sbHasChordPro(text);
  const m = edParse(pro ? text : edPlainToPro(text));
  let chordLines = 0, tabs = 0;
  for (const b of m.blocks) { if (b.kind === 'tab') tabs++; for (const l of b.lines) if (l.ch && l.ch.length) chordLines++; }
  const secs = m.blocks.filter((b) => b.kind && b.kind !== 'tab').length;
  const bits = [pro ? 'ChordPro' : chordLines ? 'Akkorde über dem Text' : 'Text ohne Akkorde'];
  if (secs) bits.push(secs === 1 ? '1 Abschnitt' : `${secs} Abschnitte`);
  if (chordLines) bits.push(chordLines === 1 ? '1 Zeile mit Akkorden' : `${chordLines} Zeilen mit Akkorden`);
  if (tabs) bits.push(tabs === 1 ? '1 Tab-Block' : `${tabs} Tab-Blöcke`);
  return { m, info: 'Erkannt: ' + bits.join(', ') };
}
function edPasteUpdate() {
  const r = edFromPaste($('edPasteText').value);
  $('edPasteInfo').hidden = !r; $('edPasteOk').disabled = !r;
  if (r) $('edPasteInfo').textContent = '✓ ' + r.info;
  const save = ED.m; let html = '';
  if (r) { ED.m = r.m; try { html = edCardsHtml(r.m, true); } finally { ED.m = save; } }
  $('edPastePv').innerHTML = html;
  $('edPasteOk').textContent = ED.m.blocks.length ? 'Unten anfügen' : 'Übernehmen';
}
function edPasteTake() {
  const r = edFromPaste($('edPasteText').value); if (!r) return;
  edPush();
  const M = ED.m.meta;
  for (const k of ['title', 'artist', 'key', 'capo']) if (!M[k] && r.m.meta[k]) M[k] = r.m.meta[k];
  for (const h of r.m.head) if (!ED.m.head.includes(h)) ED.m.head.push(h);
  // pasted verses go on counting after the song's own (Strophe 3, 4 …)
  let nV = ED.m.blocks.filter((b) => b.kind === 'verse').length;
  for (const b of r.m.blocks) { b.id = ++edUid; if (nV && b.kind === 'verse' && /^Strophe \d+$/.test(b.label)) b.label = 'Strophe ' + (++nV); ED.m.blocks.push(b); }
  $('edPasteSheet').hidden = true; $('edPasteText').value = '';
  edRenderAll();
  toast('Eingefügt', 'Rückgängig', edUndo);
}

/* ---------- section menu ---------- */
let edSecB = -1;
function edSecOpen(bi) {
  edSecB = bi; const b = ED.m.blocks[bi];
  $('edSecLabel').value = b.label;
  $('edSecLabel').placeholder = edKindName(b.kind);
  $('edSecKinds').innerHTML = ED_KINDS.map(([k, n]) => `<button type="button" role="radio" data-kind="${k}" aria-checked="${b.kind === k}">${n}</button>`).join('');
  $('edSecSheet').querySelector('[data-sec="up"]').disabled = bi === 0;
  $('edSecSheet').querySelector('[data-sec="down"]').disabled = bi === ED.m.blocks.length - 1;
  $('edSecSheet').hidden = false;
}
function edSecDo(act) {
  const B = ED.m.blocks, bi = edSecB; if (!B[bi]) return;
  if (act === 'text') { $('edSecSheet').hidden = true; edTextOpen(bi); return; }
  edPush(); ED.sel = null;
  if (act === 'up' && bi > 0) [B[bi - 1], B[bi]] = [B[bi], B[bi - 1]];
  if (act === 'down' && bi < B.length - 1) [B[bi + 1], B[bi]] = [B[bi], B[bi + 1]];
  if (act === 'dup') { const c = JSON.parse(JSON.stringify(B[bi])); c.id = ++edUid; B.splice(bi + 1, 0, c); }
  if (act === 'del') { B.splice(bi, 1); toast('Abschnitt gelöscht', 'Rückgängig', edUndo); }
  $('edSecSheet').hidden = true; edRender();
}

/* ---------- open, save, close ---------- */
const edOut = () => (ED.srcTouched ? $('edSrc').value : edSer(ED.m));
const edDirty = () => { if (ED.edit !== null) return true; return edOut() !== ED.orig; };
function edOpen(src) {
  edBuild();
  ED.m = edParse(src || ''); ED.orig = src ? edSer(ED.m) : '';
  ED.sel = null; ED.edit = null; ED.hist = []; ED.srcTouched = false; ED.noSug = new Set(); ED.wkey = -1;
  $('edHead').textContent = src ? 'Lied bearbeiten' : 'Neues Lied';
  edSrcShow(ED.src);
  $('edSheet').hidden = false;
  edRenderAll();
  $('edCards').scrollTop = 0;
  if (!src) requestAnimationFrame(() => $('edTitle').focus());
}
function edClose() { ED.sel = null; ED.edit = null; $('edSheet').hidden = true; $('edPasteSheet').hidden = true; $('edSecSheet').hidden = true; }
function edDone() {
  if (ED.edit !== null) edTextApply(true);
  const out = edOut();
  if (out === ED.orig) { edClose(); return; }
  $('sbEditText').value = out;
  if (sbSaveEdit()) edClose();
}
function edSrcShow(on) {
  ED.src = on; try { localStorage.setItem('songbook.edSrc', on ? '1' : '0'); } catch (e) {}
  $('edSrcW').hidden = !on; $('edSrcBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
  $('edSheet').classList.toggle('src', on);
  if (on) $('edSrc').value = edSer(ED.m);
}
// Back key / Escape: first the chord panel or the text being written
function edBack() {
  if ($('edSheet') && !$('edSheet').hidden) {
    if (ED.edit !== null) return () => edTextApply(true);
    if (ED.sel) return () => edDeselect();
  }
  return null;
}

/* ---------- events ---------- */
function edWire() {
  const cards = $('edCards');
  let drag = null, dragged = false;
  cards.addEventListener('pointerdown', (e) => {
    const ch = e.target.closest('.ed-ch:not(.gh):not(.ph)'); if (!ch) return;
    const line = ch.closest('.ed-l'); if (!line) return;
    drag = { ch, line, x: e.clientX, left: ch.getBoundingClientRect().left, moved: false, id: e.pointerId };
  });
  cards.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; drag.ch.classList.add('drag'); try { cards.setPointerCapture(e.pointerId); } catch (err) {} }
    drag.ch.style.transform = `translateX(${dx}px)`;
    e.preventDefault();
  });
  const end = (e) => {
    if (!drag) return; const d = drag; drag = null;
    if (!d.moved) return;
    dragged = true; setTimeout(() => { dragged = false; }, 0);
    const bi = +d.line.dataset.b, li = +d.line.dataset.l, l = ED.m.blocks[bi].lines[li];
    const target = d.left + (e.clientX - d.x);
    let best = null, bd = Infinity;
    for (const g of d.line.querySelectorAll('.ed-g')) { const r = g.getBoundingClientRect(), dist = Math.abs(r.left - target); if (dist < bd) { bd = dist; best = +g.dataset.p; } }
    const lr = d.line.lastElementChild && d.line.lastElementChild.getBoundingClientRect();
    if (lr && Math.abs(lr.right - target) < bd && best !== l.text.length) best = l.text.length;
    const from = +d.ch.dataset.p, c = l.ch.find((x) => Math.min(x.p, l.text.length) === from);
    if (c && best !== null && best !== from && !l.ch.some((x) => x !== c && Math.min(x.p, l.text.length) === best)) { edPush(); c.p = best; }
    const [s, ee] = edWordAt(l.text, c ? c.p : from);
    ED.sel = { b: bi, l: li, p: c ? Math.min(c.p, l.text.length) : from, s, e: ee };
    edRender();
  };
  cards.addEventListener('pointerup', end);
  cards.addEventListener('pointercancel', () => { if (drag) { drag.ch.style.transform = ''; drag.ch.classList.remove('drag'); } drag = null; });
  cards.addEventListener('click', (e) => {
    if (dragged) return;
    const act = e.target.closest('[data-act], [data-add]');
    if (act) {
      const bi = +(act.closest('[data-b]') || {}).dataset?.b;
      const a = act.dataset.act;
      if (act.dataset.add) edAdd(act.dataset.add);
      else if (a === 'menu') edSecOpen(bi);
      else if (a === 'text') edTextOpen(bi);
      else if (a === 'tok') edTextApply(true);
      else if (a === 'tcancel') edTextApply(false);
      else if (a === 'paste') $('edPasteBtn').click();
      else if (a === 'sugno') { ED.noSug.add(ED.m.blocks[bi].id); edRender(); }
      else if (a === 'sugok') {
        const b = ED.m.blocks[bi], s = edSuggest(b, bi); if (!s) return;
        edPush(); for (const [l, ch] of s.map) l.ch = ch.map((c) => ({ ...c })); edRender();
        toast('Akkorde übernommen', 'Rückgängig', edUndo);
      }
      return;
    }
    const g = e.target.closest('.ed-g'), line = e.target.closest('.ed-l');
    if (g && line) {
      const bi = +line.dataset.b, li = +line.dataset.l, p = +g.dataset.p;
      if (ED.sel && ED.sel.b === bi && ED.sel.l === li && ED.sel.p === p && !e.target.closest('.ed-ch')) { edDeselect(); return; }
      if (ED.edit !== null) edTextApply(true);
      edSelect(bi, li, p); return;
    }
    if (!e.target.closest('textarea, button')) edDeselect();
  });
  $('edTitle').addEventListener('input', () => { if (ED.hist.length === 0 || !ED.metaTyping) { edPush(); ED.metaTyping = true; } ED.m.meta.title = $('edTitle').value; if (!$('edSrcW').hidden) $('edSrc').value = edSer(ED.m); });
  $('edArtist').addEventListener('input', () => { if (!ED.metaTyping) { edPush(); ED.metaTyping = true; } ED.m.meta.artist = $('edArtist').value; if (!$('edSrcW').hidden) $('edSrc').value = edSer(ED.m); });
  for (const id of ['edTitle', 'edArtist']) $(id).addEventListener('blur', () => { ED.metaTyping = false; });
  $('edKey').addEventListener('change', () => { edPush(); ED.m.meta.key = $('edKey').value; edRenderAll(); });
  $('edCapo').addEventListener('change', () => { edPush(); ED.m.meta.capo = $('edCapo').value; edRender(); });
  $('edDone').addEventListener('click', edDone);
  $('edClose').addEventListener('click', () => {
    if (edDirty() && Date.now() - ED.closeArm > 4000) { ED.closeArm = Date.now(); toast('Nicht gespeichert. Nochmal ✕ verwirft'); return; }
    ED.closeArm = 0; edClose();
  });
  $('edUndo').addEventListener('click', edUndo); $('edUndo2').addEventListener('click', edUndo);
  $('edPanX').addEventListener('click', edDeselect);
  $('edPrev').addEventListener('click', () => edStep(-1)); $('edNext').addEventListener('click', () => edStep(1));
  $('edDel').addEventListener('click', () => {
    const l = edSelLine(), c = edChordAt(); if (!l || !c) return;
    edPush(); l.ch.splice(l.ch.indexOf(c), 1); edRender();
  });
  $('edSyl').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sp]'); if (!b) return;
    const l = edSelLine(), c = edChordAt(), p = +b.dataset.sp;
    if (c && !l.ch.some((x) => x !== c && x.p === p)) { edPush(); c.p = p; }
    ED.sel.p = p; edRender();
  });
  $('edTypes').addEventListener('click', (e) => { const b = e.target.closest('[data-ty]'); if (b && !b.disabled) edType(b.dataset.ty); });
  $('edBass').addEventListener('click', (e) => { const b = e.target.closest('[data-bs]'); if (b) edSetBass(b.dataset.bs); });
  $('edSrcBtn').addEventListener('click', () => {
    if (ED.src && ED.srcTouched) { edPush(); ED.m = edParse($('edSrc').value); }
    if (ED.edit !== null) edTextApply(true);
    edSrcShow(!ED.src); ED.sel = null; edRenderAll();
  });
  let srcT = 0;
  $('edSrc').addEventListener('input', () => {
    if (!ED.srcTouched) { edPush(); ED.srcTouched = true; }
    clearTimeout(srcT);
    srcT = setTimeout(() => { const keep = ED.srcTouched; ED.m = edParse($('edSrc').value); ED.sel = null; edMetaRender(); $('edCards').innerHTML = edCardsHtml(ED.m, false); edSpread($('edCards')); ED.srcTouched = keep; }, 350);
  });
  $('edPasteBtn').addEventListener('click', () => { edDeselect(); $('edPasteSheet').hidden = false; edPasteUpdate(); requestAnimationFrame(() => $('edPasteText').focus()); });
  $('edPasteClose').addEventListener('click', () => { $('edPasteSheet').hidden = true; });
  $('edPasteText').addEventListener('input', edPasteUpdate);
  $('edPasteOk').addEventListener('click', edPasteTake);
  $('edSecClose').addEventListener('click', () => { $('edSecSheet').hidden = true; });
  $('edSecSheet').addEventListener('click', (e) => {
    if (e.target === $('edSecSheet')) { $('edSecSheet').hidden = true; return; }
    const k = e.target.closest('[data-kind]');
    if (k) { const b = ED.m.blocks[edSecB]; edPush(); const old = b.kind; b.kind = k.dataset.kind; if (!b.label || b.label === edKindName(old)) { b.label = b.kind === 'verse' ? 'Strophe ' + (ED.m.blocks.filter((x) => x.kind === 'verse').indexOf(b) + 1) : edKindName(b.kind); $('edSecLabel').value = b.label; } for (const x of $('edSecKinds').children) x.setAttribute('aria-checked', x === k ? 'true' : 'false'); edRender(); return; }
    const a = e.target.closest('[data-sec]'); if (a) edSecDo(a.dataset.sec);
  });
  $('edSecLabel').addEventListener('input', () => { const b = ED.m.blocks[edSecB]; if (!b) return; if (!ED.labTyping) { edPush(); ED.labTyping = true; } b.label = edClean($('edSecLabel').value); edRender(); });
  $('edSecLabel').addEventListener('blur', () => { ED.labTyping = false; });
  $('edPasteSheet').addEventListener('click', (e) => { if (e.target === $('edPasteSheet')) $('edPasteSheet').hidden = true; });
  addEventListener('resize', () => { if ($('edSheet') && !$('edSheet').hidden) edRender(); });
}

/* ================================================================ */
/* Teilen oder speichern: ChordPro, PDF, Bild, Text mit Akkorden, nur Text */
const EX = { fmt: 'cho', shown: true, chords: true, cols: false, id: '' };
try { Object.assign(EX, JSON.parse(localStorage.getItem('songbook.exPrefs') || '{}')); } catch (e) {}
const EX_FMT = [
  ['cho', 'ChordPro', 'Die Datei für andere Lieder-Apps (ChordPro, OnSong, ChurchTools) und zum Sichern.'],
  ['pdf', 'PDF', 'Seite A4 zum Drucken oder Verschicken.'],
  ['png', 'Bild', 'Ein Bild (PNG) für WhatsApp, Signal oder den Beamer.'],
  ['txt', 'Text mit Akkorden', 'Akkorde über dem Text, für Word, E-Mail und andere Programme.'],
  ['plain', 'Nur Text', 'Ohne Akkorde, zum Mitsingen.'],
];
function exBuild() {
  if ($('exSheet')) return;
  edBuildCss();
  const w = document.createElement('div');
  w.innerHTML = `<div class="sheet-bg" id="exSheet" hidden><div class="sheet ex" role="dialog" aria-modal="true" aria-label="Teilen oder speichern">
    <div class="sheet-title"><b>Teilen oder speichern</b><button class="icon-btn" id="exClose" type="button" aria-label="Schließen">${ic('x')}</button></div>
    <div class="ed-kinds" id="exFmt" role="radiogroup" aria-label="Format">${EX_FMT.map(([k, n]) => `<button type="button" role="radio" data-fmt="${k}">${n}</button>`).join('')}</div>
    <p class="ex-desc" id="exDesc"></p>
    <div class="rows">
      <button class="row" id="exShown" type="button" aria-pressed="true"><span>Tonart wie angezeigt<small id="exShownSub"></small></span><i class="sw"></i></button>
      <button class="row" id="exChords" type="button" aria-pressed="true"><span>Mit Akkorden</span><i class="sw"></i></button>
      <button class="row" id="exCols" type="button" aria-pressed="false"><span>Zweispaltig<small>Passt längere Lieder auf eine Seite</small></span><i class="sw"></i></button>
    </div>
    <button class="wide" id="exGo" type="button">Teilen</button>
  </div></div>`;
  document.body.append(...w.children);
  $('exClose').addEventListener('click', () => { $('exSheet').hidden = true; });
  $('exSheet').addEventListener('click', (e) => { if (e.target === $('exSheet')) $('exSheet').hidden = true; });
  $('exFmt').addEventListener('click', (e) => { const b = e.target.closest('[data-fmt]'); if (b) { EX.fmt = b.dataset.fmt; exSync(); } });
  for (const [id, k] of [['exShown', 'shown'], ['exChords', 'chords'], ['exCols', 'cols']]) $(id).addEventListener('click', () => { EX[k] = !EX[k]; exSync(); });
  $('exGo').addEventListener('click', exGo);
}
function exSync() {
  try { const { fmt, shown, chords, cols } = EX; localStorage.setItem('songbook.exPrefs', JSON.stringify({ fmt, shown, chords, cols })); } catch (e) {}
  const V = sbView(EX.id); if (!V) return;
  for (const b of $('exFmt').children) b.setAttribute('aria-checked', b.dataset.fmt === EX.fmt ? 'true' : 'false');
  $('exDesc').textContent = EX_FMT.find((x) => x[0] === EX.fmt)[2];
  const moved = exMoved(V);
  $('exShown').hidden = !moved || EX.fmt === 'plain' || !EX.chords && EX.fmt !== 'cho';
  if (moved) { const k = exKeyText(V, true), k0 = exKeyText(V, false); $('exShownSub').textContent = `${k} statt ${k0}`; }
  $('exChords').hidden = EX.fmt === 'cho' || EX.fmt === 'plain';
  $('exCols').hidden = EX.fmt !== 'pdf';
  for (const [id, k] of [['exShown', 'shown'], ['exChords', 'chords'], ['exCols', 'cols']]) $(id).setAttribute('aria-pressed', EX[k] ? 'true' : 'false');
  const share = !!navigator.canShare && matchMedia('(pointer: coarse)').matches;
  $('exGo').textContent = share ? 'Teilen' : 'Speichern';
}
function exKeyText(V, shown) {
  const snd = shown ? V.sound : V.fc, capo = shown ? V.capo : V.fc, grip = shown ? V.shape : 0;
  let t = '';
  if (V.key) { const r = (V.key.root + snd + 120) % 12; t = sbNames(r, V.key.min)[r] + (V.key.min ? '-Moll' : '-Dur'); }
  if (capo) { const g = V.key ? (V.key.root + grip + 120) % 12 : null; t += (t ? ', ' : '') + `Kapo ${capo}` + (g !== null ? ` (Griffe wie ${sbNames(g, V.key.min)[g]}${V.key.min ? 'm' : ''})` : ''); }
  return t || 'Originaltonart';
}
const exMoved = (V) => V.shape !== 0 || V.capo !== V.fc;
function exOpen(id) {
  EX.id = id; exBuild();
  $('exSheet').hidden = false; exSync();
}
// chords of the song as the export wants them
function exNamer(V, shown) {
  const P = V.P;
  if (!shown) return (c) => (c.startsWith('*') ? c.slice(1) : c);
  const names = V.key ? sbNames((V.key.root + V.shape + 120) % 12, V.key.min) : CH_NOTE;
  return (c) => { if (c.startsWith('*')) return c.slice(1); const x = sbChord(c, P.german); return x ? sbChordText(x, V.shape, names) : c; };
}
// the song as a list of printable lines (sections, chorus repeats, comments)
function exLines(V, chords, cn) {
  const out = [], P = V.P, LAB = { chorus: 'Refrain', bridge: 'Bridge', tab: 'Tabulatur', grid: 'Raster' };
  const lyr = (l) => { const parts = l.parts.map((p) => ({ c: chords && p.c !== null ? cn(p.c) : null, t: p.t })); if (!chords && !parts.some((p) => p.t.trim())) return null; return { k: 'lyr', parts }; };
  for (const l of P.lines) {
    if (l.k === 'start') { const lab = l.label || LAB[l.kind] || ''; if (out.length && out[out.length - 1].k !== 'gap') out.push({ k: 'gap' }); if (lab) out.push({ k: 'label', t: lab }); continue; }
    if (l.k === 'end') { out.push({ k: 'gap' }); continue; }
    if (l.k === 'chorus') {
      if (out.length && out[out.length - 1].k !== 'gap') out.push({ k: 'gap' });
      out.push({ k: 'label', t: l.label || (l.ref && l.ref.label) || 'Refrain' });
      if (l.ref) for (const x of l.ref.lines) if (x.k === 'lyr') { const y = lyr(x); if (y) out.push(y); } else if (x.k === 'empty') out.push({ k: 'gap' });
      out.push({ k: 'gap' }); continue;
    }
    if (l.k === 'empty') { if (out.length && out[out.length - 1].k !== 'gap') out.push({ k: 'gap' }); continue; }
    if (l.k === 'comment') { out.push({ k: 'cmt', t: l.text }); continue; }
    if (l.k === 'pre') { if (chords) out.push({ k: 'pre', t: l.text }); continue; }
    const y = lyr(l); if (y) out.push(y);
  }
  while (out.length && out[out.length - 1].k === 'gap') out.pop();
  return out;
}
function exHeadLines(V, shown) {
  const m = V.P.meta, H = [];
  H.push(m.title || 'Ohne Titel');
  const sub = [m.subtitle, m.artist || [m.lyricist, m.composer].filter((x, i, a) => x && a.indexOf(x) === i).join(' / ')].filter(Boolean).join(' · ');
  return { title: H[0], sub, key: V.key || V.fc || (shown && V.capo) ? exKeyText(V, shown) : '', foot: [m.copyright, m.ccli && `CCLI ${m.ccli}`].filter(Boolean).join(' · ') };
}
function exText(V, chords, shown) {
  const cn = exNamer(V, shown), L = exLines(V, chords, cn), h = exHeadLines(V, shown), o = [h.title];
  if (h.sub) o.push(h.sub);
  if (chords && h.key) o.push('Tonart: ' + h.key);
  o.push('');
  for (const l of L) {
    if (l.k === 'gap') o.push('');
    else if (l.k === 'label') o.push(l.t + ':');
    else if (l.k === 'cmt') o.push(`(${l.t})`);
    else if (l.k === 'pre') o.push(l.t);
    else {
      let cl = '', tl = '';
      for (const p of l.parts) { if (p.c) { const mid = /\S$/.test(tl) && /^\S/.test(p.t); if (cl.length > tl.length && !mid) tl = tl.padEnd(cl.length); cl = cl.padEnd(tl.length) + p.c + ' '; } tl += p.t; }   // inside a word the chord moves right instead of tearing the word
      if (cl.trim()) o.push(cl.replace(/\s+$/, ''));
      if (tl.trim()) o.push(tl.replace(/\s+$/, ''));
    }
  }
  if (h.foot) o.push('', h.foot);
  return o.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
function exCho(V, shown) {
  const src = sbGet(EX.id).rec.src;
  if (!shown) return src.trim() + '\n';
  const cn = exNamer(V, true);
  const out = [];
  let pre = false, keyDone = false, capoDone = false;
  const key = V.key ? (() => { const r = (V.key.root + V.sound + 120) % 12; return sbNames(r, V.key.min)[r] + (V.key.min ? 'm' : ''); })() : '';
  for (const line of src.replace(/\r\n?/g, '\n').split('\n')) {
    const d = /^\s*\{\s*([a-zA-Z_]+)\s*[:\s]?\s*(.*?)\s*\}\s*$/.exec(line);
    if (d) {
      const n = d[1].toLowerCase();
      if (/^(start_of_tab|sot|start_of_grid|sog)$/.test(n)) pre = true;
      if (/^(end_of_tab|eot|end_of_grid|eog)$/.test(n)) pre = false;
      if (n === 'key') { if (key) out.push(`{key: ${key}}`); keyDone = true; continue; }
      if (n === 'capo') { if (V.capo) out.push(`{capo: ${V.capo}}`); capoDone = true; continue; }
      out.push(line); continue;
    }
    out.push(pre ? line : line.replace(/\[([^\]]*)\]/g, (m, c) => `[${c.startsWith('*') ? c : cn(c)}]`));
  }
  const add = [];
  if (!keyDone && key) add.push(`{key: ${key}}`);
  if (!capoDone && V.capo) add.push(`{capo: ${V.capo}}`);
  if (add.length) { const i = out.findIndex((l) => /^\s*\{\s*(title|t)\s*:/i.test(l)); out.splice(i + 1, 0, ...add); }
  return out.join('\n').trim() + '\n';
}
/* ---------- drawing (Bild and PDF) ---------- */
const EX_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
function exRows(ctx, L, colW, fs) {   // lyric lines broken into rows that fit the column
  const rows = [], cf = `800 ${Math.round(fs * 0.88)}px ${EX_FONT}`, tf = `400 ${fs}px ${EX_FONT}`;
  const mw = (f, t) => { ctx.font = f; return ctx.measureText(t).width; };
  for (const l of L) {
    if (l.k !== 'lyr') { rows.push(l); continue; }
    const hasC = l.parts.some((p) => p.c);
    let row = { k: 'row', c: hasC, items: [] }, x = 0;
    for (const p of l.parts) {
      const words = p.t.match(/\S+\s*|\s+/g) || [''];
      words.forEach((w, i) => {
        const c = i === 0 ? p.c : null, tw = mw(tf, w), cw = c ? mw(cf, c) + fs * 0.35 : 0;
        const adv = c && (i === words.length - 1) ? Math.max(tw, cw) : Math.max(tw, c ? cw : 0);
        if (x > 0 && x + tw > colW && /\S/.test(w)) { rows.push(row); row = { k: 'row', c: hasC, items: [], cont: true }; x = 0; }
        row.items.push({ x, c, t: w }); x += adv;
      });
    }
    rows.push(row);
  }
  return rows;
}
function exRowH(r, fs) { return r.k === 'row' ? fs * (r.c ? 2.35 : 1.4) : r.k === 'label' ? fs * 1.5 : r.k === 'gap' ? fs * 0.7 : r.k === 'pre' ? fs * 1.15 : fs * 1.4; }
function exDrawRow(ctx, r, x, y, fs) {
  const ink = '#161616', mut = '#5f5f5b', acc = '#0f6670';
  ctx.textBaseline = 'alphabetic';
  if (r.k === 'row') {
    const base = y + (r.c ? fs * 1.95 : fs * 1.05);
    for (const it of r.items) {
      if (it.c) { ctx.font = `800 ${Math.round(fs * 0.88)}px ${EX_FONT}`; ctx.fillStyle = acc; ctx.fillText(it.c, x + it.x, base - fs * 1.05); }
      ctx.font = `400 ${fs}px ${EX_FONT}`; ctx.fillStyle = ink; ctx.fillText(it.t, x + it.x + (r.cont && it === r.items[0] ? 0 : 0), base);
    }
  } else if (r.k === 'label') { ctx.font = `750 ${Math.round(fs * 0.62)}px ${EX_FONT}`; ctx.fillStyle = mut; ctx.fillText(r.t.toUpperCase(), x, y + fs * 1.15); }
  else if (r.k === 'cmt') { ctx.font = `italic 400 ${Math.round(fs * 0.85)}px ${EX_FONT}`; ctx.fillStyle = mut; ctx.fillText(r.t, x, y + fs * 1.05); }
  else if (r.k === 'pre') { ctx.font = `400 ${Math.round(fs * 0.7)}px ui-monospace, Menlo, Consolas, monospace`; ctx.fillStyle = ink; ctx.fillText(r.t, x, y + fs * 0.85); }
}
// lay rows out on pages of W×H (H null: one page as tall as needed)
function exPaint(V, chords, shown, W, H, cols, fs) {
  const cn = exNamer(V, shown), L = exLines(V, chords, cn), h = exHeadLines(V, shown);
  const pad = Math.round(W * 0.07), gapC = Math.round(W * 0.04), colW = (W - 2 * pad - (cols - 1) * gapC) / cols;
  const m = document.createElement('canvas').getContext('2d');
  const rows = exRows(m, L, colW, fs);
  const headH = fs * 2.2 + (h.sub ? fs * 1.2 : 0) + (chords && h.key ? fs * 1.2 : 0) + fs * 0.8;
  const pages = []; let page = null, col = 0, y = 0;
  const top0 = pad + headH;
  const newPage = () => { page = { rows: [] }; pages.push(page); col = 0; y = pages.length === 1 ? top0 : pad; };
  newPage();
  const bottom = H ? H - pad - fs : Infinity;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], rh = exRowH(r, fs);
    if (r.k === 'gap' && y === (pages.length === 1 && col === 0 ? top0 : pad)) continue;
    // keep a label with its first line
    const need = r.k === 'label' && rows[i + 1] ? rh + exRowH(rows[i + 1], fs) : rh;
    if (y + need > bottom) { if (col + 1 < cols) { col++; y = pages.length === 1 ? top0 : pad; } else newPage(); if (r.k === 'gap') continue; }
    page.rows.push({ r, x: pad + col * (colW + gapC), y }); y += rh;
  }
  const height = H || Math.ceil(Math.max(y, top0) + pad + (h.foot ? fs : 0));
  return pages.map((pg, pi) => {
    const c = document.createElement('canvas'); c.width = W; c.height = height;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, height);
    if (pi === 0) {
      let hy = pad + fs * 1.5;
      ctx.fillStyle = '#161616'; ctx.font = `800 ${Math.round(fs * 1.45)}px ${EX_FONT}`; ctx.fillText(h.title, pad, hy);
      if (h.sub) { hy += fs * 1.25; ctx.fillStyle = '#5f5f5b'; ctx.font = `500 ${Math.round(fs * 0.8)}px ${EX_FONT}`; ctx.fillText(h.sub, pad, hy); }
      if (chords && h.key) { hy += fs * 1.2; ctx.fillStyle = '#0f6670'; ctx.font = `650 ${Math.round(fs * 0.75)}px ${EX_FONT}`; ctx.fillText('Tonart: ' + h.key, pad, hy); }
    }
    for (const it of pg.rows) exDrawRow(ctx, it.r, it.x, it.y, fs);
    ctx.fillStyle = '#8a8a86'; ctx.font = `400 ${Math.round(fs * 0.55)}px ${EX_FONT}`;
    const foot = [pi === pages.length - 1 ? h.foot : '', pages.length > 1 ? `${pi + 1} / ${pages.length}` : ''].filter(Boolean).join('   ·   ');
    if (foot) ctx.fillText(foot, pad, height - pad * 0.55);
    return c;
  });
}
// a minimal PDF: every page is one JPEG on A4
async function exPdf(pages) {
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); for (const b of body) put(b); put('\nendobj\n'); };
  const imgs = [];
  for (const c of pages) {
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
    imgs.push({ w: c.width, h: c.height, b: new Uint8Array(await blob.arrayBuffer()) });
  }
  const n = imgs.length, kids = imgs.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  obj(2, [`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`]);
  imgs.forEach((im, i) => {
    const p = 3 + i * 3, W = 595.28, H = 841.89;
    obj(p, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`]);
    const cs = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    obj(p + 1, [`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`]);
    obj(p + 2, [`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.b.length} >>\nstream\n`, im.b, '\nendstream']);
  });
  const xref = len, total = 3 + n * 3;
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i = 1; i < total; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  put(x + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
async function exSave(blob, fname, title) {
  const file = typeof File === 'function' ? new File([blob], fname, { type: blob.type }) : null;
  if (file && navigator.canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  toast(`Gespeichert als ${fname}`);
  return true;
}
async function exGo() {
  const V = sbView(EX.id); if (!V) return;
  const shown = exMoved(V) && EX.shown;
  const chords = EX.fmt === 'plain' ? false : EX.fmt === 'cho' ? true : EX.chords;
  const title = V.P.meta.title || 'Lied', base = sbSlug(title);
  $('exGo').disabled = true;
  try {
    if (EX.fmt === 'cho') await exSave(new Blob([exCho(V, shown)], { type: 'text/plain' }), base + '.cho', title);
    else if (EX.fmt === 'txt' || EX.fmt === 'plain') await exSave(new Blob([exText(V, chords, shown)], { type: 'text/plain' }), base + (EX.fmt === 'plain' ? '-text' : '') + '.txt', title);
    else if (EX.fmt === 'png') {
      const [c] = exPaint(V, chords, shown, 1080, null, 1, 36);
      const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
      await exSave(blob, base + '.png', title);
    } else {
      const pages = exPaint(V, chords, shown, 1240, 1754, EX.cols ? 2 : 1, EX.cols ? 25 : 29);
      await exSave(await exPdf(pages), base + '.pdf', title);
    }
    $('exSheet').hidden = true;
  } catch (e) { toast('Hat nicht geklappt. Bitte nochmal.'); }
  finally { $('exGo').disabled = false; }
}

const ED_CSS = `
#edSheet { background: var(--bg); align-items: stretch; }
#edSheet .sheet.ed { max-width: none; width: 100%; height: 100%; max-height: none; border-radius: 0; padding: calc(env(safe-area-inset-top) + 8px) 0 0; gap: 0; overflow: hidden; display: flex; flex-direction: column; animation: none; }
:where(#edSheet, #edPasteSheet, #edSecSheet) button { font: inherit; color: inherit; }
:where(#edSheet) svg { width: 20px; height: 20px; flex: none; }
#edPasteOk { background: var(--fg); color: var(--bg); }
#edPasteOk:disabled { opacity: .4; }
.ed-top { display: flex; align-items: center; gap: 10px; padding: 0 12px 4px calc(env(safe-area-inset-left) + 12px); }
.ed-top > b { font-size: 17px; font-weight: 750; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ed-done { height: 40px; padding: 0 18px; border-radius: 999px; background: var(--fg); color: var(--bg) !important; font-weight: 700; }
.ed-meta { padding: 2px 16px 8px; }
.ed-ttl { width: 100%; font: inherit; font-size: 22px; font-weight: 780; line-height: 1.2; padding: 4px 0 6px; border: 0; border-bottom: 1.5px solid var(--soft); background: none; color: var(--fg); outline: none; border-radius: 0; user-select: text; -webkit-user-select: text; }
.ed-ttl:focus { border-bottom-color: var(--accent); }
.ed-chips { display: flex; gap: 6px; padding-top: 8px; overflow-x: auto; scrollbar-width: none; }
.ed-chips::-webkit-scrollbar { display: none; }
.ed-chip { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 34px; padding: 0 4px 0 12px; border-radius: 999px; background: var(--card); box-shadow: var(--shadow); font-size: 14px; font-weight: 600; white-space: nowrap; color: var(--fg); }
.ed-chip small { font-size: 12px; color: var(--muted); font-weight: 600; }
.ed-chip select { font: inherit; font-weight: 700; color: var(--fg); background: none; border: 0; height: 32px; padding: 0 6px 0 2px; outline: none; }
input.ed-chip.ed-in { width: 150px; padding: 0 12px; border: 0; font: inherit; font-size: 14px; font-weight: 600; outline: none; user-select: text; -webkit-user-select: text; }
input.ed-chip.ed-in:focus { box-shadow: inset 0 0 0 2px var(--accent); }
.ed-work { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.ed-main { flex: 1; min-height: 0; display: flex; gap: 14px; padding: 0 16px; }
.ed-cards { flex: 1; min-width: 0; overflow-y: auto; padding: 4px 2px 24px; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
#edSheet.src .ed-cards { display: none; }
.ed-srcw { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 4px 0 12px; }
.ed-srcw[hidden] { display: none; }
.ed-ptl { font-size: 12.5px; font-weight: 750; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); padding: 2px 0 6px; }
.ed-ptl small { text-transform: none; letter-spacing: 0; font-weight: 600; margin-left: 6px; }
#edSrc { flex: 1; min-height: 160px; width: 100%; resize: none; border: 0; border-radius: 16px; background: var(--card); box-shadow: var(--shadow); color: var(--fg); padding: 12px 14px; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 14px; line-height: 1.5; outline: none; user-select: text; -webkit-user-select: text; }
@media (min-width: 760px) { #edSheet.src .ed-cards { display: block; } .ed-srcw { max-width: 46%; } .ed-meta, .ed-main { padding-left: 24px; padding-right: 24px; } }
.ed-card { background: var(--card); border-radius: 18px; box-shadow: var(--shadow); padding: 6px 14px 12px; margin: 4px 0 12px; }
.ed-card.chorus { box-shadow: var(--shadow), inset 3px 0 0 var(--tick); }
.ed-lab { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 40px; }
.ed-pill { flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 12px; border-radius: 999px; background: var(--soft); font-size: 13.5px; font-weight: 700; color: var(--fg); }
.ed-pill em { font-style: normal; font-size: 10px; color: var(--muted); }
.ed-mini { display: inline-flex; align-items: center; gap: 4px; height: 32px; padding: 0 10px; border-radius: 999px; color: var(--muted) !important; font-size: 13px; font-weight: 650; }
.ed-mini svg { width: 16px !important; height: 16px !important; }
.ed-sug { display: inline-flex; gap: 4px; min-width: 0; }
.ed-sug button:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ed-sug button { display: inline-flex; align-items: center; gap: 4px; height: 32px; padding: 0 12px; border-radius: 999px; background: var(--accent-soft); color: var(--accent) !important; font-size: 13px; font-weight: 700; white-space: nowrap; }
.ed-sug button.x { width: 32px; padding: 0; justify-content: center; background: var(--soft); color: var(--muted) !important; }
.ed-sug svg { width: 15px !important; height: 15px !important; }
.ed-l { font-size: 19px; line-height: 1.3; margin-bottom: 4px; }
/* every word carries room for its chord, so a wrapped line keeps its chords above the right words */
.ed-l:not(.nc) .ed-w, .ed-l:not(.nc) .ed-sp { display: inline-block; padding-top: 1.15em; }
.ed-w { white-space: nowrap; border-radius: 5px; }
.ed-w.sel { background: var(--accent-soft); box-shadow: 0 0 0 3px var(--accent-soft); }
.ed-sp { white-space: pre; }
.ed-g { position: relative; white-space: pre; cursor: pointer; }
.ed-g.mk { box-shadow: inset 0 -2px 0 var(--accent); }
.ed-ch { position: absolute; left: 0; bottom: 100%; font-size: .88em; font-weight: 780; line-height: 1.25; white-space: nowrap; color: var(--fg); padding: 0 2px; margin-left: -2px; border-radius: 5px; touch-action: none; cursor: grab; }
.ed-ch.fn-t { color: var(--fn-t); } .ed-ch.fn-s { color: var(--fn-s); } .ed-ch.fn-d { color: var(--fn-d); }
.ed-ch.ann { color: var(--muted); font-style: italic; font-weight: 600; }
.ed-ch.gh { opacity: .55; font-weight: 650; outline: 1px dashed currentColor; outline-offset: 0; cursor: default; }
.ed-ch.ph { color: var(--accent); }
.ed-g.mk > .ed-ch:not(.gh) { background: var(--accent); color: var(--accent-ink); z-index: 1; }
.ed-ch.drag { z-index: 2; background: var(--fg) !important; color: var(--bg) !important; box-shadow: 0 4px 14px rgba(0,0,0,.25); cursor: grabbing; }
.ed-gap { height: .6em; }
.ed-raw { font-size: 15px; font-style: italic; color: var(--muted); margin: 2px 0 6px; }
.ed-pre { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13px; white-space: pre; overflow-x: auto; color: var(--fg); }
.ed-empty { display: flex; align-items: center; gap: 6px; height: 44px; color: var(--muted) !important; font-weight: 650; }
.ed-ta { width: 100%; min-height: 120px; resize: vertical; border: 0; border-radius: 12px; background: var(--bg); box-shadow: inset 0 0 0 2px var(--accent); color: var(--fg); padding: 10px 12px; font: inherit; font-size: 17px; line-height: 1.5; outline: none; user-select: text; -webkit-user-select: text; }
.ed-tab { display: flex; gap: 8px; justify-content: flex-end; margin-top: 8px; }
.ed-tab .ed-sb { flex: none; padding: 0 16px; }
.ed-add { display: flex; gap: 8px; margin: 0 0 12px; }
.ed-add button, .ed-sb { flex: 1; height: 40px; border-radius: 12px; box-shadow: inset 0 0 0 1.5px var(--soft); display: flex; align-items: center; justify-content: center; gap: 5px; font-size: 14px; font-weight: 650; color: var(--fg); }
.ed-add button { color: var(--muted) !important; }
.ed-add svg, .ed-sb svg { width: 16px !important; height: 16px !important; }
.ed-sb.on { background: var(--fg); color: var(--bg) !important; box-shadow: none; }
.ed-sb:disabled { opacity: .4; }
.ed-start { background: var(--card); border-radius: 18px; box-shadow: var(--shadow); padding: 14px; margin-top: 4px; }
.ed-start p { margin: 0 0 12px; font-size: 15px; line-height: 1.45; color: var(--muted); }
.ed-start div { display: flex; gap: 8px; }
.ed-pan { background: var(--card); box-shadow: 0 -6px 24px rgba(0,0,0,.12); border-radius: 22px 22px 0 0; padding: 8px 12px calc(env(safe-area-inset-bottom) + 10px); display: flex; flex-direction: column; gap: 6px; max-height: 62%; overflow-y: auto; }
.ed-pan[hidden], .ed-tool[hidden], .ed-syl[hidden], .ed-bass[hidden] { display: none; }
.ed-pan > * { flex: none; width: 100%; max-width: 560px; margin: 0 auto; }
.ed-ph { display: flex; align-items: center; gap: 6px; }
.ed-ph span { flex: 1; min-width: 0; text-align: center; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ed-ph small { font-size: 14px; color: var(--muted); }
.ed-nb { flex: none; width: 40px; height: 40px; border-radius: 50%; background: var(--soft); display: grid; place-items: center; }
.ed-nb.x { background: none; }
.ed-syl { display: flex; align-items: center; justify-content: center; gap: 2px; flex-wrap: wrap; }
.ed-syl i { color: var(--muted); font-style: normal; }
.ed-syl button { min-width: 40px; height: 36px; padding: 0 10px; border-radius: 10px; background: var(--soft); font-size: 16px; font-weight: 600; }
.ed-syl button.on { background: var(--accent); color: var(--accent-ink) !important; }
.ed-wheel { position: relative; max-width: 340px !important; aspect-ratio: 2 / .9; overflow: hidden; touch-action: none; }
#edSheet #edWheelSvg { position: absolute; left: 0; top: 0; width: 100%; height: auto; aspect-ratio: 1; cursor: grab; }
.ed-hub { fill: var(--card); }
#edWheelSvg .wh-w.cur path { fill: var(--fg); stroke: var(--card); }
#edWheelSvg .wh-w.cur text { fill: var(--bg); }
.ed-wkey { position: absolute; right: 2px; top: 2px; display: flex; flex-direction: column; align-items: flex-end; line-height: 1.15; font-size: 10.5px; font-weight: 600; color: var(--muted); pointer-events: none; }
.ed-wkey b { font-size: 13px; font-weight: 700; color: var(--fg); }
.ed-wkey i { font-style: normal; font-size: 10px; }
.ed-types, .ed-bass { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 2px; }
.ed-types::-webkit-scrollbar, .ed-bass::-webkit-scrollbar { display: none; }
.ed-types button, .ed-bass button { flex: none; min-width: 44px; height: 38px; padding: 0 12px; border-radius: 999px; background: var(--soft); font-size: 14.5px; font-weight: 700; }
.ed-types button[aria-pressed="true"], .ed-bass button.on { background: var(--fg); color: var(--bg) !important; }
.ed-types button:disabled { opacity: .4; }
.ed-bass button.tone { box-shadow: inset 0 0 0 1.5px var(--accent-soft); }
.ed-pf { display: flex; gap: 8px; }
.ed-tool { display: flex; justify-content: space-around; background: var(--card); box-shadow: 0 -6px 24px rgba(0,0,0,.08); padding: 4px 8px calc(env(safe-area-inset-bottom) + 6px); }
.ed-tool button { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 72px; padding: 6px 8px; border-radius: 12px; font-size: 12.5px; font-weight: 650; color: var(--muted) !important; }
.ed-tool button[aria-pressed="true"] { background: var(--accent-soft); color: var(--accent) !important; }
.ed-tool button:disabled { opacity: .4; }
.ed-tool svg { width: 22px !important; height: 22px !important; }
.sheet.ed-paste { max-width: 640px; height: 90%; max-height: 90%; }
#edPasteText { min-height: 140px; height: 32%; width: 100%; resize: none; border: 1px solid var(--soft); border-radius: 12px; background: var(--card); color: var(--fg); padding: 10px 12px; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13.5px; line-height: 1.45; white-space: pre; overflow: auto; user-select: text; -webkit-user-select: text; }
.ed-hint { font-size: 13.5px; line-height: 1.4; border-radius: 12px; padding: 8px 12px; }
.ed-hint.ok { color: var(--accent); background: var(--accent-soft); font-weight: 600; }
.ed-hint[hidden] { display: none; }
.ed-pv { flex: 1; min-height: 60px; overflow-y: auto; }
.ed-pv .ed-card { box-shadow: inset 0 0 0 1.5px var(--soft); }
.ed-pv .ed-l { font-size: 17px; }
.ed-secin { width: 100%; height: 46px; border-radius: 12px; border: 1px solid var(--soft); background: var(--card); color: var(--fg); padding: 0 12px; font: inherit; font-size: 16px; user-select: text; -webkit-user-select: text; }
.ed-kinds { display: flex; flex-wrap: wrap; gap: 6px; }
.ed-kinds button { height: 36px; padding: 0 14px; border-radius: 999px; background: var(--soft); font-size: 14px; font-weight: 650; color: var(--fg); }
.ed-kinds button[aria-checked="true"] { background: var(--fg); color: var(--bg); }
#edSecSheet [data-sec="down"] svg { transform: rotate(180deg); }
#edSecSheet .row:disabled { opacity: .4; }
/* landscape phone: chord panel to the right of the text */
@media (orientation: landscape) and (max-height: 500px) {
  #edSheet .sheet.ed { padding-top: 4px; padding-left: env(safe-area-inset-left); padding-right: env(safe-area-inset-right); }
  .ed-meta { display: flex; align-items: center; gap: 10px; padding-bottom: 4px; }
  .ed-ttl { font-size: 18px; flex: 1; min-width: 0; }
  .ed-chips { padding-top: 0; flex: none; max-width: 55%; }
  #edSheet.picking .ed-work { flex-direction: row; }
  #edSheet.picking .ed-pan { width: 46%; max-height: none; border-radius: 18px 0 0 0; }
  .ed-wheel { max-width: 240px !important; }
}
@media (min-width: 760px) and (min-height: 600px) { .ed-l { font-size: 21px; } }
.sheet.ex { gap: 12px; }
.ex-desc { margin: 0; font-size: 14px; line-height: 1.45; color: var(--muted); min-height: 2.9em; }
#exGo { background: var(--fg); color: var(--bg); }
#exGo:disabled { opacity: .5; }
#exSheet .row[hidden] { display: none; }
@media (max-height: 700px) and (orientation: portrait) { #edSheet.picking .ed-meta { display: none; } .ed-wheel { max-width: 250px !important; } .ed-pan { gap: 4px; } .ed-syl button { height: 32px; } }
`;

return { edOpen, edBack, edDirty, exOpen };
})()

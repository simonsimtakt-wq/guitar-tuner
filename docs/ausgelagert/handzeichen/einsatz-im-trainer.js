/* Wie die Handzeichen im Trainer benutzt wurden (aus sgRender/sgRenderAns, app-v177). */
  const cur = SGR.mel[SGR.i], live = SGR.phase === 'sing' || SGR.phase === 'ref' || SGR.phase === 'idle';
  // hand sign, at the height of its tone
  if (SG.mode === 'hand' && cur) {
    const sg = $('sgSign');
    const want = sgHand(cur) + (SG.syl ? `<b>${cur}</b>` : '');
    if (sg.dataset.k !== cur + SG.syl) { sg.innerHTML = want; sg.dataset.k = cur + SG.syl; }
    const p = sgPct(SG_DEG[cur]);
    const hh = Math.round((sg.offsetHeight || 140) / 2) + 6;
    sg.style.top = `clamp(${hh}px, ${p}%, calc(100% - ${hh}px))`;
    sg.classList.toggle('ok', SGR.phase === 'done');
  }
  if (SG.mode === 'note') $('sgStaff').innerHTML = sgStaffSvg();
  if (SG.mode === 'hear') sgRenderAns();

  seq.hidden = SG.mode === 'note';
  if (!seq.hidden) {
    seq.replaceChildren(...SGR.mel.map((syl, i) => {
      const e = document.createElement('span');
      const shown = SG.mode === 'hear' ? !!SGR.marks[i] : true;
      e.innerHTML = shown ? sgHand(syl) + (SG.syl || SG.mode === 'hear' ? syl : '') : '?';
      if (SGR.marks[i]) e.classList.add(SGR.marks[i]); else if (i === SGR.i && (SGR.phase === 'sing' || SGR.phase === 'answer')) e.classList.add('cur');
      return e;
    }));
  }
  // round progress
// Antwortknöpfe im Hören-Modus:
    box.replaceChildren(...set.map((syl) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.syl = syl; b.innerHTML = sgHand(syl) + syl; return b; }));

/* HTML */
/*
    <p class="sg-what" id="sgWhat"></p>
    <div class="segs sg-mode" id="sgMode" role="radiogroup" aria-label="Übung">
      <button type="button" role="radio" data-m="hand">Handzeichen</button>
      <button type="button" role="radio" data-m="note">Noten</button>
      <button type="button" role="radio" data-m="hear">Hören</button>
    </div>
    <div class="sg-stage" id="sgStage">
      <div class="sg-main" id="sgMain">
        <div class="sg-sign" id="sgSign" aria-hidden="true"></div>
        <div class="sg-staff" id="sgStaff"></div>
        <div class="sg-ans" id="sgAns" role="group" aria-label="Silben"></div>
      </div>
      <div class="sg-ladder" id="sgLadder" aria-label="Tonleiter: antippen spielt den Ton"><i class="sg-dot" id="sgDot" hidden></i></div>
    </div>
    <div class="sg-seq" id="sgSeq" aria-label="Melodie"></div>
*/
/* CSS für Zeichen-Bühne */
.sg-sign .sg-hand { width: 118px; height: 118px; }
.sg-staff { position: absolute; inset: 0; display: grid; place-items: center; padding: 6px; }
.sg-staff svg { width: 100%; height: 100%; max-height: 260px; color: var(--fg); }
.sg-ans { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); align-content: center; gap: 8px; padding: 10px; }
.sg-ans button { display: flex; flex-direction: column; align-items: center; gap: 0; padding: 6px 2px 7px; border-radius: 14px; background: var(--soft); font-size: 15px; font-weight: 800; transition: transform .1s, background .2s; }
.sg-ans button .sg-hand { width: 44px; height: 44px; }
.sg-ans button .sg-hand * { stroke-width: 4; }
.sg-ans button .sg-hand .i { stroke: var(--soft); }
.sg-ans button:active { transform: scale(.95); }
.sg-ans button.ok { background: var(--ok-soft); }
.sg-ans button.bad { background: color-mix(in srgb, #d9534f 22%, var(--card)); }
.sg-ans[aria-disabled="true"] button { opacity: .45; }
.sg-main[data-m="hand"] .sg-staff, .sg-main[data-m="hand"] .sg-ans, .sg-main[data-m="note"] .sg-sign, .sg-main[data-m="note"] .sg-ans, .sg-main[data-m="hear"] .sg-sign, .sg-main[data-m="hear"] .sg-staff { display: none; }
.sg-ladder { position: relative; flex: none; width: 62px; border-radius: 20px; background: var(--card); box-shadow: var(--shadow); }
.sg-ladder[hidden] { display: none; }
.sg-ladder button { position: absolute; left: 6px; right: 6px; height: 17px; margin-top: -9px; padding: 0; font-size: 12px; line-height: 15px; font-weight: 700; color: var(--muted); border-bottom: 2px solid var(--tick); border-radius: 5px 5px 2px 2px; }
.sg-ladder.tight button { height: 13px; margin-top: -7px; font-size: 10.5px; line-height: 11px; border-bottom-width: 1.5px; }

/* Stimmgerät-Modus „Gesang“ (aus Musikwerkzeug app-v177, index.html) – Ausschnitte, wie sie im Stimmgerät verdrahtet waren. */

/* ---- HTML: Knopf in der Instrumentenleiste #inst und Stimmlage ---- */
/*
    <button type="button" role="radio" data-grp="voice"><svg aria-hidden="true"><use href="#i-mic"/></svg>Gesang</button>
  <div class="sub" role="radiogroup" aria-label="Stimmlage" id="voiceType" hidden>
    <button type="button" role="radio" data-vt="low">Tiefe Stimme</button>
    <button type="button" role="radio" data-vt="high">Hohe Stimme</button>
  </div>
*/

/* ---- Instrument + Referenztöne ---- */
  // singing voice: own detection (detectVoice + voiceStep), wider "in tune", reference tones per voice range
  voice:  { kind: 'voice', grp: 'voice', idle: 'Sing einen langen Ton, z. B. auf „a“', voice: 'sing',
            low: 'Zu tief – etwas höher singen', high: 'Zu hoch – etwas tiefer singen' },
};
const VOICE_REFS = { low: [48, 50, 52, 53, 55, 57], high: [60, 62, 64, 65, 67, 69] };   // C3–A3 · C4–A4

const VOICE_IN_TUNE = 10;     // a voice is "clean" within ±10 cents; even trained singers average ~19 off (Mauch et al. 2014)
const isVoice = () => inst().kind === 'voice';
const inTune = () => isVoice() ? VOICE_IN_TUNE : IN_TUNE_CENTS;

/* ---- Referenztöne zum Nachsingen (in buildRefs) ---- */
  if (isVoice()) {
    for (const midi of VOICE_REFS[voiceKey]) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label(midi);
      b.setAttribute('aria-label', `${SPOKEN[midi % 12]} ${octOf(midi)} anhören`);
      bindRefPress(b, () => toggleTone(midi, b), () => toggleTone(midi, b, true));
      box.appendChild(b);
      refButtons.push({ el: b, midi });
    }
    $('refsLabel').textContent = 'Ton antippen zum Anhören, dann nachsingen';
    return;
  }

/* ---- Stimmlage umschalten ---- */
$('voiceType').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !VOICE_REFS[b.dataset.vt]) return;
  voiceKey = b.dataset.vt; stopTone();
  try { localStorage.setItem('tuner.voice', voiceKey); } catch (er) {}
  syncSwitches(); buildRefs();
});

/* ---- „Sauber“: ±10 ct, 200 ms halten; raus erst ab ±17 (tuneExit) ---- */
const TUNE_AHEAD = 0.6;        // s: a slide's remaining way is about this times its speed (it fades with half the string's decay time)
  else if (isVoice()) { if (a <= w) { if (track.inT < 0) track.inT = now; if (now - track.inT >= 200) track.good = true; } else track.inT = -1; }

/* ---- je Bild: Nadel folgt der gemittelten Linie, Spur zeigt die rohe Stimme mit Vibrato ---- */
// singing: the needle follows the averaged line (one vibrato cycle), the trace below shows the raw voice
let voiceTr = voiceNew(), voiceRaw = null, voiceTarget = 0;
function voiceFrame(t) {
  const r = detectVoice(buf, ctx.sampleRate, work, gateFor(floorRms));
  if (t - toneEnded < 400) r.freq = null;   // speaker still ringing in the room
  scopeHz = r.freq || 0; scopeRms = r.rms;
  if (!r.freq) {
    if (r.rms > Math.max(RMS_FLOOR * 1.5, floorRms * 2.5)) lastSound = t;
    floorRms = trackNoise(floorRms, r.rms);
  }
  const V = voiceStep(voiceTr, r.freq ? 69 + 12 * Math.log2(r.freq / A4) : null, t);
  voiceRaw = r.freq && V.line !== null ? V.raw : null;
  if (!V.settled || V.line === null) return;
  if (track.cur === null || t - track.lastGood > 450) track.note = Math.round(V.line);
  track.cur = V.line; track.lastGood = t;
  if (Math.abs(track.cur - track.note) > 0.6) track.note = Math.round(track.cur);   // a little hysteresis between two notes
}

/* ---- Hinweise ---- */
      else if (t - lastSound < 900) setHint(isVoice() ? 'Ich höre etwas – sing einen langen Ton' : 'Ich höre etwas – spiel einen Ton');
    if (good) { setHint(isVoice() ? 'Sauber ✓' : 'Gestimmt ✓', 'good'); tuned.set(target, t); }
    else if (Math.abs(cents) <= inTune()) setHint(isVoice() ? 'Fast – Ton halten…' : 'Fast – Saite klingen lassen…');   // in the zone, not yet at rest: no "zu tief" at ±0

/* ---- Hauptschleife ---- */
    if (isVoice()) {
      voiceFrame(t);
      detectGap = Math.max(36, Math.min(60, (performance.now() - c0) * 2));   // a voice moves faster: look often

/* ---- Spur ---- */
  const hv = live && pinShown ? (isVoice() && voiceRaw !== null ? (voiceRaw - voiceTarget) * 100 : lastCents) : NaN, tk = live && pinShown ? lastKey.replace(/g$/, '') : '';

/* ---- Referenzklang „sing“ (PeriodicWave) ---- */
const TONE_SECONDS = { pluck: 3.5, bow: 4, reed: 4, sing: 3 };
    sing:  [0, 1, .45, .22, .12, .06, .03],     // soft, round "oo"-like tone to sing along with

/* ---- Wegweiser-Eintrag ---- */
  { id: 'tuner-voice', v: 'tuner', t: 'Stimme prüfen (Gesang)', s: 'Einen Ton singen, die App zeigt, wie sauber er sitzt. Vibrato wird ausgeglichen.', k: 'gesang singen stimme intonation ton treffen sänger chor vibrato', act: () => { const b = $('inst').querySelector('[data-grp="voice"]'); if (b && b.getAttribute('aria-checked') !== 'true') b.click(); }, spot: '#inst' },

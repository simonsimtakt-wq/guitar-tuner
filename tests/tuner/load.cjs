// pulls the pitch code out of index.html so the measurement runs the exact app code
const fs = require('fs'), vm = require('vm');
module.exports = function load(file, a4) {
  const src = fs.readFileSync(file, 'utf8');
  const yin = src.slice(src.indexOf('/* <yin> */'), src.indexOf('/* </yin> */'));
  const a = src.indexOf('   Pitch tracking: smoothing') > 0 ? src.lastIndexOf('/*', src.indexOf('   Pitch tracking: smoothing')) : src.indexOf('const track = {');
  // ends before the singing part (older versions) or before the audio setup (since the voice tuner moved out, app-v178)
  let b = src.indexOf('// singing: the needle follows');
  if (b < 0) b = src.lastIndexOf('/*', src.indexOf('let ctx = null, stream = null'));
  const trk = src.slice(a, b);
  const extra = (src.match(/\/\* <tunerx> \*\/[\s\S]*?\/\* <\/tunerx> \*\//) || [''])[0];
  const pick = (re) => (src.match(re) || [''])[0];
  const code = [`let A4 = ${a4 || 440}; const isVoice = () => false;`, pick(/const IN_TUNE_CENTS = [^;]+;/), pick(/const STRING_WINDOW = [^;]+;/), pick(/const HOLD_MS = [^;]+;/),
    yin, extra, trk,
    'this.api = { tunerLook, hear, hxSpectrum, hxFold, hxFit, tuneGood, trackLevel, detectBest, gateFor, trackNoise, onPitch, track, RMS_FLOOR, F_MIN_BASS, IN_TUNE_CENTS, STRING_WINDOW, HOLD_MS, ' +
    'resetT: () => { track.cur = null; track.note = null; track.pending = null; track.start = null; track.lastGood = -1e9; Object.assign(track, { lv: [], onT: -1e9, slope: null, line: null, pts: [], t0: 0, hist: [], tUp: 0, rms: 0, peak: 0, good: false, inT: -1, tgt: null, shown: null, wk: null, wkT: 0, wkN: 0, first: null, hard: false, run: 0, th: [] }); if (HX.room) HX.room.fill(0); HX.looks = 0; HX.sk = {}; }, ' +
    'ex: typeof TUNERX !== "undefined" ? TUNERX : null };'].join('\n');
  const ctx = { Math, Float32Array, Float64Array, Array, Object, console, isFinite, Number };
  vm.createContext(ctx); vm.runInContext(code, ctx);
  return ctx.api;
};

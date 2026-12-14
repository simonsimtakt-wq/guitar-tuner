'use strict';

// Hybrid CC0-sample + WebAudio modeling + Moog Synth-Bass + Bass Pedalboard engine.
const BassAudio = (() => {
  const SUSTAIN_MIDIS = [23, 26, 29, 32, 35, 38, 41, 44, 47, 50, 53, 56];
  const MUTE_MIDIS = [28, 38];

  let ac = null;
  let graph = null;
  let loading = null;
  const buffers = new Map(); // key: 's23'..'s56', 'm28', 'm38', 'ghost'
  const voices = new Set();

  let state = {
    pickup: 'pbass', // pbass | jbass | humbucker | synth
    zone: 'mid',     // neck | mid | bridge
    fx: null,
  };

  function makeCurve(amount = 1) {
    const n = 2048;
    const c = new Float32Array(n);
    const k = 1 + amount * 14;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      c[i] = Math.tanh(x * k) / Math.tanh(k);
    }
    return c;
  }

  function midiHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function ensureGraph(ctx, fx) {
    if (!ctx) return null;
    if (ac !== ctx) {
      ac = ctx;
      graph = null;
    }
    if (!graph) {
      const inp = ctx.createGain();
      inp.gain.value = 1.0;

      // Pickup + pluck zone shaping
      const pickEq = ctx.createBiquadFilter();
      pickEq.type = 'peaking';
      pickEq.frequency.value = 260;
      pickEq.Q.value = 1.0;

      const zoneLp = ctx.createBiquadFilter();
      zoneLp.type = 'lowpass';
      zoneLp.frequency.value = 2600;
      zoneLp.Q.value = 0.7;

      // Compressor
      const comp = ctx.createDynamicsCompressor();
      comp.knee.value = 12;
      const compOut = ctx.createGain();
      compOut.gain.value = 1.0;

      // Preamp / Drive with parallel Clean-Blend
      const dryBus = ctx.createGain();
      const drvIn = ctx.createGain();
      const drvShape = ctx.createWaveShaper();
      drvShape.oversample = '2x';
      drvShape.curve = makeCurve(0.4);
      const drvTone = ctx.createBiquadFilter();
      drvTone.type = 'lowpass';
      drvTone.frequency.value = 2200;
      const drvWet = ctx.createGain();
      const drvSum = ctx.createGain();

      // Filter / Chorus
      const modLp = ctx.createBiquadFilter();
      modLp.type = 'lowpass';
      modLp.frequency.value = 4500;
      modLp.Q.value = 0.9;

      const choDelay = ctx.createDelay(0.05);
      choDelay.delayTime.value = 0.015;
      const choLfo = ctx.createOscillator();
      choLfo.type = 'sine';
      choLfo.frequency.value = 0.65;
      const choDepth = ctx.createGain();
      choDepth.gain.value = 0.003;
      const choWet = ctx.createGain();
      choWet.gain.value = 0;
      choLfo.connect(choDepth).connect(choDelay.delayTime);
      choLfo.start();

      // Amp / DI EQ + HPF
      const hpf = ctx.createBiquadFilter();
      hpf.type = 'highpass';
      hpf.frequency.value = 35;
      hpf.Q.value = 0.7;

      const eqBass = ctx.createBiquadFilter();
      eqBass.type = 'lowshelf';
      eqBass.frequency.value = 95;

      const eqMid = ctx.createBiquadFilter();
      eqMid.type = 'peaking';
      eqMid.frequency.value = 320;
      eqMid.Q.value = 0.9;

      const eqTreb = ctx.createBiquadFilter();
      eqTreb.type = 'highshelf';
      eqTreb.frequency.value = 2200;

      const master = ctx.createGain();
      master.gain.value = 0.85;

      // Wiring
      inp.connect(pickEq).connect(zoneLp).connect(comp).connect(compOut);
      compOut.connect(dryBus).connect(drvSum);
      compOut.connect(drvIn).connect(drvShape).connect(drvTone).connect(drvWet).connect(drvSum);
      drvSum.connect(modLp);
      modLp.connect(hpf);
      modLp.connect(choDelay).connect(choWet).connect(hpf);
      hpf.connect(eqBass).connect(eqMid).connect(eqTreb).connect(master).connect(ctx.destination);

      graph = { inp, pickEq, zoneLp, comp, compOut, dryBus, drvIn, drvShape, drvTone, drvWet, modLp, choWet, hpf, eqBass, eqMid, eqTreb, master };
    }
    if (fx) applyParams(fx, true);
    return graph;
  }

  function setParam(param, val, now) {
    if (!ac || !param) return;
    const t = ac.currentTime;
    if (now) {
      param.cancelScheduledValues(t);
      param.setValueAtTime(val, t);
    } else {
      param.setTargetAtTime(val, t, 0.025);
    }
  }

  function applyParams(fx, now = false) {
    state.fx = fx || state.fx;
    if (!graph || !ac || !state.fx) return;
    const f = state.fx;

    // Pickup & pluck zone
    const pk = state.pickup;
    if (pk === 'pbass') {
      setParam(graph.pickEq.frequency, 220, now);
      setParam(graph.pickEq.gain, 3.2, now);
    } else if (pk === 'jbass') {
      setParam(graph.pickEq.frequency, 750, now);
      setParam(graph.pickEq.gain, 4.0, now);
    } else if (pk === 'humbucker') {
      setParam(graph.pickEq.frequency, 420, now);
      setParam(graph.pickEq.gain, 4.5, now);
    } else {
      setParam(graph.pickEq.frequency, 280, now);
      setParam(graph.pickEq.gain, 0, now);
    }
    const zHz = state.zone === 'neck' ? 1450 : (state.zone === 'bridge' ? 4200 : 2500);
    setParam(graph.zoneLp.frequency, zHz, now);

    // Compressor
    const cOn = f.comp && f.comp.on;
    setParam(graph.comp.threshold, cOn ? (-12 - (f.comp.sus || 0.4) * 24) : 0, now);
    setParam(graph.comp.ratio, cOn ? (2 + (f.comp.sus || 0.4) * 6) : 1, now);
    setParam(graph.comp.attack, cOn ? (0.005 + (f.comp.att || 0.5) * 0.04) : 0.01, now);
    setParam(graph.compOut.gain, cOn ? (0.85 + (f.comp.lvl || 0.5) * 0.5) : 1.0, now);

    // Preamp / Drive with Clean-Blend
    const dOn = f.drive && f.drive.on;
    const blend = dOn ? Math.max(0.05, Math.min(0.95, f.drive.blend ?? 0.45)) : 0;
    const gain = dOn ? (f.drive.gain ?? 0.35) : 0;
    setParam(graph.dryBus.gain, dOn ? (1 - blend * 0.55) : 1.0, now);
    setParam(graph.drvIn.gain, dOn ? (1 + gain * 5.5) : 0, now);
    setParam(graph.drvWet.gain, dOn ? (blend * 0.9) : 0, now);
    setParam(graph.drvTone.frequency, 800 + (f.drive?.tone ?? 0.5) * 3200, now);
    if (dOn) graph.drvShape.curve = makeCurve(gain);

    // Filter / Chorus
    const mOn = f.mod && f.mod.on;
    const cut = mOn ? (f.mod.cut ?? 0.6) : 1.0;
    setParam(graph.modLp.frequency, mOn ? (260 * Math.pow(24, cut)) : 6500, now);
    setParam(graph.choWet.gain, mOn ? ((f.mod.cho ?? 0) * 0.48) : 0, now);

    // Amp / DI EQ + HPF
    const a = f.amp || {};
    setParam(graph.hpf.frequency, 22 + (a.hpf ?? 0.25) * 55, now);
    setParam(graph.eqBass.gain, ((a.bass ?? 0.5) - 0.5) * 12, now);
    setParam(graph.eqMid.gain, ((a.mid ?? 0.5) - 0.5) * 12, now);
    setParam(graph.eqTreb.gain, ((a.treb ?? 0.5) - 0.5) * 12, now);
  }

  function setVoiceOpts({ pickup, zone, fx }) {
    if (pickup) state.pickup = pickup;
    if (zone) state.zone = zone;
    if (fx) state.fx = fx;
    applyParams(state.fx, false);
  }

  // Overall level of the bass (band mix): 0..1.2
  function setLevel(v) {
    if (!graph || !ac) return;
    setParam(graph.master.gain, 0.85 * Math.max(0, Math.min(1.4, v)), false);
  }

  function loadSamples(ctx) {
    if (!ctx || loading) return loading || Promise.resolve();
    ac = ctx;
    const list = [
      ...SUSTAIN_MIDIS.map((m) => ['s' + m, `./sounds/bass-${m}.mp3`]),
      ...MUTE_MIDIS.map((m) => ['m' + m, `./sounds/bass-m${m}.mp3`]),
      ['ghost', './sounds/bass-ghost.mp3'],
    ];
    loading = Promise.all(list.map(([key, url]) =>
      fetch(url)
        .then((r) => (r.ok || (r.status === 0 && r.type !== 'opaque') ? r.arrayBuffer() : null))   // iOS app: bundled files answer with status 0
        .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
        .then((buf) => { if (buf) buffers.set(key, buf); })
        .catch(() => {})
    ));
    return loading;
  }

  function pickSample(midi, kind) {
    if (kind === 'ghost') {
      const b = buffers.get('ghost');
      return b ? { buf: b, rate: Math.pow(2, (midi - 33) / 24) } : null;
    }
    const pool = kind === 'mute' ? MUTE_MIDIS : SUSTAIN_MIDIS;
    const pref = kind === 'mute' ? 'm' : 's';
    let best = null, bestDist = 999;
    for (const m of pool) {
      const b = buffers.get(pref + m);
      if (!b) continue;
      const d = Math.abs(midi - m);
      if (d < bestDist) { bestDist = d; best = { buf: b, rate: Math.pow(2, (midi - m) / 12) }; }
    }
    return best;
  }

  function releaseVoice(v, t) {
    if (!ac || !v || v.stopped) return;
    v.stopped = true;
    const when = Math.max(ac.currentTime, t || ac.currentTime);
    try {
      v.gain.gain.cancelScheduledValues(when);
      v.gain.gain.setTargetAtTime(0.0001, when, 0.022);
      for (const n of v.nodes) {
        try { n.stop(when + 0.16); } catch (_) {}
      }
    } catch (_) {}
    voices.delete(v);
  }

  function stopAll(t) {
    for (const v of Array.from(voices)) releaseVoice(v, t);
  }

  // Play a single bass note (CC0 sample + optional octaver sub, or Moog Synth-Bass, or modeled fallback)
  function playNote(ctx, midi, t, opts = {}) {
    if (!ctx) return null;
    const g = ensureGraph(ctx, opts.fx || state.fx);
    const when = Math.max(ctx.currentTime, t || ctx.currentTime);
    const dur = Math.max(0.08, opts.dur || 0.8);
    const vel = Math.max(0.05, Math.min(1.2, opts.vel ?? 0.85));
    const kind = opts.ghost ? 'ghost' : (opts.mute ? 'mute' : 'sustain');

    // Monophonic bass behavior: stop previous sustaining voices cleanly on new note
    if (opts.mono !== false) stopAll(when);

    const vGain = ctx.createGain();
    vGain.connect(g.inp);
    const nodes = [];

    if (state.pickup === 'synth' && kind !== 'ghost') {
      // Modern Worship Moog-style Synth Bass (sub-sine + detuned sawtooth -> 24 dB resonant LPF)
      const hz = midiHz(midi);
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(hz, when);

      const saw1 = ctx.createOscillator();
      saw1.type = 'sawtooth';
      saw1.frequency.setValueAtTime(hz, when);

      const saw2 = ctx.createOscillator();
      saw2.type = 'sawtooth';
      saw2.frequency.setValueAtTime(hz * 1.004, when);

      const lp1 = ctx.createBiquadFilter();
      lp1.type = 'lowpass';
      lp1.Q.value = 3.2;
      const lp2 = ctx.createBiquadFilter();
      lp2.type = 'lowpass';
      lp2.Q.value = 1.4;

      const baseCut = Math.max(120, hz * 2.2);
      const peakCut = Math.min(2800, hz * (kind === 'mute' ? 4.5 : 8.5));
      for (const lp of [lp1, lp2]) {
        lp.frequency.setValueAtTime(peakCut, when);
        lp.frequency.exponentialRampToValueAtTime(baseCut, when + (kind === 'mute' ? 0.14 : 0.35));
      }

      const subG = ctx.createGain(); subG.gain.value = 0.55;
      const sawG = ctx.createGain(); sawG.gain.value = 0.28;
      sub.connect(subG).connect(vGain);
      saw1.connect(sawG); saw2.connect(sawG);
      sawG.connect(lp1).connect(lp2).connect(vGain);

      vGain.gain.setValueAtTime(0.0001, when);
      vGain.gain.linearRampToValueAtTime(vel * 0.82, when + 0.012);
      vGain.gain.setTargetAtTime(vel * 0.65, when + 0.08, 0.25);
      if (opts.swell) {
        vGain.gain.cancelScheduledValues(when);
        vGain.gain.setValueAtTime(0.0001, when);
        vGain.gain.linearRampToValueAtTime(vel * 0.65, when + Math.min(dur * 0.8, opts.swell));
      }

      sub.start(when); saw1.start(when); saw2.start(when);
      nodes.push(sub, saw1, saw2);
    } else {
      const smp = pickSample(midi, kind);
      const octOn = state.fx && state.fx.oct && state.fx.oct.on && kind !== 'ghost';
      const dryLvl = octOn ? (0.35 + (state.fx.oct.dry ?? 0.8) * 0.8) : 1.0;

      if (smp) {
        const src = ctx.createBufferSource();
        src.buffer = smp.buf;
        src.playbackRate.setValueAtTime(smp.rate, when);
        if (opts.slideToMidi != null) {
          const endRate = smp.rate * Math.pow(2, (opts.slideToMidi - midi) / 12);
          src.playbackRate.setValueAtTime(smp.rate, when + Math.min(0.08, dur * 0.3));
          src.playbackRate.exponentialRampToValueAtTime(endRate, when + Math.min(0.24, dur * 0.75));
        }
        const offset = opts.legato ? 0.04 : 0;
        vGain.gain.setValueAtTime(vel * dryLvl * 1.15, when);
        if (opts.swell) {   // volume swell (Gebets-Fläche): fade in like a volume pedal
          vGain.gain.setValueAtTime(0.0001, when);
          vGain.gain.linearRampToValueAtTime(vel * dryLvl * 1.15, when + Math.min(dur * 0.8, opts.swell));
        }
        src.connect(vGain);
        src.start(when, offset);
        nodes.push(src);
      } else {
        // Immediate modeled electric bass fallback (used before samples finish decoding)
        const hz = midiHz(midi);
        const osc1 = ctx.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(hz, when);
        const osc2 = ctx.createOscillator();
        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(hz, when);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(kind === 'ghost' ? 280 : hz * 7, when);
        lp.frequency.exponentialRampToValueAtTime(Math.max(110, hz * 2.1), when + (kind === 'mute' ? 0.12 : 0.35));

        const g1 = ctx.createGain(); g1.gain.value = 0.65;
        const g2 = ctx.createGain(); g2.gain.value = 0.35;
        osc1.connect(g1).connect(lp);
        osc2.connect(g2).connect(lp);
        lp.connect(vGain);

        vGain.gain.setValueAtTime(0.0001, when);
        vGain.gain.linearRampToValueAtTime(vel * dryLvl * 0.75, when + 0.008);
        vGain.gain.exponentialRampToValueAtTime(0.001, when + (kind === 'ghost' ? 0.09 : dur + 0.35));
        osc1.start(when); osc2.start(when);
        nodes.push(osc1, osc2);
      }

      // Parallel Sub-Octaver (-1 octave) when enabled
      if (octOn) {
        const subOsc = ctx.createOscillator();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(midiHz(midi - 12), when);
        const subGain = ctx.createGain();
        const subAmt = (state.fx.oct.sub ?? 0.5) * 0.58 * vel;
        subGain.gain.setValueAtTime(0.0001, when);
        subGain.gain.linearRampToValueAtTime(subAmt, when + 0.018);
        subGain.gain.setTargetAtTime(subAmt * 0.72, when + 0.12, 0.35);
        subOsc.connect(subGain).connect(vGain);
        subOsc.start(when);
        nodes.push(subOsc);
      }
    }

    const voice = { gain: vGain, nodes, stopped: false };
    voices.add(voice);

    // Schedule clean note release at note end
    const relTime = when + (kind === 'ghost' ? 0.09 : dur);
    vGain.gain.setTargetAtTime(0.0001, relTime, kind === 'mute' ? 0.015 : 0.032);
    for (const n of nodes) {
      try { n.stop(relTime + 0.22); } catch (_) {}
    }
    setTimeout(() => { voices.delete(voice); }, Math.max(50, (relTime - ctx.currentTime + 0.3) * 1000));
    return voice;
  }

  return {
    SUSTAIN_MIDIS,
    MUTE_MIDIS,
    loadSamples,
    ensureGraph,
    applyParams,
    setVoiceOpts,
    setLevel,
    playNote,
    stopAll,
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BassAudio;

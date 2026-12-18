// Run from the repository root with node --test tests/reliability.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// index.html plus the parts it loads on demand (lazy/*.js)
const html = ['index.html', ...fs.readdirSync('lazy').sort().map((f) => 'lazy/' + f)].map((f) => fs.readFileSync(f, 'utf8')).join('\n');
function section(start, end) {
  const offset = html.indexOf(start);
  const limit = html.indexOf(end, offset + 1);
  assert.ok(offset >= 0 && limit > offset, start);
  return html.slice(offset, limit);
}

function editor(failKey) {
  const data = new Map([['songbook.songs', '{"songs":[]}']]);
  const elements = { sbEditText: { value: 'Test' }, sbEditSheet: { hidden: false } };
  const ctx = {
    SB: { songs: [], hidden: [], prefs: {}, st: { cur: 'original' },
      lists: { fav: ['original'], lists: [{ ids: ['a', 'original'] }, { ids: ['original', 'b'] }] } },
    sbEditId: 'original',
    sbGet: () => ({ rec: { pd: true, id: 'original' } }),
    sbHasChordPro: () => true,
    sbParse: () => ({ meta: { title: 'Test' } }),
    sbShow() {},
    $: id => elements[id],
    toast(message, label, undo) { ctx.message = message; ctx.undo = undo; },
    localStorage: {
      getItem: key => data.get(key) ?? null,
      removeItem: key => data.delete(key),
      setItem(key, value) {
        if (key === failKey) throw new Error('QuotaExceededError');
        data.set(key, value);
      }
    },
    data, elements
  };
  vm.runInNewContext([
    section('function saveEntries(', '(() => {'),
    section('function sbSave(', 'const sbCache'),
    section('function sbNewId()', 'function sbAdoptPack'),
    section('function sbSaveEdit()', '\n}') + '\n}',
    section('function sbListsRename(', 'function sbSetList')
  ].join('\n'), ctx);
  return ctx;
}

test('undo restores the original favorite and both list positions on disk', () => {
  const ctx = editor();
  const lists = JSON.stringify(ctx.SB.lists);
  ctx.sbSaveEdit();
  assert.equal(ctx.SB.lists.fav[0], ctx.SB.songs[0].id);
  ctx.undo();
  assert.equal(ctx.data.get('songbook.lists'), lists);
  assert.equal(ctx.data.get('songbook.songs'), '{"songs":[]}');
  assert.equal(JSON.parse(ctx.data.get('songbook.state')).cur, 'original');
});

for (const key of ['songbook.songs', 'songbook.lists']) {
  test('write failure at ' + key + ' keeps the editor open and rolls back', () => {
    const ctx = editor(key);
    const before = JSON.stringify(ctx.SB);
    const stored = new Map(ctx.data);
    ctx.sbSaveEdit();
    assert.equal(JSON.stringify(ctx.SB), before);
    assert.deepEqual(ctx.data, stored);
    assert.equal(ctx.elements.sbEditSheet.hidden, false);
    assert.match(ctx.message, /Gerätespeicher voll/);
    assert.equal(typeof ctx.undo, 'function', 'a way out: save the song as a file');
  });
}

test('backup rejects malformed songs and rolls back a partial restore', () => {
  const ctx = editor('metro.state');
  assert.equal(ctx.validBackupEntry('songbook.songs', '{"songs":[{}]}'), false);
  assert.equal(ctx.validBackupEntry('songbook.songs', '{"songs":[]}'), true);
  assert.ok(ctx.validBackupEntry('app.startMode', 'home'));
  assert.ok(ctx.validBackupEntry('app.startMode', 'book'));
  assert.ok(!ctx.validBackupEntry('app.startMode', 'unknown'));
  assert.ok(ctx.validBackupEntry('guide', '{"inst":"guitar"}'));
  assert.ok(!ctx.validBackupEntry('guide', '{"seen":1}'));
  assert.ok(!ctx.validBackupEntry('songbook.mix', '{"bass":110}'));
  const stored = new Map(ctx.data);
  assert.equal(ctx.saveEntries([['app.view','songs'], ['songbook.songs','{"songs":[{"id":"a","src":"test"}]}'], ['metro.state','{}']]), false);
  assert.deepEqual(ctx.data, stored);
});

test('full cache covers all recordings, is distinct from lite and preserves unrelated caches', async () => {
  const scope = 'https://example.org/music/';
  const buckets = new Map([['other-app', []], ['app-v128', []]]);
  function worker(search) {
    const handlers = {};
    const ctx = {
      self: { registration: { scope }, location: { search }, clients: { claim() {} },
        addEventListener(name, callback) { handlers[name] = callback; } },
      URL, Request: class { constructor(path) { this.url = new URL(path, scope).href; } },
      caches: {
        keys: async () => [...buckets.keys()],
        delete: key => buckets.delete(key),
        open: async key => ({
          async match(url) {
            const entry = buckets.get(key)?.find(request => request.url === url);
            if (entry) return { json: async () => entry.metadata };
          },
          addAll(requests) {
            for (const request of requests) assert.ok(fs.existsSync(request.url.slice(scope.length) || '.'), request.url);
            buckets.set(key, requests);
          },
          keys: async () => buckets.get(key) || []
        })
      }
    };
    vm.runInNewContext(fs.readFileSync('sw.js','utf8'), ctx);
    ctx.run = async (name, data) => {
      let pending;
      handlers[name]({ data, ports: [], waitUntil(promise) { pending = promise; } });
      await pending;
    };
    return ctx;
  }
  const guest = worker('?lite=1');
  await guest.run('install');
  assert.equal(await guest.checkOffline(), false);
  const app = worker('');
  await app.run('install');
  assert.equal(buckets.size, 5);
  const manifest = { url: scope + 'manifest.webmanifest', metadata: { name: 'Musikwerkzeug' } };
  buckets.set('app-v128', [manifest, { url: scope + 'sounds/piano-33.mp3' }]);
  buckets.set('app-v127', [manifest, { url: 'https://example.org/other/index.html' }]);
  buckets.set('app-v126', [{ ...manifest, metadata: { name: 'Other app' } }]);
  await guest.removeOldCache('app-v128');
  assert.ok(buckets.has('app-v128'));
  await app.run('activate');
  assert.equal(buckets.size, 7, 'activate only takes control, so the switch stays quick');
  await app.run('message', 'CLEANUP');
  assert.equal(buckets.size, 5);
  assert.ok(!buckets.has('app-v128'));
  assert.ok(buckets.has('other-app') && buckets.has('app-v127') && buckets.has('app-v126'));
  const appFiles = buckets.get(vm.runInNewContext('CACHE', app));
  const soundFiles = buckets.get(vm.runInNewContext('SOUNDS_CACHE', app));
  for (const file of fs.readdirSync('sounds').filter(name => name.endsWith('.mp3'))) {
    assert.ok(soundFiles.some(request => request.url === scope + 'sounds/' + file), file);
  }
  assert.equal(await app.checkOffline(), true);
  soundFiles.pop();
  assert.equal(await app.checkOffline(), false);
  appFiles.pop();
  assert.equal(await app.checkOffline(), false);
});

test('live reconnect forwards the latest section and the missing song list to the guest', async () => {
  const guest = {};
  const session = { room: 'local', exp: Date.now() + 60000, i: 0, b: 0 };
  const ctx = {
    SBL: session, sbLiveOk: true, sbLiveQ: Promise.resolve(), navigator: { onLine: false },
    sbLiveNet(value) { ctx.connected = value; }, sbLiveSave() {}, sbLiveData: () => ['Test'],
    setTimeout() {}, clearTimeout() {}, addEventListener(event, handler) { ctx[event] = handler; },
    MWSING: { live: {
      sealSongs: async (_, songs) => JSON.stringify(songs),
      async write(room, token, update) {
        if (!ctx.navigator.onLine) throw Error('offline');
        Object.assign(guest, update);
      }
    } }
  };
  vm.runInNewContext(section('let liveRetryTimer;', 'async function sbLiveStart'), ctx);
  await ctx.sbLiveWrite(true);
  session.b = 3;
  await ctx.sbLiveWrite();
  assert.equal(ctx.connected, false);
  assert.deepEqual(guest, {});
  ctx.navigator.onLine = true;
  ctx.online();
  await ctx.sbLiveQ;
  assert.equal(ctx.connected, true);
  assert.match(guest.pos, /^0\.3\./);
  assert.equal(guest.songs, '["Test"]');
  assert.ok(!session.pending);
});

const music = {};
vm.runInNewContext(fs.readFileSync('music.js', 'utf8') +
  'let prHist = []; ' + section('function prJudge(', '// ---- Mitspielen') +
  section('/* <yin> */', '/* </yin> */') +
  section('const SB_LETTER', 'const SB_FS') +
  section('const SB_SUFFIX', 'const sbIsGerman'), music);

test('all keys and capo combinations keep sounding chords and slash bass in sync', () => {
  const names = 'C C# D Eb E F F# G Ab A Bb H'.split(' ');
  for (let root = 0; root < 12; root++) {
    const chord = music.sbChord(names[root] + 'm/G', true);
    for (let capo = 0; capo < 12; capo++) {
      for (let tr = -6; tr <= 6; tr++) {
        const pitch = music.songPitch(2, capo, tr);
        const shape = music.sbChord(music.sbChordText(chord, pitch.shape, names), true);
        assert.equal((shape.root + capo) % 12, (root + 14 + tr) % 12);
        assert.equal((shape.bass + capo) % 12, (21 + tr) % 12);
        assert.equal(shape.type, 'min');
      }
    }
  }
  assert.equal(music.sbChord('B', false).root, 11);
  assert.equal(music.sbChord('B', true).root, 10);
});

test('singing range and reference tones with vibrato', () => {
  assert.equal(music.vocalShift(52, 70, 55, 73), -3);
  assert.equal(music.vocalShift(52, 70, 47, 68), null);
  assert.equal(music.vocalShift(52, 70, 54, 68), 0);
  for (const rate of [44100, 48000]) {
    const work = new Float32Array(4096);
    for (const hz of [110, 220, 440]) {
      const samples = Float32Array.from({ length: 4096 }, (_, i) =>
        0.4 * Math.sin(2 * Math.PI * hz * i / rate));
      const result = music.detectVoice(samples, rate, work);
      assert.ok(Math.abs(result.freq - hz) < 1);
    }
    const voice = music.voiceNew();
    for (let t = 0; t <= 900; t += 20) music.voiceStep(voice, 69 + 0.45 * Math.sin(t * Math.PI / 100), t);
    assert.ok(voice.settled && Math.abs(voice.line - 69) < 0.05);
  }
});

test('five open chords in synthetic guitar spectra', () => {
  for (const [root, type, notes] of [
    [0, 'maj', [48,52,55,60,64]], [7, 'maj', [43,47,50,55,59,67]],
    [2, 'maj', [50,57,62,66]], [9, 'min', [45,52,57,60,64]], [4, 'min', [40,47,52,55,59,64]]
  ]) {
    for (const fs of [44100, 48000]) {
      const db = new Float32Array(4096).fill(-110);
      for (const note of notes) {
        const frequency = 440 * 2 ** ((note - 69) / 12);
        for (let h = 1; h <= 5; h++) {
          const index = Math.round(frequency * h * 2 * db.length / fs);
          db[index] = Math.max(db[index], -15 - h * 8);
        }
      }
      const result = music.prdAnalyse(db, fs, 440);
      const best = music.prdRank(result, ['maj','min'])[0];
      assert.deepEqual([best.root, best.type], [root, type]);
      let chord;
      for (let age = 0; age <= 350; age += 70)
        chord = music.prJudge({ ...result, loud: true, age }, 4);
      assert.deepEqual([chord?.root, chord?.type], [root, type]);
    }
  }
});

test('mix scales the three parts independently without shifting beats', () => {
  const events = [];
  const mix = { piano: 100, bass: 100, drums: 100 };
  const ctx = { ctx:{currentTime:1.75}, mix, PN_READY: true, SBA: { snd: 'piano', drum: true, meter: { n: 4, grp: 1 } },
    pnNote: (...args) => events.push(args), drumHit: (...args) => events.push(args) };
  vm.runInNewContext(fs.readFileSync('band.js', 'utf8') + section('function sbaPlay(', 'function sbaName('), ctx);
  function bar() {
    events.length = 0;
    for (let b = 0; b < 4; b++) ctx.sbaPlay({ v: { up: [60,64,67], lo: 36 } }, 2 + b / 2, .5, b, b === 0);
    return events.slice();
  }
  const full = bar();
  assert.deepEqual(full.filter(e => e[0] === 'kick').map(e => e[1]), [2,3]);
  assert.equal(full.filter(e => e[0] === 36).length, 2);
  assert.equal(full.filter(e => e[0] === 60).length, 4);
  for (const [part, id] of [['piano',60], ['bass',36], ['drums','kick']]) {
    mix[part] = 50;
    assert.equal(bar().find(e => e[0] === id)[2], full.find(e => e[0] === id)[2] / 2);
    mix[part] = 0;
    assert.ok(!bar().some(e => e[0] === id));
  }
  assert.equal(bar().length, 0);
});

const practice = vm.runInNewContext(fs.readFileSync('practice.js', 'utf8') + '\nPractice');
test('15-minute plans retain progress across three days and trim old entries', () => {
  for (const inst of ['guitar','piano','bass','voice','rhythm']) {
    let saved = {};
    for(let i=0; i<35; i++) {
      const now = new Date(2027, 2, 26 + i, 12);
      const plan = practice.coach(inst, saved, now);
      // every plan holds 15 minutes and only targets the app registers (the metronome is 'metro', not an Üben entry)
      assert.equal(plan.lessons.reduce((sum, [, minutes]) => sum + minutes, 0), 15, inst + ' day ' + i);
      assert.ok(plan.lessons.every(([id]) => id !== 'pr:metro'), inst + ' day ' + i);
      assert.equal(plan.stage, i < 2 ? 0 : i < 5 ? 1 : 2);
      assert.equal(plan.done.length, 0);
      assert.equal(plan.previousMinutes, Math.min(6, i) * 15);
      saved = plan.record(plan.lessons.map(([id]) => id));
      assert.equal(saved.history.at(-1).minutes, 15);
      assert.equal(saved.history.length, Math.min(i+1, 28));
      const reopened = practice.coach(inst, saved, now);
      assert.equal(reopened.done.length, plan.lessons.length);
      assert.equal(reopened.record([]).history.length, saved.history.length);
    }
  }
  assert.ok(!practice.validHistory([{date:'2027-01-01',minutes:200}]));
});

test('sustained voice capture rejects transients, dropouts and octave slips', () => {
  const pitch = practice.capture();
  for(let i=0; i<=600; i+=40) pitch(57+Math.sin(i)*0.15,i);
  pitch(69,640);
  pitch(null,680);
  pitch(81,720);
  let result;
  for(let i=1000; i<=1600; i+=40) result=pitch(72,i);
  assert.deepEqual([result.low,result.high,result.count],[57,72,2]);
});

test('a fifth alone cannot advance the chord exercise', () => {
  const chroma = Array(12).fill(0);
  chroma[4] = 0.6;
  chroma[11] = 0.4;
  for (let i=0; i<10; i++) assert.equal(music.prJudge({chroma,bass:4,notes:2,loud:true,age:200+i*70},4,true),null);
});

test('band dynamics preserve downbeats and silence muted parts in each arrangement', () => {
  const band = vm.runInNewContext(fs.readFileSync('band.js','utf8')+'\nplayBandStep');
  for(const [n,grp] of [[2,1],[3,1],[4,1],[6,3],[12,3]]) {
    for(const style of ['normal','quiet','pulse']) {
      const events = [], notes = [];
      const config = {SBA:{meter:{n,grp,comp:grp===3},snd:'piano',drum:true},PN_READY:true,
        mix:{style,piano:100,drums:100,bass:0}, pnNote:(...args)=>notes.push(args),drumHit:(...args)=>events.push(args)};
      for(let b=0;b<n;b++) band(config,{v:{lo:36,up:[60,64,67]}},2+b/4,.25,b,b===0);
      assert.equal(events[0][1],2);
      assert.ok(notes.every(([m,t])=>m>=60 && t>=1.996 && t<2+n/4));
      if(style==='quiet') assert.equal(notes.length,3);
      if(style==='pulse') {
        assert.equal(notes.length,6*n/grp);
        assert.equal(notes[3][1], 2 + (grp===3 ? 0.5 : 0.125));
      }
    }
  }
});

test('existing singing plan retains checked minutes until the next local day', () => {
  const now = new Date(2027, 0, 3, 10);
  const old = {day:now.toLocaleDateString('de-DE'),done:['pr:ear']};
  const today = practice.coach('voice',old,now);
  const saved = today.record(today.done);
  assert.equal(saved.history[0].minutes,3);
  assert.equal(practice.coach('voice',saved,now).lessons.length,4);
  const tomorrow = practice.coach('voice',saved,new Date(2027,0,4));
  assert.equal(tomorrow.lessons[0][0],'pr:sing');
  assert.equal(tomorrow.previousMinutes,3);
});

test('rhythm and Cajón backups keep valid scores and reject impossible ones', () => {
  const { validBackupEntry } = editor();
  assert.ok(validBackupEntry('cajon.prefs', '{"bpm":0,"done":{"pop":4}}'));
  assert.ok(!validBackupEntry('cajon.prefs', '{"bpm":500}'));
  assert.ok(!validBackupEntry('cajon.prefs', '{"done":{"pop":5}}'));
  assert.ok(validBackupEntry('rhythm.prefs', '{"best":{"b1":100}}'));
  assert.ok(!validBackupEntry('rhythm.prefs', '{"best":{"b1":101}}'));
});

test('extra taps reduce rhythm accuracy and prevent tempo increases', () => {
  const status = {}, stat = { ok: 0, n: 0 };
  const ctx = { RHS: { stat }, RH: { mode: 'blocks', ramp: true, bpm: 80 }, $: () => status };
  vm.runInNewContext(section('function rhJudge(', 'async function rhStart('), ctx);
  ctx.rhJudge({ exp: Array.from({ length: 4 }, () => ({ r: 'ok' })), taps: 5, extra: 1 });
  assert.deepEqual(stat, { ok: 4, n: 5 });
  assert.match(status.textContent, /1 zu viel/);
  ctx.rhJudge({ exp: [], taps: 0 });
  assert.match(status.textContent, /Pause gehalten/);
  ctx.rhJudge({ exp: [], taps: 1 });
  assert.match(status.textContent, /still/);
});

test('manual chord changes respect the pulse, then hold and resume in both meters', () => {
  for (const [sig, steps, pulse] of [['4/4', 8, 2], ['6/8', 6, 3]]) {
    const clock = { currentTime: 0 }, played = [];
    const state = { on: true, D: { p: { sig }, chs: [0, 1, 2, 3] }, nextT: 0, k: 0 };
    const scope = {
      PYS: state, PY: { bpm: 60, bars: 2 }, ctx: clock,
      pyPlaySlot: (_, index) => played.push(index), pyBassOn: () => false, setTimeout() {}
    };
    vm.runInNewContext(section('function pySchedule()', '// ---- Worship pad:'), scope);
    const tick = () => { scope.pySchedule(); clock.currentTime += 0.5; };
    tick();
    state.hold = true;
    state.jump = 2;
    for (let i = 1; i < pulse + 4 * steps; i++) tick();
    assert.deepEqual(played.slice(0, pulse), Array(pulse).fill(0));
    assert.deepEqual(played.slice(pulse), Array(4 * steps).fill(2));
    state.hold = false;
    tick();
    assert.equal(played.at(-1), 3);
  }
});

test('device timing ignores outliers, rejects unstable or incomplete calibration and replaces previous bias', () => {
  const scope = {};
  vm.runInNewContext(section('function rhEstimate(', 'function rhEndMeasure('),scope);
  assert.equal(scope.rhEstimate([80,81,91,79,80,81,-170,269]),81);
  assert.equal(scope.rhEstimate([-101,-99,-100,-105,-90]),-100);
  assert.equal(scope.rhEstimate([10,11,12,13]),null);
  assert.equal(scope.rhEstimate([-180,-160,-30,10,145,204]),null);
  assert.equal(scope.rhEstimate(Array(8).fill(270)),null);
  assert.equal(scope.rhEstimate(Array(8).fill(0)),0);
});

test('positive and negative offsets match taps to the right sixteenth across bar boundaries', () => {
  for (const ms of [220,-220,0]) {
    const event={t:2,slot:0.1,r:''}, bar={k:'you',t:2,end:3,exp:[event],taps:0,extra:0};
    const scope={ctx:{state:'running',currentTime:2+0.02+0.012+ms/1000},rhTiming:{ms},
      RHS:{on:true,bars:[bar]},audioContext:()=>true,rhLat:()=>.02,drumHit(){},setTimeout(){},
      $:()=>({classList:{add(){}}})};
    vm.runInNewContext(section('function rhInputTime()', 'function rhEstimate(')+section('function rhTap()', 'function rhJudge('),scope);
    scope.rhTap();
    assert.equal(event.r,'ok');assert.equal(bar.taps,1);
    scope.rhTap();assert.equal(bar.extra,1);
  }
});

test('coach checks all 68 groove steps, skips silence and ghosts, requires the weak spot at the target tempo', () => {
  const CJ={mode:'grooves',drills:{},done:{}}, CJS={};
  const scope={CJ,CJS,CJM:{on:false},cjSave(){},cjCoachRender(){},cjRowMarks(){},$:()=>({}),
    cjStepsRender(){},cjListRender(){},toast(){},cjCur:()=>CJS.G};
  vm.runInNewContext(section('const CJ_ST =', 'const CJ_VIEWS =')+
    section('function cjHand(', 'function cjBpmFor(')+section('function cjCount(', 'function cjCoachRender(')+
    section('function cjLearn(', 'async function cjStart(')+section('function cjExpected(', 'function cjInput(')+
    section('function cjJudge(', '// ---- notation row ----')+'\nthis.grooves=CJ_GR;',scope);
  assert.equal(scope.grooves.length,17);
  for (const G of scope.grooves) for (let step=0;step<4;step++) {
    assert.equal(G.s.length,G.beats*G.g);
    Object.assign(CJ,{gr:G.id,step,bpm:G.bpm,drills:{}});
    Object.assign(CJS,{G,t0:0,sd:.2,good:0,previous:[],slow:false,ready:false,awarded:false,stat:{ok:0,n:0},taps:[]});
    const play=(b,bad=false)=>{
      CJS.taps=scope.cjExpected(b).filter(e=>e.k!=='g');
      if(bad) CJS.taps[0].k=CJS.taps[0].k==='S'?'B':'S';
      scope.cjJudge(b);
    };
    const key=scope.cjDrillKey();
    play(0,true);scope.cjJudge(1);play(2,true);
    assert.equal(CJ.drills[key],undefined);
    play(3,true);
    assert.ok(scope.cjValidDrill(key,CJ.drills[key]));
    assert.match(scope.cjAdvice(G,CJ.drills[key]),/Schlagart/);
    CJS.slow=true;play(4);play(5);
    assert.ok(CJS.ready);assert.ok(CJ.drills[key]);assert.equal(CJS.awarded,false);
    CJS.slow=false;CJS.good=0;play(6);assert.ok(CJ.drills[key]);
    play(7);assert.equal(CJ.drills[key],undefined);assert.equal(CJS.awarded,true);
  }
});

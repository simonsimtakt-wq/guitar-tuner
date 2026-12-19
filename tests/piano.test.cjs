const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
function section(start, end) {
  const offset = html.indexOf(start), limit = html.indexOf(end,offset + 1);
  assert.ok(offset >= 0 && limit > offset,start);
  return html.slice(offset,limit);
}
const scope = { ST: { ppat:'p-stride', best:{'p-stride':88} } };
vm.runInNewContext([
  section('const CH_TYPES =','// chord tones spelled'),
  section('const chBassOf =',';') + ';',
  section('const PNP_LEVELS =','// one step on the piano;'),
  section('function pyVoices(', 'var PY_FING_L'),
  section('const PS_ALTAR =','function psAltar()'),
  'Object.assign(this,{PNP,CH_TYPES,PS_ALTAR,pnpList});'
].join('\n'),scope);
const {PNP,CH_TYPES,PS_ALTAR,pyVoices,pnpVoice,pnpNotes} = scope;

test('practice selection, legacy pattern and complete measures', () => {
  assert.equal(scope.ST.ppat,'p-altbass');
  assert.equal(scope.ST.best['p-altbass'],88);
  assert.equal(scope.pnpList().length,14);
  assert.equal(new Set(PNP.map(p=>p.id)).size,36);
  for(const p of PNP) assert.equal(p.s.length,parseInt(p.sig)*p.grid,p.id);
});

test('both hands fit their registers in every key and chord type', () => {
  for(const p of PNP) {
    let prev=null;
    for(const [type] of CH_TYPES) for(let root=0;root<12;root++) {
      const chord = {type,root}, v = pnpVoice(chord,prev,p);
      prev=v;
      const label = [p.id,type,root].join(' ');
      assert.ok(v.rh.at(-1)-v.rh[0]<=12,label);
      for(let i=0;i<p.s.length;i++) {
        const notes = pnpNotes(p,i,v,chord);
        assert.equal(!!notes.length,!!p.s[i],label);
        assert.ok(notes.every(x=>Number.isInteger(x.m) && x.m>=33 && x.m<=96),label);
        const left=notes.filter(x=>x.hand==='l').map(x=>x.m);
        const right=notes.filter(x=>x.hand==='r').map(x=>x.m);
        assert.ok(Math.max(...left)<Math.min(...right),label);
      }
    }
  }
});

test('altar patterns have distinct gestures and reachable keys across all twelve keys', () => {
  for(let key=0;key<12;key++) {
    const chords=['add9','add9','m7','sus4'].map((type,i)=>({type,bass:null,root:(key+[0,5,9,7][i])%12}));
    const voices=pyVoices(chords);
    for(const [index,voice] of voices.entries()) {
      const shapes=new Set();
      for(const pattern of PS_ALTAR) {
        const {lh,rh}=scope.psAltarGrip(pattern,voice,voices[0]);
        if(pattern.octave)assert.equal(lh[1]-lh[0],12);
        const hands=pattern.play(rh.map((_,j)=>j),index);
        shapes.add(JSON.stringify(hands));
        // Every variant must actually spell the named chord.
        const sounding = hands.flatMap((groups,h) => groups.flat().map(j => [lh,rh][h][j]%12));
        const required = [[0,2,4,7],[0,2,4,7],[0,3,7,10],[0,5,7]][index];
        assert.deepEqual(new Set(sounding),new Set(required.map(x=>(chords[index].root+x)%12)),pattern.name);
        assert.equal(rh.at(-1), voices[0].rh.at(-1));
        const next=scope.psAltarGrip(pattern,voices[(index+1)%4],voices[0]);
        assert.ok(Math.abs(lh[0]-next.lh[0])<=7);
        hands.forEach((groups,h)=>groups.forEach(group=>{
          const notes=group.map(i=>[lh,rh][h][i]);
          assert.ok(notes.length && notes.every(Number.isInteger),pattern.name);
          assert.ok(Math.max(...notes)-Math.min(...notes)<=12,pattern.name);
        }));
        assert.ok(lh.at(-1)<rh[0],key+' '+pattern.name);
      }
      assert.equal(shapes.size,PS_ALTAR.length);
    }
  }
});

test('6/8 gives two clicks per bar and a two-pulse count in', () => {
  const pattern=PNP.find(p=>p.id==='p-gospel68'), hits=[];
  const clock={currentTime:3.88};
  const T={on:true,piano:true,count:2,nextT:0,queue:[],pending:[],step:0,bar:0};
  const player={T,ctx:clock,M:{bpm:60},ST:{pianoClick:true,pianoTone:false,every:1},pnpStep:()=>[],stVel:()=>1,
    stPat:()=>pattern, stBeats:()=>6, stClick:t=>hits.push(t),
    stChords:()=>[{root:0,type:'maj'}], pnpVoice:()=>({}),pnpFingers:()=>({}),stTone:()=>false};
  vm.runInNewContext(section('function stSchedule()', 'let stRequest ='),player);
  player.stSchedule();
  assert.deepEqual(hits.map(t=>Math.round(t*100)),[0,100,200,300]);
  assert.equal(T.queue.filter(x=>x.step!==undefined).length,6);
});

test('Stop can shorten a scheduled release without lengthening an earlier one', () => {
  const stops=[];
  const voice={release:Infinity,g:{gain:{value:0.6,cancelScheduledValues(){},setValueAtTime(){},setTargetAtTime(){}}},
    src:{stop:t=>stops.push(t)}};
  const player={};
  vm.runInNewContext(section('function pnDamp(', '// one note;'),player);
  player.pnDamp(voice,3,0.12);
  player.pnDamp(voice,0.1,0.05);
  player.pnDamp(voice,2,0.12);
  assert.equal(stops.length,2);
  assert.equal(stops[1],0.55);
});

test('all built-in progressions return smoothly, including the last-to-first change', () => {
  const presets=vm.runInNewContext(section('const ST_PRESETS =','const ST =')+'ST_PRESETS');
  vm.runInNewContext(section('function pnpRightFingers(', 'function stHands('),scope);
  for(const p of PNP) for(const {name,chords} of Object.values(presets)) {
    const line=scope.pnpArrange(chords.map(([root,type])=>({root,type})),p);
    let prev=null;
    const vs=line.map(ch=>prev=pnpVoice(ch,prev,p));
    vs.forEach((v,i)=>{
      const label=[p.id,name,i].join(' '), j=(i+1)%vs.length;
      assert.ok(Math.abs(v.bass-vs[j].bass)<=7,label);
      assert.ok(Math.abs(v.rh.at(-1)-vs[j].rh.at(-1))<=7,label);
      const played={l:[],r:[]};
      p.s.forEach((_,step)=>{
        const fm=scope.pnpFingers(p,v,step,line[j]);
        for(const n of pnpNotes(p,step,v,line[j])){
          assert.ok(Object.values(fm[n.hand]).includes(n.m),label+' finger '+n.m);
          played[n.hand].push(n.m);
        }
      });
      if(p.id==='p-waltzarp') assert.equal(played.r.length,0);
      else {
        assert.ok(Math.max(...played.l)<Math.min(...played.r),label);
        const pcs=new Set([...played.l,...played.r].map(m=>m%12));
        for(const iv of v.iv) assert.ok(pcs.has((v.root+iv)%12),label+' missing '+iv);
      }
    });
  }
});

test('open fifth must retain minor third and seventh, and resolve the suspension into Dadd9', () => {
  const chords=['add9','add9','m7','sus4'].map((type,i)=>({type,bass:null,root:[2,7,11,9][i]}));
  const vs=pyVoices(chords);
  const pattern=PS_ALTAR.find(p=>p.name==='Offene Quinte');
  const played=Array.from(vs,({lh,rh},i)=>Array.from(pattern.play(rh.map((_,j)=>j),i),
    (groups,h)=>Array.from(groups.flat(),k=>[lh,rh][h][k])));
  assert.deepEqual(played,[
    [[50,57],[64,66,69]], [[43,50],[59,67,69]],
    [[47,54],[62,69]], [[45,52],[62,69]]
  ]);
  assert.deepEqual(Array.from(vs[1].rh),[59,62,67,69]);
  assert.deepEqual(Array.from(vs[2].rh),[59,62,66,69]);
});

test('swing lengths meet on the next beat while straight eighths remain even', () => {
  const player={ctx:{currentTime:0}, T:{on:true,pending:[]}, swingFrac:()=>2/3,
    stHandSel:()=> 'b', pnpNotes:()=>[{m:62,hand:'l',vv:0.5}],pnpNext:()=>1};
  const rings=[];
  player.pnNote=(_m,_when,_v,ring)=>rings.push(ring);
  vm.runInNewContext(section('function pnpStep(', 'const PNP_WORD'),player);
  for(const swing of [true,false]) for(const i of [0,1])
    player.pnpStep(0,i,{},0.3,{s:['1','5'],swing},1);
  assert.deepEqual(rings.map(n=>Math.round(n*1000)),[400,200,300,300]);
});

test('manual chord change clears only the previous non-common piano tones', () => {
  const damped=[];
  const player={pnAll:[{midi:60,prayer:true},{midi:62,prayer:true},{midi:58}],
    pnDamp:(n,t)=>damped.push([n.midi,t])};
  vm.runInNewContext(section('function pyChangePedal(', 'function pyControls('),player);
  player.pyChangePedal({lh:[50],rh:[62,66,69]},1.2);
  assert.deepEqual(damped,[[60,1.2]]);
});

test('both accompaniment gestures put each hand on its intended pulse, with the same keys in audio and silent practice',()=>{
  const played=[];
  const player={...scope,T:{on:true,pending:[]},ctx:{currentTime:0},stHandSel:()=> 'b',
    pnNote:(m,_when,vel,ring)=>{played.push([m,vel,ring]);}};
  vm.runInNewContext(section('function pnpStep(', 'const PNP_WORD')+
    section('function pnpHeld(', 'function stShowAttack(')+section('function stVel(', '/* ---------- scheduler'),player);
  for(const [id,pulses] of [
    ['p-bell',[[50,62,64,66],[],[],[69],[62,64,66],[],[69],[]]],
    ['p-relay68',[[38],[45],[50],[62,64,66],[],[69]]]
  ]) {
    const p=PNP.find(q=>q.id===id);
    const line=scope.pnpArrange([[2,'add9'],[7,'add9'],[11,'m7'],[9,'sus4']].map(([root,type])=>({root,type})),p);
    const v=pnpVoice(line[0],null,p);
    const stepDur=60/p.bpm/(p.sig==='6/8'?3:p.grid);
    const volume=[];
    for (let i=0;i<p.s.length;i++) {
      played.length=0;
      const keys=player.pnpStep(i*stepDur,i,v,stepDur,p,player.stVel(p,i),line[1]);
      assert.deepEqual(played.map(n=>n[0]),pulses[i]);
      assert.deepEqual(Array.from(keys,n=>n.m),pulses[i]);
      assert.deepEqual(Array.from(pnpNotes(p,i,v,line[1]),n=>n.m),pulses[i]);
      for(const [,vel,ring] of played) {
        assert.ok(vel>0 && vel<.6);
        assert.ok(Math.abs((p.s.length-i)*stepDur-ring)<1e-8);
      }
      volume.push(played[0]?.[1]);
    }
    assert.ok(volume[0]>volume.filter(Number.isFinite).at(-1));
    const i=id==='p-bell'?3:5;
    assert.deepEqual(Array.from(player.pnpHeld(p,i,v,line[1],'both'),n=>n.m),[50]);
    assert.deepEqual(Array.from(player.pnpHeld(p,i,v,line[1],'r')),[]);
  }
});

test('held keys stop at releases, repeated attacks and bar lines in all 36 patterns',()=>{
  vm.runInNewContext(section('function pnpHeld(', 'function stShowAttack('),scope);
  for (const p of PNP) {
    const chord={root:0,type:'maj'},v=pnpVoice(chord,null,p);
    const held={l:[],r:[]};
    for(let i=0;i<p.s.length;i++){
      const now=pnpNotes(p,i,v,chord);
      const continued=scope.pnpHeld(p,i,v,chord,'both');
      for(const hand of ['l','r']){
        const attacks=Array.from(now).filter(n=>n.hand===hand);
        assert.deepEqual(Array.from(continued).filter(n=>n.hand===hand).map(n=>n.m),attacks.length?[]:held[hand],p.id+' '+i);
        if(attacks.length) held[hand]=attacks.filter(n=>!n.short).map(n=>n.m);
      }
    }
  }
});

test('bell keeps the same upper A throughout the praise progression, and four-note arpeggios use the closest inversion',()=>{
  for(const id of ['p-bell','p-ballad','p-arpr']){
    const p=PNP.find(p=>p.id===id);
    const line=scope.pnpArrange([[2,'add9'],[7,'add9'],[11,'m7'],[9,'sus4']].map(([root,type])=>({root,type})),p);
    let v=null;
    const grips=line.map(ch=>Array.from((v=pnpVoice(ch,v,p)).rh));
    assert.deepEqual(grips,[[62,64,66,69],[59,62,67,69],[59,62,66,69],[62,64,69]]);
  }
});

test('a guided lesson fixes bass and right hand, free chords keep their own voicing', () => {
  const p = PNP.find(p => p.id === 'p-whole');
  const lesson = [{root:2,type:'maj',pianoBass:50,pianoRh:[62,66,69]},{root:7,type:'maj',pianoBass:55,pianoRh:[62,67,71]}];
  const line = scope.pnpArrange(lesson,p);
  let v = null;
  const got = line.map(ch => { v = pnpVoice(ch,v,p); return [v.bass,Array.from(v.rh)]; });
  assert.deepEqual(got,[[50,[62,66,69]],[55,[62,67,71]]]);
  // the D stays under the right hand, and bar 1 sounds exactly these keys
  const first = pnpVoice(line[0],null,p);
  const notes = Array.from(pnpNotes(p,0,first,line[0])).map(n => n.m).sort((a,b) => a-b);
  assert.deepEqual(notes,[50,62,66,69]);
  const free = pnpVoice({root:2,type:'maj'},null,p);
  assert.ok(free.rh.length >= 3);
});

test('a run with a bar limit ends on the next one, a silent run still clicks', () => {
  const pattern = PNP.find(p => p.id === 'p-whole'), hits = [], timers = [];
  const clock = {currentTime:0};
  const T = {on:true,piano:true,count:0,nextT:0,queue:[],pending:[],step:0,bar:0,limit:2,silent:true,ending:false};
  let stopped = 0;
  const player = {T,ctx:clock,M:{bpm:120},ST:{pianoClick:false,pianoTone:true,every:1},pnpStep:()=>[],stVel:()=>1,stRequest:7,
    stPat:()=>pattern, stBeats:()=>4, stClick:t=>hits.push(t), strumStop:()=>{stopped++;T.on=false;},
    setTimeout:(f,ms)=>timers.push([f,ms]),
    stChords:()=>[{root:2,type:'maj'},{root:7,type:'maj'}], pnpVoice:()=>({}),pnpFingers:()=>({}),stTone:()=>false};
  vm.runInNewContext(section('function stSchedule()', 'let stRequest ='),player);
  for (let t = 0; t <= 6 && !timers.length; t += 0.025) { clock.currentTime = t; player.stSchedule(); }
  assert.equal(T.queue.filter(x => x.step === 0).length,2,'two bars were scheduled');
  assert.equal(hits.length,8,'the click sounds although the click is switched off');
  assert.equal(timers.length,1); assert.equal(T.ending,true);
  const before = T.queue.length; clock.currentTime += 0.5; player.stSchedule();
  assert.equal(T.queue.length,before,'nothing is scheduled after the end');
  timers[0][0]();
  assert.equal(stopped,1);
});

test('Grand: a queued progression preserves its opening, 29 overlapping notes still trigger damping', () => {
  const player = {
    ctx: { state:'running', currentTime:0,
      createBufferSource:()=>({playbackRate:{},connect(){},start(){}}),
      createGain:()=>({gain:{},connect(){}}) },
    audioContext:()=>true, pnOut:()=>({}), master:()=>({}), grandRoom:x=>x, A4:440, PIANO_SAMPLES:[61],
    grandStrike:note=>({note,buffer:{},duration:5,offset:0,gain:.1})
  };
  vm.runInNewContext(section('const pnVoices = new Map()', 'function pnRelease('),player);
  const queued = Array.from({length:54},(_,i)=>player.pnNote(50+i%4,Math.floor(i/4)*1.65,.5,1.46));
  for (const voice of queued) assert.equal(voice.release,voice.t+1.46);
  const together = Array.from({length:29},(_,i)=>player.pnNote(40+i,30+i*.001));
  assert.equal(together[0].release,together[28].t);
  assert.equal(together[1].release,Infinity);
});
function handModel(){
  const env={document:{createElement:()=>({})}};
  vm.runInNewContext(section('const handBones=', '// A key is a hinged')+'Object.assign(this,{handBones,handRoots});',env);
  return env;
}
test('3D hand: fixed phalanges and anchored D across the D to G change',()=>{
  const env=handModel();
  let bones=[];
  const surface={bone:(a,b)=>bones.push([a,b]),nail:()=>{},volume:()=>{}};
  const dist=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));
  for(const dir of [-1,1]){
    for(let i=0;i<30;i++){
      bones=[];
      const d={f:0,x:0,y:5.54,z:.16,active:true,m:62};
      const targets=[d,{f:2,x:dir*(i<9?2.5:3),y:i<9?3.6:4.84,z:i<9?.59:.16,active:true,m:i<9?66:67},
        {f:4,x:dir*(i<9?4:5),y:5.16,z:.12,active:true,m:i<9?69:71}];
      env.playingHand(surface,String(dir),targets,dir,()=>{},i/60,false);
      const digits=bones.slice(-15);
      for(let j=0;j<15;j++){
        const [a,b]=digits[j];
        assert.ok(Math.abs(dist(a,b)-env.handBones[Math.floor(j/3)][j%3])<1e-6);
      }
      for(const t of targets){
        if(t.f && i>=9 && i<19)continue;
        const err=dist(digits[3*t.f+2][1],[t.x,t.y,t.z]);
        assert.ok(err<.01,'contact error '+err+' on finger '+t.f+' at '+i);
      }
    }
  }
});

test('3D hand: tuck the idle left thumb when the right hand holds D above G',()=>{
  const env=handModel(), bones=[];
  env.playingHand({bone:(a,b)=>bones.push(b),nail:()=>{},volume:()=>{}},
    'l',[{f:4,x:0,y:5.25,z:.12,active:true,m:55}],-1,()=>{},0,true,-4+.98);
  const tips=bones.slice(-15);
  assert.ok(tips[2][0]<3.1,'leave room for the right thumb');
  assert.ok(Math.abs(tips[14][0])<.01,'left little finger on G');
});

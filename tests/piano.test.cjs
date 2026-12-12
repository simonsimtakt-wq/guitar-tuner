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
  assert.equal(scope.pnpList().length,12);
  assert.equal(new Set(PNP.map(p=>p.id)).size,34);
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
    for(const [index,{lh,rh}] of voices.entries()) {
      const shapes=new Set();
      for(const pattern of PS_ALTAR) {
        const hands=pattern.play(rh.map((_,j)=>j),index);
        shapes.add(JSON.stringify(hands));
        // All six ways of playing must actually spell the named chord.
        const sounding = hands.flatMap((groups,h) => groups.flat().map(j => [lh,rh][h][j]%12));
        const required = [[0,2,4,7],[0,2,4,7],[0,3,7,10],[0,5,7]][index];
        assert.deepEqual(new Set(sounding),new Set(required.map(x=>(chords[index].root+x)%12)),pattern.name);
        assert.equal(rh.at(-1), voices[0].rh.at(-1));
        assert.ok(Math.abs(lh[0]-voices[(index+1)%4].lh[0])<=7);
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
  const player={T,ctx:clock,M:{bpm:60},ST:{click:true,every:1},
    stPat:()=>pattern, stBeats:()=>6, stClick:t=>hits.push(t),
    stChords:()=>[{root:0,type:'maj'}], pnpVoice:()=>({}),pnpFingers:()=>({})};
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
  vm.runInNewContext(section('function pnpRightFingers(', '// a hand seen'),scope);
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

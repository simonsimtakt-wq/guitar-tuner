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
  section('function pyVoices(', 'var PY_FING_R'),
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
    for(const {lh,rh} of voices) {
      const shapes=new Set();
      for(const pattern of PS_ALTAR) {
        const hands=pattern.play(rh.map((_,j)=>j));
        shapes.add(JSON.stringify(hands));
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

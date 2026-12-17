// trainer simulation: melody with consonant gaps and scoops; replicate sgFrame hit logic
const Y=require('./yin.js');const {sing}=require('./synth.js');const fs=48000,L=8192,work=new Float32Array(L*2);
function concat(parts){const n=parts.reduce((a,p)=>a+p.length,0);const o=new Float32Array(n);let k=0;for(const p of parts){o.set(p,k);k+=p.length;}return o;}
function run(name,base,degs,opt){
 const parts=[];const tgt=[];let t=0;const bounds=[];
 for(const d of degs){const f=base*Math.pow(2,(d+(opt.off||0))/12);const s=sing({f,dur:0.9,vowel:opt.vowel||'o',vibExt:opt.vib||0,scoop:opt.scoop||0,scoopC:opt.scoopC||0,breath:opt.breath||0.02,noise:0.002,fs,seed:7+d});
  const gap=new Float32Array(Math.round(0.08*fs));for(let i=0;i<gap.length;i++)gap[i]=(Math.random()-0.5)*0.004;
  parts.push(gap,s.x);bounds.push([t+0.08,t+0.98]);t+=0.98;}
 const x=concat(parts);const V=Y.voiceNew();let i=0,okSince=0,dev=[],hits=[],wrongDetected=0,T=0;
 const midi0=69+12*Math.log2(base/440);
 for(let tt=0.2;tt<t;tt+=0.04){const end=Math.round(tt*fs);if(end<L)continue;if(i>=degs.length)break;
  const r=Y.detectVoice(x.subarray(end-L,end),fs,work,Y.gateFor(0.0005));
  Y.voiceStep(V,r.freq?69+12*Math.log2(r.freq/440):null,tt*1000);
  if(V.line===null||!V.settled){okSince=0;continue;}
  const d=((((V.line-(midi0+degs[i]))%12)+18)%12)-6;
  if(Math.abs(d)<=0.5){if(!okSince){okSince=tt;dev=[];}dev.push(Math.abs(d));
   if(tt-okSince>=0.22){ // which note was actually sounding?
     const k=bounds.findIndex(b=>tt>=b[0]-0.08&&tt<b[1]);hits.push({i,k,at:(tt-bounds[i][0]).toFixed(2),clean:dev.reduce((a,b)=>a+b,0)/dev.length<=0.2});i++;okSince=0;Object.assign(V,Y.voiceNew());}}
  else okSince=0;}
 const bad=hits.filter(h=>h.i!==h.k).length;
 console.log(name.padEnd(34),`getroffen ${hits.length}/${degs.length}`,'falsch zugeordnet',bad,' Zeit nach Einsatz',hits.map(h=>h.at+(h.clean?'*':'')).join(' '));}
const mel=[7,4,7,9,7,4,0,2,4,0];
for(const [n,f] of [['Mann tief (do=C3)',131],['Mann (do=F3)',175],['Frau (do=C4)',262],['Frau hoch (do=G4)',392]]){
 run(n+' gerade',f,mel,{});
 run(n+' Vibrato',f,mel,{vib:60});
 run(n+' von unten + Vibrato',f,mel,{vib:50,scoop:0.15,scoopC:120});
 run(n+' hauchig u',f,mel,{vowel:'u',breath:0.12,vib:30});
}
// wrong singing: sing everything a semitone off: should not hit
run('Frau, Halbton daneben',262,mel,{vib:40,off:1});
run('Frau, 35 Cent daneben',262,mel,{vib:40,off:0.35});
run('Mann, 60 Cent daneben',175,mel,{vib:40,off:0.6});
run('Frau, 15 Cent daneben',262,mel,{vib:60,off:0.15});

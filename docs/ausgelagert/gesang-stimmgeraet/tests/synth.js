// simple source-filter singing voice
function biquadBP(f, bw, fs){const r=Math.exp(-Math.PI*bw/fs),th=2*Math.PI*f/fs;return{a1:-2*r*Math.cos(th),a2:r*r,g:1-r};}
const VOW={a:[[700,80,1],[1220,90,0.5],[2600,120,0.25]],i:[[280,60,1],[2250,100,0.4],[3000,150,0.3]],u:[[320,60,1],[800,80,0.3],[2240,120,0.08]],o:[[450,70,1],[800,80,0.6],[2830,120,0.1]]};
function sing(o){const fs=o.fs||48000,N=Math.round(o.dur*fs),out=new Float32Array(N),f0=new Float32Array(N);
 let rnd=o.seed||1;const R=()=>{rnd=(rnd*16807)%2147483647;return rnd/2147483647;};
 let ph=0,jit=0,last=0;const fm=(VOW[o.vowel||'a']).map(([f,bw,g])=>[Math.max(f,o.f*1.05),bw,g]).map(([f,bw,g])=>({...biquadBP(f,bw,fs),gain:g,y1:0,y2:0}));
 let tilt=0, hp1=0,hpx=0;
 for(let n=0;n<N;n++){const t=n/fs;
  let cents=(o.vibExt||0)*Math.sin(2*Math.PI*(o.vibRate||5.5)*t);
  if(o.scoop&&t<o.scoop)cents+=-o.scoopC*(1-t/o.scoop);   // glide into the note
  cents+=(o.drift||0)*Math.sin(2*Math.PI*0.7*t);
  const f=o.f*Math.pow(2,cents/1200)*(1+jit);f0[n]=f;
  ph+=f/fs; if(ph>=1){ph-=1;jit=(R()-0.5)*2*(o.jitter||0.005);}
  // glottal flow derivative approx: rosenberg-ish
  const oq=o.oq||0.6; let g= ph<oq? Math.sin(Math.PI*ph/oq)**2 : 0;
  const d=g-last; last=g; let src=d*(o.f/100)+ (R()-0.5)*(o.breath||0.02)*(g+0.2);
  let y=0; for(const F of fm){const v=F.g*src - F.a1*F.y1 - F.a2*F.y2;F.y2=F.y1;F.y1=v;y+=v*F.gain;}
  const env=Math.min(1,t/0.05)*Math.min(1,(o.dur-t)/0.05);
  out[n]=y*env;}
 // normalize
 let m=0;for(const v of out)m+=v*v;m=Math.sqrt(m/N);const k=(o.level||0.03)/m;
 // phone high-pass 150Hz + room noise
 const ah=Math.exp(-2*Math.PI*(o.hp||150)/fs);let px=0,py=0;
 for(let n=0;n<N;n++){const x=out[n]*k+(R()-0.5)*2*(o.noise||0.001);const y=ah*(py+x-px);px=x;py=y;out[n]=y;}
 return {x:out,f0,fs};}
module.exports={sing};

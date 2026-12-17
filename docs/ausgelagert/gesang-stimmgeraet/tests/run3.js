const Y=require('./yin.js');const {sing}=require('./synth.js');
const fs=48000,L=8192,work=new Float32Array(L*2);
function test(name,o){const s=sing({...o,fs});const V=Y.voiceNew();let tot=0,shown=0,in20=0,in50=0,oct=0;
 for(let t=0.1;t<=o.dur-0.05;t+=0.04){const end=Math.round(t*fs);if(end<L)continue;const r=Y.detectVoice(s.x.subarray(end-L,end),fs,work,Y.gateFor(0.0005));
  Y.voiceStep(V,r.freq?69+12*Math.log2(r.freq/440):null,t*1000);
  if(t<0.45)continue;tot++;if(V.line!==null&&V.settled){shown++;const c=100*(V.line-(69+12*Math.log2(o.f/440)));if(Math.abs(c)>300)oct++;else{if(Math.abs(c)<=20)in20++;if(Math.abs(c)<=50)in50++;}}}
 const p=(x)=>String(Math.round(100*x/tot)).padStart(3)+'%';
 console.log(name.padEnd(30),'Anzeige',p(shown),' ±20ct',p(in20),' ±50ct',p(in50),' Oktave falsch',oct);}
const V=[['Bass G2',98],['Bariton C3',131],['Tenor A3',220],['Alt E4',330],['Sopran A4',440],['Sopran E5',659],['Sopran A5',880]];
for(const [n,f] of V){
 test(n+' gerade',{f,dur:2,vowel:'a'});
 test(n+' Vib ±50',{f,dur:2,vowel:'a',vibExt:50});
 test(n+' Vib ±100',{f,dur:2,vowel:'o',vibExt:100,vibRate:6});
 test(n+' u hauchig leise',{f,dur:2,vowel:'u',breath:0.15,level:0.008,vibExt:30});
 test(n+' i Rauschen',{f,dur:2,vowel:'i',noise:0.01,vibExt:40});
 test(n+' Ansatz von unten',{f,dur:2,vowel:'a',scoop:0.2,scoopC:150,vibExt:40});
}

const Y=require('./yin.js');const fs=48000,L=8192,work=new Float32Array(L*2);
let r=7;const R=()=>{r=(r*16807)%2147483647;return r/2147483647-0.5;};
for(const [name,gen] of [['weiß',()=>R()*0.05],['rosa/tief',(()=>{let b=0;return()=>{b=0.98*b+R()*0.05;return b;};})()],['Brummen 50Hz+Rauschen',(()=>{let n=0;return()=>{n++;return 0.02*Math.sin(2*Math.PI*50*n/fs)+R()*0.01;};})()],['Zischen s',(()=>{let p=0;return()=>{const x=R();const y=x-p;p=x;return y*0.05;};})()]]){
 const x=new Float32Array(fs*3);for(let i=0;i<x.length;i++)x[i]=gen();
 const V=Y.voiceNew();let raw=0,shown=0,tot=0;
 for(let t=0.2;t<3;t+=0.04){const end=Math.round(t*fs);const q=Y.detectVoice(x.subarray(end-L,end),fs,work,Y.gateFor(0.0005));if(q.freq)raw++;Y.voiceStep(V,q.freq?69+12*Math.log2(q.freq/440):null,t*1000);tot++;if(V.settled)shown++;}
 console.log(name.padEnd(24),'Einzelmessung mit Ton',raw,'/',tot,' angezeigt',shown);}

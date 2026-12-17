const {sing}=require('./synth.js');const fs=48000;
function wav(path,x){const b=Buffer.alloc(44+x.length*2);b.write('RIFF',0);b.writeUInt32LE(36+x.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(fs,24);b.writeUInt32LE(fs*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(x.length*2,40);for(let i=0;i<x.length;i++)b.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(x[i]*8*32767))),44+i*2);require('fs').writeFileSync(path,b);}
// tuner: A4 sung 12 cents sharp with vibrato, long
let s=sing({f:440*Math.pow(2,12/1200),dur:30,vowel:'a',vibExt:70,vibRate:5.5,fs});wav('tuner-voice.wav',s.x);

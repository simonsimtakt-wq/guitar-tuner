// Open Grand Lune Physical. See NOTICE.txt. Worker measures actual synthesis
// cost off the UI thread. AudioWorklet receives the already compiled module.
function instrument(code, bytes, rate) {
  const w = new WebAssembly.Instance(code,{env:Math}).exports;
  if (bytes.byteLength !== w.parameterBytes()) throw Error('Lune model');
  new Uint8Array(w.memory.buffer,w.params(),bytes.byteLength).set(new Uint8Array(bytes));
  w.init(rate);
  w.controls(0,1,.279,0);
  w.space(1);
  return w;
}
if (typeof AudioWorkletProcessor === 'undefined') {
  self.onmessage = async ({data:{code,bytes,rate}}) => {
    try {
      const module = await WebAssembly.compile(code);
      const w = instrument(module,bytes,rate);
      const memory = new Float32Array(w.memory.buffer);
      const chord = [33,40,45,52,57,60,64,67,71,74,79,86];
      for (const m of chord) w.event(1,m,70);
      for (let k=0;k<32;k++) w.render(128);
      let peak=0, worst=0;
      // Four 64-quantum windows, repeating attacks while resonances overlap.
      for(let j=0;j<4;j++) {
        const start=performance.now();
        for(const m of chord) w.event(1,m+j,75);
        for(let i=0;i<64;i++){
          const p=w.render(128)>>>2;
          for(let a=0;a<256;a++) peak=Math.max(peak,Math.abs(memory[p+a]));
        }
        worst=Math.max(worst,(performance.now()-start)*rate/8192000);
      }
      const ok=peak>.0001 && Number.isFinite(peak) && worst<.45;
      self.postMessage({ok,worst,peak,module:ok?module:null});
    } catch { self.postMessage({ok:false}); }
  };
} else {
  class Physical extends AudioWorkletProcessor {
    constructor({processorOptions:{module,bytes}}) {
      super();
      this.w=instrument(module,bytes,sampleRate);
      this.mem=new Float32Array(this.w.memory.buffer);
      this.keys=new Float64Array(128);
      this.queue=[];
      this.until=0;
      this.port.onmessage=({data:e})=>{
        if(e.reset){this.w.reset();this.keys.fill(0);this.queue.length=0;this.until=0;return;}
        if(!e.on) {
          const pending=this.queue.find(q=>q.id===e.id && q.on);
          if(pending && e.at<=pending.at) {
            this.queue=this.queue.filter(q=>q.id!==e.id);
            return;
          }
        }
        const i=this.queue.findIndex(q=>q.at>e.at);
        if(i<0)this.queue.push(e);else this.queue.splice(i,0,e);
      };
      this.port.postMessage('ready');
    }
    process(_,outputs) {
      const [l,r]=outputs[0];
      if(!l)return true;
      if(!this.queue.length && currentFrame>=this.until)return true;
      for(let i=0;i<l.length;){
        while(this.queue.length && this.queue[0].at<=currentFrame+i){
          const e=this.queue.shift();
          if(e.on){
            this.keys[e.m]=e.id;
            this.w.event(1,e.m,e.v);
            this.until=currentFrame+sampleRate*24;
          }else if(this.keys[e.m]===e.id){
            this.keys[e.m]=0;
            this.w.event(2,e.m,0);
          }
        }
        const n=Math.min(128,l.length-i,this.queue.length?this.queue[0].at-currentFrame-i:128);
        const p=this.w.render(n)>>>2;
        for(let j=0;j<n;j++,i++){
          const a=this.mem[p+2*j], b=this.mem[p+2*j+1], peak=Math.max(Math.abs(a),Math.abs(b));
          const over=peak-.9, g=peak>.9?(.9+over/Math.hypot(1,over/.085))/peak:1;
          l[i]=a*g;r[i]=b*g;
        }
      }
      return true;
    }
  }
  registerProcessor('lune-physical',Physical);
}

// Real Workers runtime locally. All song payloads and grants are disposable test data.
const start = require('./live-helper.cjs');
const assert = require('node:assert/strict');
const {once} = require('node:events');
const WS = require('ws');
const origin = 'http://127.0.0.1:8080';
(async()=>{
  const {worker,base,code} = await start(origin);
  const clients = [];
  const stop = setTimeout(()=>{console.error('Live test timeout');process.exit(1);},60000);
  const call = (path,auth,method='POST',data)=>fetch(base+path,{
    method,headers:{Origin:origin,Authorization:'Bearer '+auth,'Content-Type':'application/json'},
    body:JSON.stringify(data)
  });
  const connect = async path=>{
    const ws = new WS(base.replace('http:','ws:')+path,{origin});
    clients.push(ws);
    const [frame] = await once(ws,'message');
    return [ws,JSON.parse(frame)];
  };
  try {
    assert.equal((await call('/unlock','wrong')).status,401);
    const unlock = await call('/unlock',code);
    assert.equal(unlock.status,200);
    const {token} = await unlock.json();
    const data={songs:Buffer.alloc(5000,3).toString('base64'),pos:'0.0.'+Date.now()};
    const create = t=>call('/rooms',t,'POST',data);
    assert.equal((await create(code)).status,401);
    assert.equal((await create(token+'x')).status,401);
    const started = Date.now();
    const first = await (await create(token)).json();
    const day = 24 * 60 * 60 * 1000;
    assert.ok(first.exp >= started + day && first.exp <= Date.now() + day, 'room expires 24 hours after creation');
    const second = await (await create(token)).json();
    assert.ok(first.owner && first.room && first.exp>Date.now());
    assert.notEqual(first.room,second.room);
    const path = '/rooms/'+first.room;
    const other = '/rooms/'+second.room;
    const pos = '1.2.'+Date.now();
    for(const key of [token,second.owner,first.room]){
      assert.equal((await call(path,key,'PATCH',{pos})).status,403);
      assert.equal((await call(path,key,'DELETE')).status,403);
    }
    const [side,before] = await connect(other);
    let extra=0;
    side.on('message',()=>extra++);
    const sockets=[];
    for(let i=0;i<10;i++) {
      const group = await Promise.all(Array.from({length:30},()=>connect(path)));
      for(const [ws,msg] of group) {
        assert.deepEqual(msg,{...data,exp:first.exp});
        sockets.push(ws);
      }
    }
    const next = () => Promise.all(sockets.map(async ws=>JSON.parse((await once(ws,'message'))[0])));
    for(let i=0;i<3;i++){
      const update={pos:'1.'+i+'.'+Date.now()};
      const received=next();
      assert.equal((await call(path,first.owner,'PATCH',update)).status,204);
      for (const msg of await received) assert.deepEqual(msg,update);
    }
    const ended=next();
    assert.equal((await call(path,first.owner,'DELETE')).status,204);
    for(const msg of await ended) assert.deepEqual(msg,{end:true});
    assert.equal((await call(path,first.owner,'PATCH',{pos})).status,410);
    assert.deepEqual((await connect(path))[1],{end:true});
    assert.equal(extra,0);
    assert.deepEqual((await connect(other))[1],before);
    assert.equal((await call(other,second.owner,'DELETE')).status,204);
    const short = await start(origin,true);
    try {
      const post = (path,auth,payload)=>fetch(short.base+path,{method:'POST',
        headers:{Origin:origin,Authorization:'Bearer '+auth},body:JSON.stringify(payload)});
      const grant = await (await post('/unlock',short.code)).json();
      const session = await (await post('/rooms',grant.token,data)).json();
      assert.ok(session.exp<Date.now()+2000);
      const url = short.base.replace('http:','ws:')+'/rooms/'+session.room;
      const guest = new WS(url,{origin});
      assert.equal(JSON.parse((await once(guest,'message'))[0]).pos,data.pos);
      assert.deepEqual(JSON.parse((await once(guest,'message'))[0]),{end:true});
      const later = new WS(url,{origin});
      assert.deepEqual(JSON.parse((await once(later,'message'))[0]),{end:true});
      console.log('Automatic expiry and denied re-entry OK');
    } finally { await short.worker.dispose(); }
    console.log('300 guests, three position changes, separate room, leader permissions and end OK');
  } finally {
    for(const ws of clients) ws.terminate();
    await worker.dispose(); clearTimeout(stop);
  }
})().catch(err=>{console.error(err);process.exitCode=1;});

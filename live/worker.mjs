// Public endpoints never receive the decryption key in the URL fragment.
// A device grant can create rooms. Only the distinct room token can change one.
const hour = 3600000;
const bytes = s => new TextEncoder().encode(s);
const random = () => crypto.randomUUID().replaceAll('-', '');
const digest = s => crypto.subtle.digest('SHA-256', bytes(s));
const equal = async (a, b) => crypto.subtle.timingSafeEqual(await digest(a), await digest(b));
const fail = status => new Response(null, {status});
const bearer = req => /^Bearer ([\w.=-]{1,160})$/.exec(req.headers.get('Authorization'))?.[1] || '';

async function signature(secret, text) {
  const key = await crypto.subtle.importKey('raw', bytes(secret), {name:'HMAC', hash:'SHA-256'}, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC',key,bytes('device-v1.'+text)));
  return btoa(String.fromCharCode(...sig)).replaceAll('+','-').replaceAll('/','_');
}
async function granted(secret, token) {
  const match = /^(\d{13}\.[a-f0-9]{32})\.([\w=-]{44})$/.exec(token);
  return match && Number(match[1].slice(0,13)) > Date.now() &&
    equal(match[2], await signature(secret,match[1]));
}
async function route(req, env) {
  const {pathname} = new URL(req.url);
  const method = req.method;
  if (method === 'OPTIONS') return fail(204);
  const secret = env.COMMUNITY_CODE;
  if (method === 'POST' && (pathname === '/unlock' || pathname === '/rooms')) {
    if (!secret || secret.length < 20) return fail(503);
    const limit = await env.STARTS.limit({key:req.headers.get('cf-connecting-ip') || 'local'});
    if (!limit.success) return fail(429);
    if (pathname === '/unlock') {
      if (!await equal(secret,bearer(req))) return fail(401);
      const exp = Date.now()+90*24*hour, id = exp+'.'+random();
      return Response.json({token:id+'.'+await signature(secret,id),exp});
    }
    if (!await granted(secret,bearer(req))) return fail(401);
    const room = random();
    const res = await env.ROOMS.getByName(room).fetch(req);
    if (!res.ok) return res;
    return Response.json({room,...await res.json()});
  }
  const match = /^\/rooms\/([a-f0-9]{32})$/.exec(pathname);
  if (!match || !['GET','PATCH','DELETE'].includes(method)) return fail(404);
  if (method === 'GET' && req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return fail(426);
  if (method !== 'GET' && !bearer(req)) return fail(401);
  return env.ROOMS.getByName(match[1]).fetch(req);
}

export default {
  async fetch(req,env) {
    // APP_ORIGIN: one origin or several, comma-separated (web app, iOS app capacitor://localhost)
    const origin = req.headers.get('Origin');
    const allowed = String(env.APP_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
    if (!origin || !allowed.includes(origin)) return fail(403);
    const res = await route(req,env);
    if (res.status === 101) return res;
    return new Response(res.body,{status:res.status,headers:{
      'Access-Control-Allow-Origin':origin, 'Vary':'Origin',
      'Access-Control-Allow-Headers':'Authorization, Content-Type',
      'Access-Control-Allow-Methods':'POST, PATCH, DELETE, OPTIONS',
      'Cache-Control':'no-store', 'Content-Type':'application/json'
    }});
  }
};

export class SongRoom {
  constructor(ctx) {
    this.ctx = ctx;
    this.store = ctx.storage;
  }
  broadcast(data, end=false) {
    const msg = JSON.stringify(data);
    for (const ws of this.ctx.getWebSockets()) {
      try { ws.send(msg); if (end) ws.close(1000,'end'); } catch { /* disconnected */ }
    }
  }
  async clear() {
    await this.store.deleteAll();
    this.broadcast({end:true},true);
  }
  async alarm() { await this.clear(); }
  webSocketMessage(ws) { ws.close(1008,'read only'); }
  webSocketClose(ws,code,reason) { ws.close(code,reason); }
  webSocketError(ws) { ws.close(1011,'connection lost'); }
  async fetch(req) {
    const method = req.method;
    let update;
    if (method === 'POST' || method === 'PATCH') {
      if (Number(req.headers.get('content-length')) > 410000) return fail(413);
      let body;
      try { body = await req.json(); } catch { return fail(400); }
      if (typeof body?.pos !== 'string' || !/^\d{1,5}\.\d{1,5}\.\d{13}$/.test(body.pos)) return fail(400);
      update = {pos:body.pos};
      if (method === 'POST' || body.songs !== undefined) {
        if (typeof body.songs !== 'string' || body.songs.length < 40 || body.songs.length > 400000 ||
            !/^[a-zA-Z0-9+/]+=*$/.test(body.songs)) return fail(400);
        update.songs = body.songs;
      }
    }
    const owner = method === 'POST' ? random()+random() : bearer(req);
    const hash = method === 'GET' ? null : await digest(owner);
    // Only local storage operations while the room is locked. No network waits.
    return this.ctx.blockConcurrencyWhile(async () => {
      const room = await this.store.get('room');
      if (method === 'POST') {
        if (room) return fail(409);
        const exp = Date.now()+24*hour;
        await this.store.setAlarm(exp);
        await this.store.put({room:{hash,exp},...update});
        return Response.json({owner,exp});
      }
      const active = room && room.exp > Date.now();
      if (method === 'GET') {
        const [client,ws] = Object.values(new WebSocketPair());
        this.ctx.acceptWebSocket(ws);
        if (active) {
          const data = await this.store.get(['songs','pos']);
          ws.send(JSON.stringify({...Object.fromEntries(data),exp:room.exp}));
        } else {
          ws.send('{"end":true}');
          ws.close(1000,'end');
        }
        return new Response(null,{status:101,webSocket:client});
      }
      if (!active) return fail(410);
      if (!crypto.subtle.timingSafeEqual(room.hash,hash)) return fail(403);
      if (method === 'DELETE') {
        await this.clear();
      } else {
        await this.store.put(update);
        this.broadcast(update);
      }
      return fail(204);
    });
  }
}

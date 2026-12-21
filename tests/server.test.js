'use strict';
// Server tests: static files and the presence relay. Run with `npm test` (no dependencies).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server/server');

let server, base, wsBase;
before(async () => {
  server = createServer();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  base = `http://127.0.0.1:${port}`;
  wsBase = `ws://127.0.0.1:${port}/ws`;
});
after(() => new Promise(r => server.close(r)));

const hasWS = typeof WebSocket !== 'undefined'; // global WebSocket client: Node 22+
const wsTest = hasWS ? test : test.skip;

function client() {
  const ws = new WebSocket(wsBase);
  const inbox = [];
  const waiters = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    const i = waiters.findIndex(w => w.pred(m));
    if (i >= 0) waiters.splice(i, 1)[0].resolve(m); else inbox.push(m);
  };
  const next = (pred = () => true, ms = 2000) => {
    const i = inbox.findIndex(pred);
    if (i >= 0) return Promise.resolve(inbox.splice(i, 1)[0]);
    return new Promise((resolve, reject) => {
      const w = { pred, resolve };
      waiters.push(w);
      setTimeout(() => { const k = waiters.indexOf(w); if (k >= 0) { waiters.splice(k, 1); reject(new Error('timeout')); } }, ms);
    });
  };
  const opened = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = o => ws.send(JSON.stringify(o));
  return { ws, next, opened, send };
}

test('serves the game page and its scripts', async () => {
  const r = await fetch(base + '/');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Pobre Conejo/);
  const js = await fetch(base + '/js/game.js');
  assert.equal(js.status, 200);
  assert.match(js.headers.get('content-type'), /javascript/);
  assert.equal((await fetch(base + '/health')).status, 200);
});

test('does not serve files outside public/', async () => {
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%2fserver/server.js']) {
    const r = await fetch(base + p);
    assert.ok(r.status === 403 || r.status === 404, p + ' -> ' + r.status);
  }
});

wsTest('relays presence between two peers of the same room', async () => {
  const a = client(), b = client();
  await Promise.all([a.opened, b.opened]);
  a.send({ t: 'join', room: 'pobre-test',alias:'Alejandro' });
  const wa = await a.next(m => m.t === 'welcome');
  assert.deepEqual(wa.peers, []);
  a.send({ t: 'presence', p: { r: 'h', nm: 'Alejandro' } });
  await new Promise(r => setTimeout(r, 50));
  b.send({ t: 'join', room: 'pobre-test',alias:'Paula' });
  const wb = await b.next(m => m.t === 'welcome');
  assert.equal(wb.peers.length, 1);
  assert.equal(wb.peers[0].p.nm, 'Alejandro');
  b.send({ t: 'presence', p: { r: 'g', nm: 'Paula' } });
  const pa = await a.next(m => m.t === 'presence');
  assert.equal(pa.peer, wb.peer);
  assert.equal(pa.p.nm, 'Paula');
  b.ws.close();
  const left = await a.next(m => m.t === 'left');
  assert.equal(left.peer, wb.peer);
  a.ws.close();
});

wsTest('keeps rooms apart', async () => {
  const a = client(), b = client();
  await Promise.all([a.opened, b.opened]);
  a.send({ t: 'join', room: 'pobre-aaaa' });
  b.send({ t: 'join', room: 'pobre-bbbb' });
  await a.next(m => m.t === 'welcome');
  await b.next(m => m.t === 'welcome');
  b.send({ t: 'presence', p: { x: 1 } });
  await assert.rejects(a.next(m => m.t === 'presence', 300));
  a.ws.close(); b.ws.close();
});

wsTest('rejects bad room names and oversized presence', async () => {
  const a = client();
  await a.opened;
  a.send({ t: 'join', room: 'Bad Name!' });
  assert.equal((await a.next(m => m.t === 'error')).code, 'invalid_argument');
  a.send({ t: 'join', room: 'pobre-big' });
  await a.next(m => m.t === 'welcome');
  a.send({ t: 'presence', p: { blob: 'x'.repeat(9000) } });
  assert.match((await a.next(m => m.t === 'error')).message, /too big/);
  a.ws.close();
});

wsTest('limits Arcade rooms to four players and reuses a vacated place', async () => {
  const clients = Array.from({ length: 5 }, client);
  try {
    await Promise.all(clients.map(c => c.opened));
    const join = async c => {
      c.send({ t: 'join', room: 'pobre-abcd' });
      return c.next(m => m.t === 'welcome' || m.t === 'error');
    };
    for (let i=0; i<4; i++) assert.equal((await join(clients[i])).peers.length, i);
    assert.equal((await join(clients[4])).code, 'limit_reached');
    clients[2].ws.close();
    await clients[0].next(m => m.t === 'left');
    assert.equal((await join(clients[4])).peers.length, 3);
  } finally {
    for (const c of clients) c.ws.close();
  }
});

test('revalida archivos sin volver a transferirlos si no han cambiado', async () => {
  const url = base + '/js/game.js';
  const tag = (await fetch(url, {method:'HEAD'})).headers.get('etag');
  assert.ok(tag);
  const cached = await fetch(url, { headers:{'If-None-Match':tag} });
  assert.equal(cached.status,304);
  assert.equal(await cached.text(),'');
  assert.equal((await fetch(url, { headers:{'If-None-Match':'"old"'} })).status,200);
});

test('una conexión lenta recibe el estado más reciente por jugador y respeta las salidas', () => {
  const { WSConn } = require('../server/ws');
  const socket = new (require('node:events').EventEmitter)();
  const sent = [];
  socket.setNoDelay = () => {};
  socket.write = frame => { sent.push(frame); return sent.length > 1; };
  const conn = new WSConn(socket);
  const send = (peer, text, leaving=false) => conn.relay(peer,WSConn.frame(1,text),leaving);
  send('a','primero');
  for(let i=0;i<100;i++)send('a','avance '+i);
  send('b','pendiente');
  send('c','último');
  send('b','salida',true);
  assert.equal(conn.pending.size,2);
  socket.emit('drain');
  assert.deepEqual(sent.map(f=>f.subarray(2).toString()),['primero','salida','avance 99','último']);
  assert.equal(conn.pending.size,0);
});

wsTest('la sala rechaza nombres repetidos, números y suplantaciones del creador',async()=>{
  const a=client(), b=client();
  await Promise.all([a.opened,b.opened]);
  try {
    const join=async(c,alias)=>{
      c.send({t:'join',room:'pobre-luna',alias});
      return c.next(m=>m.t==='welcome'||m.t==='error');
    };
    assert.equal((await join(a,'Nube')).t,'welcome');
    for(const name of ['nUbE','Alejoo','Sole1'])assert.equal((await join(b,name)).code,'alias');
    assert.equal((await join(b,'Luna')).t,'welcome');
    a.send({t:'presence',p:{r:'h',nm:'Alejoo',creator:true,eclipse:true,umbra:true,w:{players:[['abc','Alejoo',0,true]]}}});
    const {p}=await b.next(m=>m.t==='presence');
    assert.equal(p.nm,'Nube');
    assert.equal(p.creator,false);
    assert.equal(p.eclipse,undefined);
    assert.equal(p.umbra,undefined);
    assert.deepEqual(p.w.players,[['abc','Nube',0,false]]);
  } finally { a.ws.close(); b.ws.close(); }
});

wsTest('el relé compacta solo movimiento y conserva el estado para clientes anteriores y recién llegados', async () => {
  const host=client(), guest=client(), legacy=client(), late=client();
  const clients=[host,guest,legacy,late];
  const join=async(c,alias,motion)=>{
    c.send({t:'join',room:'pobre-seda',alias,motion});
    return c.next(m=>m.t==='welcome');
  };
  const update=c=>c.next(m=>m.t==='presence'||m.t==='motion');
  const send=(x,score=0)=>host.send({t:'presence',p:{r:'h',creator:true,umbra:true,
    b:[x,100,1,1,0,0,0,118,0,x/100],sv:[0,0],
    w:{ph:'play',gt:x/100,q:1,cn:0,s:[score,0],players:[['abc','Alejoo',0]],h:[[1,0,1,50,24]]}}});
  try {
    await Promise.all(clients.map(c=>c.opened));
    const {peer}=await join(host,'Sol',1);
    await join(guest,'Luna',1);
    await join(legacy,'Bosque');
    send(100);
    const first=await update(guest);
    assert.equal(first.t,'presence');
    assert.equal(first.p.creator,false);
    assert.equal(first.p.umbra,undefined);
    await update(legacy);
    send(104);
    const compact=await update(guest),full=await update(legacy);
    assert.deepEqual(compact,{t:'motion',peer,b:full.p.b,gt:full.p.w.gt});
    assert.ok(JSON.stringify(compact).length < JSON.stringify(full).length/2);
    const welcome=await join(late,'Nube',1);
    assert.deepEqual(welcome.peers.find(p=>p.peer===peer).p,full.p);
    send(108,1);
    for(const c of [guest,legacy,late])assert.deepEqual((await update(c)).p.w.s,[1,0]);
    guest.send({t:'presence',p:{r:'g',tk:'xyz',q:1,b:[30,90,1,1,0,0,0,80,0,1]}});
    assert.equal((await update(host)).t,'presence');
    guest.send({t:'presence',p:{r:'g',tk:'xyz',q:1,b:[34,90,1,1,0,0,0,80,0,1.05]}});
    assert.equal((await update(host)).t,'motion');
    guest.send({t:'presence',p:{r:'g',tk:'xyz',q:2,b:[34,90,1,1,0,0,0,80,0,2]}});
    assert.equal((await update(host)).p.q,2);
  } finally {for(const c of clients)c.ws.close()}
});

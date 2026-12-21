'use strict';
/* Pobre Conejo — static file server + presence relay for online play. Zero dependencies.
 *
 *   npm start                 -> http://localhost:8080
 *   PORT=3000 HOST=127.0.0.1  -> change where it listens
 *
 * Relay protocol (JSON text frames on /ws), one room per connection:
 *   client -> {t:'join', room, alias?, motion?:1}            room: /^[a-z0-9][a-z0-9_.-]{0,47}$/
 *   client -> {t:'presence', p}           p: the sender's whole presence object (<= 8 KB as JSON)
 *   client -> {t:'leave'}
 *   server -> {t:'welcome', peer, identity?, peers:[{peer, p}]}   peers already in the room
 *   server -> {t:'presence', peer, p}     another peer changed its presence
 *   server -> {t:'motion', peer, b, gt?}  opt-in update of just p.b and p.w.gt
 *   server -> {t:'left', peer}
 *   server -> {t:'error', code, message}
 * The relay also observes Arcade round boundaries for authenticated leaderboards. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const aliases = require('../public/js/aliases');
const { rankings } = require('./ranks');
const { upgrade, WSConn } = require('./ws');

const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const ROOM_RE = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
const MAX_PRESENCE = 8 * 1024;
const MAX_PEERS = 8;
const MAX_MSGS_PER_SEC = 80;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(req, res) {
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (urlPath === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok'); return; }
  if (urlPath.endsWith('/')) urlPath += 'index.html';
  const file = path.resolve(PUBLIC_DIR, '.' + urlPath);
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found'); return; }
    const etag = 'W/"' + st.size + '-' + st.mtimeMs + '"';
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'no-cache');
    if (req.headers['if-none-match'] === etag) { res.writeHead(304).end(); return; }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
}

// Never relay a badge or a roster name supplied by a client. Only the server
// knows which account owns each connection, including the host.
function stampPresence(conn,peers,p) {
  p.nm=conn.identity.name;
  p.creator=conn.identity.creator;
  if(p.r!=='h'||!Array.isArray(p.w?.players))return;
  const rows=p.w.players.slice(0,4);
  const seen=new Set();
  for(let i=0;i<rows.length;i++){
    const row=rows[i];
    if(!Array.isArray(row))continue;
    let member=i===0?conn:null;
    if(i>0)for(const peer of peers.values()){
      if(peer!==conn && peer.presence.r==='g' && peer.presence.tk===row[0]){member=peer;break;}
    }
    const identity=member&&!seen.has(member)?member.identity:null;
    seen.add(member);
    rows[i]=[row[0],identity?.name||'Invitado',row[2],identity?.creator===true];
  }
  p.w.players=rows;
}

function createServer({ log = () => {}, rankOptions } = {}) {
  const ranks = rankings(rankOptions);
  const rooms = new Map(); // name -> Map(peer -> conn)

  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/api/ranks/')) return ranks.http(req,res);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    serveStatic(req, res);
  });

  // Compare only server-stamped state. WebSocket is ordered, so a moving
  // player needs a full update only on changes, join, backpressure or keepalive.
  function broadcastPresence(conn, p, json, now) {
    const peers=rooms.get(conn.room);
    if(peers.size<2){conn.base=null;return}
    const host=p.r==='h' && p.w?.ph==='play' && Number.isFinite(p.w.gt) && !p.w.trial && !p.w.tw;
    const guest=p.r==='g' && !p.w && !p.ts;
    let motion=null, full=null;
    if(conn.identity && (host||guest) && Array.isArray(p.b) && Number.isFinite(p.b[9]) && p.b[9]>0){
      const {b,...state}=p;
      if(host)state.w={...p.w,gt:undefined};
      const key=JSON.stringify(state);
      if(key===conn.base && now-conn.baseAt<1000){
        motion=WSConn.frame(1,JSON.stringify({t:'motion',peer:conn.peer,b,gt:host?p.w.gt:undefined}));
      }else{
        conn.base=key;conn.baseAt=now;
      }
    }else conn.base=null;
    for(const c of peers.values()){
      if(c===conn)continue;
      // A blocked receiver can skip the last full update, so queue a
      // self-contained snapshot even when the newest change is just motion.
      if(motion && c.motion && !c.blocked)c.relay(conn.peer,motion);
      else{
        full??=WSConn.frame(1,`{"t":"presence","peer":"${conn.peer}","p":${json}}`);
        c.relay(conn.peer,full);
      }
    }
  }
  const leaveRoom = conn => {
    if (!conn.room) return;
    const peers = rooms.get(conn.room);
    if (peers) {
      peers.delete(conn.peer);
      ranks.roster(conn.room,peers);
      if (!peers.size) rooms.delete(conn.room);
      const left=WSConn.frame(1,JSON.stringify({t:'left',peer:conn.peer}));
      for(const c of peers.values())c.relay(conn.peer,left,true);
    }
    log(`- ${conn.peer} left ${conn.room}`);
    conn.race = null; conn.lastRankedRound = 0;
    conn.pending.clear();
    conn.room = null;
  };

  server.on('upgrade', (req, socket) => {
    if (new URL(req.url, 'http://x').pathname !== '/ws') { socket.end('HTTP/1.1 404 Not Found\r\n\r\n'); return; }
    const conn = upgrade(req, socket, { maxPayload: 64 * 1024 });
    if (!conn) return;
    ranks.attach(conn,req);
    conn.peer = crypto.randomBytes(6).toString('hex');
    conn.room = null;
    conn.presence = {};
    let windowStart = Date.now(), count = 0;
    const err = (code, message) => conn.send(JSON.stringify({ t: 'error', code, message }));

    let joining=false;
    conn.on('message', async text => {
      const now = Date.now();
      if (now - windowStart > 1000) { windowStart = now; count = 0; }
      if (++count > MAX_MSGS_PER_SEC) return; // drop floods silently
      let m;
      try { m = JSON.parse(text); } catch { return err('invalid_argument', 'not JSON'); }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'join') {
        if (typeof m.room !== 'string' || !ROOM_RE.test(m.room)) return err('invalid_argument', 'bad room name');
        if (conn.room) leaveRoom(conn);
        if(joining)return;
        conn.identity=null;
        if(/^pobre-[a-z]{4}$/.test(m.room)){
          joining=true;
          try { conn.identity=await ranks.identity(conn,m.alias); }
          catch(e){ return err('alias',e.status?e.message:'No se pudo comprobar el alias. Vuelve a intentarlo.'); }
          finally { joining=false; }
          if(!conn.open)return;
        }
        const peers = rooms.get(m.room) || new Map();
        const limit = /^pobre-[a-z]{4}$/.test(m.room) ? 4 : MAX_PEERS;
        if (peers.size >= limit) return err('limit_reached', 'room is full');
        if(conn.identity){
          const used=name=>[...peers.values()].some(p=>aliases.key(p.identity.name)===aliases.key(name));
          if(used(conn.identity.name))return err('alias','Ya hay alguien con ese nombre en la sala.');
        }
        conn.send(JSON.stringify({ t: 'welcome', identity:conn.identity, peer: conn.peer, peers: [...peers.values()].map(c => ({ peer: c.peer, p: c.presence })) }));
        conn.motion=m.motion===1;
        conn.base=null;
        conn.room = m.room;
        conn.presence = {};
        peers.set(conn.peer, conn);
        rooms.set(m.room, peers);
        ranks.roster(m.room,peers);
        log(`+ ${conn.peer} joined ${m.room} (${peers.size})`);
      } else if (m.t === 'presence') {
        if (!conn.room) return err('invalid_argument', 'join a room first');
        if (!m.p || typeof m.p !== 'object' || Array.isArray(m.p)) return err('invalid_argument', 'presence must be an object');
        if(conn.identity)stampPresence(conn,rooms.get(conn.room),m.p);
        delete m.p.eclipse;
        delete m.p.umbra;
        const skin=ranks.equippedSkin(conn);
        if(skin) m.p[skin]=true;
        const pj = JSON.stringify(m.p); // serialized once: size check and relay
        if (Buffer.byteLength(pj) > MAX_PRESENCE) return err('invalid_argument', 'presence too big');
        conn.presence = m.p;
        ranks.observe(conn,rooms.get(conn.room),m.p);
        broadcastPresence(conn,m.p,pj,now);
      } else if (m.t === 'leave') {
        leaveRoom(conn);
      }
    });
    conn.on('close', () => leaveRoom(conn));
  });

  // Drop connections that stop answering pings.
  const keepAlive = setInterval(() => {
    for (const peers of rooms.values()) for (const c of peers.values()) { if (!c.alive) c.close(1001, 'timeout'); else c.ping(); }
  }, 25000);
  keepAlive.unref();
  server.on('close', () => clearInterval(keepAlive));
  server.on('close',ranks.close);
  server.rooms = rooms;
  return server;
}

module.exports = { createServer };

if (require.main === module) {
  const port = Number(process.env.PORT) || 8080;
  const host = process.env.HOST || '0.0.0.0';
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const rankOptions = { dir:process.env.PC_DATA_DIR || path.resolve(__dirname,'../.pc-data'),
    url,token,temporary:!!process.env.RENDER && !(url && token) && !process.env.PC_DATA_DIR };
  if(rankOptions.temporary) console.warn('Competitivo temporal. Configura almacenamiento persistente en Render.');
  const server = createServer({ rankOptions, log: process.env.QUIET ? () => {} : m => console.log(new Date().toISOString().slice(11, 19), m) });
  server.listen(port, host, () => {
    console.log(`Pobre Conejo listo en http://localhost:${port}`);
    for (const list of Object.values(os.networkInterfaces())) for (const a of list || [])
      if (a.family === 'IPv4' && !a.internal) console.log(`  en tu red local: http://${a.address}:${port}`);
  });
}

'use strict';
const crypto = require('node:crypto');
const scrypt = require('node:util').promisify(crypto.scrypt);
const aliases = require('../public/js/aliases');
const {rankStore} = require('./rank-store');

// Same indices as PCWorlds + PCIslands. Never accept Party or Story data.
const worlds = ['bosque','fabrica','nieve','luna','ascensor','volcan','abismo','mansion',
  'desierto','setas','neon','azucar','tiempo','vacio','cielo'];
const modes = ['solo','duo','squad','duo-vs','squad-vs'];
const category = (size,vs) => size===1?'solo':(size===2?'duo':'squad')+(vs?'-vs':'');
const random = () => crypto.randomBytes(24).toString('hex');
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
// Account IDs are immutable and case-insensitive. Only authenticated sessions
// and records persisted by this server can supply a creator badge.
const userKey = name => 'user-'+digest(aliases.key(name));
const creator = name => !!name && aliases.key(name)==='alejoo';
const identify = row => ({...row,creator:row.names.findIndex(creator)});
const compare = (a,b) => b.score-a.score || b.ms-a.ms || a.at-b.at;
const valid = (value,max) => Number.isSafeInteger(value) && value>=0 && value<=max;
const MAX_MS = 4*60*60*1000;
const DAY = 86400000;
function fail(status,message) { throw Object.assign(Error(message),{status}); }
function sameOrigin(req) {
  if (!req.headers.origin) return true;
  try { return new URL(req.headers.origin).host===req.headers.host; } catch { return false; }
}
async function body(req) {
  if (!sameOrigin(req) || !/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) fail(403,'Solicitud no permitida.');
  const chunks=[];
  let size=0;
  for await (const chunk of req) {
    size+=chunk.length;
    if (size>2048) fail(413,'Solicitud demasiado grande.');
    chunks.push(chunk);
  }
  try {
    const data=JSON.parse(Buffer.concat(chunks).toString());
    if (data && typeof data==='object' && !Array.isArray(data)) return data;
  } catch {}
  fail(400,'Datos incorrectos.');
}

function rankings(options={}) {
  const db=rankStore(options), now=options.now||Date.now;
  const sessions=new Map(), tickets=new Map(), limits=new Map();
  const temporary=!!options.temporary;
  // Check both permissions after a deployment without creating a test player
  // or holding up the relay. Never log the connection URL or REST token.
  if(options.url || options.token) {
    db.set('schema',1,true).then(()=>db.get('schema')).then(version=>{
      if(version!==1)throw Error('Schema');
      console.log('Competitivo: almacenamiento persistente verificado.');
    }).catch(()=>console.warn('Competitivo: no se pudo verificar el almacenamiento persistente.'));
  }
  // Sessions and in-flight rounds expire on restart. Accounts and results live in db.
  function active(map,key) {
    const item=map.get(key);
    if (item && item.until>now()) return item;
    map.delete(key);
  }
  const expiry=setInterval(()=>{
    for(const map of [sessions,tickets,limits]) for(const key of map.keys()) active(map,key);
  },60000);
  expiry.unref();
  function limit(key,max) {
    const bucket=active(limits,key)||{count:0,until:now()+60000};
    if (++bucket.count>max) fail(429,'Demasiados intentos. Espera un minuto.');
    limits.set(key,bucket);
  }
  function sessionKey(req,slot) {
    const name=slot?'pc_partner':'pc_player';
    return digest((req.headers.cookie||'').match(new RegExp('(?:^|; *)'+name+'=([a-f0-9]{48})(?:;|$)'))?.[1]||'');
  }
  const user = (req,slot=0) => active(sessions,sessionKey(req,slot))?.name;
  // One creator account. Load its preference on first login, never from a game packet.
  let creatorSkin;
  function profile(names) {
    const data=identify({names,temporary});
    return {...data,eclipse:data.creator>=0 && creatorSkin==='eclipse',umbra:data.creator>=0 && creatorSkin==='umbra'};
  }
  const info = req => profile([user(req),user(req,1)]);
  function cookie(req,res,slot,name) {
    const value=name?random():'',ttl=slot?8*3600:30*86400;
    sessions.delete(sessionKey(req,slot));
    if(name) sessions.set(digest(value),{name,until:now()+ttl*1000});
    const secure=req.socket.encrypted||req.headers['x-forwarded-proto']==='https'||process.env.RENDER;
    const c=(slot?'pc_partner':'pc_player')+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(name?ttl:0)+(secure?'; Secure':'');
    res.setHeader('Set-Cookie',[...(res.getHeader('Set-Cookie')||[]),c]);
  }
  let hashing=0;
  async function account(req,res,data,action,ip) {
    const slot=data.slot===1?1:0;
    if(action==='logout') {
      cookie(req,res,slot,null);
      if(!slot) cookie(req,res,1,null);
      return profile(slot?[user(req),null]:[null,null]);
    }
    limit('auth:'+ip,18);
    const name=aliases.normalize(data.name);
    if(action==='register'){
      if(!aliases.valid(name))fail(400,aliases.rule);
      if(aliases.reserved(name))fail(409,'Ese alias está reservado.');
    } else if(!/^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ_]{3,12}$/.test(name)){
      // Preserve access for accounts created before the letters-only rule.
      fail(400,'Comprueba el alias de tu cuenta.');
    }
    if(typeof data.password!=='string'||data.password.length<8||data.password.length>128)
      fail(400,'Usa una contraseña de 8 a 128 caracteres.');
    if(slot&&!user(req)) fail(401,'Primero inicia sesión como jugador 1.');
    if(user(req,1-slot)?.toLowerCase()===name.toLowerCase()) fail(409,'Cada jugador necesita su propia cuenta.');
    const key=userKey(name);
    const old=await db.get(key);
    if(action==='register'&&old) fail(409,'Ese alias ya está ocupado.');
    if(hashing>=3) fail(503,'Hay muchas conexiones. Prueba en unos segundos.');
    const salt=old?.salt||random();
    let hash;
    hashing++;
    try { hash=await scrypt(data.password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024}); }
    finally { hashing--; }
    if(action==='register') {
      if(!await db.set(key,{name,salt,hash:hash.toString('hex')},true)) fail(409,'Ese alias ya está ocupado.');
    } else if(!old||!crypto.timingSafeEqual(hash,Buffer.from(old.hash,'hex'))) fail(401,'Alias o contraseña incorrectos.');
    const result=info(req);
    result.names[slot]=old?.name||name;
    if(creator(result.names[slot]) && creatorSkin===undefined){
      // Original accounts stored a boolean for Aureón. Keep the existing choice.
      const saved=await db.get('creator-eclipse');
      creatorSkin=saved==='umbra'?'umbra':saved===false?'':'eclipse';
    }
    cookie(req,res,slot,result.names[slot]);
    return profile(result.names);
  }

  // Serialize read/compare/write on this relay, never on the game loop.
  let pending=Promise.resolve();
  function save(run,score,ms) {
    const {names,world,mode,start}=run,at=now();
    if(!valid(ms,MAX_MS)||ms<250||ms>at-start+2000||at-start>MAX_MS+5000 ||
       !valid(score,Math.ceil(ms/1000*6+5)*names.length)) fail(400,'No se pudo validar la marca.');
    const record={names,world,mode,score,ms,at};
    const job=pending.then(async()=>{
      const key='board-'+world+'-'+mode;
      const board=await db.get(key)||[];
      const team=names.join(',');
      const index=board.findIndex(r=>r.names.join(',')===team);
      const improved=index<0||compare(record,board[index])<0;
      if(improved) {
        if(index>=0) board.splice(index,1);
        board.push(record);
        board.sort(compare);
        await db.set(key,board);
      }
      await Promise.all(names.map(async name=>{
        const k='history-'+digest(name);
        const history=await db.get(k)||[];
        await db.set(k,[record,...history.slice(0,19)]);
      }));
      return {improved,rank:board.findIndex(r=>r.names.join(',')===team)+1,world,mode,score,ms,temporary};
    });
    pending=job.catch(()=>{});
    return job;
  }

  const community=require('./community')({db,user,limit,fail,now,userKey});
  // Read only published cosmetics for the visible names, in one Redis request.
  async function decorate(rows){
    const names=[...new Set(rows.flatMap(r=>r.names))];
    if(!names.length)return;
    const keys=names.map(n=>'home-'+userKey(n));
    const homes=await (db.getMany?db.getMany(keys):Promise.all(keys.map(k=>db.get(k)))).catch(()=>[]);
    const looks=new Map(names.map((name,i)=>[name,homes[i]?.look]));
    for(const row of rows)row.looks=row.names.map(n=>looks.get(n)||'');
  }
  async function route(req,res) {
    const {pathname,searchParams}=new URL(req.url,'http://x');
    const action=pathname.slice('/api/ranks/'.length);
    const ip=(process.env.RENDER && req.headers['x-forwarded-for']?.split(',').at(-1).trim())||req.socket.remoteAddress;
    limit('api:'+ip,240);
    const name=user(req);
    if(['tree','home'].includes(action)&&['GET','POST'].includes(req.method))
      return community(action,req,req.method==='POST'?await body(req):null,searchParams,ip);
    if(req.method==='GET'){
      if(action==='me') return info(req);
      if(action==='history') {
        if(!name) fail(401,'Inicia sesión para ver tus partidas.');
        const rows=(await db.get('history-'+digest(name))||[]).map(identify);
        await decorate(rows);
        return {rows};
      }
      if(action==='board'){
        const world=searchParams.get('world'),mode=searchParams.get('mode');
        if(!worlds.includes(world)||!modes.includes(mode)) fail(400,'Tabla desconocida.');
        const rows=await db.get('board-'+world+'-'+mode)||[];
        const rank=rows.findIndex(r=>r.names.includes(name))+1;
        const top=rows.slice(0,50).map(identify),mine=rank?identify(rows[rank-1]):null;
        await decorate(mine?[...top,mine]:top);
        return {rows:top,rank,mine,total:rows.length,temporary};
      }
    }
    if(req.method!=='POST') fail(405,'Método no permitido.');
    const data=await body(req);
    if(['register','login','logout'].includes(action)) return account(req,res,data,action,ip);
    if(!name) fail(401,'Inicia sesión para competir.');
    if(action==='eclipse'||action==='umbra'){
      if(!creator(user(req,data.slot===1?1:0))) fail(403,'Skin exclusiva del creador.');
      if(typeof data.enabled!=='boolean') fail(400,'Selección no válida.');
      limit('creator-skin',30);
      const selected=data.enabled?action:'';
      await db.set('creator-eclipse',selected==='umbra'?'umbra':selected==='eclipse');
      creatorSkin=selected;
      return info(req);
    }
    if(action==='start'){
      if(!worlds.includes(data.world)||!['solo','duo','duo-vs'].includes(data.mode)) fail(400,'Partida no válida.');
      const names=data.mode==='solo'?[name]:[name,user(req,1)];
      if(!names.at(-1)||new Set(names).size!==names.length) fail(401,'Falta la cuenta del segundo jugador.');
      limit('start:'+name,30);
      const ticket=random();
      tickets.set(ticket,{owner:name,names:names.sort(),world:data.world,mode:data.mode,start:now(),until:now()+MAX_MS+5000});
      return {ticket};
    }
    if(action==='finish'){
      const run=active(tickets,data.ticket);
      if(!run||run.owner!==name||run.names.some(n=>!info(req).names.includes(n))) fail(409,'La partida ya terminó o caducó.');
      tickets.delete(data.ticket);
      return save(run,data.score,data.ms);
    }
    fail(404,'Ruta desconocida.');
  }
  async function http(req,res) {
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    try { res.end(JSON.stringify(await route(req,res))); }
    catch(e) {
      res.statusCode=e.status||503;
      res.end(JSON.stringify({error:e.status?e.message:'Clasificación no disponible. Vuelve a intentarlo.'}));
    }
  }

  // Attach identity at upgrade, never to the public presence. Resolve guest
  // seats from the connections themselves, not the names supplied by the host.
  function attach(conn,req) {
    if(sameOrigin(req)) {
      conn.account=sessionKey(req,0);
      conn.creatorSession=creator(active(sessions,conn.account)?.name);
    }
  }
  async function identity(conn,requested) {
    const name=active(sessions,conn.account)?.name;
    if(name)return {name,creator:creator(name)};
    if(requested!==undefined&&typeof requested!=='string')fail(400,aliases.rule);
    const guest=aliases.normalize(requested)||'Conejo'+Array.from(crypto.randomBytes(4),v=>String.fromCharCode(97+v%26)).join('');
    if(!aliases.valid(guest))fail(400,aliases.rule);
    if(aliases.reserved(guest)||await db.has(userKey(guest)))
      fail(409,'Ese alias pertenece a una cuenta. Inicia sesión o elige otro.');
    return {name:guest,creator:false};
  }
  function roster(room,peers) {
    if(!/^pobre-[a-z]{4}$/.test(room)||!peers.size)return;
    const names=Array.from(peers.values(),c=>active(sessions,c.account)?.name);
    const ready=names.every(Boolean)&&new Set(names).size===names.length;
    const message=JSON.stringify({t:'rank-ready',ready});
    for(const c of peers.values())c.send(message);
  }
  function observe(conn,peers,p) {
    if(p.r!=='h'||!p.w||!/^pobre-[a-z]{4}$/.test(conn.room)) return;
    const w=p.w, q=w.q;
    if(!valid(q,1e7)||!q||!valid(w.wd,worlds.length-1)||w.cn!==0||w.trial) return;
    const world=worlds[w.wd];
    if(w.ph==='play' && q>(conn.lastRankedRound||0)) {
      conn.lastRankedRound=q;
      conn.race=null;
      if(w.mod)return;
      if(!['coop','vs'].includes(w.k)||!Array.isArray(w.players)||w.players.length>4||
          !Array.isArray(w.players[0])||!Number.isFinite(w.gt)||w.gt<0||w.gt>2) return;
      const seats=[];
      for(const [i,row] of w.players.entries()) {
        if(row===null) continue;
        if(!Array.isArray(row)||row[2]||typeof row[0]!=='string'||row[0].length>16) return;
        const client=i===0?conn:[...peers.values()].find(c=>c.presence.r==='g'&&c.presence.tk===row[0]);
        if(!client) return;
        seats.push({client,i,tk:row[0],name:active(sessions,client.account)?.name});
      }
      const names=seats.map(s=>s.name).sort();
      if(names.length<2||new Set(names).size!==names.length||names.includes(undefined)) return;
      conn.race={seats,names,q,world,mode:category(names.length,w.k==='vs'),kind:w.k,start:now()};
    }
    const race=conn.race;
    if(!race||race.q!==q||w.ph!=='over') return;
    conn.race=null;
    const notify=result=>{
      const text=JSON.stringify({t:'rank',q,...result});
      for(const {client} of race.seats) if(peers.get(client.peer)===client) client.send(text);
    };
    if(w.mod||world!==race.world||race.kind!==w.k||!Array.isArray(w.players)||w.players.length>4||
       w.players.filter(Boolean).length!==race.names.length||!Array.isArray(w.s)||!Number.isFinite(w.gt)) return;
    let score=0;
    for(const {client,i,tk,name} of race.seats) {
      const row=w.players[i];
      if(!Array.isArray(row)||row[0]!==tk||row[2]||peers.get(client.peer)!==client||
         active(sessions,client.account)?.name!==name||!valid(w.s[i],1e6)) return;
      score+=w.s[i];
    }
    try {
      limit('start:'+race.names[0],30);
      const result=save(race,score,Math.round((w.gt-1.3)*1000));
      result.then(notify).catch(()=>notify({error:'No se pudo guardar la partida.'}));
    } catch { notify({error:'No se pudo validar la partida.'}); }
  }
  function equippedSkin(conn) {
    return conn.creatorSession && active(sessions,conn.account) ? creatorSkin : '';
  }
  return {http,attach,identity,roster,observe,equippedSkin,close:()=>clearInterval(expiry)};
}
module.exports={rankings,worlds};

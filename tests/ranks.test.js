'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {createServer}=require('../server/server');
const {rankings,worlds}=require('../server/ranks');

async function app(t,dir) {
  let now=1_000_000;
  const server=createServer({rankOptions:{dir,now:()=>now}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const stop=async()=>{
    if(!server.listening)return;
    const closed=new Promise(resolve=>server.close(resolve));
    server.closeIdleConnections();
    await closed;
  };
  t.after(stop);
  const base='http://127.0.0.1:'+server.address().port+'/api/ranks/';
  async function api(endpoint,data,cookie='',status=200,extra={}) {
    const res=await fetch(base+endpoint,{method:data?'POST':'GET',headers:{'content-type':'application/json',cookie,...extra},
      body:data?JSON.stringify(data):undefined});
    const result=await res.json();
    assert.equal(res.status,status,JSON.stringify(result));
    if(res.headers.has('set-cookie')) {
      const header=res.headers.get('set-cookie');
      assert.match(header,/HttpOnly; SameSite=Strict/);
      result.cookie=header.split(';')[0];
    }
    return result;
  }
  const register=async(name,slot=0,cookie='')=>(await api('register',{name,password:'una clave cualquiera',slot},cookie)).cookie;
  return {api,register,stop,advance:ms=>{now+=ms;}};
}

test('competitivo conserva cuentas, marcas e historial al reiniciar con un directorio persistente',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pc-ranks-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const first=await app(t,dir);
  await require('./account-fixture')(dir,'Conejo_1','una clave cualquiera');
  const {cookie}=await first.api('login',{name:'Conejo_1',password:'una clave cualquiera'});
  const {ticket}=await first.api('start',{world:'abismo',mode:'solo'},cookie);
  first.advance(20100);
  await first.api('finish',{ticket,score:20,ms:20100},cookie);
  await first.stop();
  const {api}=await app(t,dir);
  const gate=rankings({dir});
  try { await assert.rejects(gate.identity({},'CONEJO_1'),{status:400}); }
  finally { gate.close(); }
  await api('history',null,cookie,401);
  const login=await api('login',{name:'conejo_1',password:'una clave cualquiera'});
  assert.equal(login.names[0],'Conejo_1');
  assert.equal((await api('history',null,login.cookie)).rows[0].score,20);
  assert.equal((await api('board?world=abismo&mode=solo',null,login.cookie)).rank,1);
  assert.ok(!(await fs.readFile(path.join(dir,(await fs.readdir(dir)).find(k=>k.startsWith('user-'))),'utf8')).includes('una clave cualquiera'));
  await api('logout',{},login.cookie);
  await api('history',null,login.cookie,401);
});

test('solo acepta sesiones, mundos y marcas plausibles con identificadores de partida de un solo uso',async t=>{
  const {api,register}=await app(t);
  const start={world:'bosque',mode:'solo'};
  await api('start',start,'',401);
  const cookie=await register('Ardilla');
  await api('register',{name:'ardilla',password:'clave larga'},'',409);
  await api('register',{name:'<x>',password:'clave larga'},'',400);
  await api('login',{name:'Ardilla',password:'incorrecta'},'',401);
  await api('start',start,cookie,403,{origin:'https://otro.example'});
  for(const world of ['mina','historia','fiesta','../bosque'])await api('start',{...start,world},cookie,400);
  await api('start',{...start,mode:'squad'},cookie,400);
  await api('start',{...start,mode:'duo'},cookie,401);
  const {ticket}=await api('start',start,cookie);
  await api('finish',{ticket,score:300,ms:60000},cookie,400);
  await api('finish',{ticket,score:1,ms:1000},cookie,409);
  const run=await api('start',start,cookie);
  await api('finish',{ticket:run.ticket,score:400,ms:1000},cookie,400);
  assert.equal((await api('board?world=bosque&mode=solo')).total,0);
});

test('ordena por zanahorias y supervivencia, limita el historial y separa equipos, mundos y modos',async t=>{
  const {api,register,advance}=await app(t);
  const a=await register('Luna'),b=await register('Sol');
  const play=async(cookie,score,ms,mode='solo')=>{
    const {ticket}=await api('start',{world:'luna',mode},cookie);
    advance(ms);
    return api('finish',{ticket,score,ms},cookie);
  };
  await play(a,5,12000);
  await play(b,5,13000);
  const board=()=>api('board?world=luna&mode=solo',null,a);
  assert.equal((await board()).rank,2);
  assert.equal((await play(a,4,15000)).improved,false);
  assert.equal((await play(a,6,8000)).rank,1);
  for(let i=0;i<18;i++)await play(b,1,1000);
  assert.deepEqual((await board()).rows.map(r=>r.score),[6,5]);
  assert.equal((await board()).total,2);
  const duo=a+'; '+await register('Estrella',1,a);
  await play(duo,12,8000,'duo');
  await play(duo,15,7000,'duo-vs');
  assert.equal((await api('board?world=luna&mode=duo')).rows[0].score,12);
  assert.equal((await api('board?world=luna&mode=duo-vs')).rows[0].score,15);
  assert.equal((await api('board?world=bosque&mode=duo')).total,0);
  await play(b,3,2000);await play(b,2,2000);
  const history=await api('history',null,b);
  assert.equal(history.rows.length,20);
  assert.equal(history.rows[0].score,2);
});

test('el servidor conserva el orden de mundos del navegador y rechaza presencias sin cuentas',()=>{
  const window={};
  for(const file of ['worlds','arcade-islands']){
    const source=require('node:fs').readFileSync(path.join(__dirname,'../public/js/'+file+'.js'),'utf8');
    require('node:vm').runInNewContext(source,{window});
  }
  assert.deepEqual(worlds,[...window.PCWorlds.list,...window.PCIslands.list].map(w=>w.id));
  const server=rankings();
  try{
    const host={room:'pobre-abcd',presence:{}},g={presence:{tk:'abc',r:'g'}};
    const peers=new Map([[1,host],[2,g]]);
    server.observe(host,peers,{r:'h',w:{ph:'play',k:'coop',wd:0,gt:0,q:1,cn:0,players:[['host','Luna'],['abc','Sol']]}});
    assert.equal(host.race,null);
  }finally{server.close();}
});

test('Redis REST usa creación exclusiva y conserva las tablas entre instancias',async t=>{
  const {rankStore}=require('../server/rank-store');
  const keys=new Map();
  t.mock.method(global,'fetch',async(url,request)=>{
    assert.equal(url,'https://redis.example');
    assert.equal(request.headers.Authorization,'Bearer test-token');
    const [op,key,value,guard]=JSON.parse(request.body);
    assert.ok(key.startsWith('pc:'));
    let result=null;
    if(op==='EXISTS')result=Number(keys.has(key));
    else if(op==='GET')result=keys.get(key)??null;
    else if(op==='SET'&&!(guard==='NX'&&keys.has(key))){
      keys.set(key,value);result='OK';
    }
    return {ok:true,json:async()=>({result})};
  });
  const options={url:'https://redis.example',token:'test-token'};
  const db=rankStore(options);
  assert.equal(await db.has('account'),false);
  assert.equal(await db.set('account',{alias:'Luna'},true),true);
  assert.equal(await db.has('account'),true);
  assert.equal(await db.set('account',{alias:'Sol'},true),false);
  await db.set('board',[{score:12}]);
  assert.deepEqual(await rankStore(options).get('board'),[{score:12}]);
  assert.deepEqual(await rankStore(options).get('account'),{alias:'Luna'});
  await assert.rejects(rankStore({url:options.url}).get('board'));
});

test('solo se registran letras, se reserva Alejoo y los alias son únicos incluso en paralelo',async t=>{
  const {api,register}=await app(t);
  const password='contraseña local';
  for(const name of ['Alejoo','ALEJOO','Alegre_1','Co nejo','Lola!','123','Álejoo','Sol ']){
    await api('register',{name,password},'',/lejoo/i.test(name)?409:400);
  }
  const cookie=await register('Ñandú');
  await api('register',{name:'ÑANDU\u0301',password},'',409);
  assert.equal((await api('me',null,cookie)).creator,-1);
  const attempts=await Promise.allSettled([register('Nube'),register('NUBE')]);
  assert.equal(attempts.filter(a=>a.status==='fulfilled').length,1);
});

test('un invitado no puede usar el nombre de una cuenta existente',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pc-alias-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  await require('./account-fixture')(dir,'Paula','una clave cualquiera');
  const gate=rankings({dir});
  try {
    await assert.rejects(gate.identity({},'paULA'),{status:409});
    assert.deepEqual(await gate.identity({},'Ñandú'),{name:'Ñandú',creator:false});
  } finally { gate.close(); }
});

test('Solo el creador puede alternar entre Aureón y Umbra y se conserva la elección',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pc-eclipse-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const login={name:'Alejoo',password:'contraseña de prueba'};
  await require('./account-fixture')(dir,login.name,login.password);
  const a=await app(t,dir);
  const other=await a.register('Alejo');
  assert.equal((await a.api('me',null,other)).eclipse,false);
  await a.api('eclipse',{enabled:true,creator:true,name:'Alejoo'},other,403);
  await a.api('umbra',{enabled:true,creator:true,name:'Alejoo'},other,403);
  const partner=await a.api('login',{...login,slot:1},other);
  assert.equal(partner.creator,1);
  assert.equal(partner.eclipse,true);
  const together=other+'; '+partner.cookie;
  await a.api('eclipse',{enabled:false,slot:0},together,403);
  await a.api('eclipse',{enabled:'no',slot:1},together,400);
  await a.api('umbra',{enabled:true,slot:0},together,403);
  await a.api('umbra',{enabled:'no',slot:1},together,400);
  assert.equal((await a.api('eclipse',{enabled:false,slot:1},together)).eclipse,false);
  await a.stop();
  const b=await app(t,dir);
  const owner=await b.api('login',login);
  assert.equal(owner.eclipse,false);
  assert.equal((await b.api('eclipse',{enabled:true},owner.cookie)).eclipse,true);
  const dark=await b.api('umbra',{enabled:true},owner.cookie);
  assert.equal(dark.umbra,true);
  assert.equal(dark.eclipse,false);
  await b.stop();
  const c=await app(t,dir);
  const restored=await c.api('login',login);
  assert.equal(restored.umbra,true);
  assert.equal(restored.eclipse,false);
  const gold=await c.api('eclipse',{enabled:true},restored.cookie);
  assert.equal(gold.eclipse,true);
  assert.equal(gold.umbra,false);
  assert.equal((await c.api('logout',{},restored.cookie)).eclipse,false);
  await c.api('umbra',{enabled:true},restored.cookie,401);
  await c.api('eclipse',{enabled:true},restored.cookie,401);
});

test('árbol y tarjetas públicas requieren la cuenta correcta y deduplican reintentos',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pc-tree-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const a=await app(t,dir);
  const c=await a.register('Almendra'),d=await a.register('Nogal');
  const req={name:'Almendra',id:'1'.repeat(32),amount:500};
  await a.api('tree',req,'',403);
  await a.api('tree',req,d,403);
  await a.api('tree',{...req,amount:-100},c,400);
  const other={name:'Nogal',amount:250,id:'2'.repeat(32)};
  await Promise.all([a.api('tree',req,c),a.api('tree',req,c),a.api('tree',other,d)]);
  assert.equal((await a.api('tree')).total,750);
  const home={name:'Almendra',skin:250,look:'3.2.chick.legend.tank'};
  await a.api('home',home,d,403);
  await a.api('home',{...home,look:'<img>'},c,400);
  await a.api('home',{...home,skin:251},c,400);
  await a.api('home',home,c);
  assert.deepEqual(await a.api('home?name=Almendra'),home);
  const {ticket}=await a.api('start',{mode:'solo',world:'bosque'},c);
  a.advance(1100);
  await a.api('finish',{score:1,ms:1000,ticket},c);
  const board=await a.api('board?world=bosque&mode=solo');
  assert.equal(board.rows[0].looks[0],home.look);
  await a.api('home',{name:'Almendra',hide:true},c);
  await a.api('home?name=Almendra',null,'',404);
  await a.stop();
  const b=await app(t,dir);
  assert.equal((await b.api('tree')).total,750);
});

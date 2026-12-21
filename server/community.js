'use strict';
// The existing Arcade wallet is local. Bound community contributions on
// the single relay and serialize retries, without trusting a client total.
const aliases=require('../public/js/aliases');
module.exports=function community({db,user,limit,fail,now,userKey}){
  let queue=Promise.resolve(),tree,loading;
  async function read(){
    if(!tree){
      loading??=db.get('tree').then(value=>tree=value||{total:0,receipts:{},daily:{}}).finally(()=>{loading=null});
      await loading;
    }
    return tree;
  }
  async function donate(name,{amount,id}){
    if(![250,500,1000].includes(amount)||typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id))fail(400,'Aportación inválida.');
    const prev=await read(),key=userKey(name);
    if(prev.receipts[id]){
      if(prev.receipts[id]!==key)fail(409,'Identificador en uso.');
      return {total:prev.total};
    }
    const day=Math.floor(now()/86400000),daily=prev.day===day?prev.daily:{};
    const given=(daily[key]||0)+amount;
    if(given>5000)fail(400,'Máximo diario de 5.000 zanahorias por cuenta.');
    if(prev.total>=500000)fail(409,'El árbol ha completado su crecimiento.');
    const next={day,total:prev.total+amount,daily:{...daily,[key]:given},receipts:{...prev.receipts,[id]:key}};
    try{await db.set('tree',next)}catch(error){tree=null;throw error}
    tree=next;
    return {total:tree.total};
  }
  return async function handle(action,req,data,params,ip){
    if(!data){
      limit('read-social:'+ip,120);
      if(action==='tree')return {total:(await read()).total};
      const name=params.get('name');
      if(!/^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ_]{3,12}$/.test(name||''))fail(400,'Alias incorrecto.');
      const home=await db.get('home-'+userKey(aliases.normalize(name)));
      if(!home)fail(404,'Esta cuenta todavía no ha publicado su madriguera.');
      return home;
    }
    const name=user(req,data.slot===1?1:0);
    if(!name||name!==data.name)fail(403,'Inicia sesión con la cuenta del jugador.');
    limit('write-social:'+name,20);
    if(action==='tree'){
      const job=queue.then(()=>donate(name,data));
      queue=job.catch(()=>{});
      return job;
    }
    if(data.hide===true){
      await db.set('home-'+userKey(name),null);
      return {published:false};
    }
    if(typeof data.look!=='string'||!/^[a-z0-9.]{0,400}$/.test(data.look)||
      !Number.isInteger(data.skin)||data.skin<0||data.skin>200)fail(400,'Tarjeta incorrecta.');
    await db.set('home-'+userKey(name),{name,look:data.look,skin:data.skin});
    return {published:true};
  };
};

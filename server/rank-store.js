'use strict';
// Single game server. Local keys live outside public/. A Redis REST store can
// replace the filesystem on ephemeral hosts without bundling any credentials.
const fs = require('node:fs/promises');
const path = require('node:path');
const {randomUUID} = require('node:crypto');

function rankStore({dir, url, token} = {}) {
  if (url || token) {
    const command = async (...args) => {
      if (!token || !url || new URL(url).protocol !== 'https:') throw Error('Redis configuration');
      const response = await fetch(url, {
        method:'POST', redirect:'error', signal:AbortSignal.timeout(6000),
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify(args)
      });
      if (!response.ok) throw Error('Redis unavailable');
      const data = await response.json();
      if (data.error) throw Error('Redis command failed');
      return data.result;
    };
    return {
      async getMany(keys) {
        const rows=await command('MGET',...keys.map(k=>'pc:'+k));
        return rows.map(raw=>JSON.parse(raw));
      },
      async has(k) { return await command('EXISTS','pc:'+k)===1; },
      async get(k) { return JSON.parse(await command('GET','pc:'+k)); },
      async set(k,v,create=false) {
        return await command('SET','pc:'+k,JSON.stringify(v),...(create?['NX']:[]))==='OK';
      }
    };
  }
  if (!dir) {
    const memory = new Map();
    return {
      async has(k) { return memory.has(k); },
      async get(k) { return structuredClone(memory.get(k)); },
      async set(k,v,create=false) {
        if (create && memory.has(k)) return false;
        memory.set(k,structuredClone(v)); return true;
      }
    };
  }
  const file = k => path.join(dir,k+'.json');
  return {
    async has(k) {
      try { await fs.access(file(k)); return true; }
      catch (e) { if(e.code==='ENOENT') return false; throw e; }
    },
    async get(k) {
      try { return JSON.parse(await fs.readFile(file(k),'utf8')); }
      catch (e) { if(e.code==='ENOENT') return null; throw e; }
    },
    async set(k,v,create=false) {
      await fs.mkdir(dir,{recursive:true,mode:0o700});
      const tmp = file(randomUUID());
      await fs.writeFile(tmp,JSON.stringify(v),{mode:0o600,flag:'wx'});
      try {
        if (create) await fs.link(tmp,file(k));
        else await fs.rename(tmp,file(k));
        return true;
      } catch (e) {
        if (create && e.code==='EEXIST') return false;
        throw e;
      } finally { await fs.unlink(tmp).catch(()=>{}); }
    }
  };
}
module.exports = {rankStore};

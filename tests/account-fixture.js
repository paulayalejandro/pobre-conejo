'use strict';
// Seed a pre-existing account in a disposable local store. No production data.
const crypto = require('node:crypto');
const {rankStore} = require('../server/rank-store');
module.exports = async function seedAccount(dir,name,password) {
  const key='user-'+crypto.createHash('sha256').update(name.toLowerCase()).digest('hex');
  const salt=crypto.randomBytes(24).toString('hex');
  const hash=crypto.scryptSync(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024}).toString('hex');
  await rankStore({dir}).set(key,{name,salt,hash},true);
};

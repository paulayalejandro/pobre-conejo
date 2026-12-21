'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function make(balance){
  let saved;
  const ctx=vm.createContext({navigator:{},localStorage:{
    getItem:()=>saved,setItem:(key,value)=>{saved=value}
  }});
  ctx.window=ctx;
  for(const name of ['arcade-world-skins','arcade-island-skins','arcade-ten-islands', 'arcade-wardrobe','shop/core','shop/effects','shop/pets','shop/home',
    'shop/titles','shop/levels','shop/emotes','shop/profile','shop/mods','shop/relics']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/js/'+name+'.js'),'utf8'),ctx);
  }
  const shop=vm.runInContext('PCShop',ctx),wallet=ctx.PCArcade;
  const owned=wallet.catalogue.map(i=>i.id);
  saved=JSON.stringify([{balance,owned,equipped:1},{balance:25}]);
  return {shop,wallet,owned};
}

test('las 222 skins evolucionan de forma independiente, sin compras duplicadas',async()=>{
  const {shop,wallet,owned}=make(222*5500);
  assert.equal(owned.length,222);
  for(const id of owned){
    for(let i=1;i<5;i++)assert.ok(await shop.transact(0,'level',id));
    assert.equal(await shop.transact(0,'level',id),false);
  }
  const [a,b]=wallet.read();
  assert.equal(a.balance,0);
  assert.equal(Object.keys(a.extras.levels).length,222);
  assert.equal(b.balance,25);
  assert.equal(b.extras,undefined);
});

test('compras y consumos respetan el saldo, la propiedad y las combinaciones',async()=>{
  const {shop,wallet}=make(500000);
  for(const item of shop.items.values()){
    assert.equal(await shop.transact(0,'buy',item.id),true,item.id);
    if(item.section!=='mods')assert.equal(await shop.transact(0,'buy',item.id),false);
    else{
      assert.equal(await shop.transact(0,'consume',item.id),true);
      assert.equal(await shop.transact(0,'consume',item.id),false);
    }
  }
  const p=wallet.read()[0];
  const wire=shop.pack(p),look=shop.unpack(wire);
  assert.equal(look.wings,'seraph');
  assert.equal(look.pet,'cosmos');
  assert.equal(look.tank,undefined);
  assert.equal(shop.unpack(shop.pack(p,true)).tank,'tank');
  assert.equal(shop.unpack('9.9.eclipse.creator').eclipse,undefined);
  assert.equal(await shop.transact(1,'buy','cosmos'),false);
  assert.equal(await shop.transact(1,'use','cosmos'),false);
  assert.equal(wallet.read()[1].balance,25);
});

import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {createServer}=require('../../server/server.js');
let chromium;
try {({chromium}=require('playwright'));} catch {console.log('Playwright no está instalado'); process.exit(0);}
const fs=require('node:fs/promises');
const dir=await fs.mkdtemp(require('node:path').join(require('node:os').tmpdir(),'pc-leaderboard-'));
await require('../account-fixture.js')(dir,'Alejoo','una contraseña de prueba');
const server=createServer({rankOptions:{dir}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/?debug=1';
let browser;
const errors=[];
const click=(p,id)=>p.click('[data-a="'+id+'"]');
const rank=(p,id)=>p.click('[data-rank="'+id+'"]');
async function profile(p,name){
  await p.fill('[name=name]',name);
  await p.fill('[name=password]','una contraseña de prueba');
  await p.click('#rank-form button[type=submit]');
  await p.waitForFunction(n=>[...document.querySelectorAll('.rank-user strong')].some(s=>s.textContent===n),name);
}
async function player(name){
  const context=await browser.newContext({viewport:{width:1280,height:800}});
  const p=await context.newPage();
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_'))errors.push(m.text());});
  await p.route('https://fonts.**',r=>r.abort());
  await p.goto(url);
  await click(p,'arcade');await click(p,'ranks');
  await rank(p,'account');
  if(name==='Alejoo')await rank(p,'switch');
  else {
    await p.fill('[name=name]','Peña 42_✓');
    assert.equal(await p.inputValue('[name=name]'),'Peña');
  }
  await profile(p,name);await rank(p,'back');
  assert.equal(await p.locator('.rank-entry .creator-badge').count(),name==='Alejoo'?1:0);
  return p;
}
async function finish(p,score){
  await p.waitForFunction(()=>__PC.G.ph==='play'&&__PC.G.gt>.45);
  await p.evaluate(n=>{
    const {G,B,die}=__PC;
    if(n)G.sc[0]=n;
    for(const b of B)if(b.loc){b.inv=0;die(b);}
  },score);
}
async function result(p) {
  await p.waitForFunction(()=>document.querySelector('#rank-status')?.textContent.includes('#1'));
}
try {
  browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const p=await player('Bosquito');
  await click(p,'solo'); await finish(p,3); await result(p);
  await click(p,'rank-result');await p.waitForSelector('.rank-mine');
  assert.match(await p.innerText('.rank-mine'),/Bosquito/);
  assert.equal(await p.locator('#rank-world option').count(),15);
  assert.equal(await p.locator('.rank-mine td:nth-child(3)').textContent(),'3');
  if(process.env.RANK_SHOT)await p.screenshot({path:'/tmp/rank-board.png'});
  await p.selectOption('#rank-world','abismo');await p.waitForSelector('.rank-empty');
  await rank(p,'history');await p.waitForSelector('.rank-table');
  assert.match(await p.innerText('.rank-table'),/Bosque/);
  await rank(p,'back');await click(p,'quit');
  console.log('✓ Individual guarda una marca por mundo, muestra el primer puesto y conserva el historial');
  await click(p,'ranks');await rank(p,'account');await rank(p,'slot-1');await rank(p,'switch');
  await profile(p,'Lunita');await rank(p,'back');
  await click(p,'local');await click(p,'lcoop');await finish(p,4);await result(p);
  await click(p,'rank-result');await p.waitForSelector('.rank-mine');
  assert.match(await p.innerText('.rank-mine'),/Bosquito.*Lunita/);
  await rank(p,'back');await click(p,'quit');
  console.log('✓ Dúo local con dos cuentas independientes');
  const g=await player('Alejoo'),t=await player('Nube');
  await click(p,'shop');await p.waitForSelector('.shop-offer');
  assert.equal(await p.locator('#eclipse-view,#umbra-view').count(),0);
  await click(p,'arcade');
  await click(g,'shop');
  const equipped=value=>g.waitForSelector('[data-a=divine][aria-pressed="'+value+'"]');
  await equipped(true);
  if(process.env.RANK_SHOT)await g.screenshot({path:'/tmp/eclipseshop.png'});
  await click(g,'divine');await equipped(false);
  await g.reload();await click(g,'arcade');await click(g,'shop');await equipped(false);
  const tab=await g.context().newPage();
  await tab.route('https://fonts.**',r=>r.abort());
  await tab.goto(url);await click(tab,'arcade');await click(tab,'shop');
  await tab.waitForSelector('[data-a=divine][aria-pressed=false]');
  await click(g,'divine');await equipped(true);
  await tab.waitForSelector('[data-a=divine][aria-pressed=true]');
  await click(g,'umbra');await equipped(false);
  await tab.waitForSelector('[data-a=umbra][aria-pressed=true]');
  // The aura can extend beyond the classic frame, but cannot shrink the body.
  await g.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.scale(2,2);
    for(const f of [-1,1])for(const st of [0,1,2]){
      const base=__PC.classicFrame(st);
      const mask=base.getContext('2d').getImageData(0,0,32,34).data;
      ctx.clearRect(0,0,48,48);
      __PC.umbra.draw(ctx,{x:24,y:32,f,st,an:.1},.1,false);
      const body=ctx.getImageData(32,32,32,34).data;
      for(let y=0;y<34;y++)for(let x=0;x<32;x++){
        const src=y*32+x,dst=y*32+(f===1?x:31-x);
        if(mask[src*4+3]===255&&body[dst*4+3]!==255)
          throw Error('Umbra no cubre el cuerpo clásico en la postura '+st);
      }
      const aura=ctx.getImageData(f===1?0:64,32,32,34).data;
      if(!aura.some((v,i)=>i%4===3&&v===255))throw Error('Falta el vórtice tras la cola');
    }
  });
  await tab.close();
  await g.reload();await click(g,'arcade');await click(g,'shop');
  await g.waitForSelector('[data-a=umbra][aria-pressed=true]');
  await equipped(false);
  await click(g,'arcade');
  console.log('✓ Solo Alejoo puede elegir entre Aureón y Umbra y conserva su elección al recargar');
  const pages=[p,g,t];
  await click(p,'online');await click(p,'create');
  const code=await p.innerText('.code');
  for(const other of [g,t]){
    await click(other,'online');await other.fill('#code',code);await click(other,'join');
  }
  await p.waitForFunction(()=>__PC.B.filter(b=>b.act).length===3);
  await p.waitForFunction(()=>document.querySelector('#rank-ready')?.textContent.includes('activo'));
  for(const s of pages){
    await s.waitForSelector('#pls .creator-badge');
    assert.equal(await s.locator('#pls .creator-badge').count(),1);
    assert.match(await s.locator('#pls li:has(.creator-badge)').innerText(),/Alejoo/);
  }
  await click(p,'go');
  for(const s of pages)await s.waitForSelector('#hud .creator-badge');
  for(const s of [p,t]){
    await s.waitForFunction(()=>__PC.B.some(b=>b.creatorSkin==='umbra'));
    assert.deepEqual(await s.evaluate(()=>__PC.B.filter(b=>b.creatorSkin==='umbra').map(b=>b.nm)),['Alejoo']);
  }
  if(process.env.RANK_SHOT)await p.screenshot({path:'/tmp/eclipseplay.png'});
  await Promise.all(pages.map((s,i)=>finish(s,i===0?5:0)));
  await Promise.all(pages.map(result));
  for(const s of pages){
    await click(s,'rank-result');await s.waitForSelector('.rank-mine');
    assert.equal(await s.locator('.rank-table tbody tr').count(),1);
    assert.match(await s.textContent('.rank-mine'),/Alejoo.*Bosquito.*Nube/);
    assert.equal(await s.locator('.rank-mine .creator-badge').count(),1);
    assert.equal(await s.locator('[data-rank=mode-squad]').getAttribute('aria-pressed'),'true');
  }
  await t.setViewportSize({width:390,height:844});
  if(process.env.RANK_SHOT)await t.screenshot({path:'/tmp/rank-mobile.png'});
  assert.ok(await t.evaluate(()=>document.querySelector('#ov').scrollWidth<=document.querySelector('#ov').clientWidth+1));
  assert.ok(await t.evaluate(()=>{
    const box=document.querySelector('.rank-table').getBoundingClientRect();
    return box.left>=0 && box.right<=innerWidth;
  }));
  console.log('✓ Escuadrón online registra una sola partida y los tres jugadores ven su puesto');
  await t.close();
  for(const s of [p,g])await rank(s,'back');
  await p.waitForFunction(()=>__PC.B[2].gone);
  await click(p,'again');
  await Promise.all([finish(p,2),finish(g,0)]);
  await Promise.all([p,g].map(s=>s.waitForFunction(()=>document.querySelector('#rank-status')?.textContent.includes('#'))));
  await click(g,'rank-result');await g.waitForSelector('.rank-mine');
  assert.match(await g.textContent('.rank-mine'),/Alejoo.*Bosquito/);
  assert.equal(await g.locator('[data-rank=mode-duo]').getAttribute('aria-pressed'),'true');
  await rank(g,'history');
  await g.waitForSelector('.rank-table .creator-badge');
  assert.equal(await g.locator('.rank-table .creator-badge').count(),2);
  assert.deepEqual(errors,[]);
  console.log('✓ El dúo online de la revancha se clasifica por separado del escuadrón');
} finally { await browser?.close();server.close();await fs.rm(dir,{recursive:true,force:true}); }

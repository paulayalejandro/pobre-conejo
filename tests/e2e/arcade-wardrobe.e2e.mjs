import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { createServer } = require('../../server/server.js');
let chromium;
try { ({ chromium } = require('playwright')); }
catch {
  console.log('Playwright no está instalado: npm i -D playwright && npx playwright install chromium');
  process.exit(0);
}

const server = createServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/?debug=1`;
let browser;
try {
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const click = action => page.locator(`[data-a="${action}"]`).click();
  const profiles = () => page.evaluate(() => PCArcade.read());

  await page.goto(url);
  assert.equal(await page.locator('[data-a="story-open"]').count(), 1);
  assert.equal(await page.locator('[data-a="solo"]').count(), 0);
  await click('arcade');
  await click('local');
  await click('lcoop');
  await page.evaluate(() => {
    const { G, B, die } = window.__PC;
    G.sc = [206, 107];
    B.forEach(die);
  });
  await page.waitForFunction(() => PCArcade.read()[0].balance === 206);
  assert.deepEqual((await profiles()).map(p => p.balance), [206,107]);

  await click('shop');
  await click('buy-skin');
  await page.waitForFunction(() => PCArcade.read()[0].owned.length === 1);
  await click('buy-skin');
  await page.waitForFunction(() => PCArcade.read()[0].owned.length === 2);
  const [first, second] = (await profiles())[0].owned;
  assert.notEqual(first, second);
  assert.deepEqual((await profiles()).map(p => p.balance), [6,107]);

  await click('profile-1');
  await click('buy-skin');
  await page.waitForFunction(() => PCArcade.read()[1].equipped > 0);
  const partner = (await profiles())[1].equipped;
  assert.deepEqual((await profiles()).map(p => p.balance), [6,7]);

  await click('shop-back');
  assert.equal(await page.evaluate(() => window.__PC.G.ph), 'over');
  await click('shop');
  await click('again');
  assert.deepEqual(await page.evaluate(() => ({ phase: window.__PC.G.ph, skins: window.__PC.B.map(b => b.skin) })),
    { phase: 'play', skins: [second,partner] });

  await page.reload();
  await click('arcade');
  await click('shop');
  assert.equal(await page.locator('[data-a="buy-skin"]').isDisabled(), true);
  await click('equip-'+first);
  await page.waitForFunction(id => PCArcade.read()[0].equipped === id, first);
  await click('arcade');
  await click('local');
  await click('lvs');
  assert.deepEqual(await page.evaluate(() => window.__PC.B.map(b => b.skin)), [first,partner]);

  await page.reload();
  await click('arcade');
  await click('solo');
  await page.evaluate(() => window.__PC.die(window.__PC.B[0]));
  await click('shop');
  await click('again');
  assert.equal(await page.evaluate(() => window.__PC.G.ph), 'play');

  // The retired IDs are stable, and the same purchase must not be refunded twice.
  await page.evaluate(() => localStorage.setItem('pc-arcade-profiles', JSON.stringify([
    {balance:12,owned:[1,5,7,7,-1,999],equipped:5},
    {balance:30,owned:[11,21],equipped:11}
  ])));
  const migrated = [
    {balance:212,owned:[1],equipped:1},
    {balance:30,owned:[19,21],equipped:19}
  ];
  assert.deepEqual(await profiles(), migrated);
  await page.evaluate(() => PCArcade.equip(0,1));
  await page.reload();
  assert.deepEqual(await profiles(), migrated);
  const items = await page.evaluate(() => PCArcade.catalogue);
  assert.equal(items.length, 222);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  assert.equal(new Set(items.map(item => item.name)).size, items.length);
  const additions = items.filter(item => item.id > 100);
  assert.equal(additions.length, 150);
  assert.deepEqual(additions.map(item => item.id), Array.from({length:150}, (_, i) => 101 + i));
  assert.deepEqual([...new Set(additions.map(item => item.world))], ['bosque','fabrica','nieve','luna','ascensor','volcan','abismo','mansion','desierto','setas','neon','azucar','tiempo','vacio','cielo']);
  // Every island skin draws in both directions and leaves a trail, without touching the canvas state.
  assert.deepEqual(await page.evaluate(() => {
    const canvas=document.createElement('canvas');canvas.width=160;canvas.height=80;
    const g=canvas.getContext('2d',{willReadFrequently:true}),bad=[];
    const ink=draw=>{g.clearRect(0,0,160,80);draw();g.globalAlpha=1;return g.getImageData(0,0,160,80).data.some(v=>v)};
    for(const d of PCIslandSkins.list){
      for(const left of [false,true])for(const front of [false,true])for(const t of [0,1.7,3.9])PCIslandSkins.aura(g,d,80,40,t,front,false,left);
      if(!ink(()=>PCIslandSkins.aura(g,d,80,40,1.3,false))||!ink(()=>PCIslandSkins.body(g,d,80,60,1.3,2,false,true))||
        !ink(()=>{for(let i=0;i<8;i++)PCIslandSkins.trailPoint(g,d,80-4*i,40,i/8,i)})||!g.getTransform().isIdentity)bad.push(d.name);
    }
    return bad;
  }), []);
  await click('arcade');
  await click('shop');
  const scope = name => page.locator('[data-scope="'+name+'"]').click();
  const group = name => page.selectOption('#skin-group',name);
  const search = text => page.fill('#skin-search',text);
  const preview = id => page.locator('[data-view="'+id+'"]').click();
  const move = n => page.locator('[data-move="'+n+'"]').click();
  await scope('all');
  await group('luna');
  await preview(138);
  assert.equal(await page.innerText('#look-status'), 'Por desbloquear');
  assert.equal(await page.innerText('#look-name'), 'Horizonte de sucesos');
  assert.equal(await page.locator('[data-use]').isVisible(),false);
  await move(1);
  const snapshot = () => page.evaluate(() => document.querySelector('#look-scene').toDataURL());
  const planet = await snapshot();
  await page.waitForFunction(image => document.querySelector('#look-scene').toDataURL() !== image, planet);
  await page.emulateMedia({reducedMotion:'reduce'});
  await move(-1);
  const still = await snapshot();
  await page.waitForTimeout(150);
  assert.equal(await snapshot(), still);
  await page.keyboard.press('Escape');
  await group('worlds');
  await preview(101);
  const gallery = await page.evaluate(() => {
    const next = document.querySelector('[data-move="1"]');
    return Array.from({length:150}, () => {
      next.click();
      return document.querySelector('#look-name').textContent;
    });
  });
  assert.equal(new Set(gallery).size,150);
  await page.locator('[data-close]').click();
  await group('new');
  await preview(201);
  assert.equal(await page.innerText('#look-name'), 'Soberana magmática');
  const frozen=await snapshot();
  await page.waitForTimeout(140);
  assert.equal(await snapshot(),frozen);
  await move(-1);
  assert.equal(await page.innerText('#look-name'),'Guardiana del arcoíris');
  await page.keyboard.press('Escape');
  await group('vacio');
  await search('DEVORA vacio');
  await preview(243);
  assert.equal(await page.innerText('#look-name'),'Devoraestrellas');
  assert.match(await page.innerText('#look-detail'),/singularidad/);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(image=>document.querySelector('#look-scene').toDataURL()!==image,await snapshot());
  await page.keyboard.press('Escape');
  assert.deepEqual(await profiles(), migrated, 'la vista previa no modifica la colección');
  await page.emulateMedia({reducedMotion:'no-preference'});
  console.log('✓ 150 diseños de mundos, vista previa animada, movimiento reducido y migración sin perder compras');

  // The new series follows the poster order, five designs per island.
  const series=items.filter(d=>d.tenIslands);
  assert.equal(series.length,50);
  assert.equal(new Set(series.map(d=>d.world)).size,10);
  for(const world of new Set(series.map(d=>d.world)))assert.equal(series.filter(d=>d.world===world).length,5);
  assert.deepEqual(await page.evaluate(()=>{
    const cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true});
    cv.width=48;cv.height=44;
    const bad=[];
    for(const d of PCTenIslands.list){
      const render=(t,frame,left,still)=>{
        g.clearRect(0,0,48,44);
        PCTenIslands.draw(g,d,24,30,t,frame,still,left);
        if(!g.getTransform().isIdentity||!g.getImageData(22,21,4,4).data.some(v=>v))bad.push(d.id);
        return cv.toDataURL();
      };
      if(render(0,0,false,false)===render(.83,0,false,false))bad.push(d.id);
      if(render(0,1,true,true)!==render(.9,1,true,true))bad.push(d.id);
      render(1.7,2,true,false);
    }
    return bad;
  }),[]);
  // A player with all older skins keeps them and can equip a new one.
  await page.evaluate(()=>{
    const owned=PCArcade.catalogue.filter(d=>!d.tenIslands).map(d=>d.id);
    localStorage.setItem('pc-arcade-profiles',JSON.stringify([{balance:100,owned,equipped:200}]));
  });
  await page.reload();
  await click('arcade');await click('shop');await click('buy-skin');
  await page.waitForFunction(()=>PCArcade.read()[0].equipped>200);
  const [unlocked]=await profiles();
  assert.equal(unlocked.owned.length,173);
  assert.ok(unlocked.owned.includes(200));
  assert.equal(unlocked.balance,0);
  await page.reload();
  assert.deepEqual((await profiles())[0],unlocked);

  // A full collection displays all distinct appearances and disables spending.
  await page.evaluate(() => {
    const ids = PCArcade.catalogue.map(item => item.id);
    localStorage.setItem('pc-arcade-profiles', JSON.stringify([{balance:100, owned:ids, equipped:1}]));
  });
  await page.reload();
  await click('arcade');
  await click('shop');
  assert.equal(await page.locator('[data-a="buy-skin"]').isDisabled(), true);
  const previews = await page.evaluate(()=>{
    const ids=[];
    do {
      const images=[...document.querySelectorAll('.skin-grid img')];
      if(images.length>10)throw Error('Página demasiado grande');
      ids.push(...images.map(img=>img.src));
      const next=document.querySelector('[data-step="1"]');
      if(!next||next.disabled)break;
      next.click();
    }while(ids.length<240);
    return ids;
  });
  assert.equal(previews.length, items.length + 1);
  assert.equal(new Set(previews).size, items.length + 1);
  await search('vacio');
  await page.locator('[data-star="243"]').click();
  await page.waitForSelector('[data-star="243"][aria-pressed=true]');
  assert.equal((await profiles())[0].equipped,1);
  await click('equip-243');
  await page.waitForSelector('[data-a="equip-243"][aria-pressed=true]');
  assert.equal(await page.inputValue('#skin-search'),'vacio');
  await search('');
  await scope('recent');
  assert.deepEqual(await page.locator('.skin-pick').evaluateAll(nodes=>nodes.map(el=>el.dataset.a)),['equip-243','equip-1']);
  await click('equip-1');
  await page.waitForSelector('[data-a="equip-1"][aria-pressed=true]');
  await click('profile-1');await scope('stars');
  assert.equal(await page.locator('.skin-card').count(),0);
  await page.reload();await click('arcade');await click('shop');await scope('stars');
  assert.equal(await page.locator('.skin-card').count(),1);
  await page.locator('[data-star="243"]').click();
  await page.waitForSelector('.skin-empty');
  await scope('all');await search('devoraestrellas');
  await preview(243);
  await page.locator('[data-use]').click();
  await page.waitForFunction(()=>PCArcade.read()[0].equipped===243);
  await search('no-existe');
  await page.locator('[data-clear]').click();
  assert.equal(await page.inputValue('#skin-search'),'');
  assert.equal((await profiles())[0].balance,100);
  console.log('✓ Buscador, filtros, páginas, favoritas y recientes por perfil, vista previa y equipamiento');
  assert.deepEqual(errors, []);
  console.log('✓ Arcade: saldos locales, compra sin duplicados, equipamiento, persistencia y 222 skins distintas');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

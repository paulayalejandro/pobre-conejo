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
  await page.locator('.shop-collection summary').click();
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
  assert.equal(items.length, 122);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  assert.equal(new Set(items.map(item => item.name)).size, items.length);
  const additions = items.filter(item => item.id > 100);
  assert.equal(additions.length, 50);
  assert.deepEqual([...new Set(additions.map(item => item.world))], ['bosque','fabrica','nieve','luna']);
  await click('arcade');
  await click('shop');
  await page.locator('.lookbook summary').click();
  await click('look-luna');
  assert.equal(await page.innerText('#look-status'), 'Por desbloquear');
  assert.equal(await page.innerText('#look-name'), 'Horizonte de sucesos');
  await click('look-next');
  const snapshot = () => page.evaluate(() => document.querySelector('#look-scene').toDataURL());
  const planet = await snapshot();
  await page.waitForFunction(image => document.querySelector('#look-scene').toDataURL() !== image, planet);
  await page.emulateMedia({reducedMotion:'reduce'});
  await click('look-prev');
  const still = await snapshot();
  await page.waitForTimeout(150);
  assert.equal(await snapshot(), still);
  const gallery = await page.evaluate(() => {
    const next = document.querySelector('[data-a="look-next"]');
    return Array.from({length:50}, () => {
      next.click();
      return document.querySelector('#look-name').textContent;
    });
  });
  assert.equal(new Set(gallery).size,50);
  assert.deepEqual(await profiles(), migrated, 'la vista previa no modifica la colección');
  await page.emulateMedia({reducedMotion:'no-preference'});
  console.log('✓ 50 diseños por mundo, vista previa animada, movimiento reducido y migración sin perder compras');

  // A full collection displays all distinct appearances and disables spending.
  await page.evaluate(() => {
    const ids = PCArcade.catalogue.map(item => item.id);
    localStorage.setItem('pc-arcade-profiles', JSON.stringify([{balance:100, owned:ids, equipped:1}]));
  });
  await page.reload();
  await click('arcade');
  await click('shop');
  assert.equal(await page.locator('[data-a="buy-skin"]').isDisabled(), true);
  const previews = await page.locator('.skin-grid img').evaluateAll(imgs => imgs.map(img => img.src));
  assert.equal(previews.length, items.length + 1);
  assert.equal(new Set(previews).size, items.length + 1);
  assert.deepEqual(errors, []);
  console.log('✓ Arcade: saldos locales, compra sin duplicados, equipamiento, persistencia y 122 skins distintas');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

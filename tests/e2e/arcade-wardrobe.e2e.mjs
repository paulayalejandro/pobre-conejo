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

  // A full collection displays all 100 distinct appearances and disables spending.
  await page.evaluate(() => {
    const ids = PCArcade.catalogue.map(item => item.id);
    localStorage.setItem('pc-arcade-profiles', JSON.stringify([{balance:100, owned:ids, equipped:1}]));
  });
  await page.reload();
  await click('arcade');
  await click('shop');
  assert.equal(await page.locator('[data-a="buy-skin"]').isDisabled(), true);
  const previews = await page.locator('.skin-grid img').evaluateAll(imgs => imgs.map(img => img.src));
  assert.equal(previews.length, 101);
  assert.equal(new Set(previews).size, 101);
  assert.deepEqual(errors, []);
  console.log('✓ Arcade: saldos locales, compra sin duplicados, equipamiento, persistencia y 100 skins distintas');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

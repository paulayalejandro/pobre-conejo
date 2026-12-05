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
let browser;
try {
  const executablePath = process.env.CHROMIUM_PATH;
  browser = await chromium.launch(executablePath ? { executablePath } : {});
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // The game loop catches its own errors and reports them through the console.
  page.on('console', message => {
    if (message.type() === 'error' && !message.text().includes('ERR_')) errors.push(message.text());
  });
  const click = action => page.click(`[data-a="${action}"]`);
  await page.goto(`http://127.0.0.1:${server.address().port}/?debug=1`);
  await click('arcade');
  await click('world-nieve');
  await click('solo');
  await page.evaluate(() => {
    const { G, B } = window.__PC;
    // Reach the first scheduled snowball without waiting for random pickups.
    G.sc[0] = 5;
    G.nt = G.ng = Infinity;
    G.car = null;
    B[0].inv = 0;
  });
  await page.waitForFunction(() => {
    const { G } = window.__PC;
    const ball = G.hz.find(h => h.k === 7);
    return ball && G.gt > ball.t0 + 1.3;
  }, null, { timeout: 5000 });

  assert.deepEqual(errors, [], 'la bola de nieve no debe interrumpir el bucle de juego');
  const clock = page.locator('#scrhud .bx').first();
  const before = await clock.innerText();
  await page.waitForFunction(previous => document.querySelector('#scrhud .bx').textContent !== previous,
    before, { timeout: 2000 });

  await page.evaluate(() => {
    const { G, B } = window.__PC;
    const ball = G.hz.find(h => h.k === 7);
    Object.assign(ball, { a: 160, c: 0, t0: G.gt - 1 });
    Object.assign(B[0], { x: 160, y: 152, vx: 0, vy: 0, inv: 0 });
  });
  await page.waitForFunction(() => window.__PC.B[0].mode === 1, null, { timeout: 2000 });
  assert.deepEqual(errors, []);
  console.log('✓ Nieve: el reloj se actualiza con la primera bola activa y el choque funciona');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

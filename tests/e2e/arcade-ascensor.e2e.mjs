// El Ascensor: una partida en solitario (cámara, saltos, muelle, plataforma frágil, zanahoria, taladro y récord)
// y otra online entre dos navegadores (semilla, plataforma frágil compartida y zanahoria del invitado).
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
const step = m => console.log('✓', m);
let browser;
try {
  const executablePath = process.env.CHROMIUM_PATH;
  browser = await chromium.launch(executablePath ? { executablePath } : {});
  const errors = [];
  const watch = (page, name) => {
    page.on('pageerror', error => errors.push(name + ': ' + error.message));
    page.on('console', message => {
      if (message.type() === 'error' && !message.text().includes('ERR_')) errors.push(name + ': ' + message.text());
    });
  };

  /* ---------- un jugador ---------- */
  const page = await (await browser.newContext()).newPage();
  watch(page, 'solo');
  const click = action => page.click(`[data-a="${action}"]`);
  await page.goto(url);
  await click('arcade');
  await click('world-ascensor');
  await click('solo');
  await page.waitForFunction(() => window.__PC.G.ph === 'play' && window.__PC.TW);
  assert.match(await page.innerText('#scrhud'), /Planta\s*0/i);
  const cam0 = await page.evaluate(() => window.__PC.TW.cam);
  await page.waitForFunction(c => window.__PC.TW.cam < c - 5, cam0, { timeout: 3000 });
  step('la cámara sube sola y el marcador muestra la planta');

  // Salto real con el teclado hasta la plataforma de la planta 1.
  await page.evaluate(() => {
    const { TW, B } = window.__PC, p = TW.s.platforms.find(p => p.y === 128);
    Object.assign(p, { kind: 'normal' });
    Object.assign(B[0], { x: p.x + p.w / 2, y: 152, vx: 0, vy: 0, inv: 30 });
    TW.s.wallY = 400;
  });
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(250);
  await page.keyboard.up('ArrowUp');
  // Según la semilla, el salto se queda en la planta 1 o atraviesa hasta la 2 si su plataforma queda encima.
  await page.waitForFunction(() => { const { G, B } = window.__PC; return B[0].on && B[0].y < 152 && G.fl[0] >= 1 }, null, { timeout: 2000 });
  const landed = await page.evaluate(() => window.__PC.G.fl[0]);
  assert.match(await page.innerText('#scrhud'), new RegExp('Planta\\s*' + landed, 'i'));
  step('se salta a una plataforma de encima y cuenta la planta (' + landed + ')');

  // Muelle: impulso fuerte hacia arriba.
  await page.evaluate(() => {
    const { TW, B } = window.__PC, p = TW.s.platforms.find(p => p.y === 104);
    p.kind = 'spring';
    Object.assign(B[0], { x: p.x + p.w / 2, y: p.y - 20, vx: 0, vy: 0, on: 0 });
  });
  await page.waitForFunction(() => window.__PC.B[0].vy < -450, null, { timeout: 2000 });
  step('el muelle lanza al conejo');

  // Plataforma frágil: tiembla y se rompe.
  const fragile = await page.evaluate(() => {
    const { TW, B } = window.__PC, p = TW.s.platforms.find(p => p.y === 80);
    Object.assign(p, { kind: 'fragile', broken: false, timer: null });
    Object.assign(B[0], { x: p.x + p.w / 2, y: p.y - 10, vx: 0, vy: 0, on: 0 });
    return p.id;
  });
  await page.waitForFunction(id => window.__PC.TW.s.platforms.find(p => p.id === id)?.timer > 0, fragile, { timeout: 2000 });
  await page.waitForFunction(id => window.__PC.TW.s.platforms.find(p => p.id === id)?.broken, fragile, { timeout: 2000 });
  step('la plataforma frágil se rompe tras pisarla');

  // Zanahoria
  await page.evaluate(() => {
    const { TW, B } = window.__PC;
    TW.s.carrots.push({ id: 99999, x: B[0].x, y: B[0].y - 6 });
  });
  await page.waitForFunction(() => window.__PC.G.sc[0] === 1, null, { timeout: 2000 });
  step('las zanahorias suman al marcador');

  // El taladro del Barón Topo alcanza al conejo.
  await page.evaluate(() => {
    const { TW, B } = window.__PC;
    B[0].inv = 0;
    TW.s.wallY = B[0].y - 20;
  });
  await page.waitForFunction(() => window.__PC.G.ph === 'over', null, { timeout: 4000 });
  assert.match(await page.innerText('#ov'), /Planta \d+/);
  const record = await page.evaluate(() => +localStorage.getItem('pc-best-solo-ascensor'));
  assert.ok(record >= 1, 'el récord guarda la planta alcanzada');
  step('el taladro termina la partida y se guarda el récord de plantas (' + record + ')');

  /* ---------- online ---------- */
  const [A, B] = await Promise.all([browser.newContext(), browser.newContext()].map(async c => (await c).newPage()));
  watch(A, 'A'); watch(B, 'B');
  await Promise.all([A.goto(url), B.goto(url)]);
  await Promise.all([A.click('[data-a=arcade]'), B.click('[data-a=arcade]')]);
  await A.click('[data-a=online]'); await A.fill('#nm', 'Alejandro'); await A.click('[data-a=create]');
  await A.waitForSelector('.code');
  const code = (await A.innerText('.code')).trim();
  await B.click('[data-a=online]'); await B.fill('#nm', 'Paula'); await B.fill('#code', code); await B.click('[data-a=join]');
  await A.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 5000 });
  await A.click('[data-a=hworld-ascensor]');
  await B.waitForFunction(() => window.__PC.world === 'ascensor', null, { timeout: 5000 });
  await A.click('#go');
  await B.waitForFunction(() => window.__PC.G.ph === 'play' && window.__PC.TW, null, { timeout: 5000 });
  const seeds = await Promise.all([A, B].map(p => p.evaluate(() => window.__PC.TW.seed)));
  assert.equal(seeds[0], seeds[1]);
  step('online: el invitado recibe la semilla de la torre');

  // Los dos se quedan quietos y protegidos durante la prueba.
  for (const p of [A, B]) await p.evaluate(() => { for (const b of window.__PC.B) b.inv = 60 });
  await A.evaluate(() => { window.__PC.TW.s.wallY = 600 });

  const shared = await A.evaluate(() => {
    const { TW } = window.__PC, p = TW.s.platforms.find(p => p.y === 104);
    Object.assign(p, { kind: 'fragile', broken: false, timer: null });
    return p.id;
  });
  await B.waitForFunction(id => window.__PC.TW.s.platforms.find(p => p.id === id)?.kind === 'fragile', shared, { timeout: 3000 });
  await B.evaluate(id => {
    const { TW, B } = window.__PC, p = TW.s.platforms.find(p => p.id === id);
    Object.assign(B[1], { x: p.x + p.w / 2, y: p.y - 10, vx: 0, vy: 0, on: 0, inv: 60 });
  }, shared);
  await A.waitForFunction(id => window.__PC.TW.s.platforms.find(p => p.id === id)?.broken, shared, { timeout: 4000 });
  await B.waitForFunction(id => window.__PC.TW.s.platforms.find(p => p.id === id)?.broken, shared, { timeout: 4000 });
  step('online: la plataforma frágil que pisa el invitado se rompe para los dos');

  await A.evaluate(() => {
    const { TW } = window.__PC;
    TW.s.carrots.push({ id: TW.s.nextId++, x: 60, y: 140 });
  });
  await B.waitForFunction(() => window.__PC.TW.s.carrots.some(c => c.x === 60 && c.y === 140), null, { timeout: 3000 });
  await B.evaluate(() => Object.assign(window.__PC.B[1], { x: 60, y: 152, vx: 0, vy: 0 }));
  await A.waitForFunction(() => window.__PC.G.sc[1] === 1, null, { timeout: 4000 });
  await B.waitForFunction(() => !window.__PC.TW.s.carrots.some(c => c.x === 60 && c.y === 140), null, { timeout: 4000 });
  step('online: el anfitrión concede la zanahoria del invitado');

  const size = await A.evaluate(() => window.PCTower.serialize(window.__PC.TW.s).length);
  assert.ok(size < 6000, 'la torre cabe en la presencia: ' + size);

  for (const p of [A, B]) await p.evaluate(() => { for (const b of window.__PC.B) if (b.loc) b.inv = 0 });
  await A.evaluate(() => { const { TW } = window.__PC; TW.s.wallY = TW.cam - 40 });
  await Promise.all([A, B].map(p => p.waitForFunction(() => window.__PC.G.ph === 'over', null, { timeout: 8000 })));
  assert.match(await B.innerText('#ov'), /Planta \d+/);
  step('online: el taladro termina la partida en los dos navegadores');

  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

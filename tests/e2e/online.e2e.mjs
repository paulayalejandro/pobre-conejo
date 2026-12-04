// End-to-end test: two separate browsers play online through the real server.
// Needs Playwright (not a project dependency):
//   npm i -D playwright && npx playwright install chromium
//   npm run test:e2e            (CHROMIUM_PATH=/path/to/chrome to use another Chromium)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { createServer } = require('../../server/server.js');
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { try { ({ chromium } = require('playwright')); } catch {} }
if (!chromium) { console.log('Playwright no está instalado: npm i -D playwright && npx playwright install chromium'); process.exit(0); }

const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = createServer();
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/?debug=1`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const step = m => console.log('✓', m);

try {
  // Two contexts = two independent "computers" (no shared storage).
  const [A, B] = await Promise.all([browser.newContext(), browser.newContext()].map(async c => (await c).newPage()));
  const errors = [];
  for (const [p, n] of [[A, 'A'], [B, 'B']]) p.on('pageerror', e => errors.push(n + ': ' + e.message));
  await Promise.all([A.goto(url), B.goto(url)]);

  await A.click('[data-a=online]'); await A.fill('#nm', 'Alejandro'); await A.click('[data-a=create]');
  await A.waitForSelector('.code');
  const code = (await A.innerText('.code')).trim();
  assert.match(code, /^[A-Z]{4}$/); step('sala creada ' + code);

  await B.click('[data-a=online]'); await B.fill('#nm', 'Paula'); await B.fill('#code', code); await B.click('[data-a=join]');
  await A.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 5000 });
  assert.match(await A.innerText('#pls'), /Paula/);
  await B.waitForFunction(() => /Alejandro/.test(document.querySelector('#ws')?.textContent || ''), null, { timeout: 5000 });
  step('los dos están en la sala');

  await A.click('#go');
  await B.waitForFunction(() => window.__PC.G.ph === 'play', null, { timeout: 5000 });
  step('la partida empieza en los dos');

  await A.evaluate(() => { const P = window.__PC; P.G.sc[0] = 30; P.B[0].inv = 999; });
  await B.evaluate(() => { window.__PC.B[1].inv = 999; });
  await sleep(3000);
  const kinds = p => p.evaluate(() => window.__PC.G.hz.filter(h => h.k).map(h => h.k + ':' + h.id).join(','));
  assert.equal(await kinds(A), await kinds(B)); step('los dos ven los mismos obstáculos');
  const maceAnchor = page => page.evaluate(() => {
    const { c, d } = window.__PC.G.hz.find(h => h.k === 3);
    return [c, d];
  });
  assert.deepEqual(await maceAnchor(B), await maceAnchor(A));
  step('los dos ven la maza en el mismo sitio');
  const dt = Math.abs((await A.evaluate(() => window.__PC.G.gt)) - (await B.evaluate(() => window.__PC.G.gt)));
  assert.ok(dt < 0.3, 'relojes desincronizados ' + dt); step('relojes sincronizados (' + dt.toFixed(3) + ' s)');

  await B.evaluate(() => { const P = window.__PC; P.B[1].inv = 0; P.die(P.B[1]); });
  await sleep(5800);
  assert.equal(await B.evaluate(() => window.__PC.B[1].mode), 2);
  assert.equal(await A.evaluate(() => window.__PC.B[1].mode), 2); step('el invitado aparece en la burbuja en los dos');
  await A.evaluate(() => { const P = window.__PC, a = P.B[0], b = P.B[1]; a.x = b.x; a.y = b.y - 1; a.vy = 0; });
  await sleep(700);
  assert.equal(await B.evaluate(() => window.__PC.B[1].mode), 0); step('el anfitrión rescata la burbuja');
  await B.evaluate(() => { window.__PC.B[1].inv = 999; });

  await A.evaluate(() => { const P = window.__PC; P.B[0].inv = 0; P.die(P.B[0]); });
  await sleep(5800);
  assert.equal(await B.evaluate(() => window.__PC.B[0].mode), 2);
  await B.evaluate(() => { const P = window.__PC, a = P.B[0], b = P.B[1]; b.x = a.x + 20; b.y = a.y; b.vy = 0; b.inv = 999; });
  await sleep(400);
  assert.equal(await A.evaluate(() => window.__PC.B[0].mode), 0); step('el invitado rescata al anfitrión tocando el borde de la burbuja');
  await sleep(1800);
  // Community bank: the carrots of BOTH players go into one shared bank, mirrored on both computers.
  const bankOf = p => p.evaluate(() => window.__PC.BANK);
  const sameBank = async () => { await sleep(400); const a = await bankOf(A), b = await bankOf(B); assert.equal(a, b, 'el banco no coincide'); return a; };
  await A.evaluate(() => { const P = window.__PC; P.G.sc[0] += 150; P.G.sc[1] += 120; });
  let bank = await sameBank();
  assert.ok(bank >= 270, 'banco ' + bank); step('banco común con las zanahorias de los dos (' + bank + ') en los dos ordenadores');
  const paid = async before => { const now = await sameBank(); assert.ok(before - now >= 95 && before - now <= 100, before + ' -> ' + now); return now; };
  const bothDie = async () => {
    await A.evaluate(() => { const P = window.__PC; P.B[0].inv = 0; P.die(P.B[0]); });
    await B.evaluate(() => { const P = window.__PC; P.B[1].inv = 0; P.die(P.B[1]); });
    await A.waitForFunction(() => window.__PC.G.ph === 'over', null, { timeout: 5000 });
    await B.waitForFunction(() => window.__PC.G.ph === 'over', null, { timeout: 5000 });
  };
  await bothDie(); step('fin de partida en los dos');
  await B.click('[data-a=cont]');
  await A.waitForFunction(() => window.__PC.G.ph === 'play', null, { timeout: 5000 });
  await B.waitForFunction(() => window.__PC.B[1].mode === 0 && window.__PC.G.ph === 'play', null, { timeout: 5000 });
  bank = await paid(bank);
  const scA = await A.evaluate(() => window.__PC.G.sc.slice());
  assert.ok(scA[0] >= 150 && scA[1] >= 120, 'puntuación ' + scA); step('el invitado paga 100 y la partida sigue con la misma puntuación');
  await sleep(3500); // invulnerable after continuing
  assert.equal(await A.evaluate(() => window.__PC.G.ph), 'play'); step('nadie vuelve a morir nada más seguir');
  await bothDie();
  await A.click('[data-a=cont]');
  await B.waitForFunction(() => window.__PC.G.ph === 'play' && window.__PC.B[1].mode === 0, null, { timeout: 5000 });
  bank = await paid(bank); step('el anfitrión paga la segunda vez, del mismo banco');
  await A.evaluate(() => { window.__PC.B[0].inv = 999; });
  await sleep(3500);
  await bothDie();
  await B.click('[data-a=cont]');
  await A.waitForFunction(() => window.__PC.G.ph === 'play', null, { timeout: 5000 });
  bank = await paid(bank); step('el invitado paga la tercera vez');
  // spend what is left until fewer than 100 remain
  await A.evaluate(() => { const P = window.__PC; P.B[0].inv = 999; });
  await sleep(3500);
  while (await bankOf(A) >= 100) { await bothDie(); await A.click('[data-a=cont]'); await A.waitForFunction(() => window.__PC.G.ph === 'play'); await A.evaluate(() => { window.__PC.B[0].inv = 999; }); await B.evaluate(() => { window.__PC.B[1].inv = 999; }); await sleep(3500); }
  await sleep(3500);
  await bothDie();
  assert.equal(await A.isDisabled('[data-a=cont]'), true);
  assert.equal(await B.isDisabled('[data-a=cont]'), true); step('sin 100 zanahorias no se puede seguir');
  await B.click('[data-a=again]');
  await A.waitForFunction(() => window.__PC.G.ph === 'play', null, { timeout: 5000 }); step('revancha pedida por el invitado');

  await B.close();
  await A.waitForFunction(() => /se ha ido/.test(document.querySelector('#toast').textContent), null, { timeout: 8000 });
  step('el anfitrión detecta que el invitado se va');
  assert.deepEqual(errors, [], 'errores en la página');
  console.log('\nE2E OK');
} finally {
  await browser.close();
  server.close();
}

// Four independent players using the real relay. Keep the two-player suite as a regression test.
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
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const errors = [];
const names = ['Luna', 'Bosque', 'Sol', 'Nieve', 'Río'];
const skins = [106, 115, 138, 139];
const click = (p, action) => p.click(`[data-a="${action}"]`);
const join = async (p, code) => { await p.fill('#code', code); await click(p, 'join'); };
const phase = (players, ph) => Promise.all(players.map(p => p.waitForFunction(ph => __PC.G.ph === ph, ph)));
const protect = players => Promise.all(players.map(p => p.evaluate(() => { __PC.B[__PC.NET.me].inv = 999; })));
const fall = players => Promise.all(players.map(p => p.evaluate(() => __PC.die(__PC.B[__PC.NET.me]))));

try {
  const pages = await Promise.all(names.map(async name => {
    const p = await browser.newPage();
    p.setDefaultTimeout(10000);
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text()); });
    await p.route('https://fonts.**', route => route.abort());
    await p.goto(url);
    await p.evaluate(id => {
      if (id) localStorage.setItem('pc-arcade-profiles', JSON.stringify([{balance:0, owned:[id], equipped:id}]));
    }, skins[names.indexOf(name)]);
    await click(p, 'arcade');
    await click(p, 'online');
    await p.fill('#nm', name);
    return p;
  }));
  const [host, ...others] = pages;
  await click(host, 'create');
  const code = await host.innerText('.code');
  await Promise.all(others.slice(0,3).map(p => join(p, code)));
  const players = [];
  for (const p of pages.slice(0,4)) {
    await p.waitForFunction(() => document.querySelectorAll('#pls li').length === 4);
    const slot = await p.evaluate(() => __PC.NET.me);
    assert.ok(slot >= 0 && slot < 4 && !players[slot]);
    players[slot] = p;
  }
  const [, second, third, fourth] = players;
  await join(pages[4], code);
  await pages[4].waitForFunction(() => /Sala llena/.test(document.querySelector('#ov').textContent));
  await pages[4].close();
  console.log('✓ cuatro puestos únicos y un aviso de sala llena para el quinto jugador');

  await host.click('#go');
  await phase(players, 'play');
  await protect(players);
  await host.evaluate(() => { __PC.G.car = null; __PC.G.ng = 999; });
  const roster = await host.evaluate(() => __PC.B.map(b => b.nm));
  for (const p of players) {
    assert.deepEqual(await p.evaluate(() => __PC.B.map(b => b.nm)), roster);
    assert.equal(await p.locator('#hud .pl').count(), 4);
    assert.equal(await p.evaluate(() => __PC.B.filter(b => b.loc).length), 1);
  }
  // Wait until all twelve remote streams have delivered positions before measuring movement.
  await Promise.all(players.map(p => p.waitForFunction(() => __PC.B.every(b => b.loc || b.buf?.length >= 5))));
  for (const p of players) {
    assert.deepEqual(await p.evaluate(() => __PC.B.map(b => b.skin)), roster.map(name => skins[names.indexOf(name)]));
  }
  const key = i => i < 2 ? 'ArrowRight' : 'ArrowLeft';
  await Promise.all(players.map((p,i) => p.keyboard.down(key(i))));
  const samples = await Promise.all(players.map(p => p.evaluate(() => new Promise(resolve => {
    const frames = [];
    function measure(t) {
      frames.push({ t, x: __PC.B.map(b => b.x) });
      if (t - frames[0].t < 650) requestAnimationFrame(measure);
      else resolve(frames);
    }
    requestAnimationFrame(measure);
  }))));
  await Promise.all(players.map((p,i) => p.keyboard.up(key(i))));
  for (const frames of samples) {
    for (let i=0; i<4; i++) {
      const dx = (frames.at(-1).x[i] - frames[0].x[i]) * (i < 2 ? 1 : -1);
      assert.ok(dx > 30, `P${i+1} debe avanzar en cada pantalla, recorrió ${dx} px`);
    }
    const simultaneous = frames.filter((frame,j) => j && frame.x.every((x,i) => Math.abs(x-frames[j-1].x[i]) > .1));
    assert.ok(simultaneous.length >= 4, 'los cuatro se mueven a la vez en varios fotogramas');
  }
  console.log('✓ los cuatro conejos se mueven simultáneamente en las cuatro pantallas');

  // Place two stationary bubbles away from both survivors, then rescue only P4 with P3.
  await Promise.all(players.map((p,i) => p.evaluate(i => {
    Object.assign(__PC.B[i], { x: [42, 105, 165, 266][i], y: 152, vx: 0 });
  }, i)));
  await host.waitForFunction(() => __PC.B[2].x < 168 && __PC.B[2].x > 162);
  await Promise.all([second, fourth].map(p => p.evaluate(() => {
    Object.assign(__PC.B[__PC.NET.me], { mode: 2, rm: 2, bvx: 0, bvy: 0, y: 65 });
  })));
  await third.waitForFunction(() => __PC.B[1].mode === 2 && __PC.B[3].mode === 2);
  await third.evaluate(() => { Object.assign(__PC.B[2], { x: 266, y: 65 }); });
  await Promise.all(players.map(p => p.waitForFunction(() => __PC.B[3].mode === 0 && __PC.B[1].mode === 2)));
  await protect(players);
  // The rescued player was directly above P3 and could collect the test carrot first.
  await fourth.evaluate(() => { __PC.B[3].x = 211; });
  await host.waitForFunction(() => __PC.B[2].x > 260 && __PC.B[2].y > 150 && __PC.B[3].x < 220);
  await host.evaluate(() => {
    const { G, B } = __PC;
    G.car = { id: G.id++, x: B[2].x, y: 146 };
  });
  await Promise.all(players.map(p => p.waitForFunction(() => __PC.G.sc[2] >= 1)));
  console.log('✓ rescate entre invitados sin liberar otra burbuja y puntuación de P3');

  await host.evaluate(() => { Object.assign(__PC.G, { car: null, sc: [1, 2, 3, 30] }); });
  await fall([host, third]);
  await fourth.waitForFunction(() => __PC.B[0].mode === 1 && __PC.B[2].mode === 1);
  assert.equal(await fourth.evaluate(() => __PC.G.ph), 'play');
  await fall([fourth]);
  await phase(players, 'over');
  await click(second, 'shop');
  await host.waitForFunction(() => __PC.NET.otherShopping);
  await click(fourth, 'cont');
  await host.waitForFunction(() => __PC.NET.next?.payer === 3);
  assert.equal(await host.evaluate(() => __PC.G.ph), 'over');
  await click(second, 'shop-back');
  await phase(players, 'play');
  await protect(players);
  const balances = await Promise.all(players.map(p => p.evaluate(() => PCArcade.read()[0].balance)));
  assert.deepEqual(balances, [1, 2, 3, 5]);
  console.log('✓ la continuación espera a toda la sala y solo paga P4');

  await fall(players);
  await phase(players, 'over');
  await click(third, 'change-world');
  await phase(players, 'lobby');
  await host.click('#mv');
  await host.click('#go');
  await phase(players, 'play');
  await protect(players);
  await host.evaluate(() => { __PC.G.sc = [0, 0, 1, 3]; });
  await fall(players);
  await phase(players, 'over');
  for (const p of players) assert.match(await p.innerText('#ov h2'), /Gana P4/);

  await click(second, 'change-world');
  await phase(players, 'lobby');
  await click(host, 'hworld-ascensor');
  await host.click('#mv');
  await host.click('#go');
  await phase(players, 'play');
  await protect(players);
  await host.evaluate(() => {
    const { TW, B } = __PC;
    TW.s.carrots.push({ id: TW.s.nextId++, x: B[3].x, y: 146 });
  });
  await Promise.all(players.map(p => p.waitForFunction(() => __PC.G.sc[3] === 1)));
  await host.evaluate(() => { __PC.G.fl = [0, 1, 2, 2]; });
  await Promise.all(players.map(p => p.waitForFunction(() => __PC.G.fl.join() === '0,1,2,2')));
  await fall(players);
  await phase(players, 'over');
  for (const p of players) {
    assert.match(await p.innerText('#ov h2'), /Gana P4/);
    assert.match(await p.innerText('#ov'), /desempata por zanahorias/);
  }
  console.log('✓ El Ascensor sincroniza las cuatro alturas y desempata con la zanahoria de P4');

  await click(second, 'again');
  await phase(players, 'play');
  await protect(players);
  await second.close();
  const remaining = [host,third,fourth];
  await Promise.all(remaining.map(p => p.waitForFunction(() => __PC.B[1].gone)));
  await fall(remaining);
  await phase(remaining, 'over');
  await click(fourth, 'again');
  await phase(remaining, 'play');
  for (const p of remaining) {
    assert.deepEqual(await p.evaluate(() => __PC.B.filter(b => b.act).map(b => b.i)), [0,2,3]);
  }
  console.log('✓ versus, desconexión y revancha con tres jugadores sin intercambiar puestos');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}

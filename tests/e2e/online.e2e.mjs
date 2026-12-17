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
  let delayed = null, guestSocket;
  await B.routeWebSocket('**/ws', socket => {
    guestSocket = socket;
    socket.connectToServer().onMessage(message => {
      if (delayed) delayed.push(message);
      else socket.send(message);
    });
  });
  const errors = [];
  for (const [p, n] of [[A, 'A'], [B, 'B']]) p.on('pageerror', e => errors.push(n + ': ' + e.message));
  for (const [page, equipped] of [[A, 1], [B, 11]]) {
    await page.addInitScript(id => {
      if (!localStorage.getItem('pc-bank')) localStorage.setItem('pc-bank', '300');
      if (!localStorage.getItem('pc-arcade-profiles')) {
        localStorage.setItem('pc-arcade-profiles', JSON.stringify([{balance:0, owned:[id], equipped:id}]));
      }
    }, equipped);
  }
  await Promise.all([A.goto(url), B.goto(url)]);
  await Promise.all([A.click('[data-a=arcade]'), B.click('[data-a=arcade]')]);

  await A.click('[data-a=online]'); await A.fill('#nm', 'Alejandro'); await A.click('[data-a=create]');
  await A.waitForSelector('.code');
  const code = (await A.innerText('.code')).trim();
  assert.match(code, /^[A-Z]{4}$/); step('sala creada ' + code);

  await B.click('[data-a=online]'); await B.fill('#nm', 'Paula'); await B.fill('#code', code); await B.click('[data-a=join]');
  await A.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 5000 });
  assert.match(await A.innerText('#pls'), /Paula/);
  await B.waitForFunction(() => /Alejandro/.test(document.querySelector('#ws')?.textContent || ''), null, { timeout: 5000 });
  step('los dos están en la sala');

  await A.click('[data-a=hworld-luna]');
  await B.waitForFunction(() => window.__PC.world === 'luna' && /Luna/.test(document.querySelector('#ws')?.textContent || ''), null, { timeout: 5000 });
  assert.equal(await B.evaluate(() => localStorage.getItem('pc-world')), null);
  step('el invitado ve el mundo que elige el anfitrión (Luna)');
  await A.click('[data-a=hworld-bosque]');
  await B.waitForFunction(() => window.__PC.world === 'bosque', null, { timeout: 5000 });

  await A.click('#go');
  await B.waitForFunction(() => window.__PC.G.ph === 'play', null, { timeout: 5000 });
  step('la partida empieza en los dos');
  for (const page of [A, B]) {
    await page.waitForFunction(() => window.__PC.B.map(b => b.skin).join(',') === '1,19');
  }
  step('cada navegador ve la skin del otro, incluida la sustituta de la antigua 11');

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
  const bankOf = p => p.evaluate(() => window.__PC.BANK);
  const balanceOf = p => p.evaluate(() => window.PCArcade.read()[0].balance);
  const sameBank = async () => { await sleep(400); const a = await bankOf(A), b = await bankOf(B); assert.equal(a, b, 'el banco no coincide'); return a; };
  await A.evaluate(() => { const P = window.__PC; P.G.sc[0] = 150; P.G.sc[1] = 120; });
  let bank = await sameBank();
  assert.equal(bank, 300, 'Arcade no acredita zanahorias al banco común');
  assert.deepEqual(await Promise.all([balanceOf(A),balanceOf(B)]), [0,0]);
  const bothDie = async () => {
    await A.evaluate(() => { const P = window.__PC; P.B[0].inv = 0; P.die(P.B[0]); });
    await B.evaluate(() => { const P = window.__PC; P.B[1].inv = 0; P.die(P.B[1]); });
    await A.waitForFunction(() => window.__PC.G.ph === 'over', null, { timeout: 5000 });
    await B.waitForFunction(() => window.__PC.G.ph === 'over', null, { timeout: 5000 });
  };
  const protect = async () => { await A.evaluate(() => { window.__PC.B[0].inv = 999; }); await B.evaluate(() => { window.__PC.B[1].inv = 999; }); await sleep(3500); };
  await bothDie(); step('fin de partida en los dos');
  const scores = await A.evaluate(() => window.__PC.G.sc.slice());
  await A.waitForFunction(score => window.PCArcade.read()[0].balance === score, scores[0]);
  await B.waitForFunction(score => window.PCArcade.read()[0].balance === score, scores[1]);
  step('cada jugador cobra solamente su puntuación al terminar');
  assert.match(await B.innerText('[data-a=cont]'), /25/);
  await A.click('[data-a=shop]');
  await B.waitForFunction(() => /tienda/.test(document.querySelector('#round-status')?.textContent));
  await B.click('[data-a=cont]');
  await A.waitForFunction(() => window.__PC.NET.next?.action === 'cont');
  assert.equal(await A.locator('.arcade-shop').isVisible(), true, 'la continuación espera a que se cierre la tienda');
  await A.click('[data-a=shop-back]');
  await A.waitForFunction(() => window.__PC.G.ph === 'play', null, { timeout: 5000 });
  await B.waitForFunction(() => window.__PC.B[1].mode === 0 && window.__PC.G.ph === 'play', null, { timeout: 5000 });
  await B.waitForFunction(v => window.PCArcade.read()[0].balance === v, scores[1] - 25);
  assert.equal(await sameBank(), bank, 'pagar con la cartera no toca el banco común');
  assert.equal(await balanceOf(A), scores[0], 'el anfitrión no paga lo que paga el invitado');
  const scA = await A.evaluate(() => window.__PC.G.sc.slice());
  assert.ok(scA[0] >= 150 && scA[1] >= 120, 'puntuación ' + scA); step('el invitado paga 25 de su cartera y la partida sigue con la misma puntuación');
  await sleep(3500); // invulnerable after continuing
  assert.equal(await A.evaluate(() => window.__PC.G.ph), 'play'); step('nadie vuelve a morir nada más seguir');
  await bothDie();
  const s2 = await A.evaluate(() => window.__PC.G.sc.slice());
  await A.waitForFunction(v => window.PCArcade.read()[0].balance === v, s2[0]);
  await B.waitForFunction(v => window.PCArcade.read()[0].balance === v, s2[1] - 25);
  step('la continuación solo acredita las zanahorias nuevas');
  assert.match(await A.innerText('[data-a=cont]'), /50/);
  await A.click('[data-a=cont]');
  await B.waitForFunction(() => window.__PC.G.ph === 'play' && window.__PC.B[1].mode === 0, null, { timeout: 5000 });
  await A.waitForFunction(v => window.PCArcade.read()[0].balance === v, s2[0] - 50);
  assert.equal(await sameBank(), bank); step('la segunda cuesta 50 y la paga el anfitrión de su cartera');
  await protect();
  await bothDie();
  const guestWallet = await balanceOf(B);
  assert.ok(guestWallet < 100, 'la cartera del invitado no llega a 100');
  assert.match(await B.innerText('[data-a=cont]'), /100 zanahorias · banco común/);
  await B.click('[data-a=cont]');
  await A.waitForFunction(() => window.__PC.G.ph === 'play', null, { timeout: 5000 });
  assert.equal(await sameBank(), bank - 100); bank -= 100;
  assert.equal(await balanceOf(B), guestWallet); step('la tercera cuesta 100: sin bastante en la cartera se paga con el banco común');
  await protect();
  await bothDie();
  await A.click('[data-a=cont]');
  await A.waitForFunction(() => window.__PC.G.ph === 'play', null, { timeout: 5000 });
  assert.equal(await sameBank(), bank - 150); bank -= 150; step('la cuarta cuesta 150');
  await protect();
  await bothDie();
  assert.equal(await A.isDisabled('[data-a=cont]'), true);
  assert.equal(await B.isDisabled('[data-a=cont]'), true);
  assert.match(await A.innerText('#cont-note'), /faltan/); step('sin zanahorias suficientes no se puede seguir');
  await Promise.all([A.click('[data-a=shop]'), B.click('[data-a=shop]')]);
  for (const p of [A,B]) {
    assert.equal(await p.locator('[data-a=profile-1]').count(), 0, 'online solo presenta el perfil del jugador local');
    await p.locator('.shop-collection summary').click();
    await p.click('[data-a=equip-0]');
    await p.waitForFunction(() => PCArcade.read()[0].equipped === 0);
  }
  await A.waitForFunction(() => window.__PC.NET.otherShopping === true);
  await A.click('[data-a=again]');
  await B.waitForFunction(() => window.__PC.NET.nextAction === 'again');
  assert.equal(await A.evaluate(() => window.__PC.G.ph), 'over');
  assert.equal(await B.locator('.arcade-shop').isVisible(), true);
  await B.click('[data-a=shop-back]');
  for (const p of [A,B]) {
    await p.waitForFunction(() => window.__PC.G.ph === 'play' && window.__PC.B.every(b => b.skin === 0));
    assert.equal(await p.evaluate(() => window.__PC.NET.code), code);
  }
  step('los dos pasan por la tienda y vuelven a jugar con sus skins en la misma sala');

  await bothDie();
  await B.click('[data-a=shop]');
  await B.click('[data-a=again]');
  await Promise.all([A, B].map(page => page.waitForFunction(() => window.__PC.G.ph === 'play', null, { timeout: 5000 })));
  step('revancha pedida por el invitado desde la tienda');

  const sameRoom = async () => {
    for (const page of [A, B]) assert.equal(await page.evaluate(() => window.__PC.NET.code), code);
  };
  const checkSpawns = async kinds => {
    const spawns = page => page.evaluate(kinds => window.__PC.G.hz
      .filter(h => kinds.includes(h.k)).map(({ k, a, b, c, d }) => [k, a, b, c, d]), kinds);
    assert.deepEqual(await spawns(B), await spawns(A));
    const alternatives = await A.evaluate(kinds => {
      const { G, addHz } = window.__PC;
      const originalHazards = G.hz, originalId = G.id, originalRandom = Math.random;
      try {
        return kinds.map(k => [0, .999].map(sample => {
          G.hz = [];
          Math.random = () => sample;
          addHz(k);
          const { a, b, c, d } = G.hz[0];
          return [a, b, c, d];
        }));
      } finally {
        G.hz = originalHazards;
        G.id = originalId;
        Math.random = originalRandom;
      }
    }, kinds);
    alternatives.forEach(([first, last], i) => assert.notDeepEqual(first, last, `el tipo ${kinds[i]} cambia su aparición`));
  };

  await bothDie();
  await B.click('[data-a=change-world]');
  await A.waitForSelector('[data-a=hworld-nieve]');
  await B.waitForSelector('#ws');
  await sameRoom();
  assert.equal(await A.locator('.code').innerText(), code);
  assert.match(await B.locator('#ov h2').innerText(), new RegExp(code));
  assert.match(await A.locator('#pls').innerText(), /Paula/);
  assert.equal(await A.locator('[data-a=hworld-bosque]').getAttribute('aria-pressed'), 'true');
  await A.click('[data-a=hworld-nieve]');
  await B.waitForFunction(() => window.__PC.world === 'nieve' && /Nieve/.test(document.querySelector('#ws')?.textContent || ''));
  await A.click('#go');
  await B.waitForFunction(() => window.__PC.G.ph === 'play');
  for (const page of [A, B]) {
    const next = await page.evaluate(() => ({ world: window.__PC.world, scores: window.__PC.G.sc }));
    assert.deepEqual(next, { world: 'nieve', scores: [0, 0] });
  }
  await sameRoom();
  step('el invitado pide otro mapa y los dos juegan en Nieve con el mismo código');

  await B.evaluate(() => { window.__PC.B[1].inv = 999; });
  await A.evaluate(() => {
    const { G, B } = window.__PC;
    B[0].inv = 999;
    G.sc[0] = 132;
  });
  const snowOrder = [7, 8, 14, 7, 15, 8, 14, 7, 16, 14, 7, 15, 16];
  await B.waitForFunction(count => window.__PC.G.hz.filter(h => h.k !== 0).length === count, snowOrder.length);
  await checkSpawns([14, 15, 16]);
  for (const page of [A, B]) {
    const result = await page.evaluate(() => {
      const { G, hzPos, hits } = window.__PC;
      const at = (h, phase) => hzPos(h, h.t0 + 1 + phase);
      const [fissure, frost, avalanche] = [14, 15, 16].map(k => G.hz.find(h => h.k === k));
      const first = fissure.a - fissure.d * 18;
      const wave = at(frost, 1.46), slide = at(avalanche, 1.7);
      return {
        order: G.hz.filter(h => h.k !== 0).map(h => h.k),
        fissureWarns: at(fissure, .3).cracks.includes(first) && !at(fissure, .3).rects.length,
        fissureSpreads: hits({x:first,y:152}, fissure, at(fissure, .9)) && hits({x:fissure.a,y:152}, fissure, at(fissure, 1.3)),
        jumpOverFissure: !hits({x:first,y:136}, fissure, at(fissure, .9)),
        frostWarns: at(frost, .5).ch && !at(frost, .5).rects.length,
        onlyTheFrostEdgeHits: hits({x:frost.a-24,y:frost.b+5}, frost, wave) && !hits({x:frost.a,y:frost.b+5}, frost, wave),
        avalancheWarns: at(avalanche, .7).ch && !at(avalanche, .7).rects.length,
        avalancheMovesDownhill: slide.y > at(avalanche, 1.3).y && (slide.x - at(avalanche, 1.3).x)*avalanche.d > 0,
        avalancheHitsAndDissolves: hits({x:slide.x,y:slide.y+5}, avalanche, slide) && !at(avalanche, 2.45).rects.length,
      };
    });
    const { order, ...mechanics } = result;
    assert.deepEqual(order, snowOrder);
    for (const [name, passed] of Object.entries(mechanics)) assert.equal(passed, true, name);
  }
  await B.waitForFunction(() => window.__PC.G.gt - window.__PC.G.hz.find(h => h.k === 16).t0 > 3.3);
  step('los tres obstáculos de Nieve avisan, chocan y se sincronizan en ambos navegadores');

  await bothDie();
  await B.click('[data-a=shop]');
  await A.waitForFunction(() => window.__PC.NET.otherShopping === true);
  await A.click('[data-a=change-world]');
  await B.waitForFunction(() => window.__PC.NET.nextAction === 'lobby');
  assert.equal(await A.evaluate(() => window.__PC.G.ph), 'over');
  assert.equal(await B.locator('.arcade-shop').isVisible(), true);
  await B.click('[data-a=shop-back]');
  await A.waitForSelector('[data-a=hworld-fabrica]');
  await A.click('[data-a=hworld-fabrica]');
  await B.waitForFunction(() => window.__PC.G.ph === 'lobby' && window.__PC.world === 'fabrica');
  await A.click('#go');
  await B.waitForFunction(() => window.__PC.G.ph === 'play');
  await sameRoom();
  assert.deepEqual(await Promise.all([bankOf(A), bankOf(B)]), [bank, bank]);
  step('el anfitrión cambia a Fábrica tras salir de la tienda, sin gastar ni cambiar de sala');

  await B.waitForFunction(() => window.__PC.G.gt > 0.3);
  delayed = [];
  const before = await B.evaluate(() => ({ time: window.__PC.G.gt, x: window.__PC.B[1].x }));
  await B.keyboard.down('ArrowLeft');
  await sleep(420);
  await B.keyboard.up('ArrowLeft');
  const stalled = await B.evaluate(() => ({ time: window.__PC.G.gt, x: window.__PC.B[1].x }));
  assert.ok(delayed.length >= 5, 'la prueba debe retener las actualizaciones del anfitrión');
  assert.ok(stalled.time - before.time < 0.22, 'el reloj del invitado se adelanta sin noticias del anfitrión');
  assert.ok(before.x - stalled.x > 20, 'el conejo local debe responder durante el retraso');
  for (const message of delayed) guestSocket.send(message);
  delayed = null;
  await B.waitForFunction(time => window.__PC.G.gt > time + 0.15, stalled.time);
  const clockGap = await A.evaluate(() => window.__PC.G.gt) - await B.evaluate(() => window.__PC.G.gt);
  assert.ok(Math.abs(clockGap) < 0.3, `el reloj debe recuperarse al recibir actualizaciones (${clockGap})`);
  step('un retraso de red no adelanta el reloj ni bloquea los controles locales');

  await B.evaluate(() => { window.__PC.B[1].inv = 999; });
  await A.evaluate(() => {
    const { G, B } = window.__PC;
    B[0].inv = 999;
    G.sc[0] = 146;
  });
  await B.waitForFunction(() => window.__PC.G.hz.filter(h => h.k !== 0).length === 14);
  await checkSpawns([11, 12, 13]);
  const expected = [5, 6, 11, 5, 12, 6, 5, 13, 11, 5, 12, 6, 5, 13];
  for (const page of [A, B]) {
    const result = await page.evaluate(() => {
      const { G, hzPos, hits } = window.__PC;
      const at = (h, phase) => hzPos(h, h.t0 + 1 + phase);
      const [vent, belt, gripper] = [11, 12, 13].map(k => G.hz.find(h => h.k === k));
      const [steam, charge, sweep] = [at(vent, 1.1), at(belt, 1.1), at(gripper, 1.6)];
      return {
        order: G.hz.filter(h => h.k !== 0).map(h => h.k),
        announcesBeforeDamage: [vent, belt, gripper].every(h => at(h, .4).ch && !at(h, .4).rects.length),
        steamHitsAboveFloor: hits({ x: vent.a, y: 120 }, vent, steam),
        stepAwayFromSteam: !hits({ x: vent.a + 15, y: 120 }, vent, steam),
        beltHitsOnSurface: hits({ x: belt.a, y: belt.b }, belt, charge),
        jumpOverBelt: !hits({ x: belt.a, y: belt.b - 12 }, belt, charge),
        clawSweeps: Math.abs(sweep.x - at(gripper, 2.2).x) > 20,
        clawHitsDuringSweep: hits({ x: sweep.x, y: sweep.y + 5 }, gripper, sweep),
        safeAfterClawRetracts: !at(gripper, 3.2).rects.length,
      };
    });
    const { order, ...mechanics } = result;
    assert.deepEqual(order, expected);
    for (const [name, passed] of Object.entries(mechanics)) assert.equal(passed, true, name);
  }
  await B.waitForFunction(() => window.__PC.G.gt - window.__PC.G.hz.find(h => h.k === 13).t0 > 3.3);
  step('los obstáculos exclusivos de Fábrica avisan, chocan y se sincronizan en ambos navegadores');

  await bothDie();
  await A.click('[data-a=change-world]');
  await A.click('[data-a=hworld-luna]');
  await B.waitForFunction(() => window.__PC.G.ph === 'lobby' && window.__PC.world === 'luna');
  await A.click('#go');
  await B.waitForFunction(() => window.__PC.G.ph === 'play');
  await B.evaluate(() => { window.__PC.B[1].inv = 999; });
  await A.evaluate(() => {
    const { G, B } = window.__PC;
    B[0].inv = 999;
    G.sc[0] = 14;
  });
  await A.waitForFunction(() => {
    const { G, hzPos } = window.__PC;
    const well = G.hz.find(h => h.k === 17);
    return well && hzPos(well, G.gt).pull === 1;
  });
  await A.evaluate(() => {
    const { G, B } = window.__PC;
    const well = G.hz.find(h => h.k === 17);
    Object.assign(B[0], { x: well.a + 24, y: well.b + 6, vx: 0, vy: 0, on: 0 });
  });
  await A.waitForFunction(() => {
    const { G, B } = window.__PC;
    return B[0].x < G.hz.find(h => h.k === 17).a + 20;
  }, null, { timeout: 2500 });
  await A.evaluate(() => { window.__PC.G.sc[0] = 122; });
  const lunarOrder = [10, 17, 10, 18, 17, 10, 19, 17, 10, 18, 17, 19];
  await B.waitForFunction(count => window.__PC.G.hz.filter(h => h.k !== 9).length === count, lunarOrder.length);
  await checkSpawns([10, 17, 18, 19]);
  for (const page of [A, B]) {
    const result = await page.evaluate(() => {
      const { G, hzPos, hits } = window.__PC;
      const at = (h, phase) => hzPos(h, h.t0 + 1 + phase);
      const [well, gate, probe] = [17, 18, 19].map(k => G.hz.find(h => h.k === k));
      const tunnel = at(gate, 2.4), pulse = at(probe, 1.1);
      return {
        order: G.hz.filter(h => h.k !== 9).map(h => h.k),
        allWarnBeforeImpact: [well, gate, probe].every(h => at(h, .5).ch && !hits({x:at(h,.5).x,y:at(h,.5).y+5}, h, at(h,.5))),
        wellPullsAndHasCore: at(well, 1.6).pull === 1 && hits({x:well.a,y:well.b+5}, well, at(well, 1.6)),
        gateMovesWithSafeGap: (tunnel.x - at(gate, 1.8).x)*gate.d > 0 && !hits({x:tunnel.x,y:gate.b+5}, gate, tunnel),
        gateHitsOutsideGap: hits({x:tunnel.x,y:gate.b-25}, gate, tunnel) && hits({x:tunnel.x,y:152}, gate, tunnel),
        probeHitsAndDisappears: hits({x:pulse.x,y:pulse.y+5}, probe, pulse) && !at(probe, 1.7).c.length,
        probeTelegraphsNextStop: at(probe, 2.8).x !== pulse.x && at(probe, 2.8).ch,
      };
    });
    const { order, ...mechanics } = result;
    assert.deepEqual(order, lunarOrder);
    for (const [name, passed] of Object.entries(mechanics)) assert.equal(passed, true, name);
  }
  await B.waitForFunction(() => window.__PC.G.gt - window.__PC.G.hz.find(h => h.k === 18).t0 > 3.3);
  step('los tres obstáculos de Luna avisan y funcionan en los dos navegadores');

  const laserIds = await A.evaluate(() => {
    const { G, addHz } = window.__PC, random = Math.random;
    try {
      return [0, .999].map(sample => {
        Math.random = () => sample;
        addHz(10);
        return G.hz.at(-1).id;
      });
    } finally {
      Math.random = random;
    }
  });
  await B.waitForFunction(ids => ids.every(id => window.__PC.G.hz.some(h => h.id === id)), laserIds);
  for (const page of [A, B]) {
    const layouts = await page.evaluate(ids => {
      const { G, hzPos, hits } = window.__PC;
      return ids.map(id => {
        const laser = G.hz.find(h => h.id === id);
        const { a, b, c, t0 } = laser;
        const warning = hzPos(laser, t0 + 1 + c - 1.5);
        const fire = hzPos(laser, t0 + 1 + c - .6);
        const onBeam = b ? { x: a, y: 120 } : { x: 160, y: a + 5 };
        const offBeam = b ? { x: a + 12, y: 120 } : { x: 160, y: a - 12 };
        return [b, warning.ch && !hits(onBeam, laser, warning),
          hits(onBeam, laser, fire), !hits(offBeam, laser, fire)];
      });
    }, laserIds);
    assert.deepEqual(layouts, [[0, true, true, true], [1, true, true, true]]);
    const gates = await page.evaluate(() => window.__PC.G.hz.filter(h => h.k === 18).map(h => [h.d, h.b]));
    assert.equal(gates.length, 2);
    assert.notEqual(gates[0][0], gates[1][0]);
    assert.notEqual(gates[0][1], gates[1][1]);
  }
  step('los láseres avisan y golpean en ambos ejes, y las compuertas varían el lado y el hueco');

  await bothDie();
  await A.click('[data-a=change-world]');
  await A.click('[data-a=shelf-1]');
  await A.click('[data-a=hworld-volcan]');
  await B.waitForFunction(() => window.__PC.G.ph === 'lobby' && window.__PC.world === 'volcan');
  await A.click('#go');
  await B.waitForFunction(() => window.__PC.G.ph === 'play');
  await B.evaluate(() => { window.__PC.B[1].inv = 999; });
  await A.evaluate(() => { const { G, B } = window.__PC; B[0].inv = 999; G.sc[0] = 60; });
  const volcanoOrder = [21, 22, 23, 21, 22, 23];
  await B.waitForFunction(n => window.__PC.G.hz.filter(h => h.k !== 20).length === n, volcanoOrder.length);
  await B.waitForFunction(() => window.__PC.G.hz.some(h => h.k === 20), null, { timeout: 8000 });
  const islandView = page => page.evaluate(() => {
    const { G, hzPos } = window.__PC;
    return G.hz.filter(h => h.k !== 20).map(h => [h.k, JSON.stringify(hzPos(h, h.t0 + 3.7))]);
  });
  const hostIsland = await islandView(A);
  assert.deepEqual(hostIsland.map(([k]) => k), volcanoOrder);
  assert.deepEqual(await islandView(B), hostIsland);
  step('las islas: el invitado recibe los obstáculos propios del Volcán y los ve en el mismo sitio');

  await bothDie();
  await A.click('[data-a=change-world]');
  await A.click('[data-a=shelf-2]');
  await A.click('[data-a=hworld-cielo]');
  await B.waitForFunction(() => __PC.G.ph === 'lobby' && __PC.world === 'cielo');
  await A.click('#go');
  await B.waitForFunction(() => __PC.G.ph === 'play');
  await B.evaluate(() => {
    const p = PCIslands.list[9].pl[8];
    Object.assign(__PC.B[1], { x: p.x + p.w / 2, y: p.y, vy: 0, inv: 99 });
  });
  await A.waitForFunction(() => __PC.B[1].pr?.b?.[10]?.[1] >= 0);
  const contact = await A.evaluate(() => __PC.B[1].pr.b[10][1]);
  await B.waitForFunction(t => __PC.B[0].pr?.b?.[10]?.[1] === t, contact);
  await B.waitForFunction(() => __PC.B[1].y > 56);
  step('Cielo comparte la pisada del invitado y la nube cede bajo sus pies');

  await B.close();
  await A.waitForFunction(() => /se ha ido/.test(document.querySelector('#toast').textContent), null, { timeout: 8000 });
  step('el anfitrión detecta que el invitado se va');
  assert.deepEqual(errors, [], 'errores en la página');
  console.log('\nE2E OK');
} finally {
  await browser.close();
  server.close();
}

// Desde la raíz, node tools/story-pair.mjs [1-1 1-2 …]
// Dos clientes y un relé WebSocket. La única entrada a la simulación son
// eventos de teclado. Se sincroniza el reloj con cada entrega de la red.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { createServer } = require('../server/server.js');
const { levels, routes, replay } = require('./story-replay.cjs');
const { pack } = require('../public/js/story-net.js');
const ids = process.argv.slice(2);
const selection = ids.length ? ids.map((id) => levels.find((l) => l.id === id)) : levels;
assert.ok(selection.length && !selection.includes(undefined), 'Revisa los identificadores de nivel');

// Tomar todas las grabaciones junto a su plano, antes de abrir Chromium.
const tests = selection.map((level) => ({ level, route: routes(level).pair }));
if (process.env.STORY_SHARED_SEED === '1') {
  const level = levels[0];
  const route = structuredClone(routes(level).seed);
  // En pareja el radio de reunión es mayor. Cortar justo al primer rescate.
  const steps = replay(level, route, 2).elapsed;
  route.at(-1)[0] -= route.reduce((n, row) => n + row[0], 0) - steps;
  if (!route.at(-1)[0]) route.pop();
  tests.unshift({ level, route });
}
const errors = [];
const act = (page, id) => page.locator('[data-a="story-' + id + '"]').click({ timeout: 15000 });

async function client(browser, url, host) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('websocket', (ws) => {
    ws.on('framereceived', ({ payload }) => {
      const m = JSON.parse(payload);
      if (m.t === 'error') errors.push(m.message);
    });
  });
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.addInitScript(
    ({ completed, seeds }) => {
      if (seeds.length) localStorage.setItem('pc-story-reparto-v2', JSON.stringify({ version: 2, seeds }));
      localStorage.setItem('pc-bank', completed.length ? '12' : '13');
      localStorage.setItem('pc-pend', completed.length ? '2' : '3');
      localStorage.setItem('pc-story-forest', JSON.stringify({ intro: true, completed, seeds: [] }));
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (fn) => {
        if (fn.name !== 'frame') return raf(fn);
        window.nextFrame = fn;
        return 0;
      };
    },
    {
      completed: host ? levels.slice(0, 7).map((l) => l.id) : [],
      seeds: host && process.env.STORY_SHARED_SEED === '1' ? levels.slice(1).map((l) => l.id) : [],
    },
  );
  await page.goto(url);
  await page.evaluate(async () => {
    const transport = await PCNet.getRoom();
    if (PCNet.kind() !== 'ws') throw new Error('Falta el relé WebSocket');
    const join = transport.join.bind(transport);
    transport.join = async (...args) => {
      const named = await join(...args);
      // Se observa la API pública del transporte, sin interceptar ni
      // modificar ninguna muestra, ni cambiar la frecuencia de envío.
      window.presence = (mine) => named.peers().find((p) => p.sameTab === mine)?.presence.story;
      return named;
    };
    let keys = 0,
      step = 0;
    const start = performance.now();
    window.advance = async ({ steps, mask, serial }) => {
      const limit = performance.now() + 10000;
      while (serial && !(presence(false)?.serial >= serial)) {
        if (performance.now() > limit) throw new Error('No ha llegado la presencia ' + serial);
        await new Promise((resolve) => setTimeout(resolve, 2));
      }
      const codes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
      for (let k = 0; k < 4; k++)
        if ((keys ^ mask) & (1 << k)) {
          window.dispatchEvent(
            new KeyboardEvent(mask & (1 << k) ? 'keydown' : 'keyup', { code: codes[k], cancelable: true }),
          );
        }
      keys = mask;
      step += steps;
      window.nextFrame(start + (step * 1000) / 60);
      const s = window.__PC.story;
      return { serial: presence(true)?.serial || 0, id: s?.level.id, world: s ? PCStoryNet.pack(s) : null };
    };
  });
  await act(page, 'open');
  await act(page, 'online');
  return page;
}

async function play(host, guest) {
  await act(host, 'create');
  const code = await host.locator('.story-map-header b').innerText({ timeout: 15000 });
  await guest.fill('#story-code', code);
  await act(guest, 'join');
  await guest.waitForFunction(() => !!window.presence);
  let h = 0,
    g = 0;
  const next = new Map();
  // Cada llamada avanza un solo dibujo. El límite de 60 dibujos por
  // segundo real en cada lado deja margen bajo los 80 mensajes/s del relé.
  async function advance(page, steps = 2, mask = 0) {
    const owner = page === host;
    const wait = (next.get(page) || 0) - performance.now();
    if (wait > 0) await delay(Math.ceil(wait));
    next.set(page, performance.now() + 17);
    const result = await page.evaluate((args) => window.advance(args), { steps, mask, serial: owner ? g : h });
    if (owner) h = result.serial;
    else g = result.serial;
    assert.deepEqual(errors, []);
    return result;
  }

  for (let i = 0; i < 5; i++) {
    await advance(host);
    await advance(guest);
  }
  let balance = 15;
  for (const { level, route } of tests) {
    // Dejar listo el intervalo del primer envío del anfitrión mientras
    // se ve el mapa. Ambos reciben el nuevo intento en el paso cero.
    for (let i = 0; i < 3; i++) {
      await advance(host);
      await advance(guest);
    }
    await act(host, level.id);
    if (level.boss) await act(host, 'skip');
    const initial = await advance(host, 0);
    const start = await advance(guest);
    assert.equal(start.id, level.id);
    for (const page of [host, guest]) assert.equal(await page.evaluate(() => __PC.BANK), balance);
    assert.equal(start.world[1], 0);
    assert.deepEqual(start.world, initial.world);
    const expected = [initial.world];
    const end = replay(level, route, 2, (s) => expected.push(pack(s)));
    assert.ok(end.done && !end.deaths);
    const first = h,
      controls = g;
    let elapsed = 0;
    for (const [duration, a, b = a] of route) {
      // La función frame subdivide en pasos de 1/60 s. Solo se agrupan
      // intervalos de hasta 150 ms sin un solo cambio de teclas.
      for (let left = duration; left > 0; left -= 9) {
        const n = Math.min(9, left);
        const remote = await advance(guest, n, b);
        const local = await advance(host, n, a);
        elapsed += n;
        assert.deepEqual(local.world, expected[elapsed], level.id + ' · anfitrión en ' + elapsed);
        const tick = remote.world[1];
        assert.ok(tick >= elapsed - n - 1 && tick <= elapsed - n, level.id + ' · retraso del invitado en ' + tick);
        assert.deepEqual(remote.world, expected[tick], level.id + ' · invitado en ' + tick);
      }
    }
    await advance(host);
    const last = await advance(guest);
    assert.deepEqual(last.world, expected.at(-1), level.id + ' · rescate compartido');
    balance += end.carrots;
    assert.equal(end.found, process.env.STORY_SHARED_SEED === '1' && route === tests[0].route);
    if (level.id === '1-5') assert.ok((end.flags & 14) === 14);
    for (const page of [host, guest]) {
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('pc-story-reparto-v2')));
      assert.ok(saved.completed.includes(level.id));
      if (end.found) {
        assert.ok(saved.seeds.includes(level.id));
        assert.equal(saved.seeds.length, page === host ? 9 : 1);
      }
      assert.equal(await page.evaluate(() => __PC.BANK), balance);
      assert.equal(
        await page.evaluate(() => JSON.parse(localStorage.getItem('pc-story-forest')).completed.length),
        page === host ? 7 : 0,
      );
      assert.equal(saved.best[level.id], elapsed);
    }
    assert.deepEqual(errors, []);
    assert.ok(h > first && g > controls);
    console.log(
      '✓',
      level.id,
      elapsed,
      'pasos ·',
      g - controls,
      'envíos del mando y',
      h - first,
      'del mundo por WebSocket',
    );
    if (end.found) {
      // La novena semilla del anfitrión es la primera del invitado.
      const speech = (page) => page.locator('.speech').getAttribute('aria-label');
      const script = await host.evaluate(() => [...PCStoryDialogue.rescues['1-1'], ...PCStoryDialogue.bonus]);
      for (const [, line] of script) {
        for (let i = 0; i < 2; ++i) {
          await advance(host);
          await advance(guest);
        }
        assert.equal(await speech(host), line);
        assert.equal(await speech(guest), line);
        if (line !== script.at(-1)[1]) {
          await act(host, 'page');
          if ((await speech(host)) === line) await act(host, 'page');
        }
      }
    }
    await act(host, 'results');
    await act(host, 'map');
  }
}

const server = createServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  const url = 'http://127.0.0.1:' + server.address().port + '/?debug=1&net=ws';
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const pages = await Promise.all([client(browser, url, true), client(browser, url, false)]);
  await play(...pages);
} finally {
  await browser?.close();
  server.close();
}

// Desde la raíz, node tools/story-browser.mjs [1-1 1-2 …]
// Tres partidas por plano, cada una desde su botón. El único reloj controlado
// es el del bucle de dibujo, igual que en fluidez.e2e.mjs. El cliente conserva
// su simulación, colisiones, mandos, persistencia, sonido y animaciones.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { createServer } = require('../server/server.js');
const { levels, routes, replay, frames } = require('./story-replay.cjs');
const output = process.env.STORY_CAPTURES_DIR || 'docs/historia/capturas';
const ids = process.argv.slice(2);
const selection = ids.length ? ids.map((id) => levels.find((l) => l.id === id)) : levels;
if (!selection.length || selection.includes(undefined)) throw new Error('Revisa los identificadores de nivel');
const desktop = { width: 1332, height: 824 };
const mobile = { width: 844, height: 390 };
const cases = [
  { name: 'direct', viewport: desktop },
  { name: 'seed', viewport: mobile, hasTouch: true, isMobile: true },
  { name: 'pair', viewport: desktop },
];

// Elegimos el momento de la foto, nunca la posición de un personaje.
const shots = {
  '1-1': 81,
  '1-2': 718,
  '1-3': 296,
  '1-4': 262,
  '1-5': 41,
  '1-6': 376,
  '1-7': 398,
  '1-S': 854,
};
function plan(level, name) {
  // En el móvil también separamos la pareja. J1 sigue su ruta hasta
  // el primer buzón. J2 parte más tarde y salta en su propio lado.
  const split = name === 'split';
  const script = split
    ? [...frames(routes(level).direct)].slice(0, 244).map(([m], i) => [1, m, i < 222 ? 0 : i < 232 ? 2 : 6])
    : routes(level)[name];
  const count = split || name === 'pair' ? 2 : 1;
  const photos = new Map(),
    expected = [];
  if (name === 'direct' && !level.boss) photos.set(shots[level.id], level.id);
  const end = replay(level, script, count, (s) => {
    const { tick, boss, players, flags, carrots, found } = s;
    expected.push([flags, carrots, found, ...players.flatMap((b) => [b.x, b.y, b.mode])]);
    if (name === 'seed' && s.events.some((e) => e.kind === 'seed')) photos.set(tick - 10, level.id + '-movil');
    if (name === 'pair' || !boss || boss.start < 0 || boss.defeated) return;
    if (boss.turn === [114, 110, 97][boss.phase] && boss.hits % 2 === 0)
      photos.set(tick, level.id + '-fase-' + (boss.phase + 1) + (name === 'seed' ? '-movil' : ''));
    if (name === 'direct' && boss.lap === 0 && boss.active && boss.turn === 464) photos.set(tick, level.id);
  });
  if (split) {
    const [a, b] = end.players;
    assert.ok(!end.deaths && a.x - b.x > 246 && !b.on);
    return { inputs: [...frames(script)], expected, photos };
  }
  assert.ok(end.done && !end.deaths && end.found === (name === 'seed'));
  assert.ok(photos.size === (name === 'pair' ? 0 : level.boss ? 4 : 1), level.id + ' · faltan fotos');
  return { inputs: [...frames(script)], expected, photos };
}

// Se ejecuta en el navegador. Solo envía eventos a los controles reales.
function prepare({ name, inputs, expected }) {
  const s = window.__PC.story;
  const pads = ['T', 'T2'].map((prefix) =>
    ['L', 'R', 'J', 'D'].map((k) => document.querySelector('[data-k="' + prefix + k + '"]')),
  );
  const keys = [
    ['KeyA', 'KeyD', 'KeyW', 'KeyS'],
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
  ];
  const previous = [0, 0];
  const down = (i, k, pressed) => {
    if (name === 'seed' || name === 'split') {
      const area = pads[i][k].getBoundingClientRect();
      const clientX = area.x + area.width / 2,
        clientY = area.y + area.height / 2;
      if (pressed && document.elementFromPoint(clientX, clientY) !== pads[i][k])
        throw new Error('Botón táctil inaccesible ' + pads[i][k].dataset.k);
      pads[i][k].dispatchEvent(
        new PointerEvent(pressed ? 'pointerdown' : 'pointerup', {
          bubbles: true,
          cancelable: true,
          pointerType: 'touch',
          pointerId: 4 * i + k + 1,
          clientX,
          clientY,
          buttons: pressed ? 1 : 0,
        }),
      );
    } else {
      const code = name === 'direct' ? keys[1][k] : keys[i][k];
      window.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', { code, cancelable: true }));
    }
  };
  function set(input) {
    for (let i = 0; i < s.players.length; i++) {
      for (let k = 0; k < 4; k++) if ((previous[i] ^ input[i]) & (1 << k)) down(i, k, !!(input[i] & (1 << k)));
      previous[i] = input[i];
    }
  }
  let position = 0;
  window.advanceStory = (target) => {
    while (position < target) {
      if (window.__PC.G.ph !== 'play') throw new Error('Partida interrumpida en el paso ' + position);
      set(inputs[position]);
      window.nextFrame(window.startTime + ((position + 1) * 1000) / 60);
      const measured = [s.flags, s.carrots, s.found, ...s.players.flatMap((b) => [b.x, b.y, b.mode])];
      const reference = expected[position];
      if (s.elapsed !== position + 1 || s.deaths || measured.some((x, i) => x !== reference[i]))
        throw new Error(
          s.level.id +
            ' ' +
            name +
            ' · paso ' +
            (position + 1) +
            ' · reloj ' +
            s.elapsed +
            ' · ' +
            JSON.stringify({ measured, reference }),
        );
      position++;
    }
    if (s.done) set([0, 0]);
    return { done: s.done, found: s.found, deaths: s.deaths, elapsed: s.elapsed, phase: s.boss?.phase };
  };
}

async function run(browser, url, level, { name, ...options }) {
  const { inputs, expected, photos } = plan(level, name);
  const errors = [];
  const page = await browser.newPage(options);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  // Las fuentes externas son opcionales. No se intercepta ningún recurso del juego.
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.addInitScript(
    (completed) => {
      localStorage.setItem('pc-story-forest', JSON.stringify({ intro: true, completed, seeds: [] }));
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (fn) => {
        if (fn.name !== 'frame') return raf(fn);
        window.nextFrame = fn;
        return 0;
      };
    },
    levels.slice(0, 7).map((l) => l.id),
  );
  const photo = async (file) => {
    assert.deepEqual(errors, []);
    await page.screenshot({ path: path.join(output, file + '.png') });
  };
  try {
    await page.goto(url);
    const action = (id) => page.locator('[data-a="story-' + id + '"]').click({ timeout: 15000 });
    await action('open');
    const local = name === 'pair' || name === 'split';
    await action(local ? 'local' : 'solo');
    await page.evaluate(() => {
      window.startTime = performance.now();
      window.nextFrame(window.startTime);
    });
    if (level.id === '1-1' && !local) await photo(name === 'seed' ? 'mapa-movil' : 'mapa');
    await action(level.id);
    if (level.boss) await action('skip');
    const start = await page.evaluate(() => ({
      id: window.__PC.story.level.id,
      players: window.__PC.story.players.length,
      elapsed: window.__PC.story.elapsed,
    }));
    assert.deepEqual(start, { id: level.id, players: local ? 2 : 1, elapsed: 0 });
    await page.evaluate(prepare, { name, inputs, expected });
    for (const [step, file] of [...photos].sort(([a], [b]) => a - b)) {
      const frame = await page.evaluate((n) => window.advanceStory(n), step);
      const phase = file.match(/-fase-(\d)/);
      if (phase) assert.equal(frame.phase, +phase[1] - 1);
      await photo(file);
    }
    const last = await page.evaluate((n) => window.advanceStory(n), expected.length);
    if (name === 'split') {
      assert.ok(!last.done && !last.deaths);
      assert.equal(await page.locator('#story-pad.show').count(), 1);
      await photo('pareja-movil');
      console.log('✓ Mandos táctiles separados y partida local en dos vistas');
      return;
    }
    assert.ok(last.done && !last.deaths);
    assert.equal(last.found, name === 'seed');
    assert.equal(last.elapsed, expected.length);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('pc-story-reparto-v2')));
    assert.deepEqual(saved.completed, [level.id]);
    assert.deepEqual(saved.seeds, last.found ? [level.id] : []);
    assert.equal(saved.best[level.id], last.elapsed);
    if (name === 'direct' && ['1-1', '1-8', '1-S'].includes(level.id)) {
      await page.evaluate((step) => {
        for (let i = 1; i <= 180; i++) window.nextFrame(window.startTime + ((step + i) * 1000) / 60);
      }, last.elapsed);
      await photo(level.id + '-rescate');
    }
    assert.deepEqual(errors, []);
    console.log('✓', level.id, name, last.elapsed, 'pasos sin muertes ni divergencias');
  } catch (e) {
    if (errors.length) console.error(errors.slice(0, 3));
    throw e;
  } finally {
    await page.close();
  }
}

await mkdir(output, { recursive: true });
const server = createServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  const url = 'http://127.0.0.1:' + server.address().port + '/?debug=1';
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  for (const level of selection) {
    for (const options of cases) await run(browser, url, level, options);
    if (level.id === '1-1') await run(browser, url, level, { ...cases[1], name: 'split' });
  }
} finally {
  await browser?.close();
  server.close();
}

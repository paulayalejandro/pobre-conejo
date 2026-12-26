import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { createServer } = require('../../server/server.js');
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.log('Playwright no está instalado: npm i -D playwright && npx playwright install chromium');
  process.exit(0);
}

const server = createServer();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/?debug=1`;
let browser;
try {
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const errors = [];
  const newPlayer = async (wallet, options, completed = []) => {
    const page = await browser.newPage(options);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.addInitScript(
      ([bank, pending, completed]) => {
        if (!localStorage.getItem('pc-bank')) {
          localStorage.setItem('pc-bank', bank);
          localStorage.setItem('pc-pend', pending);
          if (completed.length) {
            localStorage.setItem('pc-story-forest', JSON.stringify({ intro: true, completed, seeds: [] }));
          }
        }
      },
      [...wallet, completed],
    );
    await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
    await page.goto(url);
    await page.click('[data-a=story-open]');
    await page.keyboard.press('Escape');
    return page;
  };
  const button = (page, action) => page.click(`[data-a="story-${action}"]`);
  const state = (page) =>
    page.evaluate(() => {
      const { story, BANK } = window.__PC;
      return { players: story.players.map((b) => ({ x: b.x, y: b.y })), time: story.time, bank: BANK };
    });
  const legacy = Array.from({ length: 7 }, (_, i) => '1-' + (i + 1));
  const rescued = (page) =>
    page.waitForFunction(() => __PC.story.players[1].mode === 0 && __PC.story.players[1].inv > 0);
  const fall = async (control, observer) => {
    await control.waitForFunction(() => __PC.story.players[1].on);
    await control.keyboard.down('ArrowRight');
    await observer.waitForFunction(() => __PC.story.players[1].mode === 2);
    await control.keyboard.up('ArrowRight');
    await rescued(observer);
    assert.equal(await observer.evaluate(() => __PC.story.deaths), 0);
  };
  const local = await newPlayer([0, 0], { hasTouch: true }, legacy);
  await button(local, 'local');
  await button(local, '1-6');
  await local.waitForSelector('#story-pad.show');
  const initial = await state(local);
  await local.keyboard.down('KeyD');
  await local.waitForFunction((x) => window.__PC.story.players[0].x > x + 24, initial.players[0].x);
  await local.keyboard.up('KeyD');
  assert.equal((await state(local)).players[1].x, initial.players[1].x);
  const localP2 = initial.players[1];
  await local.keyboard.down('ArrowRight');
  await local.waitForFunction((x) => window.__PC.story.players[1].x > x + 24, localP2.x);
  await local.keyboard.up('ArrowRight');
  await local.locator('[data-k=T2J]').dispatchEvent('pointerdown', { pointerId: 2 });
  await local.waitForFunction((y) => window.__PC.story.players[1].y < y - 10, localP2.y);
  await local.locator('[data-k=T2J]').dispatchEvent('pointerup', { pointerId: 2 });
  await fall(local, local);
  await local.waitForFunction(() => __PC.story.players.every((b) => b.on && !b.inv));
  await local.keyboard.down('KeyD');
  await local.keyboard.down('ArrowRight');
  await local.waitForFunction(() => __PC.story.deaths === 1);
  await local.keyboard.up('KeyD');
  await local.keyboard.up('ArrowRight');
  await local.waitForFunction(() => __PC.story.players.every((b) => !b.mode && b.x < 100));
  await local.keyboard.press('KeyP');
  await local.waitForSelector('[data-a=story-resume]');
  const time = (await state(local)).time;
  await local.waitForTimeout(150);
  assert.equal((await state(local)).time, time);
  await button(local, 'resume');
  await local.keyboard.press('KeyR');
  await local.waitForFunction(() => __PC.story.deaths === 2);
  await local.keyboard.press('Escape');
  await button(local, 'modes');
  await button(local, 'solo');
  await button(local, '1-1');
  assert.equal((await state(local)).players.length, 1);
  await local.close();
  console.log('✓ historia local: teclado independiente, controles táctiles, reinicio de ambos y modo individual');

  const [host, guest] = await Promise.all([newPlayer([12, 2], undefined, legacy), newPlayer([13, 3])]);
  await Promise.all([button(host, 'online'), button(guest, 'online')]);
  await button(host, 'create');
  const code = await host.locator('.story-map-header b').innerText();
  await guest.fill('#story-code', code);
  await guest.press('#story-code', 'Enter');
  await host.waitForFunction(() => document.querySelector('[data-a="story-1-6"]')?.disabled === false);
  await button(host, '1-6');
  await guest.waitForFunction(() => window.__PC.story?.time > 0);
  assert.equal((await state(host)).bank, 15);
  assert.equal((await state(guest)).bank, 15);
  const p2 = (await state(host)).players[1];
  await guest.keyboard.down('ArrowRight');
  await host.waitForFunction((x) => window.__PC.story.players[1].x > x + 35, p2.x);
  await guest.keyboard.up('ArrowRight');
  await guest.keyboard.down('Space');
  await host.waitForFunction((y) => window.__PC.story.players[1].y < y - 20, p2.y);
  await guest.keyboard.up('Space');
  await fall(guest, host);
  await rescued(guest);
  await host.keyboard.press('Escape');
  await button(host, '1-7');
  await guest.waitForFunction(() => window.__PC.story?.level.id === '1-7');
  await guest.close();
  await host.waitForFunction(() =>
    document.querySelector('.story-status')?.textContent.includes('Esperando conexión'),
  );
  const paused = (await state(host)).time;
  await host.waitForTimeout(100);
  assert.equal((await state(host)).time, paused);
  assert.deepEqual(errors, []);
  console.log(
    '✓ historia online: dos navegadores, banco, controles, burbuja, rescate, cambio de nivel y pausa al desconectar',
  );
} finally {
  await browser?.close();
  server.close();
}

// La semilla y las llaves se obtienen jugando los niveles enteros con el relé.
execFileSync(process.execPath, ['tools/story-pair.mjs', '1-5'], {
  env: { ...process.env, STORY_SHARED_SEED: '1' },
  stdio: 'inherit',
});

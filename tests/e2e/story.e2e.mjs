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
  const errors = [];
  const newPlayer = async (wallet, options, completed = []) => {
    const page = await browser.newPage(options);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !m.text().includes('ERR_')) errors.push(m.text()); });
    await page.addInitScript(([bank, pending, completed]) => {
      if (!localStorage.getItem('pc-bank')) {
        localStorage.setItem('pc-bank', bank);
        localStorage.setItem('pc-pend', pending);
        if (completed.length) {
          localStorage.setItem('pc-story-forest', JSON.stringify({ intro: true, completed, seeds: [] }));
        }
      }
    }, [...wallet, completed]);
    await page.goto(url);
    await page.click('[data-a=story-open]');
    await page.keyboard.press('Escape');
    return page;
  };
  const button = (page, action) => page.click(`[data-a="story-${action}"]`);
  const state = page => page.evaluate(() => {
    const { story, BANK } = window.__PC;
    return { players: story.players.map(b => ({ x: b.x, y: b.y })), time: story.time, bank: BANK };
  });
  const putAt = (page, index, marker, offset = 0) => page.evaluate(([i, name, dx]) => {
    const run = window.__PC.story;
    const p = name === 'coin' ? run.coins.find(c => !c.taken && c.y === 208)
      : name === 'spike' ? { x: run.spikes[0].x + 5, y: run.spikes[0].y + 9 } : run[name];
    Object.assign(run.players[i], { x: p.x + dx, y: p.y, vx: 0, vy: 0, on: true });
  }, [index, marker, offset]);

  const local = await newPlayer([0, 0], { hasTouch: true });
  await button(local, 'local');
  await button(local, '1-1');
  await local.waitForSelector('#story-pad.show');
  const initial = await state(local);
  await local.keyboard.down('KeyD');
  await local.waitForFunction(x => window.__PC.story.players[0].x > x + 24, initial.players[0].x);
  await local.keyboard.up('KeyD');
  assert.equal((await state(local)).players[1].x, initial.players[1].x);
  const localP2 = initial.players[1];
  await local.keyboard.down('ArrowRight');
  await local.waitForFunction(x => window.__PC.story.players[1].x > x + 24, localP2.x);
  await local.keyboard.up('ArrowRight');
  await local.locator('[data-k=T2J]').dispatchEvent('pointerdown', { pointerId: 2 });
  await local.waitForFunction(y => window.__PC.story.players[1].y < y - 10, localP2.y);
  await local.locator('[data-k=T2J]').dispatchEvent('pointerup', { pointerId: 2 });
  await putAt(local, 1, 'spike');
  await local.waitForFunction(() => window.__PC.story.players.every(b => b.x < 100));
  await local.keyboard.press('Escape');
  await button(local, 'modes'); await button(local, 'solo'); await button(local, '1-1');
  assert.equal((await state(local)).players.length, 1);
  await local.close();
  console.log('✓ historia local: teclado independiente, controles táctiles, reinicio de ambos y modo individual');

  const firstLevels = ['1-1','1-2','1-3','1-4','1-5'];
  const [host, guest] = await Promise.all([newPlayer([12, 2], undefined, firstLevels), newPlayer([13, 3])]);
  await Promise.all([button(host, 'online'), button(guest, 'online')]);
  await button(host, 'create');
  const code = await host.locator('#ov b').innerText();
  await guest.fill('#story-code', code);
  await guest.press('#story-code', 'Enter');
  await host.waitForFunction(() => document.querySelector('[data-a="story-1-1"]')?.disabled === false);
  await button(host, '1-1');
  await guest.waitForFunction(() => window.__PC.story?.time > 0);
  assert.equal((await state(host)).bank, 15);
  assert.equal((await state(guest)).bank, 15);
  const p2 = (await state(host)).players[1];
  await guest.keyboard.down('ArrowRight');
  await host.waitForFunction(x => window.__PC.story.players[1].x > x + 35, p2.x);
  await guest.keyboard.up('ArrowRight');
  await guest.keyboard.down('Space');
  await host.waitForFunction(y => window.__PC.story.players[1].y < y - 20, p2.y);
  await guest.keyboard.up('Space');
  await putAt(host, 1, 'spike');
  await guest.waitForFunction(() => window.__PC.story.players.every(b => b.x < 100));
  await putAt(host, 1, 'coin');
  await guest.waitForFunction(() => window.__PC.BANK === 16 && window.__PC.story.carrots === 1);
  await putAt(host, 1, 'seed');
  await guest.waitForFunction(() => JSON.parse(localStorage.getItem('pc-story-forest')).seeds.includes('1-1'));
  await putAt(host, 1, 'exit');
  await host.waitForFunction(() => window.__PC.story.players[1].x > 3000);
  assert.equal(await host.locator('#ov').isHidden(), true);
  await putAt(host, 0, 'exit', -8);
  await Promise.all([host.waitForSelector('[data-a=story-results]'), guest.waitForSelector('[data-a=story-results]')]);
  await Promise.all([button(host, 'results'), button(guest, 'results')]);
  assert.match(await guest.locator('#ov').innerText(), /Semilla encontrada/);
  assert.deepEqual(await guest.evaluate(() => JSON.parse(localStorage.getItem('pc-story-forest')).completed), ['1-1']);
  await button(host, '1-2');
  await guest.waitForFunction(() => window.__PC.story?.level.id === '1-2');
  await host.keyboard.press('Escape');
  await button(host, '1-6');
  await guest.waitForFunction(() => window.__PC.story?.level.id === '1-6');
  const activate = async index => {
    await host.evaluate(i => {
      const { players, puzzle } = window.__PC.story;
      Object.assign(players[1], puzzle.pieces[i], { vx: 0, vy: 0, on: true });
    }, index);
    await guest.waitForFunction(i => {
      const { players, puzzle } = window.__PC.story;
      return Math.abs(players[1].x - puzzle.pieces[i].x) < 1;
    }, index);
    await guest.keyboard.press('ArrowDown', { delay: 75 });
  };
  await activate(0);
  await guest.waitForFunction(() => window.__PC.story.puzzle.mask === 1);
  await activate(2);
  await guest.waitForFunction(() => window.__PC.story.puzzle.mask === 0 && window.__PC.story.puzzle.wrongUntil > 0);
  for (const i of [0, 1, 2]) {
    await activate(i);
    await guest.waitForFunction(mask => window.__PC.story.puzzle.mask === mask, (1 << (i + 1)) - 1);
  }
  await putAt(host, 1, 'exit');
  assert.equal(await host.locator('#ov').isHidden(), true);
  await putAt(host, 0, 'exit', -8);
  await guest.waitForSelector('[data-a=story-results]');
  assert.deepEqual(await guest.evaluate(() => JSON.parse(localStorage.getItem('pc-story-forest')).completed), ['1-1', '1-6']);
  await button(host, 'results');
  await button(host, '1-7');
  await guest.waitForFunction(() => window.__PC.story?.level.id === '1-7');
  await guest.close();
  await host.waitForFunction(() => document.querySelector('.story-status')?.textContent.includes('Esperando conexión'));
  const paused = (await state(host)).time;
  await host.waitForTimeout(100);
  assert.equal((await state(host)).time, paused);
  assert.deepEqual(errors, []);
  console.log('✓ historia online: dos navegadores, banco, controles, reinicio, rescate, progreso, secuencia compartida y pausa al desconectar');
} finally {
  await browser?.close();
  server.close();
}

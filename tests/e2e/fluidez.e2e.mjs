import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { createServer } = require('../../server/server.js');
let chromium;
try { ({ chromium } = require('playwright')); }
catch { console.log('Playwright no está instalado'); process.exit(0); }

const server = createServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/?debug=1`;
let browser;
try {
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type()==='error' && !m.text().includes('ERR_')) errors.push(m.text()); });
  await page.route('https://fonts.**', r => r.abort());
  // Drive the game loop with known timestamps instead of testing machine-dependent FPS.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = fn => {
      if (fn.name !== 'frame') return raf(fn);
      window.nextFrame = fn;
      return 0;
    };
    window.act = name => document.querySelector('[data-a="' + name + '"]').click();
    localStorage.setItem('pc-story-forest', JSON.stringify({intro:true,completed:[],seeds:[]}));
  });
  await page.goto(url);
  const arcade = await page.evaluate(() => {
    act('arcade'); act('shelf-2'); act('world-tiempo'); act('solo');
    const t = performance.now(), { G, B } = __PC;
    G.sc[0] = 60;
    nextFrame(t);
    const pos = PCIslands.pos;
    let calls = 0;
    PCIslands.pos = (...args) => { calls++; return pos(...args); };
    const y = B[0].y;
    for (const type of ['keydown','keyup']) dispatchEvent(new KeyboardEvent(type,{code:'ArrowUp'}));
    nextFrame(t+16);
    return {calls, hazards:G.hz.length, jump:B[0].y<y};
  });
  assert.ok(arcade.jump);
  assert.ok(arcade.hazards > 0);
  assert.equal(arcade.calls,arcade.hazards);
  console.log('✓ Arcade conserva un toque entre fotogramas y calcula cada obstáculo una vez por paso');
  await page.reload();
  const elapsed = await page.evaluate(() => {
    act('story-open'); act('story-solo'); act('story-1-1');
    const t = performance.now();
    nextFrame(t);
    const start = __PC.story.time;
    for(let i=1;i<=20;i++) nextFrame(t+50*i);
    return __PC.story.time-start;
  });
  assert.ok(Math.abs(elapsed-1)<.001, String(elapsed));
  assert.deepEqual(errors,[]);
  console.log('✓ Historia avanza un segundo completo con 20 fotogramas');
} finally {
  await browser?.close();
  server.close();
}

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
  const page = async () => {
    const p = await browser.newPage();
    p.setDefaultTimeout(9000);
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text()); });
    await p.route('https://fonts.**', r => r.abort());
    await p.goto(url);
    await p.click('[data-a=arcade]');
    return p;
  };
  const host = await page();
  const click = (p, action) => p.click('[data-a="'+action+'"]');
  const catalogue = await host.evaluate(() => [...PCIslands.list, ...PCParty.list].map(w=>[w.id,w.group||1+Math.floor(w.theme/5),w.min||1]));
  assert.equal(catalogue.length,29);
  for (const [id,group,min] of catalogue) {
    await host.evaluate(([id,group,min]) => {
      const act = name => document.querySelector('[data-a="'+name+'"]').click();
      act('shelf-'+group);
      act('world-'+id);
      act(min===2?'local':'solo');
      if (__PC.challenge) __PC.challenge.state.intro=0;
    },[id,group,min]);
    await host.waitForFunction(id => __PC.world===id && __PC.G.gt>.09,id);
    if(group===7) await host.evaluate(()=>{__PC.challenge.state.done=true});
    else if(group>2){
      assert.ok(await host.evaluate(()=>__PC.board.players.length));
      await host.evaluate(()=>{__PC.challenge.state.limit=.01});
    } else await host.evaluate(()=>__PC.die(__PC.B[0]));
    await host.waitForFunction(()=>__PC.G.ph==='over');
    await host.evaluate(()=>document.querySelector('[data-a=quit]').click());
    assert.deepEqual(errors,[],id);
  }
  step('los diez mundos, las dieciocho pruebas y Fiesta se abren desde Arcade');
  const clients=[host,...await Promise.all([page(),page(),page()])];
  await click(host,'shelf-3');
  await click(host,'world-pintura');
  await Promise.all(clients.map(p=>click(p,'online')));
  await click(host,'create');
  const code=await host.innerText('.code');
  await Promise.all(clients.slice(1).map(async p=>{
    await p.fill('#code',code);await click(p,'join')
  }));
  await host.waitForFunction(()=>__PC.B.filter(b=>b.act).length===4);
  await click(host,'go');
  await Promise.all(clients.map(p=>p.waitForFunction(()=>__PC.board?.players.length===4&&!__PC.board.intro)));
  const guest=clients[2], slot=await guest.evaluate(()=>__PC.NET.me);
  const x=await guest.evaluate(()=>__PC.B[__PC.NET.me].x);
  await guest.keyboard.down('ArrowLeft');
  await Promise.all(clients.map(p=>p.waitForFunction(([slot,x])=>__PC.B[slot].x<x-14,[slot,x])));
  await guest.keyboard.up('ArrowLeft');
  await host.evaluate(()=>{__PC.challenge.state.limit=.01});
  await Promise.all(clients.map(p=>p.waitForFunction(()=>__PC.G.ph==='over')));
  const scores=await host.evaluate(()=>__PC.board.totals);
  for(const p of clients)assert.deepEqual(await p.evaluate(()=>__PC.board.totals),scores);
  await click(guest,'change-world');
  await host.waitForFunction(()=>__PC.G.ph==='lobby');
  await click(host,'shelf-7');
  await click(host,'rounds-10');
  await click(host,'go');
  await Promise.all(clients.map(p=>p.waitForFunction(()=>__PC.G.ph==='play'&&__PC.board.count===10)));
  await host.evaluate(()=>{const s=__PC.challenge.state;s.intro=0;s.limit=.01});
  await Promise.all(clients.map(p=>p.waitForFunction(()=>__PC.board.round===2)));
  assert.deepEqual(errors,[]);
  step('cuatro clientes comparten movimientos, resultado, sala y siguiente ronda de Fiesta');
} finally {
  await browser?.close();
  server.close();
}

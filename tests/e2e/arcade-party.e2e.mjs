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
  // Players find the minigames locked. The rest of the test opens them to keep their code checked.
  const open = p => p.addInitScript(() => { window.PC_MINIGAMES = true; });
  const page = async (unlock = true) => {
    const p = await browser.newPage();
    if (unlock) await open(p);
    p.setDefaultTimeout(9000);
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text()); });
    await p.route('https://fonts.**', r => r.abort());
    await p.goto(url);
    await p.click('[data-a=arcade]');
    return p;
  };
  const click = (p, action) => p.click('[data-a="'+action+'"]');
  const player = await page(false);
  // A minigame saved as the last choice before the pause falls back to the Forest.
  await player.evaluate(()=>localStorage.setItem('pc-world','ladron'));
  await player.reload();
  await click(player,'arcade');
  assert.equal(await player.locator('.shelf-locked').count(),5);
  for (const group of [3,4,5,6,7]) {
    await click(player,'shelf-'+group);
    const cards = player.locator('.world-card');
    assert.ok(await cards.count());
    assert.equal(await cards.count(), await player.locator('.world-card.locked .lock').count());
    assert.match(await player.innerText('.locked-note'),/deshabilitados por el momento/);
    await cards.first().click({force:true});
    assert.match(await player.innerText('#toast'),/deshabilitados/);
  }
  assert.equal(await player.locator('[data-a^=rounds-]').count(),0);
  await click(player,'solo');
  await player.waitForFunction(()=>__PC.G.ph==='play');
  assert.equal(await player.evaluate(()=>__PC.world),'bosque');
  assert.equal(await player.evaluate(()=>__PC.challenge),null);
  await player.reload();
  await click(player,'arcade');
  await click(player,'online');
  await click(player,'create');
  await click(player,'shelf-7');
  assert.equal(await player.locator('.world-card.locked').count(),1);
  await player.locator('.world-card.locked').click({force:true});
  assert.equal(await player.evaluate(()=>__PC.world),'bosque');
  await click(player,'shelf-2');
  await click(player,'hworld-neon');
  assert.equal(await player.evaluate(()=>__PC.world),'neon');
  assert.deepEqual(errors,[]);
  await player.close();
  step('los minijuegos aparecen con candado y no se abren ni en solitario ni desde una sala');
  const host = await page();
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

  // A guest 80 ms away from the relay (each way): its own bunny answers at once and ends where the host has it.
  const lag = `(()=>{const W=window.WebSocket;const pipe=()=>{const q=[];let t=0,on=false;
    const pump=()=>{while(q.length&&q[0][0]<=performance.now())q.shift()[1]();if(q.length)setTimeout(pump,q[0][0]-performance.now());else on=false};
    return f=>{t=Math.max(t,performance.now()+80);q.push([t,f]);if(!on){on=true;setTimeout(pump,80)}}};
    window.WebSocket=function(u,p){const ws=new W(u,p),send=ws.send.bind(ws),out=pipe(),inn=pipe();let h=null;
      ws.send=d=>out(()=>{if(ws.readyState===1)send(d)});
      Object.defineProperty(ws,'onmessage',{set(f){h=f},get(){return h}});
      ws.addEventListener('message',e=>{const d=e.data;inn(()=>h&&h({data:d}))});return ws};
    Object.assign(window.WebSocket,W);window.WebSocket.prototype=W.prototype})()`;
  const near = await page(), far = await browser.newPage();
  far.setDefaultTimeout(9000);
  far.on('pageerror', e => errors.push(e.message));
  await open(far);
  await far.addInitScript(lag);
  await far.route('https://fonts.**', r => r.abort());
  await far.goto(url);
  await click(far,'arcade');
  await click(near,'shelf-3');
  await click(near,'world-rey');
  await Promise.all([near,far].map(p=>click(p,'online')));
  await click(near,'create');
  await far.fill('#code',await near.innerText('.code'));
  await click(far,'join');
  await near.waitForFunction(()=>__PC.B.filter(b=>b.act).length===2);
  await click(near,'go');
  await far.waitForFunction(()=>__PC.board?.players.length===2&&__PC.G.ph==='play');
  await near.evaluate(()=>{const s=__PC.challenge.state;s.intro=0;s.limit=0;for(const p of s.ps)p.inv=1e9});
  await far.waitForFunction(()=>!__PC.board.intro);
  await far.waitForTimeout(400);
  const start = await far.evaluate(()=>__PC.B[__PC.NET.me].x);
  await far.keyboard.down('ArrowLeft');
  // Five frames is far less than the 160 ms round trip: only the prediction can move it this soon.
  const moved = await far.evaluate(x=>new Promise(res=>{let n=0;const f=()=>{if(++n===5)res(__PC.B[__PC.NET.me].x);else requestAnimationFrame(f)};requestAnimationFrame(f)}),start);
  assert.ok(moved < start - 3, `se mueve al momento (${start} → ${moved})`);
  await far.waitForTimeout(300);
  await far.keyboard.up('ArrowLeft');
  // A 20 ms tap reaches the host as a jump.
  await far.keyboard.down('ArrowUp');await far.waitForTimeout(20);await far.keyboard.up('ArrowUp');
  await near.waitForFunction(()=>__PC.board.players[1][2]<140);
  await far.waitForTimeout(900);
  const [a, b] = await Promise.all([near,far].map(p=>p.evaluate(()=>{const b=__PC.B[1];return [b.x,b.y]})));
  assert.ok(Math.abs(a[0]-b[0]) < 1 && Math.abs(a[1]-b[1]) < 1, `misma posición: ${a} / ${b}`);
  assert.deepEqual(errors,[]);
  step('con 160 ms de ida y vuelta el invitado mueve su conejo al instante, salta con un toque y coincide con el anfitrión');
} finally {
  await browser?.close();
  server.close();
}

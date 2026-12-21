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
  const arrows = await page.evaluate(() => {
    act('arcade'); act('world-bosque'); act('solo');
    const { G, B } = __PC, canvas = document.querySelector('#cv');
    const t = performance.now();
    nextFrame(t);
    B[0].x=160; B[0].y=48;
    G.car=null; G.nt=100;
    G.hz=[80,160,240].map((a,id)=>({id,k:0,a,b:24,t0:0}));
    // Compare the white arrowheads inside the canopy with the same sprites in clear sky.
    return [1.1,1.35,1.5].map(time=>{
      G.gt=time;
      nextFrame(t);
      const scale=canvas.width/320;
      return G.hz.map(h=>{
        const {x,y}=__PC.hzPos(h,time);
        const pixels=canvas.getContext('2d').getImageData((x-2)*scale,(Math.round(y)-4)*scale,5*scale,4*scale).data;
        let white=0;
        for(let i=0;i<pixels.length;i+=4)if(pixels[i]===232&&pixels[i+1]===238&&pixels[i+2]===244)white++;
        return white;
      });
    });
  });
  assert.deepEqual(await page.locator('#cv').evaluate(c=>[c.width,c.height,c.getContext('2d').imageSmoothingEnabled]),[640,360,false]);
  assert.ok(arrows[2].length===3 && arrows[2].every(n=>n>0));
  assert.deepEqual(arrows[0],arrows[2]);
  assert.deepEqual(arrows[1],arrows[2]);
  console.log('✓ Las flechas del Bosque se ven desde la copa sobre las tres plataformas superiores');

  await page.reload();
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
  const clock = await page.evaluate(() => {
    const digits = document.querySelector('#scrhud .digits');
    const observer = new MutationObserver(() => {});
    observer.observe(document.querySelector('#scrhud'), {subtree:true, characterData:true,childList:true});
    const before = digits.toDataURL(), t = performance.now();
    for(let i=1;i<=30;i++) nextFrame(t+i*1000/120);
    const changed = digits.toDataURL() !== before;
    const mutations = observer.takeRecords().length;
    observer.disconnect();
    return {changed,mutations};
  });
  assert.equal(clock.changed,true);
  assert.ok(clock.mutations<=1);
  console.log('✓ Las centésimas avanzan a 120 Hz sin cambiar el DOM por fotograma');

  const remote = await page.evaluate(() => {
    const {mkB,applyB,stepRemoteB} = __PC, b = mkB(1);
    let backwards = false, stableLag = 0, prev = 0;
    for(let i=0;i<180;i++){
      const now = 10+i/120;
      // 30 Hz movement, 120 Hz display. Introduce jitter and a missing update.
      if(i%4===0 && i!==100){
        const sent = now-(i>=96 && i%8===0 ? .016 : 0);
        applyB(b,[50+(sent-10)*100,140,1,1,0,0,0,100,0,sent],now);
      }
      stepRemoteB(b,1/120,now);
      if(b.x < prev)backwards = true;
      if(i===90)stableLag = (50+i/120*100-b.x)/100;
      prev = b.x;
    }
    applyB(b,[30,100,1,0,2,0,0,0,0,11.5],11.5);
    return {stableLag,backwards,reset:b.buf.length===1 && b.x===30 && b.y===100};
  });
  assert.ok(remote.stableLag>=0 && remote.stableLag<.03,JSON.stringify(remote));
  assert.equal(remote.backwards,false);
  assert.equal(remote.reset,true);
  console.log('✓ El compañero avanza sin retrocesos con mensajes irregulares y se recoloca al cambiar de estado');

  const burst = await page.evaluate(async () => {
    const transport = await PCNet.getRoom();
    const host = await transport.join('pobre-vela','Luna');
    const guest = await transport.join('pobre-vela','Nube');
    const send = (i,q=1) => host.presence({
      r:'h',b:[i,100,1,1,0,0,0,90,0,10+i/30],
      w:{ph:'play',gt:i/30,q,cn:0,players:[['abc','Luna',0]],h:[[1,0,1,80,24]]}
    });
    async function read(i) {
      const start = performance.now();
      while (performance.now()-start < 3000) {
        const p = guest.peers().find(peer=>!peer.sameTab)?.presence;
        if(p?.b?.[0]===i)return p;
        await new Promise(resolve=>setTimeout(resolve,10));
      }
      throw Error('No llegó la posición '+i);
    }
    try {
      for(let i=1;i<=8;i++)await send(i);
      const p=await read(8);
      const samples=guest.takeMotion(p).map(b=>b[0]);
      const consumed=guest.takeMotion(p)===undefined;
      await send(9);
      await send(10,2);
      const next=await read(10);
      return {samples,consumed,gt:p.w.gt,h:p.w.h,after:guest.takeMotion(next).length};
    } finally {await host.leave();await guest.leave()}
  });
  assert.deepEqual(burst,{samples:[4,5,6,7],consumed:true,gt:8/30,h:[[1,0,1,80,24]],after:0});
  console.log('✓ Las ráfagas conservan las últimas posiciones sin mezclar rondas ni perder obstáculos');

  const rates=await page.evaluate(()=>[60,75,90,120,144].map(hz=>{
    let count=0;
    const room=PCStoryRoom({connected:()=>true,presence:async()=>{count++}},'h','TEST');
    for(let i=0;i<2*hz;i++)room.send(i/hz,{time:i/hz});
    return count;
  }));
  assert.deepEqual(rates,[60,60,60,60,60]);
  console.log('✓ Historia mantiene 30 envíos por segundo con pantallas de 60 a 144 Hz');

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
  assert.deepEqual(await page.locator('#cv').evaluate(c=>[c.width,c.height]),[640,360]);
  assert.deepEqual(errors,[]);
  console.log('✓ Historia avanza un segundo completo con 20 fotogramas');
} finally {
  await browser?.close();
  server.close();
}

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({});
context.window = context;
for (const name of ['worlds', 'arcade-islands', 'arcade-party']) {
  vm.runInContext(fs.readFileSync(require.resolve('../public/js/' + name), 'utf8'), context);
}
const { PCWorlds, PCParty, PCIslands } = context;
const ids = [0,1,2,3];
const create = (id, players = ids, count = 5) => PCParty.create(PCParty.list.find(w=>w.id===id), players, count, 424242);

test('el selector tiene 15 mundos, 18 juegos y Fiesta sin repetir identificadores', () => {
  assert.equal(PCParty.list.length, 19);
  assert.equal(PCIslands.list.length, 10);
  const all = [...PCWorlds.list, ...PCIslands.list, ...PCParty.list];
  assert.equal(new Set(all.map(w=>w.id)).size, 34);
});

// Las islas tienen sus propias pruebas en arcade-islands.test.js.

test('cada prueba tolera cuatro conejos, se puede transmitir y conserva las posiciones', () => {
  for(const w of PCParty.list){
    const game=create(w.id);
    for(let k=0;k<720&&!game.state.done;k++){
      game.step(1/60,ids.map(i=>((k+i*34)%130<65?1:2)+(k%46<4?4:0)+(k%27<4?8:0)),ids);
      if(k%30!==0)continue;
      const frame=game.frame();
      assert.ok(Buffer.byteLength(JSON.stringify(frame))<6500,w.id);
      assert.ok(frame.players.every(row=>row.every(Number.isFinite)),w.id);
      const restored=PCParty.receive(JSON.parse(JSON.stringify(frame)));
      assert.equal(JSON.stringify(restored.players),JSON.stringify(frame.players),w.id);
    }
  }
  assert.equal(PCParty.receive({players:'a'}),null);
});

test('Fiesta de 15 rondas sin repeticiones, clasificación, empates y final doble', () => {
  const match=create('fiesta',ids,15);
  const games=new Set(), totals=[0,0,0,0];
  for(let n=1;n<=15;n++){
    const s=match.state;
    games.add(s.id);
    s.intro=0;s.limit=.01;
    const points=[3,2,2,0];
    for(const p of s.ps)p.score=points[p.i];
    match.step(1/60,[],ids);
    assert.ok(s.ended);
    for(const p of s.ps){
      const team=['pair','team'].includes(s.game.mode);
      const place=s.ps.filter(q=>q.score>p.score).length;
      totals[p.i]+=(team?(s.win?5:0):[5,3,2,1][place])*(n===15?2:1);
    }
    assert.deepEqual(Array.from(match.frame().totals),totals);
    if(n<15){s.wait=.01;match.step(1/60,[],ids)}
  }
  assert.equal(games.size,15);
  assert.ok(match.state.done);
});

test('se puede superar la campaña completa de seis jefes activando los objetivos', () => {
  const run=create('jefes',[0]);
  const s=run.state,p=s.ps[0];
  s.intro=0;p.inv=500;
  for(let boss=0;boss<6;boss++)for(let hit=0;hit<3;hit++){
    assert.equal(s.boss,boss);
    const f=s.floors[1+(boss*4+hit*5)%9];
    Object.assign(p,{x:boss===4?(hit%2?34:286):f.x+24,y:boss===4?152:f.y,vy:0});
    for(let k=0;k<120&&s.boss===boss&&s.progress===hit;k++)run.step(1/60,[0],[0]);
  }
  assert.ok(s.done&&s.win);
});

// Guest input: held keys, bit 256 and the presses in bits 64 (jump) and 128 (action).
const remote = (k, i) => ((k + i * 17) % 150 < 70 ? 2 : (k + i * 17) % 150 < 110 ? 1 : 0) | 256 | ((k + i * 5) % 41 === 0 ? 64 : 0);

test('la predicción del invitado repite sus teclas sobre la última imagen del anfitrión', () => {
  // Left out: Suelo de cristal (a green tile restoring its neighbours) and Conejos encadenados (the rope also moves the
  // partner), which the guest only learns from the next frame.
  for (const id of ['rey', 'huevo', 'orbita', 'eclipse', 'jefes', 'apagon', 'infinita']) {
    const game = create(id, [0, 1]), s = game.state, pred = PCParty.predictor(), dt = 1 / 60;
    s.intro = 0;
    for (const p of s.ps) { p.inv = 1e9; p.life = 1e9; }
    s.ps[0].x = 40; // far from the guest: no stomps
    const frames = [];
    for (let k = 1; k <= 150; k++) {
      const raw = remote(k, 1);
      game.step(dt, [0, raw], [0, 1]);
      pred.step(dt, k * dt, raw);
      frames.push(PCParty.receive(JSON.parse(JSON.stringify(game.frame()))));
      if (k < 20) continue;
      // The host has applied the guest's keys up to 6 steps ago; the guest replays the rest.
      const old = frames[k - 7];
      pred.sync(old, 1, (k - 6) * dt, 0);
      const host = s.ps[1], mine = pred.pos;
      assert.ok(mine, id);
      assert.ok(Math.hypot(mine.x - host.x, mine.y - host.y) < 0.6, `${id} paso ${k}: ${mine.x},${mine.y} frente a ${host.x},${host.y}`);
    }
  }
});

test('una pulsación del invitado llega aunque dos presencias caigan en el mismo fotograma', () => {
  const game = create('rey', [0, 1]), s = game.state;
  s.intro = 0;
  s.ps[1].x = 30; // no platforms above
  for (let k = 0; k < 20; k++) game.step(1 / 60, [0, 256], [0, 1]);
  assert.ok(s.ps[1].on);
  // Keys already released, but the jump counter went up: the press must still jump.
  game.step(1 / 60, [0, 256 | 64], [0, 1]);
  assert.ok(s.ps[1].vy < -300);
  // A press just before landing jumps on landing (0.12 s buffer).
  for (let k = 0; k < 120 && !(s.ps[1].vy > 250); k++) game.step(1 / 60, [0, 256], [0, 1]);
  game.step(1 / 60, [0, 256 | 64], [0, 1]);
  assert.ok(s.ps[1].vy > 0, 'aún cae');
  let jumped = false;
  for (let k = 0; k < 8; k++) { game.step(1 / 60, [0, 256], [0, 1]); jumped ||= s.ps[1].vy < -280; }
  assert.ok(jumped, 'salta al aterrizar');
});

test('entre dos imágenes del anfitrión se interpola lo que se mueve poco', () => {
  const a = { objects: [['monster', 10, 20, 5, 0, 0], ['txt', 0, 0, 'hola', 0, 5]], players: [[0, 100, 152, 1, 0, 0, 0, 0, 3, 1, 10, 0, 0, 1, 118]] };
  const b = { objects: [['monster', 20, 20, 5, 0, 0], ['txt', 0, 0, 'adiós', 0, 5]], players: [[0, 110, 152, 1, 0, 0, 0, 0, 3, 1, 10, 0, 0, 1, 118]] };
  const m = PCParty.blend(a, b, .5);
  assert.equal(m.objects[0][1], 15);
  assert.equal(m.objects[1][3], 'adiós');
  assert.equal(m.players[0][1], 105);
  // A jump of more than 24 px is not a slide: it switches at the halfway point.
  const far = PCParty.blend(a, { ...b, objects: [['monster', 90, 20, 5, 0, 0], b.objects[1]] }, .4);
  assert.equal(far.objects[0][1], 10);
});

test('en Conejos encadenados la cuerda tira del invitado como en el anfitrión', () => {
  // The partner waits on the first platform and the guest walks under it, so the rope lifts the guest. The guest only
  // knows the partner's last position and the floors before the camera shift, so the replay stays within 2.5 px.
  for (const [me, other] of [[1, 0], [0, 1]]) {
    const game = create('cadena', [0, 1]), s = game.state, pred = PCParty.predictor(), dt = 1 / 60;
    s.intro = 0;
    for (const p of s.ps) { p.inv = 1e9; p.life = 1e9; }
    const shelf = s.floors[1];
    Object.assign(s.ps[other], { x: shelf.x + 40, y: shelf.y });
    s.ps[me].x = shelf.x;
    let previous = null, lifted = 0;
    for (let k = 1; k <= 90; k++) {
      const raw = (k % 20 < 6 ? 1 : 0) | 256 | (k % 37 === 0 ? 64 : 0), inputs = [256, 256];
      inputs[me] = raw;
      const before = s.ps[me].vy;
      game.step(dt, inputs, [0, 1]);
      pred.step(dt, k * dt, raw);
      if (previous) {
        pred.sync(previous, me, (k - 1) * dt, 0);
        const host = s.ps[me], mine = pred.pos;
        assert.ok(Math.hypot(mine.x - host.x, mine.y - host.y) < 2.5, `puesto ${me} paso ${k}: ${mine.x},${mine.y} frente a ${host.x},${host.y}`);
        if (host.vy < before - 30) lifted++;
      }
      previous = PCParty.receive(JSON.parse(JSON.stringify(game.frame())));
    }
    assert.ok(lifted > 1, `la cuerda levanta al puesto ${me}`);
    // With the rope stretched, the lower bunny is lifted whichever seat it has.
    const frame = PCParty.receive(JSON.parse(JSON.stringify(game.frame())));
    for (const row of frame.players) { row[1] = 160; row[2] = row[0] === me ? 152 : 60; row[11] = row[12] = 0; }
    pred.sync(frame, me, 90 * dt, 0);
    pred.step(dt, 91 * dt, 256);
    assert.ok(pred.pos.y < 150, `la cuerda sube al puesto ${me}: ${pred.pos.y}`);
  }
});

test('El reflejo exige llegar juntos y permite completar los tres saltos con los controles normales', () => {
  const run = create('reflejo',[0]), s = run.state, p = s.ps[0];
  s.intro = 0;
  for (let k=0; k<200 && !s.done; k++) {
    const dx = [54,112,68][s.progress] - p.x;
    const jump = p.on && p.twin.on && k%4===0;
    run.step(1/60, [(Math.abs(dx)<3 ? 0 : dx<0 ? 1 : 2) + (jump ? 4 : 0)], [0]);
  }
  assert.ok(s.win && s.progress===3);
});

test('Ecos mantiene las rutas anteriores al grabar una vuelta nueva', () => {
  const run = create('ecos',[0]), s = run.state, p = s.ps[0];
  s.intro = 0;
  p.inv = 99;
  for (let k=0; k<31*60; k++) {
    p.x = [50,154,230][Math.floor(k/900)];
    run.step(1/60, [0], [0]);
  }
  const shadows = run.frame().objects.filter(o=>o[0]==='shadow');
  assert.deepEqual(Array.from(shadows,o=>o[1]), [50,154]);
});

test('pisar al ladrón deja botín recuperable sin tocar su banco', () => {
  const run = create('ladron',[0,1]), s = run.state, [p,q] = s.ps;
  s.intro = 0;
  s.items = Array.from({length:6},()=>[50,40,9]);
  Object.assign(p,{x:160,y:140,vy:100,on:0});
  Object.assign(q,{x:160,y:152,inv:0,bag:6,bank:4});
  run.step(1/60,[0,0],[0,1]);
  assert.equal(q.bag,3);
  assert.equal(q.bank,4);
  assert.equal(s.drops[0].v,3);
});

test('El eclipse abre un puente en la dimensión opuesta al sello', () => {
  const run = create('eclipse',[0]), s = run.state;
  const n = s.floors.length;
  s.intro = 0;
  Object.assign(s.ps[0],{x:58,y:117,dim:0});
  run.step(1/60,[0],[0]);
  assert.equal(s.seals.length,3);
  assert.equal(s.floors.length,n+1);
  assert.equal(s.floors[n].dim,1);
});

test('el resultado de la corona resuelve los empates con la precisión del marcador', () => {
  const run = create('rey',[0,1]), s = run.state;
  s.intro = 0;
  s.limit = .01;
  s.ps[0].score = 2.95;
  s.ps[1].score = 2.99;
  run.step(1/60,[0,0],[0,1]);
  assert.deepEqual(Array.from(run.frame().wins).slice(0,2),[1,1]);
});

test('Conejos encadenados permite alcanzar juntos los 16 peldaños sin perder pie al subir la cámara', () => {
  const run = create('cadena',[0,1]), s = run.state;
  s.intro = 0;
  let level = 1;
  for (let k=0; k<1800 && !s.done; k++) {
    const f = s.floors[level];
    const input = s.ps.map(p=>{
      const dx = f.x+43-p.x;
      const jump = p.on && p.y>f.y+10 && Math.abs(dx)<82 && k%3===0;
      return (Math.abs(dx)<3 ? 0 : dx<0 ? 1 : 2) + (jump ? 4 : 0);
    });
    run.step(1/60,input,[0,1]);
    if (s.progress>=level && level<16) level++;
  }
  assert.equal(s.progress,16);
  assert.ok(s.win);
});

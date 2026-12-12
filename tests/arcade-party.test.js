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

test('en las diez islas la posición depende del reloj, los avisos no dañan y hay trampas activas', () => {
  for (const w of PCIslands.list) {
    const kinds = new Set();
    for(let i=0;i<240;i++) {
      const t=i*.125, events=PCIslands.prep(w,t);
      assert.deepEqual(events,PCIslands.prep(w,t));
      for(const h of events) {
        assert.ok(Number.isFinite(h.x+h.y));
        assert.equal(PCIslands.touch({x:h.x,y:h.y+6},h),!h.warn);
        if(!h.warn) kinds.add(h.kind);
      }
    }
    assert.ok(kinds.size>=2,w.id);
  }
});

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

const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../public/js/story-sim.js');
const { levels, replay, routes, frames } = require('../tools/story-replay.cjs');

test('Sin remite · saltar la primera caja no guarda una partida detrás de las puertas', () => {
  const s = replay(levels[8], [
    [25, 2],
    [24, 6],
    [31, 2],
    [60, 0],
    [32, 1],
    [108, 2],
  ]);
  assert.ok(s.post < 0 || s.flags & 2);
  assert.ok(s.players[0].y <= 18 * 16);
  sim.restore(s);
  for (const k of frames(routes(levels[8]).direct)) sim.step(s, k);
  assert.ok(s.done);
});
test('Franqueo urgente · saltarse el segundo buzón y volver no guarda sobre la cuchilla', () => {
  const level = levels[6],
    s = sim.create(level);
  const approach = [...frames(routes(level).direct)].slice(0, 787);
  for (const k of [
    ...approach,
    ...frames([
      [7, 2],
      [17, 6],
      [1, 2],
      [34, 6],
      [15, 2],
      [98, 0],
      [19, 1],
    ]),
  ])
    sim.step(s, k);
  sim.restore(s);
  assert.ok(s.players[0].x > s.edge);
  assert.equal(s.entities[s.post].x, 87 * 16);
  for (let i = 0; i < 180; i++) sim.step(s, [0]);
  assert.equal(s.freeze, 0);
  assert.equal(s.players[0].mode, 0);
  assert.ok(s.players[0].x > s.edge);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { sim, laboratory, advance } = require('./story-fixture.js');
const { LEFT: L, RIGHT: R, JUMP: J } = sim.controls;
const door = { kind: 'door', x: 14, y: 10, h: 7, mark: 1 };

test('dos jugadores en distintos buzones no alternan el punto guardado', () => {
  const s = sim.create(laboratory([[6, 9, '!'], [12, 9, '!']]), 2);
  advance(s, 30, R, R);
  advance(s, 51, R);
  const last = s.post;
  assert.equal(s.entities[last].x, 192);
  for (let i = 0; i < 80; i++) {
    advance(s, 1);
    assert.equal(s.post, last);
    assert.ok(!s.events.some(e => e.kind === 'post'));
  }
});

test('un paquete abre el pestillo, el segundo jugador no vuelve a cerrarlo', () => {
  const s = sim.create({ ...laboratory([[5, 9, 'B']]), entities: [
    { kind: 'plate', x: 10, y: 10, mark: 1 }, door
  ] }, 2);
  advance(s, 50, 0, R);
  assert.equal(s.flags, 0);
  advance(s, 26, 0, R);
  assert.equal(s.flags, 2);
  advance(s, 44, 0, R);
  advance(s, 110, R, R);
  assert.ok(s.players.every(b => b.x > 14 * 16));
  assert.equal(s.flags, 2);
});

test('la caja reaparece al perderse por un pozo y no se incrusta en un conejo', () => {
  const s = sim.create(laboratory([[6, 9, 'B'], ...Array.from({ length: 6 }, (_, i) => [8, 10 + i, '......'])]));
  const [box] = s.boxes;
  advance(s, 45, R);
  advance(s, 14, L);
  advance(s, 96);
  const b = s.players[0];
  assert.ok(b.x > 96 && b.x < 112, b.x);
  assert.ok(box.lost);
  advance(s, 22, L);
  assert.equal(box.lost, 0);
  assert.deepEqual([box.x, box.y], [96, 144]);
});

test('un segundo intento recupera la llave del último buzón y no duplica zanahorias', () => {
  const s = sim.create({ ...laboratory([[6, 9, '!'], [9, 9, 'c'], [12, 9, '^']]), entities: [
    { kind: 'key', x: 4, y: 10, mark: 1 }, door
  ] });
  advance(s, 96, R);
  assert.equal(s.deaths, 1);
  assert.equal(s.flags, 2);
  assert.equal(s.carrots, 1);
  advance(s, 27, R);
  assert.equal(s.carrots, 1);
  assert.ok(s.players[0].x > 9 * 16);
});

test('muelle de un paquete y rama quebradiza se activan al pisarlos', () => {
  const s = sim.create({ ...laboratory(), entities: [
    { kind: 'box', x: 6, y: 10, spring: 1 }
  ] });
  const a = advance(s, 31, R | J);
  advance(s, 3, J);
  assert.ok(a.spring && a.vy < -490);
  const t = sim.create({ ...laboratory([[2, 10, '.....'], [2, 11, '.....']]), entities: [
    { kind: 'twig', x: 2, y: 10, w: 4, delay: 32 }
  ] });
  const b = advance(t, 21);
  const twig = t.entities.at(-1);
  assert.ok(b.on && twig.warn > .5);
  advance(t, 58);
  assert.ok(twig.active && b.y === 192);
  advance(t, 55);
  assert.equal(twig.active, false);
});

test('el tronco arrastra, avisa, se hunde y vuelve a flotar', () => {
  const s = sim.create({ ...laboratory(Array.from({ length: 5 }, (_, i) => [1, 10 + i, '.....'])), entities: [
    { kind: 'log', x: 1, y: 10, w: 4, delay: 44, dir: 1, speed: 20 },
    { kind: 'water', x: 1, y: 11, w: 5, h: 4, dir: 1 }
  ] }, 2);
  const b = advance(s, 30, 0, J | R);
  assert.ok(b.on && b.x > 48 && b.x < 51);
  advance(s, 52, 0, R);
  const log = s.entities.at(-2);
  assert.ok(log.x>16 && log.x<32);
  assert.ok(log.active && log.y === 192);
  assert.equal(b.mode, 2);
  advance(s, 112);
  assert.equal(log.active, false);
  assert.equal(log.y, 160);
  assert.equal(log.x, 16);
});

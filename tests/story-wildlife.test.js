const test = require('node:test');
const assert = require('node:assert/strict');
const { sim, laboratory, advance } = require('./story-fixture.js');
const E = require('../public/js/story-entities.js');
const { DOWN: D, RIGHT: R } = sim.controls;

test('el pico avisa durante 48 pasos, el disparo se detiene en una caja y no reaparece detrás', () => {
  const bird = { kind: 'bird', x: 11, y: 10, period: 150, dir: -1, w: 10, speed: 110 };
  const make = place => sim.create({ ...laboratory(place), entities: [bird] });
  for (const shield of [true, false]) {
    const s = make(shield ? [[5, 9, 'B']] : []);
    const e = s.entities.at(-1);
    advance(s, 47);
    assert.ok(e.warn > .95 && !e.pellet);
    advance(s, 1);
    assert.ok(!e.warn && e.pellet);
    advance(s, 76);
    if (shield) {
      assert.ok(!e.pellet && e.spent > 0);
      assert.equal(s.deaths, 0);
      sim.pose(s);
      assert.equal(e.pellet, null);
    } else assert.equal(s.deaths, 1);
    assert.deepEqual(E.types.bird.fields.map(([name]) => name), ['spent']);
  }
});

test('la caja solo vence al guardián al caer sobre él y abre la barrera', () => {
  const s = sim.create({ ...laboratory([[6, 9, 'B'], [8, 10, '.....'], [8, 11, '.....']]), entities: [
    { kind: 'guard', x: 8, y: 12, mark: 2 },
    { kind: 'door', x: 18, y: 10, h: 8, mark: 2 }
  ] });
  advance(s, 45, R);
  assert.ok(!s.flags);
  advance(s, 23);
  assert.equal(s.flags, 4);
  assert.equal(s.entities.at(-2).flat, 1);
  assert.equal(s.deaths, 0);
});

test('un topillo se ve bajo los pies y solo daña en su propia galería', () => {
  const level = { ...laboratory([[2, 10, ':::::']]), entities: [
    { kind: 'mole', x: 2, y: 11, w: 5, period: 164 }
  ] };
  const s = sim.create(level);
  const mole = s.entities.at(-1);
  advance(s, 76);
  assert.ok(mole.warn && mole.dir === 1);
  advance(s, 76);
  assert.ok(mole.warn && mole.dir === -1);
  assert.equal(s.deaths, 0);
  advance(s, 1, D);
  assert.equal(s.deaths, 1);
});

test('pez, escarabajo y topillo se reconstruyen al mismo instante sin enviar posiciones', () => {
  const level = { ...laboratory(), entities: [
    { kind: 'fish', x: 19, y: 10, h: 4, period: 180, flight: 80 },
    { kind: 'beetle', x: 10, y: 10, w: 5, period: 245 },
    { kind: 'mole', x: 2, y: 11, w: 5, period: 164 }
  ] };
  const s = sim.create(level);
  const fish = s.entities.at(-3);
  advance(s, 53);
  assert.equal(fish.warn, 1);
  assert.equal(fish.active, false);
  advance(s, 41);
  assert.equal(fish.y, 96);
  const g = sim.create(level);
  g.tick = s.tick;
  sim.pose(g);
  assert.deepEqual(g.entities, s.entities);
  for (const e of g.entities.slice(-3)) assert.deepEqual(E.types[e.kind].pack(e), []);
});

test('la excavadora espera el paso, avisa, borra terreno y devuelve al último buzón', () => {
  const level = { ...laboratory([[6, 9, '!']]), entities: [
    { kind: 'drill', x: 4, y: 16, trigger: 8, end: 22, speed: 93, delay: 75 }
  ] };
  const s = sim.create(level);
  const drill = s.entities.at(-1);
  advance(s, 300);
  assert.equal(drill.start, -1);
  advance(s, 53, R);
  assert.ok(s.post >= 0);
  advance(s, 40);
  assert.ok(drill.warn && !drill.active && !s.edge);
  advance(s, 44);
  assert.ok(drill.active && s.edge > 64);
  for (let i = 0; i < 60 && !s.freeze; i++) advance(s, 1);
  assert.equal(s.deaths, 1);
  advance(s, 12);
  assert.equal(drill.start, -1);
  assert.equal(s.edge, 0);
  assert.equal(s.players[0].x, 104);
});

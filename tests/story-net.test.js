const test = require('node:test');
const assert = require('node:assert/strict');
const { laboratory, advance, sim } = require('./story-fixture.js');
const net = require('../public/js/story-net.js');
const { types } = require('../public/js/story-entities.js');
const { levels } = require('../public/js/story-levels.js');
const example = {
  ...laboratory([[5, 9, 'c!B']]),
  entities: [{ kind: 'bird', x: 13, y: 10, dir: -1, period: 200, speed: 90, w: 12 }],
};

test('se descartan muestras dañadas sin mutar el estado anterior', () => {
  const s = sim.create(example, 2),
    guest = sim.create(example, 2);
  advance(s, 80, 2, 2);
  const before = net.pack(guest);
  for (const edit of [
    (r) => (r[0] = -1),
    (r) => (r[3] = 0),
    (r) => (r[6] = 1),
    (r) => (r[8][0][0] = Infinity),
    (r) => (r[8][1][2] = 0),
    (r) => r[9].pop(),
    (r) => (r[9].at(-1)[0] = '5'),
  ]) {
    const row = net.pack(s);
    edit(row);
    assert.equal(net.apply(guest, row), false);
    assert.deepEqual(net.pack(guest), before);
  }
  assert.ok(net.apply(guest, net.pack(s)));
  assert.deepEqual(net.pack(guest), net.pack(s));
  assert.equal(guest.carrots, 1);
  assert.deepEqual(guest.entities.at(-1).pellet, s.entities.at(-1).pellet);
});
test('el invitado solo transmite el mando, el aspecto y los datos para fusionar el banco', () => {
  const valid = { v: 2, attempt: 3, skin: 0, mask: 2, press: [0, 1, 0, 0], wallet: [12, 2] };
  assert.ok(net.input(valid));
  for (const changes of [
    { v: 1 },
    { skin: -1 },
    { mask: 16 },
    { press: [0, 2, 3] },
    { wallet: [12, -Infinity] },
    { wallet: ['0', 2] },
  ])
    assert.ok(!net.input({ ...valid, ...changes }));
});

for (const level of [example, ...levels])
  test(level.id + ' · presencia completa de peor tamaño con dos jugadores', () => {
    const s = sim.create(level, 2),
      world = net.pack(s);
    const max = 2147483647;
    world.splice(0, 8, max, max, 8191, 239, max, 12, 1, 1);
    world[8] = [0, 1].map(() => [409600, 411200, -1, 2, 2, 96, 1, -8, -160, -585, 1]);
    world[9] = s.entities
      .filter((e) => types[e.kind].fields.length)
      .map((e) =>
        types[e.kind].fields.map(([, r]) => {
          const a = String(r.min * (r.decimal ? 100 : 1)),
            b = String(r.max * (r.decimal ? 100 : 1));
          return Number(a.length > b.length ? a : b);
        }),
      );
    const data = {
      v: 2,
      attempt: max,
      index: 8,
      scene: 'results',
      skin: 1000000,
      bank: 1e9,
      merged: false,
      bonus: false,
      page: 64,
      world,
    };
    assert.ok(net.header(data, 9));
    for (const bad of [
      { scene: 'otra' },
      { index: 9 },
      { bank: -1 },
      { page: 99 },
      { merged: 1 },
      { bonus: 1 },
      { bonus: true },
      { world: null },
    ])
      assert.ok(!net.header({ ...data, ...bad }, 9));
    const id = 'x'.repeat(20);
    const bytes = Buffer.byteLength(
      JSON.stringify({
        t: 'presence',
        p: {
          creator: true,
          umbra: true,
          nm: 'á'.repeat(32),
          story: { role: 'h', id, to: id, serial: Number.MAX_SAFE_INTEGER, data },
        },
      }),
    );
    assert.ok(bytes < 8192, bytes + ' bytes');
    console.log(level.id, bytes, 'bytes');
  });

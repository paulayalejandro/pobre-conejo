const test = require('node:test');
const assert = require('node:assert/strict');
const { levels, routes, replay, robot } = require('../tools/story-replay.cjs');
const net = require('../public/js/story-net.js');
const { create } = require('../public/js/story-sim.js');
for (const level of levels) {
  for (const path of ['direct', 'seed', 'pair']) {
    test(level.id + ' · ' + path, () => {
      const pair = path === 'pair';
      const guest = pair && create(level, 2);
      const s = replay(level, routes(level)[path], pair ? 2 : 1, (host) => {
        if (pair && (host.tick % 2 === 0 || host.done)) {
          assert.ok(net.apply(guest, net.pack(host)), 'muestra ' + host.tick);
          assert.deepEqual(net.pack(guest), net.pack(host));
        }
      });
      assert.ok(s.done);
      assert.equal(s.deaths, 0);
      if (!pair) assert.equal(s.found, path === 'seed');
      else assert.ok(guest.done);
    });
  }
  test(level.id + ' · dos robots sin decisiones', () => {
    for (const jump of [false, true]) {
      const s = robot(level, jump);
      if (level.id !== '1-1') assert.equal(s.done, false);
    }
  });
}

const measure = require('../tools/story-measure.cjs');
const direct = levels.map(level => measure(level, routes(level).direct));
test('el desnivel se recorre de verdad y como máximo una ruta avanza sin giros', () => {
  assert.ok(direct.filter(r => r.span > 360).length >= Math.ceil(levels.length / 2));
  assert.ok(direct.filter(r => !r.turns).length <= 1);
});
for (const level of levels) {
  test(level.id + ' · reserva de salto y tramos sin actividad', () => {
    for (const [name, min] of [['direct', 15], ['seed', 5]]) {
      const report = name === 'direct' ? direct[levels.indexOf(level)] : measure(level, routes(level)[name]);
      assert.ok(report.margin >= min, name + ' · margen ' + report.margin);
      assert.ok(report.gap <= 160, name + ' · tramo de ' + report.gap + ' px');
    }
  });
}

test('la primera llegada espera al compañero y juntos abren la burbuja', () => {
  const { step } = require('../public/js/story-sim.js');
  const { frames } = require('../tools/story-replay.cjs');
  const s = create(levels[0], 2);
  const route = routes(levels[0]).direct;
  for (const [a] of frames(route)) step(s, [a, 0]);
  const first = s.players[0];
  assert.ok(Math.hypot(first.x - s.bubble.x, first.y - s.bubble.y) < 20);
  assert.equal(s.done, false);
  for (const [a] of frames(route)) step(s, [0, a]);
  assert.ok(s.done);
  assert.equal(s.deaths, 0);
});

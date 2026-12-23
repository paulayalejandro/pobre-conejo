const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../public/js/story-sim.js');
const { RIGHT: R, JUMP: J, DOWN: D, LEFT: L } = sim.controls;

function laboratory(place = []) {
  const rows = Array.from({ length: 16 }, (_, y) => Array(32).fill(y < 10 ? '.' : '#'));
  for (const [x, y, glyphs] of [[2, 9, 'S'], [30, 8, 'R'], [30, 9, 'E'], [28, 4, '*'], ...place])
    rows[y].splice(x, glyphs.length, ...glyphs);
  return { id: 'ensayo', map: rows.map(row => row.join('')).join('\n') };
}
const advance = (s, n, mask = 0, partner = 0) => {
  for (let i = 0; i < n; i++) sim.step(s, [mask, partner]);
  return s.players[0];
};

test('salto mantenido, salto corto, doble y muelle conservan la física de Arcade a 60 Hz', () => {
  function measure(steps, spring) {
    const s = sim.create(laboratory(spring ? [[2, 9, 'S'], [3, 9, 'J']] : []));
    let min = 160;
    for (const [frames, k] of steps) for (let i = 0; i < frames; i++) {
      const b = advance(s, 1, k);
      min = Math.min(min, b.y);
    }
    return Number((160 - min).toFixed(3));
  }
  assert.equal(measure([[40, J]]), 48.875);
  assert.ok(measure([[3, J], [35, 0]]) < 30);
  assert.equal(measure([[17, J], [1, 0], [36, J]]), 97.75);
  assert.equal(measure([[50, R]], true), 143.958);
});

test('la cornisa admite un salto tardío y se puede pulsar salto antes de aterrizar', () => {
  const s = sim.create(laboratory([[3, 10, '.....'], [3, 11, '.....']]));
  const b = advance(s, 9, R);
  assert.equal(b.on, false);
  assert.equal(advance(s, 1, J).air, true);
  assert.equal(b.vy < 0, true);
  const a = sim.create(laboratory());
  advance(a, 16, J); advance(a, 1); advance(a, 40, J);
  const p = a.players[0];
  advance(a, 1); // Soltar y volver a pulsar dos pasos antes de tocar el suelo.
  assert.ok(p.y > 149 && p.y < 151);
  assert.ok(!p.air && !p.on);
  advance(a, 6, J);
  assert.ok(p.air && !p.on && p.vy < 0);
});

const gallery = () => laboratory([
  ...Array.from({ length: 10 }, (_, y) => [9, y, '####']),
  [5, 10, '::::'], [8, 11, ':XXXXXX:'], [8, 12, '::::::::'], [15, 10, ':']
]);
test('madriguera · gira en raíces, sube, sale con impulso y conserva el segundo salto', () => {
  const s = sim.create(gallery());
  const b = advance(s, 24, R);
  assert.equal(Math.floor(b.x / 16), 5);
  advance(s, 1, D);
  assert.equal(b.dig.x, 5);
  advance(s, 18, R);
  assert.equal(b.dig.x, 8);
  advance(s, 3, R);
  assert.equal(b.dig.x, 8);
  advance(s, 12, D);
  advance(s, 42, R);
  assert.equal(b.dig.x, 15);
  advance(s, 13, J);
  assert.ok(!b.dig && b.vy < -345 && b.air);
  advance(s, 7, R);
  assert.ok(b.vy < -160);
  advance(s, 1, R | J);
  assert.equal(b.air, false);
  assert.ok(b.vy < -310);
  advance(s, 130, R);
  assert.equal(s.done, true);
});
test('↓ atraviesa una rama sin introducir al conejo bajo suelo firme', () => {
  const s = sim.create(laboratory([[2, 10, '==='], [2, 11, '...']]));
  const b = advance(s, 35, D);
  assert.equal(b.y, 192);
  assert.equal(b.dig, null);
});
test('la burbuja sigue al compañero, lo recupera y dos caídas vuelven al buzón', () => {
  const s = sim.create(laboratory([[6, 9, '!'], [10, 9, '^^']]), 2);
  const p = advance(s, 74, R);
  assert.ok(s.post >= 0);
  assert.equal(p.mode, 2);
  advance(s, 125);
  assert.equal(p.mode, 0);
  assert.ok(p.inv > 0);
  advance(s, 120);
  for (let f = 0; f < 140 && !s.freeze; f++) advance(s, 1, R, R);
  assert.equal(s.freeze, 12);
  advance(s, 12);
  assert.ok(s.players.every(b => b.x >= 104 && b.x < 116 && !b.mode));
  assert.equal(s.deaths, 1);
});


test('un toque de una sola imagen antes del cruce encadena el giro y la salida', () => {
  const s = sim.create(gallery());
  const b = advance(s, 24, R);
  advance(s, 1, D);
  advance(s, 15, R);
  advance(s, 1, R | D);
  advance(s, 2, R);
  advance(s, 6);
  assert.deepEqual([b.dig.x, b.dig.y], [8, 11]);
  advance(s, 6, D);
  advance(s, 42, R);
  advance(s, 6, J);
  advance(s, 3, J);
  advance(s, 1);
  advance(s, 1, J);
  advance(s, 2);
  assert.equal(b.dig, null);
  assert.equal(s.events[0].kind, 'emerge');
});

test('moverse en las cuatro direcciones no permite atravesar una raíz ni una pared', () => {
  const s = sim.create(gallery());
  const b = advance(s, 24, R);
  advance(s, 1, D);
  advance(s, 18, R);
  advance(s, 6, D);
  advance(s, 15, R);
  assert.deepEqual([b.dig.x, b.dig.y], [8, 11]);
  advance(s, 6, J);
  advance(s, 18, L);
  assert.deepEqual([b.dig.x, b.dig.y], [5, 10]);
  advance(s, 9, D);
  assert.equal(b.dig.y, 10);
});

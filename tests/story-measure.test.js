const assert = require('node:assert/strict');
const test = require('node:test');
const measure = require('../tools/story-measure.cjs');

// Cada control mueve al conejo desde S hasta R. La única variación es el apoyo.
function track(rise, kind = 'jump') {
  const rows = Array.from({ length: 21 }, () => Array(32).fill('.'));
  rows[17].fill('#');
  rows[16][2] = 'S';
  rows[2][26] = '*';
  if (rise) rows[17 - rise].fill('=', 4);
  if (kind === 'gap') rows[17].fill('.', 6, 11);
  if (kind === 'plain') rows[16].fill('c', 4, 26);
  if (kind === 'spring') rows[16][4] = 'J';
  if (kind === 'emerge') rows[17][2] = ':';
  rows[16 - rise][29] = 'E';
  rows[15 - rise][29] = 'R';
  return { id: 'Ensayo', map: rows.map((r) => r.join('')).join('\n') };
}

test('la separación no se reduce con zanahorias ni saltos de relleno', () => {
  const straight = measure(track(0, 'plain'), [[300, 2]]);
  const hops = measure(track(0, 'plain'), [
    [15, 6],
    [24, 2],
    [15, 6],
    [210, 2],
  ]);
  assert.ok(straight.gap > 410 && hops.gap > 410);
  assert.equal(straight.span, 0);
  assert.equal(hops.span, 49);
  assert.equal(straight.turns, 0);
});

test('la sexta casilla vertical deja menos de un 2 % con el doble salto', () => {
  const double = [
    [17, 6],
    [1, 2],
    [50, 6],
    [280, 2],
  ];
  const five = measure(track(5), double);
  const six = measure(track(6), double);
  assert.equal(five.margin, 18.15);
  assert.equal(six.margin, 1.79);
  assert.equal(six.jumps[0].top, 97.75);
});

test('se miden los bordes de apoyo sin exigir saltar del centro al centro', () => {
  const across = measure(track(0, 'gap'), [
    [21, 2],
    [17, 6],
    [1, 2],
    [50, 6],
    [280, 2],
  ]);
  assert.equal(across.jumps[0].width, 80);
  assert.ok(across.jumps[0].to[0] - across.jumps[0].from[0] > 110);
  assert.ok(across.margin > 30 && across.margin < 50);
});

test('muelle y salida de veta se calibran por separado y conservan el salto aéreo', () => {
  const spring = measure(track(8, 'spring'), [[320, 2]]);
  const dig = measure(track(3, 'emerge'), [
    [1, 8],
    [1, 6],
    [320, 2],
  ]);
  assert.equal(spring.jumps[0].kind, 'spring');
  assert.equal(spring.jumps[0].top, 143.95);
  assert.equal(spring.margin, 11.08);
  const boosted = measure(track(8, 'spring'), [
    [42, 2],
    [60, 6],
    [320, 2],
  ]);
  assert.equal(boosted.jumps[0].top, 192.83);
  assert.ok(boosted.margin > 33);
  assert.equal(dig.jumps[0].kind, 'emerge');
  assert.equal(dig.jumps[0].top, 62.91);
  const boostedDig = measure(track(3, 'emerge'), [
    [1, 8],
    [1, 6],
    [19, 2],
    [19, 6],
    [320, 2],
  ]);
  assert.ok(boostedDig.jumps[0].top > 110 && boostedDig.jumps[0].top < 114);
});

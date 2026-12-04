const test = require('node:test');
const assert = require('node:assert/strict');
const { levels, load } = require('../public/js/levels.js');

test('el mapa del Bosque tiene siete niveles', () => {
  assert.deepEqual(levels.map(level => level.id), ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7']);
});

for (const level of levels) {
  test(`${level.id} tiene inicio, meta, conejito y una semilla`, () => {
    const { width, tiles } = load(level);
    assert.ok(width > 320);
    for (const symbol of 'SER*') assert.equal(tiles[symbol].length, 1);
    const [start] = tiles.S;
    const [exit] = tiles.E;
    const [rabbit] = tiles.R;
    assert.ok(level.puzzle ? exit.x < start.x : exit.x > start.x);
    assert.equal(rabbit.x, exit.x);
    assert.ok(rabbit.y < exit.y);
  });
}

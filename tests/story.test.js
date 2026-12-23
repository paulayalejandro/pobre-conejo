const test = require('node:test');
const assert = require('node:assert/strict');
const { levels, load } = require('../public/js/story-levels.js');

test('el mapa del Bosque tiene siete rescates, un jefe y un secreto', () => {
  assert.deepEqual(
    levels.map((level) => level.id),
    ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-S'],
  );
});

for (const level of levels) {
  test(`${level.id} tiene inicio, meta, conejito y una semilla`, () => {
    const { width, tiles } = load(level);
    assert.ok(width > 320);
    for (const symbol of 'SER*') assert.equal(tiles[symbol].length, 1);
    const [start] = tiles.S;
    const [exit] = tiles.E;
    const [rabbit] = tiles.R;
    assert.notDeepEqual(start, exit);
    const backwards = level.id === '1-1' || level.secret;
    assert.equal(Math.sign(exit.x - start.x), backwards ? -1 : level.id === '1-6' ? 0 : 1);
    if (level.id === '1-6') assert.ok(exit.y > start.y + 320);
    assert.equal(rabbit.x, exit.x);
    assert.ok(rabbit.y < exit.y);
  });
}

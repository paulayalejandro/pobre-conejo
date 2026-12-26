const test = require('node:test');
const assert = require('node:assert/strict');
const progress = require('../public/js/story-progress.js');
const { levels } = require('../public/js/story-levels.js');
function memory(old) {
  const db = new Map([['pc-story-forest', old]]);
  const store = { get: (k) => db.get(k), set: (k, v) => db.set(k, v) };
  return { db, read: () => progress(store, levels) };
}
test('siete rescates antiguos dan acceso al mundo entero sin atribuirse rescates nuevos', () => {
  const old = JSON.stringify({ intro: true, completed: levels.slice(0, 7).map((l) => l.id) });
  const { db, read } = memory(old),
    p = read();
  assert.ok(levels.every((_, i) => p.unlocked(i)));
  assert.deepEqual(p.progress.completed, []);
  p.save();
  assert.equal(db.get('pc-story-forest'), old);
  assert.equal(db.size, 2);
});
test('el nivel secreto requiere las ocho semillas y se conserva la mejor marca en pasos', () => {
  const { read } = memory('{'),
    p = read();
  for (const level of levels.slice(0, 8)) {
    assert.equal(p.unlocked(8), false);
    for (const elapsed of [111, 100, 124]) p.record({ level, done: true, found: true, elapsed });
  }
  assert.ok(read().unlocked(8));
  assert.equal(read().progress.best['1-2'], 100);
  assert.equal(read().progress.seeds.length, 8);
});

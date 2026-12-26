const test = require('node:test');
const assert = require('node:assert/strict');
const { laboratory, sim } = require('./story-fixture.js');
const arena = {
  ...laboratory([[1, 10, ':'.repeat(18)]]),
  boss: true,
  entities: [
    { kind: 'boss', mark: 4, x: 1, y: 10, w: 18 },
    { kind: 'door', x: 20, y: 10, h: 8, mark: 4 },
  ],
};
function play(s) {
  const b = s.players[0],
    e = s.boss;
  const t = e.turn,
    dir = e.lap % 2 ? 1 : 2;
  if (e.defeated) return 2;
  if (t >= 450 && t <= 490) return t < 465 ? 8 : 4;
  if (t > 490) return 0;
  const goal = 16 * (e.lap % 2 ? 4 + e.phase : 15 - e.phase) + 8;
  if (t >= 382 && t < 450) return Math.abs(b.x - goal) < 3 ? 0 : b.x < goal ? 2 : 1;
  if (e.phase === 0) return [55, 188, 322].some((a) => t >= a && t < a + 30) ? dir : 0;
  if (e.phase === 1) return t === 35 ? 8 : t >= 90 && t < 150 ? dir : t >= 310 && t < 334 ? 3 - dir : 0;
  return t >= 78 && t < 105
    ? dir
    : t === 186
      ? 8
      : t >= 230 && t < 248
        ? dir
        : t === 273
          ? 4
          : t >= 342 && t < 365
            ? dir
            : 0;
}
for (const n of [1, 2])
  test('Cascarroca · tres fases con ' + n + ' mando(s), sin golpes dobles', () => {
    const s = sim.create(arena, n);
    const phases = new Set(),
      hits = [];
    for (let f = 0; f < 4500 && !s.done; f++) {
      const k = play(s),
        before = s.boss.hits;
      sim.step(s, [k, k]);
      phases.add(s.boss.phase);
      if (s.boss.hits !== before) hits.push(s.boss.hits);
      assert.ok(!s.players.some((b) => b.mode));
    }
    assert.deepEqual([...phases], [0, 1, 2]);
    assert.deepEqual(hits, [1, 2, 3, 4, 5, 6]);
    assert.ok(s.done && s.flags === 16 && s.time >= 60 && s.time < 120);
  });

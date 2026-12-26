/* Protocolo de la campaña. Una muestra se acepta completa o se descarta
   antes de cambiar la partida, el progreso o el banco. */
const PCStoryNet = (() => {
  'use strict';
  const node = typeof module !== 'undefined';
  const { types } = node ? require('./story-entities.js') : PCStoryEntities;
  const sim = node ? require('./story-sim.js') : PCStorySim;
  const int = (v, min = 0, max = 2147483647) => Number.isSafeInteger(v) && v >= min && v <= max;
  const tuple = (a, n) => Array.isArray(a) && a.length === n;
  const mutable = (s) => s.entities.filter((e) => types[e.kind].fields.length);
  const player = (b) => [
    Math.round(b.x * 100),
    Math.round(b.y * 100),
    b.f,
    b.st,
    b.mode,
    b.inv,
    +!!b.dig,
    b.squash,
    Math.round(b.vx),
    Math.round(b.vy),
    +b.on,
  ];
  const pack = (s) => [
    s.tick,
    s.elapsed,
    s.flags,
    s.post,
    s.deaths,
    s.freeze,
    +s.done,
    +s.talking,
    s.players.map(player),
    mutable(s).map((e) => types[e.kind].pack(e)),
  ];

  function validPlayer(s, p) {
    return (
      tuple(p, 11) &&
      int(p[0], 0, s.width * 100) &&
      int(p[1], 0, (s.height + 16) * 100) &&
      (p[2] === 1 || p[2] === -1) &&
      int(p[3], 0, 2) &&
      (p[4] === 0 || p[4] === 2) &&
      int(p[5], 0, 96) &&
      int(p[6], 0, 1) &&
      int(p[7], -8, 7) &&
      int(p[8], -160, 160) &&
      int(p[9], -585, 420) &&
      int(p[10], 0, 1)
    );
  }
  function apply(s, row) {
    if (!tuple(row, 10)) return false;
    const [tick, elapsed, flags, post, deaths, freeze, done, talking, players, items] = row;
    const list = mutable(s);
    if (
      !int(elapsed) ||
      !int(tick, 0, elapsed) ||
      !int(flags, 0, 8191) ||
      !int(post, -1, s.entities.length - 1) ||
      (post >= 0 && s.entities[post].kind !== 'post') ||
      !int(deaths, 0, elapsed) ||
      !int(freeze, 0, 12) ||
      !int(done, 0, 1) ||
      !int(talking, 0, 1) ||
      !tuple(players, 2) ||
      !players.every((p) => validPlayer(s, p)) ||
      !tuple(items, list.length) ||
      !list.every((e, i) => types[e.kind].valid(items[i]))
    )
      return false;
    const boss = s.boss && items[list.indexOf(s.boss)];
    if (boss && (boss[1] > tick || boss[2] > tick || !!(boss[0] === 6) !== !!(flags & (1 << s.boss.mark))))
      return false;
    if (
      done &&
      ((boss && boss[0] !== 6) ||
        players.some((p) => p[4] || p[6] || Math.hypot(p[0] / 100 - s.bubble.x, p[1] / 100 - s.bubble.y) > 26.01))
    )
      return false;
    list.forEach((e, i) => types[e.kind].apply(e, items[i]));
    Object.assign(s, {
      tick,
      elapsed,
      flags,
      post,
      deaths,
      freeze,
      done: !!done,
      talking: !!talking,
      found: !!s.seed.taken,
      carrots: s.coins.filter((c) => c.taken).length,
      time: elapsed / 60,
    });
    players.forEach(([x, y, f, st, mode, inv, dig, squash, vx, vy, on], i) => {
      Object.assign(s.players[i], {
        x: x / 100,
        y: y / 100,
        f,
        st,
        mode,
        inv,
        dig: !!dig,
        squash,
        vx,
        vy,
        on: !!on,
        an: s.time,
      });
    });
    sim.pose(s);
    return true;
  }
  function input(d) {
    return (
      d?.v === 2 &&
      int(d.attempt) &&
      int(d.mask, 0, 15) &&
      tuple(d.press, 4) &&
      d.press.every((v) => int(v)) &&
      tuple(d.wallet, 2) &&
      int(d.wallet[0], 0, 1e9) &&
      int(d.wallet[1], -1e9, 1e9) &&
      int(d.skin, 0, 1e6)
    );
  }
  function header(d, count) {
    return (
      d?.v === 2 &&
      int(d.attempt) &&
      int(d.index, -1, count - 1) &&
      int(d.skin, 0, 1e6) &&
      int(d.bank, 0, 1e9) &&
      typeof d.merged === 'boolean' &&
      typeof d.bonus === 'boolean' &&
      (!d.bonus || d.scene === 'rescue') &&
      int(d.page, 0, 64) &&
      (d.index === -1
        ? d.scene === 'map' && d.world === null
        : ['play', 'pause', 'boss', 'rescue', 'results'].includes(d.scene) &&
          tuple(d.world, 10) &&
          d.world[6] === Number(d.scene === 'rescue' || d.scene === 'results'))
    );
  }
  return { pack, apply, input, header };
})();
if (typeof module !== 'undefined') module.exports = PCStoryNet;

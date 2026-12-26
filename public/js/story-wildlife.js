/* En el Bosque las patrullas y los saltos de los peces solo dependen del reloj.
   Un disparo sí puede terminar antes de tiempo si en su camino aparece una caja. */
(E => {
  'use strict';
  const { register, range, frame, mark, bit, dir, period, offset, span, inside, body,
    clamp, emitAt, unlock } = E;
  const time = (s, e) => (s.tick + (e.spec.offset || 0)) % e.spec.period;
  const contact = (e, b, d = 2) => inside(body(b), { x: e.x + d, y: e.y + 1, w: e.w - 2 * d, h: e.h - 1 });

  for (const kind of ['beetle', 'mole']) {
    const mole = kind === 'mole';
    register(kind, {
      size: mole ? [13, 12] : [16, 11], underground: mole,
      params: { w: range(2, 32), period, offset },
      check(p, cols, rows, fail) {
        span(p, cols, rows, fail);
        if (p.period < (p.w - 1) * 18 + 44) fail('patrulla demasiado rápida');
      },
      pose(s, e) {
        const half = e.spec.period / 2, t = time(s, e);
        const turn = t % half;
        const k = clamp(turn / (half - 22), 0, 1);
        e.dir = t < half ? 1 : -1;
        e.warn = Math.max(0, (turn - half + 22) / 22);
        e.x = (e.spec.x + (e.dir === 1 ? k : 1 - k) * (e.spec.w - 1)) * 16 + (16 - e.w) / 2;
        if (mole) e.y = e.spec.y * 16 - 14;
      },
      step(s, e) { if (time(s, e) % (e.spec.period / 2) < 1) emitAt(s, kind, e); },
      touch(s, e, b, fx) {
        if (!!b.dig === mole && contact(e, b)) fx.hit(s, b);
      }
    });
  }

  register('bird', {
    params: { period, offset, speed: range(45, 180), dir, w: range(2, 24) },
    check(p, cols, rows, fail) {
      if (p.x + p.dir * p.w < 0 || p.x + p.dir * p.w >= cols) fail('tiro fuera del mapa');
      if (p.period < 50 + 16 * p.w * 60 / p.speed) fail('dos disparos simultáneos');
    },
    create: () => ({ spent: -1 }), state: { spent: frame },
    pose(s, e) {
      const t = time(s, e), travel = e.spec.speed * (t - 48) / 60;
      e.warn = t < 48 ? (t + 1) / 48 : 0;
      e.pellet = null;
      if (t >= 48 && (e.spent < 0 || e.spent < s.tick - t) && travel < e.spec.w * 16) {
        e.pellet = { kind: 'pellet', dir: e.dir, x: e.x + 4 + e.dir * (8 + travel), y: e.y + 5, w: 8, h: 8 };
      }
    },
    step(s, e, fx) {
      if (time(s, e) === 48) emitAt(s, 'bird', e);
      if (e.pellet && fx.blocked(s, e.pellet)) {
        e.spent = s.tick;
        e.pellet = null;
      }
    },
    touch(s, e, b, fx) {
      if (contact(e, b) || (e.pellet && contact(e.pellet, b, 1))) fx.hit(s, b);
    },
    draw(s, e, emit) { emit(e); if (e.pellet) emit(e.pellet); }
  });

  register('guard', {
    params: { mark }, trigger: true,
    create: () => ({ flat: 0 }), state: { flat: bit },
    step(s, e) {
      if (e.flat) return;
      if (s.boxes.some(b => !b.lost && b.vy > 0 && b.y < e.y && inside(e, b))) {
        e.flat = 1;
        emitAt(s, 'crush', e);
        unlock(s, e);
      }
    },
    touch(s, e, b, fx) { if (!e.flat && contact(e, b)) fx.hit(s, b); },
    draw(s, e, emit) { if (!e.flat) emit(e); }
  });

  register('fish', {
    size: [13, 16],
    params: { period, offset, h: range(2, 6), flight: range(55, 120) },
    check(p, cols, rows, fail) {
      if (p.period < p.flight + 66) fail('falta tiempo de aviso para el pez');
      if (p.y < p.h + 1) fail('el pez sale del mapa');
    },
    pose(s, e) {
      const t = time(s, e), k = (t - 54) / e.spec.flight;
      e.warn = t < 54 ? (t + 1) / 54 : 0;
      e.active = k >= 0 && k <= 1;
      e.dir = k < .5 ? 1 : -1;
      e.y = e.spec.y * 16 - (e.active ? e.spec.h * 64 * k * (1 - k) : 0);
    },
    step(s, e) { if (time(s, e) === 54) emitAt(s, 'fish', e); },
    touch(s, e, b, fx) { if (e.active && contact(e, b)) fx.hit(s, b); },
    draw(s, e, emit) { if (e.warn || e.active) emit(e); }
  });
})(typeof module !== 'undefined' ? require('./story-entities.js') : PCStoryEntities);

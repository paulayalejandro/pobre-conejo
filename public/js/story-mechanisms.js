/* Carga postal, atajos y apoyos que ceden. Medidas del plano en casillas,
   física en píxeles y plazos en pasos de 1/60 s. */
(E => {
  'use strict';
  const { register, range, pixel, frame, bit, mark, dir, width, optional, span, inside, body,
    near, emitAt, open, unlock, clamp } = E;
  const base = (p, h = 16) => ({ x: p.x * 16, y: p.y * 16 - h });
  const here = (s, e) => { e.active = open(s, e.mark); };
  register('door', {
    params: { mark, h: range(1, 10) },
    check(p, cols, rows, fail) { if (p.y < p.h) fail('puerta fuera del mapa'); },
    create: p => ({ ...base(p, p.h * 16), h: p.h * 16 }),
    pose: here,
    solid: (s, e) => !open(s, e.mark)
  });
  register('key', {
    size: [12, 12], params: { mark }, trigger: true,
    touch(s, e, b) { if (near(b, e, 13)) unlock(s, e); },
    draw(s, e, emit) { if (!open(s, e.mark)) emit(e); }
  });

  // El pestillo queda echado. Ni mover la caja ni llegar más tarde con el
  // segundo mando vuelven a cerrar una puerta sobre el compañero.
  register('plate', {
    size: [16, 4], params: { mark }, trigger: true, pose: here,
    after(s, e) {
      if (!e.active && s.boxes.some(b => !b.lost && !b.vy &&
        Math.abs(b.y + b.h - e.y - e.h) < .1 && Math.abs(b.x - e.x) < 10)) unlock(s, e);
    }
  });

  function loseBox(s, e) {
    if (e.lost) return;
    emitAt(s, 'box', e);
    e.lost = s.tick + 36;
    e.vy = 0;
  }
  register('box', {
    params: { spring: optional(bit) },
    create: p => ({ spring: !!p.spring, lost: 0, vy: 0, pushed: -60 }),
    state: { x: pixel, y: pixel, vy: range(0, 420, true), lost: frame, pushed: range(-60, 0x7fffffff) },
    solid: (s, e) => !e.lost,
    step(s, e, fx) {
      if (e.lost) {
        if (s.tick < e.lost) return;
        const home = { ...base(e.spec), w: 16, h: 16 };
        if (s.players.some(b => !b.mode && !b.dig && inside(body(b), home)) ||
          s.boxes.some(b => b !== e && !b.lost && inside(b, home))) return;
        Object.assign(e, home, { lost: 0 });
        emitAt(s, 'box', e);
      }
      const speed = Math.min(e.vy + 1150 / 60, 420);
      // Bajo una caja que cae siempre queda una salida lateral.
      if (s.players.some(b => !b.mode && !b.dig && b.y > e.y + e.h &&
          inside(body(b), { ...e, y: e.y + speed / 60 }))) {
        e.vy = 0;
        return;
      }
      const land = fx.moveBox(s, e, 0, speed / 60);
      if (land && e.vy > 120) emitAt(s, 'box', e);
      e.vy = land ? 0 : speed;
      if (e.y > s.height + 16 || s.entities.some(a =>
        (a.kind === 'water' || a.kind === 'spike') && inside(a, e))) loseBox(s, e);
    },
    land(s, e, b, fx) { if (e.spring) fx.launch(s, b, 585, 'spring'); },
    draw(s, e, emit) { if (!e.lost) emit(e); }
  });

  register('twig', {
    params: { w: range(1, 5), delay: range(24, 180) }, check: span,
    create: p => ({ x: p.x * 16, y: p.y * 16, w: p.w * 16, h: 6, start: -1 }),
    state: { start: frame },
    pose(s, e) {
      const elapsed = e.start < 0 ? 0 : s.tick - e.start;
      e.warn = clamp(elapsed / e.spec.delay, 0, 1);
      e.active = elapsed >= e.spec.delay;
    },
    step(s, e) {
      if (e.start >= 0 && s.tick - e.start >= e.spec.delay + 90) e.start = -1;
    },
    platform: (s, e) => !e.active,
    land(s, e) {
      if (e.start !== -1) return;
      e.start = s.tick;
      emitAt(s, 'crack', e);
    }
  });

  register('water', {
    params: { w: width, h: range(1, 16), dir }, check(p, cols, rows, fail) {
      span(p, cols, rows, fail);
      if (p.y + p.h > rows) fail('río fuera del mapa');
    },
    create: p => ({ x: p.x * 16, y: p.y * 16, w: p.w * 16, h: p.h * 16 }),
    touch(s, e, b, fx) {
      if (b.x < e.x || b.x >= e.x + e.w || b.y <= e.y || b.y - 10 >= e.y + e.h) return;
      if (b.y > e.y + 11) {
        fx.signal(s, b, 'splash');
        fx.hit(s, b, true);
      } else b.vx = clamp(b.vx + e.dir * 15, -140, 140);
    }
  });
  register('log', {
    params: { w: range(2, 5), delay: range(24, 180), dir, speed: range(5, 65) },
    check: span,
    create: p => ({ x: p.x * 16, y: p.y * 16, w: p.w * 16, h: 7, start: -1 }),
    state: { start: frame },
    pose(s, e) {
      const t = e.start < 0 ? 0 : s.tick - e.start;
      const { delay, speed, dir, y } = e.spec;
      const sink = f => clamp(Math.min((f - delay) / 35, (delay + 134 - f) / 35), 0, 1) * 32;
      // La corriente mueve el tronco y a su ocupante por igual. Retorna
      // sumergido, antes de que el siguiente jugador pueda subirse.
      const drift = f => Math.max(0, Math.min(f, delay, (delay + 95 - f) * delay / 60)) * dir * speed / 60;
      e.dx = drift(t) - drift(t - 1);
      e.x = e.spec.x * 16 + drift(t);
      e.dy = sink(t) - sink(t - 1);
      e.warn = clamp(t / delay, 0, 1);
      e.active = t >= delay + 31 && t < delay + 134;
      e.y = y * 16 + sink(t);
    },
    step(s, e) {
      if (e.start >= 0 && s.tick - e.start >= e.spec.delay + 134) e.start = -1;
    },
    platform: (s, e) => !e.active,
    land(s, e) {
      if (e.start !== -1) return;
      e.start = s.tick;
      emitAt(s, 'log', e);
    }
  });

  // El taladro se detiene al borde del descanso. Otro motor puede arrancar
  // más adelante. Al recuperar el buzón se reconstruye el corte del terreno.
  register('drill', {
    params: { end: range(1, 255), trigger: range(1, 255), delay: range(35, 360), speed: range(35, 113) },
    check(p, cols, rows, fail) {
      if (p.x >= p.trigger || p.trigger >= p.end || p.end >= cols) fail('recorrido de excavadora inválido');
    },
    create: p => ({ x: p.x * 16 - 32, y: 0, w: 32, h: p.y * 16, start: -1, dir: 1, front: p.x * 16 }),
    state: { start: frame, front: pixel }, underground: true,
    pose(s, e) {
      const p = e.spec, t = e.start < 0 ? 0 : s.tick - e.start;
      e.warn = e.start >= 0 && t < p.delay ? (t + 1) / p.delay : 0;
      e.active = t >= p.delay;
      e.x = e.front - e.w;
      if (e.active) s.edge = Math.max(s.edge, e.x + e.w);
    },
    step(s, e) {
      if (!e.active) return;
      // Recupera terreno fuera de cámara. En pareja se toma como referencia
      // al último conejo que sigue en pie. Nunca alcanza de golpe el grupo.
      let gap = Infinity;
      for (const b of s.players) if (!b.mode) gap = Math.min(gap, b.x - e.front);
      const speed = e.spec.speed + clamp((gap - 128) * 2, 0, 70);
      e.front = Math.min(e.spec.end * 16, e.front + speed / 60);
      e.x = e.front - e.w;
      s.edge = Math.max(s.edge, e.front);
    },
    draw(s, e, emit) { if (e.start >= 0) emit(e); },
    touch(s, e, b, fx) {
      if (e.start < 0 && b.x >= e.spec.trigger * 16) {
        // Guarda el descanso aunque se atraviese de un salto. Nunca se
        // recupera un punto ya alcanzado por este frente.
        const post = s.entities.find(a => a.kind === 'post' && a.x >= e.spec.x * 16 && a.x < e.spec.trigger * 16);
        if (post && !post.lit) { s.nextPost = post.i; return; }
        e.start = s.tick;
        emitAt(s, 'drill', e);
      }
      if (e.active && b.x < e.x + e.w) fx.hit(s, b, true);
    }
  });
})(typeof module !== 'undefined' ? require('./story-entities.js') : PCStoryEntities);

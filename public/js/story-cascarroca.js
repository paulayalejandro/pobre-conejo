/* Cascarroca. El casco aguanta los saltos. En cada descanso se ilumina
   por debajo y queda al alcance del impulso de salida de la veta. */
(E => {
  'use strict';
  const { register, range, frame, mark, span, clamp, emitAt, unlock, inside, body } = E;
  const cycle = 630;
  const times = [
    [36, 174, 305],  // fijar el blanco, dejar leer la sombra y soltar una piedra
    [286],           // la segunda pasada va acompañada de una piedra
    [60, 220, 330]   // el taladro atraviesa ahora las dos capas
  ];
  const smooth = t => Math.max(0, Math.min(1, t));
  function warn(e, x, y, w, h, k) {
    e.warn = Math.max(e.warn, k);
    e.attacks.push({ kind: 'warning', x, y, w, h, warn: k });
  }
  function fall(e, dt, deep) {
    const floor = e.spec.y * 16;
    const top = floor - 116, bottom = floor + (deep ? 48 : 0);
    if (dt < 0 || dt > 105) return;
    if (dt < 63) {
      warn(e, e.aim - 10, top, 20, bottom - top, (dt + 1) / 63);
    } else {
      const travel = (dt - 63) * 5;
      if (top + travel > bottom) return;
      e.attacks.push({ kind: 'rock', x: e.aim - 8, y: Math.min(top + travel, bottom - 16), w: 16, h: 16, dir: 1, deep });
    }
  }
  function sweep(e, dt, dir, deep) {
    const floor = e.spec.y * 16, left = e.spec.x * 16, width = e.spec.w * 16;
    const y = floor + (deep ? 3 : -10);
    if (dt < 0 || dt >= 162) return;
    if (dt < 64) {
      warn(e, left, y - 2, width, deep ? 46 : 13, (dt + 1) / 64);
      return;
    }
    const k = (dt - 64) / 98;
    const x = left + (width - 14) * (dir === 1 ? k : 1 - k);
    for (let i = 0; i < (deep ? 3 : 1); i++) {
      e.attacks.push({ kind: 'wave', x, y: y + i * 16, w: 14, h: 10, dir, deep });
    }
  }
  function pose(s, e) {
    const p = e.spec, floor = p.y * 16;
    const elapsed = e.start < 0 ? 0 : s.tick - e.start;
    const lap = Math.floor(elapsed / cycle), t = elapsed % cycle;
    e.defeated = e.hits === 6;
    e.stunned = lap === e.last;
    e.phase = Math.min(2, Math.floor((e.hits - Number(e.stunned)) / 2));
    e.turn = t;
    e.lap = lap;
    e.active = !e.defeated && !e.stunned && t >= 462 && t < 608;
    e.warn = 0;
    e.attacks = [];
    // Las posiciones de descanso alternan de orilla y se acercan al centro.
    const left = p.x * 16 + 8, right = left + (p.w - 1) * 16;
    const side = lap % 2 ? -1 : 1;
    const stop = side > 0 ? right : left, other = side > 0 ? left : right;
    const edge = stop - side * 32;
    const rest = stop - side * (3 + e.phase) * 16;
    const approach = smooth((t - 369) / 88);
    let cx = edge + (rest - edge) * approach;
    let above = 53 + Math.sin(t * .045) * 5;
    let dash = false;
    e.dir = -side;
    if (e.start >= 0 && !e.defeated) {
      for (const [i, start] of times[e.phase].entries()) {
        fall(e, t - start, e.phase === 2 || (e.phase === 0 && i === 1));
      }
      if (e.phase === 1) {
        const d = t - 20;
        if (d >= 0 && d < 64) warn(e, left - 8, floor - 27, p.w * 16, 27, (d + 1) / 64);
        if (d >= 0 && d < 240) {
          const k = smooth((d - 64) / 94);
          cx = edge + (other + side * 32 - edge) * k;
          above *= (1 - smooth(d / 64)) + smooth((d - 158) / 82);
          dash = d >= 64 && d <= 158;
        } else if (d >= 240 && d < 349) {
          cx = other + side * 32 + (edge - other - side * 32) * smooth((d - 240) / 109);
        }
        sweep(e, t - 182, side, false);
      } else if (e.phase === 2) {
        sweep(e, t - 5, -side, true);
        sweep(e, t - 140, side, false);
        sweep(e, t - 270, -side, true);
      }
    }
    // La grúa cruza la sala entre dos pases, sin saltar de una orilla a otra.
    if (lap && t < 63) {
      const previous = Math.floor((e.hits - (e.last === lap - 1 ? 1 : 0)) / 2);
      const from = other + side * (3 + previous) * 16;
      const k = t / 63;
      cx = from + (cx - from) * k;
      above = 22 + (above - 22) * k + 21 * Math.sin(Math.PI * k);
    }
    e.dash = dash;
    e.x = cx - e.w / 2;
    e.y = floor - e.h - (above * (1 - approach) + 22 * approach);
    if (e.stunned) e.y -= 18 + Math.sin(t * .14) * 4;
  }
  register('boss', {
    size: [36, 28], params: { w: range(14, 19), mark }, trigger: true, underground: true,
    check(p, cols, rows, fail) {
      span(p, cols, rows, fail);
      if (p.y < 8 || p.y + 3 > rows) fail('falta espacio en la arena');
    },
    create: p => ({ hits: 0, start: -1, last: -1, aim: p.x * 16 + 8 }),
    state: { hits: range(0, 6), start: frame, last: frame, aim: range(0, 4096) },
    pose,
    step(s, e) {
      if (e.defeated || e.start < 0) return;
      const t = e.turn, starts = times[e.phase];
      if (starts.includes(t)) {
        const alive = s.players.filter(b => !b.mode);
        const b = alive[(e.lap + starts.indexOf(t)) % alive.length];
        if (b) e.aim = clamp(Math.round(b.x), e.spec.x * 16, (e.spec.x + e.spec.w) * 16);
        pose(s, e);
      }
      if (starts.includes(t - 63)) emitAt(s, 'rock', e);
      if ((e.phase === 1 && [84, 246].includes(t)) || (e.phase === 2 && [69, 204, 334].includes(t))) emitAt(s, 'wave', e);
      if (t === 462) emitAt(s, 'stun', e);
      if (t === 0 && e.last === e.lap - 1 && !(e.hits % 2)) emitAt(s, 'phase', e);
    },
    touch(s, e, b, fx) {
      if (e.defeated) return;
      if (e.start < 0) {
        if (b.x >= (e.spec.x + 1) * 16) {
          // Si se saltó por encima del último buzón, registrarlo antes
          // de arrancar la grúa. El reintento conserva el aviso inicial.
          const post = s.entities.find(p => p.kind === 'post' && p.x < e.spec.x * 16 && p.x >= (e.spec.x - 4) * 16);
          if (post && !post.lit) { s.nextPost = post.i; return; }
          e.start = s.tick;
          emitAt(s, 'boss', e);
        }
        return;
      }
      for (const a of e.attacks) {
        if (a.kind === 'warning' || (b.dig && !a.deep) || (a.kind === 'wave' && a.deep && !b.dig)) continue;
        if (inside(body(b), a)) fx.hit(s, b);
      }
      if (b.mode || b.dig) return;
      if (e.dash && inside(body(b), { x: e.x + 3, y: e.y + 2, w: e.w - 6, h: e.h - 2 })) fx.hit(s, b);
      if (e.active && b.burst && b.vy < 0 && Math.abs(b.x - e.x - 18) < 23 &&
          b.y >= e.y + 15 && b.y - 10 < e.y + 28) {
        // Solo una entrega por turno, incluso con dos salidas simultáneas.
        e.hits++;
        e.last = e.lap;
        pose(s, e);
        b.burst = false;
        b.vy = -215;
        b.inv = 60;
        if (e.defeated) unlock(s, e);
        else emitAt(s, 'boss', e);
      }
    },
    draw(s, e, emit) {
      if (!e.defeated) {
        for (const item of e.attacks) emit(item);
        emit(e);
      }
    }
  });
})(typeof module !== 'undefined' ? require('./story-entities.js') : PCStoryEntities);

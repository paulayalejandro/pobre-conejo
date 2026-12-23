/* Motor de Historia. Una llamada = 1/60 s. Solo muta la partida que recibe.
   No hay navegador, reloj de pared, aleatoriedad, persistencia ni sonido aquí. */
const PCStorySim = (() => {
  'use strict';
  const node = typeof module !== 'undefined';
  const levels = node ? require('./story-levels.js') : PCStoryLevels;
  const E = node ? require('./story-entities.js') : PCStoryEntities;
  const { types, clamp, inside, body } = E;
  const LEFT = 1, RIGHT = 2, JUMP = 4, DOWN = 8;
  const RUN = 118, GRAVITY = 1150, JUMP_SPEED = 345;
  const controls = { LEFT, RIGHT, JUMP, DOWN };
  const cell = (s, x, y) => x * 16 + 16 <= s.edge ? '.' : s.map.rows[y]?.[x];
  const wall = c => c === '#' || c === 'X' || c === ':';
  const signal = (s, b, kind) => s.events.push({ kind, player: b.i, x: b.x, y: b.y });

  function rabbit(i, x, y, input = 0) {
    return {
      i, x, y, f: 1, vx: 0, vy: 0, on: true, air: true, co: 5, buffer: 0, input,
      platform: -1, pass: false, drop: 0, spring: false, burst: false, dig: null, inv: 0, mode: 0,
      act: 1, st: 0, an: 0, skin: 0, squash: 0, bubbleAge: 0
    };
  }
  function create(level, count = 1) {
    if (count !== 1 && count !== 2) throw new RangeError('Se esperan uno o dos jugadores');
    const map = levels.load(level), { width, height, spawn, exit, bubble } = map;
    const entities = map.specs.map(E.create);
    const list = kind => entities.filter(e => e.kind === kind);
    const s = {
      map, level, width, height, exit, bubble, entities, events: [],
      players: Array.from({ length: count }, (_, i) => rabbit(i, spawn.x + i * 7, spawn.y)),
      coins: list('carrot'), seed: list('seed')[0], boxes: list('box'), boss: list('boss')[0],
      moving: entities.filter(e => types[e.kind].obstacle),
      tick: 0, elapsed: 0, time: 0, flags: 0, post: -1, nextPost: -1, deaths: 0, freeze: 0,
      done: false, found: false, carrots: 0, talking: false, saved: null
    };
    pose(s);
    s.saved = save(s);
    return s;
  }

  function pose(s) {
    s.edge = 0;
    for (const e of s.entities) types[e.kind].pose(s, e);
  }
  function save(s) {
    return {
      tick: s.tick, flags: s.flags, post: s.post,
      state: s.entities.map(e => types[e.kind].fields.map(([name]) => e[name]))
    };
  }
  function restore(s) {
    const { tick, flags, post, state } = s.saved;
    Object.assign(s, { tick, flags, post, nextPost: -1, freeze: 0 });
    for (const e of s.entities) {
      // Lo recogido se conserva. Un reintento nunca genera un segundo abono.
      if (e.kind === 'carrot' || e.kind === 'seed') continue;
      types[e.kind].fields.forEach(([name], n) => { e[name] = state[e.i][n]; });
    }
    pose(s);
    const p = s.entities[post], origin = p ? { x: p.x + 8, y: p.y + 16 } : s.map.spawn;
    for (const b of s.players) {
      const fresh = rabbit(b.i, origin.x + 7 * b.i, origin.y, b.input);
      Object.assign(b, fresh, { inv: 60, skin: b.skin });
    }
    s.events.push({ kind: 'restore', ...origin });
  }

  function launch(s, b, speed, kind) {
    b.vy = -speed;
    b.on = false;
    b.pass = false;
    b.platform = -1;
    b.co = b.buffer = b.drop = 0;
    b.spring = kind === 'spring' || kind === 'emerge';
    b.burst = kind === 'emerge';
    if (b.spring) b.air = true;
    b.squash = -8;
    signal(s, b, kind);
  }
  function hit(s, b, fatal = false) {
    if (b.mode || s.freeze || (!fatal && b.inv > 0)) return;
    b.mode = 2;
    b.dig = null;
    b.bubbleAge = 0;
    b.on = false;
    b.vx = b.vy = 0;
    b.x = clamp(b.x, 8, s.width - 8);
    b.y = clamp(b.y, 15, s.height - 8);
    signal(s, b, 'hit');
    if (s.players.every(p => p.mode)) {
      s.freeze = 12;
      s.deaths++;
    } else signal(s, b, 'bubble');
  }
  function floatBubble(s, b, mask) {
    const other = s.players[1 - b.i];
    if (!other || other.mode) return;
    b.bubbleAge++;
    if (b.bubbleAge < 15) return;
    const dx = other.x - b.x, dy = other.y - b.y;
    const distance = Math.hypot(dx, dy);
    if (!other.dig && distance <= 24) {
      const fresh = rabbit(b.i, other.x, other.y, mask);
      Object.assign(b, fresh, { skin: b.skin, inv: 96, vy: -145, on: false });
      signal(s, b, 'save');
      return;
    }
    // La burbuja puede atravesar muros, pero sale en una posición ya habitable.
    const steerX = !!(mask & RIGHT) - !!(mask & LEFT), steerY = !!(mask & DOWN) - !!(mask & JUMP);
    const pull = distance > 140 ? 3.4 : b.bubbleAge > 65 ? 1.65 : .45;
    b.x = clamp(b.x + clamp(dx / 20, -pull, pull) + steerX * 1.8, 8, s.width - 8);
    b.y = clamp(b.y + clamp(dy / 20, -pull, pull) + steerY * 1.8, 14, s.height - 8);
    b.an += 1 / 60;
  }

  // Solo se consultan las casillas que ocupa el cuerpo y los sólidos móviles.
  function contacts(s, rect, omit, includePlatforms, visit) {
    const right = Math.floor((rect.x + rect.w - .000001) / 16);
    const bottom = Math.floor((rect.y + rect.h - .000001) / 16);
    for (let y = Math.floor(rect.y / 16); y <= bottom; y++) {
      for (let x = Math.floor(rect.x / 16); x <= right; x++) {
        const c = cell(s, x, y);
        if (wall(c) || (includePlatforms && c === '=')) visit(x * 16, y * 16, 16, 16, c === '=', -1);
      }
    }
    for (const e of s.moving) {
      if (e === omit || !inside(rect, e)) continue;
      const t = types[e.kind], solid = t.solid(s, e);
      if (solid || (includePlatforms && t.platform(s, e))) visit(e.x, e.y, e.w, e.h, !solid, e.i);
    }
  }
  function moveBox(s, box, dx, dy) {
    let x = clamp(box.x + dx, 0, s.width - box.w), y = box.y + dy, blocked = false;
    const rect = { x, y, w: box.w, h: box.h };
    contacts(s, rect, box, dy > 0, (px, py, w, h, pass) => {
      if (pass && box.y + box.h > py + .01) return;
      if (dx) x = dx > 0 ? Math.min(x, px - box.w) : Math.max(x, px + w);
      if (dy) y = dy > 0 ? Math.min(y, py - box.h) : Math.max(y, py + h);
      blocked = true;
    });
    if (dx && s.players.some(p => !p.mode && !p.dig && inside(body(p), { ...rect, x, y })
      && (dx > 0 ? p.x > box.x : p.x < box.x))) return true;
    box.x = x;
    box.y = y;
    return blocked;
  }
  function enter(s, b) {
    const x = Math.floor(b.x / 16), y = Math.round(b.y / 16);
    if (!b.on || cell(s, x, y) !== ':' || Math.abs(b.y - y * 16) > .05) return false;
    b.dig = { x, y, dx: 0, dy: 0, left: 0, turn: 0 };
    b.x = x * 16 + 8;
    b.y = y * 16 + 13;
    b.buffer = b.co = b.vx = b.vy = b.drop = 0;
    b.air = true;
    b.on = b.spring = b.pass = false;
    b.platform = -1;
    signal(s, b, 'dig');
    return true;
  }
  function tunnel(s, b, mask, pressed) {
    const t = b.dig;
    if (pressed) t.turn = pressed;
    if (!t.left) {
      // Hasta seis pasos de margen para pulsar antes de una esquina. Una
      // dirección nueva gana a la que se mantiene y solo se usa una vez.
      const horizontal = t.turn & (LEFT | RIGHT) || mask;
      const upDown = t.turn & (JUMP | DOWN) || mask;
      const side = !!(horizontal & RIGHT) - !!(horizontal & LEFT);
      const vertical = !!(upDown & DOWN) - !!(upDown & JUMP);
      const preferV = t.turn & (DOWN | JUMP);
      const choices = [[side, 0], [0, vertical]];
      // Si se pulsan salto y dirección hacia una abertura lateral, esa
      // salida tiene prioridad sobre seguir subiendo por la misma veta.
      const lateral = side && (upDown & JUMP) && cell(s, t.x + side, t.y) === '.';
      if (!lateral && (preferV || (upDown & JUMP && !t.turn))) choices.reverse();
      t.turn = 0;
      for (const [dx, dy] of choices) {
        if (!dx && !dy) continue;
        const c = cell(s, t.x + dx, t.y + dy);
        if (c === ':') {
          if ((t.dx || t.dy) && (t.dx !== dx || t.dy !== dy)) signal(s, b, 'turn');
          Object.assign(t, { dx, dy, left: 6 });
          if (dx) b.f = dx;
          break;
        }
        if (!(upDown & JUMP) || !c || wall(c) || dy > 0) continue;
        const x = (t.x + dx) * 16 + 8, y = (t.y + dy + 1) * 16;
        if (s.moving.some(e => types[e.kind].solid(s, e) && inside(e, body({ x, y })))) continue;
        Object.assign(b, { x, y, dig: null, vx: (dx || side) * RUN });
        launch(s, b, 390, 'emerge');
        return;
      }
    }
    if (t.left) {
      t.left--;
      const k = 1 - t.left / 6;
      b.x = (t.x + k * t.dx) * 16 + 8;
      b.y = (t.y + k * t.dy) * 16 + 13;
      if (!t.left) { t.x += t.dx; t.y += t.dy; }
    }
    b.st = t.left ? 1 : 0;
  }

  function horizontal(s, b, dx) {
    b.x = clamp(b.x + dx, 3.5, s.width - 3.5);
    for (const box of s.boxes) {
      if (!dx || box.lost || !inside(body(b), box)) continue;
      const push = dx > 0 ? b.x + 3.5 - box.x : b.x - 3.5 - box.x - box.w;
      if (Math.abs(push) > Math.abs(dx) + .1) continue;
      const before = box.x;
      moveBox(s, box, push, 0);
      if (box.x !== before) {
        if (s.tick - box.pushed > 12) signal(s, b, 'push');
        box.pushed = s.tick;
      }
    }
    const original = b.x;
    contacts(s, body(b), null, false, (x, y, w) => {
      if (dx) b.x = dx > 0 ? Math.min(b.x, x - 3.5) : Math.max(b.x, x + w + 3.5);
    });
    if (b.x !== original) b.vx = 0;
  }
  function vertical(s, b) {
    const prev = b.y, wasOn = b.on;
    b.vy = Math.min(420, b.vy + GRAVITY / 60);
    b.y += b.vy / 60;
    b.on = b.pass = false;
    b.platform = -1;
    const falling = b.vy >= 0;
    contacts(s, body(b), null, falling && !b.drop, (x, y, w, h, pass, index) => {
      if (falling && prev <= y + .01 && b.y >= y) {
        b.y = y;
        b.on = b.air = true;
        b.burst = b.spring = false;
        b.pass = pass;
        b.platform = index;
      }
      if (!falling && prev - 10 >= y + h - .01) {
        b.y = Math.max(b.y, y + h + 10);
        b.vy = 0;
      }
    });
    if (b.y < 10) { b.y = 10; b.vy = 0; }
    if (b.on) {
      if (!wasOn && b.vy > 140) {
        b.squash = 7;
        signal(s, b, 'land');
      }
      b.vy = 0;
      if (b.platform >= 0) {
        const e = s.entities[b.platform];
        types[e.kind].land(s, e, b, fx);
      }
    } else if (b.y > s.height + 16) hit(s, b, true);
  }
  function player(s, b, mask) {
    const pressed = mask & ~b.input;
    b.input = mask;
    if (b.mode) { floatBubble(s, b, mask); return; }
    b.an += 1 / 60;
    b.squash -= Math.sign(b.squash);
    if (b.inv) b.inv--;
    if (b.dig) { tunnel(s, b, mask, pressed); return; }
    if ((mask & DOWN) && !(mask & JUMP) && enter(s, b)) return;
    if (b.drop) b.drop--;
    if ((mask & DOWN) && b.on && b.pass) {
      b.pass = b.on = false;
      b.co = 0;
      b.drop = 12;
    }
    const side = !!(mask & RIGHT) - !!(mask & LEFT);
    if (side) b.f = side;
    const a = (b.on ? 2200 : 1500) / 60;
    b.vx += clamp(side * RUN - b.vx, -a, a);
    b.buffer = pressed & JUMP ? 7 : Math.max(0, b.buffer - 1);
    b.co = b.on ? 5 : Math.max(0, b.co - 1);
    if (b.buffer && b.co) launch(s, b, JUMP_SPEED, 'jump');
    else if (b.buffer && b.air) {
      b.air = false;
      launch(s, b, JUMP_SPEED, 'double');
    }
    if (!(mask & JUMP) && !b.spring) b.vy = Math.max(-150, b.vy);
    const ride = b.on && b.platform >= 0 ? s.entities[b.platform] : null;
    horizontal(s, b, b.vx / 60 + (ride?.dx || 0));
    if (ride?.dy) b.y += ride.dy;
    vertical(s, b);
    b.st = !b.on ? 2 : Math.abs(b.vx) > 10 ? 1 : 0;
    if (b.st === 1 && s.tick % 8 === 0) signal(s, b, 'dust');
  }

  function blocked(s, rect) {
    let result = false;
    contacts(s, rect, null, false, () => { result = true; });
    return result;
  }
  const fx = { hit, launch, moveBox, cell, wall, signal, blocked };
  function step(s, inputs = []) {
    s.events.length = 0;
    if (s.done) return s;
    s.time = ++s.elapsed / 60;
    if (s.freeze) {
      if (!--s.freeze) restore(s);
      return s;
    }
    s.tick++;
    s.talking = false;
    s.nextPost = -1;
    pose(s);
    for (const e of s.entities) types[e.kind].step(s, e, fx);
    for (const b of s.players) player(s, b, inputs[b.i] & 15);
    for (const e of s.entities) {
      const t = types[e.kind];
      for (const b of s.players) {
        if (!b.mode && (!b.dig || t.underground)) t.touch(s, e, b, fx);
      }
      t.after(s, e, fx);
    }
    if (s.freeze) return s;
    if (s.nextPost >= 0) {
      s.post = s.nextPost;
      s.entities[s.post].lit = 1;
      s.saved = save(s);
      E.emitAt(s, 'post', s.entities[s.post]);
    }
    const atGoal = b => !b.mode && !b.dig && Math.hypot(b.x - s.bubble.x, b.y - s.bubble.y) <= (s.players.length === 2 ? 26 : 20);
    if ((!s.boss || s.boss.defeated) && s.players.every(atGoal)) {
      s.done = true;
      s.events.push({ kind: 'rescue', ...s.bubble });
    }
    return s;
  }

  return { create, step, pose, restore, controls };
})();
if (typeof module !== 'undefined') module.exports = PCStorySim;

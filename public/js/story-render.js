/* Cámara y efectos expresados en píxeles lógicos. No cambian el plano físico. */
function PCStoryRender({ cx: g, drawB, blit, CAR }, divine) {
  const art = PCStoryScenery,
    { types, clamp } = PCStoryEntities;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cameras = [{}, {}];
  let current,
    split = false,
    shake = 0,
    dust = [],
    flags = 0,
    deliveries = [],
    readUntil = 0,
    oldDeaths = 0;
  function effects(s) {
    if (reduced.matches) return;
    for (const e of s.events) {
      if (e.kind === 'hit' || e.kind === 'crush' || e.kind === 'boss') shake = 6;
      const count = {
        land: 6,
        dust: 2,
        jump: 4,
        double: 6,
        emerge: 9,
        dig: 7,
        spring: 7,
        save: 10,
        seed: 12,
        carrot: 5,
        hit: 12,
        post: 8,
      }[e.kind];
      for (let i = 0; i < count; i++) {
        const k = i * 2.4 + s.tick;
        dust.push({
          x: e.x,
          y: e.y - 2,
          vx: Math.cos(k) * 42,
          vy: -22 - Math.abs(Math.sin(k)) * 51,
          age: 0,
          c: ['seed', 'carrot'].includes(e.kind) ? '#ffde65' : i % 2 ? '#fff5ce' : '#a0f4dc',
        });
      }
    }
  }
  function update(s, c, focus, w, dt, reset) {
    let x = 0,
      y = 0;
    for (const b of focus) {
      x += b.x + (b.dig ? 0 : clamp(b.vx * 0.34, -38, 38));
      y += b.y + (b.dig ? 0 : clamp(b.vy * 0.1, -15, 37));
    }
    x = x / focus.length - w / 2;
    y = y / focus.length - 105;
    if (s.boss?.start >= 0 && !s.boss.defeated && w === 320 && focus.every((b) => b.x >= s.boss.spec.x * 16 - 4)) {
      x = (s.boss.spec.x + s.boss.spec.w / 2) * 16 - w / 2;
      y = s.boss.spec.y * 16 - 122;
    }
    const k = reset || reduced.matches ? 1 : 1 - Math.exp(-9 * dt);
    const v = reset ? 1 : 1 - Math.exp(-13 * dt);
    c.x = clamp(reset ? x : c.x + (x - c.x) * k, 0, s.width - w);
    c.y = clamp(reset ? y : c.y + (y - c.y) * v, 0, s.height - 180);
    for (const b of focus) {
      c.x = clamp(c.x, b.x - w + 22, b.x - 22);
      c.y = clamp(c.y, b.y - 155, b.y - 34);
    }
    c.x = clamp(c.x, 0, s.width - w);
    c.y = clamp(c.y, 0, s.height - 180);
  }
  function rabbit(s, b) {
    g.save();
    if (b.dig) art.dig(g, b.x, b.y - 5, s.time, reduced.matches);
    const f = reduced.matches || b.mode ? 0 : b.squash * 0.016;
    g.translate(b.x, b.y);
    if (b.dig) g.scale(0.8, 0.8);
    else g.scale(1 + f, 1 - f);
    g.translate(-b.x, -b.y);
    drawB(b, divine(b.i), s.time, s.players);
    g.restore();
    if (s.players.length > 1 && !b.mode) {
      const x = Math.round(b.x),
        y = Math.round(b.y) - 24;
      g.fillStyle = '#201731';
      g.fillRect(x - 4, y - 4, 9, 6);
      g.fillStyle = b.i ? '#ffbf6f' : '#a7f9fa';
      g.fillRect(x - 2, y - 2, 5, 2);
      g.fillRect(x - 1, y, 3, 2);
    }
  }
  // Los sellos comparten la silueta y el color de sus respectivas
  // cerraduras. También se animan en el invitado al recibir las marcas.
  function deliver(s, dt) {
    for (const k of s.entities) {
      if (k.kind !== 'key' || !(s.flags & ~flags & (1 << k.mark))) continue;
      for (const d of s.entities) {
        if (d.kind === 'door' && d.mark === k.mark) deliveries.push({ k, d, age: 0 });
      }
    }
    flags = s.flags;
    for (const a of deliveries) a.age += dt;
    deliveries = deliveries.filter((a) => a.age < 1.35);
  }
  function drawView(s, c, w, left) {
    const x = Math.round(c.x + (shake ? Math.sin(shake * 4) * shake * 0.45 : 0)),
      y = Math.round(c.y);
    g.save();
    g.translate(left, 0);
    g.beginPath();
    g.rect(0, 0, w, 180);
    g.clip();
    art.backdrop(g, s.level.id, x, y, s.time, reduced.matches);
    g.translate(-x, -y);
    const emit = (e) => {
      if (e.x + e.w < x - 16 || e.x > x + w + 16 || e.y + e.h < y - 16 || e.y > y + 196) return;
      if (e.kind === 'carrot') blit(CAR, e.x + 6, e.y + 5);
      else art.entity(g, e, s.time, reduced.matches);
    };
    g.save();
    if (s.edge) {
      g.beginPath();
      g.rect(s.edge, y, s.width, 180);
      g.clip();
    }
    for (const e of s.entities) if (e.kind === 'water') emit(e);
    art.terrain(g, s.map, { x, y, w, h: 180 });
    for (const e of s.entities) if (e.kind !== 'water' && e.kind !== 'drill') types[e.kind].draw(s, e, emit);
    if (!s.done)
      drawB(
        { ...s.bubble, i: 1, f: -1, st: 0, act: 1, mode: 2, an: reduced.matches ? 0 : s.time },
        false,
        s.time,
        s.players,
      );
    g.restore();
    for (const e of s.entities) {
      if (e.kind !== 'drill' || e.start < 0) continue;
      emit(e);
      if (e.front < x + 24 && e.front < e.spec.end * 16 && e.spec.trigger * 16 < x + w) {
        // El aviso es visible desde el primer paso aunque la máquina
        // esté detrás del borde izquierdo de una de las dos cámaras.
        const u = x + 3,
          v = y + 73;
        g.fillStyle = '#241931';
        g.fillRect(u, v, 17, 29);
        g.fillStyle = e.warn ? '#ffcd56' : '#ff7169';
        g.fillRect(u + 2, v + 2, 13, 25);
        g.fillStyle = '#241931';
        g.fillRect(u + 7, v + 5, 3, 10);
        g.fillRect(u + 7, v + 17, 3, 3);
        for (let i = 0; i < 4; i++) g.fillRect(u + 5 + i, v + 23 - i, 7 - 2 * i, 1);
        for (let i = 0; i < 3; i++) {
          const a = v + 2 + 9 * i;
          g.fillStyle = '#241931';
          g.fillRect(u + 17, a, 4, 7);
          g.fillStyle = '#fff0cc';
          g.fillRect(u + 17, a + 1, 2, 5);
          g.fillRect(u + 19, a + 2, 2, 3);
        }
      }
    }
    for (const p of dust) {
      g.fillStyle = p.c;
      const r = p.age > 0.18 ? 1 : 2;
      g.fillRect(Math.round(p.x), Math.round(p.y), r, r);
    }
    for (const { k, d, age } of deliveries) {
      const f = reduced.matches ? 1 : clamp((age - 0.2) * 1.3, 0, 1);
      const x = k.x + (d.x + 2 - k.x) * f,
        y = k.y + (d.y + d.h - 20 - k.y) * f - 32 * Math.sin(Math.PI * f);
      if (f === 1) {
        g.fillStyle = '#87ffdf';
        g.fillRect(d.x, d.y + d.h - 2, d.w, 2);
      }
      emit({ ...k, x, y });
    }
    for (const b of s.players) rabbit(s, b);
    if (s.talking || s.elapsed < readUntil) {
      const n = s.entities.find((e) => e.kind === 'snail');
      const line = PCStoryDialogue.snail[s.level.id];
      const visible = n && n.x > x - 20 && n.x < x + w && n.y > y && n.y < y + 180;
      if (n && line && (visible || (!split && s.elapsed < readUntil))) {
        const nearby = visible && !deliveries.length;
        g.font = 'bold 9px sans-serif';
        g.textAlign = 'center';
        const width = Math.min(w - 6, Math.ceil(g.measureText(line).width) + 14);
        const u = clamp(n.x + 8, x + width / 2 + 3, x + w - width / 2 - 3),
          v = nearby ? clamp(n.y - 41, y + 4, y + 154) : y + 4;
        // Al saltar por el bocadillo, dejar el conejo y el apoyo a la vista.
        const clear = s.players.every((b) => Math.abs(b.x - u) > width / 2 + 9 || b.y < v || b.y - 18 > v + 20);
        const top = clear ? v : v < y + 50 ? y + 158 : y + 4;
        g.fillStyle = '#241931';
        g.fillRect(u - width / 2, top, width, 17);
        if (nearby && clear) g.fillRect(n.x + 4, v + 17, 5, 3);
        g.fillStyle = '#fff5cd';
        g.fillText(line, u, top + 11, width - 8);
      }
    }
    g.restore();
  }
  function draw(s, dt) {
    const alive = s.players.filter((b) => !b.mode),
      [a, b] = alive;
    const two = !!b && (Math.abs(a.x - b.x) > (split ? 195 : 246) || Math.abs(a.y - b.y) > (split ? 82 : 108));
    const reset = current !== s || two !== split || oldDeaths !== s.deaths;
    if (current !== s) {
      dust = [];
      shake = 0;
      flags = 0;
      deliveries = [];
    }
    // El chiste sigue dos segundos desde el encuentro aunque la cámara avance.
    if (current !== s || oldDeaths !== s.deaths) readUntil = 0;
    if (s.talking && !readUntil) readUntil = s.elapsed + 132;
    deliver(s, dt);
    current = s;
    oldDeaths = s.deaths;
    split = two;
    if (reduced.matches) {
      dust = [];
      shake = 0;
    }
    for (const p of dust) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }
    dust = dust.filter((p) => p.age < 0.29);
    shake = Math.max(0, shake - dt * 42);
    g.save();
    g.imageSmoothingEnabled = false;
    for (let i = 0; i < (split ? 2 : 1); i++) {
      const w = split ? 160 : 320;
      update(s, cameras[i], split ? [alive[i]] : alive.length ? alive : s.players, w, dt, reset);
      drawView(s, cameras[i], w, i * w);
    }
    if (split) {
      g.fillStyle = '#211632';
      g.fillRect(159, 0, 2, 180);
    }
    if (s.boss?.start >= 0 && !s.boss.defeated) {
      const e = s.boss;
      g.fillStyle = '#2d1f39';
      g.fillRect(120, 4, 80, 11);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i < e.hits ? '#5c4763' : e.active ? '#74ffcd' : '#ffb16c';
        g.fillRect(124 + 11 * i + Math.floor(i / 2) * 4, 7, 9, 5);
      }
    }
    g.restore();
  }
  return { draw, effects };
}

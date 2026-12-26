/* Medición de una ruta de Historia. Los ensayos de alcance y el recorrido usan
   el mismo motor y solo reciben mandos. No se toca la posición del jugador. */
'use strict';
const sim = require('../public/js/story-sim.js');
const { frames } = require('./story-replay.cjs');
const { RIGHT, JUMP, DOWN } = sim.controls;
const profiles = new Map();
const tile = 16;
const floor = 16;
const pct = (n) => Math.floor(n * 100) / 100;

// Alcance en vuelo libre. Suelo hasta la octava columna, luego vacío.
// Se explora en qué paso soltar y volver a pulsar para el segundo impulso.
// Se guarda cada trayectoria, no una caja con el mejor ancho y alto de dos vuelos.
function calibrate(kind) {
  if (profiles.has(kind)) return profiles.get(kind);
  const rows = Array.from({ length: 66 }, () => Array(48).fill('.'));
  rows[floor].fill('#', 0, 8);
  rows[floor - 1][2] = 'S';
  rows[2][42] = 'R';
  rows[3][42] = 'E';
  rows[2][45] = '*';
  if (kind === 'spring') rows[floor - 1][7] = 'J';
  if (kind === 'emerge') rows[floor][7] = ':';
  const lab = { id: 'Calibración', map: rows.map((r) => r.join('')).join('\n') };
  const arcs = [];
  for (let second = 0; second <= 80; second++) {
    if (kind === 'jump' && second === 1) continue;
    const s = sim.create(lab);
    const b = s.players[0];
    while (b.x < tile * 7 && s.elapsed < 90) sim.step(s, [RIGHT]);
    if (b.x < tile * 7 || (kind === 'spring' && !b.spring)) throw new Error('No se pudo calibrar el despegue');
    if (kind === 'emerge') {
      sim.step(s, [DOWN]);
      sim.step(s, [RIGHT | JUMP]);
      if (!b.burst) throw new Error('No se pudo calibrar la salida de madriguera');
    }
    const x0 = b.x,
      y0 = b.y;
    const arc = [[0, 0]];
    const jump = kind === 'jump';
    for (let i = 0; i < 185; i++) {
      const press = (jump || (second && i >= second)) && i !== second - 1;
      sim.step(s, [RIGHT | (press ? JUMP : 0)]);
      arc.push([b.x - x0, y0 - b.y]);
      if (b.y - y0 > 720) break;
    }
    arcs.push(arc);
  }
  profiles.set(kind, arcs);
  return arcs;
}

// Para superar la altura y llegar al otro apoyo deben bastar los dos ejes
// del MISMO vuelo. Se descartan los impulsos posteriores a caer bajo el destino.
const limits = new Map();
function reserve(kind, width, height, extra) {
  const key = kind + ' ' + height + ' ' + !!extra;
  if (!limits.has(key)) {
    const options = [];
    // No se regala un salto aéreo que el recorrido no haya utilizado.
    const paths = calibrate(kind);
    for (const arc of extra ? paths : paths.slice(0, 1)) {
      let peak = 0;
      for (let i = 1; i < arc.length; i++) {
        const [x, y] = arc[i];
        if (y < Math.min(0, height) && arc[i - 1][1] < Math.min(0, height)) break;
        if (y > arc[i - 1][1] && i > 1 && arc[i - 1][1] <= arc[i - 2][1]) peak = 0;
        peak = Math.max(peak, y);
        if (arc[i - 1][1] > height && y <= height) {
          options.push([x, peak]);
        }
      }
    }
    limits.set(key, options);
  }
  let best = Infinity,
    reach = 0,
    top = 0;
  for (const [x, y] of limits.get(key)) {
    const use = Math.max(width / x, height > 0 ? height / y : 0);
    if (use < best) {
      best = use;
      reach = x;
      top = y;
    }
  }
  return { margin: best === Infinity ? -100 : pct(100 * (1 - best)), reach: pct(reach), top: pct(top) };
}

// Apoyos transitables sin saltar. No se suma el voladizo de los pies, el
// tiempo de gracia ni el ancho de una celda ocupada por pinchos o por una caja.
function support(s, b) {
  const at = { x: b.x, y: b.y, l: b.x, r: b.x };
  if (b.platform >= 0) {
    const e = s.entities[b.platform];
    return { ...at, l: e.x, r: e.x + e.w };
  }
  const row = Math.round(b.y / tile),
    { rows } = s.map;
  const clear = (i) =>
    '#:X='.includes(rows[row]?.[i]) &&
    !'#:X^J'.includes(rows[row - 1]?.[i]) &&
    !s.moving.some(
      (e) =>
        ((e.kind === 'box' && !e.lost) || (e.kind === 'door' && !e.active)) &&
        e.y + e.h > b.y - 10 &&
        e.y < b.y &&
        e.x < (i + 1) * tile &&
        e.x + e.w > i * tile,
    );
  const col = Math.floor(b.x / tile);
  const start = [col, col - 1, col + 1].find(
    (i) => clear(i) && Math.abs(b.x - tile * (i + 0.5)) <= tile / 2 + 3.5,
  );
  if (start === undefined) return at;
  let left = start,
    right = start;
  while (clear(left - 1)) left--;
  while (clear(right + 1)) right++;
  return { ...at, l: Math.max(left * tile, s.edge), r: (right + 1) * tile };
}
const distance = (a, b) => Math.max(0, b.l - a.r, a.l - b.r);
const point = (b) => [Math.round(b.x), Math.round(b.y)];

function encounter(s, b) {
  const near = (a) =>
    Math.hypot(Math.max(a.x - b.x, b.x - a.x - a.w, 0), Math.max(a.y - b.y, b.y - a.y - a.h, 0)) <= 32;
  for (const e of s.entities) {
    if (['carrot', 'exit'].includes(e.kind) || e.taken || e.lost || e.flat || e.defeated) continue;
    if (e.kind === 'fish' && !e.warn && !e.active) continue;
    if (e.kind === 'drill' && !e.active && !e.warn) continue;
    if (e.kind === 'door' && e.active) continue;

    if (near(e) || (e.pellet && near(e.pellet)) || e.attacks?.some(near)) return true;
  }
  if (b.dig) {
    const { x, y } = b.dig;
    const soft = (i, j) => s.map.rows[j]?.[i] === ':';
    return +soft(x + 1, y) + soft(x - 1, y) + soft(x, y + 1) + soft(x, y - 1) > 2;
  }
  return s.talking;
}

function measure(level, route, diagnostic = {}) {
  const s = sim.create(level),
    b = s.players[0];
  const kinds = new Set(s.entities.map((e) => e.kind));
  for (const ch of '#X:=') if (s.map.rows.some((r) => r.includes(ch))) kinds.add(ch);
  let min = b.y,
    max = b.y,
    rise = 0,
    fall = 0,
    turns = 0,
    dir = 0,
    extreme = b.x;
  let base = support(s, b),
    flight = null;
  const jumps = [],
    path = [{ x: b.x, y: b.y, cue: true }];
  // El radio de recogida es un círculo. Se prueban pares x,y de su arco
  // inferior para no conceder a la vez todo el radio en ambos ejes.
  function finish(dest) {
    if (!flight) return;
    const { start, kind, step, extra, items } = flight;
    const width = dest ? distance(start, dest) : 0,
      height = dest ? start.y - dest.y : 0;
    const rate = (w, h) => ({ width: w, height: h, ...reserve(kind, w, h, extra) });
    let worst = rate(width, height);
    for (const item of items) {
      const gap = distance(start, { l: item.x, r: item.x });
      let best;
      for (let dx = 0; dx <= Math.min(item.r, gap); dx++) {
        const h = start.y - item.y - Math.sqrt(item.r ** 2 - dx ** 2);
        const estimate = rate(gap - dx, h);
        if (!best || estimate.margin > best.margin) best = estimate;
      }
      if (best.margin < worst.margin) worst = best;
    }
    const relevant = width > 0 || height !== 0 || items.length || kind !== 'jump';
    if (relevant) {
      path[step].cue = path.at(-1).cue = true;
      if (extra) path[extra].cue = true;
    }
    jumps.push({ from: point(start), to: point(b), kind, step, extra, ...worst });
    flight = null;
  }
  for (const [mask] of frames(route)) {
    if (s.done) break;
    const y = b.y;
    sim.step(s, [mask]);
    if (s.deaths) throw new Error(level.id + ' · caída en el paso ' + s.elapsed);
    const seen = (kind) => s.events.some((a) => a.kind === kind);
    const launch = seen('spring') || seen('emerge');
    // Un salto sobre el mismo suelo no divide un pasillo por sí solo.
    // Se anota al llegar si de verdad cambió de apoyo o exigió un desvío.
    const cue =
      launch || ['dig', 'turn', 'seed', 'key', 'post', 'push', 'crush', 'plate'].some(seen) || encounter(s, b);
    path.push({ x: b.x, y: b.y, cue });
    rise += Math.max(0, y - b.y);
    fall += Math.max(0, b.y - y);
    min = Math.min(min, b.y);
    max = Math.max(max, b.y);
    // Despreciar correcciones de menos de una casilla.
    if (!dir && Math.abs(b.x - extreme) >= tile) dir = Math.sign(b.x - extreme);
    if (dir && (b.x - extreme) * dir < -tile + 1e-6) {
      turns++;
      dir = -dir;
    }
    if (dir && (b.x - extreme) * dir > 0) extreme = b.x;
    if (!b.on && !b.dig && !launch && !flight) {
      flight = { start: base, kind: 'jump', step: s.elapsed - 1, extra: 0, items: [] };
    }
    if (flight) {
      if (seen('double')) flight.extra = s.elapsed;
      for (const a of s.events)
        if (a.kind === 'seed' || a.kind === 'key') {
          const r = a.kind === 'seed' ? 11 : 13;
          flight.items.push({ x: a.x, y: a.y + 5, r });
        }
    }
    if (launch) {
      const spring =
        seen('spring') &&
        s.entities.find(
          (e) =>
            (e.kind === 'spring' || e.spring) &&
            Math.abs(b.x - e.x - 8) < 11.5 &&
            Math.abs(b.y - e.y - (e.kind === 'spring' ? e.h : 0)) < 0.1,
        );
      const at = { x: b.x, y: b.y, l: spring ? spring.x : b.x, r: spring ? spring.x + spring.w : b.x };
      finish(at);
      flight = { start: at, kind: seen('spring') ? 'spring' : 'emerge', step: s.elapsed, extra: 0, items: [] };
    } else if (b.on) {
      base = support(s, b);
      finish(base);
    } else if (s.done && flight) {
      // La meta interrumpe el vuelo en cuanto el círculo toca al jugador.
      flight.items.push({ ...s.bubble, r: 20 });
      finish();
    }
  }
  if (!s.done) throw new Error(level.id + ' · ruta incompleta');
  let start = 0,
    gap = 0;
  for (const [i, p] of path.entries()) {
    const last = path[start];
    const d = Math.hypot(p.x - last.x, p.y - last.y);
    if (d > gap) {
      gap = d;
      diagnostic.quiet = { from: point(last), to: point(p), start, end: i };
    }
    if (p.cue) start = i;
  }
  return {
    width: s.width,
    height: s.height,
    rise: Math.round(rise),
    fall: Math.round(fall),
    span: Math.round(max - min),
    turns,
    seconds: s.time,
    kinds: kinds.size,
    gap: Math.ceil(gap),
    margin: Math.min(100, ...jumps.map((j) => j.margin)),
    jumps,
  };
}
module.exports = measure;

/* El Ascensor · generación, simulación y snapshots, sin canvas ni motor. */
(() => {
'use strict';

const LEFT = 24, RIGHT = 296, GROUND = 152, HEIGHT = 180, FLOOR_HEIGHT = 24;
const AHEAD = 200, BEHIND = 240, THREAT_GAP = 260;
const ROCK_GRAVITY = 180, ROCK_FALL = 100;
const BASE = { g: 1150, jv: -345, acc: 2200, air: 1500, fall: 420, cut: -150 };
const WORLDS = ['bosque', 'fabrica', 'nieve', 'luna'];
const PHYSICS = [BASE, BASE, { ...BASE, acc: 430, air: 1000 },
  { g: 470, jv: -285, acc: 1700, air: 900, fall: 230, cut: -120 }];
const PLATFORMS = ['normal', 'fragile', 'moving', 'spring', 'ice'];
const HAZARDS = ['rock', 'arrow', 'spikes'];

function floorAt(y) {
  return Math.max(0, Math.floor((GROUND - y) / FLOOR_HEIGHT));
}

function section(floor) {
  const index = Math.floor(Math.max(0, floor) / 25) % WORLDS.length;
  const world = WORLDS[index];
  const configured = typeof window !== 'undefined' && window.PCWorlds?.list.find(entry => entry.id === world);
  return { world, phys: { ...(configured?.phys || PHYSICS[index]) } };
}

function random(state) {
  // Mulberry32. El estado entero viaja en el snapshot y admite la semilla 0.
  state.rng = (state.rng + 0x6d2b79f5) >>> 0;
  let n = state.rng;
  n = Math.imul(n ^ (n >>> 15), n | 1);
  n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
  return ((n ^ (n >>> 14)) >>> 0) / 0x100000000;
}

function integer(state, min, max) {
  return min + Math.floor(random(state) * (max - min + 1));
}

function jumpReach(rise, { g, jv, acc, air }) {
  const discriminant = jv * jv - 2 * g * rise;
  if (discriminant <= 0) return 0;
  // Llegada descendente, con margen para pasos discretos y aterrizaje.
  const time = .82 * (-jv + Math.sqrt(discriminant)) / g;
  const acceleration = Math.min(acc, air);
  const ramp = Math.min(time, 118 / acceleration);
  return .5 * acceleration * ramp * ramp + 118 * (time - ramp);
}

function canLand(from, x, w, reach) {
  // 6 px de margen dentro de los bordes en el despegue y al aterrizar.
  return Math.max(0, x + 12 - (from.x + from.w), from.x + 12 - (x + w)) <= reach;
}

function seedValue(seed) {
  if (typeof seed !== 'string') return Number(seed) >>> 0;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function create(seed) {
  const ground = { id: 0, x: LEFT, y: GROUND, w: RIGHT - LEFT, kind: 'normal' };
  const state = {
    rng: seedValue(seed), nextId: 1, nextFloor: 1, lastX: ground.x, lastWidth: ground.w,
    cameraFloor: 0, wallY: 225, platforms: [ground], carrots: [], hazards: [],
  };
  step(state, 0, 0);
  return state;
}

function addPlatform(state, x, y, w, kind) {
  const platform = { id: state.nextId++, x, y, w, kind };
  state.platforms.push(platform);
  return platform;
}

function addFloor(state) {
  const floor = state.nextFloor++;
  const y = GROUND - floor * FLOOR_HEIGHT;
  const { world, phys } = section(floor);
  const reach = Math.min(jumpReach(FLOOR_HEIGHT, phys), jumpReach(FLOOR_HEIGHT, section(floor - 1).phys));
  const from = { x: state.lastX, w: state.lastWidth };
  const difficulty = Math.min(1, floor / 100);
  const width = integer(state, 62, 70) - Math.floor(18 * difficulty);
  const previousCenter = from.x + from.w / 2;
  const center = Math.max(103, Math.min(217, previousCenter + integer(state, -60, 60)));
  const proposed = Math.round(center - width / 2);
  const x = canLand(from, proposed, width, reach) ? proposed : Math.round(previousCenter - width / 2);
  const main = addPlatform(state, x, y, width, world === 'nieve' ? 'ice' : 'normal');
  state.lastX = x;
  state.lastWidth = width;

  let bonus;
  if (floor >= 6 && random(state) < .32 + .42 * difficulty) {
    const kind = PLATFORMS[integer(state, 0, world === 'nieve' ? 4 : 3)];
    const w = integer(state, 36, 44);
    const travel = kind === 'moving' ? 8 : 0;
    const slots = [x - w - travel - 10, x + width + travel + 10].filter(left =>
      left - travel >= LEFT + 6 && left + w + travel <= RIGHT - 6 &&
      canLand(from, left - travel, w, reach) && canLand(from, left + travel, w, reach));
    if (slots.length) {
      bonus = addPlatform(state, slots[integer(state, 0, slots.length - 1)], y, w, kind);
      if (kind === 'moving') Object.assign(bonus, { vx: 24, minX: bonus.x - travel, maxX: bonus.x + travel });
      if (kind === 'fragile') Object.assign(bonus, { broken: false, timer: null });
    }
  }

  // Los tramos de peligro quedan separados verticalmente: una trampa cada seis plantas como máximo.
  // Los pinchos solo ocupan una plataforma lateral fija y las piedras caen junto a las paredes.
  if (floor >= 12 && floor % 6 === 0) {
    const side = integer(state, 0, 1);
    const kind = integer(state, 0, 2);
    if (kind === 2 && bonus && ['normal', 'ice'].includes(bonus.kind)) {
      const spikes = addHazard(state, 'spikes', bonus.x + bonus.w / 2, y - 4, 0, 0, 0);
      spikes.platformId = bonus.id;
    } else if (kind === 1 && floor >= 24) {
      // Queda por encima del conejo quieto, con espacio para esperar antes de saltar.
      addHazard(state, 'arrow', side ? RIGHT : LEFT, y - 16, side ? -122 : 122, 0, .85);
    } else {
      addHazard(state, 'rock', side ? RIGHT - 12 : LEFT + 12, y - 28, 0, 0, 1);
    }
  }

  if (floor % 2 === 0) {
    const ledge = bonus && random(state) < .65 ? bonus : main;
    const cx = ledge.x + (ledge === main ? width / 2 : integer(state, 0, 1) ? 7 : ledge.w - 7);
    state.carrots.push({ id: state.nextId++, x: cx, y: y - (ledge.kind === 'spring' ? 35 : 12) });
  }
}

function addHazard(state, k, x, y, vx, vy, warn) {
  const hazard = { id: state.nextId++, k, x, y, vx, vy, warn };
  state.hazards.push(hazard);
  return hazard;
}

function updatePlatforms(state, dt) {
  for (const p of state.platforms) {
    if (p.kind === 'fragile' && p.timer !== null && !p.broken) {
      p.timer = Math.max(0, p.timer - dt);
      if (p.timer <= 1e-9) {
        p.timer = 0;
        p.broken = true;
      }
    }
    if (p.kind === 'moving') {
      const span = p.maxX - p.minX;
      const speed = Math.abs(p.vx);
      const offset = p.x - p.minX;
      const phase = ((p.vx > 0 ? offset : 2 * span - offset) + speed * dt) % (2 * span);
      p.x = p.minX + (phase <= span ? phase : 2 * span - phase);
      p.vx = phase < span ? speed : -speed;
    }
  }
}

function updateHazards(state, dt, topY) {
  for (const h of state.hazards) {
    if (h.k === 'spikes') continue;
    // Un proyectil generado fuera de pantalla espera a que se vea el aviso.
    if (h.warn > 0 && h.y < topY + 8) continue;
    const active = Math.max(0, dt - h.warn);
    h.warn = Math.max(0, h.warn - dt);
    h.x += h.vx * active;
    if (h.k === 'rock') {
      h.y += h.vy * active + .5 * ROCK_GRAVITY * active * active;
      h.vy += ROCK_GRAVITY * active;
    }
  }
}

function step(state, dt, topY) {
  const bottomY = topY + HEIGHT;
  const cutoff = bottomY + BEHIND;
  state.cameraFloor = Math.max(state.cameraFloor, floorAt(bottomY));
  updatePlatforms(state, dt);
  updateHazards(state, dt, topY);
  // Genera también la primera plataforma que alcanza o rebasa el límite.
  while (GROUND - (state.nextFloor - 1) * FLOOR_HEIGHT > topY - AHEAD) addFloor(state);

  state.platforms = state.platforms.filter(p => p.y <= cutoff);
  state.carrots = state.carrots.filter(c => c.y <= cutoff);
  const retained = new Set(state.platforms.map(p => p.id));
  state.hazards = state.hazards.filter(h => h.y <= cutoff &&
    (h.k !== 'rock' || h.vy ** 2 <= 2 * ROCK_GRAVITY * ROCK_FALL) &&
    (h.k !== 'arrow' || (h.x >= LEFT - 12 && h.x <= RIGHT + 12)) &&
    (h.k !== 'spikes' || retained.has(h.platformId)));
}

function touchPlatform(state, id) {
  const p = state.platforms.find(platform => platform.id === id);
  if (p?.kind === 'fragile' && p.timer === null && !p.broken) p.timer = 1;
}

function takeCarrot(state, id) {
  const index = state.carrots.findIndex(carrot => carrot.id === id);
  if (index >= 0) state.carrots.splice(index, 1);
}

function progress(state) {
  return Math.min(1, state.cameraFloor / 150);
}

function cameraSpeed(state) {
  return 10 + 35 * progress(state);
}

function threatY(state) {
  return state.wallY;
}

function updateThreat(state, dt, cameraY) {
  // cameraY, igual que topY en step, es el borde superior de la vista.
  const bottomY = cameraY + HEIGHT;
  state.cameraFloor = Math.max(state.cameraFloor, floorAt(bottomY));
  // Al acelerar la cámara, la pared mantiene el ritmo sin comerse toda la vista.
  const speed = Math.max(cameraSpeed(state), 14 + 10 * progress(state));
  state.wallY = Math.min(state.wallY - dt * speed, bottomY + THREAT_GAP);
}

function serialize(state) {
  return JSON.stringify([
    1, state.rng, state.nextId, state.nextFloor, state.lastX, state.lastWidth, state.cameraFloor, state.wallY,
    state.platforms.map(p => {
      const row = [p.id, p.x, p.y, p.w, PLATFORMS.indexOf(p.kind)];
      if (p.kind === 'moving') row.push(p.vx, p.minX, p.maxX);
      if (p.kind === 'fragile') row.push(p.broken ? 1 : 0, p.timer);
      return row;
    }),
    state.carrots.map(c => [c.id, c.x, c.y]),
    state.hazards.map(h => {
      const row = [h.id, HAZARDS.indexOf(h.k), h.x, h.y, h.vx, h.vy, h.warn];
      if (h.k === 'spikes') row.push(h.platformId);
      return row;
    }),
  ]);
}

function deserialize(data) {
  const snapshot = JSON.parse(data);
  const check = valid => {
    if (!valid) throw new TypeError('Snapshot de El Ascensor inválido');
  };
  check(Array.isArray(snapshot) && snapshot.length === 11 && snapshot[0] === 1);
  const [, rng, nextId, nextFloor, lastX, lastWidth, cameraFloor, wallY, platforms, carrots, hazards] = snapshot;
  check(Number.isInteger(rng) && rng >= 0 && rng <= 0xffffffff &&
    [nextId, nextFloor].every(n => Number.isSafeInteger(n) && n > 0) &&
    Number.isSafeInteger(cameraFloor) && cameraFloor >= 0 &&
    [lastX, lastWidth, wallY].every(Number.isFinite) &&
    lastX >= LEFT && lastWidth > 0 && lastX + lastWidth <= RIGHT);
  check([platforms, carrots, hazards].every(Array.isArray));
  const validId = id => Number.isSafeInteger(id) && id >= 0 && id < nextId;
  const state = { rng, nextId, nextFloor, lastX, lastWidth, cameraFloor, wallY };
  state.platforms = platforms.map(row => {
    check(Array.isArray(row));
    const [id, x, y, w, type, a, b, c] = row;
    const kind = PLATFORMS[type];
    check(validId(id) && Number.isInteger(type) && kind && [x, y, w].every(Number.isFinite) &&
      x >= LEFT && w > 0 && x + w <= RIGHT);
    const p = { id, x, y, w, kind };
    if (kind === 'moving') {
      check([a, b, c].every(Number.isFinite) && a !== 0 && LEFT <= b && b < c &&
        b <= x && x <= c && c + w <= RIGHT);
      Object.assign(p, { vx: a, minX: b, maxX: c });
    }
    if (kind === 'fragile') {
      check((a === 0 || a === 1) && (b === null || (Number.isFinite(b) && b >= 0 && b <= 1)));
      Object.assign(p, { broken: a === 1, timer: b });
    }
    return p;
  });
  state.carrots = carrots.map(row => {
    check(Array.isArray(row));
    const [id, x, y] = row;
    check(validId(id) && Number.isFinite(x) && Number.isFinite(y));
    return { id, x, y };
  });
  state.hazards = hazards.map(row => {
    check(Array.isArray(row));
    const [id, type, x, y, vx, vy, warn, platformId] = row;
    const k = HAZARDS[type];
    check(validId(id) && Number.isInteger(type) && k &&
      [x, y, vx, vy, warn].every(Number.isFinite) && warn >= 0);
    const h = { id, k, x, y, vx, vy, warn };
    if (k === 'spikes') {
      check(validId(platformId));
      h.platformId = platformId;
    }
    return h;
  });
  return state;
}

const tower = { create, step, touchPlatform, takeCarrot, threatY, updateThreat, cameraSpeed, floorAt, section, serialize, deserialize };
if (typeof window !== 'undefined') window.PCTower = tower;
if (typeof module !== 'undefined') module.exports = tower;
})();

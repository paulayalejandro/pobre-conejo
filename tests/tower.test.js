'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Tower = require('../public/js/tower');

const groundY = 152;
const topAt = floor => groundY - 180 - floor * 24;

test('la misma semilla y los mismos pasos reproducen toda la torre', () => {
  const first = Tower.create('ascensor'), second = Tower.create('ascensor');
  for (let floor = 0; floor <= 100; floor++) {
    for (const state of [first, second]) {
      Tower.step(state, .7, topAt(floor));
      Tower.updateThreat(state, .7, topAt(floor));
      const fragile = state.platforms.find(p => p.kind === 'fragile' && !p.broken);
      if (fragile) Tower.touchPlatform(state, fragile.id);
      if (floor % 2 && state.carrots.length) Tower.takeCarrot(state, state.carrots[0].id);
    }
    assert.deepEqual(first, second);
  }
  assert.notDeepEqual(Tower.create('ascensor'), Tower.create('madriguera'));
  assert.deepEqual(Tower.create(0), Tower.create(0));
});

// Simula un salto mantenido desde reposo, sin carrera previa ni doble salto.
function jumpDistance(rise, phys) {
  const dt = 1 / 60;
  let speed = 0, vy = phys.jv, y = 0, distance = 0;
  do {
    speed = Math.min(118, speed + Math.min(phys.acc, phys.air) * dt);
    vy = Math.min(phys.fall, vy + phys.g * dt);
    y += vy * dt;
    distance += speed * dt;
  } while (vy < 0 || y < -rise);
  assert.ok(y - vy * dt < -rise, 'la altura del salto permite aterrizar');
  // Descarta el último paso y exige 6 px de margen por lado.
  return distance - speed * dt;
}

test('hay una ruta permanente y todos los desvíos se alcanzan durante 300 plantas', () => {
  const seenKinds = new Set(), seenHazards = new Set();
  for (const seed of [0, 1, 2026, 0xffffffff, 'nieve']) {
    const state = Tower.create(seed);
    for (let floor = 1; floor <= 300; floor++) {
      const top = topAt(floor);
      Tower.step(state, 0, top);
      const y = groundY - floor * 24;
      const row = state.platforms.filter(p => p.y === y);
      const previous = state.platforms.find(p => p.y === y + 24);
      assert.ok(row.length && previous, `planta ${floor}, semilla ${seed}`);
      assert.ok(['normal', 'ice'].includes(previous.kind));
      assert.ok(['normal', 'ice'].includes(row[0].kind));
      const from = Tower.section(floor - 1).phys, to = Tower.section(floor).phys;
      const reach = Math.min(jumpDistance(24, from), jumpDistance(24, to));
      for (const p of row) {
        seenKinds.add(p.kind);
        if (p.kind === 'ice') assert.equal(Tower.section(floor).world, 'nieve');
        for (const x of p.kind === 'moving' ? [p.minX, p.maxX] : [p.x]) {
          assert.ok(x >= 24 && x + p.w <= 296);
          const gap = Math.max(0, x + 12 - (previous.x + previous.w), previous.x + 12 - (x + p.w));
          assert.ok(gap <= reach, `planta ${floor}, semilla ${seed}, plataforma ${p.id}`);
        }
      }
      const main = row[0];
      const spawnOffset = { rock: 28, arrow: 16, spikes: 4 };
      const hazards = state.hazards.filter(h => h.y === y - spawnOffset[h.k]);
      assert.ok(hazards.length <= 1, 'las trampas no se acumulan en una misma zona de subida');
      for (const h of hazards) {
        seenHazards.add(h.k);
        if (h.k === 'rock') assert.ok(h.x < main.x - 6 || h.x > main.x + main.w + 6);
        if (h.k === 'spikes') assert.ok(row.slice(1).some(p => p.id === h.platformId));
        if (h.k === 'arrow') assert.ok(h.y <= main.y - 16);
      }
      const carrotsHere = state.carrots.filter(c => c.y === y - 12 || c.y === y - 35);
      assert.equal(carrotsHere.length, floor % 2 === 0 ? 1 : 0);
      assert.ok(Math.min(...state.platforms.map(p => p.y)) <= top - 200);
      for (const entity of [...state.platforms, ...state.carrots, ...state.hazards]) {
        assert.ok(entity.y <= top + 180 + 240);
      }
    }
  }
  assert.deepEqual([...seenKinds].sort(), ['fragile', 'ice', 'moving', 'normal', 'spring']);
  assert.deepEqual([...seenHazards].sort(), ['arrow', 'rock', 'spikes']);
});

test('la altura se convierte en plantas y los cuatro tramos vuelven a empezar', () => {
  assert.deepEqual([153, 152, 129, 128, -88].map(Tower.floorAt), [0, 0, 0, 1, 10]);
  assert.deepEqual([0, 24, 25, 49, 50, 74, 75, 99, 100, 175].map(f => Tower.section(f).world),
    ['bosque', 'bosque', 'fabrica', 'fabrica', 'nieve', 'nieve', 'luna', 'luna', 'bosque', 'luna']);
  assert.equal(Tower.section(50).phys.acc, 430);
  assert.equal(Tower.section(75).phys.g, 470);
  Tower.section(0).phys.g = 1;
  assert.equal(Tower.section(0).phys.g, 1150);
});

test('en el navegador PCTower copia la física de PCWorlds', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/js/tower'), 'utf8'), context);
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/js/worlds'), 'utf8'), context);
  for (const [index, world] of context.window.PCWorlds.list.entries()) {
    const configured = context.window.PCTower.section(index * 25);
    assert.deepEqual({ ...configured.phys }, Tower.section(index * 25).phys);
    assert.notEqual(configured.phys, world.phys);
  }
  context.window.PCWorlds.list[0].phys.jv = -340;
  assert.equal(context.window.PCTower.section(0).phys.jv, -340);
});

test('una frágil se rompe tras 1 s y un segundo toque no reinicia la cuenta', () => {
  const state = Tower.create(0);
  let fragile, top;
  for (let floor = 6; floor <= 100 && !fragile; floor++) {
    top = topAt(floor);
    Tower.step(state, 0, top);
    fragile = state.platforms.find(p => p.kind === 'fragile');
  }
  assert.ok(fragile);
  Tower.step(state, 2, top);
  assert.equal(fragile.timer, null);
  Tower.touchPlatform(state, fragile.id);
  for (let i = 0; i < 59; i++) Tower.step(state, 1 / 60, top);
  Tower.touchPlatform(state, fragile.id);
  assert.equal(fragile.broken, false);
  Tower.step(state, 1 / 60, top);
  assert.equal(fragile.broken, true);
  assert.equal(fragile.timer, 0);
});

test('los móviles rebotan dentro de sus límites y las zanahorias se pueden retirar', () => {
  const state = Tower.create(1);
  let moving, top;
  for (let floor = 6; floor <= 100 && !moving; floor++) {
    top = topAt(floor);
    Tower.step(state, 0, top);
    moving = state.platforms.find(p => p.kind === 'moving');
  }
  assert.ok(moving);
  const x = moving.x;
  Tower.step(state, .1, top);
  assert.notEqual(moving.x, x);
  Tower.step(state, 3.27, top);
  assert.ok(moving.x >= moving.minX && moving.x <= moving.maxX);
  const carrot = state.carrots[0];
  const count = state.carrots.length;
  Tower.takeCarrot(state, carrot.id);
  Tower.takeCarrot(state, carrot.id);
  assert.equal(state.carrots.length, count - 1);
  assert.ok(!state.carrots.includes(carrot));
});

test('el snapshot compacto conserva el estado y permite seguir simulando', () => {
  const state = Tower.create(413);
  for (let floor = 0; floor <= 80; floor++) {
    const top = topAt(floor);
    Tower.step(state, .7, top);
    Tower.updateThreat(state, .7, top);
    const fragile = state.platforms.find(p => p.kind === 'fragile' && !p.broken);
    if (fragile) Tower.touchPlatform(state, fragile.id);
    const data = Tower.serialize(state);
    assert.ok(data.length < JSON.stringify(state).length);
    const restored = Tower.deserialize(data);
    assert.deepEqual(restored, state);
    for (const next of [restored, state]) Tower.step(next, .3, top - 12);
    assert.deepEqual(restored, state);
  }
  const invalid = JSON.parse(Tower.serialize(state));
  invalid[3] = 0;
  assert.throws(() => Tower.deserialize(JSON.stringify(invalid)), TypeError);
});

test('piedras y flechas esperan a que su aviso entre en cámara', () => {
  const state = Tower.create(31);
  Tower.step(state, 0, topAt(100));
  for (const kind of ['rock', 'arrow']) {
    const h = state.hazards.find(hazard => hazard.k === kind);
    assert.ok(h);
    const trial = Tower.deserialize(Tower.serialize(state));
    const hazard = trial.hazards.find(item => item.id === h.id);
    Tower.step(trial, 1, h.y);
    assert.deepEqual(hazard, h);
    Tower.step(trial, h.warn / 2, h.y - 20);
    assert.equal(hazard.x, h.x);
    assert.equal(hazard.y, h.y);
    Tower.step(trial, h.warn / 2 + .25, h.y - 20);
    assert.equal(hazard.warn, 0);
    if (kind === 'rock') assert.ok(hazard.y > h.y);
    else assert.ok((hazard.x - h.x) * hazard.vx > 0);
    Tower.step(trial, 4, h.y - 20);
    assert.ok(!trial.hazards.some(item => item.id === h.id));
  }
});

test('la cámara va de 10 a 45 px/s y el muro acelera sin quedarse atrás', () => {
  function measure(floor) {
    const state = Tower.create(1), top = topAt(floor);
    Tower.step(state, 0, top);
    Tower.updateThreat(state, 0, top);
    const before = Tower.threatY(state);
    Tower.updateThreat(state, 1, top);
    assert.ok(Tower.threatY(state) <= top + 180 + 260);
    return [Tower.cameraSpeed(state), before - Tower.threatY(state)];
  }
  assert.deepEqual(measure(0), [10, 14]);
  const middle = measure(75);
  assert.ok(middle[0] > 10 && middle[0] < 45 && middle[1] > 14 && middle[1] < 45);
  assert.deepEqual(measure(150), [45, 45]);
  assert.deepEqual(measure(300), [45, 45]);

  const state = Tower.create(7);
  let top = 0;
  while (top > topAt(300)) {
    top -= Tower.cameraSpeed(state) * .1;
    Tower.updateThreat(state, .1, top);
    assert.ok(Tower.threatY(state) - top > 100, 'la amenaza deja espacio visible para saltar');
  }
});

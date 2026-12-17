'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({});
context.window = context;
for (const name of ['worlds', 'arcade-islands']) {
  vm.runInContext(fs.readFileSync(require.resolve('../public/js/' + name), 'utf8'), context);
}
const { PCIslands } = context;
const r2 = v => Math.round(v * 100) / 100;
function ctx(hz, seed = 7) {
  let s = seed;
  const rand = (a, b) => a + ((s = s * 16807 % 2147483647) / 2147483647) * (b - a);
  return { rand, n: 40, hz, far: (x, y) => Math.hypot(x - 160, y - 146), alive: [{ x: 160, y: 152 }] };
}
// Adds a hazard as game.js does (the host rounds parameters to hundredths before publishing them).
function add(world, k, hz, t0 = 0) {
  const h = { id: hz.length + 1, k, t0, a: 0, b: 0, c: 0, d: 0 };
  if (!PCIslands.add(h, ctx(hz, 11 + hz.length * 31 + k))) return null;
  for (const key of ['t0', 'a', 'b', 'c', 'd']) h[key] = r2(h[key]);
  assert.ok(PCIslands.valid(h, world), `${world.id} ${k} válido: ${JSON.stringify(h)}`);
  hz.push(h);
  return h;
}
const finite = v => Number.isFinite(v);

test('cada isla tiene un obstáculo que cae y tres propios que se acumulan desde las 5 zanahorias', () => {
  const seen = new Set();
  for (const w of PCIslands.list) {
    const kinds = [w.faller, ...new Set(w.sched.map(([, k]) => k))];
    assert.equal(new Set(kinds).size, 4, w.id);
    for (const k of kinds) { assert.ok(!seen.has(k)); seen.add(k); }
    assert.equal(w.sched[0][0], 5, `${w.id}: nada permanente antes de 5 zanahorias`);
    for (let i = 1; i < w.sched.length; i++) assert.ok(w.sched[i][0] > w.sched[i - 1][0]);
    assert.ok(w.after.every(k => kinds.includes(k)));
    assert.ok(PCIslands.isFaller(w.faller) && !w.sched.some(([, k]) => PCIslands.isFaller(k)));
  }
});

test('los obstáculos de las islas avisan, son deterministas y solo valen en su isla', () => {
  for (const w of PCIslands.list) {
    const hz = [];
    for (const [, k] of w.sched) add(w, k, hz);
    const faller = add(w, w.faller, hz, 3);
    assert.ok(hz.length >= 6, `${w.id}: ${hz.length}`);
    const other = PCIslands.list[(w.theme + 1) % 10];
    for (const h of hz) {
      assert.ok(!PCIslands.valid(h, other), `${w.id} ${h.k} no vale en ${other.id}`);
      assert.ok(PCIslands.valid(h, w));
      const [wx, wy] = PCIslands.warnAt(h);
      assert.ok(finite(wx) && finite(wy));
      // While it warns it neither moves nor hurts.
      assert.ok(PCIslands.pos(h, h.t0 + .3).w);
      let ended = false;
      for (let t = h.t0 + 1.01; t < h.t0 + 40; t += .07) {
        const s = PCIslands.pos(h, t);
        if (!s) { ended = true; continue; }
        assert.ok(!ended, `${w.id} ${h.k} no reaparece`);
        assert.ok(!s.w && finite(s.x) && finite(s.y), `${w.id} ${h.k} t=${t}`);
        for (const c of s.c) assert.ok(c.length === 3 && c.every(finite), `${w.id} ${h.k} círculo`);
        for (const r of s.rects || []) assert.ok(r.length === 4 && r.every(finite) && r[2] >= 0 && r[3] >= 0, `${w.id} ${h.k} rect`);
        assert.deepEqual(JSON.stringify(PCIslands.pos({ ...h }, t)), JSON.stringify(s));
      }
      assert.equal(ended, h === faller, `${w.id} ${h.k}: solo el que cae desaparece`);
    }
  }
});

test('los huecos de cada obstáculo se agotan sin repetir posición', () => {
  for (const w of PCIslands.list) for (const k of new Set(w.sched.map(([, k]) => k))) {
    const hz = [];
    for (let i = 0; i < 30; i++) if (!add(w, k, hz)) break;
    assert.ok(hz.length >= 1 && hz.length < 30, `${w.id} ${k}: ${hz.length}`);
    const keys = hz.map(h => [h.a, h.b].join());
    if (![45, 58].includes(k)) assert.equal(new Set(keys).size, keys.length, `${w.id} ${k}`);
  }
});

test('las mecánicas de las islas empiezan tranquilas y avisan', () => {
  const [volcan, , , desierto, , neon, azucar, tiempo, vacio, cielo] = PCIslands.list;
  // La lava no llega al suelo hasta pasados 20 s y 3 s de aviso.
  for (let t = 0; t < 24.5; t += .1) assert.equal(PCIslands.prep(volcan, t).length, 0, `lava a ${t}`);
  assert.ok(PCIslands.prep(volcan, 27).length);
  assert.ok(PCIslands.touch({ y: 152 }, PCIslands.prep(volcan, 27)[0]));
  assert.ok(!PCIslands.touch({ y: 118 }, PCIslands.prep(volcan, 27)[0]));
  // El viento solo empuja durante la tormenta y nunca más de 48 px/s.
  assert.equal(PCIslands.push(desierto, {}, 10), 0);
  for (let t = 0; t < 120; t += .25) assert.ok(Math.abs(PCIslands.push(desierto, {}, t)) <= 48);
  // Neón: los puentes del centro no se apagan nunca.
  for (let t = 0; t < 20; t += .25) for (const j of [1, 4, 7]) assert.ok(PCIslands.active(5, j, t));
  assert.ok([0, 2, 3, 5, 6, 8].some(j => !PCIslands.active(5, j, 1)));
  // Cielo: solo las nubes de arriba se deshacen.
  for (let t = 0; t < 20; t += .25) for (let j = 0; j < 6; j++) assert.ok(PCIslands.active(9, j, t));
  // Azúcar: las galletas del centro se mueven sin chocar con las de los lados.
  for (let t = 0; t < 20; t += .3) {
    PCIslands.prep(azucar, t);
    for (const p of azucar.pl) if (p.amp) {
      const [left, right] = [azucar.pl[p.j], azucar.pl[p.j + 2]];
      assert.ok(p.x > left.x + left.w && p.x + p.w < right.x, `galleta ${p.j} a ${t}`);
    }
  }
  // Tiempo: el reloj del mundo nunca va hacia atrás y avanza normal al principio.
  assert.equal(PCIslands.warp(10), 10);
  let last = 0;
  for (let t = 0; t < 120; t += .1) { const v = PCIslands.warp(t); assert.ok(v >= last); last = v; }
  assert.ok(vacio.phys.g < 1150 && cielo.phys.fall < 420 && tiempo.phys.g === 1150);
});

test('Volcán y Mansión abren huecos sin eliminar la ruta segura', () => {
  const { active } = PCIslands;
  assert.ok(active(0, 0, 10) && !active(0, 0, 27) && active(0, 1, 27));
  assert.ok(!active(2, 3, 20) && active(2, 4, 20));
  assert.ok(active(2, 3, 44) && !active(2, 0, 44));
});

test('en Cielo cada nube responde a la primera pisada y vuelve a admitir saltos', () => {
  const c = [-10, -10, -10];
  PCIslands.cloudStep(c, 7, 4);
  PCIslands.cloudStep(c, 7, 4.9);
  assert.equal(c[1], 4);
  assert.ok(PCIslands.active(9, 7, 5, c));
  assert.ok(!PCIslands.active(9, 7, 5.2, c));
  assert.ok(PCIslands.active(9, 6, 5.2, c));
  assert.ok(PCIslands.active(9, 7, 7.2, c));
  PCIslands.cloudStep(c, 7, 8);
  assert.equal(c[1], 8);
});

test('Abismo solo conserva el fondo marino como límite de movimiento', () => {
  const { pl } = PCIslands.list.find(w => w.id === 'abismo');
  assert.equal(pl.length, 1);
  assert.ok(pl[0].g);
});

test('Abismo permite nadar en ambas direcciones y respirar bajo el agua', () => {
  const w = PCIslands.list[1], a = PCIslands.airPocket(5);
  const b = { x: 35, y: 120, vy: 0, air: 2, inv: 0 };
  PCIslands.drift(w, b, 5, .05, false, true);
  assert.ok(b.vy > 0 && b.air < 2);
  Object.assign(b, { x: a.x, y: a.y + 6 });
  PCIslands.drift(w, b, 5, .05, true, false);
  assert.ok(b.vy < 0 && b.air === 15);
});

test('Setas distingue escudo, impulso y rebote y Azúcar alterna gelatina y caramelo', () => {
  const b = { on: 1, inv: 0, vx: 100 };
  PCIslands.land(4, {j:0}, b, false, 1);
  assert.ok(b.inv > 0);
  b.inv = 0;
  PCIslands.land(4, {j:0}, b, false, 3);
  assert.equal(b.inv, 0);
  PCIslands.land(4, {j:2}, b, false);
  assert.ok(PCIslands.push(PCIslands.list[4], b, 1) > 0);
  PCIslands.land(4, {j:1}, b, false);
  assert.ok(!b.on && b.vy < 0);
  const w = PCIslands.list[6], sticky = w.pl[3];
  Object.assign(b, {x:sticky.x+6, y:sticky.y, on:1, vy:0});
  assert.ok(PCIslands.push(w, b, 1) < 0);
  PCIslands.land(6, w.pl[1], b, false);
  assert.ok(!b.on && b.vy < 0);
});

test('Tiempo invierte las manecillas sin resucitar proyectiles y Vacío avisa antes de cada giro', () => {
  const h = { k:50, a:0, b:0, d:1, t0:0 };
  assert.ok(PCIslands.pos(h, 32.5).a > PCIslands.pos(h, 33.5).a);
  assert.ok(PCIslands.warp(33.5) > PCIslands.warp(32.5));
  assert.deepEqual([2,14,20,26,32].map(t=>PCIslands.gravity(t).index), [0,1,2,3,0]);
  for (const t of [11,17,23,29]) {
    const d = PCIslands.gravity(t);
    assert.ok(d.warn && d.next === PCIslands.gravity(t+2).index);
  }
});

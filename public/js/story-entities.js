/* Registro de Historia. Los dibujantes emiten descriptores, nunca tocan el lienzo.
   Las piezas derivadas del reloj se reconstruyen con pose() también en el invitado. */
const PCStoryEntities = (() => {
  'use strict';
  const types = Object.create(null);
  const none = () => {};
  const defaults = {
    create: () => ({}), pose: none, step: none, land: none, touch: none, after: none,
    draw: (s, e, emit) => emit(e), solid: () => false, platform: () => false
  };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const inside = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const body = b => ({ x: b.x - 3.5, y: b.y - 10, w: 7, h: 10 });
  const near = (b, e, r) => Math.hypot(b.x - e.x - e.w / 2, b.y - 5 - e.y - e.h / 2) <= r;
  const emitAt = (s, kind, e) => s.events.push({ kind, x: e.x + e.w / 2, y: e.y + e.h / 2 });
  const open = (s, mark) => !!(s.flags & (1 << mark));
  function unlock(s, e) {
    if (open(s, e.mark)) return;
    s.flags |= 1 << e.mark;
    emitAt(s, e.kind, e);
  }

  // Cada propiedad mutable declara sus límites para la red y para los buzones.
  const range = (min, max, decimal = false) => ({ min, max, decimal });
  const bit = range(0, 1), frame = range(-1, 0x7fffffff), pixel = range(-4096, 8192, true);
  function register(kind, definition) {
    if (types[kind]) throw new Error('Entidad duplicada ' + kind);
    const fields = Object.entries(definition.state || {});
    types[kind] = {
      ...defaults, ...definition, fields, obstacle: !!(definition.solid || definition.platform),
      pack(e) {
        return fields.map(([name, rule]) => rule.decimal ? Math.round(e[name] * 100) : e[name]);
      },
      valid(row) {
        return Array.isArray(row) && row.length === fields.length && fields.every(([, rule], i) => {
          const n = row[i], scale = rule.decimal ? 100 : 1;
          return Number.isSafeInteger(n) && n >= rule.min * scale && n <= rule.max * scale;
        });
      },
      apply(e, row) {
        fields.forEach(([name, rule], i) => { e[name] = row[i] / (rule.decimal ? 100 : 1); });
      }
    };
  }
  function validate(spec, cols, rows, fail) {
    const t = spec && types[spec.kind];
    if (!t || typeof spec.kind !== 'string') fail('tipo desconocido');
    const { x, y } = spec;
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= cols || y < 1 || y > rows) fail('posición fuera del mapa');
    const allowed = t.params || {};
    for (const key of Object.keys(spec)) {
      if (!['x', 'y', 'kind'].includes(key) && !Object.hasOwn(allowed, key)) fail('parámetro desconocido ' + key);
    }
    for (const [key, rule] of Object.entries(allowed)) {
      const n = spec[key];
      if (n == null && rule.optional) continue;
      if (!Number.isInteger(n) || n < rule.min || n > rule.max || (rule.dir && !n)) fail('valor inválido de ' + key);
    }
    t.check?.(spec, cols, rows, fail);
  }
  const optional = rule => ({ ...rule, optional: true });
  const mark = range(1, 12), dir = { ...range(-1, 1), dir: true };
  const width = range(1, 128), period = range(60, 1800), offset = optional(range(0, 3600));
  const span = (p, cols, rows, fail) => { if (p.x + p.w > cols) fail('anchura fuera del mapa'); };
  function create(spec, i) {
    const t = types[spec.kind], [w, h] = t.size || [16, 16];
    const x = spec.x * 16 + (16 - w) / 2, y = spec.y * 16 - h;
    return { i, spec, kind: spec.kind, x, y, w, h, mark: spec.mark, dir: spec.dir, ...t.create(spec) };
  }

  register('sprout', {});
  register('exit', {});
  register('snail', {
    touch(s, e, b) { if (near(b, e, 70)) s.talking = true; }
  });
  for (const kind of ['carrot', 'seed']) {
    register(kind, {
      size: [12, 12], create: () => ({ taken: 0 }), state: { taken: bit }, underground: true,
      touch(s, e, b) {
        if (e.taken || !near(b, e, 11)) return;
        e.taken = 1;
        if (kind === 'seed') s.found = true;
        else s.carrots++;
        emitAt(s, kind, e);
      },
      draw(s, e, emit) { if (!e.taken) emit(e); }
    });
  }
  register('post', {
    create: () => ({ lit: 0 }), state: { lit: bit },
    pose(s, e) { e.active = s.post === e.i; },
    touch(s, e, b) {
      if (!e.lit && b.on && near(b, e, 15)) s.nextPost = e.i;
    }
  });
  register('spike', {
    size: [16, 10],
    touch(s, e, b, fx) {
      if (b.y > e.y + 2 && b.y - 10 < e.y + 10 && b.x > e.x - 1 && b.x < e.x + 17) fx.hit(s, b);
    }
  });
  register('spring', {
    size: [16, 8], state: { until: frame }, create: () => ({ until: 0 }),
    pose(s, e) { e.active = s.tick < e.until; },
    touch(s, e, b, fx) {
      if (b.on && Math.abs(e.y + e.h - b.y) < 1 && Math.abs(b.x - e.x - 8) < 8) {
        e.until = s.tick + 9;
        fx.launch(s, b, 585, 'spring');
      }
    }
  });

  // Los mecanismos de cada mundo se registran aquí o en su propio módulo.
  return { register, types, validate, create, clamp, inside, body, near, emitAt, open, unlock,
    range, bit, frame, pixel, optional, mark, dir, width, period, offset, span };
})();
if (typeof module !== 'undefined') module.exports = PCStoryEntities;

// Desde la raíz, node tools/story-report.cjs
const assert = require('node:assert/strict');
const { writeFileSync } = require('node:fs');
const { levels, routes, replay, robot } = require('./story-replay.cjs');
const measure = require('./story-measure.cjs');
const decimal = (n) => n.toFixed(2).replace('.', ',');
const rows = levels.map((level) => {
  const { direct, seed, pair } = routes(level);
  const a = measure(level, direct);
  const b = measure(level, seed);
  const duo = replay(level, pair, 2);
  assert.ok(duo.done && !duo.deaths);
  const robots = [false, true].map((jump) => robot(level, jump).done);
  return { level, a, b, duo, robots };
});
const tall = rows.filter(({ a }) => a.span > 360).length;
const straight = rows.filter(({ a }) => !a.turns).length;
const report = [
  '# Bosque · recorridos medidos',
  '',
  'Regenera este documento con `node tools/story-report.cjs`. Los tiempos en segundos corresponden a mandos ensayados. Queda por medir el objetivo de uno a tres minutos con personas que jueguen por primera vez.',
  '',
  '## Forma de la ruta directa',
  '',
  'En ' +
    tall +
    ' de los ' +
    rows.length +
    ' planos los pies del conejo recorren más de dos pantallas de desnivel. En ' +
    (rows.length - straight) +
    ' rutas hay cambios de sentido horizontal. Cada casilla mide 16 px. El desnivel es la diferencia entre los extremos verticales. La subida y la bajada son acumuladas e incluyen todos los saltos.',
  '',
  '| Lámina | Casillas | Desnivel (px) | Sube (px) | Baja (px) | Giros | Tipos de elementos |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...rows.map(
    ({ level: l, a }) =>
      '| [' +
      l.id +
      ' · ' +
      l.title +
      '](laminas/' +
      l.id +
      '.png) | ' +
      [a.width / 16 + ' × ' + a.height / 16, a.span, a.rise, a.fall, a.turns, a.kinds].join(' | ') +
      ' |',
  ),
  '',
  '## Tiempos y dificultad',
  '',
  'Los enlaces de tiempo llevan a las capturas de escritorio y móvil. En las dos columnas con pares de valores se indica primero la ruta directa y después el desvío de la semilla. El tramo mide la distancia máxima desde el último punto de interés. El margen indica qué porcentaje del salto más exigente queda en reserva. [Método de medición y límites](medicion.md).',
  '',
  '| Mandos | Directa (s) | Semilla (s) | Pareja (s) | Tramo (px) | Margen (%) | Robots que llegan |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...rows.map(
    ({ level: { id }, a, b, duo, robots }) =>
      '| [' +
      id +
      '](../../tests/routes/' +
      id +
      '.json) | [' +
      decimal(a.seconds) +
      '](capturas/' +
      id +
      '.png) | [' +
      decimal(b.seconds) +
      '](capturas/' +
      id +
      '-movil.png) | ' +
      decimal(duo.time) +
      ' | ' +
      a.gap +
      ' / ' +
      b.gap +
      ' | ' +
      decimal(a.margin) +
      ' / ' +
      decimal(b.margin) +
      ' | ' +
      robots.filter(Boolean).length +
      ' de 2 |',
  ),
  '',
  'Se verifican reservas mínimas de 15 % y 5 %, y tramos de hasta 160 px. Los robots tienen 14 400 pasos cada uno. Ambos corren a la derecha y el segundo encadena los saltos en cuanto puede. La pareja debe llegar junta y sin muertes.',
  '',
  '## Pruebas visuales',
  '',
  '[Mapa](capturas/mapa.png) · [Mapa en móvil](capturas/mapa-movil.png) · [Dos mandos táctiles](capturas/pareja-movil.png) · [Nuez](capturas/1-1-rescate.png) · [Cascarroca](capturas/1-8-rescate.png) · [Sello](capturas/1-S-rescate.png)',
  '',
  ...[1, 2, 3].map(
    (i) =>
      '- Fase ' +
      i +
      ' de Cascarroca en [escritorio](capturas/1-8-fase-' +
      i +
      '.png) y [móvil](capturas/1-8-fase-' +
      i +
      '-movil.png).',
  ),
  '',
];
writeFileSync('docs/historia/recorridos.md', report.join('\n'));

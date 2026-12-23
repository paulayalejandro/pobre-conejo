/* La geometría estática se comparte entre intentos. El estado mutable pertenece a la simulación. */
const PCStoryLevels = (() => {
  'use strict';
  const node = typeof module !== 'undefined';
  const entities = node ? require('./story-entities.js') : PCStoryEntities;
  if (node) require('./story-mechanisms.js');
  if (node) require('./story-wildlife.js');
  if (node) require('./story-cascarroca.js');
  const worlds = [
    node ? require('./story-forest.js') : PCStoryForest
  ];
  const levels = worlds.flatMap(world => world.levels);
  const tileSize = 16;
  const markers = {
    c: 'carrot', '*': 'seed', '!': 'post', '%': 'sprout', '?': 'snail', E: 'exit',
    '^': 'spike', J: 'spring', B: 'box'
  };

  function load(level) {
    const { id, map } = level;
    const fail = why => { throw new Error(id + ' · ' + why); };
    if (typeof map !== 'string' || !map.trim()) fail('falta el mapa');
    const rows = map.trim().split(/\r?\n/).map(row => row.replace(/\s/g, ''));
    const cols = rows[0].length;
    if (cols < 20 || rows.length < 12 || cols > 256 || rows.length > 256) fail('tamaño fuera de 20×12 a 256×256');
    const width = cols * tileSize, height = rows.length * tileSize;
    const tiles = Object.create(null), items = [];
    for (const [y, row] of rows.entries()) {
      if (row.length !== cols) fail(`mapa no rectangular, fila ${y + 1} de ${row.length} en vez de ${cols}`);
      for (let x = 0; x < cols; x++) {
        const c = row[x];
        if ('.#=:X'.includes(c)) continue;
        if (!markers[c] && !'SR'.includes(c)) fail(`casilla «${c}» desconocida en ${x},${y}`);
        (tiles[c] ??= []).push({ x: x * 16, y: y * 16 });
        if (markers[c]) items.push({ kind: markers[c], x, y: y + 1 });
      }
    }
    for (const c of 'SER*') if (tiles[c]?.length !== 1) fail('se esperaba una casilla ' + c);
    const start = tiles.S[0], end = tiles.E[0], goal = tiles.R[0];
    if (goal.x !== end.x || goal.y !== end.y - 16) fail('la burbuja R debe estar sobre la meta E');
    if (!Array.isArray(level.entities ?? [])) fail('entities debe ser una lista');
    const specs = [...items, ...(level.entities || [])];
    if (specs.length > 240) fail('más de 240 objetos');
    const gates = new Set(), triggers = new Set();
    let seeds = 0, bosses = 0;
    for (const [i, spec] of specs.entries()) {
      const problem = reason => fail(`entidad ${i} (${spec?.kind}) · ${reason}`);
      entities.validate(spec, cols, rows.length, problem);
      if (spec.kind === 'seed') seeds++;
      if (spec.kind === 'door') gates.add(spec.mark);
      if (spec.kind === 'boss') bosses++;
      if (entities.types[spec.kind].trigger && spec.mark) triggers.add(spec.mark);
    }
    if (seeds !== 1) fail('varias semillas');
    if (bosses !== Number(!!level.boss)) fail('jefe y arena no coinciden');
    for (const mark of gates) if (!triggers.has(mark)) fail('puerta sin mecanismo ' + mark);
    for (const mark of triggers) if (!gates.has(mark)) fail('mecanismo sin puerta ' + mark);
    return {
      id, level, width, height, rows, tiles, specs,
      spawn: { x: start.x + 8, y: start.y + 16 }, exit: { x: end.x + 8, y: end.y + 16 },
      bubble: { x: goal.x + 8, y: goal.y + 16 }
    };
  }

  return { levels, worlds, tileSize, load };
})();
if (typeof module !== 'undefined') module.exports = PCStoryLevels;

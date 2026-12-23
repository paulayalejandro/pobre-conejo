// Una fila contiene la duración en pasos y los bits de los mandos.
// Al omitir el segundo mando se repite el primero en la prueba de pareja.
const sim = require('../public/js/story-sim.js');
const { levels } = require('../public/js/story-levels.js');
function* frames(route) {
  let total = 0;
  for (const row of route) {
    if (
      !Array.isArray(row) ||
      ![2, 3].includes(row.length) ||
      !row.every((v, i) => Number.isInteger(v) && (i ? v >= 0 && v <= 15 : v > 0 && v <= 18000)) ||
      (total += row[0]) > 36000
    )
      throw new Error('Grabación inválida');
    const [n, a, b = a] = row;
    for (let i = 0; i < n; i++) yield [a, b];
  }
}
function replay(level, route, count = 1, observe) {
  const s = sim.create(level, count);
  for (const input of frames(route)) {
    sim.step(s, input);
    observe?.(s, input);
    if (s.done) break;
  }
  return s;
}
function robot(level, jump) {
  const s = sim.create(level);
  for (let i = 0; i < 14400 && !s.done; i++) {
    const b = s.players[0];
    const held = !!(b.input & 4);
    sim.step(s, [2 | (jump && (held ? b.vy < 0 : b.on || (b.air && b.vy >= 0)) ? 4 : 0)]);
  }
  return s;
}
const routes = (level) => require('../tests/routes/' + level.id + '.json');
module.exports = { levels, routes, frames, replay, robot };

const sim = require('../public/js/story-sim.js');

function laboratory(place = []) {
  const rows = Array.from({ length: 16 }, (_, y) => Array(32).fill(y < 10 ? '.' : '#'));
  for (const [x, y, glyphs] of [[2, 9, 'S'], [30, 8, 'R'], [30, 9, 'E'], [28, 4, '*'], ...place])
    rows[y].splice(x, glyphs.length, ...glyphs);
  return { id: 'ensayo', map: rows.map(row => row.join('')).join('\n') };
}
const advance = (s, n, mask = 0, partner = 0) => {
  for (let i = 0; i < n; i++) sim.step(s, [mask, partner]);
  return s.players[0];
};

module.exports = { sim, laboratory, advance };

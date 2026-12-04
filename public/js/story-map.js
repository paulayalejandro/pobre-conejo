/* The Forest overworld is drawn at game resolution. Its stops are HTML buttons. */
const PCStoryMap = (() => {
  const width = 320;
  const height = 180;

  function stops(count) {
    const route = [[39, 78], [115, 66], [202, 77], [279, 65], [245, 116], [150, 114], [53, 114]];
    return route.slice(0, count).map(([x, y]) => ({ x, y }));
  }

  function paint(canvas, points) {
    const g = canvas.getContext('2d');
    const pixel = (color, x, y, w, h) => {
      g.fillStyle = color;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    // A repeatable scatter keeps the scenery fixed when a level unlocks.
    let randomSeed = 41;
    const random = () => (randomSeed = (randomSeed * 16807) % 2147483647) / 2147483647;
    const river = y => 165 + 13 * Math.sin((y - 19) / 22) - y * .08;
    const curves = points.map((point, i) => {
      const prev = i === 0 ? { x: -9, y: 100 } : points[i - 1];
      return Array.from({ length: 49 }, (_, j) => {
        const t = j / 48;
        return {
          x: prev.x + (point.x - prev.x) * t,
          y: prev.y + (point.y - prev.y) * (t * t * (3 - 2 * t))
        };
      });
    });
    const closeToPath = (x, y, dx, dy) => curves.some(curve =>
      curve.some(p => Math.abs(x - p.x) < dx && Math.abs(y - p.y) < dy));

    pixel('#315b42', 0, 0, width, height);
    for (let y = 0; y < height; y += 2) {
      // Raised grassy banks around the central clearing.
      const west = 10 + Math.sin(y / 14) * 7;
      const east = 305 + Math.cos(y / 16) * 9;
      pixel('#477348', west, y, east - west, 2);
      const left = 22 + Math.sin(y / 22) * 12;
      const right = 296 + Math.cos(y / 18) * 9;
      if (y >= 26 && y <= 156) pixel('#638549', left, y, right - left, 2);
      if (y >= 43 && y <= 142) pixel('#72934f', left + 10, y, right - left - 21, 2);
      if (y >= 51 && y <= 135) pixel('#7b9b53', left + 19, y, right - left - 45, 2);
    }

    for (let n = 0; n < 780; n++) {
      const x = Math.floor(random() * width);
      const y = Math.floor(random() * height);
      const color = ['#426d45', '#557d48', '#90a95c', '#9eb66a'][Math.floor(random() * 4)];
      pixel(color, x, y, 1 + Math.floor(random() * 3), 1);
    }

    for (let y = 0; y < height; y += 2) {
      const x = river(y);
      pixel('#3c6049', x - 11, y, 24, 2);
      pixel('#a4a368', x - 9, y, 20, 2);
      pixel('#347776', x - 7, y, 16, 2);
      pixel('#4c9e92', x - 5, y, 10, 2);
      if (y % 10 === 0) pixel('#94d1ad', x - 4 + y % 3, y, 5, 1);
    }

    for (const [i, curve] of curves.entries()) {
      const open = points[i].open;
      for (const { x, y } of curve) pixel(open ? '#665835' : '#59634a', x - 4, y - 3, 9, 8);
      for (const { x, y } of curve) pixel(open ? '#d4ad69' : '#9a9366', x - 3, y - 3, 7, 6);
      for (const { x, y } of curve.filter((_, n) => n % 6 === 0)) pixel(open ? '#f5d490' : '#b0a475', x, y - 2, 2, 1);
    }
    const crossing = curves.flat().filter(p => Math.abs(p.x - river(p.y)) < 10);
    for (const { x, y } of crossing) pixel('#5a3f2a', x - 1, y - 5, 3, 11);
    for (const { x, y } of crossing) pixel('#bd8d56', x, y - 4, 2, 8);
    for (const { x, y } of crossing.filter((_, i) => i % 2 === 0)) pixel('#e6bb7c', x, y - 3, 1, 6);

    const trees = [
      ['....L......', '...LLL.....', '...LLGD....', '..LLLGDD...', '..LLGGD....', '.LLLGGGDD..',
        '.LLGGGGDDD.', '..LGGGGDD..', 'LLGGGGGDDDD', '.LGGGDDDDD.', '...DTTD....', '....TT.....'],
      ['....LLL.....', '..LLLGGDD...', '.LLLGGGGDD..', '.LLGGGGGDDD.', 'LLLGGGGGGDDD', 'LLGGGGGGDDDD',
        '.LGGGGGDDDD.', '..DGGGDDD...', '...DDTDD....', '....TT......']
    ];
    const colors = [
      { L: '#82ae56', G: '#3e824a', D: '#255b40', T: '#6f4a32' },
      { L: '#adc56c', G: '#598b45', D: '#38623b', T: '#785137' }
    ];
    const grove = Array.from({ length: 140 }, () => ({
      x: Math.floor(random() * (width + 8)) - 4,
      y: Math.floor(random() * (height + 8)) - 4,
      kind: random() < .55 ? 0 : 1,
      size: random() < .19 ? 2 : 1
    })).sort((a, b) => a.y - b.y);
    for (const { x, y, kind, size } of grove) {
      if (Math.abs(x - river(y)) < 14 || closeToPath(x, y - 6, 9 * size, 10 * size)) continue;
      const rows = trees[kind];
      pixel('#315b42', x - 6 * size, y - 1, 13 * size, 3);
      for (const [row, line] of rows.entries()) {
        for (const [column, symbol] of [...line].entries()) {
          const color = colors[kind][symbol];
          if (color) pixel(color, x + (column - 6) * size, y + (row - rows.length) * size, size, size);
        }
      }
    }

    for (let i = 0; i < 52; i++) {
      const x = Math.floor(random() * width);
      const y = Math.floor(random() * height);
      if (Math.abs(x - river(y)) < 12 || closeToPath(x, y, 6, 6)) continue;
      pixel('#486f42', x, y, 4, 2);
      pixel(i % 3 === 0 ? '#e5c670' : '#a9bd65', x + 1, y - 1, 2, 2);
    }
  }

  return { width, height, stops, paint };
})();

/* Painted at 320×180. Background layers are cached and move with the camera. */
const PCForestArt = (() => {
  const width = 320;
  const height = 180;
  const sceneWidth = width * 2;
  const scenes = {
    '1-1': {
      sky: ['#497b85', '#91bfa0', '#e3dc9b'], light: '#fff2ad', cloud: '#e5e9ba',
      hills: ['#83a296', '#678b77'], woods: ['#527c69', '#305e50', '#234d3e'],
      grass: ['#c0df66', '#78a348', '#3a653c'], soil: ['#a36843', '#754b39', '#4b3835'],
      flower: '#f5bc65', landmark: 'sun'
    },
    '1-2': {
      sky: ['#427989', '#71aeb1', '#bbddd0'], light: '#e1faf0', cloud: '#c4e6d8',
      hills: ['#719ba3', '#547f88'], woods: ['#4b7f7e', '#285b60', '#1d484f'],
      grass: ['#a6dc85', '#609f69', '#306b52'], soil: ['#8c7961', '#646153', '#3e4744'],
      flower: '#93e1cb', landmark: 'falls'
    },
    '1-3': {
      sky: ['#525378', '#807d93', '#b9b1a0'], light: '#eee1bd', cloud: '#beb8c4',
      hills: ['#77788c', '#625876'], woods: ['#596571', '#433f59', '#302e47'],
      grass: ['#b2d881', '#708f61', '#435744'], soil: ['#967459', '#685149', '#473c40'],
      flower: '#e9a1bd', landmark: 'roots'
    },
    '1-4': {
      sky: ['#655079', '#a16d7e', '#ecaa78'], light: '#ffd094', cloud: '#e7a58d',
      hills: ['#a76f7f', '#835b76'], woods: ['#6c596d', '#503d53', '#362e43'],
      grass: ['#d3bf73', '#9d884e', '#625840'], soil: ['#a2684c', '#784a41', '#4e3439'],
      flower: '#f1a86a', landmark: 'quarry'
    },
    '1-5': {
      sky: ['#527788', '#a8bea0', '#f3d9a0'], light: '#fff2bd', cloud: '#eae2bd',
      hills: ['#94a795', '#749778'], woods: ['#678a6a', '#467454', '#2f5748'],
      grass: ['#d3e787', '#86ac59', '#3d694b'], soil: ['#a47d59', '#795b4d', '#50423c'],
      flower: '#f1a2c2', landmark: 'sun'
    },
    '1-6': {
      sky: ['#3b6484', '#608ca2', '#a2c9c4'], light: '#cae8dc', cloud: '#b2cfd2',
      hills: ['#66929f', '#4b728b'], woods: ['#407782', '#275768', '#1d3f51'],
      grass: ['#a7d6a5', '#619986', '#32666c'], soil: ['#838080', '#575e67', '#3a4655'],
      flower: '#a2deeb', landmark: 'falls'
    },
    '1-7': {
      sky: ['#323653', '#555878', '#998796'], light: '#f1dec1', cloud: '#9e9ab6',
      hills: ['#73718c', '#5c5678'], woods: ['#555c76', '#3e405c', '#2b304b'],
      grass: ['#b2c984', '#718d72', '#425c57'], soil: ['#92766e', '#66545a', '#443d52'],
      flower: '#f0c49c', landmark: 'roots'
    }
  };

  const paint = (g, color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  function canvas(w, h, draw) {
    const layer = document.createElement('canvas');
    layer.width = w;
    layer.height = h;
    draw(layer.getContext('2d'));
    return layer;
  }

  const noise = (x, y) => ((Math.imul(x + 97, 1597334677) ^ Math.imul(y + 83, 3812015801)) >>> 23) / 512;

  function disc(g, color, x, y, r) {
    for (let dy = -r; dy <= r; dy++) {
      const row = Math.floor(Math.sqrt(r ** 2 - dy ** 2));
      paint(g, color, x - row, y + dy, row * 2 + 1, 1);
    }
  }

  function skyline(g, palette) {
    const gradient = g.createLinearGradient(0, 0, 0, 145);
    palette.sky.forEach((color, i) => gradient.addColorStop(i / 2, color));
    g.fillStyle = gradient;
    g.fillRect(0, 0, sceneWidth, height);
    // Horizontal bands retain the stepped look of a small pixel-art backdrop.
    g.globalAlpha = .12;
    for (let y = 8; y < 145; y += 14) paint(g, palette.light, 0, y, sceneWidth, 3);
    g.globalAlpha = 1;
    const sun = palette.landmark === 'quarry' ? 510 : 225;
    g.globalAlpha = .18;
    disc(g, palette.light, sun, 42, 31);
    g.globalAlpha = .42;
    disc(g, palette.light, sun, 42, 24);
    g.globalAlpha = 1;
    disc(g, palette.light, sun, 42, 18);
    g.globalAlpha = .65;
    for (let i = 0; i < 13; i++) {
      const x = 16 + i * 47;
      const y = 21 + noise(i, 4) * 55;
      const w = 17 + Math.round(noise(i, 9) * 43);
      paint(g, palette.cloud, x, y, w, 2);
      paint(g, palette.cloud, x + 7, y - 3, w - 9, 3);
      paint(g, palette.cloud, x + 12, y - 5, w - 17, 2);
    }
    g.globalAlpha = 1;
  }

  function ridge(g, palette) {
    const rocky = palette.landmark === 'quarry' || palette.landmark === 'falls';
    for (const [layer, color] of palette.hills.entries()) {
      for (let x = 0; x < sceneWidth; x += 2) {
        const rise = Math.abs(Math.sin(x / (layer ? 69 : 92) + layer));
        const top = 104 + layer * 17 - Math.floor(rise * (rocky ? 47 : 28))
          + Math.floor(4 * Math.cos(x / 14 + layer));
        paint(g, color, x, top, 2, height - top);
      }
    }
    if (palette.landmark !== 'falls') return;
    for (const [x, y, w] of [[134, 97, 15], [348, 87, 30], [551, 102, 12]]) {
      paint(g, '#608e94', x - 6, y - 3, w + 12, height - y);
      paint(g, '#81c5c6', x, y, w, height - y);
      for (let n = 0; n < w; n += 4) {
        paint(g, n % 8 ? '#a9dbd2' : '#6aaeb6', x + n, y + 3 + n % 5, 2, height - y);
      }
      paint(g, '#b8ddd4', x - 2, y, w + 4, 3);
    }
  }

  function pine(g, x, y, size, body, shade) {
    const s = size / 16;
    paint(g, shade, x - s, y - 7 * s, 3 * s, 8 * s);
    for (let tier = 0; tier < 4; tier++) {
      for (let row = 0; row < 7; row++) {
        const spread = Math.max(1, Math.floor((row + tier * 2) * s));
        const py = y - size + (tier * 2.5 + row) * s;
        paint(g, body, x - spread, py, spread * 2 + 1, Math.ceil(s));
        paint(g, shade, x + Math.floor(spread / 2), py, Math.ceil(spread / 2), Math.ceil(s));
      }
    }
  }

  function grove(g, palette, near) {
    const base = near ? 160 : 133;
    for (let x = 0; x < sceneWidth; x += 3) {
      const top = Math.floor(base + 7 * Math.cos(x / 31) + 10 * Math.sin(x / 71));
      paint(g, palette.woods[near ? 2 : 1], x, top, 3, height - top);
    }
    for (let i = 0; i < (near ? 21 : 47); i++) {
      const span = near ? 31 : 14;
      const x = i * span + Math.round(noise(i, base) * 18);
      const y = base + 5 + Math.floor(7 * Math.cos(x / 31) + 10 * Math.sin(x / 71));
      const size = Math.floor((near ? 24 : 15) + noise(i, 7) * (near ? 40 : 23));
      pine(g, x, y, size, palette.woods[near ? 2 : 0], palette.woods[1]);
    }
    if (!near || palette.landmark !== 'roots') return;
    for (const x of [70, 267, 478, 617]) {
      const crown = 47 + Math.floor(noise(x, 53) * 28);
      for (let branch = 0; branch < 3; branch++) {
        const side = branch === 1 ? -1 : 1;
        const y = crown + 6 + branch * 12;
        for (let reach = 0; reach < 18; reach += 2) {
          paint(g, palette.woods[1], x + reach * side, y - reach / 2, 6, 4);
        }
      }
      paint(g, palette.woods[1], x - 6, crown, 17, 177 - crown);
      paint(g, palette.woods[2], x + 1, crown, 11, 182 - crown);
      for (let i = 0; i < 6; i++) {
        const barkX = x - 5 + Math.floor(noise(x, i) * 14);
        const barkY = crown + 12 + i * 14;
        paint(g, i % 2 ? palette.woods[1] : palette.woods[2], barkX, barkY, 2, 7 + i);
      }
      disc(g, palette.woods[2], x + 15, crown - 4, 14);
      disc(g, palette.woods[2], x - 13, crown - 2, 15);
      disc(g, palette.woods[1], x - 2, crown - 12, 14);
      for (let i = 0; i < 24; i++) {
        paint(g, palette.woods[2], x - i, 143 + Math.floor(i / 2), 17, 4);
        paint(g, palette.woods[2], x + i, 146 + Math.floor(i / 3), 9, 3);
      }
    }
  }

  const cache = new Map();

  function backdrop(g, id, cameraX, cameraY, time, reduced) {
    const palette = scenes[id] ?? scenes['1-1'];
    if (!cache.has(palette)) {
      cache.set(palette, [
        canvas(sceneWidth, height, c => skyline(c, palette)),
        canvas(sceneWidth, height, c => ridge(c, palette)),
        canvas(sceneWidth, height, c => grove(c, palette, false)),
        canvas(sceneWidth, height, c => grove(c, palette, true))
      ]);
    }
    const depths = [.08, .19, .32, .51];
    for (const [i, layer] of cache.get(palette).entries()) {
      const offset = Math.round(cameraX * depths[i] * 2) / 2;
      const first = Math.floor(offset / sceneWidth);
      const y = i === 0 ? 0 : Math.round((72 - cameraY) * depths[i] * .38 * 2) / 2;
      for (let n = first; n <= first + 1; n++) {
        const flip = n % 2 !== 0;
        g.save();
        g.translate(n * sceneWidth - offset + (flip ? sceneWidth : 0), y);
        if (flip) g.scale(-1, 1);
        g.drawImage(layer, 0, 0);
        g.restore();
      }
    }
    // Ambient motes sit behind the interactive terrain and can be frozen.
    for (let i = 0; i < 14; i++) {
      const drift = reduced ? 0 : Math.sin(time * .65 + i) * 11;
      const x = (35 + i * 71 + drift - Math.round(cameraX * .43)) % width;
      const y = 30 + noise(i, 49) * 103 + drift / 3;
      g.globalAlpha = .3;
      paint(g, palette.light, (x + width) % width, y, i % 4 === 0 ? 2 : 1, 1);
      g.globalAlpha = 1;
    }
  }

  function terrain(g, id, tiles) {
    const { soil, grass, flower } = scenes[id] ?? scenes['1-1'];
    for (const p of tiles) {
      const { x, y, w, h } = p;
      const col = x / w;
      const row = y / h;
      paint(g, soil[p.grass ? 1 : 2], x, y, w, h);
      for (let n = 0; n < 4; n++) {
        const ox = Math.floor(noise(col * 5 + n, row) * (w - 4));
        const oy = p.grass ? 7 + n * 2 : 2 + n * 3;
        const shade = n === 0 && p.grass ? soil[0] : soil[1];
        paint(g, shade, x + ox, y + oy, 3 + n % 2, 1 + n % 3);
      }
      if (p.leftEdge) paint(g, soil[2], x, y, 2, h);
      if (p.rightEdge) paint(g, soil[2], x + w - 2, y, 2, h);
      if (!p.grass) continue;
      paint(g, grass[2], x, y, w, 5);
      paint(g, grass[1], x, y + 1, w, 3);
      paint(g, grass[0], x, y, w, 1);
      for (let i = 1; i < w; i += 4) {
        const length = 2 + Math.floor(noise(col, i) * 4);
        paint(g, grass[2], x + i, y + 3, 2, length);
        if (length > 3) paint(g, soil[0], x + i + 2, y + 8, 1, 4);
      }
      const detail = noise(col, 13);
      if (detail > .82) {
        paint(g, grass[2], x + 8, y - 4, 1, 4);
        paint(g, grass[1], x + 6, y - 2, 3, 1);
        paint(g, flower, x + 7, y - 5, 3, 2);
        paint(g, '#eef0bc', x + 8, y - 5, 1, 1);
      } else if (detail > .64) {
        paint(g, grass[2], x + 3, y - 2, 7, 2);
        paint(g, grass[1], x + 4, y - 3, 4, 2);
        paint(g, grass[0], x + 5, y - 4, 1, 1);
      }
    }
  }

  function platform(g, id, p, time) {
    const { soil, grass } = scenes[id] ?? scenes['1-1'];
    const { x, y, w } = p;
    const moving = p.dx !== undefined;
    paint(g, '#1a302f', x, y, w, 7);
    paint(g, moving ? '#43858b' : soil[1], x + 1, y + 2, w - 2, 4);
    paint(g, moving ? '#b5efde' : grass[0], x, y, w, 1);
    paint(g, moving ? '#5abab0' : grass[1], x + 1, y + 1, w - 2, 2);
    for (let i = 2; i < w - 1; i += 5) {
      const tint = moving ? (Math.floor(time * 3) % 2 ? '#f8d373' : '#91cbd0') : grass[2];
      paint(g, tint, x + i, y + 4, 2, moving ? 2 : 4);
    }
  }

  // The ground never moves. Retain only the current level's pixels, including flowers.
  let groundTiles, groundImage;
  function drawGround(g, run) {
    if (groundTiles !== run.ground) {
      groundImage = canvas(run.width, run.height, layer => terrain(layer, run.level.id, run.ground));
      groundTiles = run.ground;
    }
    // Include the far edge while the camera is between logical pixels.
    const x = Math.floor(run.x), y = Math.floor(run.y);
    g.drawImage(groundImage, x, y, width + 1, height + 1, x, y, width + 1, height + 1);
  }
  return { backdrop, terrain, drawGround, platform };
})();

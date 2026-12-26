/* Último reparto. Todo se pinta en píxeles lógicos de 320 × 180.
   El reloj visual solo mueve adornos. La simulación da posición y estado de cada peligro. */
const PCStoryScenery = (() => {
  'use strict';
  const ink = '#20182e', cream = '#fff6cc', mint = '#a4ffdc', coal = '#3b263c';
  const round = Math.round, tau = Math.PI * 2;
  const mod = (x, n) => ((x % n) + n) % n;
  function noise(x, y) {
    const n = Math.imul(x + 97, 1597334677) ^ Math.imul(y + 83, 3812015801);
    return (Math.imul(n ^ (n >>> 16), 0x7feb352d) >>> 20) / 4096;
  }
  const rand = (x, y, n) => Math.floor(noise(x, y) * n);

  function image(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    draw(g);
    return canvas;
  }

  function rect(g, c, x, y, w = 1, h = 1) {
    g.fillStyle = c;
    g.fillRect(round(x), round(y), round(w), round(h));
  }

  function oval(g, c, x, y, rx, ry = rx) {
    for (let j = -ry; j <= ry; j++) {
      const dx = Math.floor(rx * Math.sqrt(1 - (j / ry) ** 2));
      rect(g, c, x - dx, y + j, 2 * dx + 1);
    }
  }

  function line(g, c, x, y, x1, y1, size = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x), Math.abs(y1 - y))));
    for (let i = 0; i <= n; i++) rect(g, c, x + (x1 - x) * i / n, y + (y1 - y) * i / n, size, size);
  }

  function pattern(g, x, y, rows, colors) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const c = colors[row[i]];
        if (c) rect(g, c, x + i, y + j);
      }
    }
  }

  // En las capas de fondo se acota el contraste. Reservamos el trazo oscuro para el primer plano.
  const span = 512;
  const palette = (sky, sun, haze, far, hill, tree, light, shade, glint, grass, soil) =>
    ({ sky, sun, haze, far, hill, tree, light, shade, glint, grass, soil });
  const meadow = ['#d4ff8a', '#8ad751', '#48a04c', '#296051'];
  const fern = ['#ceffa0', '#75d978', '#39a374', '#235457'];
  const moss = ['#f4ee91', '#b9cb59', '#659548', '#3b5155'];
  const soilDay = ['#b46942', '#8a463b', '#613441', '#482c3c'];
  const soilDusk = ['#ac6550', '#80424a', '#582f47', '#392741'];
  const soilNight = ['#8d5960', '#68415a', '#493454', '#30253f'];
  const skies = {
    '1-1': palette(['#268b9d', '#79cabb', '#ffcc8f'], '#ffe9a8', '#e1e2b9', '#77b4a0', '#499591',
      '#2d7477', '#469082', '#295664', '#f3bd76', meadow, soilDay),
    '1-2': palette(['#3f7b80', '#a8d7a2', '#ffd49a'], '#fff5b4', '#d2e7a4', '#7caf89', '#478983',
      '#405969', '#8f6554', '#473650', '#ffc376', meadow, soilDay),
    '1-3': palette(['#252849', '#388a8c', '#82d4a0'], '#a9efbb', '#71b8a2', '#36697b', '#285269',
      '#26435c', '#405a68', '#212840', '#89efd8', fern, soilNight),
    '1-4': palette(['#8a5885', '#ff9578', '#ffcf83'], '#ffe59b', '#ffcc95', '#cc7471', '#995879',
      '#754665', '#ae635b', '#513557', '#ffc77b', moss, soilDusk),
    '1-5': palette(['#343478', '#996599', '#ffbd84'], '#ffe2ac', '#d5999c', '#9d6291', '#6a5386',
      '#4f426a', '#92586e', '#3e325c', '#ffc882', meadow, soilDusk),
    '1-6': palette(['#2c3880', '#6181b8', '#8ae3cc'], '#d8e9c3', '#96bbcf', '#5386a7', '#416d99',
      '#265479', '#347386', '#243c67', '#efd193', fern, soilNight),
    '1-7': palette(['#412c66', '#a95782', '#f3967a'], '#ffdd86', '#b37692', '#995974', '#684571',
      '#4f3760', '#975977', '#382a50', '#f9a56d', moss, soilDusk),
    '1-8': palette(['#2a2449', '#943e5b', '#e49558'], '#ffd883', '#dc8863', '#8c4a66', '#663953',
      '#4c3253', '#875268', '#352339', '#fdb768', fern, soilNight),
    '1-S': palette(['#1d224e', '#58458a', '#f5a599'], '#ffe8ad', '#9386b8', '#71578f', '#4b447f',
      '#383465', '#635187', '#29264d', '#ddb2e3', fern, soilNight)
  };

  function canopy(g, x, y, radius, light, dark, seed) {
    const pieces = [];
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4;
      pieces.push([x + round(u * radius), y + round((u * u - 1) * radius * .6)
        + rand(i, seed, 5), round(radius * (.29 + .31 * noise(i + 8, seed)))]);
    }
    for (const [px, py, r] of pieces) oval(g, dark, px, py + 4, r + 1, r);
    for (const [px, py, r] of pieces) {
      oval(g, light, px, py, r);
      for (let i = 0; i < 4; i++) {
        const dx = rand(px, i, r * 2) - r;
        rect(g, dark, px + dx, py + rand(i, px, r), 2 + i % 2, i % 2 + 1);
      }
    }
  }

  function sky(g, p, id) {
    const gradient = g.createLinearGradient(0, 0, 0, 130);
    p.sky.forEach((c, i) => gradient.addColorStop(i / 2, c));
    rect(g, gradient, 0, 0, span, 180);
    const night = id >= '1-5', sx = id === '1-6' ? 223 : 85, sy = night ? 38 : 57;
    if (night) {
      for (let i = 0; i < 93; i++) {
        const x = rand(i, 2, span), y = rand(i, 6, 90);
        rect(g, i % 5 ? p.haze : p.sun, x, y);
        if (i % 19 === 2) {
          rect(g, p.sun, x - 1, y, 3);
          rect(g, p.sun, x, y - 1, 1, 3);
        }
      }
    }
    if (id === '1-S') {
      for (let x = 0; x < span; x += 2) {
        const y = 33 + 16 * Math.sin(tau * x / span) + 10 * Math.cos(tau * x / 256);
        for (let i = 0; i < 10; i++) {
          g.globalAlpha = (10 - i) / 36;
          rect(g, '#8aebd8', x, y - i * 4, 2, 4);
        }
      }
      g.globalAlpha = 1;
    }
    const radius = night ? 13 : 20;
    for (let i = 3; i > 0; i--) {
      g.globalAlpha = .07 + .05 * (3 - i);
      oval(g, p.sun, sx, sy, radius + i * 7);
    }
    g.globalAlpha = 1;
    oval(g, p.sun, sx, sy, radius);
    if (night) {
      oval(g, p.haze, sx - 5, sy - 5, 3);
      rect(g, p.haze, sx - 4, sy, 3, 2);
      oval(g, p.haze, sx + 6, sy + 4, 2);
    }
    for (let i = 0; i < 15; i++) {
      const x = 8 + rand(i, 58, span - 86), y = 9 + rand(i, 42, 77);
      const w = 24 + rand(i, 29, 49);
      g.globalAlpha = night ? .24 : .54;
      rect(g, p.haze, x, y, w, 2);
      rect(g, p.haze, x - 5, y + 3, Math.floor(w * .56));
      for (let j = 0; j < 5; j++) {
        const r = 3 + rand(i, j, 5);
        const pos = x + w * (j + 1) / 7;
        for (let k = 0; k < r; k++) {
          const dw = round(Math.sqrt(r * r - (r - k) ** 2));
          rect(g, p.haze, pos - dw, y + k - r, dw * 2);
        }
      }
      g.globalAlpha = 1;
    }
  }

  function hills(g, p) {
    for (let layer = 0; layer < 2; layer++) {
      const c = layer ? p.hill : p.far;
      for (let x = 0; x < span; x++) {
        const a = x * tau / span;
        const y = 85 + layer * 24 + 12 * Math.cos(3 * a + layer) + 8 * Math.cos(6 * a)
          + 6 * Math.sin(2 * a + layer * 3) + 2 * Math.cos(24 * a + layer);
        rect(g, c, x, y, 1, 200);
        if (x % 5 === 0) {
          const h = 4 + rand(layer, x, 12);
          for (let j = 0; j < h; j++) {
            const w = Math.floor((j + (j % 4)) / 5);
            rect(g, c, x - w, y + 2 + j - h, w * 2 + 1);
          }
        }
      }
    }
  }

  function cable(g, p, x, y, w, sag) {
    for (let i = 0; i < w; i++) {
      const t = i / w;
      rect(g, p.tree, x + i, y + 4 * t * (1 - t) * sag);
    }
  }

  function envelope(g, x, y, edge, paper, seal) {
    rect(g, edge, x, y, 10, 7);
    rect(g, paper, x + 1, y + 1, 8, 5);
    line(g, edge, x + 1, y + 1, x + 4, y + 3);
    line(g, edge, x + 8, y + 1, x + 5, y + 3);
    rect(g, seal, x + 4, y + 3, 2, 2);
  }

  function satchel(g, p, x, y) {
    rect(g, p.tree, x - 1, y - 1, 2, 11);
    rect(g, p.tree, x - 4, y + 3, 8, 2);
    oval(g, p.tree, x, y + 13, 9, 8);
    oval(g, p.light, x - 1, y + 12, 7, 7);
    line(g, p.tree, x - 7, y + 9, x + 4, y + 17, 2);
    rect(g, p.glint, x + 1, y + 12, 3, 3);
  }

  function lamp(g, p, x, y) {
    g.globalAlpha = .12;
    oval(g, p.glint, x, y, 10);
    oval(g, p.glint, x, y, 6);
    g.globalAlpha = 1;
    rect(g, p.tree, x - 3, y - 4, 7, 8);
    rect(g, p.glint, x - 2, y - 3, 5, 6);
    rect(g, p.sun, x - 1, y - 2, 2, 3);
    rect(g, p.tree, x - 4, y - 5, 9);
    rect(g, p.tree, x - 2, y - 6, 5);
  }

  function clock(g, p, x, y) {
    oval(g, p.shade, x, y + 2, 21);
    oval(g, p.tree, x, y, 20);
    oval(g, p.light, x, y, 18);
    oval(g, p.tree, x, y, 16);
    oval(g, p.glint, x, y, 15);
    g.globalAlpha = .5;
    oval(g, p.sun, x, y + 2, 12);
    g.globalAlpha = 1;
    for (let i = 0; i < 12; i++) {
      const a = tau * i / 12;
      rect(g, p.tree, x + 13 * Math.cos(a) - 1, y + 13 * Math.sin(a) - 1, 2, 2);
    }
    line(g, p.tree, x, y, x + 5, y - 6, 2);
    line(g, p.tree, x, y, x - 10, y - 3, 2);
    oval(g, p.shade, x, y, 2);
  }

  function postHouse(g, p, x, y, sorting) {
    rect(g, p.tree, x - 34, y, 68, 96);
    rect(g, p.light, x - 29, y + 2, 37, 84);
    rect(g, p.tree, x - 24, y - 25, 8, 25);
    rect(g, p.tree, x - 26, y - 27, 12, 4);
    for (let j = 0; j < 34; j++) {
      const w = Math.floor(4 + j * .78 + j * j / 88);
      rect(g, p.tree, x - w, y - 31 + j, w * 2);
      if (j % 6 !== 2) rect(g, p.light, x - w + 4, y - 31 + j, w);
    }
    rect(g, p.tree, x - 42, y - 4, 84, 5);
    rect(g, p.tree, x - 1, y - 47, 2, 18);
    for (let j = 0; j < 10; j++) rect(g, sorting ? p.light : p.tree, x + 1, y - 46 + j, 17 - Math.min(j, 10 - j));
    for (let j = 0; j < 3; j++) {
      const px = x - 23 + j * 18;
      rect(g, p.tree, px - 2, y + 10, 14, 21);
      rect(g, j === 1 ? p.hill : p.glint, px, y + 12, 10, 17);
      rect(g, p.tree, px + 4, y + 11, 2, 18);
      rect(g, p.tree, px, y + 18, 12, 2);
    }
    if (sorting) clock(g, p, x, y - 4);
    else {
      oval(g, p.tree, x, y - 12, 9);
      oval(g, p.glint, x, y - 12, 6);
      rect(g, p.tree, x - 1, y - 18, 2, 12);
      rect(g, p.tree, x - 6, y - 13, 12, 2);
    }
    rect(g, p.tree, x - 41, y + 34, 82, 6);
    for (let j = 0; j < 12; j++) rect(g, p.tree, x - 38 + j * 7, y + 24, 2, 10);
    rect(g, p.tree, x - 40, y + 23, 80, 2);
    rect(g, p.tree, x - 25, y + 48, 23, 35);
    oval(g, p.tree, x - 14, y + 49, 11, 6);
    rect(g, p.shade, x - 22, y + 50, 18, 30);
    rect(g, p.glint, x - 9, y + 57, 2, 3);
  }

  function crane(g, p, x, y, side) {
    const arm = x + side * 57;
    line(g, p.tree, x - 7, 175, x + 2, y, 6);
    line(g, p.tree, x + 9, 175, x + 1, y, 6);
    line(g, p.tree, x, y + 32, arm - side * 19, y + 5, 5);
    line(g, p.tree, x - side * 14, y, arm, y, 5);
    line(g, p.tree, x - side * 7, y, x, y - 13);
    line(g, p.tree, x + 1, y - 13, arm + 1, y);
    line(g, p.light, x - side * 14, y, arm, y);
    for (let i = 0; i < 7; i++) {
      const d = 3 + i;
      line(g, p.tree, x - d, y + 31 + i * 14, x + d + 2, y + 22 + i * 14, 3);
    }
    oval(g, p.tree, arm + 2, y + 1, 5);
    oval(g, p.light, arm + 2, y + 1, 3);
    rect(g, p.tree, arm + 2, y + 5, 1, 26);
    satchel(g, p, arm + 2, y + 31);
  }

  function stream(g, p) {
    const water = '#4984a9';
    for (let i = 0; i < 4; i++) {
      const x = 46 + i * 121, y = 70 + rand(i, 6, 26);
      rect(g, p.hill, x - 7, y, 56, 85);
      for (let j = 0; j < 12; j++) {
        const px = x + j * 3, h = rand(i, j, 9);
        rect(g, j % 3 ? water : p.haze, px, y + h, 3, 65);
        rect(g, p.hill, px - 7, y - 7, 10, h + 8);
        rect(g, p.far, px, y + h + 6 + rand(j, i, 19), 2, 8);
      }
      for (let j = 0; j < 6; j++) oval(g, p.hill, x + j * 7, y - 5, 6, 8 + rand(j, i, 12));
      for (let j = 0; j < 11; j++) oval(g, p.far, x + j * 4, 134 - rand(i, j, 7), 7, 6);
    }
    rect(g, water, 0, 134, span, 50);
    for (let i = 0; i < 74; i++) rect(g, i % 3 ? p.hill : p.haze, rand(i, 45, span), 136 + rand(i, 3, 44), 4 + rand(i, 5, 18));
    for (const x of [133, 382]) {
      rect(g, p.tree, x - 22, 126, 46, 5);
      rect(g, p.tree, x - 15, 131, 32, 4);
      rect(g, p.tree, x, 91, 2, 36);
      for (let i = 0; i < 25; i++) rect(g, p.haze, x - 3 - Math.floor(i * .6), 94 + i, 1 + Math.floor(i * .6));
      lamp(g, p, x + 10, 121);
      envelope(g, x - 7, 120, p.tree, p.haze, p.light);
    }
  }

  function scenery(g, p, id) {
    hills(g, p);
    if (id === '1-1') {
      canopy(g, 231, 66, 49, p.hill, p.tree, 26);
      postHouse(g, p, 238, 81, false);
      for (let x = 0; x < span; x += 256) cable(g, p, x, 12, 256, 20);
      for (const x of [30, 179, 354, 449]) {
        const t = (x % 256) / 256;
        satchel(g, p, x, 12 + 80 * t * (1 - t));
      }
    } else if (id === '1-4') {
      crane(g, p, 245, 45, -1);
      crane(g, p, 33, 72, 1);
      crane(g, p, 415, 64, -1);
      for (let i = 0; i < 16; i++) {
        const x = i * 32 + 3, y = 110 + rand(i, 2, 28);
        rect(g, p.tree, x, y, 29, 100);
        rect(g, p.light, x + 3, y + 3, 10, 78);
        line(g, p.tree, x, y, x + 25, y + 27, 4);
      }
    } else if (id === '1-5') {
      for (let x = 0; x < span; x += 32) {
        const y = 83 + rand(x, 11, 25);
        rect(g, p.tree, x, y, 32, 90);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) {
          const px = x + 1 + i * 10, py = y + 4 + j * 8;
          rect(g, p.shade, px, py, 9, 7);
          rect(g, rand(px, j, 6) ? p.light : p.glint, px + 1, py + 2, 7, 4);
        }
      }
      postHouse(g, p, 160, 68, true);
      postHouse(g, p, 421, 76, false);
    } else if (id === '1-6') stream(g, p);
    else if (id === '1-7') {
      for (let i = 0; i < 21; i++) {
        const x = 9 + i * 24, y = 84 + rand(i, 14, 58);
        rect(g, p.tree, x, y, 14, 112);
        rect(g, p.light, x, y, 6, 112);
        for (let k = 0; k < 5; k++) rect(g, k % 2 ? p.tree : p.light, x + 3 * k, y - rand(k, x, 9), 2, 12);
      }
      for (const x of [160, 431]) {
        rect(g, p.tree, x - 49, 88, 98, 36);
        for (let i = 0; i < 4; i++) {
          oval(g, p.tree, x - 33 + i * 22, 126, 16);
          oval(g, p.light, x - 33 + i * 22, 126, 9);
        }
        rect(g, p.tree, x + 10, 64, 30, 28);
        rect(g, p.glint, x + 14, 68, 20, 17);
        rect(g, p.tree, x + 18, 68, 3, 17);
        for (let j = 0; j < 6; j++) oval(g, p.hill, x - 26 - j * 5, 28 - j * 4, 3 + j * 2);
        rect(g, p.tree, x - 32, 34, 13, 61);
        rect(g, p.tree, x - 35, 29, 19, 7);
        line(g, p.tree, x + 36, 82, x + 63, 51, 8);
        oval(g, p.tree, x + 72, 54, 25);
        oval(g, p.light, x + 72, 54, 15);
        oval(g, p.tree, x + 72, 54, 8);
        for (let i = 0; i < 10; i++) {
          const a = i * tau / 10;
          rect(g, p.tree, x + 67 + 25 * Math.cos(a), 51 + 25 * Math.sin(a), 10, 7);
        }
      }
    } else if (id === '1-S') {
      for (const [x, y] of [[37, 89], [137, 68], [257, 59], [432, 87]]) {
        rect(g, p.hill, x, y, 8, 135);
        rect(g, p.tree, x - 9, y - 10, 26, 17);
        rect(g, p.light, x - 7, y - 8, 20, 15);
        envelope(g, x - 2, y - 5, p.tree, p.glint, p.light);
        rect(g, p.tree, x + 12, y - 22, 3, 16);
        rect(g, p.light, x + 6, y - 22, 8, 6);
      }
    }
  }

  function woodland(g, p, id) {
    for (let i = 0; i < 20; i++) {
      const x = i * 26, y = (id === '1-6' ? 179 : 150) + rand(i, 61, 23);
      rect(g, p.tree, x - 12, y, 30, 100);
      canopy(g, x, y - 5, 14 + rand(i, 21, 12), p.tree, p.shade, i);
    }
    const trees = id === '1-6' ? [17, 308, 481] : [19, 310, 366, 478];
    for (const x of trees) {
      const width = 12 + rand(x, 2, 9);
      const y = 46 + rand(x, 49, 48);
      rect(g, p.shade, x - 3, y, width, 212);
      rect(g, p.tree, x - 3, y, 4, 185);
      line(g, p.shade, x + 5, y + 21, x - 17, y - 1, 7);
      line(g, p.shade, x + 3, y + 38, x + 26, y + 9, 5);
      for (let j = 0; j < 10; j++) rect(g, p.tree, x + 3 + rand(x, j, width - 7), y + 12 + rand(j, x, 95), 1, 7 + rand(x + 2, j, 17));
      canopy(g, x, y - 1, x < 30 ? 18 : 29, p.tree, p.shade, x);
    }
    if (id === '1-6') {
      // Juncos. Entre las dos orillas queda abierto el paso de la barca.
      for (let i = 0; i < 55; i++) {
        const x = rand(i, 23, span), y = 148 + rand(i, 77, 34);
        const s = i % 2 ? 1 : -1;
        line(g, p.shade, x, y, x + 4 * s, y - 21);
        rect(g, p.tree, x + 4 * s - 1, y - 27, 3, 8);
      }
    }
  }

  function hollow(g, p, id) {
    if (id === '1-2') {
      // Costillas del tronco, con ventanas abiertas a copas más lejanas.
      for (let i = 0; i < span; i += 128) {
        const x = i + 65, y = 55 + rand(i + 8, 7, 34);
        rect(g, p.shade, i, 0, 128, 222);
        for (let j = 0; j < 19; j++) {
          const px = i + rand(j, i, 113), py = rand(i, j, 168);
          rect(g, j % 3 ? p.tree : p.light, px, py, rand(i, j, 8) + 2, 13 + rand(j, i, 62));
        }
        oval(g, p.light, x, y, 46, 61);
        oval(g, p.tree, x, y + 1, 42, 57);
        oval(g, p.far, x, y + 2, 39, 54);
        oval(g, p.haze, x, y + 4, 36, 51);
        g.save();
        g.beginPath();
        g.ellipse(x, y + 4, 36, 51, 0, 0, tau);
        g.clip();
        canopy(g, x + 6, y + 6, 26, p.far, p.hill, i);
        rect(g, p.hill, x - 43, y + 14, 87, 45);
        canopy(g, x - 23, y + 32, 31, p.hill, p.tree, i + 9);
        rect(g, p.tree, x - 2, y - 52, 4, 114);
        rect(g, p.tree, x - 40, y - 7, 80, 4);
        g.restore();
        rect(g, p.shade, x - 44, y + 45, 88, 5);
        rect(g, p.tree, x - 32, y + 50, 64, 5);
        for (let j = 0; j < 4; j++) {
          rect(g, p.shade, x - 22 + j * 13, y + 34, 13, 12);
          envelope(g, x - 21 + j * 13, y + 33, p.shade, p.light, p.glint);
        }
      }
    } else if (id === '1-3') {
      for (let x = 0; x < span; x++) {
        const y = round(44 + Math.sin(tau * x / span * 4) * 29 + Math.cos(x * tau / 64) * 8);
        rect(g, p.tree, x, 0, 1, y);
        rect(g, p.hill, x, y, 1, 6 + rand(x, 3, 5));
        rect(g, p.hill, x, 114 + Math.cos(x * tau / 128) * 12, 1, 130);
      }
      for (let i = 0; i < 16; i++) {
        const x = 15 + i * 32;
        line(g, p.hill, x, 5, x + 11, 75, 4);
        line(g, p.hill, x + 11, 75, x - 11, 141, 5);
        for (let j = 0; j < 5; j++) {
          const px = x - 13 + rand(i, j, 29), py = 125 + rand(j, i, 52);
          rect(g, p.tree, px, py, 4, 42);
          oval(g, p.tree, px + 1, py, 13, 6);
          oval(g, p.far, px, py - 2, 10, 4);
          rect(g, p.haze, px - 7, py - 4, 6);
        }
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const x = i * 128;
        rect(g, p.tree, x, 0, 127, 220);
        for (let j = 0; j < 8; j++) {
          for (let k = 0; k < 4; k++) {
            const px = x + 2 + k * 31, py = j * 26;
            rect(g, p.shade, px, py, 29, 24);
            for (let n = 0; n < 3; n++) {
              const w = 3 + rand(n, px, 6), h = 2 + rand(py + n, px, 17);
              rect(g, rand(n + py, px, 3) ? p.hill : p.light, px + 2 + n * 9, py + 24 - h, w, h);
            }
          }
        }
        if (i % 2) {
          oval(g, p.hill, x + 42, 89, 49, 74);
          oval(g, p.shade, x + 42, 92, 43, 69);
          for (let j = 0; j < 4; j++) rect(g, p.tree, x + 9, 81 + j * 13, 65, 12);
          clock(g, p, x + 42, 52);
        }
        rect(g, p.tree, x + 116, 0, 2, 38 + i * 11);
        lamp(g, p, x + 117, 41 + i * 11);
      }
    }
  }

  function roots(g, p, id) {
    for (let i = 0; i < 5; i++) {
      const x = i * 106 + 12;
      const s = i % 2 ? 1 : -1;
      for (let j = 0; j < 210; j++) {
        const px = x + s * (6 * Math.sin(j * .08) + 14 * Math.cos(j * .031));
        const w = 9 + Math.max(0, 25 - j / 2) + Math.max(0, j / 2 - 78);
        rect(g, p.shade, px, j, w);
        rect(g, id === '1-2' ? p.light : p.tree, px + 1, j, 5);
        rect(g, p.shade, px + 2, j, 2);
        if (j === 84 || j === 116) {
          line(g, p.shade, px, j, px + s * 24, j - 20, 6);
          line(g, p.shade, px + s * 24, j - 20, px + s * 31, j - 36, 3);
        }
      }
      if (id === '1-3') {
        for (let j = 0; j < 3; j++) {
          const y = 4 + rand(j, i, 73);
          rect(g, p.shade, x + 24 + j * 7, 0, 1, y);
          rect(g, p.tree, x + 22 + j * 7, y, 4, 5);
        }
        lamp(g, p, x + 24, 8 + rand(0, i, 73));
      }
    }
    rect(g, p.shade, 0, 174, span, 43);
    for (let i = 0; i < 12; i++) {
      const x = i * 46;
      oval(g, p.shade, x, 179, 35, 26 + rand(i, 70, 21));
      for (let j = 0; j < 4; j++) {
        const px = x + 3 + 9 * j;
        const py = 169 + rand(i, j, 18);
        oval(g, p.tree, px, py, 5 + rand(px, j, 11), 9 + rand(i + 9, j, 14));
        oval(g, p.shade, px - 2, py + 4, 5 + rand(px, j, 11), 9 + rand(i + 9, j, 14));
      }
    }
  }

  let scene;
  function backdrop(g, id, cameraX, cameraY, time, reduced) {
    const p = skies[id] || skies['1-1'];
    if (scene?.id !== id) {
      const inside = ['1-2', '1-3', '1-8'].includes(id);
      scene = { id, layers: [
        image(span, 180, b => sky(b, p, id)),
        image(span, 212, b => inside ? hollow(b, p, id) : scenery(b, p, id)),
        image(span, 212, b => inside ? roots(b, p, id) : woodland(b, p, id))
      ] };
    }
    const t = reduced ? 0 : time;
    const offsets = [0, .13, id === '1-2' || id === '1-8' ? .13 : .33];
    for (let i = 0; i < 3; i++) {
      const offset = reduced ? 0 : mod(round(cameraX * offsets[i]), span);
      const y = reduced ? 0 : -round(14 * i * (1 - Math.exp(-Math.max(0, cameraY) / 330)));
      const layer = scene.layers[i];
      g.drawImage(layer, -offset, y);
      if (offset > span - 320) g.drawImage(layer, span - offset, y);
      if (i === 1 && id === '1-1') {
        const age = (t + 1.8) % 4;
        envelope(g, mod(160 + 15 * Math.cos(age * 2) - offset + 50, span) - 50, 47 + age * 29, p.tree, p.haze, p.light);
      }
    }
    for (let i = 0; i < 15; i++) {
      const x = mod(rand(i, 83, 340) + Math.cos(t * .5 + i) * 11 - (reduced ? 0 : cameraX * .43), 340) - 10;
      const y = 37 + rand(i, 34, 126) + Math.sin(t + i) * 8;
      if (id === '1-6') rect(g, p.haze, x, y, 1, 3);
      else {
        g.globalAlpha = .1;
        oval(g, p.glint, x, y, 3);
        g.globalAlpha = .5 + .18 * Math.sin(t * 3 + i);
        rect(g, p.sun, x, y, 2, 2);
        g.globalAlpha = 1;
      }
    }
  }

  // Las cuatro superficies se ensamblan por vecindad. No hay junta interior en una veta.
  const tile = 16;
  const solid = c => c === '#' || c === 'X' || c === ':';
  const fracture = ['#90779a', '#635477', '#483856', '#322942'];
  const earth = ['#ffda82', '#ebb064', '#c17b41', '#9c5635'];
  function pebbles(g, colors, tx, ty, count) {
    for (let n = 0; n < count; n++) {
      const px = 2 + rand(tx * 7 + n, ty, 11), py = 2 + rand(tx, ty * 17 + n, 11);
      const w = 1 + rand(tx + n, ty, 4);
      rect(g, colors[3], px, py, w, w > 2 ? 2 : 1);
      if (w >= 2) rect(g, colors[1], px, py - 1, w - 1);
    }
  }

  function rockFace(g, tx, ty, p, left, right, base, surface) {
    const [rim, fill, shade, dark] = p.soil;
    rect(g, shade, 0, 0, tile, tile);
    const n = rand(tx, ty, 6);
    if (n < 3) {
      // La sombra se prolonga en pequeñas bolsas de arcilla.
      const x = n * 3 + 4, y = 5 + rand(ty, tx, 7);
      oval(g, dark, x, y, 4, 3);
      rect(g, dark, x - 2, y - 3, 5, 6);
      if (!n) rect(g, shade, x - 1, y + 2, 6, 2);
    }
    pebbles(g, p.soil, tx, ty, 3);
    if (left || right) {
      const x = left ? 1 : 14, s = left ? 1 : -1;
      rect(g, fill, x, 0, 1, 16);
      rect(g, fill, x + s, n, 1, 7);
      rect(g, rim, x, 5, 1, 2);
    }
    if (base) {
      rect(g, dark, 0, 12, 16, 3);
      rect(g, shade, 4 + n, 12, 5, 2);
    }
    if (!surface) return;
    const [light, grass, leaf, under] = p.grass;
    rect(g, fill, 0, 3, 16, 5);
    rect(g, rim, 2 + n, 7, 3);
    for (let x = 0; x < tile; x += 2) {
      const h = 3 + rand(ty + x, tx, 4);
      rect(g, under, x, 1, 2, h);
      rect(g, leaf, x, 1, 2, h - 1);
      rect(g, grass, x, 1, 2, 1 + rand(tx, ty + x, 2));
    }
    rect(g, light, 0, 0, 16);
    rect(g, light, 1 + n, 1, 3);
    rect(g, grass, 10 + n, 0, 1, 2);
    for (let i = 0; i < n; i++) {
      const x = 2 + rand(tx * 9 + i, ty, 12), h = 1 + rand(tx, ty * 9 + i, 3);
      rect(g, leaf, x, -h, 1, h);
      rect(g, grass, x + (i % 2 ? 1 : -1), -h, 1, h);
    }
    if (n === 5 && rand(ty, 23 + tx, 3) === 0) {
      rect(g, under, 6, -6, 1, 6);
      rect(g, grass, 4, -4, 2, 2);
      rect(g, '#ec8ca1', 5, -7, 3, 3);
      rect(g, '#ffc3b5', 5, -7, 2);
    }
  }

  function softSoil(g, tx, ty, up, left, right, base) {
    rect(g, earth[2], 0, 0, 16, 16);
    pebbles(g, earth, tx, ty, 6);
    const n = rand(ty, tx, 7);
    if (left !== ':') {
      rect(g, earth[3], 1, 0, 2, 16);
      rect(g, earth[1], 2, n, 1, 5);
    }
    if (right !== ':') {
      rect(g, earth[3], 13, 0, 2, 16);
      rect(g, earth[1], 13, n + 4, 1, 4);
    }
    if (base !== ':') {
      rect(g, earth[3], 0, 13, 16, 2);
      rect(g, earth[1], n + 1, 13, 6);
    }
    if (up === ':') return;
    if (solid(up)) {
      rect(g, earth[3], 0, 1, 16, 2);
      rect(g, earth[1], n + 1, 2, 4);
      return;
    }
    rect(g, earth[0], 0, 0, 16);
    rect(g, earth[1], 0, 1, 16, 2);
    for (let x = 1; x < 15; x += 3) rect(g, earth[1], x, 2, 2, rand(tx + x, ty, 3) + 1);
    if (tx % 2 === 0 || left !== ':' && right !== ':') {
      pattern(g, 3, 3, [
        '.ii....ii.', 'iwwi..iwwi', 'iwwwiiwwwi', '.iwwwwwwi.', '..iwwwwi..', '...iwwi...', '....ii....'
      ], { i: '#793630', w: cream });
    }
  }

  function stoneRoot(g, tx, ty, left, right, base, surface) {
    const [rim, lit, mid, deep] = fracture;
    rect(g, deep, 0, 0, tile, tile);
    const bend = (tx + ty) % 2;
    for (let j = 0; j < tile; j++) {
      const x = round((7 + (bend ? -1 : 1) * 4 * Math.cos(j * Math.PI / 15)));
      rect(g, mid, x - 3, j, 8);
      rect(g, lit, x - 3, j, 2);
      rect(g, ink, x + 5, j);
    }
    oval(g, ink, 7, 8, 6, 5);
    oval(g, mid, 7, 8, 5, 4);
    oval(g, lit, 7, 7, 4, 3);
    oval(g, deep, bend ? 6 : 8, 8, 2, 2);
    rect(g, rim, 5, 5, 3);
    if (left) rect(g, lit, 1, 0, 1, 16);
    if (right) rect(g, lit, 14, 0, 1, 16);
    if (base) rect(g, deep, 0, 14, 16);
    if (surface) {
      rect(g, lit, 0, 1, 16, 2);
      rect(g, '#c5b4ca', 0, 0, 16);
    }
  }

  function branch(g, tx, ty, p, left, right) {
    const n = rand(tx, ty, 9);
    const [light, grass, leaf, deep] = p.grass;
    rect(g, ink, 0, 0, 16, 6);
    rect(g, '#88433a', 0, 2, 16, 3);
    rect(g, '#d98244', 0, 2, 16, 1);
    rect(g, '#eaa34b', n, 3, 4);
    rect(g, grass, 0, 1, 16);
    rect(g, light, 0, 0, 16);
    if (left !== '=') {
      rect(g, ink, 0, 1, 1, 4);
      rect(g, '#ffd276', 1, 2, 2, 2);
    }
    if (right !== '=') {
      rect(g, ink, 15, 1, 1, 4);
      rect(g, '#ffd276', 13, 2, 2, 2);
    }
    if (n < 6) pattern(g, n + 2, 3, [
      '..ddl...', '.dllgld.', '.dgdlld.', '.dd.dlgd', '.....dg.', '.....d..'
    ], { d: deep, g: grass, l: leaf });
  }

  function paintTile(g, map, p, x, y) {
    const row = map.rows[y];
    const c = row?.[x], up = map.rows[y - 1]?.[x], down = map.rows[y + 1]?.[x];
    if (!solid(c) && c !== '=') return;
    const left = row[x - 1], right = row[x + 1];
    g.save();
    g.translate(x * tile, y * tile);
    if (c === '=') {
      branch(g, x, y, p, left, right);
    } else {
      const surface = y > 0 && !solid(up);
      if (c === '#') rockFace(g, x, y, p, left !== c, right !== c, down !== c, surface);
      if (c === ':') softSoil(g, x, y, up, left, right, down);
      if (c === 'X') stoneRoot(g, x, y, left !== c, right !== c, down !== c, surface);
      if (left !== c) rect(g, ink, 0, surface ? 1 : 0, 1, surface ? 15 : 16);
      if (right !== c) rect(g, ink, 15, surface ? 1 : 0, 1, surface ? 15 : 16);
      if (down !== c) rect(g, ink, 0, 15, 16);
      if (up !== c && !surface) rect(g, ink, 0, 0, 16);
    }
    g.restore();
  }

  // Una región extrae también la hierba de la fila siguiente. El mundo completo nunca se rasteriza.
  const regions = new Map(), cols = 16, rows = 12;
  let terrainMap;
  function terrain(g, map, view) {
    if (terrainMap !== map.rows) {
      regions.clear();
      terrainMap = map.rows;
    }
    const p = skies[map.id] || skies['1-1'];
    const w = tile * cols, h = tile * rows;
    const minX = Math.max(0, Math.floor(view.x / w)), minY = Math.max(0, Math.floor(view.y / h));
    for (let iy = minY; iy * h < Math.min(view.y + view.h, map.height); iy++) {
      for (let ix = minX; ix * w < Math.min(view.x + view.w, map.width); ix++) {
        const key = ix + ',' + iy;
        if (!regions.has(key)) {
          if (regions.size === 16) regions.delete(regions.keys().next().value);
          regions.set(key, image(w, h, b => {
            b.translate(-ix * w, -iy * h);
            for (let y = iy * rows; y <= (iy + 1) * rows; y++)
              for (let x = ix * cols; x < (ix + 1) * cols; x++) paintTile(b, map, p, x, y);
          }));
        }
        g.drawImage(regions.get(key), ix * w, iy * h);
      }
    }
  }

  function dig(g, x, y, time, reduced) {
    oval(g, '#8e4933', x, y, 10, 9);
    oval(g, earth[1], x, y + 1, 9, 8);
    oval(g, ink, x, y, 9, 8);
    const n = reduced ? 0 : Math.floor(time * 10) % 3;
    for (let i = 0; i < 3; i++) {
      const dx = i === 1 ? -10 : i === 2 ? 8 : -6;
      rect(g, earth[0], x + dx, y + (i === 0 ? -7 : 4) + (n === i ? 1 : 0), 2, 2);
    }
  }

  // Mensajería y recogibles. La bandera y el sobre se leen incluso sin movimiento.
  const coral = '#ff655b', ruby = '#ac374e', gold = '#ffc34f', honey = '#d96832';
  const blue = '#2f416f', skyBlue = '#67accc', leather = '#8a463b', wood = '#c06e42';
  function shine(g, x, y, color, size) {
    rect(g, color, x - size, y, 2 * size + 1);
    rect(g, color, x, y - size, 1, 2 * size + 1);
  }

  function seed(g, e, frame) {
    const dy = [0, -1, 0, 1][frame];
    g.globalAlpha = .14;
    oval(g, '#fff56b', 6, 6 + dy, 10 + frame % 2, 10);
    oval(g, '#fff56b', 6, 6 + dy, 8);
    g.globalAlpha = 1;
    pattern(g, 0, dy, [
      '....ii..iiii', '...iliiigggi', '...igliggii.', '....iiiuii..',
      '...iuyyygi..', '..iuwwwyygi.', '.iuywwyyyooi', '.iuywyyyoogi',
      '.iuyyyyyoogi', '..iyyyyoooi.', '...ioooooi..', '....iiiii...'
    ], { i: '#61283a', y: '#ffdc34', w: cream, o: '#f48e26', u: '#fff685', g: '#d48c1b', l: '#eaf870' });
    shine(g, 0, 2 + dy, cream, frame % 3 === 0 ? 2 : 1);
    shine(g, 12, 9 + dy, '#fff77a', frame % 3 === 1 ? 2 : 0);
  }

  function sprout(g) {
    pattern(g, 1, 1, [
      '.....iii.....', '..iiiwwwiii..', '.iwwywwwywwi.', '.iwyoooooywi.',
      '..iowwyoooi..', '.iwywyyoyywi.', '.iwwywwwywwi.', '..iiiyyyiii..',
      '.....igi.....', '.iii.igi.iii.', '.ilgiiigilgi.', '.iglgigigggi.',
      '..idglglgdi..', '...iidgdii...', '.....idi.....'
    ], { i: coal, w: cream, y: '#ffcf52', o: '#e78232', d: '#195453', g: '#55b970', l: '#c4f666' });
  }

  function snail(g, e, frame) {
    const dy = frame === 1 ? -1 : 0;
    pattern(g, -1, 9, [
      '...iiiiiiiiiiiii..', '..igggggggggggggi.', '..iggggggggggwwgi.',
      '.iggggggggwwwwwgi.', 'iggggwwwwwwwwwwwii', 'igwwwwwwwwwwwwwwgi', '.iiiiiiiiiiiiiiii.'
    ], { i: ink, w: cream, g: '#89ddae' });
    pattern(g, -2, -1, [
      '....iiiiii...', '..iihyyyyyii.', '.ihyywwwwyhhi', '.iywwhhhhhyyi',
      'ihywhyyyyyhyi', 'iywhyyhhywhhi', 'iywhywhhywhhi', 'ihywhyyywhhii',
      '.ihywwwwhhisi', '.iihhhhhhissi', '..iissssssii.', '....iiiiii...'
    ], { i: ink, h: wood, w: '#ffda80', y: '#ef9e4e', s: leather });
    pattern(g, 8, 1 + dy, [
      '...iiiiiii...', '..ibblllbbi..', '.ibblbwwbbi..', '.ibbbbbbbbiii',
      'iilllllllllli', 'iiggi.iggi...', 'igwwgiigwwgi.', 'igwigiigwigi.',
      '.iggi..iggi..', '.iggi..iggi..', '.iggggggggi..', '.igwwiiwwgi..',
      '..igwwwwwgi..', '...igggggi...'
    ], { i: ink, w: cream, g: '#89ddae', b: blue, l: skyBlue });
    if (frame === 3) {
      rect(g, '#89ddae', 9, 7 + dy, 4, 2);
      rect(g, '#89ddae', 15, 7 + dy, 4, 2);
      rect(g, ink, 10, 8 + dy, 2);
      rect(g, ink, 16, 8 + dy, 2);
    }
    pattern(g, -2, 7, [
      '.iiiiiii.', '.iwrrrwi.', 'iiwwrwwii', 'iityyytii', 'iaaaaaaai', '.iaayaai.', '.iiiiiii.'
    ], { i: ink, w: cream, r: ruby, y: gold, t: wood, a: leather });
  }

  function post(g, e) {
    const face = e.active ? '#318b84' : blue, trim = e.active ? mint : skyBlue;
    rect(g, ink, 5, 6, 6, 10);
    rect(g, wood, 6, 7, 3, 8);
    rect(g, leather, 8, 7, 2, 8);
    rect(g, ink, 3, 14, 10, 2);
    rect(g, trim, 4, 14, 8);
    if (e.active) {
      envelope(g, 2, -10, ink, cream, ruby);
      shine(g, 0, -7, mint, 2);
    }
    pattern(g, 0, -5, [
      '...iiiiiiiii....', '.iitttttttttii..', 'itbbbbbbbbbbbi..', 'itbbiiiiiiibbi..',
      'itbbiwwwwwibbi..', 'itbbiiiiiiibbi..', 'itbbbbbbbbbbbi..', 'itblwwllblbbbi..',
      'itbblwwwwlbbbi..', 'itbbblwwlbbbbi..', 'itbbbllllbbbbi..', 'ibbbbbbbbbbbbi..',
      'itttttttttttti..', 'iiiiiiiiiiiiii..'
    ], { i: ink, w: cream, b: face, t: trim, l: '#acabaf' });
    const h = e.active ? -11 : 1;
    rect(g, ink, 12, h, 3, 4 - h);
    rect(g, e.active ? mint : coral, 13, h + 1, 1, 3 - h);
    rect(g, ink, 12, h, 7, 6);
    rect(g, e.active ? mint : coral, 13, h + 1, 5, 4);
    rect(g, cream, 13, h + 1, 4);
    rect(g, ink, 11, 2, 5, 5);
    rect(g, gold, 12, 3, 3, 3);
    rect(g, cream, 12, 3);
  }

  function exit(g, e, frame) {
    pattern(g, -2, 8, [
      '..iiii..........iiii', '.imtmi..........itmi', '.itlmiiiiiiiiiiimlti',
      '.iittttttmmttttttii.', '..iiiiiiiiiiiiiiii..', '..ibbbbmmtmmbbbbbi..',
      '.ittiiibbttbbiiitti.', 'iiiiiiiiiiiiiiiiiiii'
    ], { i: ink, t: '#4e9e9c', l: cream, b: blue, m: mint });
    shine(g, -2, 5 - frame, mint, frame % 2 + 1);
    shine(g, 18, 2 + frame, cream, frame % 2 + 1);
  }

  // Los bordes de las plataformas coinciden con la línea de apoyo de la simulación.
  function spike(g) {
    for (let x = 0; x < 16; x += 8) pattern(g, x, 0, [
      '...ii...', '..iwwi..', '..iwwi..', '..iwyi..', '.iwwyri.',
      '.iwyyri.', '.iwyrrri', 'iwyyrrai', 'iyrrraai', 'irraaaai'
    ], { i: '#5e203c', w: cream, y: '#ffb483', r: coral, a: ruby });
    rect(g, ink, 0, 9, 16);
  }

  function spring(g, e) {
    const dy = e.active ? 2 : 0;
    rect(g, ink, 0, 6, 16, 2);
    rect(g, '#4f96b3', 1, 6, 14);
    for (let j = 0; j < 2; j++) {
      const x = 2 + j * 7;
      line(g, ink, x + 3, 3 + dy, x, 5, 2);
      line(g, mint, x + 4, 3 + dy, x + 1, 5);
      pattern(g, x - 1, -4 + dy, [
        '...ii...', '..immi..', '.imwwmi.', 'imwiimwi', 'iwi..iwi'
      ], { i: ink, m: '#36dba7', w: mint });
    }
    rect(g, ink, 0, 1 + dy, 16, 3);
    rect(g, mint, 1, 1 + dy, 14);
    rect(g, '#23b78c', 1, 2 + dy, 14);
  }

  function twig(g, e) {
    const w = e.w;
    if (e.active) {
      g.globalAlpha = .45;
      for (let x = 3; x < w; x += 6) rect(g, '#eacc9c', x, 1, 3);
      g.globalAlpha = 1;
      return;
    }
    rect(g, ink, 0, 0, w, 6);
    rect(g, e.warn ? coral : '#f8d195', 1, 0, w - 2);
    rect(g, wood, 1, 1, w - 2, 3);
    rect(g, '#f3a45c', 1, 1, w - 2);
    rect(g, leather, 1, 4, w - 2);
    for (let x = 7; x < w - 2; x += 15) {
      rect(g, '#ffb973', x - 4, 3, 3);
      line(g, ink, x - 2, 0, x + 1, 2);
      line(g, ink, x, 3, x + 1, 5);
      if (e.warn) {
        line(g, ink, x + 1, 2, x + 4, 1);
        line(g, ruby, x - 1, 1, x - 3, 4, 2);
        if (e.warn > .4) rect(g, '#f1b176', x + 1, 7, 2, 1);
        if (e.warn > .7) rect(g, '#b87d59', x - 3, 10, 2, 2);
      }
    }
  }

  function log(g, e) {
    const w = e.w;
    rect(g, ink, 0, 0, w, 7);
    rect(g, e.active ? '#596387' : leather, 1, 1, w - 2, 5);
    rect(g, e.warn ? '#ff8763' : '#f6cc78', 2, 0, w - 4, 2);
    if (!e.active) {
      rect(g, wood, 2, 2, w - 4, 2);
      for (let x = 7; x < w - 7; x += 11) {
        rect(g, '#ee9156', x, 2, 4);
        rect(g, ink, x - 2, 4, 6);
      }
    }
    for (const x of [3, w - 4]) {
      oval(g, ink, x, 3, 3);
      oval(g, '#ffd189', x, 3, 2);
      rect(g, leather, x - 1, 3, 2);
    }
    if (e.warn) {
      for (const x of [6, w - 10]) {
        rect(g, mint, x, 4, 5);
        rect(g, mint, x - 1, 2, 2);
      }
    }
  }

  // Cada cerradura se distingue por el emblema y el número de muescas, además del color.
  const stamps = [
    { color: '#67f2eb', glyph: ['..##..', '.####.', '##..##', '##..##', '.####.', '..##..'] },
    { color: '#ff90c0', glyph: ['..##..', '..##..', '######', '######', '..##..', '..##..'] },
    { color: '#ffcc50', glyph: ['..##..', '.####.', '.#..#.', '##..##', '#....#', '######'] },
    { color: '#c7aeff', glyph: ['######', '######', '##..##', '##..##', '######', '######'] }
  ];
  function stamp(g, x, y, mark) {
    const badge = stamps[(mark - 1) % stamps.length];
    rect(g, ink, x - 1, y - 1, 8, 8);
    pattern(g, x, y, badge.glyph, { '#': badge.color });
  }

  function key(g, e, frame) {
    const m = e.mark || 1, shift = frame === 1 ? -1 : 0;
    rect(g, ink, 5, 2 + shift, 9, 5);
    rect(g, gold, 5, 3 + shift, 8, 3);
    rect(g, cream, 6, 3 + shift, 7);
    rect(g, ink, 8, 6 + shift, 3, 3);
    rect(g, gold, 9, 6 + shift, 1, 2);
    rect(g, ink, 11, 6 + shift, 3, 4);
    rect(g, gold, 12, 6 + shift, 1, 3);
    stamp(g, 0, 2 + shift, m);
    shine(g, 1, -1 + shift, cream, frame % 2);
  }

  function plate(g, e) {
    const m = 1 + ((e.mark || 1) - 1) % stamps.length, badge = stamps[(m - 1) % stamps.length];
    const y = e.active ? 2 : 0;
    rect(g, ink, 0, y, 16, 4 - y);
    rect(g, e.active ? mint : badge.color, 1, y, 14);
    if (!e.active) {
      rect(g, blue, 1, y + 1, 14, 2);
      for (let x = 0; x < m; x++) rect(g, badge.color, Math.floor(8.5 - m * 1.5) + x * 3, y + 1, 2, 2);
      stamp(g, 5, -8, m);
    }
  }

  function door(g, e) {
    const m = 1 + ((e.mark || 1) - 1) % stamps.length, badge = stamps[(m - 1) % stamps.length];
    if (e.active) {
      rect(g, ink, 0, 0, 16, 3);
      rect(g, mint, 1, 1, 14);
      rect(g, mint, 0, e.h - 1, 3);
      rect(g, mint, 13, e.h - 1, 3);
      return;
    }
    rect(g, ink, 0, 0, 16, e.h);
    rect(g, blue, 1, 1, 14, e.h - 2);
    rect(g, '#546388', 2, 1, 2, e.h - 2);
    rect(g, badge.color, 12, 1, 2, e.h - 2);
    for (let y = 2; y < e.h - 4; y += 8) {
      rect(g, ink, 1, y, 14, 2);
      rect(g, '#808da6', 3, y, 10);
      rect(g, cream, 2, y);
      rect(g, cream, 13, y);
    }
    rect(g, ink, 0, e.h - 16, 16, 16);
    rect(g, badge.color, 1, e.h - 15, 14, 14);
    rect(g, ink, 2, e.h - 14, 12, 12);
    stamp(g, 5, e.h - 13, m);
    for (let x = 0; x < m; x++) rect(g, badge.color, Math.floor(8.5 - m * 1.5) + x * 3, e.h - 5, 2, 2);
  }

  function box(g, e) {
    rect(g, ink, 0, 0, 16, 16);
    rect(g, leather, 1, 1, 14, 14);
    rect(g, wood, 2, 2, 12, 12);
    for (let i = 0; i < 2; i++) {
      rect(g, '#eb9d53', 1, i ? 13 : 1, 14, 2);
      rect(g, '#f1b263', i ? 13 : 1, 1, 2, 14);
      rect(g, ink, i ? 13 : 2, 6, 1, 4);
    }
    line(g, leather, 3, 11, 11, 3, 2);
    line(g, '#ffcf76', 3, 10, 10, 3, 2);
    rect(g, ink, 6, 6, 6, 5);
    rect(g, cream, 7, 7, 4, 3);
    rect(g, ruby, 8, 8, 2);
    if (e.spring) {
      g.save();
      g.translate(0, -3);
      spring(g, e);
      g.restore();
    }
  }

  // Marfil sobre coral delata un peligro. La alerta y la postura se conservan al reducir movimiento.
  const alertColors = { i: ink, w: cream, r: coral, a: ruby, y: gold, b: blue, s: skyBlue, v: '#766589' };
  function alert(g, x, y) {
    pattern(g, x, y, [
      '.iii.', 'irwri', 'irwri', 'irwri', 'irwri', 'iirii', 'irwri', '.iii.'
    ], alertColors);
  }

  function turn(g, y) {
    pattern(g, 1, y, [
      '..ii....', '.iwiiiii', 'iwwwwwri', '.iwiiiii', '..ii....'
    ], alertColors);
  }

  function beetle(g, e, frame) {
    const n = frame % 2;
    for (let x = 1; x < 11; x += 4) {
      rect(g, ink, x + n, 8, 2, 3);
      rect(g, ruby, x + n, 10, 2);
    }
    pattern(g, 0, e.warn ? 1 : 0, [
      '...i....i....i..', '..iwi..iwi..iwi.', '..iwi..iwi..iwi.', '.iiyirriyiiiyyi.',
      '.iwrraarrririaii', 'iwrrraarriiwiiwi', 'irrrraarriiwwiwi', 'irraaraariiiiiri',
      '.iaaaaaaiirrrri.', '..iiiiiiiiiiii..'
    ], alertColors);
    if (e.warn) {
      turn(g, -4);
      rect(g, cream, 10, 6, 4, 2);
      line(g, ink, 10, 6, 13, 5);
    }
  }

  function bird(g, e, frame) {
    const flap = frame % 2;
    const dy = e.warn ? -2 : 0;
    rect(g, ink, 4, 13 + dy, 2, 3 - dy);
    rect(g, ink, 9, 13 + dy, 2, 3 - dy);
    rect(g, gold, 4, 15, 3);
    rect(g, gold, 9, 15, 3);
    pattern(g, -1, dy, [
      '..iii.iii........', '..irrirriiii.....', '...iirrrrrrai....', '...irrrrriiiri...',
      '..iarrrriwwwii...', '..iaarrriwwiii...', 'iiiiaarrrwwiiiii.', 'iaaaiaarrriiyyyyi',
      '.iaaiaarrrawyyyi.', '..iiiaaaawwwwii..', '...iaaaawwwwwi...', '....iaaawwwwi....',
      '.....iaawwwai....', '......iiiiii.....'
    ], alertColors);
    pattern(g, 0, (flap || e.warn ? 4 : 7) + dy, [
      '.iiiii...', 'ibbbbbi..', '.isbbbbi.', '..iissbi.', '....iii..'
    ], alertColors);
    if (e.warn) {
      const r = 3 + round(e.warn * 2);
      oval(g, ink, 13, 9 + dy, r, r);
      oval(g, e.warn > .5 ? coral : gold, 13, 9 + dy, r - 1, r - 1);
      rect(g, cream, 13, 7 + dy, 3);
      rect(g, ink, 13 + r - 3, 8 + dy, 3, 3);
      rect(g, ruby, 13 + r - 2, 9 + dy, 2);
      alert(g, 10, -11);
    }
  }

  function pellet(g, e, frame) {
    const shift = frame % 2;
    rect(g, coral, shift - 4, 2, 5);
    rect(g, gold, -3 - shift, 4, 5);
    pattern(g, 0, 0, [
      '...ii...', '..iwwii.', '.iwrwwi.', 'iwrrrrai', 'iwrrraai', '.irraai.', '..iaai..', '...ii...'
    ], alertColors);
  }

  function guard(g, e, frame) {
    const dy = frame < 2 ? -1 : 0;
    rect(g, ink, 1, 13, 14, 3);
    rect(g, ruby, 2, 14, 5);
    rect(g, ruby, 9, 14, 5);
    pattern(g, 0, dy, [
      '...iiiiiiiiii...', '..ivvssssssvvi..', '.ivvsvbvvbvsbvi.', '.ivvbbvbbvbbbvi.',
      'issssssssssssssi', 'ibbbiiiiiiiibbbi', 'iviwwwiiiiwwwivi', 'ibiwwiiiiiwwiibi',
      '.iiiiiiiiiiiiii.', 'iiirrrryyrrrriii', 'ivaiirryyrriiawi', 'iwwiiiiiiiiiiwwi',
      'iwwibbvvvvbbiwwi', '.iiibbbbbbbbiii.', '....iiiiiiii....'
    ], alertColors);
    if (e.mark) stamp(g, 5, -2 + dy, e.mark);
  }

  function mole(g, e, frame) {
    const n = frame % 2;
    rect(g, ink, 2 + n, 10, 3, 2);
    rect(g, ink, 7 - n, 10, 3, 2);
    pattern(g, 0, e.warn ? 1 : 0, [
      '...iiiiiii...', '..ivvvvvvvi..', '.ivbbbbbbbii.', 'ivbbiiiiiirri',
      'ibbiwwiwwirwi', 'ibbiwiiwiirri', 'ibbiiiiiiiii.', 'irrbvvvvaawi.',
      'iwrabbbbrwwi.', '.iiiiiiiirwi.', '.........ii..'
    ], alertColors);
    if (e.warn) {
      turn(g, -3);
      rect(g, coral, 5, 3, 5);
    }
  }

  function fish(g, e, frame) {
    if (e.warn) {
      const h = round(e.warn * 4);
      for (let i = 0; i < 4; i++) {
        const x = 1 + i * 4, y = 2 - (i % 2 ? 3 : 1) - (i * 3 + h) % 5;
        oval(g, mint, x, y, 2);
        oval(g, skyBlue, x, y, 1);
      }
      alert(g, 5, -10 - h);
      return;
    }
    pattern(g, 0, 0, [
      '....i...i....', '...iwi.iwi...', '...iwrirwi...', '..irrriarri..',
      '..irwwirwri..', '.iirwiiriwri.', 'iariiiiriiiri', 'iarrriwwwwiri',
      '.iarirwwwaii.', '..iairwwii...', '...iaiaii....', '....iiri.....',
      '.....ii......'
    ], alertColors);
    pattern(g, 2 + frame % 2, 12, [
      '..iiii..', '.iirrii.', 'iiriiiri', 'ii....ii'
    ], alertColors);
  }

  function rock(g, e, frame) {
    pattern(g, 0, 0, [
      '.....iiiiii.....', '...iiwwssssii...', '..iwwssvvvvrri..', '.iwwssvvbbvvrri.',
      '.iwssvvvbbvvvai.', 'ivssbbvvvbbbvvai', 'isvvbbvvbbbbbvai', 'ivvvvbbbbbvvbbai',
      'ivvvvbbbbvbbbari', 'iavbbbbbbbbbbari', 'iavvvvvbbbvvaari', '.iabbbvbvvvvari.',
      '.iarrbbbbbaari..', '..iarrbaaarri...', '...iirrrrrii....', '.....iiiii......'
    ], alertColors);
    const points = [[3, 8], [7, 3], [11, 6], [8, 10]];
    const [x, y] = points[frame];
    rect(g, ruby, x, y, 2, 2);
    rect(g, coral, x + 1, y);
  }

  function wave(g, e, frame) {
    pattern(g, 0, 0, [
      '..........ii..', '.........iwi..', '.......iiwyi..', '......iwrwyi..',
      '....iiwrrryyi.', '...iwwrrrywwi.', '..iwyrryywwri.', '.iwyrryywwrryi',
      'iwrrrywwrrraai', 'iiaaaaaaaaaaii'
    ], alertColors);
    rect(g, gold, -2 - frame, 8 - frame, 3);
    rect(g, coral, -3 + frame, 7, 2);
  }

  // El caudal y la máquina repiten franjas estrechas, también cuando el nivel ocupa muchas pantallas.
  let foam;
  function water(g, e, t) {
    if (!foam) foam = image(96, 38, b => {
      rect(b, '#2d65a2', 0, 3, 96, 35);
      rect(b, '#346dbe', 0, 10, 96, 15);
      rect(b, '#209bbc', 0, 1, 96, 11);
      rect(b, '#4bd5ce', 0, 1, 96, 3);
      rect(b, mint, 0, 1, 96);
      for (let x = 0; x < 96; x += 3) {
        const h = rand(x, 11, 3);
        rect(b, '#4bd5ce', x, 3, 3, h);
        if (h === 1) rect(b, mint, x, 0, 3, 3);
        if (h === 2) rect(b, mint, x, 4, 3);
        rect(b, '#346dbe', x, 10 + h, 3, 2);
      }
      for (let y = 0; y < 5; y++) {
        const x = rand(y, 4, 80);
        rect(b, '#458dcc', x, 14 + y * 4, 5 + rand(x, y, 11));
        rect(b, '#76afcc', x - 2, 14 + y * 4, 2);
      }
      for (let x = 6; x < 96; x += 48) {
        rect(b, '#70dbef', x + 23, 8, 10);
        rect(b, '#bdf4ed', x + 31, 7, 6);
        for (let k = 0; k < 2; k++) pattern(b, x + k * 5, 6, [
          'ww....', '.ww...', '..ww..', '.ww...', 'ww....'
        ], { w: mint });
      }
    });
    g.beginPath();
    g.rect(0, 0, e.w, e.h);
    g.clip();
    if (e.h > foam.height) rect(g, '#225787', 0, foam.height, e.w, e.h - foam.height);
    for (let x = round(t * 27) % foam.width - foam.width; x < e.w; x += foam.width) g.drawImage(foam, x, 0);
  }

  let machinery, teeth;
  function drill(g, e, t) {
    if (!machinery) {
      machinery = image(24, 80, b => {
        rect(b, ink, 0, 0, 24, 80);
        rect(b, '#413454', 1, 0, 19, 80);
        rect(b, '#625477', 4, 0, 10, 80);
        rect(b, '#877394', 10, 0, 3, 80);
        rect(b, ruby, 15, 0, 7, 80);
        for (let i = 0; i < 80; i += 10) {
          line(b, '#ffd056', 15, i, 19, i + 4, 3);
          rect(b, ink, 1, i, 4, 4);
          rect(b, skyBlue, 2, i + 1, 2, 2);
        }
        rect(b, ink, 0, 28, 19, 26);
        rect(b, '#ef8b40', 0, 29, 17, 22);
        rect(b, '#a74645', 0, 39, 17, 12);
        rect(b, ink, 0, 31, 15, 11);
        rect(b, blue, 0, 32, 14, 9);
        rect(b, cream, 1, 34, 4, 5);
        rect(b, cream, 8, 34, 4, 5);
        line(b, ink, 0, 32, 11, 35, 2);
        for (let i = 0; i < 4; i++) rect(b, ink, 1 + i * 4, 45, 2, 4);
      });
      teeth = image(10, 36, b => {
        for (let j = 0; j < 36; j += 12) pattern(b, 0, j, [
          'ii........', 'iyi.......', 'iwyii.....', 'irwwyiii..', 'irrrwwwwii', 'iarrrrrywi',
          'iaarrrrii.', 'iaaaaii...', 'iaaai.....', 'iaii......', 'ii........', 'i.........'
        ], alertColors);
      });
    }
    g.beginPath();
    g.rect(0, 0, e.w, e.h);
    g.clip();
    for (let y = 0; y < e.h; y += machinery.height) g.drawImage(machinery, 0, y);
    const offset = e.warn ? 0 : round(t * 45) % teeth.height;
    for (let y = offset - teeth.height; y < e.h; y += teeth.height) g.drawImage(teeth, 22, y);
    if (e.warn) {
      for (let y = 13; y < e.h; y += machinery.height) {
        rect(g, ink, 4, y - 2, 11, 12);
        rect(g, e.warn < .5 ? gold : coral, 5, y - 1, 9, 10);
        alert(g, 7, y);
      }
    }
  }

  function warning(g, e) {
    const { w, h } = e;
    const c = e.warn > .64 ? '#ffbaa1' : coral;
    g.globalAlpha = .08 + .1 * (e.warn || 0);
    rect(g, coral, 0, 0, w, h);
    g.globalAlpha = 1;
    for (let x = 0; x < w; x += 6) {
      const len = Math.min(3, w - x);
      rect(g, ruby, x, 1, len);
      rect(g, c, x, 0, len);
      rect(g, ruby, x, h - 2, len);
      rect(g, c, x, h - 1, len);
    }
    for (let y = 0; y < h; y += 6) {
      const len = Math.min(3, h - y);
      rect(g, ruby, 1, y, 1, len);
      rect(g, c, 0, y, 1, len);
      rect(g, ruby, w - 2, y, 1, len);
      rect(g, c, w - 1, y, 1, len);
    }
    if (w >= 8 && h >= 12) alert(g, round(w / 2) - 2, h - 11);
  }

  // Cascarroca. El casco pesa más a cada fase. En la pausa deja a la vista la barriga.
  function gauntlet(g, x, y, ready) {
    pattern(g, x, y, [
      '...iiiiii...', '.iiwwwwwwii.', 'iwwiwwiwwiwi', 'iwwiwwiwwiwi',
      'ihwhhwhhwhhi', 'iyyyyyhhhhhi', 'iyhhhhhhhahi', '.ihhhhhaahi.',
      '.iaaaaaaaai.', '..iiiiiiii..'
    ], { i: ink, w: ready ? cream : '#ffde9e', y: ready ? coral : gold, h: ready ? ruby : wood, a: leather });
  }

  function helmet(g, phase, ready) {
    g.save();
    g.beginPath();
    g.rect(0, -6, 36, 14);
    g.clip();
    oval(g, ink, 18, 5, 15, 9);
    oval(g, honey, 18, 5, 14, 8);
    oval(g, gold, 18, 4, 13, 7);
    rect(g, honey, 15, -3, 4, 8);
    rect(g, gold, 16, -3, 2, 8);
    rect(g, '#fff3a7', 9, 0, 4, 2);
    rect(g, ink, 1, 4, 35, 5);
    rect(g, honey, 2, 5, 33, 3);
    rect(g, gold, 2, 5, 32);
    rect(g, '#fff2a1', 18, 5, 12);
    if (phase > 0) {
      line(g, leather, 20, -2, 18, 1);
      line(g, leather, 18, 1, 21, 2);
      if (phase === 2) line(g, leather, 20, 2, 19, 5);
    }
    oval(g, ink, 26, 2, 5, 5);
    oval(g, '#87748b', 26, 2, 4);
    oval(g, ready ? ruby : blue, 26, 2, 3);
    oval(g, ready ? coral : mint, 26, 2, 2);
    rect(g, cream, 25, 1, 2, 2);
    envelope(g, 1, -3 - phase, ink, cream, ruby);
    rect(g, leather, 6, 3 - phase, 2, 2 + phase);
    g.restore();
  }

  function boss(g, e, frame) {
    if (e.stunned) {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + frame * .25;
        shine(g, 18 + round(21 * Math.cos(a)), -8 + round(3 * Math.sin(a)), gold, 2);
      }
    }
    if (e.dash) {
      for (let i = 0; i < 3; i++) rect(g, cream, -10 - 2 * i, 8 + 6 * i, 9 + 2 * i, 1);
    }
    const phase = e.phase || 0, ready = !!e.warn, open = !!e.active;
    const lift = open ? 3 : ready ? -1 : frame % 2;
    const fur = '#393051', muzzle = '#88758a', nose = '#ef8978';
    for (const x of [6, 21]) {
      rect(g, ink, x, 22, 10, 6);
      rect(g, fur, x + 1, 23, 8, 4);
      for (let j = 0; j < 3; j++) rect(g, cream, x + 2 + j * 3, 25, 2, 2);
    }
    oval(g, ink, 18, 15 - lift, 16, 12);
    oval(g, fur, 18, 15 - lift, 15, 11);
    oval(g, muzzle, 18, 22 - lift, 9, 4);
    rect(g, leather, 8, 20 - lift, 21, 4);
    rect(g, gold, 16, 20 - lift, 5, 4);
    rect(g, leather, 17, 21 - lift, 3, 2);
    g.save();
    g.translate(0, -lift);
    oval(g, ink, 21, 14, 12, 6);
    oval(g, muzzle, 21, 15, 11, 5);
    rect(g, fur, 6, 9, 24, 6);
    for (const x of [12, 24]) {
      rect(g, ink, x - 1, 7, 9, 8);
      rect(g, cream, x, 8, 7, 6);
      if (!open) {
        rect(g, ink, x + 4, 10, 2, 4);
        const slant = phase === 2 || ready ? 3 : 1;
        line(g, ink, x - 1, 7 + (x === 24 ? slant : 0), x + 6, 7 + (x === 12 ? slant : 0), 2);
      } else {
        rect(g, ink, x + 2, 10, 2, 3);
        rect(g, '#ffffff', x + 2, 10);
      }
    }
    rect(g, ink, 17, 15, 11, open ? 5 : 4);
    rect(g, cream, 20, 16, 2, 3);
    rect(g, cream, 23, 16, 2, 3);
    oval(g, ink, 22, 14, 4, 3);
    oval(g, nose, 22, 14, 3, 2);
    rect(g, cream, 20, 13, 3);
    rect(g, ruby, 23, 15, 2);
    helmet(g, phase, ready);
    g.restore();
    const arm = open ? 7 : ready ? 15 - Math.floor(e.warn * 12) : 14 + frame % 2;
    gauntlet(g, -2, arm + (ready && !phase ? 6 : 0), ready);
    gauntlet(g, 27, arm + (phase === 2 && !ready ? -4 : 0), ready);
    if (ready) alert(g, 16, -13);
    if (open) {
      pattern(g, 10, 19, [
        '......iiii......', '.....imwwmi.....', '....imwwwwmi....', '...imwwmmwwmi...',
        '..imwwmmmmwwmi..', '.imwwmmiimmwwmi.', 'imwwmmi..immwwmi', '.immmi....immmi.', '..iii......iii..'
      ], { i: ink, m: '#55ffe0', w: cream });
      shine(g, 7, 25, mint, 2);
      shine(g, 28, 25, mint, 2);
    }
  }

  // Cuatro poses como máximo por animación. Las posiciones absolutas no entran en la caché.
  const sprites = new Map(), pad = 14;
  const painters = {
    seed, sprout, snail, post, exit, spike, spring, twig, log, key, plate, door, box,
    beetle, bird, pellet, guard, mole, fish, rock, wave, boss
  };
  const animated = new Set(['seed', 'snail', 'exit', 'key', 'beetle', 'bird', 'pellet', 'guard', 'mole', 'fish', 'rock', 'wave', 'boss']);
  function entity(g, item, time, reduced) {
    const { kind, w, h } = item;
    const x = round(item.x), y = round(item.y);
    const t = reduced ? 0 : time;
    const flip = item.dir < 0;
    const dive = kind === 'fish' && flip && !item.warn;
    g.save();
    g.translate(x + (flip ? w : 0), y + (dive ? h : 0));
    if (flip) g.scale(-1, dive ? -1 : 1);
    if (kind === 'water') water(g, item, t);
    if (kind === 'drill') drill(g, item, t);
    if (kind === 'warning') warning(g, item);
    if (kind === 'boss') {
    rect(g, ink, 17, -180, 3, 184);
    rect(g, '#bb8861', 18, -180, 1, 184);
    }
    const painter = painters[kind];
    if (painter) {
      const rate = kind === 'snail' ? 1.4 : 7;
      const frame = animated.has(kind) ? Math.floor(t * rate) % 4 : 0;
      const warn = Math.ceil((item.warn || 0) * 4);
      const key = [kind, w, h, item.mark, item.phase, !!item.active, !!item.spring, !!item.stunned, !!item.dash, warn, frame].join(':');
      if (!sprites.has(key)) {
        if (sprites.size === 192) sprites.delete(sprites.keys().next().value);
        sprites.set(key, image(w + 2 * pad, h + 2 * pad, b => {
          b.translate(pad, pad);
          painter(b, { ...item, warn: warn / 4 }, frame);
        }));
      }
      g.drawImage(sprites.get(key), -pad, -pad);
      if (kind === 'log' && !item.active && item.warn > 0) {
        const remaining = round((w - 8) * (1 - item.warn));
        rect(g, ink, 3, -5, w - 6, 4);
        rect(g, item.warn > .7 ? coral : gold, 4, -4, remaining, 2);
      }
    }
    g.restore();
  }

  return { backdrop, terrain, entity, dig };
})();

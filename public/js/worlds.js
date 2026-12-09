/* Pobre Conejo · mundos del Arcade: datos (plataformas, física, calendario de obstáculos)
   y escenarios pintados en código. window.PCWorlds, lo usa game.js:
     list            mundos en orden; cada uno {id, name, tag, desc, pl, phys, sched, after, faller, mine}
                     (vertical: true en El Ascensor, que game.js juega con window.PCTower)
     paint(world)    → {bk, fg}: capa de fondo y capa delantera (320×180), como BK/FG del Bosque
   Diseño propio: los temas recuerdan a otros mundos posibles, pero obstáculos, mecánicas
   y dibujos son nuestros. Tipos de obstáculo (k) en AGENTS.md §4.3. */
(() => {
'use strict';
const W = 320, H = 180, AL = 24, AR = 296, GY = 152, OUT = '#1c1730';
const GROUND = { x: AL, y: GY, w: AR - AL, g: 1 };
const BASE = { g: 1150, jv: -345, acc: 2200, air: 1500, fall: 420, cut: -150 };
const plats = list => [GROUND, ...list.map(([x, y, w, cv]) => cv ? { x, y, w, cv } : { x, y, w })];

const list = [
  {
    id: 'bosque', name: 'Bosque', tag: 'El clásico', desc: 'Flechas, sierras, minas, mazas y cañones.',
    pl: plats([[70, 118, 20], [142, 118, 36], [230, 118, 20], [88, 83, 36], [196, 83, 36], [70, 48, 20], [142, 48, 36], [230, 48, 20]]),
    phys: BASE, faller: 0, mine: 'spike',
    sched: [[5, 1], [14, 2], [24, 3], [34, 2], [44, 4], [54, 1], [64, 4], [74, 2], [86, 3], [98, 4], [110, 2], [122, 4], [134, 2]], after: [4, 2],
  },
  {
    id: 'fabrica', name: 'Fábrica', tag: 'Cintas transportadoras', desc: 'Esquiva prensas, vapor a presión, cintas electrificadas y pinzas robóticas.',
    pl: plats([[40, 118, 48, 38], [232, 118, 48, -38], [124, 96, 72], [52, 62, 44, -30], [224, 62, 44, 30], [136, 30, 48]]),
    phys: BASE, faller: 0, mine: 'spike',
    sched: [[5, 5], [14, 6], [24, 11], [34, 5], [44, 12], [54, 6], [64, 5], [74, 13], [86, 11], [98, 5], [110, 12], [122, 6], [134, 5]], after: [5, 13],
  },
  {
    id: 'nieve', name: 'Nieve', tag: 'Hielo resbaladizo', desc: 'Salta sobre grietas, esquiva ondas de escarcha y busca refugio de los aludes.',
    pl: plats([[58, 118, 30], [145, 118, 30], [232, 118, 30], [96, 84, 40], [184, 84, 40], [40, 50, 34], [143, 50, 34], [246, 50, 34]]),
    phys: { ...BASE, acc: 430, air: 1000 }, faller: 0, mine: 'ice',
    sched: [[5, 7], [12, 8], [20, 14], [30, 7], [40, 15], [50, 8], [60, 14], [72, 7], [84, 16], [96, 14], [108, 7], [120, 15]], after: [16, 7],
  },
  {
    id: 'luna', name: 'Luna', tag: 'Gravedad baja', desc: 'Planea entre pozos gravitatorios, compuertas orbitales y saltos de fase.',
    pl: plats([[40, 122, 36], [244, 122, 36], [136, 100, 48], [60, 70, 40], [220, 70, 40], [130, 40, 60]]),
    phys: { g: 470, jv: -285, acc: 1700, air: 900, fall: 230, cut: -120 }, faller: 9, mine: 'rock',
    sched: [[5, 10], [14, 17], [24, 10], [34, 18], [44, 17], [54, 10], [64, 19], [74, 17], [86, 10], [98, 18], [110, 17]], after: [10, 19],
  },
  {
    // Mundo vertical: game.js lo trata aparte con window.PCTower (plataformas generadas, cámara que sube y el Barón Topo).
    // Cada 25 plantas cambia de tramo (Bosque → Fábrica → Nieve → Luna) con el aspecto y la física de ese mundo.
    id: 'ascensor', name: 'El Ascensor', tag: 'Sube sin parar', desc: 'Sube planta a planta antes de que te alcance el taladro del Barón Topo.',
    vertical: true, pl: [GROUND], phys: BASE, faller: 0, mine: 'spike', sched: [], after: [0, 0],
  },
];

/* ---------- pintar ---------- */
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function disc(g, x, y, r, c) { g.fillStyle = c; for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); g.fillRect(Math.round(x - w), Math.round(y + dy), 2 * w + 1, 1); } }
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function hills(g, sr, n, y0, y1, r0, r1, fill, rim) {
  const cs = []; for (let i = 0; i < n; i++) cs.push([sr() * (W + 40) - 20, y0 + sr() * (y1 - y0), r0 + sr() * (r1 - r0)]);
  for (let x = 0; x < W; x++) { let t = 999; for (const [cx, cy, r] of cs) { const d = x - cx; if (Math.abs(d) < r) t = Math.min(t, cy - Math.sqrt(r * r - d * d)); } t = Math.round(Math.min(t, y1)); R(g, fill, x, t, 1, H); if (rim) R(g, rim, x, t, 1, 2); }
}
function gear(g, x, y, r, c, hole) { disc(g, x, y, r, c); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; R(g, c, Math.round(x + Math.cos(a) * (r + 2)) - 2, Math.round(y + Math.sin(a) * (r + 2)) - 2, 4, 4); } if (hole) disc(g, x, y, Math.round(r / 3), hole); }
// columnas laterales: fn(g, x0) pinta una de 24 px; la derecha empieza en AR
function pillars(g, fn) { fn(g, 0, false); fn(g, AR, true); }

function paintFactory(pl) {
  const bk = mk(W, H), fg = mk(W, H), g = bk.getContext('2d'), sr = rng(5);
  R(g, '#3b3150', 0, 0, W, H);
  for (let row = 0; row * 6 < H; row++) { const y = row * 6; R(g, '#2c2440', 0, y, W, 1); for (let x = (row % 2) * 7; x < W; x += 14) { R(g, '#2c2440', x, y, 1, 6); R(g, '#463b5e', x + 1, y + 1, 12, 1); } }
  for (const wx of [40, 132, 224]) {
    R(g, OUT, wx - 2, 20, 60, 66); for (let y = 22; y < 84; y++) { const k = (y - 22) / 62; R(g, k < .5 ? '#ffb36b' : k < .8 ? '#ff8f62' : '#e8665f', wx, y, 56, 1); }
    disc(g, wx + 40, 70, 9, '#ffe0a0'); R(g, '#a8466a', wx, 66, 56, 18); R(g, '#a8466a', wx + 8, 52, 6, 20); R(g, '#a8466a', wx + 34, 58, 5, 14);
    R(g, OUT, wx + 27, 22, 2, 62); R(g, OUT, wx, 52, 56, 2);
  }
  gear(g, 76, 124, 24, '#2c2440', '#3b3150'); gear(g, 252, 118, 18, '#2c2440', '#3b3150'); gear(g, 168, 132, 14, '#2c2440', '#3b3150');
  R(g, '#5a6278', 0, 92, W, 7); R(g, '#8f98ad', 0, 93, W, 2); R(g, '#3c4254', 0, 98, W, 1);
  for (let x = 10; x < W; x += 46) { R(g, '#3c4254', x, 90, 5, 11); R(g, '#a9b2c4', x + 1, 91, 1, 9); }
  for (const px of [112, 206]) { R(g, '#5a6278', px, 99, 6, 60); R(g, '#8f98ad', px + 1, 99, 2, 60); }
  for (let x = 0; x < W; x += 34) { const h = 18 + Math.floor(sr() * 14); R(g, '#2a2238', x, GY - h, 30, h); R(g, sr() < .5 ? '#5fe08a' : '#ff6b6b', x + 4, GY - h + 4, 2, 2); R(g, '#ffd23f', x + 9, GY - h + 4, 2, 2); }
  const f = fg.getContext('2d');
  // viga del techo con franjas de aviso
  R(f, OUT, 0, 0, W, 14); R(f, '#6b7385', 0, 0, W, 10); R(f, '#9aa3b5', 0, 1, W, 1);
  for (let x = 0; x < W; x += 12) { R(f, '#4b5263', x, 2, 1, 7); for (let i = 0; i < 6; i++) R(f, '#4b5263', x + i, 3 + i, 1, 1); }
  for (let x = 0; x < W; x++) R(f, Math.floor((x + 0) / 4) % 2 ? '#ffd23f' : '#222', x, 10, 1, 3);
  pillars(f, (g2, x0, right) => {
    R(g2, OUT, right ? x0 - 1 : x0, 0, 25, GY); R(g2, '#8a93a8', x0, 0, 24, GY); R(g2, '#b9c1d3', x0 + 4, 0, 3, GY); R(g2, '#5b6377', x0 + 18, 0, 4, GY);
    for (let y = 18; y < GY; y += 14) { R(g2, '#3d4354', x0 + 3, y, 2, 2); R(g2, '#3d4354', x0 + 19, y, 2, 2); R(g2, '#6f788c', x0, y + 7, 24, 1); }
  });
  R(f, OUT, 0, GY - 1, W, 1); R(f, '#d3d9e6', 0, GY, W, 1); R(f, '#9aa3b5', 0, GY + 1, W, 5);
  for (let x = 0; x < W; x++) R(f, Math.floor(x / 5) % 2 ? '#ffd23f' : '#2a2a2a', x, GY + 6, 1, 3);
  R(f, '#6d7588', 0, GY + 9, W, H - GY); for (let x = 0; x < W; x += 20) { R(f, '#4b5263', x, GY + 9, 1, H); R(f, '#3d4354', x + 3, GY + 13, 2, 2); R(f, '#3d4354', x + 15, GY + 13, 2, 2); }
  R(f, '#4b5263', 0, GY + 22, W, H);
  for (const p of pl) {
    if (p.g) continue; const { x, y, w } = p;
    R(f, OUT, x - 1, y - 1, w + 2, 8);
    if (p.cv) { R(f, '#2d3140', x, y, w, 5); R(f, '#4a5064', x, y, w, 1); for (const ex of [x + 2, x + w - 4]) { R(f, '#9aa3b5', ex, y + 1, 3, 3); R(f, OUT, ex + 1, y + 2, 1, 1); } R(f, '#7c859a', x, y + 5, w, 1); }
    else { R(f, '#7c859a', x, y, w, 6); R(f, '#b9c1d3', x, y, w, 1); R(f, '#4b5263', x, y + 5, w, 1); for (let i = 3; i < w - 2; i += 6) R(f, '#4b5263', x + i, y + 2, 3, 2); }
  }
  return { bk, fg };
}

function paintSnow(pl) {
  const bk = mk(W, H), fg = mk(W, H), g = bk.getContext('2d'), sr = rng(23);
  for (let y = 0; y < H; y++) { const k = y / 120; R(g, k < .25 ? '#8fcaf6' : k < .5 ? '#a8d7fa' : k < .75 ? '#c4e4fc' : '#dcefff', 0, y, W, 1); }
  disc(g, 70, 34, 10, '#fff8dc'); disc(g, 70, 34, 7, '#ffffff');
  const peaks = [[30, 70], [92, 52], [150, 74], [206, 50], [270, 66], [318, 58]];
  for (let x = 0; x < W; x++) { let top = 999, pk = null; for (const p of peaks) { const t = p[1] + Math.abs(x - p[0]) * 1.05; if (t < top) { top = t; pk = p; } } top = Math.round(top);
    R(g, x < pk[0] ? '#b9c9ee' : '#97aadf', x, top, 1, 140 - top); const sn = Math.round(pk[1] + 14 + (x % 4 === 0 ? 2 : 0)); if (top < sn) R(g, x < pk[0] ? '#ffffff' : '#e3ebff', x, top, 1, sn - top); }
  hills(g, sr, 22, 112, 124, 12, 22, '#e8f1fb', '#ffffff');
  for (let i = 0; i < 16; i++) { const tx = Math.floor(sr() * W), ty = 118 + Math.floor(sr() * 22), s = 3 + Math.floor(sr() * 3);
    R(g, '#5b3a2a', tx, ty, 2, 6); for (let t = 0; t < 3; t++) { const w = (s - t) * 2 + 1, y = ty - 4 - t * 4; for (let r = 0; r < 5; r++) R(g, r < 2 ? '#ffffff' : '#2e6b5c', tx + 1 - Math.floor(w * (r + 1) / 10), y + r, Math.max(1, Math.floor(w * (r + 1) / 5)), 1); } }
  hills(g, sr, 20, 136, 146, 10, 18, '#f5f9ff', '#ffffff');
  const f = fg.getContext('2d');
  pillars(f, (g2, x0, right) => {
    R(g2, '#3d6a9a', right ? x0 - 1 : x0, 0, 25, GY); R(g2, '#9fd0f0', x0, 0, 24, GY); R(g2, '#d9f1ff', x0 + (right ? 6 : 12), 0, 3, GY); R(g2, '#d9f1ff', x0 + (right ? 16 : 3), 0, 1, GY); R(g2, '#6aa4cf', x0 + (right ? 1 : 20), 0, 3, GY);
    for (let i = 0; i < 9; i++) { const cy = 16 + i * 15, cx = x0 + 5 + (i * 7) % 13; for (let k = 0; k < 5; k++) R(g2, '#6aa4cf', cx + k, cy + (k % 2), 1, 1); }
  });
  // nieve del techo con carámbanos colgando
  R(f, '#3d6a9a', 0, 0, W, 10); R(f, '#ffffff', 0, 0, W, 8); R(f, '#d4e6f7', 0, 6, W, 2);
  for (let x = 2; x < W; x += 5 + Math.floor(sr() * 6)) { const l = 3 + Math.floor(sr() * 6); for (let i = 0; i < l; i++) { const w = Math.max(1, 3 - Math.floor(i * 3 / l)); R(f, '#3d6a9a', x - 1, 9 + i, w + 2, 1); R(f, i < 2 ? '#ffffff' : '#cde9ff', x, 9 + i, w, 1); } }
  R(f, '#7aa6d1', 0, GY + 6, W, H - GY);
  for (let row = 0; row < 4; row++) { const y0 = GY + 11 + row * 5; for (let x = 0; x < W; x++) R(f, row % 2 ? '#6a94c2' : '#a8cbea', x, y0 + Math.round(Math.sin(x / 6 + row) * 1.3), 1, 2); }
  R(f, '#3d6a9a', 0, GY - 1, W, 1); R(f, '#ffffff', 0, GY, W, 6); R(f, '#e6f0fb', 0, GY + 3, W, 3);
  for (let x = 0; x < W; x += 4) R(f, '#ffffff', x, GY + 6, 3, 1 + (x * 7) % 3);
  for (const p of pl) {
    if (p.g) continue; const { x, y, w } = p;
    R(f, '#3d6a9a', x - 1, y - 1, w + 2, 8); R(f, '#a8d8f5', x, y, w, 6); R(f, '#d9f1ff', x + 1, y + 3, w - 2, 1); R(f, '#ffffff', x, y, w, 2);
    for (let i = 1; i < w - 1; i += 4) { R(f, '#ffffff', x + i, y + 2, 2, 1 + (i % 3 === 0 ? 1 : 0)); }
    for (let i = 3; i < w - 2; i += 7) { R(f, '#3d6a9a', x + i - 1, y + 7, 3, 1); R(f, '#cde9ff', x + i, y + 7, 1, 3); }
  }
  return { bk, fg };
}

function paintMoon(pl) {
  const bk = mk(W, H), fg = mk(W, H), g = bk.getContext('2d'), sr = rng(41);
  for (let y = 0; y < H; y++) R(g, y < 60 ? '#0d0b24' : y < 100 ? '#141033' : '#1d1742', 0, y, W, 1);
  for (let i = 0; i < 120; i++) { const x = Math.floor(sr() * W), y = Math.floor(sr() * 110); R(g, sr() < .3 ? '#bcd0ff' : '#ffffff', x, y, 1, 1); }
  for (let i = 0; i < 8; i++) { const x = Math.floor(sr() * W), y = Math.floor(sr() * 90); R(g, '#ffffff', x - 1, y, 3, 1); R(g, '#ffffff', x, y - 1, 1, 3); }
  // la Tierra
  disc(g, 240, 42, 15, OUT); disc(g, 240, 42, 14, '#3f7be0');
  for (const [dx, dy, r] of [[-5, -4, 4], [4, 3, 5], [-2, 7, 3], [7, -6, 2]]) disc(g, 240 + dx, 42 + dy, r, '#4fbf6a');
  for (const [dx, dy] of [[-8, 1], [2, -9], [6, 8]]) R(g, '#ffffff', 240 + dx, 42 + dy, 5, 1);
  for (let dy = -14; dy <= 14; dy++) { const w = Math.floor(Math.sqrt(196 - dy * dy)); R(g, '#1b3f8a', 240 + Math.floor(w * .45), 42 + dy, Math.ceil(w * .55), 1); }
  hills(g, sr, 18, 104, 116, 14, 26, '#4a4866', '#5c5a78');
  hills(g, sr, 18, 124, 134, 12, 22, '#625f80', '#7a7896');
  for (let i = 0; i < 9; i++) { const x = Math.floor(sr() * W), y = 126 + Math.floor(sr() * 18), w = 6 + Math.floor(sr() * 8); R(g, '#4a4866', x, y, w, 2); R(g, '#8e8cab', x + 1, y + 2, w - 2, 1); }
  const f = fg.getContext('2d');
  // roca del techo, con borde irregular
  for (let x = 0; x < W; x++) { const d = 7 + Math.round(Math.sin(x / 7) * 2 + Math.sin(x / 3.1)); R(f, OUT, x, 0, 1, d + 1); R(f, '#4a4866', x, 0, 1, d); if (x % 9 < 3) R(f, '#625f80', x, 1, 1, 2); }
  pillars(f, (g2, x0, right) => {
    R(g2, OUT, right ? x0 - 1 : x0, 0, 25, GY); R(g2, '#8c8aa6', x0, 0, 24, GY); R(g2, '#b3b1c8', x0 + (right ? 4 : 13), 0, 3, GY); R(g2, '#5e5c78', x0 + (right ? 18 : 1), 0, 4, GY);
    for (let i = 0; i < 8; i++) { const cy = 20 + i * 17, cx = x0 + 6 + (i * 5) % 11; disc(g2, cx, cy, 2, '#5e5c78'); R(g2, '#b3b1c8', cx - 1, cy + 2, 3, 1); }
  });
  R(f, '#7f7d99', 0, GY + 5, W, H - GY);
  for (let row = 0; row < 4; row++) { const y0 = GY + 10 + row * 5; for (let x = 0; x < W; x++) R(f, row % 2 ? '#6c6a88' : '#9896b2', x, y0 + Math.round(Math.sin(x / 8 + row * 2) * 1.2), 1, 2); }
  R(f, OUT, 0, GY - 1, W, 1); R(f, '#a9a7bf', 0, GY, W, 5); R(f, '#d1cfe2', 0, GY, W, 1);
  for (let x = 30; x < W - 20; x += 37) { R(f, '#7f7d99', x, GY + 2, 9, 2); R(f, '#d1cfe2', x + 1, GY + 4, 7, 1); }
  for (const p of pl) {
    if (p.g) continue; const { x, y, w } = p;
    R(f, OUT, x - 1, y - 1, w + 2, 8); R(f, '#8c8aa6', x, y, w, 6); R(f, '#c4c2d8', x, y, w, 1); R(f, '#5e5c78', x, y + 5, w, 1);
    for (let i = 4; i < w - 4; i += 9) { R(f, '#6c6a88', x + i, y + 2, 3, 2); }
    for (let i = 2; i < w - 2; i += 5) { const d = 1 + (i * 3) % 4; R(f, OUT, x + i - 1, y + 7, 4, d + 1); R(f, '#6c6a88', x + i, y + 7, 2, d); }
  }
  return { bk, fg };
}

// Miniatura del Ascensor para los menús: un hueco vertical con los cuatro tramos, plataformas y el taladro del Barón Topo.
function paintTower() {
  const bk = mk(W, H), fg = mk(W, H), g = bk.getContext('2d'), sr = rng(9);
  const bands = [['#1b1838', '#2c2758'], ['#bfe3f7', '#e8f6ff'], ['#3b3150', '#463b5e'], ['#86d3f2', '#5fd06a']];
  bands.forEach(([a, b], i) => { for (let y = i * 45; y < i * 45 + 45; y++) R(g, (y - i * 45) < 30 ? a : b, 0, y, W, 1); });
  for (let i = 0; i < 40; i++) R(g, '#ffffff', Math.floor(sr() * W), Math.floor(sr() * 40), 1, 1);
  for (let i = 0; i < 26; i++) R(g, '#ffffff', Math.floor(sr() * W), 45 + Math.floor(sr() * 44), 2, 2);
  for (let x = 0; x < W; x += 14) R(g, '#2c2440', x, 90, 1, 45);
  hills(g, sr, 18, 150, 166, 10, 20, '#2c9e46', '#4fc05c');
  const f = fg.getContext('2d');
  for (const x0 of [0, AR]) { R(f, OUT, x0 ? x0 - 1 : x0, 0, 25, H); R(f, '#5b6377', x0, 0, 24, H); R(f, '#8f98ad', x0 + 4, 0, 3, H); for (let y = 6; y < H; y += 12) R(f, '#3d4354', x0 + 2, y, 20, 2); }
  for (const [x, y, w, c] of [[60, 30, 40, '#c9ced6'], [190, 58, 44, '#f4f9ff'], [90, 92, 36, '#9aa3b5'], [200, 122, 40, '#38b24c'], [120, 148, 50, '#38b24c']]) { R(f, OUT, x - 1, y - 1, w + 2, 7); R(f, c, x, y, w, 5); }
  // taladro y tierra
  for (let x = 0; x < W; x++) { const t = 160 + Math.round(Math.sin(x / 7) * 3); R(f, '#593c2a', x, t, 1, H); R(f, '#8a5a3a', x, t, 1, 2); }
  for (let i = 0; i < 10; i++) { const w = 22 - i * 2; R(f, i % 2 ? '#9aa3b5' : '#d3d9e6', 160 - w / 2, 160 - i * 3, w, 3); }
  R(f, OUT, 158, 128, 4, 2);
  return { bk, fg };
}

const PAINT = { fabrica: paintFactory, nieve: paintSnow, luna: paintMoon, ascensor: paintTower };
const cache = {};
function paint(world) { return cache[world.id] || (cache[world.id] = PAINT[world.id](world.pl)); }

window.PCWorlds = { list, paint };
})();

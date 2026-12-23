// Desde la raíz, node tools/story-sheets.mjs [1-1 1-2 …]
// Usa la misma simulación, los mismos sprites y los mismos controles que el juego.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import path from 'node:path';

const require = createRequire(path.resolve('package.json'));
const { chromium } = require('playwright');
const { createServer } = require('./server/server.js');
const { levels, replay, routes } = require('./tools/story-replay.cjs');
const sim = require('./public/js/story-sim.js');
const { types } = require('./public/js/story-entities.js');
const output = process.env.STORY_SHEETS_DIR || 'docs/historia/laminas';
const ids = process.argv.slice(2);

function describe(level) {
  const initial = sim.create(level);
  const items = [];
  for (const e of initial.entities) types[e.kind].draw(initial, e, (item) => items.push(item));
  function trace(name) {
    const points = [];
    const result = replay(level, routes(level)[name], 1, (s) => {
      // Centro del cuerpo. No se inventan saltos entre posiciones de control.
      const { x, y } = s.players[0];
      const last = points.at(-1);
      if (!last || last[0] !== x || last[1] !== y - 5) points.push([x, y - 5]);
    });
    if (!result.done || result.deaths || result.found !== (name === 'seed')) {
      throw new Error('Grabación incompleta en ' + level.id + ' · ' + name);
    }
    return { points, seconds: result.time.toFixed(2).replace('.', ',') + ' s' };
  }
  return { map: initial.map, items, direct: trace('direct'), seed: trace('seed') };
}

function paint({ map, items, direct, seed }) {
  const { id, width: w, height: h, level, spawn, exit } = map;
  const { CAR, BS } = window.__PC.storyArt;
  const art = PCStoryScenery;
  const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const scene = canvas(w, h);
  const g = scene.getContext('2d');
  g.imageSmoothingEnabled = false;
  const navy = '#201932',
    mint = '#85ffec',
    yellow = '#ffdb69',
    cream = '#fff6db';

  // Panorama sin costuras. En el tronco se ven varios pisos de ventanas.
  // Se alternan franjas del mismo árbol y se funden solo las juntas de madera.
  const background = canvas(512, 180);
  art.backdrop(background.getContext('2d'), id, 0, 0, 0, true);
  if (id === '1-2' && h > w) {
    const floors = Math.ceil(h / (w * 0.9));
    const height = Math.ceil(h / floors);
    for (let i = 0; i < floors; i++) {
      const row = canvas(w, height + 34);
      const b = row.getContext('2d');
      b.imageSmoothingEnabled = false;
      b.drawImage(background, (i % 3) * 128, 0, 256, 180, 0, 0, w, row.height);
      if (i) {
        const joint = b.createLinearGradient(0, 0, 0, 34);
        joint.addColorStop(0, 'transparent');
        joint.addColorStop(1, navy);
        b.globalCompositeOperation = 'destination-in';
        b.fillStyle = joint;
        b.fillRect(0, 0, w, row.height);
      }
      g.drawImage(row, 0, i * height);
    }
  } else {
    const scale = Math.max(w / background.width, h / background.height);
    const skyWidth = Math.round(background.width * scale),
      skyHeight = Math.ceil(background.height * scale);
    g.drawImage(background, Math.floor((w - skyWidth) / 2), Math.floor((h - skyHeight) / 2), skyWidth, skyHeight);
  }
  g.fillStyle = '#17132c6e';
  g.fillRect(0, 0, w, h);
  art.terrain(g, map, { x: 0, y: 0, w, h }, 0, true);
  const draw = (item) => art.entity(g, item, 0, true, id);
  const foreground = ['carrot', 'seed', 'post', 'key', 'snail', 'sprout'];
  for (const item of items) if (item.kind === 'water') draw(item);
  for (const item of items) if (item.kind !== 'water' && !foreground.includes(item.kind)) draw(item);

  const zoom = w < 650 && h < 920 ? 3 : 2;
  const unit = Math.min(2.4, w / 410);
  const top = Math.ceil(51 * unit),
    bottom = Math.ceil(29 * unit);
  const page = canvas(w * zoom, (top + h + bottom) * zoom);
  const c = page.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.scale(zoom, zoom);
  c.fillStyle = navy;
  c.fillRect(0, 0, w, h + top + bottom);
  c.save();
  c.translate(0, top);
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.drawImage(scene, 0, 0);
  c.lineJoin = c.lineCap = 'round';

  function arrow(x, y, angle, color) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.beginPath();
    c.moveTo(-2.8, -3);
    c.lineTo(3.2, 0);
    c.lineTo(-2.8, 3);
    c.lineTo(-1.3, 0);
    c.closePath();
    c.lineWidth = 1.65;
    c.strokeStyle = navy;
    c.stroke();
    c.fillStyle = color;
    c.fill();
    c.restore();
  }

  // Si las dos partidas comparten un tramo, se conserva la línea continua
  // de la ruta directa. Los desvíos se reconocen incluso en escala de grises.
  const path = (points) => {
    const line = new Path2D();
    for (const [x, y] of points) line.lineTo(x, y);
    return line;
  };
  const shared = path(direct.points);
  const branches = [];
  let branch = [];
  const mask = canvas(w, h).getContext('2d', { willReadFrequently: true });
  mask.lineWidth = 7;
  mask.lineJoin = 'round';
  mask.stroke(shared);
  const common = mask.getImageData(0, 0, w, h).data;
  for (const [index, [x, y]] of seed.points.entries()) {
    if (!common[4 * (Math.floor(y) * w + Math.floor(x)) + 3]) branch.push([x, y]);
    else if (branch.length) {
      if (branch.length > 3) {
        branches.push(seed.points.slice(Math.max(0, index - branch.length - 1), index + 1));
      }
      branch = [];
    }
  }
  if (branch.length) branches.push(branch);
  if (!branches.length) branches.push(seed.points);
  const arrows = [];
  function track(points, line, color, dashed) {
    c.strokeStyle = '#191330d9';
    c.lineWidth = 4;
    c.stroke(line);
    if (dashed) c.setLineDash([6, 4]);
    c.lineWidth = 2;
    c.strokeStyle = color;
    c.stroke(line);
    c.setLineDash([]);
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1],
        [x, y] = points[i];
      length += Math.hypot(x - x0, y - y0);
      if (length < 70 || arrows.some((a) => Math.hypot(a[0] - x, a[1] - y) < 28)) continue;
      if (items.some((e) => x > e.x - 4 && y > e.y - 4 && x < e.x + e.w + 4 && y < e.y + e.h + 4)) continue;
      arrows.push([x, y, Math.atan2(y - y0, x - x0), color]);
      length = 0;
    }
  }
  track(direct.points, shared, mint, false);
  for (const points of branches) track(points, path(points), yellow, true);
  for (const args of arrows) arrow(...args);

  g.clearRect(0, 0, w, h);
  for (const e of items) {
    if (e.kind === 'carrot') g.drawImage(CAR, e.x - 2, e.y - 2);
    else if (foreground.includes(e.kind)) draw(e);
  }
  g.drawImage(BS[0].r[0], spawn.x - 8, spawn.y - 16);
  const cy = exit.y - 22;
  g.drawImage(BS[1].l[0], exit.x - 8, cy - 8);
  g.beginPath();
  g.arc(exit.x, cy, 13, 0, Math.PI * 2);
  g.fillStyle = '#bff3ff4a';
  g.fill();
  g.strokeStyle = '#e8fbff';
  g.stroke();
  g.fillStyle = 'white';
  g.fillRect(exit.x - 8, cy - 8, 3, 2);
  g.fillRect(exit.x + 7, cy + 4, 2, 2);
  c.drawImage(scene, 0, 0);
  c.restore();

  // Cartela y leyenda se imprimen fuera de los límites jugables.
  c.scale(unit, unit);
  const width = w / unit;
  function text(value, x, y, size, color, max, side = 'left', mono = false) {
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px ' + (mono ? 'monospace' : 'sans-serif');
    c.textAlign = side;
    c.fillText(value, x, y, max);
  }
  c.fillStyle = yellow;
  c.fillRect(10, 10, 34, 30);
  c.fillStyle = navy;
  for (let x = 12; x < 43; x += 5) for (const y of [10, 38]) c.fillRect(x, y, 2, 2);
  text(id, 27, 29, 13, navy, 30, 'center', true);
  text('BOSQUE    /    ÚLTIMA RECOGIDA', 53, 18, 8, mint, width - 173, 'left', true);
  text(level.title, 52, 37, 17, cream, width - 171);
  const face = canvas(48, 48);
  PCStoryPortraits.paint(face, level.rabbit, 0);
  text('RESCATE', width - 49, 21, 8, yellow, 60, 'right', true);
  text(level.rabbit, width - 49, 34, 12, cream, 60, 'right');
  c.drawImage(face, width - 40, 10, 30, 30);
  for (let i = 0; i < width; i += 11) {
    c.fillStyle = i % 2 ? '#f47770' : mint;
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i + 7, 0);
    c.lineTo(i + 5, 2);
    c.lineTo(i - 2, 2);
    c.fill();
  }
  c.translate(0, (top + h) / unit);
  function key(x, color, label, style) {
    c.strokeStyle = color;
    c.lineWidth = 1.8;
    c.beginPath();
    c.setLineDash(style);
    c.moveTo(x, 14);
    c.lineTo(x + 21, 14);
    c.stroke();
    c.setLineDash([]);
    arrow(x + 23, 14, 0, color);
    text(label, x + 32, 17, 9.5, cream, 117);
  }
  key(10, mint, 'Directa   ' + direct.seconds, []);
  key(142, yellow, 'Con semilla   ' + seed.seconds, [4, 2]);
  text(w / 16 + ' × ' + h / 16 + ' casillas', width - 10, 17, 9, '#c2b9db', width - 295, 'right', true);
  return page.toDataURL('image/png').split(',')[1];
}

const selection = ids.length ? ids.map((id) => levels.find((level) => level.id === id)) : levels;
if (!selection.length || selection.includes(undefined)) throw new Error('Revisa los identificadores de nivel');
await mkdir(output, { recursive: true });
const server = createServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.goto('http://127.0.0.1:' + server.address().port + '/?debug=1');
  for (const level of selection) {
    const data = await page.evaluate(paint, describe(level));
    if (errors.length) throw new Error(errors.join('\n'));
    const file = path.join(output, level.id + '.png');
    await writeFile(file, Buffer.from(data, 'base64'));
    console.log('Escrita', file);
  }
} finally {
  await browser?.close();
  server.close();
}

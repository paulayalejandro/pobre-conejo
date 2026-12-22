// Builds dist/pobre-conejo.html: the whole game in ONE self-contained HTML file
// (styles and scripts inlined, favicon as a data: URI). Useful to republish it as a
// Claude artifact (declare the `room` capability) or to share it as a single file.
//   npm run build:single
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = p => path.join(root, 'public', p);
const scriptSafe = s => s.replace(/<\/script/gi, '<\\/script');

let html = await readFile(pub('index.html'), 'utf8');
const css = await readFile(pub('styles.css'), 'utf8');
const favicon = await readFile(pub('favicon.svg'), 'utf8');
html = html.replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}</style>`);
html = html.replace('href="favicon.svg"', () => `href="data:image/svg+xml,${encodeURIComponent(favicon)}"`);
for (const name of ['aliases.js', 'net.js', 'music.js', 'worlds.js', 'levels.js', 'story-room.js', 'story-map.js', 'story-art.js', 'story.js', 'arcade-world-skins.js', 'arcade-island-skins.js', 'arcade-island-effects.js', 'arcade-ten-islands.js', 'arcade-wardrobe.js', 'tower.js', 'arcade-islands.js', 'arcade-party.js', 'ranks.js', 'eclipse.js', 'umbra.js', 'shop/core.js', 'shop/effects.js', 'shop/pets.js', 'shop/home.js', 'shop/titles.js', 'shop/levels.js', 'shop/emotes.js', 'shop/profile.js', 'shop/mods.js', 'shop/relics.js', 'shop/tree.js', 'shop/grove.js', 'shop/skins.js', 'shop/market.js', 'shop/play.js', 'game.js']) {
  const js = await readFile(pub('js/' + name), 'utf8');
  html = html.replace(`<script src="js/${name}"></script>`, () => `<script>\n${scriptSafe(js)}</script>`);
}
await mkdir(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'pobre-conejo.html');
await writeFile(out, html);
console.log('Escrito', path.relative(root, out), `(${(html.length / 1024).toFixed(1)} KB)`);

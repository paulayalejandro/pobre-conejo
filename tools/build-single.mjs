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
// El orden de los scripts clásicos tiene una sola fuente de verdad.
for (const [, name] of html.matchAll(/<script src="js\/([\w./-]+\.js)"><\/script>/g)) {
  const js = await readFile(pub('js/' + name), 'utf8');
  html = html.replace(`<script src="js/${name}"></script>`, () => `<script>\n${scriptSafe(js)}</script>`);
}
if (/<script [^>]*src=/.test(html)) throw new Error('Queda un script externo en el HTML independiente');
await mkdir(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'pobre-conejo.html');
await writeFile(out, html);
console.log('Escrito', path.relative(root, out), `(${(html.length / 1024).toFixed(1)} KB)`);

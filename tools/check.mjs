// Recorre también los módulos que aún no se ejecutan en los tests.
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const index = readFileSync('public/index.html', 'utf8');
let count = 0;
function check(root) {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const file = root + '/' + entry.name;
    if (entry.isDirectory()) check(file);
    if (!entry.isFile() || !/\.[cm]?js$/.test(file)) continue;
    if (file.startsWith('public/js/') && !index.includes('<script src="' + file.slice(7) + '"></script>')) {
      throw new Error('Falta ' + file + ' en index.html');
    }
    const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(1);
    count++;
  }
}
for (const root of ['public/js', 'server', 'tools', 'tests']) check(root);
console.log('Sintaxis correcta en ' + count + ' archivos.');

// Runs after `vite build`: the gallery and the debug tools must be in dist if and only if
// VITE_GALLERY=1 (Netlify branch deploys and deploy previews). Production never has them.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const expected = process.env.VITE_GALLERY === '1';
const text = readdirSync(dist, { recursive: true })
  .filter((f) => /\.(js|html)$/.test(f))
  .map((f) => readFileSync(join(dist, f), 'utf8'))
  .join('\n');

const found = {
  'sprite gallery (gallery.html)': existsSync(join(dist, 'gallery.html')),
  'debug panel': text.includes('MataGnocchi debug tools'),
  'debug clock': text.includes('matagnocchi.debugClock'),
};

const wrong = Object.entries(found).filter(([, present]) => present !== expected);
for (const [name, present] of Object.entries(found))
  console.log(`check-build: ${name}: ${present ? 'included' : 'left out'}`);
if (wrong.length) {
  console.error(
    `check-build: expected the debug pages and tools to be ${expected ? 'included' : 'left out'} ` +
      `(VITE_GALLERY=${process.env.VITE_GALLERY ?? 'unset'}), but: ${wrong.map(([n]) => n).join(', ')}`,
  );
  process.exit(1);
}

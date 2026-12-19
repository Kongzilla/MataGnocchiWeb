// Runs after `vite build`: writes dist/sw.js, the service worker that keeps the game playable offline
// (spec 9.7), with the list of the game's files and a version made from their contents. With SW_OFF=1,
// it writes the off switch instead (src/sw/off.ts; when and how: docs/mobile-app.md).
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'vite';
import { distFile, offlineFiles } from './sw-files.mjs';

const dist = 'dist';
const off = process.env.SW_OFF === '1';

const files = offlineFiles(readdirSync(dist, { recursive: true }).filter((f) => statSync(join(dist, f)).isFile()));
const hash = createHash('sha256');
for (const path of files)
  hash
    .update(`${path}\0`)
    .update(readFileSync(join(dist, distFile(path))))
    .update('\0');
const version = hash.digest('hex').slice(0, 12);

const [bundle] = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  define: off ? {} : { __OFFLINE__: JSON.stringify({ version, files }) },
  build: {
    write: false,
    // One classic script: browsers without module workers can run it too.
    lib: { entry: off ? 'src/sw/off.ts' : 'src/sw/main.ts', formats: ['iife'], name: 'matagnocchi' },
  },
});
writeFileSync(join(dist, 'sw.js'), bundle.output[0].code);
console.log(off ? 'make-sw: the off switch' : `make-sw: version ${version}, ${files.length} files`);

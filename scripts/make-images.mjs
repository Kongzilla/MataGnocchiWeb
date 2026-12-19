// Writes the link preview image and the icons into public/ (`npm run images`): og-image.png,
// favicon.svg, and the app icon (apple-touch-icon.png, icon-*.png). They are drawn by src/preview/images.ts from the game's own
// sprites, loaded through Vite's module runner (no extra dependency). Run it again after changing
// the art they show, and commit the files.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { runnerImport } from 'vite';

const { module } = await runnerImport('/src/preview/images.ts');
const files = module.previewFiles((data) => new Uint8Array(deflateSync(data, { level: 9 })));
for (const [name, content] of Object.entries(files)) {
  writeFileSync(join('public', name), content);
  console.log(`make-images: public/${name} (${content.length} bytes)`);
}

// Runs after `vite build`: the gallery and the debug tools must be in dist if and only if
// VITE_GALLERY=1 (Netlify branch deploys and deploy previews). Production never has them. Every
// build has the link preview image and its tags, the icons, the web app manifest and the service worker,
// whose list of files must be complete.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { distFile, tryWorker } from './sw-files.mjs';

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

// Every build, production or not, has the link preview (Open Graph: the image and its tags), the icons and
// the manifest (spec 9.7).
const SITE = 'https://matagnocchiweb.netlify.app/';
const page = readFileSync(join(dist, 'index.html'), 'utf8');

// The service worker (spec 9.7): what it downloads, found by running it. The off switch (SW_OFF=1)
// downloads nothing and takes over at once.
const swOff = process.env.SW_OFF === '1';
const workerFile = join(dist, 'sw.js');
const worker = existsSync(workerFile) ? await tryWorker(readFileSync(workerFile, 'utf8')) : null;
const offline = worker?.files ?? [];
const linked = [...page.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="(\/[^"]*)"/g)].map((m) => m[1]);
const workerChecks = swOff
  ? { 'service worker (the off switch)': worker?.takesOver === true && offline.length === 0 }
  : {
      'service worker (sw.js)': worker !== null && !worker.takesOver && offline.includes('/'),
      'every file it keeps exists': offline.every((f) => existsSync(join(dist, distFile(f)))),
      'it keeps everything the page links to': linked.length > 0 && linked.every((f) => offline.includes(f)),
    };

const manifestFile = join(dist, 'manifest.webmanifest');
const manifestIcons = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')).icons : [];
const always = {
  'link preview image (og-image.png)': existsSync(join(dist, 'og-image.png')),
  'og:image tag (absolute URL)': page.includes(`<meta property="og:image" content="${SITE}og-image.png" />`),
  'twitter:card tag': page.includes('<meta name="twitter:card" content="summary_large_image" />'),
  'favicon (favicon.svg)': existsSync(join(dist, 'favicon.svg')) && page.includes('href="/favicon.svg"'),
  'Apple touch icon': existsSync(join(dist, 'apple-touch-icon.png')) && page.includes('href="/apple-touch-icon.png"'),
  'web app manifest': existsSync(manifestFile) && page.includes('<link rel="manifest" href="/manifest.webmanifest" />'),
  "the manifest's icons": manifestIcons.length > 0 && manifestIcons.every((i) => existsSync(join(dist, i.src))),
  ...workerChecks,
};

const wrong = Object.entries(found).filter(([, present]) => present !== expected);
for (const [name, present] of Object.entries(found))
  console.log(`check-build: ${name}: ${present ? 'included' : 'left out'}`);
const missing = Object.entries(always).filter(([, present]) => !present);
for (const [name, present] of Object.entries(always))
  console.log(`check-build: ${name}: ${present ? 'ok' : 'MISSING'}`);
if (missing.length) {
  console.error(`check-build: missing from every build: ${missing.map(([n]) => n).join(', ')}`);
  process.exit(1);
}
if (wrong.length) {
  console.error(
    `check-build: expected the debug pages and tools to be ${expected ? 'included' : 'left out'} ` +
      `(VITE_GALLERY=${process.env.VITE_GALLERY ?? 'unset'}), but: ${wrong.map(([n]) => n).join(', ')}`,
  );
  process.exit(1);
}

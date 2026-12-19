import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OTHER_TAB_NOTICE } from '../../src/ui/constants';

const src = join(__dirname, '../../src');
const strip = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const tsFiles = (dir: string) =>
  (readdirSync(join(src, dir), { recursive: true }) as string[])
    .filter((f) => f.endsWith('.ts'))
    .map((f) => f.replaceAll('\\', '/'));
const read = (dir: string, file: string) => readFileSync(join(src, dir, file), 'utf8');

describe('ui purity', () => {
  const pure = tsFiles('ui').filter((f) => !f.startsWith('dom/'));

  it('only src/ui/dom touches the DOM; frames and countdowns come from `now` arguments', () => {
    expect(pure.length).toBeGreaterThan(5);
    const forbidden =
      /\b(Math\.random|Date\.now|new Date|window|document|HTMLCanvasElement|CanvasRenderingContext2D|requestAnimationFrame|localStorage|performance|setTimeout|setInterval)\b/;
    // The notice says "window" to the player: the only text allowed to.
    for (const file of pure) expect(strip(read('ui', file)).replace(OTHER_TAB_NOTICE, ''), file).not.toMatch(forbidden);
  });

  it('pure ui never imports the DOM glue, the canvas, or the browser app layer', () => {
    for (const file of pure) {
      const code = read('ui', file);
      expect(code, file).not.toMatch(/from\s+['"][^'"]*\/dom(\/|['"])/);
      expect(code, file).not.toMatch(/from\s+['"][^'"]*\/render\/canvas['"]/);
      expect(code, file).not.toMatch(/from\s+['"][^'"]*\/app(\/|['"])/);
    }
  });

  it('pure ui uses the sim only through its public API (src/sim/index.ts)', () => {
    for (const file of tsFiles('ui')) expect(read('ui', file), file).not.toMatch(/from\s+['"][^'"]*\/sim\/[^'"]+['"]/);
  });

  it('src/sim and src/render never import src/ui', () => {
    for (const dir of ['sim', 'render']) {
      for (const file of tsFiles(dir))
        expect(read(dir, file), `${dir}/${file}`).not.toMatch(/from\s+['"][^'"]*\/ui(\/|['"])/);
    }
  });
});

describe('the service worker is a program of its own (9.7)', () => {
  it('no module outside src/sw imports it', () => {
    for (const file of tsFiles('.').filter((f) => !f.startsWith('sw/')))
      expect(read('.', file), file).not.toMatch(/from\s+['"][^'"]*\/sw\/|import\(['"][^'"]*\/sw\//);
  });
});

describe('debug tools stay out of production (spec 1)', () => {
  it('no module imports the debug panel statically', () => {
    for (const dir of ['app', 'gallery', 'render', 'sim', 'ui']) {
      for (const file of tsFiles(dir))
        expect(read(dir, file), `${dir}/${file}`).not.toMatch(/from\s+['"][^'"]*debug\/panel['"]/);
    }
    expect(readFileSync(join(src, 'main.ts'), 'utf8')).not.toMatch(/from\s+['"][^'"]*debug\/panel['"]/);
  });

  it('main.ts loads it with a dynamic import behind the build-time flag', () => {
    const main = strip(readFileSync(join(src, 'main.ts'), 'utf8'));
    expect(main).toMatch(
      /if \(import\.meta\.env\.DEV \|\| import\.meta\.env\.VITE_GALLERY === '1'\) \{\s*const \{ mountDebugPanel \} = await import\('\.\/ui\/dom\/debug\/panel'\);/,
    );
  });
});

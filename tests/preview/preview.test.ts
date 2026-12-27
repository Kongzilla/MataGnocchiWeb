import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { appearanceFromState } from '../../src/render/appearance';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../src/render/constants';
import { resolveColor } from '../../src/render/palette';
import { defineSprite } from '../../src/render/sprite';
import { crc32, encodePng, encodeSvg } from '../../src/preview/encode';
import {
  MIDDLE_PET,
  appIconRaster,
  iconRaster,
  PREVIEW,
  SCREENS,
  petRaster,
  previewFiles,
  previewLayout,
  previewRaster,
  previewState,
} from '../../src/preview/images';
import { Raster, hexToRgb } from '../../src/preview/raster';
import { kitchenStage, lostRoundStage } from '../../src/preview/stages';
import { drinksParty } from '../../src/render/friends';
import { beats } from '../../src/ui/minigame/rockPaperScissors';
import type { Sign } from '../../src/ui/minigame/rockPaperScissors';

const deflate = (data: Uint8Array) => new Uint8Array(deflateSync(data));

/** The PNG's chunks: type and body. */
function chunks(png: Uint8Array): { type: string; body: Uint8Array }[] {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const out: { type: string; body: Uint8Array }[] = [];
  for (let at = 8; at < png.length; ) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...png.subarray(at + 4, at + 8));
    out.push({ type, body: png.subarray(at + 8, at + 8 + length) });
    expect(view.getUint32(at + 8 + length), `${type} CRC`).toBe(crc32(png.subarray(at + 4, at + 8 + length)));
    at += 12 + length;
  }
  return out;
}

/** The pixels of an encoded PNG (its rows, each with its filter byte), whatever the compression. */
function pixels(png: Uint8Array): Uint8Array {
  return new Uint8Array(inflateSync(chunks(png).find((c) => c.type === 'IDAT')!.body));
}

const publicFile = (name: string) => join(__dirname, '../../public', name);

describe('raster', () => {
  it('draws sprites with the palette, transparent pixels left alone', () => {
    const sprite = defineSprite({ name: 'test.dots', rows: ['k.', '.w'], origin: [0, 0] });
    const r = new Raster(4, 4).draw([{ sprite, x: 1, y: 1, recolor: null }]);
    expect(r.opaqueBounds()).toEqual({ x: 1, y: 1, width: 2, height: 2 });
    expect(r.pixel(1, 1)).toEqual([...hexToRgb(resolveColor('k')), 255]);
    expect(r.pixel(2, 1)[3]).toBe(0); // the transparent pixel
    expect(r.pixel(2, 2)).toEqual([...hexToRgb(resolveColor('w')), 255]);
  });

  it("draws a sprite's own colors, a see-through one mixed with what is under it", () => {
    const s = defineSprite({ name: 't', origin: [0, 0], rows: ['12'], colors: { 1: '#102030', 2: '#00000080' } });
    const r = new Raster(2, 1).fill('#c86432').draw([{ sprite: s, x: 0, y: 0, recolor: null }]);
    expect(r.pixel(0, 0)).toEqual([16, 32, 48, 255]);
    expect(r.pixel(1, 0)).toEqual([100, 50, 25, 255]);
  });

  it('multiplies opaque pixels by a color (the night filter), leaves transparent ones', () => {
    const r = new Raster(2, 1);
    r.setPixel(0, 0, [255, 128, 10]);
    r.multiply('#80ff00');
    expect(r.pixel(0, 0)).toEqual([128, 128, 0, 255]);
    expect(r.pixel(1, 0)).toEqual([0, 0, 0, 0]);
  });

  it('scales by whole numbers, each pixel a square', () => {
    const r = new Raster(2, 1);
    r.setPixel(1, 0, [10, 20, 30]);
    const big = r.scaled(3);
    expect([big.width, big.height]).toEqual([6, 3]);
    expect(big.pixel(3, 2)).toEqual([10, 20, 30, 255]);
    expect(big.pixel(2, 2)[3]).toBe(0);
    expect(() => r.scaled(1.5)).toThrow();
  });

  it('crops, blits only opaque pixels, and clips at the edges', () => {
    const r = new Raster(4, 4).fill('#ffffff');
    r.setPixel(2, 1, [1, 2, 3]);
    expect(r.crop({ x: 2, y: 1, width: 2, height: 2 }).pixel(0, 0)).toEqual([1, 2, 3, 255]);
    const dot = new Raster(2, 1);
    dot.setPixel(1, 0, [9, 9, 9]);
    const target = new Raster(3, 1).fill('#000000').blit(dot, 0, 0).blit(dot, 2, 0); // the second one hangs off
    expect(target.pixel(0, 0)).toEqual([0, 0, 0, 255]);
    expect(target.pixel(1, 0)).toEqual([9, 9, 9, 255]);
    expect(new Raster(2, 2).opaqueBounds()).toBeNull();
  });
});

describe('PNG encoding', () => {
  it('CRC-32 as zlib computes it', () => {
    expect(crc32(new TextEncoder().encode('IEND'))).toBe(0xae426082);
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('a valid RGBA PNG whose pixels decode back to the raster', () => {
    const r = new Raster(3, 2).fill('#f4efe1');
    r.setPixel(1, 1, [255, 0, 128]);
    const png = encodePng(r, deflate);
    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    const parts = chunks(png);
    expect(parts.map((c) => c.type)).toEqual(['IHDR', 'IDAT', 'IEND']);
    const ihdr = new DataView(parts[0]!.body.buffer, parts[0]!.body.byteOffset);
    expect([ihdr.getUint32(0), ihdr.getUint32(4), parts[0]!.body[8], parts[0]!.body[9]]).toEqual([3, 2, 8, 6]);
    const rows = inflateSync(parts[1]!.body);
    expect(rows.length).toBe(2 * (3 * 4 + 1));
    expect([...rows.subarray(13, 14)]).toEqual([0]); // filter type of the second row
    expect([...rows.subarray(13 + 1 + 4, 13 + 1 + 8)]).toEqual([255, 0, 128, 255]);
  });
});

describe('the link preview image', () => {
  it('1200×630, the four screens at ×2 with their border, two per side, none overlapping the pet', () => {
    const pet = petRaster(MIDDLE_PET);
    const { screens, pet: box } = previewLayout(pet);
    expect(screens).toHaveLength(SCREENS.length);
    const inside = (b: { x: number; y: number; width: number; height: number }) =>
      b.x >= 0 && b.y >= 0 && b.x + b.width <= PREVIEW.width && b.y + b.height <= PREVIEW.height;
    for (const s of screens) {
      expect(inside(s)).toBe(true);
      expect(s.width).toBe(SCREEN_WIDTH * PREVIEW.screenScale + 2 * PREVIEW.border.width);
      expect(s.height).toBe(SCREEN_HEIGHT * PREVIEW.screenScale + 2 * PREVIEW.border.width);
      expect(s.x + s.width <= box.x || s.x >= box.x + box.width, 'clear of the pet').toBe(true);
    }
    expect(inside(box)).toBe(true);
    const r = previewRaster();
    expect([r.width, r.height]).toEqual([1200, 630]);
    expect(r.pixel(0, 0)).toEqual([0xf4, 0xef, 0xe1, 255]);
  });

  it('the middle pet: the plain young regular gnocchi (no type trait), blushing and smiling', () => {
    const a = appearanceFromState(previewState(MIDDLE_PET).state);
    expect(a).toMatchObject({ petType: 'regular', ageStage: 'young', hair: null, action: null, cane: false });
    expect(a.statuses).toMatchObject({ blush: true, happy: true, depressed: false, dirty: false, tired: false });
  });

  it('the four screens: who is on them, all smiling or blushing, as the user chose', () => {
    const looks = SCREENS.map(({ pet }) => {
      const a = appearanceFromState(previewState(pet).state);
      return [a.petType, a.hair, a.mustache, a.action, a.statuses.blush, a.statuses.happy, a.cane];
    });
    expect(looks).toEqual([
      ['hyperphagic', 'sidePartFlower', false, null, true, true, false],
      ['artistic', 'sideSweep', true, 'busking', true, false, false],
      ['regular', 'kissCurl', false, 'drinks', true, true, false],
      ['active', 'springCurl', false, null, true, true, false],
    ]);
    // Busking at Art 5: the butterflies' pose.
    expect(previewState(SCREENS[1]!.pet).state.stats.art).toBe(5);
    for (const { pet, draw } of SCREENS) {
      const r = draw(pet);
      expect([r.width, r.height]).toEqual([SCREEN_WIDTH, SCREEN_HEIGHT]);
    }
  });

  const names = (commands: readonly { sprite: { name: string } }[]) => commands.map((c) => c.sprite.name);
  const lookOf = (i: number) => appearanceFromState(previewState(SCREENS[i]!.pet).state);

  it('the kitchen: the finished spaghetti it craved, the pet smiling and blushing behind it', () => {
    const ids = names(kitchenStage(lookOf(0)));
    expect(ids).toEqual(expect.arrayContaining(['mouth.smile', 'cooking.heart', 'cooking.eat.2']));
    expect(ids.some((id) => id.startsWith('cheeks.round'))).toBe(true);
    expect(ids).not.toContain('eyes.squint');
  });

  it('the drinks: at night, with two friends of different types, three different drinks', () => {
    const { state } = previewState(SCREENS[2]!.pet);
    const { terrace, pet, friends } = drinksParty(state.action!.startedAt, 'regular', 'kissCurl');
    expect(terrace).toBe('night');
    expect(new Set(friends.map((f) => f.look.petType)).size).toBe(2);
    expect(new Set([pet, ...friends.map((f) => f.drink)]).size).toBe(3);
  });

  it('rock paper scissors: the player has just won the round, so the pet cries', () => {
    const cards = names(lostRoundStage(lookOf(3))).flatMap((id) => /^boardGames\.card\.(\w+)$/.exec(id)?.[1] ?? []);
    const commands = lostRoundStage(lookOf(3));
    expect(names(commands).some((id) => id.startsWith('prop.boardGames.tear.'))).toBe(true);
    // The player's three cards, then the pet's. The chosen one is raised.
    const [petSign] = cards.slice(-1) as Sign[];
    const own = commands.filter((c) => c.sprite.name.startsWith('boardGames.card.')).slice(0, 3);
    const chosen = own
      .reduce((a, c) => (c.y < a.y ? c : a))
      .sprite.name.split('.')
      .at(-1) as Sign;
    expect(beats(chosen, petSign!)).toBe(true);
  });

  it('the text of the picture says what is on it, on the page and in the README', () => {
    const alt =
      'A pixel-art gnocchi, smiling, between four game screens: a plate of spaghetti in the kitchen, busking, drinks with friends at night and rock paper scissors.';
    for (const file of ['index.html', 'README.md'])
      expect(readFileSync(join(__dirname, '../..', file), 'utf8'), file).toContain(alt);
  });

  it('the committed public/og-image.png is a 1200×630 PNG (`npm run images` writes it)', () => {
    const png = new Uint8Array(readFileSync(join(__dirname, '../../public/og-image.png')));
    const ihdr = chunks(png)[0]!;
    const view = new DataView(ihdr.body.buffer, ihdr.body.byteOffset);
    expect([view.getUint32(0), view.getUint32(4)]).toEqual([1200, 630]);
  });
});

describe('the icons', () => {
  it('SVG: one crisp rectangle per run of same-colored pixels, transparent pixels left out', () => {
    const r = new Raster(4, 2);
    r.setPixel(0, 0, [255, 0, 0]);
    r.setPixel(1, 0, [255, 0, 0]);
    r.setPixel(3, 0, [0, 0, 255]);
    r.setPixel(2, 1, [0, 16, 0]);
    const svg = encodeSvg(r);
    expect(svg).toContain('viewBox="0 0 4 2"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg.match(/<rect /g)).toHaveLength(3);
    expect(svg).toContain('<rect x="0" y="0" width="2" height="1" fill="#ff0000"/>');
    expect(svg).toContain('<rect x="3" y="0" width="1" height="1" fill="#0000ff"/>');
    expect(svg).toContain('<rect x="2" y="1" width="1" height="1" fill="#001000"/>');
  });

  it('the favicon: the middle pet in a transparent square', () => {
    const icon = iconRaster();
    const pet = petRaster(MIDDLE_PET);
    expect(icon.width).toBe(icon.height);
    expect(icon.width).toBe(Math.max(pet.width, pet.height));
    const box = icon.opaqueBounds()!;
    expect([box.width, box.height]).toEqual([pet.width, pet.height]);
  });

  it.each([
    [180, 0.46],
    [192, 0.46],
    [512, 0.46],
    [512, 0.4],
  ])('the app icon %i, within %f: the whole pet on tomato red, as big as the round crop allows', (size, safeRadius) => {
    const r = appIconRaster(size, safeRadius);
    expect([r.width, r.height]).toEqual([size, size]);
    const red = [200, 66, 58, 255];
    expect(r.pixel(0, 0)).toEqual(red);

    /** How far a pixel's farthest corner is from the center (cx, cy). */
    const reach = (x: number, y: number, cx: number, cy: number) =>
      Math.hypot(Math.max(cx - x, x + 1 - cx), Math.max(cy - y, y + 1 - cy));
    let farthest = 0;
    let minX = size;
    let maxX = 0;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (r.pixel(x, y).every((v, i) => v === red[i])) continue;
        farthest = Math.max(farthest, reach(x, y, size / 2, size / 2));
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
      }
    expect(farthest).toBeGreaterThan(0);
    expect(farthest).toBeLessThanOrEqual(safeRadius * size);

    // One scale more would reach out of the circle.
    const pet = petRaster(MIDDLE_PET);
    const scale = (maxX - minX + 1) / pet.width;
    expect(Number.isInteger(scale)).toBe(true);
    let petReach = 0;
    for (let y = 0; y < pet.height; y++)
      for (let x = 0; x < pet.width; x++)
        if (pet.pixel(x, y)[3] > 0) petReach = Math.max(petReach, reach(x, y, pet.width / 2, pet.height / 2));
    expect(petReach * (scale + 1)).toBeGreaterThan(safeRadius * size);
  });

  it('the committed files of public/ are what `npm run images` writes', () => {
    const files = previewFiles(deflate);
    expect(Object.keys(files)).toEqual([
      'og-image.png',
      'favicon.svg',
      'apple-touch-icon.png',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
    ]);
    for (const [name, content] of Object.entries(files)) {
      if (typeof content === 'string') expect(readFileSync(publicFile(name), 'utf8'), name).toBe(content);
      else {
        const committed = new Uint8Array(readFileSync(publicFile(name)));
        expect(chunks(committed)[0], name).toEqual(chunks(content)[0]);
        expect(Buffer.compare(pixels(committed), pixels(content)), name).toBe(0);
      }
    }
  });
});

describe('the web app manifest (9.7)', () => {
  it('names the app, opens it without the browser, any way up, with its icons', () => {
    const manifest = JSON.parse(readFileSync(publicFile('manifest.webmanifest'), 'utf8'));
    expect(manifest).toMatchObject({
      name: 'MataGnocchi',
      short_name: 'MataGnocchi',
      id: '/',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: PREVIEW.background,
    });
    // Android paints the bars of the installed app with it even in dark mode, and a manifest can't give
    // a dark one. Without it, they follow the page's own theme-color tags and the phone's theme.
    expect(manifest).not.toHaveProperty('theme_color');
    expect(manifest).not.toHaveProperty('orientation');
    const icons = manifest.icons as { src: string; sizes: string; type: string; purpose: string }[];
    expect(icons.map((i) => [i.src, i.sizes, i.type, i.purpose])).toEqual([
      ['/icon-192.png', '192x192', 'image/png', 'any'],
      ['/icon-512.png', '512x512', 'image/png', 'any'],
      ['/icon-maskable-512.png', '512x512', 'image/png', 'maskable'],
    ]);
    for (const icon of icons) expect(existsSync(publicFile(icon.src)), icon.src).toBe(true);
  });
});

describe('src/preview stays out of the game', () => {
  const src = join(__dirname, '../../src');
  const files = (dir: string) =>
    (readdirSync(join(src, dir), { recursive: true }) as string[])
      .filter((f) => f.endsWith('.ts'))
      .map((f) => join(dir, f));

  it('no game module imports it', () => {
    for (const file of ['main.ts', ...['app', 'gallery', 'render', 'sim', 'ui'].flatMap(files)])
      expect(readFileSync(join(src, file), 'utf8'), file).not.toMatch(/from\s+['"][^'"]*\/preview\//);
  });

  it('it is pure: no DOM, no real clock, no Math.random, no Node module', () => {
    const forbidden =
      /\b(Math\.random|Date\.now|new Date\(\)|window|document|HTMLCanvasElement|performance|localStorage)\b|from\s+['"]node:/;
    for (const file of files('preview')) expect(readFileSync(join(src, file), 'utf8'), file).not.toMatch(forbidden);
  });
});

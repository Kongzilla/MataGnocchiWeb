import { describe, expect, it } from 'vitest';
import { PET_CELL, PET_ORIGIN, PROP_MAX, SCREEN_HEIGHT, SCREEN_WIDTH, TRANSPARENT } from '../../src/render/constants';
import { PALETTE, PALETTE_KEYS, RECOLORS, isPaletteKey, resolveColor } from '../../src/render/palette';
import { ANCHOR_NAMES, buildLibrary, defineSprite, validateSprite } from '../../src/render/sprite';
import type { AnchorName, SpriteDef } from '../../src/render/sprite';
import { ALL_ANIMATIONS, ALL_SCENERIES, ALL_SPRITES, LIBRARY } from '../../src/render/sprites';

describe('palette', () => {
  it('has single-character keys, never the transparent one, and plain hex colors', () => {
    for (const k of PALETTE_KEYS) {
      expect(k).toHaveLength(1);
      expect(k).not.toBe(TRANSPARENT);
      expect(PALETTE[k].hex, k).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(new Set(PALETTE_KEYS.map((k) => PALETTE[k].hex)).size).toBe(PALETTE_KEYS.length);
  });

  it('has the 23 agreed colors: about 20 (7.1), plus a shade for wood and red and a beige', () => {
    expect(PALETTE_KEYS).toHaveLength(23);
    expect(PALETTE_KEYS).toEqual(expect.arrayContaining(['N', 'R', 'e']));
  });

  it('palette swaps map palette keys to palette keys', () => {
    for (const map of Object.values(RECOLORS)) {
      for (const [from, to] of Object.entries(map)) {
        expect(isPaletteKey(from), from).toBe(true);
        expect(isPaletteKey(to), to).toBe(true);
      }
    }
  });

  it('resolveColor applies a palette swap only to the keys it lists', () => {
    expect(resolveColor('b')).toBe(PALETTE.b.hex);
    expect(resolveColor('b', RECOLORS.pale)).toBe(PALETTE.B.hex);
    expect(resolveColor('k', RECOLORS.pale)).toBe(PALETTE.k.hex);
  });
});

describe('every sprite', () => {
  it.each(ALL_SPRITES.map((s) => [s.name, s] as const))('%s is valid', (_name, sprite) => {
    for (const row of sprite.rows) expect(row).toHaveLength(sprite.width);
    expect(sprite.rows).toHaveLength(sprite.height);
    for (const row of sprite.rows) {
      for (const c of row) expect(c === TRANSPARENT || isPaletteKey(c), `'${c}'`).toBe(true);
    }
    const inside = ([x, y]: readonly [number, number]) => x >= 0 && y >= 0 && x < sprite.width && y < sprite.height;
    expect(inside(sprite.origin)).toBe(true);
    for (const p of Object.values(sprite.anchors)) expect(inside(p!)).toBe(true);
    expect(validateSprite(sprite)).toEqual([]);
  });

  it('has a unique name', () => {
    expect(LIBRARY.size).toBe(ALL_SPRITES.length);
  });
});

describe('sprite validation', () => {
  const ok: SpriteDef = { name: 't', origin: [0, 0], rows: ['kk', 'w.'] };

  it('accepts a valid sprite', () => {
    expect(validateSprite(ok)).toEqual([]);
    expect(defineSprite(ok)).toMatchObject({ width: 2, height: 2 });
  });

  it('rejects rows of different widths, unknown colors, and points outside the sprite', () => {
    expect(validateSprite({ ...ok, rows: ['kk', 'k'] })).toEqual(['row 1 is 1 wide, expected 2']);
    expect(validateSprite({ ...ok, rows: ['kz', 'kk'] })).toEqual(["unknown color 'z' at 1,0"]);
    expect(validateSprite({ ...ok, origin: [2, 0] })).toHaveLength(1);
    expect(validateSprite({ ...ok, anchors: { eyes: [0, 2] } })).toHaveLength(1);
    expect(
      validateSprite({ ...ok, anchors: { nose: [0, 0] } as Partial<Record<AnchorName, [number, number]>> }),
    ).toHaveLength(1);
    expect(validateSprite({ ...ok, rows: [] })).toContain('empty sprite');
  });

  it('defineSprite throws, and buildLibrary rejects duplicate names', () => {
    expect(() => defineSprite({ ...ok, rows: ['kk', 'k'] })).toThrow(/Sprite t/);
    expect(() => buildLibrary([defineSprite(ok), defineSprite(ok)])).toThrow(/Duplicate/);
  });
});

describe('props and scenery', () => {
  const frameProps = new Set(ALL_ANIMATIONS.flatMap((a) => a.frames.flatMap((f) => (f.props ?? []).map((p) => p.id))));
  const sceneryItems = new Set(ALL_SCENERIES.flatMap((s) => s.layers.flatMap((l) => l.items.map((i) => i.id))));
  const isProp = (name: string) => name.startsWith('prop.') || frameProps.has(name);
  const isScenery = (name: string) => name.startsWith('scenery.') || sceneryItems.has(name);

  it('every frame prop and scenery item names a sprite that exists', () => {
    for (const id of [...frameProps, ...sceneryItems]) expect(LIBRARY.has(id), id).toBe(true);
  });

  it('props fit in PROP_MAX, scenery sprites in the screen', () => {
    for (const s of ALL_SPRITES.filter((x) => isProp(x.name))) {
      expect(s.width, s.name).toBeLessThanOrEqual(PROP_MAX[0]);
      expect(s.height, s.name).toBeLessThanOrEqual(PROP_MAX[1]);
    }
    for (const s of ALL_SPRITES.filter((x) => isScenery(x.name))) {
      expect(s.width, s.name).toBeLessThanOrEqual(SCREEN_WIDTH);
      expect(s.height, s.name).toBeLessThanOrEqual(SCREEN_HEIGHT);
    }
  });

  it('props, scenery, the egg, the pop and the grave never use the gnocchi body colors', () => {
    // The pale swap only recolors the pet: a prop using a body color would look different
    // from a pale (depressive) pet, and the egg is swapped too, so either could reveal the type.
    const bodyKeys = /[bshBSH]/;
    const lifecycle = ['egg', 'grave'];
    const checked = ALL_SPRITES.filter(
      (s) => isProp(s.name) || isScenery(s.name) || lifecycle.includes(s.name) || s.name.startsWith('fx.'),
    );
    expect(checked.map((s) => s.name)).toEqual(expect.arrayContaining(['egg', 'grave', 'fx.pop']));
    for (const s of checked) for (const row of s.rows) expect(row, s.name).not.toMatch(bodyKeys);
  });
});

describe('animations', () => {
  it('only use sprites that exist, in pet cells sharing the pet origin', () => {
    for (const anim of ALL_ANIMATIONS) {
      expect(anim.frames.length, anim.name).toBeGreaterThan(0);
      for (const frame of anim.frames) {
        for (const part of frame.body) {
          const sprite = LIBRARY.get(part.id);
          expect(sprite, part.id).toBeDefined();
          expect([sprite!.width, sprite!.height]).toEqual([PET_CELL, PET_CELL]);
          expect(sprite!.origin).toEqual(PET_ORIGIN);
        }
      }
    }
  });

  it('every frame’s body parts provide every anchor', () => {
    for (const anim of ALL_ANIMATIONS) {
      for (const frame of anim.frames) {
        const provided = new Set(frame.body.flatMap((p) => Object.keys(LIBRARY.get(p.id)!.anchors)));
        expect([...provided].sort(), anim.name).toEqual([...ANCHOR_NAMES].sort());
      }
    }
  });
});

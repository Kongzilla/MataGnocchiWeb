import { describe, expect, it } from 'vitest';
import { PET_CELL, PET_ORIGIN, PROP_MAX, SCREEN_HEIGHT, SCREEN_WIDTH, TRANSPARENT } from '../../src/render/constants';
import { PALETTE, PALETTE_KEYS, RECOLORS, isPaletteKey, resolveColor } from '../../src/render/palette';
import {
  ANCHOR_NAMES,
  buildLibrary,
  defineSprite,
  haloOf,
  mirrorAround,
  mirrorSprite,
  spriteColor,
  turnAround,
  turnSprite,
  validateSprite,
} from '../../src/render/sprite';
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

  it('has the 40 agreed colors: about 20 (7.1), a shade for wood and red, a beige, 4 for the dark cinema, 3 for the evening sky, 8 for the ill pet, the gold of fame, the mint of the LED panels', () => {
    expect(PALETTE_KEYS).toHaveLength(40);
    expect(PALETTE_KEYS).toEqual(expect.arrayContaining(['N', 'R', 'e', 'd', 'D', 'x', 'C', 'v', 'q', 'z']));
    expect(PALETTE_KEYS).toEqual(expect.arrayContaining(['a', 'A', 'E', 'i', 'I', 'J', 'f', 'F', 't', 'M']));
  });

  it('fame has its icons: a gold star for the stat, a camera recording for the influencer', () => {
    expect(LIBRARY.get('icon.fame')?.rows.join('')).toContain('t');
    const camera = LIBRARY.get('icon.item.influencer')?.rows.join('');
    expect(camera).toContain('r'); // the recording dot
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
      const known = (c: string) => c === TRANSPARENT || isPaletteKey(c) || Object.hasOwn(sprite.colors ?? {}, c);
      expect([...row].filter((c) => !known(c))).toEqual([]);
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

describe('quarter turn (lying poses)', () => {
  // 3 wide, 2 tall, every pixel different, so any misplaced pixel shows.
  const s = defineSprite({
    name: 't',
    origin: [2, 1],
    anchors: { eyes: [0, 0], headTop: [1, 1] },
    rows: ['kwb', 'rgu'],
  });

  it('turns the pixels, the origin and the anchors, keeping the name', () => {
    const cw = turnSprite(s, 'cw');
    expect(cw.rows).toEqual(['rk', 'gw', 'ub']);
    expect([cw.width, cw.height, cw.name]).toEqual([2, 3, 't']);
    expect(cw.origin).toEqual([0, 2]); // the 'u' pixel
    expect(cw.anchors).toEqual({ eyes: [1, 0], headTop: [0, 1] }); // the 'k' and 'g' pixels
    const ccw = turnSprite(s, 'ccw');
    expect(ccw.rows).toEqual(['bu', 'wg', 'kr']);
    expect(ccw.origin).toEqual([1, 0]);
    expect(ccw.anchors).toEqual({ eyes: [0, 2], headTop: [1, 1] });
    expect(validateSprite(cw)).toEqual([]);
  });

  it('four turns, or a turn and its opposite, give the sprite back; turned copies are cached', () => {
    const four = [1, 2, 3, 4].reduce((x) => turnSprite(x, 'cw'), s);
    expect([four.rows, four.origin, four.anchors]).toEqual([s.rows, s.origin, s.anchors]);
    const back = turnSprite(turnSprite(s, 'cw'), 'ccw');
    expect([back.rows, back.origin, back.anchors]).toEqual([s.rows, s.origin, s.anchors]);
    expect(turnSprite(s, 'cw')).toBe(turnSprite(s, 'cw'));
  });

  it('turnAround turns a point around a pivot (screen y points down)', () => {
    expect(turnAround([10, 10], [10, 5], 'cw')).toEqual([15, 10]); // above → right
    expect(turnAround([10, 10], [10, 5], 'ccw')).toEqual([5, 10]); // above → left
    expect(turnAround([10, 10], [10, 10], 'cw')).toEqual([10, 10]);
  });
});

describe('mirror (facing left)', () => {
  const s = defineSprite({
    name: 't',
    origin: [2, 1],
    anchors: { eyes: [0, 0], headTop: [1, 1] },
    rows: ['kwb', 'rgu'],
  });

  it('mirrors the pixels, the origin and the anchors, keeping the name', () => {
    const m = mirrorSprite(s);
    expect(m.rows).toEqual(['bwk', 'ugr']);
    expect([m.width, m.height, m.name]).toEqual([3, 2, 't']);
    expect(m.origin).toEqual([0, 1]); // the 'u' pixel
    expect(m.anchors).toEqual({ eyes: [2, 0], headTop: [1, 1] }); // the 'k' and 'g' pixels
    expect(validateSprite(m)).toEqual([]);
  });

  it('two mirrors give the sprite back; mirrored copies are cached', () => {
    const back = mirrorSprite(mirrorSprite(s));
    expect([back.rows, back.origin, back.anchors]).toEqual([s.rows, s.origin, s.anchors]);
    expect(mirrorSprite(s)).toBe(mirrorSprite(s));
  });

  it('mirrorAround mirrors a point across the pivot column', () => {
    expect(mirrorAround([10, 10], [13, 5])).toEqual([7, 5]);
    expect(mirrorAround([10, 10], [10, 2])).toEqual([10, 2]);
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
    expect(validateSprite({ ...ok, rows: ['kZ', 'kk'] })).toEqual(["unknown color 'Z' at 1,0"]);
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

describe('a sprite with colors of its own (7.1, the kitchen)', () => {
  const own: SpriteDef = {
    name: 't',
    origin: [1, 0],
    rows: ['1kr', '.2b'],
    colors: { 1: '#a3adb8', 2: '#3a1a0c66', r: '#d93a2c' },
  };

  it("a sprite's own color wins, and the palette still serves the rest", () => {
    const s = defineSprite(own);
    expect(['1', '2', 'r', 'k'].map((c) => spriteColor(s, c, null))).toEqual([
      '#a3adb8',
      '#3a1a0c66',
      '#d93a2c',
      PALETTE.k.hex,
    ]);
    expect(spriteColor(s, 'b', RECOLORS.pale)).toBe(PALETTE.B.hex);
    expect(spriteColor(s, 'r', { r: 'y' })).toBe('#d93a2c');
  });

  it('an unknown character is still refused', () => {
    expect(validateSprite(own)).toEqual([]);
    expect(validateSprite({ ...own, rows: ['1k3', '.2b'] })).toEqual(["unknown color '3' at 2,0"]);
  });

  it('a bad hex or a bad key is refused', () => {
    for (const hex of ['#fff', 'red', '#12345g', '#1234567'])
      expect(validateSprite({ ...own, colors: { ...own.colors, 1: hex } }), hex).toEqual([`bad color '1': ${hex}`]);
    expect(validateSprite({ ...own, colors: { ...own.colors, '.': '#ffffff' } })).toEqual(["bad color '.': #ffffff"]);
    expect(validateSprite({ ...own, colors: { ...own.colors, ab: '#ffffff' } })).toEqual(["bad color 'ab': #ffffff"]);
  });

  it('keeps its colors turned and mirrored', () => {
    const s = defineSprite(own);
    expect(turnSprite(s, 'cw').colors).toEqual(own.colors);
    expect(mirrorSprite(s).colors).toEqual(own.colors);
  });

  it("the halo is one pixel wider on each side and leaves the sprite's own pixels empty", () => {
    const s = defineSprite({ name: 't', origin: [0, 0], rows: ['kk.', 'k..'] });
    const halo = haloOf(s);
    expect(halo.rows).toEqual(['.yy..', 'y..y.', 'y.y..', '.y...']);
    expect(halo.origin).toEqual([1, 1]);
    expect(haloOf(s)).toBe(halo);
  });

  it('the halo goes around the thing, not around its shadow', () => {
    const s = defineSprite({ name: 't', origin: [0, 0], rows: ['k2'], colors: { 2: '#3a1a0c66' } });
    expect(haloOf(s).rows).toEqual(['.y..', 'y.y.', '.y..']);
  });

  it('only cooking sprites have colors of their own', () => {
    const shaded = ALL_SPRITES.filter((s) => s.colors).map((s) => s.name);
    expect(shaded.filter((name) => !/^(prop\.)?cooking\./.test(name))).toEqual([]);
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

  it('props, scenery, the minigame stage, the egg, the pop and the grave never use the gnocchi body colors', () => {
    // The pale swap only recolors the pet: a prop using a body color would look different from a
    // pale (depressive) pet, and could reveal the type (the egg before hatching, the carried bag).
    const bodyKeys = /[bshBSH]/;
    const lifecycle = ['egg', 'egg.squash', 'egg.stretch', 'grave', 'ghost'];
    const checked = ALL_SPRITES.filter(
      (s) =>
        isProp(s.name) ||
        isScenery(s.name) ||
        lifecycle.includes(s.name) ||
        s.name.startsWith('fx.') ||
        /^(boardGames|ticTacToe|digits|numberGuessing|mentalMath|cooking)\./.test(s.name),
    );
    expect(checked.map((s) => s.name)).toEqual(
      expect.arrayContaining([
        ...lifecycle,
        'fx.pop',
        'boardGames.card.rock',
        'boardGames.room.tile',
        'ticTacToe.free',
        'digits.0',
        'numberGuessing.tile',
        'mentalMath.card',
        'cooking.plate.pasta',
      ]),
    );
    for (const s of checked) for (const row of s.rows) expect(row, s.name).not.toMatch(bodyKeys);
  });
});

describe('animations', () => {
  it('only use sprites that exist, in pet cells sharing the pet origin (a prop among the body parts is a prop)', () => {
    for (const anim of ALL_ANIMATIONS) {
      expect(anim.frames.length, anim.name).toBeGreaterThan(0);
      for (const frame of anim.frames) {
        for (const part of frame.body) {
          const sprite = LIBRARY.get(part.id);
          expect(sprite, part.id).toBeDefined();
          if (part.prop) {
            // The book, the controller, the guitar: attached to the pet origin, no anchors. The
            // farewell carries the egg itself (the bag becomes the next egg, 8.2).
            expect(part.id, anim.name).toMatch(/^prop\.|^egg$/);
            expect(sprite!.anchors, part.id).toEqual({});
            continue;
          }
          expect([sprite!.width, sprite!.height]).toEqual([PET_CELL, PET_CELL]);
          expect(sprite!.origin).toEqual(PET_ORIGIN);
        }
      }
    }
  });

  it('every idle frame provides every anchor; every frame provides the face and what its props and the cane need', () => {
    const anchorsOf = (frame: (typeof ALL_ANIMATIONS)[number]['frames'][number]) =>
      new Set(frame.body.flatMap((p) => Object.keys(LIBRARY.get(p.id)!.anchors)));
    for (const frame of ALL_ANIMATIONS.find((a) => a.name === 'pose.idle')!.frames) {
      expect([...anchorsOf(frame)].sort()).toEqual([...ANCHOR_NAMES].sort());
    }
    // Other poses may leave limbs out (in bed they are under the blanket). A frame with no body
    // parts (the egg, the hatching, the grave and ghost) draws only props, on the pet origin or the ground.
    for (const anim of ALL_ANIMATIONS) {
      for (const frame of anim.frames) {
        if (frame.body.length === 0) {
          expect(frame.props?.length, anim.name).toBeGreaterThan(0);
          for (const p of frame.props!) expect(['origin', 'ground'], `${anim.name} ${p.id}`).toContain(p.anchor);
          continue;
        }
        const provided = anchorsOf(frame);
        for (const a of ['headTop', 'eyes', 'mouth', 'cheeks']) expect(provided.has(a), `${anim.name} ${a}`).toBe(true);
        if (!provided.has('handR')) expect(frame.hides ?? [], `${anim.name} hides the cane`).toContain('cane');
        for (const p of frame.props ?? []) {
          if (p.anchor !== 'origin' && p.anchor !== 'ground')
            expect(provided.has(p.anchor), `${anim.name} ${p.id}`).toBe(true);
        }
      }
    }
  });
});

import { describe, expect, it } from 'vitest';
import type { PoseFrame } from '../../src/render/animation';
import { shownStatuses } from '../../src/render/appearance';
import type { Appearance } from '../../src/render/appearance';
import { composeAppearance, petParts } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../src/render/constants';
import { sceneryCommands } from '../../src/render/scenery';
import type { Scenery } from '../../src/render/scenery';
import { ANCHOR_NAMES } from '../../src/render/sprite';
import { ALL_ANIMATIONS, ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { PARK, WALK_POSE } from '../../src/render/sprites/walk';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';

// 5e: the side view (7.1), the walk and the park (5.6). The eye, mouth and sulk rules over every
// type, look and status are checked with the other poses in compose.test.ts.

const ALL: Appearance['statuses'] = {
  depressed: true,
  happy: true,
  blush: true,
  fit: true,
  dirty: true,
  tired: true,
  wired: false,
  ill: null,
};

function look(overrides: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'adult',
    hair: null,
    mustache: false,
    cane: false,
    statuses: {
      depressed: false,
      happy: false,
      blush: false,
      fit: false,
      dirty: false,
      tired: false,
      wired: false,
      ill: null,
    },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: 0,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
    ...overrides,
  };
}

const pixels = (c: DrawCommand) =>
  c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [[c.x + x, c.y + y] as const])));
const draw = (a: Appearance, f: PoseFrame, shift?: readonly [number, number]) =>
  composeAppearance(a, f, LIBRARY, PET_SCREEN_ORIGIN, shift ? { shift } : {});
const lowest = (cmds: DrawCommand[], name: string) =>
  Math.max(...pixels(cmds.find((c) => c.sprite.name === name)!).map(([, y]) => y));

describe('the side view (7.1)', () => {
  const sideFrames = ALL_ANIMATIONS.flatMap((a) =>
    a.frames.filter((f) => f.view === 'side').map((f) => [a.name, f] as const),
  );

  it('every side frame provides all 8 anchors', () => {
    expect(sideFrames.length).toBeGreaterThan(0);
    for (const [name, frame] of sideFrames) {
      const provided = new Set(
        frame.body.filter((p) => !p.prop).flatMap((p) => Object.keys(LIBRARY.get(p.id)!.anchors)),
      );
      expect([...provided].sort(), name).toEqual([...ANCHOR_NAMES].sort());
    }
  });

  it('every face part, trait, status and haircut has a side version', () => {
    const asked = new Set<string>();
    for (const petType of PET_TYPES) {
      for (const hair of HAIR_STYLES) {
        for (const statuses of [ALL, { ...ALL, happy: false }]) {
          for (const [name, frame] of sideFrames) {
            // The farewell shows no status (8.2), so never the fit arms.
            const shown = name === 'pose.farewell' ? shownStatuses('departed', statuses) : statuses;
            const a = look({ petType, hair, mustache: true, cane: true, statuses: shown });
            for (const r of petParts(a, frame)) if (!r.prop) asked.add(r.ids[0]!);
          }
        }
      }
    }
    // The fit body is only the arms (7.2): the trunk and legs fall back, as in front view.
    const missing = [...asked].filter((id) => !LIBRARY.has(id) && !/^gnocchi\.side\.(trunk|legs)/.test(id));
    expect(missing).toEqual([]);
    for (const hair of HAIR_STYLES) expect(asked.has(`trait.hair.${hair}.side`), hair).toBe(true);
    expect([...asked].filter((id) => id.endsWith('.side'))).toEqual(
      expect.arrayContaining([
        'eyes.open.side',
        'eyes.closed.side',
        'trait.glasses.side',
        'trait.beret.side',
        'trait.cane.side',
      ]),
    );
  });

  it('faces right: the eye, mouth and cheek are on the front (right) half', () => {
    const cmds = draw(
      look({ petType: 'hyperphagic', statuses: { ...look().statuses, blush: true } }),
      WALK_POSE.frames[1]!,
    );
    const trunk = cmds.find((c) => c.sprite.name === 'gnocchi.side.trunk')!;
    const middle = trunk.x + 16;
    for (const name of ['eyes.open.side', 'mouth.neutral.side', 'cheeks.round.side']) {
      const xs = pixels(cmds.find((c) => c.sprite.name === name)!).map(([x]) => x);
      expect(Math.min(...xs), name).toBeGreaterThan(middle);
    }
  });
});

describe('the side mouths (7.1)', () => {
  const last = (row: string) => row.lastIndexOf('k');

  /** From the mouth's front end to the trunk's front edge (px), in every pose seen from the side. */
  function gaps(happy: boolean): number[] {
    const id = happy ? 'mouth.smile.side' : 'mouth.neutral.side';
    const out: number[] = [];
    for (const { frames } of ALL_ANIMATIONS)
      for (const frame of frames) {
        if (frame.view !== 'side') continue;
        // The trunk and the mouth as they are drawn, before the pose turns (bench press) or flips (walking left).
        const cmds = draw(look({ statuses: { ...look().statuses, happy } }), {
          ...frame,
          turn: undefined,
          flip: false,
        });
        const mouth = cmds.find((c) => c.sprite.name === id);
        const trunk = cmds.find((c) => c.sprite.name.startsWith('gnocchi.side.trunk'));
        if (!mouth || !trunk) continue;
        const edge = trunk.x + last(trunk.sprite.rows[mouth.y - trunk.y]!);
        out.push(edge - (mouth.x + last(mouth.sprite.rows[0]!)));
      }
    return out;
  }

  it("the smile's end joins the front edge, in every pose seen from the side", () => {
    const all = gaps(true);
    expect(all.length).toBeGreaterThan(10);
    expect(new Set(all)).toEqual(new Set([0]));
  });

  it('the normal mouth is whole, right beside the front edge, in every pose seen from the side', () => {
    const all = gaps(false);
    expect(all.length).toBeGreaterThan(10);
    expect(new Set(all)).toEqual(new Set([1]));
  });
});

describe('the walk (5.6)', () => {
  const frames = WALK_POSE.frames;
  const legs = (f: PoseFrame) => f.body[0]!.id;
  const bob = (f: PoseFrame) => f.body[1]!.offset?.[1] ?? 0;

  it('is drawn: 8 frames (4 s), in side view, in the park', () => {
    expect(ANIMATIONS.get('pose.walk')).toBe(WALK_POSE);
    expect(frames).toHaveLength(8);
    expect(frames.every((f) => f.view === 'side' && !f.offset && !f.turn)).toBe(true);
    expect(WALK_POSE.scenery).toBe('park');
    expect(SCENERIES.get('park')).toBe(PARK);
  });

  it('4 steps per 2 s, twice, with a 1 px bob on steps 1 and 3 and a blink on frame 5', () => {
    expect(frames.map(legs)).toEqual([1, 2, 3, 4, 1, 2, 3, 4].map((i) => `gnocchi.side.legs.walk.${i}`));
    expect(frames.map((f) => f.body[2]!.id)).toEqual(
      [1, 2, 3, 4, 1, 2, 3, 4].map((i) => `gnocchi.side.arms.walk.${i}`),
    );
    expect(frames.map(bob)).toEqual([1, 0, 1, 0, 1, 0, 1, 0]);
    expect(frames.map((f) => f.body[2]!.offset?.[1] ?? 0)).toEqual(frames.map(bob));
    expect(frames.map((f) => f.eyes)).toEqual(['open', 'open', 'open', 'open', 'open', 'closed', 'open', 'open']);
  });

  it('the cane goes along in the near hand, never below the feet, bob included', () => {
    for (const [i, f] of frames.entries()) {
      expect(f.hides ?? []).not.toContain('cane');
      const cmds = draw(look({ ageStage: 'old', cane: true, action: 'walk' }), f);
      expect(
        cmds.some((c) => c.sprite.name === 'trait.cane.side'),
        `frame ${i}`,
      ).toBe(true);
      expect(lowest(cmds, 'trait.cane.side'), `frame ${i}`).toBeLessThanOrEqual(lowest(cmds, legs(f)));
    }
  });
});

describe('the park (5.6)', () => {
  const only = (depth: 'back' | 'front', scrolling: boolean): Scenery => ({
    name: 'part',
    layers: PARK.layers.filter((l) => l.depth === depth && (l.pxPerFrame ?? 0) > 0 === scrolling),
  });
  /** One layer drawn on a blank screen, as a string per row. */
  const paint = (scenery: Scenery, depth: 'back' | 'front', elapsedMs: number) => {
    const grid = Array.from({ length: SCREEN_HEIGHT }, () => new Array<string>(SCREEN_WIDTH).fill('.'));
    for (const c of sceneryCommands(scenery, depth, elapsedMs, LIBRARY)) {
      for (const [x, y] of pixels(c as unknown as DrawCommand)) {
        if (x >= 0 && x < SCREEN_WIDTH && y >= 0 && y < SCREEN_HEIGHT) grid[y]![x] = c.sprite.rows[y - c.y]![x - c.x]!;
      }
    }
    return grid.map((r) => r.join(''));
  };

  it('has a still ground and two scrolling layers: behind at 4 px per frame, in front at 8, both looping every 320 px', () => {
    expect(PARK.layers.map((l) => [l.depth, l.pxPerFrame ?? 0, l.loopWidth ?? 0])).toEqual([
      ['back', 0, 0],
      ['back', 4, 320],
      ['front', 8, 320],
    ]);
    for (const layer of PARK.layers) {
      for (const item of layer.items) expect(LIBRARY.has(item.id), item.id).toBe(true);
    }
    // The ground fills the screen's width, under the pet's feet.
    const ground = LIBRARY.get(PARK.layers[0]!.items[0]!.id)!;
    expect(ground.width).toBe(SCREEN_WIDTH);
    expect(PARK.layers[0]!.items[0]!.y).toBeLessThan(PET_SCREEN_ORIGIN[1]);
  });

  it('scrolls seamlessly: each frame, every pixel moves left by its layer’s step, all around the loop', () => {
    for (const [depth, step] of [
      ['back', 4],
      ['front', 8],
    ] as const) {
      const layer = only(depth, true);
      const loopFrames = 320 / step;
      let before = paint(layer, depth, 0);
      for (let k = 1; k <= loopFrames; k++) {
        const after = paint(layer, depth, k * FRAME_MS);
        for (let y = 0; y < SCREEN_HEIGHT; y++) {
          expect(after[y]!.slice(0, SCREEN_WIDTH - step), `${depth} frame ${k} row ${y}`).toBe(before[y]!.slice(step));
        }
        before = after;
      }
      // A whole loop later, it is back where it started.
      expect(paint(layer, depth, loopFrames * FRAME_MS)).toEqual(paint(layer, depth, 0));
    }
  });

  it('the front layer stays below the feet, never over the pet', () => {
    const front = PARK.layers.filter((l) => l.depth === 'front').flatMap((l) => l.items);
    const top = Math.min(...front.map((i) => i.y));
    for (const f of WALK_POSE.frames) {
      const cmds = draw(look({ ageStage: 'old', cane: true, hair: 'sideSweep', statuses: ALL, action: 'walk' }), f);
      const petBottom = Math.max(...cmds.flatMap((c) => pixels(c).map(([, y]) => y)));
      expect(petBottom).toBeLessThan(top);
    }
  });
});

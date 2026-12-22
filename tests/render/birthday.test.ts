import { describe, expect, it } from 'vitest';
import type { PoseFrame } from '../../src/render/animation';
import { BIRTHDAY_STATUSES, NO_VISUAL_STATUS } from '../../src/render/appearance';
import type { Appearance } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN, SCREEN_HEIGHT } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import {
  BALLOON_RISE,
  BIRTHDAY_PET_OFFSET,
  BIRTHDAY_POSE,
  CANDLES_BLOWN,
  CANDLES_LIT_1,
  CANDLES_LIT_2,
  CANDLES_OUT,
} from '../../src/render/sprites/birthday';
import { PET_TYPES } from '../../src/sim';

// The birthday cake (spec 8.5). The sprite ids are checked in completeness.test.ts, the scene in
// tests/ui/scene.test.ts.

function cake(overrides: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'young',
    hair: null,
    mustache: false,
    cane: false,
    statuses: BIRTHDAY_STATUSES,
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
    ...overrides,
  };
}

const frames = BIRTHDAY_POSE.frames;
const propIds = (f: PoseFrame) => (f.props ?? []).map((p) => p.id);
const candlesOf = (f: PoseFrame) => propIds(f).find((id) => id.startsWith('prop.birthday.candles.'));
const smokeOf = (f: PoseFrame) => propIds(f).find((id) => id.startsWith('prop.birthday.smoke.')) ?? null;

/** The screen pixels a command draws, as "x,y". */
function pixels(c: DrawCommand): string[] {
  return c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));
}

describe('the birthday cake pose (8.5)', () => {
  it('is in the game, 11 frames (5.5 s), in front view, the pet 4 px up behind the table, never with the cane', () => {
    expect(ANIMATIONS.get('pose.birthday')).toBe(BIRTHDAY_POSE);
    expect(frames.length * FRAME_MS).toBe(5500);
    for (const f of frames) {
      expect(f.view ?? 'front').toBe('front');
      expect(f.turn).toBeUndefined();
      expect(f.flip).toBeUndefined();
      expect(f.offset).toEqual(BIRTHDAY_PET_OFFSET);
      expect(f.hides).toContain('cane');
    }
    expect(BIRTHDAY_PET_OFFSET).toEqual([0, -4]);
  });

  it('the candles flicker, the pet breathes in with its mouth wide open, blows, and the flames go out in smoke', () => {
    expect(frames.map(candlesOf)).toEqual([
      ...Array(3).fill([CANDLES_LIT_1.name, CANDLES_LIT_2.name]).flat(),
      CANDLES_BLOWN.name,
      ...Array(4).fill(CANDLES_OUT.name),
    ]);
    expect(frames.map(smokeOf)).toEqual([
      ...Array(7).fill(null),
      'prop.birthday.smoke.1',
      'prop.birthday.smoke.2',
      'prop.birthday.smoke.3',
      null,
    ]);
    const trunkDy = (f: PoseFrame) => f.body.find((b) => b.id === 'gnocchi.trunk')!.offset?.[1] ?? 0;
    expect(frames.map(trunkDy)).toEqual([0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1]);
    const closed = [2, 5, 6, 7];
    expect(frames.map((f) => f.eyes)).toEqual(frames.map((_, i) => (closed.includes(i) ? 'closed' : 'open')));
    expect(frames.map((f) => f.mouth ?? null)).toEqual([
      ...Array(5).fill(null),
      'open', // the eating animation's mouth (5.3)
      'blow',
      'blow',
      ...Array(3).fill(null),
    ]);
  });

  it('the table and the cake stand on the ground, in front of the pet; the balloons behind it', () => {
    for (const f of frames) {
      for (const p of f.props ?? []) {
        expect(p.anchor, p.id).toBe('ground');
        expect(p.layer, p.id).toBe(p.id.startsWith('prop.birthday.balloon.') ? 'propBack' : 'propFront');
      }
      expect(propIds(f)).toContain('prop.birthday.cake');
    }
  });

  it('the balloons bob in place while the candles burn, then float away, faster and faster, off the screen by the end', () => {
    expect(BALLOON_RISE.length).toBe(frames.length);
    const blownOut = frames.findIndex((f) => candlesOf(f) === CANDLES_OUT.name);
    expect(BALLOON_RISE.slice(0, blownOut)).toEqual(Array(blownOut).fill(0));
    for (let i = blownOut; i < BALLOON_RISE.length; i++) {
      // Each step up is bigger than the one before.
      expect(BALLOON_RISE[i]! - BALLOON_RISE[i - 1]!).toBeLessThan(BALLOON_RISE[i - 1]! - BALLOON_RISE[i - 2]!);
    }
    const a = cake();
    const balloons = (i: number) =>
      composeAppearance(a, frames[i]!, LIBRARY, [...PET_SCREEN_ORIGIN]).filter((c) =>
        c.sprite.name.startsWith('prop.birthday.balloon.'),
      );
    // Bobbing: each balloon moves 1 px up or down from one frame to the next.
    for (let i = 1; i < blownOut; i++) {
      const before = balloons(i - 1);
      for (const [k, c] of balloons(i).entries()) expect(Math.abs(c.y - before[k]!.y)).toBe(1);
    }
    const rows = (i: number) =>
      balloons(i)
        .flatMap(pixels)
        .map((p) => Number(p.split(',')[1]));
    expect(Math.min(...rows(0))).toBeGreaterThan(0); // all on the screen at first
    expect(Math.max(...rows(frames.length - 1))).toBeLessThan(0); // all gone at the end
  });

  it('the table is nearer than the pet: it reaches below the pet’s ground line, and stays on the screen', () => {
    const cmds = composeAppearance(cake(), frames[0]!, LIBRARY, [...PET_SCREEN_ORIGIN]);
    const rows = cmds
      .filter((c) => c.sprite.name === 'prop.birthday.table')
      .flatMap(pixels)
      .map((p) => Number(p.split(',')[1]));
    expect(Math.min(...rows)).toBeGreaterThan(PET_SCREEN_ORIGIN[1]);
    expect(Math.max(...rows)).toBeLessThan(SCREEN_HEIGHT);
  });

  it('nothing in front of the pet covers its eyes or its mouth, over every type, young and adult', () => {
    const looks: Partial<Appearance>[] = [
      { ageStage: 'young' },
      { ageStage: 'adult', hair: 'sideSweep', mustache: true },
      { ageStage: 'adult', hair: 'sidePonytail', mustache: false },
    ];
    for (const petType of PET_TYPES) {
      for (const lookOverrides of looks) {
        const a = cake({ petType, ...lookOverrides });
        frames.forEach((f, i) => {
          const cmds = composeAppearance(a, f, LIBRARY, [...PET_SCREEN_ORIGIN]);
          const front = new Set(cmds.filter((c) => c.layer === 'propFront').flatMap(pixels));
          for (const face of cmds.filter((c) => c.layer === 'eyes' || c.layer === 'mouth')) {
            for (const p of pixels(face))
              expect(front.has(p), `${petType} frame ${i} ${face.sprite.name} ${p}`).toBe(false);
          }
        });
      }
    }
  });

  it('it shows only the smile and the blush', () => {
    expect(BIRTHDAY_STATUSES).toEqual({ ...NO_VISUAL_STATUS, happy: true, blush: true });
    const cmds = composeAppearance(cake(), frames[0]!, LIBRARY, [...PET_SCREEN_ORIGIN]);
    const names = cmds.map((c) => c.sprite.name);
    expect(names).toContain('mouth.smile');
    expect(names).toContain('cheeks.blush');
    expect(cmds.filter((c) => c.layer === 'status')).toEqual([]);
  });
});

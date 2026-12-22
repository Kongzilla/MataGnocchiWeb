import { describe, expect, it } from 'vitest';
import { NO_VISUAL_STATUS, appearanceFromState, birthdayAppearance } from '../../src/render/appearance';
import type { Appearance } from '../../src/render/appearance';
import type { PoseFrame } from '../../src/render/animation';
import { composeAppearance, pickAnimation } from '../../src/render/compose';
import { FRAME_MS } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { cycleFrames, tripCycle } from '../../src/render/sprites/idleTrip';
import { SNEEZE_BED_POSE, SNEEZE_POSE } from '../../src/render/sprites/sneeze';
import { PET_TYPES } from '../../src/sim/types';
import { pet } from '../helpers';

// The sneeze (4.10, 7.1): a sneezing pet's idle and sleeping poses, one small sneeze every 10 s.

function look(o: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'adult',
    hair: 'sidePart',
    mustache: false,
    cane: false,
    statuses: NO_VISUAL_STATUS,
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: true,
    ...o,
  };
}
const IN_BED = { asleep: true, inBed: true };
const drawn = (a: Appearance, f: PoseFrame) => composeAppearance(a, f, LIBRARY, [80, 120]);
const played = (a: Appearance) => pickAnimation(a, ANIMATIONS).animation.name;
/** The frames where the pet sneezes: the eyes screwed shut. */
const sneezes = (frames: readonly PoseFrame[]) => frames.flatMap((f, i) => (f.eyes === 'squint' ? [i] : []));

describe('which pose a sneezing pet plays (7.1)', () => {
  it('comes from the game state, for a living pet only', () => {
    const s = { ...pet('regular', { age: 30 }), sneezing: { strikesAt: 1, seen: true } };
    expect(appearanceFromState(s).sneezing).toBe(true);
    expect(appearanceFromState({ ...s, sneezing: null }).sneezing).toBe(false);
    for (const phase of ['departed', 'dead'] as const)
      expect(appearanceFromState({ ...s, phase }).sneezing).toBe(false);
  });

  it('free, it keeps wandering (it sneezes at its stops); depressed, it stays put and sneezes; in bed too; busy, it keeps its pose', () => {
    expect(played(look({ sneezing: false }))).toBe('pose.idle.trip');
    expect(played(look())).toBe('pose.idle.trip');
    expect(played(look({ statuses: { ...NO_VISUAL_STATUS, depressed: true } }))).toBe('pose.idle.sneeze');
    expect(played(look(IN_BED))).toBe('pose.sleep.sneeze');
    expect(played(look({ action: 'reading', actionStartedAt: 0 }))).toBe('pose.reading');
    expect(played(look({ action: 'powerNap', actionStartedAt: 0, asleep: true }))).toBe('pose.powerNap');
  });

  it('blowing out its candles, it is not sneezing (8.5)', () => {
    expect(birthdayAppearance(look()).sneezing).toBe(false);
  });
});

describe.each([
  { pose: SNEEZE_POSE, a: look() },
  { pose: SNEEZE_BED_POSE, a: look(IN_BED) },
])('$pose.name', ({ pose, a }) => {
  it('one sneeze every 10 s, the first within 2 s, a breath then the sneeze: 1 s in all', () => {
    expect(pose.frames.length * FRAME_MS).toBe(10_000);
    const [at, ...more] = sneezes(pose.frames);
    expect(more).toEqual([]);
    expect((at! + 1) * FRAME_MS).toBeLessThanOrEqual(2000);
    const open = pose.frames.flatMap((f, i) => (f.mouth === 'open' ? [i] : []));
    expect(open).toEqual([at! - 1]);
  });

  it('screws the eyes shut, asleep too, and the pet barely moves: 2 px at most', () => {
    const at = sneezes(pose.frames)[0]!;
    const eyes = (f: PoseFrame) => drawn(a, f).find((c) => c.layer === 'eyes')!.sprite.name;
    expect(eyes(pose.frames[at]!)).toBe('eyes.squint');
    expect(eyes(pose.frames[at - 1]!)).toBe('eyes.closed');
    const trunk = (f: PoseFrame) => drawn(a, f).find((c) => c.sprite.name === 'gnocchi.trunk')!;
    const ys = pose.frames.map((f) => trunk(f).y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThanOrEqual(2);
    expect(new Set(pose.frames.map((f) => trunk(f).x)).size).toBe(1);
  });
});

describe('a sneezing pet on its idle trips', () => {
  const cycles = Array.from({ length: 200 }, (_, loop) => tripCycle(7919, loop));

  it('sneezes once at each stop, facing the player, right after it stops; the rest of the trip is the same', () => {
    for (const c of cycles) {
      const plain = cycleFrames(c);
      const sneezy = cycleFrames(c, true);
      const stops = [0, c.waitFrames + c.steps]; // the wait in the middle, the stay at the far end
      const changed = sneezy.flatMap((f, i) =>
        f === plain[i] || JSON.stringify(f) === JSON.stringify(plain[i]) ? [] : [i],
      );
      expect(changed).toEqual(stops.flatMap((s) => [s + 1, s + 2]));
      for (const s of stops) {
        const [breath, sneeze] = [sneezy[s + 1]!, sneezy[s + 2]!];
        expect([breath.eyes, breath.mouth, sneeze.eyes]).toEqual(['closed', 'open', 'squint']);
        for (const f of [breath, sneeze]) {
          expect(f.view ?? 'front').toBe('front');
          expect(f.flip).toBeFalsy();
          expect(f.offset?.[0] ?? 0).toBe(plain[s]!.offset?.[0] ?? 0);
        }
      }
    }
  });

  it('the first sneeze within 2 s, then about every 10 s: never less than 3 s apart', () => {
    const frames = cycles.flatMap((c) => cycleFrames(c, true));
    const at = sneezes(frames);
    expect((at[0]! + 1) * FRAME_MS).toBeLessThanOrEqual(2000);
    const gaps = at.slice(1).map((n, k) => (n - at[k]!) * FRAME_MS);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(3000);
    const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length;
    expect(mean).toBeGreaterThan(6000);
    expect(mean).toBeLessThan(12_000);
  });
});

describe('the sneeze itself', () => {
  const i = sneezes(SNEEZE_POSE.frames)[0]!;
  const drops = (f: PoseFrame) => (f.props ?? []).filter((p) => p.id === 'prop.sneeze.drops');

  it('a few tiny drops for that one frame, clear of the eyes and the mouth of every type', () => {
    expect(SNEEZE_POSE.frames.flatMap((f, n) => (drops(f).length > 0 ? [n] : []))).toEqual([i]);
    for (const petType of PET_TYPES) {
      const cmds = drawn(look({ petType }), SNEEZE_POSE.frames[i]!);
      const lit = (n: (c: (typeof cmds)[number]) => boolean) =>
        cmds
          .filter(n)
          .flatMap((c) =>
            c.sprite.rows.flatMap((row, y) =>
              [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])),
            ),
          );
      const wet = new Set(lit((c) => c.sprite.name === 'prop.sneeze.drops'));
      expect(wet.size, petType).toBeGreaterThan(0);
      expect(
        lit((c) => c.layer === 'eyes' || c.layer === 'mouth').filter((p) => wet.has(p)),
        petType,
      ).toEqual([]);
    }
  });

  it("the old pet's cane doesn't sink into the ground", () => {
    for (const f of SNEEZE_POSE.frames) {
      const cane = drawn(look({ cane: true, ageStage: 'old' }), f).find((c) => c.sprite.name === 'trait.cane')!;
      expect(cane.y + cane.sprite.height - 1).toBeLessThanOrEqual(120);
    }
  });

  it('asleep, the Zzz is gone while it sneezes', () => {
    const at = sneezes(SNEEZE_BED_POSE.frames)[0]!;
    const zzz = (f: PoseFrame) => (f.props ?? []).some((p) => p.id.startsWith('prop.zzz'));
    expect([zzz(SNEEZE_BED_POSE.frames[at - 1]!), zzz(SNEEZE_BED_POSE.frames[at]!)]).toEqual([false, false]);
    expect(SNEEZE_BED_POSE.frames.some(zzz)).toBe(true);
  });
});

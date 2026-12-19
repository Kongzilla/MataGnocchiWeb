import { describe, expect, it } from 'vitest';
import type { PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { NO_VISUAL_STATUS } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { VITAMINS_POSE } from '../../src/render/sprites/vitamins';
import { VITAMINS } from '../../src/sim/constants';

// Milestone 9, part 1: vitamins (5.7). The eye,
// mouth and sulk rules over every type, look and status are checked with the other poses in
// compose.test.ts, the size and the colors of the props in sprites.test.ts.

/** An old pet with everything a pose may have to put aside. */
const OLD: Appearance = {
  phase: 'alive',
  petType: 'regular',
  recolor: null,
  ageStage: 'old',
  hair: 'crew',
  mustache: true,
  cane: true,
  statuses: NO_VISUAL_STATUS,
  asleep: false,
  inBed: false,
  action: null,
  actionStartedAt: 0,
  art: 0,
  shaking: false,
};
const draw = (f: PoseFrame, shift?: readonly [number, number]) =>
  composeAppearance(OLD, f, LIBRARY, PET_SCREEN_ORIGIN, shift ? { shift } : {});
const has = (cmds: DrawCommand[], name: string) => cmds.some((c) => c.sprite.name.startsWith(name));

/** The pet and what it holds move by 1 px in the head shake; what stands on the ground doesn't. */
function expectOnlyThePetShakes(frames: readonly PoseFrame[]) {
  for (const f of frames) {
    const still = draw(f);
    const shaken = draw(f, [1, 0]);
    const moved = (id: string) =>
      shaken.find((c) => c.sprite.name === id)!.x - still.find((c) => c.sprite.name === id)!.x;
    expect(moved('gnocchi.trunk')).toBe(1);
    for (const p of f.props ?? []) expect(moved(p.id), p.id).toBe(p.anchor === 'ground' ? 0 : 1);
    for (const b of f.body.filter((part) => part.prop)) expect(moved(b.id), b.id).toBe(1);
  }
}

describe('vitamins (5.7)', () => {
  const { frames } = VITAMINS_POSE;

  it('last exactly the action, and the cane stays in the other hand', () => {
    expect(ANIMATIONS.get('pose.vitamins')).toBe(VITAMINS_POSE);
    expect(frames.length * FRAME_MS).toBe(VITAMINS.durationMs);
    expect(VITAMINS_POSE.timedToAction).toBe(true);
    for (const f of frames) expect(has(draw(f), 'trait.cane')).toBe(true);
  });

  it('the pill goes up, falls into the open mouth and is gone; then the sparkles', () => {
    const pills = frames.map((f) => draw(f).find((c) => c.sprite.name.startsWith('prop.vitamins.pill')));
    expect(pills.map((p) => p !== undefined)).toEqual([true, true, true, true, true, true, false, false, false, false]);
    const heights = pills.slice(0, 6).map((p) => p!.y);
    expect(Math.min(...heights)).toBe(heights[3]); // the top of the toss
    expect(heights[5]!).toBeGreaterThan(heights[4]!);
    expect(frames.map((f) => f.mouth === 'open')).toEqual(frames.map((_, i) => i === 4 || i === 5));
    expect(frames.map((f) => has(draw(f), 'prop.vitamins.sparkles'))).toEqual(frames.map((_, i) => i >= 7));
  });

  it('the pill moves with the pet in the head shake', () => {
    expectOnlyThePetShakes(frames);
  });
});

import { describe, expect, it } from 'vitest';
import type { PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { NO_VISUAL_STATUS } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { HOSPITAL_POSE } from '../../src/render/sprites/hospital';
import { VITAMINS_POSE } from '../../src/render/sprites/vitamins';
import { VITAMINS } from '../../src/sim/constants';

// Milestone 9, part 1: vitamins and the hospital (5.7). The eye,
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
const named = (cmds: DrawCommand[], name: string) => cmds.find((c) => c.sprite.name.startsWith(name))!;
const has = (cmds: DrawCommand[], name: string) => cmds.some((c) => c.sprite.name.startsWith(name));
const pixels = (c: DrawCommand) =>
  c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));
const bottom = (c: DrawCommand) => Math.max(...pixels(c).map((p) => Number(p.split(',')[1])));
const top = (c: DrawCommand) => Math.min(...pixels(c).map((p) => Number(p.split(',')[1])));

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

describe('the hospital (5.7)', () => {
  const { frames } = HOSPITAL_POSE;

  it('is an 8 s loop in bed, the cane put aside, only the pet moving in the head shake', () => {
    expect(ANIMATIONS.get('pose.hospital')).toBe(HOSPITAL_POSE);
    expect(frames.length * FRAME_MS).toBe(8000);
    for (const f of frames) {
      expect(f.turn).toBe('cw');
      expect(has(draw(f), 'trait.cane')).toBe(false);
    }
    expectOnlyThePetShakes(frames);
  });

  it('the bag hangs next to its pole, and its tube goes down behind the pet, under the blanket', () => {
    for (const f of frames) {
      const cmds = draw(f);
      const drip = named(cmds, 'prop.hospital.drip');
      const pole = cmds.find((c) => c.sprite.name === 'prop.hospital.pole')!;
      const poleRight = pole.x + pole.sprite.rows[20]!.search(/\.*$/);
      expect(drip.x - poleRight).toBeGreaterThanOrEqual(1);
      expect(drip.x - poleRight).toBeLessThanOrEqual(2);
      expect(cmds.indexOf(drip)).toBeLessThan(cmds.indexOf(named(cmds, 'gnocchi.trunk')));
      // The end of the tube is hidden by the blanket: it never stops in the air.
      const blanket = new Set(pixels(named(cmds, 'prop.hospital.blanket')));
      const end = bottom(drip);
      expect(pixels(drip).filter((p) => p.endsWith(`,${end}`) && !blanket.has(p))).toEqual([]);
    }
  });

  it('the monitor’s wire leaves it on its left side, only goes down, and ends behind the pet', () => {
    for (const f of frames) {
      const cmds = draw(f);
      const wire = named(cmds, 'prop.hospital.wire');
      const monitor = cmds.find((c) => /^prop\.hospital\.monitor\.\d/.test(c.sprite.name))!;
      const trunk = named(cmds, 'gnocchi.trunk');
      expect(cmds.indexOf(wire)).toBeLessThan(cmds.indexOf(trunk));
      const points = pixels(wire).map((p) => p.split(',').map(Number) as [number, number]);
      const right = Math.max(...points.map(([x]) => x));
      const start = points.filter(([x]) => x === right);
      expect(right).toBe(monitor.x);
      expect(Math.min(...start.map(([, y]) => y))).toBe(top(wire)); // nothing above where it starts
      expect(Math.min(...points.map(([x]) => x))).toBeLessThan(trunk.x + trunk.sprite.width);
    }
  });
});

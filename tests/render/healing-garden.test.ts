import { describe, expect, it } from 'vitest';
import type { PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { NO_VISUAL_STATUS } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { GARDEN, GARDENING_POSE } from '../../src/render/sprites/gardening';
import { HOSPITAL_POSE } from '../../src/render/sprites/hospital';
import { MEDITATION_POSE } from '../../src/render/sprites/meditation';
import { VITAMINS_POSE } from '../../src/render/sprites/vitamins';
import { VITAMINS } from '../../src/sim/constants';

// Milestone 9, part 1: vitamins and the hospital (5.7), gardening and meditation (5.6). The eye,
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
  fame: 0,
  shaking: false,
  sneezing: false,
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

describe('gardening (5.6)', () => {
  const { frames } = GARDENING_POSE;
  const PLACE = 8;
  const places = Array.from({ length: 6 }, (_, i) => frames.slice(i * PLACE, (i + 1) * PLACE));

  it('works at six places in turn, 4 s each, in a garden that stands still', () => {
    expect(ANIMATIONS.get('pose.gardening')).toBe(GARDENING_POSE);
    expect(frames.length * FRAME_MS).toBe(24_000);
    expect(GARDENING_POSE.scenery).toBe('garden');
    expect(SCENERIES.get('garden')).toBe(GARDEN);
    for (const layer of GARDEN.layers) expect(layer.pxPerFrame ?? 0).toBe(0);
    for (const place of places) expect(new Set(place.map((f) => String(f.offset))).size).toBe(1);
    expect(new Set(places.map((place) => String(place[0]!.offset))).size).toBe(6);
  });

  it('waters three of them and digs in the other three', () => {
    const uses = (place: PoseFrame[], tool: string) => place.every((f) => has(draw(f), tool));
    expect(places.map((p) => uses(p, 'prop.gardening.can'))).toEqual([true, false, true, false, true, false]);
    expect(places.map((p) => uses(p, 'prop.gardening.trowel'))).toEqual([false, true, false, true, false, true]);
  });

  it('holds the trowel by its handle, never by the blade', () => {
    const trowel = LIBRARY.get('prop.gardening.trowel')!;
    const handle = trowel.rows.flatMap((row, y) => (/[rR]/.test(row) ? [y] : []));
    const digs = frames.filter((f) => f.body.some((b) => b.id === trowel.name));
    expect(digs).toHaveLength(24);
    for (const f of digs) {
      const cmds = draw(f);
      const tool = cmds.find((c) => c.sprite.name === trowel.name)!;
      const arms = named(cmds, 'gnocchi.arms');
      expect(cmds.indexOf(arms)).toBeGreaterThan(cmds.indexOf(tool)); // the hand closes over it
      const side = tool.x > named(cmds, 'gnocchi.trunk').x + 16 ? 'handR' : 'handL';
      const hand = arms.sprite.anchors[side]!;
      expect(handle).toContain(arms.y + hand[1] - tool.y);
      expect(arms.x + hand[0]).toBeGreaterThanOrEqual(tool.x);
      expect(arms.x + hand[0]).toBeLessThan(tool.x + trowel.width);
    }
  });

  it('the water falls on the two big pots, in front of their leaves', () => {
    for (const [place, pot] of [
      [places[0]!, 'prop.gardening.pot.basil'],
      [places[2]!, 'prop.gardening.pot.flowers'],
    ] as const) {
      const pouring = place.map((f) => draw(f)).filter((cmds) => has(cmds, 'prop.gardening.drops'));
      expect(pouring).toHaveLength(6);
      for (const cmds of pouring) {
        const drops = named(cmds, 'prop.gardening.drops');
        const target = named(cmds, pot);
        expect(cmds.indexOf(drops)).toBeGreaterThan(cmds.indexOf(target));
        expect(drops.x).toBeGreaterThanOrEqual(target.x);
        expect(drops.x + drops.sprite.width).toBeLessThanOrEqual(target.x + target.sprite.width);
      }
    }
  });

  it('wears a straw hat instead of the béret and the headband, the cane put aside', () => {
    for (const f of frames) {
      expect(f.hides).toEqual(expect.arrayContaining(['cane', 'beret', 'headband']));
      expect(has(draw(f), 'trait.cane')).toBe(false);
      expect(has(draw(f), 'prop.gardening.hat')).toBe(true);
    }
  });

  it('the butterfly flutters all along, clear of the pet, and the pots and it stay still in the head shake', () => {
    for (const f of frames) {
      const cmds = draw(f);
      const butterfly = new Set(pixels(named(cmds, 'prop.arts.butterfly.orange')));
      const pet = cmds.filter((c) => !/^prop\.(arts|gardening\.(pot|drops|glints|soil))/.test(c.sprite.name));
      for (const c of pet)
        expect(
          pixels(c).filter((p) => butterfly.has(p)),
          c.sprite.name,
        ).toEqual([]);
    }
    expectOnlyThePetShakes(frames);
  });
});

describe('meditation (5.6)', () => {
  const { frames } = MEDITATION_POSE;
  const SEATED = -4;
  const lift = (f: PoseFrame) => SEATED - f.offset![1];

  it('is a 16 s loop, eyes closed, seated for 12 s and floating a few pixels for 4 s', () => {
    expect(ANIMATIONS.get('pose.meditation')).toBe(MEDITATION_POSE);
    expect(frames.length * FRAME_MS).toBe(16_000);
    expect(frames.every((f) => f.eyes === 'closed')).toBe(true);
    expect(frames.filter((f) => lift(f) === 0)).toHaveLength(24);
    expect(Math.max(...frames.map(lift))).toBe(3);
  });

  it('seated, the pet is perfectly still: nothing of it moves until it floats', () => {
    const pet = (f: PoseFrame) =>
      draw(f)
        .filter((c) => !c.sprite.name.startsWith('prop.'))
        .map((c) => [c.sprite.name, c.x, c.y]);
    const seated = frames.filter((f) => lift(f) === 0);
    for (const f of seated) expect(pet(f)).toEqual(pet(seated[0]!));
  });

  it('floats just high enough to see its crossed legs above the cushion, still attached', () => {
    for (const f of frames) {
      const cmds = draw(f);
      const body = bottom(named(cmds, 'gnocchi.trunk'));
      const cushion = top(named(cmds, 'prop.meditation.cushion'));
      if (lift(f) === 0) expect(body).toBe(cushion); // no gap: it sits on it
      if (lift(f) === 3) expect(cushion - body).toBe(3);
      expect(top(named(cmds, 'gnocchi.legs.crossed'))).toBeLessThanOrEqual(body + 1);
    }
  });

  it('the halo is at most five dots, and only shows while it floats', () => {
    for (const f of frames) {
      const halo = draw(f).find((c) => c.sprite.name.startsWith('prop.meditation.halo'));
      expect(halo !== undefined).toBe(lift(f) > 0);
      if (halo) expect(pixels(halo)).toHaveLength(lift(f) === 3 ? 5 : 3);
    }
  });

  it('a small bonsai and a pile of books stand behind the pet: well under its height, never touching it', () => {
    for (const f of frames) {
      const cmds = draw(f);
      const trunk = named(cmds, 'gnocchi.trunk');
      const books = named(cmds, 'prop.meditation.books');
      const incense = named(cmds, 'prop.meditation.incense');
      const bonsai = named(cmds, 'prop.meditation.bonsai');
      // The books lie between the incense and the pet, the bonsai on the other side.
      expect(books.x).toBeGreaterThan(incense.x + incense.sprite.width);
      expect(books.x + books.sprite.width).toBeLessThan(trunk.x);
      expect(bonsai.x).toBeGreaterThan(trunk.x);
      const pet = new Set(cmds.filter((c) => !c.sprite.name.startsWith('prop.')).flatMap(pixels));
      for (const c of [books, bonsai]) {
        expect(c.sprite.height).toBeLessThanOrEqual(16);
        expect(cmds.indexOf(c)).toBeLessThan(cmds.indexOf(named(cmds, 'prop.meditation.cushion')));
        expect(pixels(c).filter((p) => pet.has(p))).toEqual([]);
      }
    }
  });

  it('the books are small old leather ones, piled untidily: no bright cover, the middle one sticks out', () => {
    const { rows, width, height } = named(draw(frames[0]!), 'prop.meditation.books').sprite;
    expect(width).toBeLessThanOrEqual(14);
    expect(height).toBeLessThanOrEqual(8);
    expect([...new Set(rows.join(''))].filter((c) => !'.kRnNyeg'.includes(c))).toEqual([]);
    const right = (row: string) => row.trimEnd().replace(/\.+$/, '').length;
    expect(right(rows.at(-4)!)).toBeGreaterThan(right(rows.at(-1)!) + 2);
  });

  it('puts the cane aside, and the cushion, the mat, the incense and the candle stay still in the head shake', () => {
    for (const f of frames) expect(has(draw(f), 'trait.cane')).toBe(false);
    expectOnlyThePetShakes(frames);
  });
});

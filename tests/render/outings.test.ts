import { describe, expect, it } from 'vitest';
import type { PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { NO_VISUAL_STATUS } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN, SCREEN_HEIGHT, SCREEN_LIGHTS, SCREEN_WIDTH } from '../../src/render/constants';
import { litEdges } from '../../src/render/light';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { BARBERSHOP, BARBER_POSE } from '../../src/render/sprites/barber';
import { CINEMA, CINEMA_LIT, CINEMA_POSE, CINEMA_ROOM } from '../../src/render/sprites/cinema';
import { SPA_POSE, SPA_SCENERIES } from '../../src/render/sprites/spa';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';

// Milestone 9, part 2: the outings (5.9). The eye, mouth and sulk rules over every type, look and status
// are checked with the other poses in compose.test.ts, the size and the colors of the props in
// sprites.test.ts.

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
const draw = (f: PoseFrame, look: Partial<Appearance> = {}, shift: readonly [number, number] = [0, 0]) =>
  composeAppearance({ ...OLD, ...look }, f, LIBRARY, PET_SCREEN_ORIGIN, { shift });
const has = (cmds: DrawCommand[], name: string) => cmds.some((c) => c.sprite.name.startsWith(name));
const pixels = (c: DrawCommand) =>
  c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));

/** The pet and what it holds or wears move by 1 px in the head shake; what stands on the ground doesn't. */
function expectOnlyThePetShakes(frames: readonly PoseFrame[]) {
  for (const f of frames) {
    const still = draw(f);
    const shaken = draw(f, {}, [1, 0]);
    expect(shaken.map((c) => c.sprite.name)).toEqual(still.map((c) => c.sprite.name));
    const onGround = new Set((f.props ?? []).filter((p) => p.anchor === 'ground').map((p) => p.id));
    still.forEach((c, i) => {
      expect(shaken[i]!.x - c.x, c.sprite.name).toBe(onGround.has(c.sprite.name) ? 0 : 1);
    });
  }
}

describe('cinema (5.9)', () => {
  const { frames } = CINEMA_POSE;

  it('12 s in the dark room, the cane put aside', () => {
    expect(ANIMATIONS.get('pose.cinema')).toBe(CINEMA_POSE);
    expect(SCENERIES.get(CINEMA_POSE.scenery!)).toBe(CINEMA);
    expect(frames.length * FRAME_MS).toBe(12_000);
    for (const f of frames) {
      expect(f.light).toBeDefined();
      expect(has(draw(f), 'trait.cane')).toBe(false);
    }
  });

  it('popcorn first, then the soda; a bite opens the mouth', () => {
    const held = frames.map((f) => f.body.find((b) => b.prop)!.id);
    const soda = held.indexOf('prop.cinema.soda');
    expect(held.slice(0, soda).every((id) => id.startsWith('prop.cinema.popcorn'))).toBe(true);
    expect(held.slice(soda).every((id) => id === 'prop.cinema.soda')).toBe(true);
    const bites = frames.slice(0, soda).filter((f) => f.body.at(-1)!.id === 'gnocchi.arms.raise');
    expect(bites.length).toBeGreaterThan(0);
    for (const f of bites) expect(f.mouth).toBe('open');
  });

  it('the light and the face follow the film: calm, sad under blue, laughing under yellow', () => {
    const brows = (f: PoseFrame) => f.props?.some((p) => p.id === 'status.sulk.brows') ?? false;
    for (const f of frames) {
      expect(brows(f)).toBe(f.light === 'blue');
      expect(f.eyes === 'squint' && f.mouth === 'open').toBe(f.light === 'warm');
    }
    // Every screen light but the influencer's ring light.
    expect(new Set(frames.map((f) => f.light))).toEqual(
      new Set(Object.keys(SCREEN_LIGHTS).filter((l) => l !== 'ring')),
    );
    // Calm: no light lasts less than a second.
    const runs: number[] = [];
    frames.forEach((f, i) => {
      if (i > 0 && frames[i - 1]!.light === f.light) runs[runs.length - 1]!++;
      else runs.push(1);
    });
    expect(Math.min(...runs)).toBeGreaterThanOrEqual(2);
  });

  it('each row of seats is darker than the one in front of it, its lit edges too', () => {
    const keys = (from: number, to: number) => new Set(CINEMA_ROOM.rows.slice(from, to).join(''));
    const [last, second, front] = [keys(36, 50), keys(60, 74), keys(90, 116)];
    expect([last.has('D'), last.has('d'), last.has('R')]).toEqual([true, false, false]);
    expect([second.has('d'), second.has('R')]).toEqual([true, false]);
    expect(front.has('R')).toBe(true);
    expect([CINEMA_LIT.width, CINEMA_LIT.height]).toEqual([SCREEN_WIDTH, SCREEN_HEIGHT]);
    const first = (key: string) => CINEMA_LIT.rows.findIndex((r) => r.includes(key));
    expect(first('G')).toBeLessThan(first('g'));
    expect(first('g')).toBeLessThan(first('w'));
  });

  it('the lit edges never cover the face, for every haircut and type', () => {
    const covered: string[] = [];
    for (const f of [frames[0]!, frames[9]!, frames[15]!, frames[20]!]) {
      for (const hair of HAIR_STYLES) {
        for (const petType of PET_TYPES) {
          const cmds = draw(f, { hair, petType });
          const lit = litEdges(cmds, CINEMA_LIT, f.light!);
          for (const c of cmds.filter((x) => x.layer === 'eyes' || x.layer === 'mouth')) {
            for (const p of pixels(c)) {
              const [x, y] = p.split(',').map(Number) as [number, number];
              if (lit.rows[y]![x] !== '.') covered.push(`${hair} ${petType} ${c.sprite.name} ${p}`);
            }
          }
        }
      }
    }
    expect(covered.slice(0, 5)).toEqual([]);
  });

  it('the popcorn, the soda and the tear move with the pet in the head shake', () => {
    expectOnlyThePetShakes(frames);
  });
});

describe('barber (5.9)', () => {
  const { frames } = BARBER_POSE;

  it('10 s in the shop: the cut, hair flying, then the hair dryer with the eyes screwed shut', () => {
    expect(ANIMATIONS.get('pose.barber')).toBe(BARBER_POSE);
    expect(SCENERIES.get(BARBER_POSE.scenery!)).toBe(BARBERSHOP);
    expect(frames.length * FRAME_MS).toBe(10_000);
    const drying = frames.map((f) => has(draw(f), 'prop.barber.dryer'));
    const from = drying.indexOf(true);
    expect(drying).toEqual(frames.map((_, i) => i >= from));
    frames.forEach((f, i) => {
      expect(has(draw(f), 'prop.barber.scissors')).toBe(i < from);
      expect(has(draw(f), 'prop.barber.hair.')).toBe(i < from);
      expect(f.eyes === 'squint').toBe(i >= from);
    });
  });

  it('puts the cane, the béret and the headband aside, and keeps the mustache and the haircut', () => {
    for (const f of frames) {
      for (const petType of ['artistic', 'active'] as const) {
        const cmds = draw(f, { petType });
        for (const gone of ['trait.cane', 'trait.beret', 'trait.headband']) expect(has(cmds, gone), gone).toBe(false);
        expect(has(cmds, 'trait.mustache')).toBe(true);
        expect(has(cmds, 'trait.hair.crew')).toBe(true);
      }
    }
  });

  it('the mirror is not behind the pet, whatever its haircut', () => {
    const mirror = BARBERSHOP.layers[0]!.items.find((i) => i.id === 'scenery.barbershop.mirror')!;
    for (const hair of HAIR_STYLES) {
      const pet = draw(frames[0]!, { hair }).filter((c) => /^(gnocchi|trait)\./.test(c.sprite.name));
      for (const c of pet) expect(c.x + c.sprite.width, hair).toBeLessThan(mirror.x);
    }
  });

  it('the hairdresser, the chair and the tools stay still in the head shake', () => {
    expectOnlyThePetShakes(frames);
  });
});

describe('spa (5.9)', () => {
  const { frames } = SPA_POSE;

  it('the sauna, the hot spring and the hot stones in turn, 4.5 s each, the eyes closed', () => {
    expect(ANIMATIONS.get('pose.spa')).toBe(SPA_POSE);
    const places = ['sauna', 'hotSpring', 'massage'];
    expect(SPA_SCENERIES.map((s) => s.name)).toEqual(places);
    expect(frames.map((f) => f.scenery)).toEqual(places.flatMap((p) => Array<string>(9).fill(p)));
    for (const f of frames) {
      expect(SCENERIES.has(f.scenery!)).toBe(true);
      expect(f.eyes).toBe('closed');
      expect(has(draw(f), 'trait.cane')).toBe(false);
    }
  });

  it('a towel on the head in the sauna and the hot spring, in place of the béret and the headband', () => {
    for (const f of frames) {
      const bathing = f.scenery !== 'massage';
      expect(has(draw(f), 'prop.bath.towel')).toBe(bathing);
      expect(has(draw(f, { petType: 'artistic' }), 'trait.beret')).toBe(!bathing);
      expect(has(draw(f, { petType: 'active' }), 'trait.headband')).toBe(!bathing);
    }
  });

  it('the pet lies down for the stones, which rest on its sheet, one on top of another', () => {
    for (const f of frames.filter((x) => x.scenery === 'massage')) {
      expect(f.turn).toBe('cw');
      const cmds = draw(f);
      const sheet = new Set(pixels(cmds.find((c) => c.sprite.name === 'prop.spa.sheet')!));
      const stones = cmds.filter((c) => c.sprite.name.startsWith('prop.spa.stone'));
      expect(stones).toHaveLength(3);
      const below = (c: DrawCommand) =>
        pixels(c)
          .map((p) => p.split(',').map(Number))
          .map(([x, y]) => `${x},${y! + 1}`);
      for (const stone of stones) {
        const others = stones.filter((s) => s !== stone).flatMap(pixels);
        expect(below(stone).some((p) => sheet.has(p) || others.includes(p))).toBe(true);
      }
    }
  });

  it('only the pet moves in the head shake: not the stove, the snow, the sheet or the masseur', () => {
    expectOnlyThePetShakes(frames);
  });
});

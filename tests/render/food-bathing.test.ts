import { describe, expect, it } from 'vitest';
import type { Animation, PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { BATH_POSE, TOWEL, WASH_HANDS_POSE } from '../../src/render/sprites/bathing';
import { ARMS_OVERHEAD, ARMS_SIP, KETCHUP_POSE } from '../../src/render/sprites/food';
import { ARMS } from '../../src/render/sprites/gnocchi';
import { COOKING, FOOD, PERFUME, WASH_HANDS } from '../../src/sim/constants';
import { HAIR_STYLES, PET_TYPES, RECIPES } from '../../src/sim/types';
import type { GameState } from '../../src/sim/types';
import { noEffects } from '../../src/ui/effects';
import { sceneLayers } from '../../src/ui/scene';
import { begin, pet } from '../helpers';

// 5d: the food (5.3) and bathing (5.5) poses. The eye, mouth and sulk rules over every type, look
// and status are checked with the other poses in compose.test.ts.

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

const pose = (action: string): Animation => ANIMATIONS.get(`pose.${action}`)!;
const MEALS = ['burger', 'cake', 'salad', 'potato'] as const;
const FOOD_POSES = ['burger', 'cake', 'salad', 'potato', 'coffee', 'water', 'ketchup'] as const;
const DISH_POSES = RECIPES.flatMap((recipe) => [1, 2, 3].map((step) => `cookedMeal.${recipe}.${step}`));
/** What the food of each dish is called. */
const DISH_PROPS = { spaghetti: 'spaghetti', burger: 'cookedBurger', friedRice: 'friedRice' } as const;
const PERFUME_FRAMES = () => pose('perfume').frames;
const POSES_5D = [...FOOD_POSES, 'bath', 'washHands'] as const;
const armsOf = (f: PoseFrame) => f.body.find((b) => b.id.startsWith('gnocchi.arms'))!.id;
/** The screen pixels a command paints, as "x,y". */
const pixels = (c: DrawCommand) =>
  c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));
const draw = (a: Appearance, f: PoseFrame, shift?: readonly [number, number]) =>
  composeAppearance(a, f, LIBRARY, [80, 120], shift ? { shift } : {});

describe('food and bathing poses (5.3, 5.5)', () => {
  it('every one is drawn, and each food pose and hand washing lasts exactly its action', () => {
    for (const action of POSES_5D) expect(ANIMATIONS.has(`pose.${action}`), action).toBe(true);
    for (const action of FOOD_POSES)
      expect(pose(action).frames.length * FRAME_MS, action).toBe(FOOD[action].durationMs);
    expect(WASH_HANDS_POSE.frames.length * FRAME_MS).toBe(WASH_HANDS.durationMs);
    expect(BATH_POSE.frames).toHaveLength(8); // a 4 s loop for the whole bath
  });

  it('each plate of a cooked dish has its pose, exactly as long as eating it (5.3)', () => {
    COOKING.plates.forEach(({ durationMs }, i) => {
      for (const recipe of RECIPES) {
        const { frames } = pose(`cookedMeal.${recipe}.${i + 1}`);
        expect(frames.length * FRAME_MS, `${recipe} ${i + 1}`).toBe(durationMs);
        expect(frames.at(-1)!.props).toEqual([]);
      }
      // It starts with a full plate of its own.
      for (const [recipe, id] of Object.entries(DISH_PROPS)) {
        const { frames } = pose(`cookedMeal.${recipe}.${i + 1}`);
        expect(frames[0]!.props!.map((p) => p.id)).toContain(`prop.${id}.${i + 1}.full`);
      }
    });
  });

  it.each(Object.values(DISH_PROPS))(
    'the three plates of %s look different whole, and shrink at each bite, down to a last mouthful (5.3)',
    (id) => {
      const rows = (step: number, stage: string) => LIBRARY.get(`prop.${id}.${step}.${stage}`)!.rows;
      const stages = ['full', 'eaten.1', 'eaten.2', 'eaten.3'];
      expect(new Set([1, 2, 3].map((step) => rows(step, 'full').join())).size).toBe(3);
      for (const step of [1, 2, 3]) {
        // The food lies over the plate, whose rim is the first row all black.
        const food = stages.map((stage) => {
          const picture = rows(step, stage);
          const rim = picture.findIndex((row) => /^k{10}$/.test(row));
          return picture
            .slice(0, rim < 0 ? undefined : rim)
            .join('')
            .replaceAll('.', '').length;
        });
        expect(food.at(-1), `plate ${step}`).toBeGreaterThan(0);
        expect(
          [...food].sort((a, b) => b - a),
          `plate ${step}`,
        ).toEqual(food);
        expect(new Set(food).size, `plate ${step}`).toBe(4);
      }
    },
  );

  it('exactly the poses as long as their action are timed to it (and fit a shorter action)', () => {
    const timed = [...ANIMATIONS.values()].filter((a) => a.timedToAction).map((a) => a.name);
    expect(timed.sort()).toEqual(
      [...FOOD_POSES, 'washHands', 'perfume', 'vitamins', ...DISH_POSES].map((a) => `pose.${a}`).sort(),
    );
  });

  it('on screen, a meal half as long shows every other frame: at 0.5 s, what 1 s of the full meal shows', () => {
    const full = pet('regular', { hunger: 1 });
    begin(full, full.lastTickAt, 'burger');
    const half = structuredClone(full);
    half.action!.endsAt = half.action!.startedAt + FOOD.burger.durationMs / 2;
    const at = (s: GameState, realNow: number) => {
      const effects = { ...noEffects(), actionClock: { actionStartedAt: s.action!.startedAt, realStartedAt: 0 } };
      return sceneLayers({ state: s, gameNow: s.lastTickAt, realNow, effects }).world;
    };
    for (const k of [1, 7, 29]) expect(at(half, k * FRAME_MS), `slot ${k}`).toEqual(at(full, 2 * k * FRAME_MS));
    expect(at(half, 500)).not.toEqual(at(full, 500));
  });

  it('meals: bites raise the food to the open mouth, the last bite finishes it, then crumbs and free hands', () => {
    for (const meal of MEALS) {
      const frames = pose(meal).frames;
      const foodOf = (f: PoseFrame) => f.props?.find((p) => p.anchor === 'handL')?.id ?? null;
      expect(foodOf(frames[0]!), meal).toBe(`prop.${meal}.full`);
      for (const f of frames)
        expect(f.mouth === 'open', meal).toBe(armsOf(f) === 'gnocchi.arms.raise' || armsOf(f) === 'gnocchi.arms.fork');
      // The food only ever gets eaten, never comes back.
      const stages = [
        `prop.${meal}.full`,
        `prop.${meal}.eaten.1`,
        `prop.${meal}.eaten.2`,
        `prop.${meal}.eaten.3`,
        null,
      ];
      const seen = frames.slice(0, -4).map((f) => stages.indexOf(foodOf(f)));
      expect(
        seen.every((s, i) => s >= 0 && (i === 0 || s >= seen[i - 1]!)),
        meal,
      ).toBe(true);
      expect(seen.at(-1), meal).toBe(4); // gone after the last bite
      const end = frames.slice(-4);
      for (const f of end) expect(armsOf(f), meal).toBe(ARMS.name);
      expect(
        end.map((f) => f.props?.map((p) => p.id) ?? []),
        meal,
      ).toEqual([[`prop.${meal}.crumbs.1`], [`prop.${meal}.crumbs.2`], [], []]);
    }
  });

  it('potato: 3 bites in 8 s, each one taking a stage (whole, eaten.1, eaten.2, gone), held in both hands', () => {
    const frames = pose('potato').frames;
    const foodOf = (f: PoseFrame) => f.props?.find((p) => p.anchor === 'handL')?.id ?? null;
    const raised = frames.filter((f) => f.mouth === 'open');
    expect(raised.map(foodOf)).toEqual(['prop.potato.full', 'prop.potato.eaten.1', 'prop.potato.eaten.2']);
    for (const f of raised) expect(armsOf(f)).toBe('gnocchi.arms.raise');
    expect(foodOf(frames.at(-5)!)).toBeNull();
  });

  it('the cane is put aside whenever the right hand is busy, and in the bath and at the sink; the coffee keeps it', () => {
    for (const action of POSES_5D) {
      for (const f of pose(action).frames) {
        const rightBusy = f.props?.some((p) => p.anchor === 'handR') || ![ARMS.name, ARMS_SIP.name].includes(armsOf(f));
        if (rightBusy || action === 'bath' || action === 'washHands') expect(f.hides, action).toContain('cane');
      }
    }
    // The mug is in the left hand, so the right one keeps the cane.
    for (const f of pose('coffee').frames) expect(f.hides ?? []).not.toContain('cane');
    const cmds = draw(look({ cane: true, ageStage: 'old', action: 'coffee' }), pose('coffee').frames[0]!);
    expect(cmds.some((c) => c.sprite.name === 'trait.cane')).toBe(true);
  });

  it('the head shake moves the pet and what it holds, not the pot, the fire or the sink', () => {
    const x = (cmds: DrawCommand[], name: string) => cmds.find((c) => c.sprite.name === name)!.x;
    for (const action of POSES_5D) {
      const a = look({ action });
      for (const f of pose(action).frames) {
        const still = draw(a, f);
        const shaken = draw(a, f, [1, 0]);
        expect(x(shaken, 'gnocchi.trunk'), action).toBe(x(still, 'gnocchi.trunk') + 1);
        for (const p of f.props ?? []) {
          expect(x(shaken, p.id) - x(still, p.id), `${action} ${p.id}`).toBe(p.anchor === 'ground' ? 0 : 1);
        }
      }
    }
    // The furniture is on the ground: the pot, its back, the fire, the sink and the tap.
    const grounded = (f: PoseFrame) => (f.props ?? []).filter((p) => p.anchor === 'ground').map((p) => p.id);
    expect(grounded(BATH_POSE.frames[0]!)).toEqual(
      expect.arrayContaining(['prop.bath.potBack', 'prop.bath.pot', 'prop.bath.fire.1']),
    );
    expect(grounded(WASH_HANDS_POSE.frames[0]!)).toEqual(
      expect.arrayContaining(['prop.washHands.sink', 'prop.washHands.tap']),
    );
  });

  it('bath: the towel sits on the hair and under the sulk lines; the béret is put aside, glasses and eyebrow ring stay', () => {
    expect(BATH_POSE.frames.every((f) => f.props?.some((p) => p.id === TOWEL.name && p.layer === 'front'))).toBe(true);
    for (const hair of HAIR_STYLES) {
      for (const petType of ['artistic', 'nerd', 'active'] as const) {
        const cmds = draw(look({ petType, hair, statuses: ALL, action: 'bath' }), BATH_POSE.frames[0]!);
        const at = (name: string) => cmds.findIndex((c) => c.sprite.name === name);
        const label = `${petType} ${hair}`;
        expect(at('trait.beret'), label).toBe(-1);
        expect(at(`trait.hair.${hair}`), label).toBeGreaterThanOrEqual(0);
        expect(at(TOWEL.name), label).toBeGreaterThan(at(`trait.hair.${hair}`));
        expect(at(TOWEL.name), label).toBeLessThan(at('status.sulk.lines'));
        const kept = { artistic: 'trait.eyebrowRing', nerd: 'trait.glasses', active: 'trait.headband' }[petType];
        expect(at(kept), label).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('ketchup: the arms raised over the head go over every head accessory; only the statuses and props go over them', () => {
    const frames = [...new Map(KETCHUP_POSE.frames.map((f) => [JSON.stringify(f), f] as const)).values()];
    const arms = [ARMS_OVERHEAD.name, `${ARMS_OVERHEAD.name}.fit`];
    for (const petType of PET_TYPES) {
      for (const hair of HAIR_STYLES) {
        for (const statuses of [ALL, { ...ALL, fit: false }]) {
          const a = look({ petType, hair, mustache: true, statuses, action: 'ketchup' });
          for (const f of frames) {
            const cmds = draw(a, f);
            const top = new Map<string, DrawCommand>();
            for (const c of cmds) for (const p of pixels(c)) top.set(p, c);
            const drawn = cmds.find((c) => arms.includes(c.sprite.name))!;
            expect(drawn.layer).toBe('front');
            for (const p of pixels(drawn)) {
              const over = top.get(p)!;
              expect(['front', 'status', 'propFront'], `${petType} ${hair} ${over.sprite.name}`).toContain(over.layer);
            }
          }
        }
      }
    }
  });
});

describe('perfume (5.5)', () => {
  const shows = (part: string) => PERFUME_FRAMES().map((f) => (f.props ?? []).some((p) => p.id.startsWith(part)));

  it('lasts exactly the action, and the cane stays in the other hand', () => {
    expect(PERFUME_FRAMES().length * FRAME_MS).toBe(PERFUME.durationMs);
    const old = look({ cane: true, ageStage: 'old', action: 'perfume' });
    for (const f of PERFUME_FRAMES()) expect(draw(old, f).some((c) => c.sprite.name === 'trait.cane')).toBe(true);
  });

  it('the bottle, two sprays with the eyes closed, droplets that fall around the pet, then the sparkles', () => {
    const on = (from: number, to: number) => PERFUME_FRAMES().map((_, i) => i >= from && i <= to);
    expect(shows('prop.perfume.bottle')).toEqual(on(0, 5));
    expect(shows('prop.perfume.mist')).toEqual(on(2, 6));
    expect(PERFUME_FRAMES().map((f) => f.eyes === 'closed')).toEqual(on(2, 6));
    expect(shows('prop.vitamins.sparkles')).toEqual(on(7, 9));
  });

  it('half as long after a coffee (every other frame), it still shows all of it', () => {
    const half = (part: string) => shows(part).filter((_, i) => i % 2 === 0);
    for (const part of ['prop.perfume.bottle', 'prop.perfume.mist', 'prop.vitamins.sparkles'])
      expect(half(part), part).toContain(true);
  });

  it('the droplets fall around the pet, and nothing covers its eyes or mouth, for every type and haircut', () => {
    for (const petType of PET_TYPES) {
      for (const hair of HAIR_STYLES) {
        for (const [i, f] of PERFUME_FRAMES().entries()) {
          const cmds = draw(look({ petType, hair, action: 'perfume' }), f);
          const of = (name: RegExp) => cmds.filter((c) => name.test(c.sprite.name)).flatMap(pixels);
          const covered = (over: string[], under: string[]) => over.filter((p) => under.includes(p));
          const at = `${petType} ${hair} ${i}`;
          expect(of(/^gnocchi\.trunk/).length, at).toBeGreaterThan(0);
          expect(covered(of(/^prop\.perfume\.mist/), of(/^gnocchi\.trunk/)), at).toEqual([]);
          expect(covered(of(/^prop\.perfume/), of(/^(eyes|mouth)/)), at).toEqual([]);
        }
      }
    }
  });

  it('the bottle and the droplets move with the pet in the head shake', () => {
    for (const f of PERFUME_FRAMES()) {
      const [still, shaken] = [draw(look(), f), draw(look(), f, [1, 0])];
      for (const [i, c] of still.entries()) expect(shaken[i]!.x, c.sprite.name).toBe(c.x + 1);
    }
  });
});

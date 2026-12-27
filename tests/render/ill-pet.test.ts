import { describe, expect, it } from 'vitest';
import type { Animation, PoseFrame } from '../../src/render/animation';
import { NO_VISUAL_STATUS, appearanceFromState, petRecolor } from '../../src/render/appearance';
import type { Appearance, VisualStatuses } from '../../src/render/appearance';
import { composeAppearance, pickAnimation } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { RECOLORS } from '../../src/render/palette';
import { sceneryCommands } from '../../src/render/scenery';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { PULL_UPS } from '../../src/render/sprites/activities';
import { IDLE } from '../../src/render/sprites/gnocchi';
import { WALK_POSE } from '../../src/render/sprites/walk';
import { ILLNESS_STATS, PET_TYPES } from '../../src/sim/types';
import type { PetType } from '../../src/sim/types';
import { pet } from '../helpers';

// The ill pet (4.10, 7.2): green or feverish, no smile, no blush, sad eyebrows and a small skull.

const UP = IDLE.frames[0]!;
const SIDE = WALK_POSE.frames[0]!;
const SKULL = 'status.illness.skull';

function ill(
  kind: VisualStatuses['ill'],
  statuses: Partial<VisualStatuses> = {},
  o: Partial<Appearance> = {},
): Appearance {
  const petType = o.petType ?? 'regular';
  return {
    phase: 'alive',
    petType,
    recolor: petRecolor(petType, kind),
    ageStage: 'adult',
    hair: 'sidePart',
    mustache: false,
    cane: false,
    statuses: { ...NO_VISUAL_STATUS, ...statuses, ill: kind },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
    ...o,
  };
}
const drawn = (a: Appearance, f: PoseFrame = UP) => composeAppearance(a, f, LIBRARY, [80, 120]);
const names = (a: Appearance, f: PoseFrame = UP) => drawn(a, f).map((c) => c.sprite.name);

describe('what the illness looks like, from the game state (7.2)', () => {
  const struck = (stat: (typeof ILLNESS_STATS)[number], type: PetType = 'regular') =>
    appearanceFromState({ ...pet(type, { age: 30, happiness: 5 }), ill: stat });

  it('Hunger and Hygiene turn the pet green, Energy and Happiness give it a fever, never both', () => {
    const looks = Object.fromEntries(
      ILLNESS_STATS.map((stat) => [stat, [struck(stat).statuses.ill, struck(stat).recolor]]),
    );
    expect(looks).toEqual({
      hunger: ['green', 'sick'],
      hygiene: ['green', 'sick'],
      energy: ['fever', null],
      happiness: ['fever', null],
    });
  });

  it('the depressive type gets a paler green, and stays pale with a fever', () => {
    expect(struck('hunger', 'depressive').recolor).toBe('sickPale');
    expect(struck('energy', 'depressive').recolor).toBe('pale');
  });

  it('a healthy pet shows none of it, nor does one that left or died', () => {
    expect(appearanceFromState(pet('regular', { age: 30 })).statuses.ill).toBeNull();
    for (const phase of ['departed', 'dead'] as const) {
      const a = appearanceFromState({ ...pet('regular', { age: 90 }), ill: 'hunger', phase });
      expect([a.statuses.ill, a.recolor], phase).toEqual([null, null]);
    }
  });
});

describe('the ill face', () => {
  const merry = { happy: true, blush: true };

  it.each(['green', 'fever'] as const)(
    '%s: no smile and no blush at Happiness 5, sad eyebrows and the skull',
    (kind) => {
      const parts = names(ill(kind, merry));
      expect(parts).toEqual(expect.arrayContaining(['mouth.neutral', 'status.sulk.brows', SKULL]));
      expect(parts).not.toContain('mouth.smile');
      expect(parts).not.toContain('cheeks.blush');
      expect(parts.includes('cheeks.fever')).toBe(kind === 'fever');
      // The hyperphagic's puffed cheek stays, without its blush.
      const puffed = names(ill(kind, merry, { petType: 'hyperphagic' }));
      expect(puffed).toContain('cheeks.round.plain');
    },
  );

  it('a pose still opens the mouth', () => {
    expect(names(ill('green', merry), { ...UP, mouth: 'open' })).toContain('mouth.open');
  });

  it('the green is on the whole pet, never on a prop', () => {
    const bed = ANIMATIONS.get('pose.sleep')!.frames[0]!;
    for (const c of drawn(ill('green', {}, { asleep: true, inBed: true }), bed)) {
      expect(c.recolor, c.sprite.name).toBe(c.layer.startsWith('prop') ? null : RECOLORS.sick);
    }
  });

  it('from the side, the fever and the eyebrow have their side version, the skull is the same', () => {
    expect(names(ill('fever'), SIDE)).toEqual(
      expect.arrayContaining(['cheeks.fever.side', 'status.sulk.brows.side', SKULL]),
    );
  });

  it('depressed too, it has one pair of eyebrows, and the sulk lines', () => {
    const parts = names(ill('green', { depressed: true }));
    expect(parts.filter((n) => n === 'status.sulk.brows')).toHaveLength(1);
    expect(parts).toContain('status.sulk.lines');
    expect(names(ill('green'))).not.toContain('status.sulk.lines');
  });

  it("the head shake's cross takes the skull's place", () => {
    const parts = names(ill('fever', {}, { shaking: true }));
    expect(parts).toContain('status.shake.cross');
    expect(parts).not.toContain(SKULL);
    expect(parts.filter((n) => n === 'status.sulk.brows')).toHaveLength(1);
  });

  it('the skull is in front of everything, props included, and a pose can move it', () => {
    const covered: PoseFrame = { ...UP, props: [{ layer: 'propFront', id: 'prop.zzz.1', anchor: 'headTop' }] };
    expect(names(ill('green'), covered).at(-1)).toBe(SKULL);
    const at = (f: PoseFrame) => drawn(ill('green'), f).find((c) => c.sprite.name === SKULL)!;
    const [usual, moved] = [at(UP), at({ ...UP, skull: [-31, 2] })];
    expect([moved.x - usual.x, moved.y - usual.y]).toEqual([-31, 2]);
  });

  it('an ill pet stays put: no side trips', () => {
    expect(pickAnimation(ill('fever'), ANIMATIONS).animation.name).toBe('pose.idle');
    expect(pickAnimation(ill(null), ANIMATIONS).animation.name).toBe('pose.idle.trip');
  });
});

/** The pixels of a command that aren't transparent, as "x,y". */
function pixels(c: Pick<DrawCommand, 'sprite' | 'x' | 'y'>): Set<string> {
  const out = new Set<string>();
  c.sprite.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch !== '.') out.add(`${c.x + x},${c.y + y}`);
    });
  });
  return out;
}

/** Each distinct frame of an animation, with its number. */
function distinct(anim: Animation): [number, PoseFrame][] {
  const seen = new Set<string>();
  return [...anim.frames.entries()].filter(([, f]) => {
    const key = JSON.stringify(f);
    return !seen.has(key) && seen.add(key);
  });
}
/** The poses an ill pet can be seen in: not the egg, the end of its life, a birthday (its usual look) or a sneeze. */
const POSES = [...ANIMATIONS.values()].filter(
  (a) => !/^pose\.(egg|hatch|farewell|ghost|birthday|idle\.trip|idle\.sneeze|sleep\.sneeze)$/.test(a.name),
);

describe('the fever on the face', () => {
  it('is on the skin, under the eyes and the mouth, for every type and every pose', () => {
    const wrong: string[] = [];
    for (const petType of PET_TYPES) {
      const a = ill('fever', { wired: true }, { petType });
      for (const anim of POSES) {
        for (const [i, f] of distinct(anim)) {
          const cmds = drawn(a, f);
          const fever = cmds.findIndex((c) => c.sprite.name.startsWith('cheeks.fever'));
          const over = cmds.findIndex((c) => c.layer === 'mouth' || /^eyes\./.test(c.sprite.name));
          const skin = pixels(cmds.find((c) => /trunk/.test(c.sprite.name))!);
          if (fever < 0 || (over >= 0 && over < fever)) wrong.push(`${anim.name} ${i} order`);
          else if ([...pixels(cmds[fever]!)].some((p) => !skin.has(p))) wrong.push(`${anim.name} ${i} off the pet`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});

/** What may be behind the skull, agreed with the user: the armchair, faint things, and what flies past. */
const PASSING_BY = /^prop\.arts\.(note|butterfly)\./;
const MAY_TOUCH: Record<string, RegExp> = {
  'pose.powerNap': /^prop\.powerNap\.armchair$/,
  'pose.reading': /^prop\.powerNap\.armchair$/,
  'pose.meditation': /^prop\.meditation\.halo/,
  'pose.spa': /^prop\.spa\.snow$/,
  'pose.vitamins': /^prop\.vitamins\.sparkles/,
  'pose.perfume': /^prop\.(perfume\.mist|vitamins\.sparkles)/,
  'pose.busking': PASSING_BY,
  'pose.busking.art3': PASSING_BY,
  'pose.busking.art5': PASSING_BY,
  'pose.busking.fame3': PASSING_BY,
  'pose.busking.art3.fame3': PASSING_BY,
  'pose.busking.art5.fame3': PASSING_BY,
  'pose.barber': /^prop\.barber\.hair/,
};

describe('the skull in every pose', () => {
  it('sits on no other drawing, for every type, with the widest haircuts', () => {
    const touches = new Set<string>();
    const poses = POSES.map((anim) => [anim, distinct(anim)] as const);
    for (const petType of PET_TYPES) {
      for (const hair of ['sidePonytail', 'topBun', 'sideSweep'] as const) {
        const fit = hair === 'topBun';
        const a = ill('green', { depressed: true, fit }, { petType, hair, mustache: true, cane: !fit });
        for (const [anim, frames] of poses) {
          for (const [i, f] of frames) {
            const cmds = drawn(a, f);
            const skull = cmds.find((c) => c.sprite.name === SKULL);
            if (!skull) continue;
            const mine = [...pixels(skull)].map((p) => p.split(',').map(Number) as [number, number]);
            const sceneryName = f.scenery ?? anim.scenery;
            const front = sceneryName ? sceneryCommands(SCENERIES.get(sceneryName)!, 'front', i * 500, LIBRARY) : [];
            for (const c of [...cmds, ...front]) {
              if (c === skull || MAY_TOUCH[anim.name]?.test(c.sprite.name)) continue;
              const lit = ([x, y]: [number, number]) => (c.sprite.rows[y - c.y]?.[x - c.x] ?? '.') !== '.';
              if (mine.some(lit)) touches.add(`${anim.name}: ${c.sprite.name}`);
            }
          }
        }
      }
    }
    expect([...touches]).toEqual([]);
  }, 30_000);

  it('always shows, whole and on the screen', () => {
    for (const anim of POSES) {
      for (const [i, f] of distinct(anim)) {
        const cmds = drawn(ill('green'), f);
        const skull = cmds.find((c) => c.sprite.name === SKULL);
        expect(skull, `${anim.name} ${i}`).toBeDefined();
        const at = [...pixels(skull!)].map((p) => p.split(',').map(Number) as [number, number]);
        expect(
          at.every(([x, y]) => x >= 0 && x < 160 && y >= 0 && y < 144),
          `${anim.name} ${i}`,
        ).toBe(true);
      }
    }
  });

  it('stays still beside the pull-up bar while the pet goes up and down', () => {
    const [low, middle, high] = PULL_UPS.map((f) => drawn(ill('green'), f));
    const skull = (cmds: DrawCommand[]) => cmds.find((c) => c.sprite.name === SKULL)!;
    const trunk = (cmds: DrawCommand[]) => cmds.find((c) => c.sprite.name === 'gnocchi.trunk')!;
    expect(trunk(high!).y).toBeLessThan(trunk(low!).y);
    for (const cmds of [middle!, high!]) {
      expect([skull(cmds).x, skull(cmds).y]).toEqual([skull(low!).x, skull(low!).y]);
    }
  });
});

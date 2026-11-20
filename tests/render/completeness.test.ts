import { describe, expect, it } from 'vitest';
import { ageTraits, petRecolor } from '../../src/render/appearance';
import type { AgeStage, Appearance, VisualStatuses } from '../../src/render/appearance';
import { petParts, pickAnimation } from '../../src/render/compose';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { ACTION_IDS, PET_TYPES } from '../../src/sim/types';
import type { ActionId, Phase, PetType } from '../../src/sim/types';

// Milestone 5: every sprite, pose and scenery the game can ask for exists. The test walks every
// pet type × status preset × age stage × situation (idle, asleep in bed, each action) through
// every frame of the animation it would play, and collects each id asked for.
//
// For a request with several candidates (`mouth.smile | mouth.neutral`), the first one must
// exist: the others are fallbacks, not a way to leave art undrawn.

/**
 * Ids that are asked for but deliberately never drawn: the fallback is the intended look.
 * Each entry says why.
 */
const FALLBACKS: Record<string, string> = {
  // Fit (7.2) only thickens the arms: the trunk and the legs use their normal sprite.
  'gnocchi.trunk.fit': 'fit changes the arms only',
  'gnocchi.legs.fit': 'fit changes the arms only',
};

/**
 * Not drawn yet, with the milestone 5 sub-step that draws them. Must match the missing ids
 * exactly: the test fails when one of them gets drawn (remove it here) or a new one is missing.
 * Empty at the end of milestone 5.
 */
const NOT_DRAWN_YET: Record<string, string> = {
  // 5b: visual statuses (7.2), type traits (6), age traits (7.3).
  'mouth.smile': '5b',
  'status.sulk': '5b',
  'status.dust': '5b',
  'status.darkCircles': '5b',
  'gnocchi.arms.fit': '5b',
  'cheeks.round': '5b',
  'cheeks.hollow': '5b',
  'trait.glasses': '5b',
  'trait.headband': '5b',
  'trait.curlyHair': '5b',
  'trait.mustache': '5b',
  'trait.cane': '5b',
  // 5c: sleep (5.4).
  'pose.sleep': '5c',
  'pose.powerNap': '5c',
  // 5d: food (5.3), bathing (5.5).
  'pose.burger': '5d',
  'pose.cake': '5d',
  'pose.salad': '5d',
  'pose.coffee': '5d',
  'pose.water': '5d',
  'pose.ketchup': '5d',
  'pose.bath': '5d',
  'pose.washHands': '5d',
  // 5e: activities (5.6).
  'pose.reading': '5e',
  'pose.videoGames': '5e',
  'pose.workout': '5e',
  'pose.arts': '5e',
  'pose.walk': '5e',
  // 5f: healing (5.7), work (5.8).
  'pose.doctor': '5f',
  'pose.therapy': '5f',
  'pose.deskJob': '5f',
  'pose.manualLabor': '5f',
  'pose.busking': '5f',
};

const NO_STATUS: VisualStatuses = { depressed: false, happy: false, fit: false, dirty: false, tired: false };
const STATUS_PRESETS: VisualStatuses[] = [
  NO_STATUS,
  ...(Object.keys(NO_STATUS) as (keyof VisualStatuses)[]).map((k) => ({ ...NO_STATUS, [k]: true })),
  { depressed: true, happy: true, fit: true, dirty: true, tired: true },
];
const AGE_STAGES: AgeStage[] = ['young', 'adult', 'old'];
type Situation = { phase: Phase; action: ActionId | null; inBed: boolean; asleep: boolean };
const SITUATIONS: Situation[] = [
  { phase: 'egg', action: null, inBed: false, asleep: false },
  { phase: 'dead', action: null, inBed: false, asleep: false },
  { phase: 'alive', action: null, inBed: false, asleep: false },
  { phase: 'alive', action: null, inBed: true, asleep: true },
  ...ACTION_IDS.map((action) => ({ phase: 'alive' as const, action, inBed: false, asleep: action === 'powerNap' })),
];

function appearance(petType: PetType, statuses: VisualStatuses, stage: AgeStage, sit: Situation): Appearance {
  return {
    phase: sit.phase,
    petType,
    recolor: petRecolor(petType),
    ageStage: stage,
    ...ageTraits(stage, statuses.fit),
    statuses,
    asleep: sit.asleep,
    inBed: sit.inBed,
    action: sit.action,
    actionStartedAt: sit.action ? 0 : null,
  };
}

/** Every id the game can ask for: best sprite candidates, poses, sceneries and their sprites. */
function requestedIds(): Set<string> {
  const ids = new Set<string>();
  for (const action of ACTION_IDS) ids.add(`pose.${action}`);
  ids.add('pose.sleep');
  for (const type of PET_TYPES) {
    for (const statuses of STATUS_PRESETS) {
      for (const stage of AGE_STAGES) {
        for (const sit of SITUATIONS) {
          const a = appearance(type, statuses, stage, sit);
          const { animation } = pickAnimation(a, ANIMATIONS);
          if (animation.scenery) ids.add(`scenery:${animation.scenery}`);
          for (const frame of animation.frames) {
            for (const req of petParts(a, frame)) ids.add(req.ids[0]!);
          }
        }
      }
    }
  }
  for (const id of [...ids].filter((i) => i.startsWith('scenery:'))) {
    const scenery = SCENERIES.get(id.slice('scenery:'.length));
    for (const layer of scenery?.layers ?? []) for (const item of layer.items) ids.add(item.id);
  }
  return ids;
}

const exists = (id: string) =>
  id.startsWith('pose.')
    ? ANIMATIONS.has(id)
    : id.startsWith('scenery:')
      ? SCENERIES.has(id.slice('scenery:'.length))
      : LIBRARY.has(id);

describe('completeness (milestone 5)', () => {
  const requested = requestedIds();
  const missing = [...requested].filter((id) => !exists(id) && !(id in FALLBACKS));

  it('every sprite, pose and scenery the game asks for exists, apart from the list of what is not drawn yet', () => {
    expect(missing.sort()).toEqual(Object.keys(NOT_DRAWN_YET).sort());
  });

  it('the intended fallbacks are asked for and really not drawn', () => {
    for (const id of Object.keys(FALLBACKS)) {
      expect(requested.has(id), id).toBe(true);
      expect(LIBRARY.has(id), id).toBe(false);
    }
  });

  it('walks a real matrix (sanity check of the test itself)', () => {
    expect(requested.has('gnocchi.trunk')).toBe(true);
    expect(requested.has('egg')).toBe(true);
    expect(requested.has('ghost')).toBe(true);
    expect(requested.has('trait.curlyHair')).toBe(true);
    expect(requested.has('pose.manualLabor')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { sceneryOf } from '../../src/render/animation';
import { ageTraits, petRecolor, shownStatuses } from '../../src/render/appearance';
import type { AgeStage, Look, Appearance, VisualStatuses } from '../../src/render/appearance';
import { actionPoseNames, petParts, pickAnimation } from '../../src/render/compose';
import { ART_POSES, FAME_LOOKS } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { RESTAURANT_MENUS, restaurantMenu } from '../../src/render/sprites/restaurant';
import { ACTION_IDS, HAIR_STYLES, PET_TYPES, RECIPES } from '../../src/sim/types';
import type { CookedDish, Phase, PetType, RunningActionId } from '../../src/sim/types';

// Milestone 5: every sprite, pose and scenery the game can ask for exists. The test walks every
// pet type × status preset × age stage × haircut × situation (egg, the farewell, the ghost, idle,
// asleep in bed, each action, at each Art level that changes its pose) through every frame of the animation it would play, and collects
// each id asked for, the scenery of each frame included. The hatching is played by the UI from an
// effect, not picked from the state: it is walked on its own.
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
  // The doctor's reflex kick (5.7) is a pair of legs too.
  'gnocchi.legs.kick.fit': 'fit changes the arms only',
  // Meditation's crossed legs (5.6).
  'gnocchi.legs.crossed.fit': 'fit changes the arms only',
  // The same in side view.
  'gnocchi.side.trunk.fit': 'fit changes the arms only',
  'gnocchi.side.legs.fit': 'fit changes the arms only',
  'gnocchi.side.legs.walk.1.fit': 'fit changes the arms only',
  'gnocchi.side.legs.walk.2.fit': 'fit changes the arms only',
  'gnocchi.side.legs.walk.3.fit': 'fit changes the arms only',
  'gnocchi.side.legs.walk.4.fit': 'fit changes the arms only',
};

/**
 * Not drawn yet, with the milestone 5 sub-step that draws them. Must match the missing ids
 * exactly: the test fails when one of them gets drawn (remove it here) or a new one is missing.
 * Empty since 5f: every pose is drawn. Since 5g, the egg, the hatching, the grave, the ghost and
 * the farewell too: no placeholder is left.
 */
const NOT_DRAWN_YET: Record<string, string> = {};

const NO_STATUS: VisualStatuses = {
  depressed: false,
  happy: false,
  blush: false,
  fit: false,
  dirty: false,
  tired: false,
  wired: false,
  ill: null,
};
const STATUS_PRESETS: VisualStatuses[] = [
  NO_STATUS,
  ...(Object.keys(NO_STATUS) as (keyof VisualStatuses)[]).map((k) => ({ ...NO_STATUS, [k]: true })),
  { depressed: true, happy: true, blush: true, fit: true, dirty: true, tired: true, wired: true, ill: null },
];
/** A start for each restaurant. */
const RESTAURANT_STARTS = RESTAURANT_MENUS.map((menu) => {
  let startedAt = 0;
  while (restaurantMenu(startedAt) !== menu) startedAt++;
  return startedAt;
});
const AGE_STAGES: AgeStage[] = ['young', 'adult', 'old'];
type Situation = {
  phase: Phase;
  action: RunningActionId | null;
  dish?: CookedDish;
  inBed: boolean;
  asleep: boolean;
  art?: number;
  fame?: number;
  startedAt?: number;
};
const DISHES: CookedDish[] = RECIPES.flatMap((recipe) => ([1, 2, 3] as const).map((step) => ({ recipe, step })));
const SITUATIONS: Situation[] = [
  { phase: 'egg', action: null, inBed: false, asleep: false },
  { phase: 'dead', action: null, inBed: false, asleep: false },
  // A pet can leave from its bed: the farewell shows it awake (appearanceFromState).
  { phase: 'departed', action: null, inBed: false, asleep: false },
  { phase: 'alive', action: null, inBed: false, asleep: false },
  { phase: 'alive', action: null, inBed: true, asleep: true },
  ...ACTION_IDS.map((action) => ({ phase: 'alive' as const, action, inBed: false, asleep: action === 'powerNap' })),
  // Every plate of every cooked dish (5.3).
  ...DISHES.map((dish) => ({
    phase: 'alive' as const,
    action: 'cookedMeal' as const,
    inBed: false,
    asleep: false,
    dish,
  })),
  // The poses that change with Art (5.6, 5.8), at each level.
  ...ART_POSES.actions.flatMap((action) =>
    ART_POSES.fromArt.map((art) => ({ phase: 'alive' as const, action, inBed: false, asleep: false, art })),
  ),
  // The famous busking crowd (fame, milestone 10), at each Art.
  ...[0, ...ART_POSES.fromArt].map((art) => ({
    phase: 'alive' as const,
    action: 'busking' as const,
    inBed: false,
    asleep: false,
    art,
    fame: FAME_LOOKS.crowdFrom,
  })),
  // The influencer's setups by fame (5.8): with the ring light and the panels, in the studio.
  ...[FAME_LOOKS.panelsFrom, FAME_LOOKS.studioFrom].map((fame) => ({
    phase: 'alive' as const,
    action: 'influencer' as const,
    inBed: false,
    asleep: false,
    fame,
  })),
  // The three restaurants (5.9), picked by the moment the meal starts.
  ...RESTAURANT_STARTS.map((startedAt) => ({
    phase: 'alive' as const,
    action: 'restaurant' as const,
    inBed: false,
    asleep: false,
    startedAt,
  })),
  // A famous pet's sunglasses (fame 5, milestone 10) at the restaurants and the drinks.
  ...RESTAURANT_STARTS.map((startedAt) => ({
    phase: 'alive' as const,
    action: 'restaurant' as const,
    inBed: false,
    asleep: false,
    startedAt,
    fame: FAME_LOOKS.sunglassesFrom,
  })),
  { phase: 'alive', action: 'drinks', inBed: false, asleep: false, fame: FAME_LOOKS.sunglassesFrom },
];

/** The looks to walk at each age: none shows before 20, then every haircut (with the mustache). */
const looksFor = (stage: AgeStage): Look[] =>
  stage === 'young' ? [{ hair: 'crew', mustache: false }] : HAIR_STYLES.map((hair) => ({ hair, mustache: true }));

function appearance(
  petType: PetType,
  statuses: VisualStatuses,
  stage: AgeStage,
  sit: Situation,
  look: Look,
): Appearance {
  return {
    phase: sit.phase,
    petType,
    recolor: petRecolor(petType),
    ageStage: stage,
    ...ageTraits(stage, statuses.fit, look),
    statuses: shownStatuses(sit.phase, statuses),
    asleep: sit.asleep,
    inBed: sit.inBed,
    action: sit.action,
    dish: sit.dish,
    actionStartedAt: sit.action ? (sit.startedAt ?? 0) : null,
    art: sit.art ?? 0,
    fame: sit.fame ?? 0,
    shaking: false,
    sneezing: false,
  };
}

/** Every id the game can ask for: best sprite candidates, poses, sceneries and their sprites. */
function requestedIds(): Set<string> {
  const ids = new Set<string>();
  for (const action of ACTION_IDS) for (const name of actionPoseNames(action, 5, 0)) ids.add(name);
  for (const dish of DISHES) for (const name of actionPoseNames('cookedMeal', 0, 0, 0, dish)) ids.add(name);
  for (const menu of RESTAURANT_MENUS) ids.add(`pose.restaurant.${menu}`);
  for (const pose of ['pose.sleep', 'pose.egg', 'pose.hatch', 'pose.farewell', 'pose.ghost']) ids.add(pose);
  for (const frame of ANIMATIONS.get('pose.hatch')?.frames ?? []) for (const p of frame.props ?? []) ids.add(p.id);
  for (const type of PET_TYPES) {
    for (const statuses of STATUS_PRESETS) {
      for (const stage of AGE_STAGES) {
        for (const sit of SITUATIONS) {
          for (const look of looksFor(stage)) {
            const a = appearance(type, statuses, stage, sit, look);
            const { animation } = pickAnimation(a, ANIMATIONS);
            for (const frame of animation.frames) {
              const scenery = sceneryOf(animation, frame);
              if (scenery) ids.add(`scenery:${scenery}`);
              for (const req of petParts(a, frame)) ids.add(req.ids[0]!);
              for (const c of frame.companions ?? []) for (const req of petParts(c.look, c.frame)) ids.add(req.ids[0]!);
            }
          }
        }
      }
    }
  }
  for (const id of [...ids].filter((i) => i.startsWith('scenery:'))) {
    const scenery = SCENERIES.get(id.slice('scenery:'.length));
    for (const layer of scenery?.layers ?? []) for (const item of layer.items) ids.add(item.id);
    if (scenery?.lit) ids.add(scenery.lit);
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
    for (const id of ['egg', 'egg.squash', 'egg.stretch', 'fx.pop', 'grave', 'ghost'])
      expect(requested.has(id), id).toBe(true);
    for (const id of ['scenery:street', 'scenery:supermarket', 'gnocchi.side.arms.carry', 'prop.farewell.door.l'])
      expect(requested.has(id), id).toBe(true);
    // The farewell shows no status: never the fit carrying arm.
    expect(requested.has('gnocchi.side.arms.carry.fit')).toBe(false);
    expect(requested.has('trait.beret')).toBe(true);
    expect(requested.has('trait.eyebrowRing')).toBe(true);
    for (const hair of HAIR_STYLES) expect(requested.has(`trait.hair.${hair}`), hair).toBe(true);
    expect(requested.has('trait.mustache')).toBe(true);
    expect(requested.has('pose.manualLabor')).toBe(true);
  });
});

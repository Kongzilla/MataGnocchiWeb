import { ageYears } from '../sim/lifecycle';
import { isAsleep } from '../sim/conditions';
import type { ActionId, GameState, HairStyle, PetType, Phase } from '../sim/types';
import { AGE_TRAITS, VISUAL_STATUS } from './constants';
import type { RecolorName } from './palette';

/** Age stage (7.3): under 30, 30 to 50, over 50. */
export type AgeStage = 'young' | 'adult' | 'old';

/** Visual statuses (7.2). They can combine. */
export interface VisualStatuses {
  depressed: boolean;
  happy: boolean;
  fit: boolean;
  dirty: boolean;
  tired: boolean;
}

/** Everything that decides what the pet looks like, derived from the game state. Plain data. */
export interface Appearance {
  phase: Phase;
  petType: PetType;
  /** Palette swap for the whole pet (the depressive type is paler), or null. */
  recolor: RecolorName | null;
  ageStage: AgeStage;
  /** The pet's haircut, from 30 years (null before). */
  hair: HairStyle | null;
  /** The rare mustache, from 30 years, only for pets that rolled it. */
  mustache: boolean;
  cane: boolean;
  statuses: VisualStatuses;
  /** Asleep in bed or in a power nap. */
  asleep: boolean;
  inBed: boolean;
  /** The action in progress, which picks the animation and the props. */
  action: ActionId | null;
  /** Wall-clock ms the action started, the start of its animation. */
  actionStartedAt: number | null;
}

export function ageStage(years: number): AgeStage {
  if (years < AGE_TRAITS.adultFromAge) return 'young';
  if (years < AGE_TRAITS.caneFromAge) return 'adult';
  return 'old';
}

/** The look rolled when the egg appeared (7.3). */
export type Look = Pick<GameState, 'hair' | 'mustache'>;

/** The pet's haircut and its rare mustache from the adult stage on; the cane when old, unless fit (7.3). */
export function ageTraits(
  stage: AgeStage,
  fit: boolean,
  look: Look,
): { hair: HairStyle | null; mustache: boolean; cane: boolean } {
  const grown = stage !== 'young';
  return { hair: grown ? look.hair : null, mustache: grown && look.mustache, cane: stage === 'old' && !fit };
}

export function petRecolor(type: PetType): RecolorName | null {
  return type === 'depressive' ? 'pale' : null;
}

export function visualStatuses(stats: GameState['stats']): VisualStatuses {
  return {
    depressed: stats.happiness < VISUAL_STATUS.depressedBelowHappiness,
    happy: stats.happiness >= VISUAL_STATUS.happyFromHappiness,
    fit: stats.fitness >= VISUAL_STATUS.fitFromFitness,
    dirty: stats.hygiene < VISUAL_STATUS.dirtyBelowHygiene,
    tired: stats.energy < VISUAL_STATUS.tiredBelowEnergy,
  };
}

/** What to draw for this game state. Read-only. */
export function appearanceFromState(s: GameState): Appearance {
  const statuses = visualStatuses(s.stats);
  const stage = ageStage(ageYears(s));
  return {
    phase: s.phase,
    petType: s.petType,
    recolor: petRecolor(s.petType),
    ageStage: stage,
    ...ageTraits(stage, statuses.fit, s),
    statuses,
    asleep: isAsleep(s),
    inBed: s.inBed,
    action: s.action?.id ?? null,
    actionStartedAt: s.action?.startedAt ?? null,
  };
}

import { ageYears } from '../sim/lifecycle';
import { inCoffeeRush, isAsleep } from '../sim/conditions';
import type { ActionId, GameState, HairStyle, PetType, Phase } from '../sim/types';
import { AGE_TRAITS, VISUAL_STATUS } from './constants';
import type { RecolorName } from './palette';

/** Age stage (7.3): under 20, 20 to 50, over 50. */
export type AgeStage = 'young' | 'adult' | 'old';

/** Visual statuses (7.2). They can combine. */
export interface VisualStatuses {
  depressed: boolean;
  happy: boolean;
  /** Pink cheeks (the anorexic type never blushes). */
  blush: boolean;
  fit: boolean;
  dirty: boolean;
  tired: boolean;
  /** In a coffee rush (5.3): the open eyes are 1 px taller. */
  wired: boolean;
}

/** No visual status at all. */
export const NO_VISUAL_STATUS: VisualStatuses = {
  depressed: false,
  happy: false,
  blush: false,
  fit: false,
  dirty: false,
  tired: false,
  wired: false,
};

/** Everything that decides what the pet looks like, derived from the game state. Plain data. */
export interface Appearance {
  phase: Phase;
  petType: PetType;
  /** Palette swap for the whole pet (the depressive type is paler), or null. */
  recolor: RecolorName | null;
  ageStage: AgeStage;
  /** The pet's haircut, from 20 years (null before). */
  hair: HairStyle | null;
  /** The rare mustache, from 20 years, only for pets that rolled it. */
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
  /**
   * How long the running action lasts (`endsAt − startedAt`, game ms): a pose timed to its action
   * (`timedToAction`) fits its frames into it. Absent: the pose plays at its own pace.
   */
  actionLengthMs?: number;
  /** The pet's Art, which picks the arts and busking poses (`ART_POSES`). */
  art: number;
  /**
   * Shaking its head after a refusal (5.2): eyes closed, sad eyebrows and a red cross. Set by the
   * scene from the UI's head-shake effect; never from the game state.
   */
  shaking: boolean;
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

export function visualStatuses(s: GameState): VisualStatuses {
  const { stats } = s;
  return {
    depressed: stats.happiness < VISUAL_STATUS.depressedBelowHappiness,
    happy: stats.happiness >= VISUAL_STATUS.happyFromHappiness,
    blush: stats.happiness >= VISUAL_STATUS.blushFromHappiness,
    fit: stats.fitness >= VISUAL_STATUS.fitFromFitness,
    dirty: stats.hygiene < VISUAL_STATUS.dirtyBelowHygiene,
    tired: stats.energy < VISUAL_STATUS.tiredBelowEnergy,
    wired: inCoffeeRush(s),
  };
}

/** The farewell's statuses (8.2): the blush, like the ghost, and nothing else. */
export const FAREWELL_STATUSES: VisualStatuses = { ...NO_VISUAL_STATUS, blush: true };

/** The statuses drawn: all of them, except in the farewell, which shows only the blush (8.2). */
export function shownStatuses(phase: Phase, statuses: VisualStatuses): VisualStatuses {
  return phase === 'departed' ? FAREWELL_STATUSES : statuses;
}

/**
 * What to draw for this game state. Read-only.
 *
 * A pet that left (8.2) plays the farewell: awake, out of bed, blushing, with no other status
 * showing (agreed with the user for 5g and 5h). Its traits, haircut and mustache stay, and the cane still follows its fitness.
 */
export function appearanceFromState(s: GameState): Appearance {
  const statuses = visualStatuses(s);
  const stage = ageStage(ageYears(s));
  const left = s.phase === 'departed';
  return {
    phase: s.phase,
    petType: s.petType,
    recolor: petRecolor(s.petType),
    ageStage: stage,
    ...ageTraits(stage, statuses.fit, s),
    statuses: shownStatuses(s.phase, statuses),
    asleep: !left && isAsleep(s),
    inBed: !left && s.inBed,
    action: s.action?.id ?? null,
    actionStartedAt: s.action?.startedAt ?? null,
    ...(s.action ? { actionLengthMs: s.action.endsAt - s.action.startedAt } : {}),
    art: s.stats.art,
    shaking: false,
  };
}

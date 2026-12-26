import { lookStage } from '../sim/lifecycle';
import { inCoffeeRush, isAsleep } from '../sim/conditions';
import type { AgeStage, CookedDish, GameState, HairStyle, PetType, Phase, RunningActionId } from '../sim/types';
import { ILL_LOOKS, VISUAL_STATUS } from './constants';
import type { IllLook } from './constants';
import type { RecolorName } from './palette';

/** Age stage (7.3): young, adult from its 20th birthday cake, old from its 50th (8.5). */
export type { AgeStage };

/** Visual statuses (7.2). They can combine. */
export interface VisualStatuses {
  depressed: boolean;
  happy: boolean;
  /** Pink cheeks (the hyperphagic's puffed cheek and the anorexic's hollow ones have their own pink version). */
  blush: boolean;
  fit: boolean;
  dirty: boolean;
  tired: boolean;
  /** In a coffee rush (5.3): the open eyes are 1 px taller. */
  wired: boolean;
  /** Ill (4.10): green or feverish, with a skull; it neither smiles nor blushes, whatever `happy` and `blush` say (but in a minigame, `minigameFace`). */
  ill: IllLook | null;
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
  ill: null,
};

/** Everything that decides what the pet looks like, derived from the game state. Plain data. */
export interface Appearance {
  phase: Phase;
  petType: PetType;
  /** Palette swap for the whole pet (the depressive type is paler, some illnesses are green), or null. */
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
  action: RunningActionId | null;
  /** What it eats of its own cooking (5.3), with the action `cookedMeal`. */
  dish?: CookedDish;
  /** Wall-clock ms the action started, the start of its animation. */
  actionStartedAt: number | null;
  /**
   * How long the running action lasts (`endsAt − startedAt`, game ms): a pose timed to its action
   * (`timedToAction`) fits its frames into it. Absent: the pose plays at its own pace.
   */
  actionLengthMs?: number;
  /** The pet's Art, which picks the arts and busking poses (`ART_POSES`). */
  art: number;
  /** The pet's fame, which the busking crowd and the outings show (`FAME_LOOKS`). */
  fame: number;
  /**
   * Shaking its head after a refusal (5.2): eyes closed, sad eyebrows and a red cross. Set by the
   * scene from the UI's head-shake effect; never from the game state.
   */
  shaking: boolean;
  /** About to fall ill (4.10): it sneezes while it is free or in bed (7.1). */
  sneezing: boolean;
  /**
   * In a minigame, showing only the game's face (`gameFaceAppearance`): the illness keeps its marks (the
   * green, the fever, the skull) but not its face rules (no smile, no blush, sad eyebrows).
   */
  minigameFace?: boolean;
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

/** The palette swap of this type (6), and of an illness that turns it green (7.2). */
export function petRecolor(type: PetType, ill: IllLook | null = null): RecolorName | null {
  const pale = type === 'depressive';
  if (ill === 'green') return pale ? 'sickPale' : 'sick';
  return pale ? 'pale' : null;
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
    ill: s.phase === 'alive' && s.ill !== null ? ILL_LOOKS[s.ill] : null,
  };
}

/** The farewell's statuses (8.2): the blush, like the ghost, and nothing else. */
export const FAREWELL_STATUSES: VisualStatuses = { ...NO_VISUAL_STATUS, blush: true };

/** The birthday cake's statuses (8.5): smiling and blushing, nothing else. */
export const BIRTHDAY_STATUSES: VisualStatuses = { ...NO_VISUAL_STATUS, happy: true, blush: true };

/** This pet blowing out its candles (8.5): its birthday statuses and its usual colors, even ill or sneezing. */
export function birthdayAppearance(a: Appearance): Appearance {
  return { ...a, statuses: BIRTHDAY_STATUSES, recolor: petRecolor(a.petType), shaking: false, sneezing: false };
}

/** The faces the pet makes in a board game (decision 7a of milestone 11): neutral, or one of four statuses. */
export type GameFace = 'neutral' | 'depressed' | 'happy' | 'tired' | 'wired';

/** A game face's statuses (the happy face blushes too). */
const GAME_FACE_STATUSES: Record<GameFace, Partial<VisualStatuses>> = {
  neutral: {},
  depressed: { depressed: true },
  happy: { happy: true, blush: true },
  tired: { tired: true },
  wired: { wired: true },
};

/**
 * The pet in a minigame (decisions 7a-7c of milestone 11): only the game's face, whatever its own statuses;
 * null shows no status at all (the reaction poses draw the face). Fitness and the illness are kept: the
 * illness keeps its marks, not its face rules (`minigameFace`). Awake, out of bed, with no action.
 */
export function gameFaceAppearance(base: Appearance, face: GameFace | null): Appearance {
  const own = face === null ? {} : GAME_FACE_STATUSES[face];
  return {
    ...base,
    statuses: { ...NO_VISUAL_STATUS, ...own, fit: base.statuses.fit, ill: base.statuses.ill },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    actionLengthMs: undefined,
    shaking: false,
    sneezing: false,
    minigameFace: true,
  };
}

/** The statuses drawn: all of them, except in the farewell, which shows only the blush (8.2). */
export function shownStatuses(phase: Phase, statuses: VisualStatuses): VisualStatuses {
  return phase === 'departed' ? FAREWELL_STATUSES : statuses;
}

/**
 * What to draw for this game state. Read-only.
 *
 * A pet that left (8.2) plays the farewell: awake, out of bed, blushing, with no other status
 * showing (agreed with the user for 5g and 5h). Its traits, haircut and mustache stay, and the cane still follows its fitness.
 * The age look is the last birthday cake's (7.3, 8.5), not the age's: a step waiting for its cake keeps the look before.
 */
export function appearanceFromState(s: GameState): Appearance {
  const statuses = visualStatuses(s);
  const stage = lookStage(s);
  const left = s.phase === 'departed';
  return {
    phase: s.phase,
    petType: s.petType,
    recolor: petRecolor(s.petType, statuses.ill),
    ageStage: stage,
    ...ageTraits(stage, statuses.fit, s),
    statuses: shownStatuses(s.phase, statuses),
    asleep: !left && isAsleep(s),
    inBed: !left && s.inBed,
    action: s.action?.id ?? null,
    actionStartedAt: s.action?.startedAt ?? null,
    ...(s.action ? { actionLengthMs: s.action.endsAt - s.action.startedAt } : {}),
    ...(s.action?.dish ? { dish: s.action.dish } : {}),
    art: s.stats.art,
    fame: s.stats.fame,
    shaking: false,
    sneezing: s.phase === 'alive' && s.sneezing !== null,
  };
}

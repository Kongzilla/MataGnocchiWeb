import {
  ANOREXIC_HUNGER_CAP,
  ENERGY_CAP,
  HOSPITAL,
  ILLNESS,
  STAT_MAX,
  STAT_MIN,
  STAT_SHOWN_FROM_STEP,
  STAT_STEP,
} from './constants';
import type { BarStat, GameState, PetType } from './types';

/** Whether the stats screen shows this stat (2, 9.2): Fame from the adult cake (a dead adult keeps it), the rest always. */
export function statShown(s: GameState, stat: BarStat): boolean {
  return s.birthdaysCelebrated >= (STAT_SHOWN_FROM_STEP[stat] ?? 0);
}

/** Clamp to 0–5 and snap to the 0.5 grid. */
export function clampStat(value: number): number {
  const snapped = Math.round(value / STAT_STEP) * STAT_STEP;
  return Math.min(STAT_MAX, Math.max(STAT_MIN, snapped));
}

/** The most the illness lets this stat have (4.10): 2 points less than usual for the one it struck. */
export function illnessCap(s: GameState, stat: BarStat): number {
  return s.ill === stat ? STAT_MAX - ILLNESS.capLoss : STAT_MAX;
}

/** The most Energy the pet can have at this Happiness (4.5): 3 at 0, up to 5 from 2. */
export function energyCapAt(happiness: number): number {
  return happiness >= ENERGY_CAP.fullFromHappiness ? STAT_MAX : (ENERGY_CAP.byHappiness[happiness] ?? STAT_MAX);
}

/** The pet's Energy cap right now (4.5): its Happiness's or the illness's (4.10), the lowest. */
export function energyCap(s: GameState): number {
  return Math.min(energyCapAt(s.stats.happiness), illnessCap(s, 'energy'));
}

/** The most Hunger this type can have at this Happiness (4.2, 6): 5, or for the anorexic type its Happiness, never below 2. */
export function hungerMaxAt(type: PetType, happiness: number): number {
  return type === 'anorexic' ? Math.max(happiness, ANOREXIC_HUNGER_CAP.minCap) : STAT_MAX;
}

/** The pet's Hunger cap right now (4.2, 6): its type's or the illness's (4.10), the lowest. The meals measure against `hungerMaxAt`. */
export function hungerMax(s: GameState): number {
  return Math.min(hungerMaxAt(s.petType, s.stats.happiness), illnessCap(s, 'hunger'));
}

/**
 * Cut the stats down to their caps (4.2, 4.5, 4.10): what the illness, a Happiness drop (or a debug type
 * change) does. Not a decrease: no overflow. Every cap is at least 2, so it never collapses. The Happiness
 * first: the Energy and Hunger caps follow it.
 */
export function cutToCaps(s: GameState): void {
  s.stats.happiness = Math.min(s.stats.happiness, illnessCap(s, 'happiness'));
  s.stats.hygiene = Math.min(s.stats.hygiene, illnessCap(s, 'hygiene'));
  s.stats.energy = Math.min(s.stats.energy, energyCap(s));
  s.stats.hunger = Math.min(s.stats.hunger, hungerMax(s));
}

/** Overflow (4.0): a decrease below 0 passes the remainder on to the next stat. */
const OVERFLOW_INTO: Partial<Record<BarStat, BarStat>> = { hunger: 'energy', energy: 'health' };

/** Stats that never decrease. Intelligence decreases through the Happiness overdraft (4.3) and in an old pet (4.7). */
const NEVER_DECREASES: ReadonlySet<BarStat> = new Set<BarStat>(['art']);

/**
 * Change a bar stat by `delta`, clamped. Art never decreases.
 * A decrease below 0 of Hunger overflows into Energy, and of Energy into Health.
 * Energy going from above 0 to 0 flags a pending collapse (handled at the next state check).
 * The caps apply (see setStatRaw).
 */
export function changeStat(s: GameState, stat: BarStat, delta: number): void {
  const before = s.stats[stat];
  let after = clampStat(before + delta);
  if (NEVER_DECREASES.has(stat) && after < before) after = before;
  setStatRaw(s, stat, before, after);
  const next = OVERFLOW_INTO[stat];
  const remainder = before + delta;
  if (next && remainder < 0) changeStat(s, next, remainder);
}

/** Set a bar stat directly (debug tools). Same side effects as changeStat, without overflow; may lower any stat. */
export function setStat(s: GameState, stat: BarStat, value: number): void {
  setStatRaw(s, stat, s.stats[stat], clampStat(value));
}

/**
 * Every stat write goes through here, so the caps always hold: no stat goes above its
 * cap (the excess is lost), and a Happiness change cuts them down to the new caps (4.2, 4.5). The Health of a pet
 * at the hospital has a floor too (5.7): what would go below it is forgotten.
 */
function setStatRaw(s: GameState, stat: BarStat, before: number, after: number): void {
  s.stats[stat] = Math.max(Math.min(after, statCap(s, stat)), statFloor(s, stat));
  if (stat === 'energy' && before > 0 && s.stats.energy === 0) s.pendingCollapse = true;
  if (stat === 'happiness') cutToCaps(s);
}

/** The least a stat can have: 0, but for the Health of a pet at the hospital (5.7). */
function statFloor(s: GameState, stat: BarStat): number {
  return stat === 'health' && s.action?.id === 'hospital' ? HOSPITAL.healthFloor : STAT_MIN;
}

function statCap(s: GameState, stat: BarStat): number {
  if (stat === 'energy') return energyCap(s);
  if (stat === 'hunger') return hungerMax(s);
  return illnessCap(s, stat);
}

import { bedEnergyLimit, isAdult, isAsleep, isBusy, isMinigame, isPerfumed, napEnergyLimit } from './conditions';
import {
  ACTIVE_CALM_MAX_ENERGY,
  ACTIVITY_PACE,
  ARTS,
  BARBER,
  BOARD_GAME,
  ARTS_ARTISTIC,
  BATH,
  BUSKING,
  BUSKING_FAME,
  BUSKING_PAY,
  BURGER_WORKOUT_CUT_MS,
  CAKE_BONUS,
  CAKE_OVERINDULGENCE,
  CINEMA,
  COOKING,
  COFFEE_ENERGY,
  COFFEE_HASTE,
  COFFEE_OVERDOSE,
  COFFEE_RUSH,
  DEPRESSIVE_ACTIVITY_ROLL,
  DEPRESSIVE_DRINKS_HAPPINESS_CAP,
  DEPRESSIVE_HAPPINESS_CAP,
  DESK_JOB,
  DOCTOR,
  DRINKS,
  FOOD,
  FOOD_REFUSAL_SAD,
  GARDENING,
  HAPPINESS_OVERDRAFT_INTELLIGENCE,
  HOSPITAL,
  HUNGER_OVERFLOW_HAPPINESS_ANOREXIC,
  HUNGER_OVERFLOW_HAPPINESS_HYPERPHAGIC,
  HYPERPHAGIC_HAPPINESS_CAP,
  INFLUENCER,
  JOB_SKILL,
  KETCHUP_HAPPINESS,
  MANUAL_LABOR,
  MANUAL_LABOR_NERD_HAPPINESS,
  MINUTE_MS,
  MEAL_HYGIENE,
  MEDITATION,
  NERD_ACTIVITY_EXTRA_MS,
  NERD_ACTIVITY_ROLL,
  NERD_WALK_BAD,
  OFFERED_FROM_STEP,
  OVEREAT,
  PERFUME,
  RESTAURANT,
  POWER_NAP,
  READING,
  SALAD_BONUS,
  STAT_MAX,
  STAT_STEP,
  SPA,
  THERAPY,
  THERAPY_DEPRESSIVE_HAPPINESS,
  VITAMINS,
  VIDEO_GAMES,
  VIDEO_GAMES_NERD,
  WALK,
  WASH_HANDS,
  WORK_ARTISTIC_HAPPINESS,
  WORKOUT,
  WORKOUT_ACTIVE,
} from './constants';
import type { BuskingPayRow, JobId } from './constants';
import {
  birthdayPending,
  checkHealthDeath,
  checkNaturalDeath,
  naturalDeathDue,
  rollNewHaircut,
  updateFitnessBonus,
} from './lifecycle';
import { FAME_CHANGE, buskingFameChance, streamResult } from './fame';
import { cureIllness, stopSneezing } from './illness';
import { queueSlots, trimQueue } from './queue';
import { randomFloat, randomInt } from './rng';
import type { RngHolder } from './rng';
import { checkAwayBedtime, checkCollapse, enterBed } from './sleep';
import { changeStat, hungerMaxAt, illnessCap } from './stats';
import { syncConditionalTimers } from './timers';
import type {
  ActionId,
  ActionStatus,
  ActiveAction,
  CookedDish,
  CookedStep,
  PlateOffer,
  RunningActionId,
  ChoiceId,
  EveningMood,
  FameResult,
  GameState,
  PetType,
  RefusalReason,
  SimEvent,
  StatKey,
  Stats,
} from './types';

// Player actions (section 5) and the type changes that affect them (section 6).

type FoodId = keyof typeof FOOD;

function isFood(id: ChoiceId | RunningActionId): id is FoodId {
  return id in FOOD;
}

/** Meals (4.2, 5.3): food that isn't a drink, what the pet cooks, and the restaurant (5.9). They cost Hygiene and can overflow. */
function isMeal(id: ChoiceId | RunningActionId): boolean {
  return id === 'restaurant' || id === 'cooking' || id === 'cookedMeal' || (isFood(id) && !FOOD[id].drink);
}

/** Activities (5.6): the actions the depressive and nerd types' extra rolls and the nerd's longer durations apply to. */
const ACTIVITIES: ReadonlySet<ActionId> = new Set<ActionId>([
  'reading',
  'videoGames',
  'workout',
  'arts',
  'walk',
  'gardening',
  'meditation',
]);

export function isActivity(id: ActionId): boolean {
  return ACTIVITIES.has(id);
}

/** Outings (5.9): not activities, so no type roll, no Happiness pace and no refusal by type. */
const OUTINGS: ReadonlySet<ActionId> = new Set<ActionId>(['restaurant', 'cinema', 'drinks', 'barber', 'spa']);

// ---------- Durations, cooldowns, costs ----------

/** Work (5.8): the jobs, which the coffee haste leaves alone. */
const WORK: ReadonlySet<ActionId> = new Set<ActionId>(['deskJob', 'manualLabor', 'busking', 'influencer']);

/**
 * How long an action started at `at` takes, for the current pet type and, for activities, the current
 * Happiness (5.6): the type durations first (the nerd's +5 min), then the Happiness pace, then the
 * coffee haste (5.1), which halves everything but work, in exact ms.
 */
export function actionDurationMs(s: GameState, id: ActionId, at: number): number {
  const base = baseDurationMs(s, id);
  const typed = isActivity(id)
    ? pacedDurationMs(s.petType === 'nerd' ? base + NERD_ACTIVITY_EXTRA_MS : base, s.stats.happiness)
    : base;
  return WORK.has(id) ? typed : hastedMs(s, typed, at);
}

/** The coffee haste (5.1) on a length. */
function hastedMs(s: GameState, ms: number, at: number): number {
  return inCoffeeHaste(s, at) ? ms * COFFEE_HASTE.durationFactor : ms;
}

/** A cooked dish eaten after this step (5.3), at the pet's age. */
function cookedPlate(s: GameState, step: CookedStep): { durationMs: number; hunger: number; cost: number } {
  const { durationMs, hunger, costByAgeStep } = COOKING.plates[step - 1]!;
  return { durationMs, hunger: hunger[s.birthdaysCelebrated]!, cost: costByAgeStep[s.birthdaysCelebrated]! };
}

/** What each plate gives and costs (5.3), and whether the pet can pay for it. */
export function plateOffers(s: GameState): PlateOffer[] {
  return ([1, 2, 3] as const).map((step) => {
    const { hunger, cost } = cookedPlate(s, step);
    return { step, hunger, cost, affordable: s.stats.money >= cost };
  });
}

/**
 * Coffee haste (5.1, 5.3): less than 1.5 h after the last completed coffee (the last entry of the
 * coffee log, which every completed coffee joins). Exactly 1.5 h later it is over.
 */
export function inCoffeeHaste(s: GameState, at: number): boolean {
  const last = s.coffeeLog[s.coffeeLog.length - 1];
  return last !== undefined && at < last + COFFEE_HASTE.windowMs;
}

/** An activity's duration at this Happiness, in whole minutes, with exact integer arithmetic. */
function pacedDurationMs(ms: number, happiness: number): number {
  const minutes = ms / MINUTE_MS;
  if (!Number.isInteger(minutes)) throw new Error(`An activity lasts whole minutes, not ${minutes}`);
  const { fast, slow } = ACTIVITY_PACE;
  if (happiness >= ACTIVITY_PACE.fastFromHappiness) return Math.floor((minutes * fast.num) / fast.den) * MINUTE_MS;
  if (happiness < ACTIVITY_PACE.slowBelowHappiness) return Math.ceil((minutes * slow.num) / slow.den) * MINUTE_MS;
  return ms;
}

function baseDurationMs(s: GameState, id: ActionId): number {
  if (isFood(id)) return FOOD[id].durationMs;
  switch (id) {
    case 'powerNap':
      return POWER_NAP.durationMs;
    case 'bath':
      return BATH.durationMs;
    case 'washHands':
      return WASH_HANDS.durationMs;
    case 'perfume':
      return PERFUME.durationMs;
    case 'reading':
      return READING.durationMs;
    case 'videoGames':
      return VIDEO_GAMES.durationMs;
    case 'workout':
      return s.petType === 'active' ? WORKOUT_ACTIVE.durationMs : WORKOUT.durationMs;
    case 'arts':
      return s.petType === 'artistic' ? ARTS_ARTISTIC.durationMs : ARTS.durationMs;
    case 'walk':
      return WALK.durationMs;
    case 'gardening':
      return GARDENING.durationMs;
    case 'meditation':
      return MEDITATION.durationMs;
    case 'doctor':
      return DOCTOR.durationMs;
    case 'therapy':
      return THERAPY.durationMs;
    case 'vitamins':
      return VITAMINS.durationMs;
    case 'hospital':
      return HOSPITAL.durationMs;
    case 'deskJob':
      return DESK_JOB.durationMs;
    case 'manualLabor':
      return MANUAL_LABOR.durationMs;
    case 'busking':
      return BUSKING.durationMs;
    case 'influencer':
      return INFLUENCER.durationMs;
    case 'restaurant':
      return RESTAURANT.durationMs;
    case 'cinema':
      return CINEMA.durationMs;
    case 'drinks':
      return DRINKS.durationMs;
    case 'barber':
      return BARBER.durationMs;
    case 'spa':
      return SPA.durationMs;
  }
}

/**
 * Cooldown started when the action completes (0 = none), for the current pet type and, for manual
 * labor, the current Fitness.
 */
export function actionCooldownMs(s: GameState, id: ActionId): number {
  if (isFood(id)) return FOOD[id].cooldownMs;
  switch (id) {
    case 'powerNap':
      return POWER_NAP.cooldownMs;
    case 'bath':
      return 0;
    case 'washHands':
      return WASH_HANDS.cooldownMs;
    case 'perfume':
      return PERFUME.cooldownMs;
    case 'reading':
      return READING.cooldownMs;
    case 'videoGames':
      return VIDEO_GAMES.cooldownMs;
    case 'workout':
      // A burger's stored cut shortens it (5.3), for every type.
      return WORKOUT.cooldownMs - (s.workoutCutStored ? BURGER_WORKOUT_CUT_MS : 0);
    case 'arts':
      return s.petType === 'artistic' ? ARTS_ARTISTIC.cooldownMs : ARTS.cooldownMs;
    case 'walk':
      return WALK.cooldownMs;
    case 'gardening':
      return GARDENING.cooldownMs;
    case 'meditation':
      return MEDITATION.cooldownMs;
    case 'doctor':
      return DOCTOR.cooldownMs;
    case 'therapy':
      return THERAPY.cooldownMs;
    case 'vitamins':
      return VITAMINS.cooldownMs;
    case 'hospital':
      return HOSPITAL.cooldownMs;
    case 'deskJob':
      return DESK_JOB.cooldownMs;
    case 'manualLabor':
      return manualLaborCooldownMs(s.stats.fitness);
    case 'busking':
      return BUSKING.cooldownMs;
    case 'influencer':
      return INFLUENCER.cooldownMs;
    case 'restaurant':
      return RESTAURANT.cooldownMs;
    case 'cinema':
      return CINEMA.cooldownMs;
    case 'drinks':
      return DRINKS.cooldownMs;
    case 'barber':
      return BARBER.cooldownMs;
    case 'spa':
      return SPA.cooldownMs;
  }
}

/**
 * Money charged when the action completes (checked at the start, 5.1). The food's and the doctor's
 * prices follow the birthday cakes that have played (5.3, 5.7, 8.5). A cake only plays when the pet
 * is free, so the price read at the start for the check is the one charged at completion. The drinks with
 * friends are the exception: this is the most they can cost, and the evening sets the price charged.
 */
export function actionCost(s: GameState, id: ChoiceId): number {
  // One price per count of cakes played (0 to AGE_STEP_YEARS.length): checked by the tests
  // 'food: one price per age step' in actions-food.test.ts and 'doctor: one price per age step
  // reached' in actions-activities-work.test.ts.
  if (isFood(id)) return FOOD[id].costByAgeStep[s.birthdaysCelebrated]!;
  // The cheapest plate: with less, there is nothing to eat (5.3).
  if (id === 'cooking') return cookedPlate(s, 1).cost;
  if (id === 'perfume') return PERFUME.cost;
  if (id === 'doctor') return DOCTOR.costByAgeStep[s.birthdaysCelebrated]!;
  if (id === 'therapy') return THERAPY.cost;
  if (id === 'vitamins') return VITAMINS.cost;
  if (id === 'restaurant') return RESTAURANT.cost;
  if (id === 'cinema') return CINEMA.cost;
  if (id === 'drinks') return DRINKS.cost[1];
  if (id === 'barber') return BARBER.cost;
  if (id === 'spa') return SPA.cost;
  return 0;
}

/** The lowest and the highest price of an action (9.3): the same, but for the drinks with friends and the plates of cooking. */
export function actionPriceRange(s: GameState, id: ChoiceId): readonly [number, number] {
  if (id === 'drinks') return DRINKS.cost;
  if (id === 'cooking') return [cookedPlate(s, 1).cost, cookedPlate(s, COOKING.finishedStep).cost];
  const cost = actionCost(s, id);
  return [cost, cost];
}

// ---------- Availability and refusals (5.2) ----------

/** Activities (5.6, the board games included), work (5.8) and outings (5.9): refused at Hygiene 0, except the artistic type's arts and busking. */
const DIRTY_REFUSED: ReadonlySet<ChoiceId> = new Set<ChoiceId>([...ACTIVITIES, 'boardGames', ...WORK, ...OUTINGS]);
const DIRTY_ALLOWED_ARTISTIC: ReadonlySet<ChoiceId> = new Set<ChoiceId>(['arts', 'busking']);
/** Active type: refused while Energy > ACTIVE_CALM_MAX_ENERGY (6). */
const ACTIVE_TOO_ENERGETIC: ReadonlySet<ChoiceId> = new Set<ChoiceId>([
  'reading',
  'videoGames',
  'boardGames',
  'arts',
  'meditation',
]);

function refusedWhenDirty(s: GameState, id: ChoiceId): boolean {
  if (s.stats.hygiene > 0 || !DIRTY_REFUSED.has(id)) return false;
  return !(s.petType === 'artistic' && DIRTY_ALLOWED_ARTISTIC.has(id));
}

/** Why the pet refuses to eat (5.2), or null. `meal` is false for a drink, allowed at full Hunger. */
function foodRefusal(s: GameState, meal: boolean): RefusalReason | null {
  const { hunger, happiness } = s.stats;
  if (meal && hunger >= STAT_MAX) return 'hunger-full';
  // Too sad to eat, unless starving (4.3).
  if (happiness <= FOOD_REFUSAL_SAD.maxHappiness && hunger >= FOOD_REFUSAL_SAD.minHunger) return 'too-sad-to-eat';
  if (s.petType === 'anorexic' && hunger >= hungerMaxAt(s.petType, happiness)) return 'anorexic-hunger';
  // Ill, and as full as the illness allows (4.10): the meal would be wasted.
  if (meal && s.ill === 'hunger' && hunger >= illnessCap(s, 'hunger')) return 'ill-capped';
  return null;
}

/**
 * Why the pet refuses this action right now (head shake), or null. Ignores busy, asleep,
 * cooldowns and money (an action the pet can't afford is greyed out instead, see actionStatus).
 */
export function actionRefusal(s: GameState, id: ChoiceId): RefusalReason | null {
  const { stats } = s;
  if (isFood(id) || isMeal(id)) {
    const refusal = foodRefusal(s, isMeal(id));
    if (refusal) return refusal;
  }
  switch (id) {
    case 'powerNap':
      if (stats.energy >= napEnergyLimit(s)) return 'nap-energy-too-high';
      break;
    case 'videoGames':
      if (s.petType === 'artistic') return 'not-allowed-for-type';
      break;
    case 'workout':
      if (stats.hunger < WORKOUT.minHunger) return 'too-hungry';
      break;
    case 'doctor':
    case 'hospital':
      // A pet they can cure is let in at any Health (5.7): an ill one, and by the doctor a sneezing one.
      if (stats.health >= STAT_MAX && s.ill === null && !(id === 'doctor' && s.sneezing)) return 'health-full';
      break;
    case 'therapy':
      if (stats.happiness >= STAT_MAX) return 'happiness-full';
      if (s.ill === 'happiness' && stats.happiness >= illnessCap(s, 'happiness')) return 'ill-capped';
      break;
  }
  // Type refusals come before the Hygiene-0 refusal.
  if (s.petType === 'active' && ACTIVE_TOO_ENERGETIC.has(id) && stats.energy > ACTIVE_CALM_MAX_ENERGY) {
    return 'too-energetic';
  }
  if (refusedWhenDirty(s, id)) return 'too-dirty';
  return null;
}

/** The action exists for this pet: some only from the adult or the old birthday cake (5.3, 8.5). */
export function actionOffered(s: GameState, id: ChoiceId): boolean {
  return isMinigame(id) || s.birthdaysCelebrated >= (OFFERED_FROM_STEP[id] ?? 0);
}

/**
 * A chosen action waits instead of starting (5.1): an adult that is busy with a timed action or in bed,
 * or already has something waiting, so nothing jumps ahead. Nothing waits for the end of a minigame.
 */
export function joinsQueue(s: GameState): boolean {
  return queueSlots(s) > 0 && (s.action !== null || s.inBed || s.queue.length > 0);
}

/** On cooldown or too expensive at `now` (5.2): greyed out, the cooldown first. Null if neither. */
function greyedOut(s: GameState, now: number, id: ChoiceId): ActionStatus | null {
  const readyAt = s.cooldownUntil[id];
  if (readyAt !== undefined && now < readyAt) return { kind: 'cooldown', readyAt };
  return unaffordable(s, id);
}

function unaffordable(s: GameState, id: ChoiceId): ActionStatus | null {
  const cost = actionCost(s, id);
  return s.stats.money < cost ? { kind: 'unaffordable', cost } : null;
}

/**
 * What can be known now about the turn of `id` if it joined the queue (5.1): whether its cooldown
 * will still be running, and whether a job before it can earn its price. The time of its turn is what is
 * left of the running action, then the lengths of the waiting ones as they would be now.
 */
function turnOutlook(s: GameState, now: number, id: ActionId): { tooSoon: boolean; mayEarn: boolean } {
  // Nobody knows how long the pet sleeps, so no cooldown counts behind the bed.
  let turn = now;
  let readyAt = s.inBed ? 0 : (s.cooldownUntil[id] ?? 0);
  let mayEarn = false;
  const pass = (item: RunningActionId, end: number): void => {
    turn = end;
    if (item !== 'cookedMeal' && WORK.has(item)) mayEarn = true;
    // A burger, or a finished recipe, takes its 2 h off the running workout cooldown, unless it has had a cut (5.3).
    const cuts = item === 'burger' || (item === 'cookedMeal' && s.action?.dish?.step === COOKING.finishedStep);
    const uncut = readyAt === s.cooldownUntil.workout && readyAt !== s.workoutCutCooldownEnd;
    if (cuts && id === 'workout' && uncut) readyAt -= BURGER_WORKOUT_CUT_MS;
    if (item === id) readyAt = end + actionCooldownMs(s, id);
  };
  if (s.action) pass(s.action.id, s.action.endsAt);
  for (const item of s.queue) {
    if (item === 'bed') readyAt = 0;
    else pass(item, turn + actionDurationMs(s, item, turn));
  }
  return { tooSoon: turn < readyAt, mayEarn };
}

/**
 * Whether `id` can join the queue at `now` (5.1): only what can't possibly work at its turn is greyed
 * out. The price counts against the money the pet has now, unless a job comes first. What the pet
 * would refuse is only checked when its turn comes.
 */
function queueStatus(s: GameState, now: number, id: ActionId): ActionStatus {
  const { tooSoon, mayEarn } = turnOutlook(s, now, id);
  if (tooSoon) {
    const ahead = s.action?.id === id || s.queue.includes(id);
    return ahead
      ? { kind: 'unavailable', reason: 'already-queued' }
      : { kind: 'cooldown', readyAt: s.cooldownUntil[id]! };
  }
  const grey = mayEarn ? null : unaffordable(s, id);
  if (grey) return grey;
  if (s.queue.length >= queueSlots(s)) return { kind: 'unavailable', reason: 'queue-full' };
  return { kind: 'available' };
}

/**
 * What the actions menu shows for `id` at `now`: whether it can start, or join the queue while an
 * adult is busy or in bed (5.1; a minigame can't wait). Read-only: call it on a state that has already been advanced to `now` (any
 * command or `advanceTo` does that).
 */
export function actionStatus(s: GameState, now: number, id: ChoiceId): ActionStatus {
  if (s.phase !== 'alive') return { kind: 'unavailable', reason: 'not-alive' };
  if (!actionOffered(s, id)) return { kind: 'unavailable', reason: 'too-young' };
  if (joinsQueue(s)) {
    if (isMinigame(id)) return { kind: 'unavailable', reason: s.inBed ? 'asleep' : 'busy' };
    return queueStatus(s, now, id);
  }
  if (isBusy(s)) return { kind: 'unavailable', reason: 'busy' };
  if (isAsleep(s)) return { kind: 'unavailable', reason: 'asleep' };
  return startStatus(s, now, id);
}

/** Whether a free pet can start `id` at `now` (5.2). Greyed out is checked before every refusal, so it wins over them. */
function startStatus(s: GameState, now: number, id: ChoiceId): ActionStatus {
  const grey = greyedOut(s, now, id);
  if (grey) return grey;
  const reason = actionRefusal(s, id);
  return reason ? { kind: 'refused', reason } : { kind: 'available' };
}

/**
 * The same for going to bed (5.4): whether the pet can go now, or the bed can join the queue while an
 * adult is busy (5.1, once). In bed it isn't offered: see wakeUp.
 */
export function bedStatus(s: GameState): ActionStatus {
  if (s.phase !== 'alive') return { kind: 'unavailable', reason: 'not-alive' };
  if (s.inBed) return { kind: 'unavailable', reason: 'asleep' };
  if (joinsQueue(s)) {
    if (s.queue.includes('bed')) return { kind: 'unavailable', reason: 'already-queued' };
    if (s.queue.length >= queueSlots(s)) return { kind: 'unavailable', reason: 'queue-full' };
    return { kind: 'available' };
  }
  if (isBusy(s)) return { kind: 'unavailable', reason: 'busy' };
  return freeBedStatus(s);
}

/** Whether a free pet can go to bed (5.4). */
function freeBedStatus(s: GameState): ActionStatus {
  if (s.stats.energy >= bedEnergyLimit(s)) return { kind: 'refused', reason: 'energy-too-high' };
  return { kind: 'available' };
}

/** Why an action that isn't available can't be done, as a command's refusal. */
export function statusRefusal(status: Exclude<ActionStatus, { kind: 'available' }>): RefusalReason {
  switch (status.kind) {
    case 'unavailable':
    case 'refused':
      return status.reason;
    case 'cooldown':
      return 'cooldown';
    case 'unaffordable':
      return 'not-enough-money';
  }
}

export interface BusyInfo {
  action: RunningActionId;
  startedAt: number;
  endsAt: number;
  remainingMs: number;
  /** 1 at the start, 0 at the end: the pie clock of 9.4. */
  fractionRemaining: number;
}

export function busyInfo(s: GameState, now: number): BusyInfo | null {
  const a = s.action;
  if (!a) return null;
  const total = a.endsAt - a.startedAt;
  const remainingMs = Math.min(total, Math.max(0, a.endsAt - now));
  return {
    action: a.id,
    startedAt: a.startedAt,
    endsAt: a.endsAt,
    remainingMs,
    fractionRemaining: total > 0 ? remainingMs / total : 0,
  };
}

// ---------- Start, progress, completion ----------

/** Manual labor pay malus (5.8): 1 coin per full point of Energy below 2, measured at the start. */
export function manualLaborMalus(energy: number): number {
  return Math.max(0, Math.floor(MANUAL_LABOR.malusEnergy - energy));
}

/**
 * Manual labor pay (5.8): 1 + the Fitness bonus (+1 from Fitness 2.5, +2 at 5, the highest tier
 * reached) − the malus, never below 0. Counted in half points: Fitness is a multiple of STAT_STEP.
 */
export function manualLaborPay(fitness: number, malus: number): number {
  const bonus = highestTier(MANUAL_LABOR.fitnessPayBonus, fitness, 'fromFitness')?.bonus ?? 0;
  return Math.max(0, MANUAL_LABOR.basePay + bonus - malus);
}

/**
 * The highest tier reached: the tier with the largest `tier[key]` at or below `value`, whatever the
 * table's order, or undefined when the value is below every tier. Stats sit on the 0.5 grid, so
 * comparing them directly is exact.
 */
export function highestTier<K extends string, T extends Readonly<Record<K, number>>>(
  tiers: readonly T[],
  value: number,
  key: K,
): T | undefined {
  let best: T | undefined;
  for (const tier of tiers) {
    if (value >= tier[key] && (best === undefined || tier[key] > best[key])) best = tier;
  }
  return best;
}

/**
 * Manual labor costs (5.8): the Energy and Hunger costs of the highest `MANUAL_LABOR.costsByFitness`
 * tier reached (the table starts at Fitness 0).
 */
export function manualLaborCosts(fitness: number): { energy: number; hunger: number } {
  const tiers = MANUAL_LABOR.costsByFitness;
  const costs = highestTier(tiers, fitness, 'fromFitness') ?? tiers[0];
  return { energy: costs.energy, hunger: costs.hunger };
}

/**
 * Workout costs (4.6): the Energy, Hunger and Hygiene costs of the highest tier reached in the pet
 * type's `costsByFitness` (both tables start at Fitness 0).
 */
export function workoutCosts(type: PetType, fitness: number): { energy: number; hunger: number; hygiene: number } {
  const tiers = type === 'active' ? WORKOUT_ACTIVE.costsByFitness : WORKOUT.costsByFitness;
  const costs = highestTier<'fromFitness', (typeof tiers)[number]>(tiers, fitness, 'fromFitness') ?? tiers[0];
  return { energy: costs.energy, hunger: costs.hunger, hygiene: costs.hygiene };
}

/** Manual labor cooldown (5.8): 4 h, 15 min less per 0.5 Fitness (1 h 30 at Fitness 5). */
export function manualLaborCooldownMs(fitness: number): number {
  return MANUAL_LABOR.cooldownMs - (fitness / STAT_STEP) * MANUAL_LABOR.cooldownPerFitnessStepMs;
}

/** Start an action at `at`. The caller has checked `actionStatus` is available. */
export function beginAction(s: GameState, id: ActionId, at: number, events: SimEvent[]): void {
  run(s, id, actionDurationMs(s, id, at), null, at, events);
}

/** The pet starts eating what it cooked (5.3). The caller has checked that it can pay for it. */
export function beginCookedMeal(s: GameState, dish: CookedDish, at: number, events: SimEvent[]): void {
  run(s, 'cookedMeal', hastedMs(s, cookedPlate(s, dish.step).durationMs, at), dish, at, events);
}

function run(
  s: GameState,
  id: RunningActionId,
  lengthMs: number,
  dish: CookedDish | null,
  at: number,
  events: SimEvent[],
): void {
  const action: ActiveAction = {
    id,
    startedAt: at,
    endsAt: at + lengthMs,
    bathSteps: 0,
    laborPayMalus: id === 'manualLabor' ? manualLaborMalus(s.stats.energy) : 0,
    dish,
  };
  s.action = action;
  events.push({ type: 'actionStarted', at, action: id, endsAt: action.endsAt });
  syncConditionalTimers(s);
}

/**
 * The next waiting action's turn (5.1), when the pet is free: one it can't do is removed, with a head
 * shake if the player is there to see it, and the one after it gets its turn at once. The bed's turn
 * puts the pet to bed, and the rest waits for it to wake up. With the player there, a waiting birthday cake (8.5) plays first: `celebrateBirthday` then calls this.
 */
export function startNextQueued(s: GameState, at: number, events: SimEvent[]): void {
  if (s.phase !== 'alive' || isBusy(s) || isAsleep(s)) return;
  if (birthdayPending(s) && !s.away) return;
  while (s.queue.length > 0) {
    const item = s.queue.shift()!;
    const status = item === 'bed' ? freeBedStatus(s) : startStatus(s, at, item);
    if (status.kind === 'available') {
      if (item === 'bed') {
        enterBed(s, 'player', at, events);
        syncConditionalTimers(s);
      } else beginAction(s, item, at, events);
      return;
    }
    const reason = statusRefusal(status);
    events.push({ type: 'queueRefused', at, action: item, reason, headShake: !s.away });
  }
}

/**
 * Wall-clock ms of the next thing the current action does (a bath step or its completion). The bath's
 * steps split its own length (`endsAt − startedAt`) into BATH.steps equal parts, the last one at its end.
 */
export function nextActionEventAt(s: GameState): number {
  const a = s.action;
  if (!a) return Infinity;
  if (a.id === 'bath') {
    return Math.min(a.endsAt, a.startedAt + ((a.bathSteps + 1) * (a.endsAt - a.startedAt)) / BATH.steps);
  }
  return a.endsAt;
}

/** Process the current action's next event (see nextActionEventAt). */
export function processActionEvent(s: GameState, events: SimEvent[]): void {
  const a = s.action;
  if (!a) return;
  const at = nextActionEventAt(s);
  if (a.id === 'bath') {
    a.bathSteps += 1;
    changeStat(s, 'hygiene', BATH.hygienePerStep);
    events.push({ type: 'bathStep', at, step: a.bathSteps, hygiene: s.stats.hygiene });
    syncConditionalTimers(s);
    if (at < a.endsAt) return;
  }
  completeAction(s, at, events);
}

function completeAction(s: GameState, at: number, events: SimEvent[]): void {
  const a = s.action;
  if (!a) return;
  s.action = null;
  const before = { ...s.stats };
  const { evening, fame } = applyEffects(s, a, at, events);
  if (a.id === 'cookedMeal') s.cooldownUntil.cooking = at + COOKING.cooldownMs;
  else {
    const cooldown = actionCooldownMs(s, a.id);
    if (cooldown > 0) s.cooldownUntil[a.id] = at + cooldown;
  }
  if (a.id === 'workout' && s.workoutCutStored) {
    // The stored cut is used: this cooldown counts as cut (5.3).
    s.workoutCutStored = false;
    s.workoutCutCooldownEnd = s.cooldownUntil.workout ?? null;
  }
  const changes = statChanges(before, s.stats);
  events.push({
    type: 'actionCompleted',
    at,
    action: a.id,
    changes,
    ...(evening && { evening }),
    ...(fame && { fame }),
  });
  afterActionEnds(s, at, events);
}

/** Cancel the current action: no effect, no cost, no cooldown (a bath keeps its steps). */
export function abortAction(s: GameState, at: number, events: SimEvent[]): void {
  const a = s.action;
  if (!a) return;
  s.action = null;
  events.push({ type: 'actionCancelled', at, action: a.id });
  afterActionEnds(s, at, events);
}

/**
 * Once the pet is no longer busy (an action or a minigame has ended): a collapse waiting for it happens now, and while the player
 * is away, a tired pet goes to bed (4.5). Both clear the queue; otherwise the next waiting action starts (5.1).
 */
export function afterActionEnds(s: GameState, at: number, events: SimEvent[]): void {
  checkCollapse(s, at, events);
  checkAwayBedtime(s, at, events);
  if (checkHealthDeath(s, at, events)) return;
  // A natural death that waited for the end of the hospital's visit (5.7): the pet leaves before anything else starts,
  // unless the visit's Happiness has brought back enough years.
  if (naturalDeathDue(s)) {
    checkNaturalDeath(s, at, events);
    if (s.phase !== 'alive') return;
  }
  updateFitnessBonus(s);
  trimQueue(s, at, events);
  syncConditionalTimers(s);
  startNextQueued(s, at, events);
}

export function statChanges(before: Stats, after: Stats): Partial<Record<StatKey, number>> {
  const changes: Partial<Record<StatKey, number>> = {};
  for (const k of Object.keys(after) as StatKey[]) {
    if (after[k] !== before[k]) changes[k] = after[k] - before[k];
  }
  return changes;
}

// ---------- Effects ----------

/** Where a Happiness gain comes from: some sources go past a type's cap (4.3, 6). */
type HappinessSource =
  | 'normal'
  | 'therapy'
  | 'walk'
  | 'meditation'
  | 'boardGames'
  | 'restaurant'
  | 'drinks'
  | 'barber'
  | 'depressiveRoll'
  | 'hungerOverflow';

interface HappinessCapRule {
  cap: number;
  exempt: ReadonlySet<HappinessSource>;
  /** Sources with a higher cap of their own. */
  raised?: Partial<Record<HappinessSource, number>>;
}

const HAPPINESS_CAPS: Partial<Record<PetType, HappinessCapRule>> = {
  depressive: {
    cap: DEPRESSIVE_HAPPINESS_CAP,
    raised: {
      drinks: DEPRESSIVE_DRINKS_HAPPINESS_CAP,
      boardGames: DEPRESSIVE_HAPPINESS_CAP + BOARD_GAME.capOverflow,
    },
    exempt: new Set(['therapy', 'walk', 'meditation', 'barber', 'depressiveRoll']),
  },
  hyperphagic: {
    cap: HYPERPHAGIC_HAPPINESS_CAP,
    raised: { boardGames: HYPERPHAGIC_HAPPINESS_CAP + BOARD_GAME.capOverflow },
    exempt: new Set(['therapy', 'meditation', 'restaurant', 'drinks', 'hungerOverflow']),
  },
};

/** The most a gain from `source` can raise Happiness to, for this pet type. */
export function happinessCap(type: PetType, source: HappinessSource = 'normal'): number {
  const rule = HAPPINESS_CAPS[type];
  if (!rule || rule.exempt.has(source)) return STAT_MAX;
  return rule.raised?.[source] ?? rule.cap;
}

/**
 * Happiness gain, with the type caps (4.3): a gain crossing the cap is clamped to it, and a gain
 * at or above the cap has no effect.
 */
export function gainHappiness(s: GameState, amount: number, source: HappinessSource = 'normal'): void {
  const room = happinessCap(s.petType, source) - s.stats.happiness;
  if (room > 0) changeStat(s, 'happiness', Math.min(amount, room));
}

/** One action's completion: what the Happiness overdraft (4.3) needs to know. */
interface Completion {
  /** The overdraft has already taken Intelligence in this action (at most once). */
  overdrawn: boolean;
  /** The anorexic type's food is exempt. */
  exempt: boolean;
  /** How an evening with friends went (5.9), for the event of its end. */
  evening?: EveningMood;
  /** How a stream went (5.8), when something happened, for the event of its end. */
  fame?: FameResult;
}

/**
 * An action's Happiness cost (food, activities, work). A cost that would take Happiness strictly
 * below 0 also costs 0.5 Intelligence (flat, at most once per action, right after it). A cost that
 * lands exactly on 0 doesn't.
 */
function loseHappiness(s: GameState, amount: number, c: Completion): void {
  const overdraws = s.stats.happiness + amount < 0;
  changeStat(s, 'happiness', amount);
  if (overdraws && !c.exempt && !c.overdrawn) {
    c.overdrawn = true;
    changeStat(s, 'intelligence', HAPPINESS_OVERDRAFT_INTELLIGENCE);
  }
}

/**
 * Walk (5.6), in whole percents like ARTS: 30, plus for each of Hunger, Energy, Hygiene and Health
 * 5 at 3 or more, 10 at 4 or more (not both), plus a bonus at low Happiness (0: +70, 0.5: +40, 1: +20,
 * 1.5: +10). Can exceed 100.
 */
export function walkChance(stats: Stats): number {
  let chance = WALK.baseChance + (WALK.lowHappinessBonus[stats.happiness] ?? 0);
  for (const k of WALK.chanceStats) chance += highestTier(WALK.chanceByStat, stats[k], 'from')?.bonus ?? 0;
  return chance;
}

/**
 * Happiness one video-game session gives for a roll in [0, 1) (5.6): the bands of the pet's type,
 * the biggest gain first, so the lowest rolls give the most.
 */
export function videoGamesHappiness(type: PetType, roll: number): number {
  const bands = type === 'nerd' ? VIDEO_GAMES_NERD.happiness : VIDEO_GAMES.happiness;
  let below = 0;
  for (const band of bands) {
    below += band.chance;
    if (roll < below) return band.happiness;
  }
  return bands[bands.length - 1]!.happiness; // rounding: a roll just under 1
}

/** A job's level (5.8, display only): its stat (JOB_SKILL) in half points, 0 to 10. */
export function jobLevelAt(stat: number): number {
  return stat / STAT_STEP;
}

/** The level of this job for the pet right now (5.8), or null if `id` is not a job. */
export function jobLevel(s: GameState, id: ChoiceId): number | null {
  if (!(id in JOB_SKILL)) return null;
  return jobLevelAt(s.stats[JOB_SKILL[id as JobId]]);
}

/**
 * Percent chance that arts give +0.5 Art at this Art (5.6), for this type: the artistic type adds
 * ARTS_ARTISTIC.chanceBonus, at most 100 (6).
 */
export function artsChance(type: PetType, art: number): number {
  const chance = ARTS.chanceByArt[art / STAT_STEP];
  if (chance === undefined) throw new Error(`No arts chance for Art ${art}`);
  return type === 'artistic' ? Math.min(100, chance + ARTS_ARTISTIC.chanceBonus) : chance;
}

/** Busking pay chances (5.8): percent for 0 to 6 coins at this Art. */
export function buskingPayChances(art: number): BuskingPayRow {
  const row = BUSKING_PAY[art / STAT_STEP];
  if (!row) throw new Error(`No busking pay for Art ${art}`);
  return row;
}

/**
 * Coins one busk pays for a roll in [0, 1) at this Art (5.8). The lowest rolls pay the most: the
 * 6-coin band comes first, then 5, and so on down to 1, and the rest pays nothing.
 */
export function buskingPay(art: number, roll: number): number {
  const chances = buskingPayChances(art);
  let below = 0;
  for (let coins = chances.length - 1; coins > 0; coins--) {
    below += chances[coins]!;
    if (roll * 100 < below) return coins;
  }
  return 0;
}

/**
 * Busking Energy comes in pairs (5.8): a busk within 12 h of the last unpaired free one costs 0.5
 * Energy (through changeStat, so it overflows and can collapse) and pairs with it; any other busk
 * is free and becomes the unpaired one. A busk exactly 12 h later counts as free.
 */
function buskingEnergy(s: GameState, at: number): void {
  if (s.unpairedBuskAt !== null && at < s.unpairedBuskAt + BUSKING.pairWindowMs) {
    changeStat(s, 'energy', BUSKING.pairEnergy);
    s.unpairedBuskAt = null;
  } else {
    s.unpairedBuskAt = at;
  }
}

/**
 * Overeating Fitness comes in pairs (4.2): an overeat within 6 h of the last unpaired free one costs
 * 0.5 Fitness and pairs with it; any other is free and becomes the unpaired one. An overeat exactly
 * 6 h later counts as free. Returns the Fitness lost.
 */
function overeatFitnessLoss(s: GameState, at: number): number {
  if (s.unpairedOvereatAt !== null && at < s.unpairedOvereatAt + OVEREAT.pairWindowMs) {
    changeStat(s, 'fitness', -OVEREAT.fitnessLoss);
    s.unpairedOvereatAt = null;
    return OVEREAT.fitnessLoss;
  }
  s.unpairedOvereatAt = at;
  return 0;
}

/** One random number: a value from `min` to `max`, both included, every `step` as likely. */
function rollRange(h: RngHolder, [min, max]: readonly [number, number], step = STAT_STEP): number {
  return min + randomInt(h, 0, (max - min) / step) * step;
}

function pay(s: GameState, coins: number): void {
  s.stats.money = Math.max(0, s.stats.money + coins);
}

/**
 * A bonus given at most once per `windowMs`, counted from the last time it was given (`lastAt`):
 * the time it can be given again, or null when it never was (ready now).
 */
export function bonusReadyAt(lastAt: number | null, windowMs: number): number | null {
  return lastAt === null ? null : lastAt + windowMs;
}

export function bonusAvailable(lastAt: number | null, at: number, windowMs: number): boolean {
  const ready = bonusReadyAt(lastAt, windowMs);
  return ready === null || at >= ready;
}

/** The Hygiene cost of an action that ends at `at` (4.4): meals, workouts, jobs, outings. None while perfumed. `amount` is negative. */
function loseHygiene(s: GameState, amount: number, at: number): void {
  if (!isPerfumed(s, at)) changeStat(s, 'hygiene', amount);
}

/** A meal's Hygiene (4.4): −1 now, −0.5 more 30 min later, applied by the minute step. */
function mealHygiene(s: GameState, at: number): void {
  loseHygiene(s, -MEAL_HYGIENE.cost, at);
  s.mealHygieneDue.push(at + MEAL_HYGIENE.delayMs);
}

/** Hunger overflow (4.2): what a meal going over the maximum by any amount does, after its own effects. */
function hungerOverflow(s: GameState, c: Completion): void {
  if (s.petType === 'hyperphagic') gainHappiness(s, HUNGER_OVERFLOW_HAPPINESS_HYPERPHAGIC, 'hungerOverflow');
  if (s.petType === 'anorexic') loseHappiness(s, HUNGER_OVERFLOW_HAPPINESS_ANOREXIC, c);
}

function eat(s: GameState, id: FoodId, at: number, events: SimEvent[], c: Completion): void {
  const food = { hunger: FOOD[id].hunger, cost: actionCost(s, id), meal: isMeal(id) };
  takeFood(s, food, at, events, c, () => {
    switch (id) {
      case 'coffee':
        changeStat(s, 'energy', COFFEE_ENERGY);
        drinkCoffee(s, at);
        break;
      case 'cake':
        if (bonusAvailable(s.cakeBonusAt, at, CAKE_BONUS.windowMs)) {
          gainHappiness(s, CAKE_BONUS.happiness);
          s.cakeBonusAt = at;
        }
        eatCake(s, at);
        break;
      case 'salad':
        if (bonusAvailable(s.saladBonusAt, at, SALAD_BONUS.windowMs)) {
          changeStat(s, 'health', SALAD_BONUS.health);
          s.saladBonusAt = at;
        }
        break;
      case 'ketchup':
        loseHappiness(s, KETCHUP_HAPPINESS, c);
        break;
      case 'burger':
        cutWorkoutCooldown(s, at);
        break;
      case 'potato':
      case 'water':
        break;
    }
  });
}

/** The end of a cooked dish (5.3): a meal, and after a finished recipe its Energy, the burger's cut and the craving. */
function eatDish(s: GameState, { recipe, step }: CookedDish, at: number, events: SimEvent[], c: Completion): void {
  const { hunger, cost } = cookedPlate(s, step);
  takeFood(s, { hunger, cost, meal: true }, at, events, c, () => {
    if (step !== COOKING.finishedStep) return;
    changeStat(s, 'energy', COOKING.finishedEnergy);
    cutWorkoutCooldown(s, at);
    if (s.craving?.metAt === null && s.craving.recipe === recipe) {
      gainHappiness(s, COOKING.craving.happiness);
      s.craving.metAt = at;
    }
  });
}

/**
 * What every meal and drink at home does (4.2, 4.4, 5.3). `own`: the item's own effects, after its Hunger and
 * before the overflow.
 */
function takeFood(
  s: GameState,
  food: { hunger: number; cost: number; meal: boolean },
  at: number,
  events: SimEvent[],
  c: Completion,
  own: () => void,
): void {
  // The anorexic maximum is its cap before the meal's own effects. The hard cap still applies
  // afterwards: a Happiness loss below (ketchup, the overflow) cuts Hunger to the new cap. So does the
  // illness's cap (4.10), which the meal rules don't look at.
  const max = hungerMaxAt(s.petType, s.stats.happiness);
  pay(s, -food.cost);
  if (food.meal) mealHygiene(s, at);

  const hunger = s.stats.hunger;
  const target = hunger + food.hunger;
  // Overeating only counts against a maximum of 5: below it, the anorexic cap just cuts the meal.
  // Meals only: a drink is allowed at Hunger 5 and never costs Fitness (4.2).
  if (food.meal && max === STAT_MAX && target >= max + OVEREAT.margin) {
    events.push({ type: 'overate', at, fitnessLoss: overeatFitnessLoss(s, at) });
  }
  changeStat(s, 'hunger', Math.max(hunger, Math.min(target, max)) - hunger);
  own();
  if (food.meal && target > max) hungerOverflow(s, c);
}

/**
 * The restaurant (5.9): a meal that fills the pet to its maximum, and always goes half a point over it. The
 * Happiness first: it raises the anorexic maximum, unlike a meal at home.
 */
function dine(s: GameState, at: number, c: Completion): void {
  pay(s, -actionCost(s, 'restaurant'));
  gainHappiness(s, RESTAURANT.happiness, 'restaurant');
  changeStat(s, 'hunger', hungerMaxAt(s.petType, s.stats.happiness) - s.stats.hunger);
  changeStat(s, 'energy', RESTAURANT.energy);
  mealHygiene(s, at);
  hungerOverflow(s, c);
}

/**
 * A stream's completion (5.8), in this order: the pay and the burnout read the Fame from before the
 * roll; the roll (always drawn) changes it; then the costs, the burnout, and the count of its decay
 * starts over (4.11; it runs from the adult cake, so it is set).
 */
function stream(s: GameState, at: number, c: Completion): void {
  const before = s.stats.fame;
  pay(s, Math.floor(before));
  const result = streamResult(before, randomFloat(s));
  if (result) {
    changeStat(s, 'fame', FAME_CHANGE[result]);
    c.fame = result;
  }
  changeStat(s, 'hunger', INFLUENCER.hunger);
  loseHygiene(s, INFLUENCER.hygiene, at);
  if (before >= INFLUENCER.burnout.atFame) loseHappiness(s, INFLUENCER.burnout.happiness, c);
  s.timers.fameDecay = 0;
}

/** What one evening with friends costs and gives (5.9). */
export interface Evening {
  mood: EveningMood;
  coins: number;
  happiness: number;
  energy: number;
  hunger: number;
}

/**
 * An evening with friends (5.9): always 5 random numbers, in this order: the evening, its price, Happiness,
 * Energy and Hunger.
 */
export function rollDrinks(h: RngHolder): Evening {
  const [quiet, good, wild] = DRINKS.evenings;
  const roll = randomFloat(h) * 100;
  const evening = roll < quiet.chance ? quiet : roll < quiet.chance + good.chance ? good : wild;
  return {
    mood: evening.mood,
    coins: rollRange(h, evening.cost, 1),
    happiness: rollRange(h, evening.happiness),
    energy: rollRange(h, evening.energy),
    hunger: rollRange(h, evening.hunger),
  };
}

/**
 * Drinks with friends (5.9). Not a meal, so never through `eat`, and what the pet drinks is only a picture: no
 * coffee is counted. The Happiness first: it raises the anorexic Hunger cap and a sad pet's Energy cap.
 */
function goForDrinks(s: GameState, at: number, c: Completion): void {
  const evening = rollDrinks(s);
  c.evening = evening.mood;
  pay(s, -evening.coins);
  gainHappiness(s, evening.happiness, 'drinks');
  changeStat(s, 'hunger', evening.hunger);
  changeStat(s, 'energy', evening.energy);
  changeStat(s, 'health', DRINKS.health);
  loseHygiene(s, DRINKS.hygiene, at);
}

/**
 * Burger and the workout (5.3): a running workout cooldown that hasn't had a cut ends
 * BURGER_WORKOUT_CUT_MS earlier, never before `at` (the rest is lost). With none running, the cut is
 * stored for the next workout. Nothing while a cut is stored or once the running cooldown is cut.
 */
function cutWorkoutCooldown(s: GameState, at: number): void {
  const end = s.cooldownUntil.workout;
  if (end !== undefined && end > at) {
    if (end === s.workoutCutCooldownEnd) return;
    s.cooldownUntil.workout = Math.max(at, end - BURGER_WORKOUT_CUT_MS);
    s.workoutCutCooldownEnd = s.cooldownUntil.workout;
  } else s.workoutCutStored = true;
}

/** What a burger's cut is doing at `now` (5.3): stored for the next workout, used on the running cooldown, or neither. */
export function workoutCutState(s: GameState, now: number): 'stored' | 'used' | 'none' {
  if (s.workoutCutStored) return 'stored';
  const end = s.cooldownUntil.workout;
  return end !== undefined && now < end && end === s.workoutCutCooldownEnd ? 'used' : 'none';
}

/**
 * Too much coffee (5.3): with 3+ coffees completed in the previous 24 h, this one starts (or
 * restarts) the 6 h coffee rush (4.5); with 4+, it also costs Health.
 */
function drinkCoffee(s: GameState, at: number): void {
  const since = at - COFFEE_OVERDOSE.windowMs;
  s.coffeeLog = s.coffeeLog.filter((t) => t > since);
  if (s.coffeeLog.length >= COFFEE_RUSH.fromCount) s.coffeeRushUntil = at + COFFEE_RUSH.durationMs;
  if (s.coffeeLog.length >= COFFEE_OVERDOSE.freeCount) changeStat(s, 'health', COFFEE_OVERDOSE.health);
  s.coffeeLog.push(at);
}

/**
 * Cake overindulgence (5.3): with 2+ cakes completed in the previous 6 h, this one costs Fitness, or Health when
 * no Fitness is left (it can kill, like too much coffee). Every completed cake is logged, the costly ones too.
 * Stacks with the overeating penalty, which has already been taken.
 */
function eatCake(s: GameState, at: number): void {
  const since = at - CAKE_OVERINDULGENCE.windowMs;
  s.cakeLog = s.cakeLog.filter((t) => t > since);
  if (s.cakeLog.length >= CAKE_OVERINDULGENCE.freeCount) {
    if (s.stats.fitness > 0) changeStat(s, 'fitness', CAKE_OVERINDULGENCE.fitness);
    else changeStat(s, 'health', CAKE_OVERINDULGENCE.healthAtNoFitness);
  }
  s.cakeLog.push(at);
}

/** Coffees completed in the 24 h before `now` (what the next coffee's Health cost depends on). */
export function recentCoffees(s: GameState, now: number): number {
  return s.coffeeLog.filter((t) => t > now - COFFEE_OVERDOSE.windowMs).length;
}

/**
 * The type's extra roll after every completed activity (6), drawn after the action's own roll,
 * always drawn even when it can't change anything.
 */
export function activityTypeRoll(s: GameState): void {
  if (s.petType === 'depressive') {
    if (randomFloat(s) < DEPRESSIVE_ACTIVITY_ROLL.chance) {
      gainHappiness(s, DEPRESSIVE_ACTIVITY_ROLL.happiness, 'depressiveRoll');
    }
  } else if (s.petType === 'nerd') {
    if (randomFloat(s) < NERD_ACTIVITY_ROLL.chance) {
      changeStat(s, 'intelligence', NERD_ACTIVITY_ROLL.intelligence);
      restartIntelligenceDecay(s);
    }
  }
}

/** Something trained the mind (4.7): an old pet's 12 h start again. The timer is off before the old cake. */
export function restartIntelligenceDecay(s: GameState): void {
  if (s.timers.intelligenceDecay !== null) s.timers.intelligenceDecay = 0;
}

function applyEffects(s: GameState, a: ActiveAction, at: number, events: SimEvent[]): Completion {
  // The anorexic type's food never overdraws (4.3, 6).
  const c: Completion = { overdrawn: false, exempt: isMeal(a.id) && s.petType === 'anorexic' };
  if (isFood(a.id)) {
    eat(s, a.id, at, events, c);
    return c;
  }
  if (a.id === 'cookedMeal') {
    eatDish(s, a.dish!, at, events, c);
    return c;
  }
  applyActionEffects(s, a, at, events, c);
  if (isActivity(a.id)) activityTypeRoll(s);
  return c;
}

/**
 * What a visit to the doctor or the hospital gives (5.7), after its cure, which frees the capped stat. The Happiness
 * first: it lifts the Energy cap and the anorexic Hunger's. Ordinary gains: every cap holds, and the Hunger isn't a meal.
 */
function careForAll(s: GameState, care: { health: number; others: number }): void {
  gainHappiness(s, care.others);
  for (const stat of ['hunger', 'hygiene', 'energy'] as const) changeStat(s, stat, care.others);
  changeStat(s, 'health', care.health);
}

function applyActionEffects(s: GameState, a: ActiveAction, at: number, events: SimEvent[], c: Completion): void {
  const type = s.petType;
  const id = a.id;
  if (isFood(id) || id === 'cookedMeal') return;
  switch (id) {
    case 'powerNap':
      changeStat(s, 'energy', POWER_NAP.energy);
      return;
    case 'bath':
      return; // applied step by step
    case 'washHands':
      changeStat(s, 'hygiene', WASH_HANDS.hygiene);
      return;
    case 'perfume':
      pay(s, -actionCost(s, 'perfume'));
      s.perfumedUntil = at + PERFUME.protectionMs;
      return;
    case 'reading':
      changeStat(s, 'intelligence', READING.intelligence);
      gainHappiness(s, READING.happiness);
      restartIntelligenceDecay(s);
      return;
    case 'videoGames':
      // One roll, always drawn; the type caps apply (5.6, 6).
      gainHappiness(s, videoGamesHappiness(type, randomFloat(s)));
      restartIntelligenceDecay(s);
      return;
    case 'workout': {
      // The costs read the Fitness from before the workout's own gain (4.6).
      const costs = workoutCosts(type, s.stats.fitness);
      changeStat(s, 'fitness', WORKOUT.fitness);
      changeStat(s, 'energy', costs.energy);
      changeStat(s, 'hunger', costs.hunger);
      loseHygiene(s, costs.hygiene, at);
      if (type === 'active') gainHappiness(s, WORKOUT_ACTIVE.happiness);
      s.timers.fitnessDecay = 0; // counted from the last completed exercise (4.6)
      return;
    }
    case 'arts': {
      // One roll, always drawn (even at Art 5), against the chance for the Art at completion. The
      // artistic type gets Happiness on the same roll. No Energy cost, for every type (5.6).
      if (randomFloat(s) * 100 < artsChance(type, s.stats.art)) {
        changeStat(s, 'art', ARTS.art);
        if (type === 'artistic') gainHappiness(s, ARTS_ARTISTIC.happiness);
      }
      return;
    }
    case 'walk': {
      // One roll, always drawn. Chance from the stats at completion (the walk has no other effect),
      // in whole percents, compared like the arts. Nerd: the same roll gives −0.5 Happiness in
      // [p, p + 30), and leaves the consolation alone.
      const p = walkChance(s.stats);
      const roll = randomFloat(s) * 100;
      if (roll < p) gainHappiness(s, WALK.happiness, 'walk');
      else if (type === 'nerd' && roll < p + NERD_WALK_BAD.chance) loseHappiness(s, NERD_WALK_BAD.happiness, c);
      else if (bonusAvailable(s.walkConsolationAt, at, WALK.consolation.windowMs)) {
        gainHappiness(s, WALK.consolation.happiness, 'walk');
        s.walkConsolationAt = at;
      }
      return;
    }
    case 'gardening':
      changeStat(s, 'health', GARDENING.health);
      gainHappiness(s, GARDENING.happiness);
      return;
    case 'meditation':
      changeStat(s, 'health', MEDITATION.health);
      gainHappiness(s, MEDITATION.happiness, 'meditation');
      restartIntelligenceDecay(s);
      return;
    case 'doctor':
      pay(s, -actionCost(s, 'doctor')); // the cakes played (5.7), the same as at the start
      cureIllness(s, 'doctor', at, events);
      careForAll(s, DOCTOR);
      return;
    case 'therapy':
      pay(s, -actionCost(s, 'therapy'));
      gainHappiness(s, type === 'depressive' ? THERAPY_DEPRESSIVE_HAPPINESS : THERAPY.happiness, 'therapy');
      return;
    case 'vitamins':
      pay(s, -actionCost(s, 'vitamins'));
      changeStat(s, 'health', VITAMINS.health);
      s.protectedUntil = at + VITAMINS.protectionMs;
      stopSneezing(s, 'vitamins', at, events);
      return;
    case 'hospital':
      cureIllness(s, 'hospital', at, events);
      careForAll(s, HOSPITAL);
      return;
    case 'deskJob':
      // The pay comes first: it uses the Intelligence from before any overdraft.
      pay(s, DESK_JOB.basePay + Math.floor(s.stats.intelligence));
      changeStat(s, 'energy', DESK_JOB.energy);
      loseHygiene(s, DESK_JOB.hygiene, at);
      if (type === 'artistic') loseHappiness(s, WORK_ARTISTIC_HAPPINESS, c);
      return;
    case 'manualLabor': {
      pay(s, manualLaborPay(s.stats.fitness, a.laborPayMalus));
      const costs = manualLaborCosts(s.stats.fitness);
      changeStat(s, 'energy', costs.energy);
      changeStat(s, 'hunger', costs.hunger);
      loseHygiene(s, MANUAL_LABOR.hygiene, at);
      if (type === 'nerd') loseHappiness(s, MANUAL_LABOR_NERD_HAPPINESS, c);
      if (type === 'artistic') loseHappiness(s, WORK_ARTISTIC_HAPPINESS, c);
      s.timers.fitnessDecay = 0; // counts as exercise, no Fitness gain (4.6)
      return;
    }
    case 'busking':
      pay(s, buskingPay(s.stats.art, randomFloat(s)));
      // From the adult cake, a second roll, always drawn (Fame 5 too): a talented busker gets noticed.
      if (isAdult(s) && randomFloat(s) * 100 < buskingFameChance(s.stats.art)) {
        changeStat(s, 'fame', BUSKING_FAME.fame);
        c.fame = 'climb';
      }
      buskingEnergy(s, at);
      loseHygiene(s, BUSKING.hygiene, at); // nothing at Hygiene 0 (artistic): no overflow (4.0)
      return;
    case 'influencer':
      stream(s, at, c);
      return;
    case 'restaurant':
      dine(s, at, c);
      return;
    case 'cinema':
      // The Happiness first: it raises the anorexic Hunger cap (4.2) before the popcorn. Not a meal,
      // so it never goes through `eat`.
      pay(s, -actionCost(s, 'cinema'));
      gainHappiness(s, rollRange(s, CINEMA.happiness));
      changeStat(s, 'hunger', CINEMA.hunger);
      changeStat(s, 'energy', CINEMA.energy);
      loseHygiene(s, CINEMA.hygiene, at);
      return;
    case 'drinks':
      goForDrinks(s, at, c);
      return;
    case 'barber':
      pay(s, -actionCost(s, 'barber'));
      gainHappiness(s, BARBER.happiness, 'barber');
      s.hair = rollNewHaircut(s, s.hair);
      return;
    case 'spa':
      // The Happiness first: it raises a sad pet's Energy cap (4.5) before the Energy.
      pay(s, -actionCost(s, 'spa'));
      gainHappiness(s, SPA.happiness);
      changeStat(s, 'energy', SPA.energy);
      changeStat(s, 'health', SPA.health);
      return;
  }
}

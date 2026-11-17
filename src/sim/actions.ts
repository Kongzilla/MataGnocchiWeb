import { isAsleep, isBusy } from './conditions';
import {
  ARTS,
  ARTS_ARTISTIC,
  ARTS_NERD_ENERGY,
  BATH,
  BUSKING,
  CAKE_HAPPINESS_BONUS,
  COFFEE_ENERGY,
  DEPRESSIVE_HAPPINESS_CAP,
  DESK_JOB,
  DOCTOR,
  FIT_THRESHOLD,
  FOOD,
  FOOD_BONUS_WINDOW_MS,
  FOOD_MIN_HAPPINESS,
  KETCHUP_HAPPINESS,
  MANUAL_LABOR,
  MANUAL_LABOR_ACTIVE,
  MANUAL_LABOR_NERD_HAPPINESS,
  MEAL_HYGIENE_COST,
  OVEREAT_FITNESS_LOSS,
  OVEREAT_FITNESS_LOSS_HYPERPHAGIC,
  OVEREAT_MARGIN,
  POWER_NAP,
  READING,
  SALAD_HEALTH_BONUS,
  STAT_MAX,
  STAT_STEP,
  THERAPY,
  VIDEO_GAMES,
  VIDEO_GAMES_NERD,
  WASH_HANDS,
  WORK_ARTISTIC_HAPPINESS,
  WORKOUT,
  WORKOUT_ACTIVE,
} from './constants';
import { checkHealthDeath, updateFitnessBonus } from './lifecycle';
import { randomFloat } from './rng';
import { checkCollapse } from './sleep';
import { changeStat } from './stats';
import { syncConditionalTimers } from './timers';
import type { ActionId, ActionStatus, ActiveAction, GameState, RefusalReason, SimEvent, StatKey, Stats } from './types';

// Player actions (section 5) and the type changes that affect them (section 6).

type FoodId = keyof typeof FOOD;

function isFood(id: ActionId): id is FoodId {
  return id in FOOD;
}

// ---------- Durations, cooldowns, costs ----------

/** How long an action takes, for the current pet type. */
export function actionDurationMs(s: GameState, id: ActionId): number {
  if (isFood(id)) return FOOD[id].durationMs;
  switch (id) {
    case 'powerNap':
      return POWER_NAP.durationMs;
    case 'bath':
      return BATH.durationMs;
    case 'washHands':
      return WASH_HANDS.durationMs;
    case 'reading':
      return READING.durationMs;
    case 'videoGames':
      return VIDEO_GAMES.durationMs;
    case 'workout':
      return s.petType === 'active' ? WORKOUT_ACTIVE.durationMs : WORKOUT.durationMs;
    case 'arts':
      return ARTS.durationMs;
    case 'doctor':
      return DOCTOR.durationMs;
    case 'therapy':
      return THERAPY.durationMs;
    case 'deskJob':
      return DESK_JOB.durationMs;
    case 'manualLabor':
      return MANUAL_LABOR.durationMs;
    case 'busking':
      return BUSKING.durationMs;
  }
}

/** Cooldown started when the action completes (0 = none), for the current pet type. */
export function actionCooldownMs(s: GameState, id: ActionId): number {
  if (isFood(id)) return FOOD[id].cooldownMs;
  switch (id) {
    case 'powerNap':
      return POWER_NAP.cooldownMs;
    case 'bath':
      return 0;
    case 'washHands':
      return WASH_HANDS.cooldownMs;
    case 'reading':
      return READING.cooldownMs;
    case 'videoGames':
      return VIDEO_GAMES.cooldownMs;
    case 'workout':
      return WORKOUT.cooldownMs;
    case 'arts':
      return s.petType === 'artistic' ? ARTS_ARTISTIC.cooldownMs : ARTS.cooldownMs;
    case 'doctor':
      return DOCTOR.cooldownMs;
    case 'therapy':
      return THERAPY.cooldownMs;
    case 'deskJob':
      return DESK_JOB.cooldownMs;
    case 'manualLabor':
      return MANUAL_LABOR.cooldownMs;
    case 'busking':
      return BUSKING.cooldownMs;
  }
}

/** Money charged when the action completes. */
export function actionCost(id: ActionId): number {
  if (isFood(id)) return FOOD[id].cost;
  if (id === 'doctor') return DOCTOR.cost;
  if (id === 'therapy') return THERAPY.cost;
  return 0;
}

// ---------- Availability and refusals (5.2) ----------

/** Highest Hunger a meal can reach: 5, or the current Happiness for the anorexic type (4.2, 6). */
export function hungerMax(s: GameState): number {
  return s.petType === 'anorexic' ? s.stats.happiness : STAT_MAX;
}

/** Activities (5.6) and work (5.8): refused at Hygiene 0, except the artistic type's arts and busking. */
const DIRTY_REFUSED: ReadonlySet<ActionId> = new Set<ActionId>([
  'reading',
  'videoGames',
  'workout',
  'arts',
  'deskJob',
  'manualLabor',
  'busking',
]);
const DIRTY_ALLOWED_ARTISTIC: ReadonlySet<ActionId> = new Set<ActionId>(['arts', 'busking']);

function refusedWhenDirty(s: GameState, id: ActionId): boolean {
  if (s.stats.hygiene > 0 || !DIRTY_REFUSED.has(id)) return false;
  return !(s.petType === 'artistic' && DIRTY_ALLOWED_ARTISTIC.has(id));
}

/** Why the pet refuses this action right now (head shake), or null. Ignores busy, asleep and cooldowns. */
export function actionRefusal(s: GameState, id: ActionId): RefusalReason | null {
  const { stats } = s;
  if (isFood(id)) {
    // Drinks (coffee, water) are allowed at full Hunger.
    if (!FOOD[id].drink && stats.hunger >= STAT_MAX) return 'hunger-full';
    if (stats.happiness < FOOD_MIN_HAPPINESS) return 'too-sad-to-eat';
    if (s.petType === 'anorexic' && stats.hunger >= stats.happiness) return 'anorexic-hunger';
  }
  switch (id) {
    case 'powerNap':
      if (stats.energy >= POWER_NAP.maxEnergy) return 'nap-energy-too-high';
      break;
    case 'videoGames':
      if (s.petType === 'artistic') return 'not-allowed-for-type';
      break;
    case 'doctor':
      if (stats.health >= STAT_MAX) return 'health-full';
      break;
    case 'therapy':
      if (stats.happiness >= STAT_MAX) return 'happiness-full';
      break;
  }
  if (refusedWhenDirty(s, id)) return 'too-dirty';
  if (stats.money < actionCost(id)) return 'not-enough-money';
  return null;
}

/**
 * What the actions menu shows for `id` at `now`. Read-only: call it on a state that has
 * already been advanced to `now` (any command or `advanceTo` does that).
 */
export function actionStatus(s: GameState, now: number, id: ActionId): ActionStatus {
  if (s.phase !== 'alive') return { kind: 'unavailable', reason: 'not-alive' };
  if (isBusy(s)) return { kind: 'unavailable', reason: 'busy' };
  if (isAsleep(s)) return { kind: 'unavailable', reason: 'asleep' };
  const readyAt = s.cooldownUntil[id];
  if (readyAt !== undefined && now < readyAt) return { kind: 'cooldown', readyAt };
  const reason = actionRefusal(s, id);
  return reason ? { kind: 'refused', reason } : { kind: 'available' };
}

export interface BusyInfo {
  action: ActionId;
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

/** Start an action at `at`. The caller has checked `actionStatus` is available. */
export function beginAction(s: GameState, id: ActionId, at: number, events: SimEvent[]): void {
  const action: ActiveAction = {
    id,
    startedAt: at,
    endsAt: at + actionDurationMs(s, id),
    bathSteps: 0,
    workoutGivesFitness: id === 'workout' && s.stats.hunger >= WORKOUT.minHungerForFitness,
    laborPayMalus: id === 'manualLabor' ? manualLaborMalus(s.stats.energy) : 0,
  };
  s.action = action;
  events.push({ type: 'actionStarted', at, action: id, endsAt: action.endsAt });
  syncConditionalTimers(s);
}

/** Wall-clock ms of the next thing the current action does (a bath step or its completion). */
export function nextActionEventAt(s: GameState): number {
  const a = s.action;
  if (!a) return Infinity;
  if (a.id === 'bath') return Math.min(a.endsAt, a.startedAt + (a.bathSteps + 1) * BATH.stepMs);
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
  applyEffects(s, a, at, events);
  const cooldown = actionCooldownMs(s, a.id);
  if (cooldown > 0) s.cooldownUntil[a.id] = at + cooldown;
  events.push({ type: 'actionCompleted', at, action: a.id, changes: statChanges(before, s.stats) });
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

/** Once the pet is no longer busy: a collapse waiting for the action happens now (4.5). */
function afterActionEnds(s: GameState, at: number, events: SimEvent[]): void {
  checkCollapse(s, at, events);
  if (checkHealthDeath(s, at, events)) return;
  updateFitnessBonus(s);
  syncConditionalTimers(s);
}

function statChanges(before: Stats, after: Stats): Partial<Record<StatKey, number>> {
  const changes: Partial<Record<StatKey, number>> = {};
  for (const k of Object.keys(after) as StatKey[]) {
    if (after[k] !== before[k]) changes[k] = after[k] - before[k];
  }
  return changes;
}

// ---------- Effects ----------

/** Happiness gain, with the depressive cap (6): no gain above 3.5 except through therapy. */
function gainHappiness(s: GameState, amount: number, ignoreDepressiveCap = false): void {
  if (s.petType === 'depressive' && !ignoreDepressiveCap) {
    const room = DEPRESSIVE_HAPPINESS_CAP - s.stats.happiness;
    if (room > 0) changeStat(s, 'happiness', Math.min(amount, room));
    return;
  }
  changeStat(s, 'happiness', amount);
}

/** Busking (5.8): 40% + 5% per 0.5 Art. */
export function buskingChance(art: number): number {
  return BUSKING.baseChance + BUSKING.chancePerArtStep * (art / STAT_STEP);
}

function pay(s: GameState, coins: number): void {
  s.stats.money = Math.max(0, s.stats.money + coins);
}

function isFit(s: GameState): boolean {
  return s.stats.fitness >= FIT_THRESHOLD;
}

function bonusAvailable(lastAt: number | null, at: number): boolean {
  return lastAt === null || at >= lastAt + FOOD_BONUS_WINDOW_MS;
}

function eat(s: GameState, id: FoodId, at: number, events: SimEvent[]): void {
  const food = FOOD[id];
  // The anorexic maximum is the Happiness before the meal's own effects.
  const max = hungerMax(s);
  pay(s, -food.cost);
  if (!food.drink) changeStat(s, 'hygiene', -MEAL_HYGIENE_COST);

  const hunger = s.stats.hunger;
  const target = hunger + food.hunger;
  if (target >= max + OVEREAT_MARGIN) {
    const loss = s.petType === 'hyperphagic' ? OVEREAT_FITNESS_LOSS_HYPERPHAGIC : OVEREAT_FITNESS_LOSS;
    changeStat(s, 'fitness', -loss);
    events.push({ type: 'overate', at, fitnessLoss: loss });
  }
  changeStat(s, 'hunger', Math.max(hunger, Math.min(target, max)) - hunger);

  switch (id) {
    case 'coffee':
      changeStat(s, 'energy', COFFEE_ENERGY);
      break;
    case 'cake':
      if (bonusAvailable(s.cakeBonusAt, at)) {
        gainHappiness(s, CAKE_HAPPINESS_BONUS);
        s.cakeBonusAt = at;
      }
      break;
    case 'salad':
      if (bonusAvailable(s.saladBonusAt, at)) {
        changeStat(s, 'health', SALAD_HEALTH_BONUS);
        s.saladBonusAt = at;
      }
      break;
    case 'ketchup':
      changeStat(s, 'happiness', KETCHUP_HAPPINESS);
      break;
    case 'burger':
    case 'water':
      break;
  }
}

function applyEffects(s: GameState, a: ActiveAction, at: number, events: SimEvent[]): void {
  const type = s.petType;
  const id = a.id;
  if (isFood(id)) return eat(s, id, at, events);
  switch (id) {
    case 'powerNap':
      changeStat(s, 'energy', POWER_NAP.energy);
      return;
    case 'bath':
      return; // applied step by step
    case 'washHands':
      changeStat(s, 'hygiene', WASH_HANDS.hygiene);
      return;
    case 'reading':
      changeStat(s, 'intelligence', READING.intelligence);
      gainHappiness(s, READING.happiness);
      return;
    case 'videoGames':
      if (type === 'nerd') {
        gainHappiness(s, VIDEO_GAMES_NERD.happiness);
        changeStat(s, 'intelligence', VIDEO_GAMES_NERD.intelligence);
      } else {
        gainHappiness(s, VIDEO_GAMES.happiness);
      }
      return;
    case 'workout':
      if (a.workoutGivesFitness) changeStat(s, 'fitness', WORKOUT.fitness);
      changeStat(s, 'energy', type === 'active' ? WORKOUT_ACTIVE.energy : WORKOUT.energy);
      changeStat(s, 'hunger', WORKOUT.hunger);
      changeStat(s, 'hygiene', WORKOUT.hygiene);
      if (type === 'active') gainHappiness(s, WORKOUT_ACTIVE.happiness);
      s.timers.fitnessDecay = 0; // counted from the last completed workout (4.6)
      return;
    case 'arts': {
      // One roll, always drawn (even at Art 5). The artistic type gets Happiness on the same roll.
      const chance = type === 'artistic' ? ARTS_ARTISTIC.chance : ARTS.chance;
      if (randomFloat(s) < chance) {
        changeStat(s, 'art', ARTS.art);
        if (type === 'artistic') gainHappiness(s, ARTS_ARTISTIC.happiness);
      }
      changeStat(s, 'energy', type === 'nerd' ? ARTS_NERD_ENERGY : ARTS.energy);
      return;
    }
    case 'doctor':
      pay(s, -DOCTOR.cost);
      changeStat(s, 'health', DOCTOR.health);
      return;
    case 'therapy':
      pay(s, -THERAPY.cost);
      gainHappiness(s, THERAPY.happiness, true);
      return;
    case 'deskJob':
      pay(s, DESK_JOB.basePay + Math.floor(s.stats.intelligence));
      changeStat(s, 'energy', DESK_JOB.energy);
      if (type === 'artistic') changeStat(s, 'happiness', WORK_ARTISTIC_HAPPINESS);
      return;
    case 'manualLabor': {
      pay(s, Math.max(0, MANUAL_LABOR.basePay + Math.floor(s.stats.fitness) - a.laborPayMalus));
      const costs = type === 'active' ? MANUAL_LABOR_ACTIVE : MANUAL_LABOR;
      changeStat(s, 'energy', isFit(s) ? costs.energyFit : costs.energy);
      changeStat(s, 'hunger', MANUAL_LABOR.hunger);
      if (type === 'nerd') changeStat(s, 'happiness', MANUAL_LABOR_NERD_HAPPINESS);
      if (type === 'artistic') changeStat(s, 'happiness', WORK_ARTISTIC_HAPPINESS);
      s.timers.fitnessDecay = 0; // counts as exercise, no Fitness gain (4.6)
      return;
    }
    case 'busking':
      if (randomFloat(s) < buskingChance(s.stats.art)) pay(s, BUSKING.coins);
      return;
  }
}

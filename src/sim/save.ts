import { AGE_STEP_YEARS, STAT_MAX, STAT_STEP } from './constants';
import { ALL_TIMERS, UNCONDITIONAL_TIMERS } from './timers';
import {
  ACTION_IDS,
  BAR_STATS,
  BOARD_GAMES,
  HAIR_STYLES,
  ILLNESS_STATS,
  MINIGAME_IDS,
  PET_TYPES,
  RECIPES,
} from './types';
import type { GameState } from './types';

/**
 * Bump when the save format changes, and add a migration from the previous version to MIGRATIONS.
 * Versions without a migration path are rejected.
 */
export const SAVE_VERSION = 36;

type Migration = (state: Record<string, unknown>) => void;

// ---------- Values frozen for the migrations ----------
// A migration turns a save into the next version under the rules of that time, so it must not
// follow later balance changes. Each value below is a copy of what its migration used, taken from
// the commit that added it (the constants and functions of src/sim at that commit). The old-save
// tests pin every migration's output with literal numbers.

/** v11 → v12 (71f1d31): COFFEE_OVERDOSE.windowMs, and COFFEE_RUSH.fromCount and durationMs. */
const V11_COFFEE_WINDOW_MS = 24 * 60 * 60_000;
const V11_COFFEE_RUSH = { fromCount: 3, durationMs: 6 * 60 * 60_000 } as const;

/** v12 → v13 (861d7f3): energyCapAt, the Energy cap by Happiness (ENERGY_CAP): 5 from Happiness 2. */
const V12_ENERGY_CAP_BY_HAPPINESS: Readonly<Partial<Record<number, number>>> = { 0: 3, 0.5: 3.5, 1: 4, 1.5: 4.5 };
function v12EnergyCapAt(happiness: number): number {
  return happiness >= 2 ? 5 : (V12_ENERGY_CAP_BY_HAPPINESS[happiness] ?? 5);
}

/** v13 → v14 (027d8d3): hungerMaxAt, the anorexic Hunger cap: its Happiness, never below 2; 5 for other types. */
function v13HungerMaxAt(petType: unknown, happiness: number): number {
  return petType === 'anorexic' ? Math.max(happiness, 2) : 5;
}

/** v19 → v20 (f6e983e): ageStepsReachedAt, with MINUTES_PER_YEAR and AGE_STEP_YEARS. */
const V19_MINUTES_PER_YEAR = 120;
const V19_AGE_STEP_YEARS = [20, 50] as const;
function v19AgeStepsReachedAt(minutesAlive: number): number {
  const years = Math.floor(minutesAlive / V19_MINUTES_PER_YEAR);
  return V19_AGE_STEP_YEARS.filter((step) => years >= step).length;
}

/** MIGRATIONS[v] turns a version-v state into a version-(v + 1) state, in place. */
const MIGRATIONS: Record<number, Migration> = {
  // v2 → v3 (balance update 1): the Art stat and the manual labor pay malus.
  // New actions need nothing: missing cooldowns mean "no cooldown".
  2: (state) => {
    if (isRecord(state.stats)) state.stats.art = 0;
    if (isRecord(state.action)) state.action.laborPayMalus = 0;
  },
  // v3 → v4 (balance update 2): TIMER_UNITS 7200 → 21600 (progress × 3, the fraction of each
  // period is kept, also for the H3/H4 periods that changed), and the new starvingEnergy timer.
  // It starts as inactive; the first simulated minute starts it if Hunger is 0 and the pet is awake.
  3: (state) => {
    if (!isRecord(state.timers)) return;
    const timers = state.timers;
    for (const [k, v] of Object.entries(timers)) if (isNum(v)) timers[k] = v * 3;
    timers.starvingEnergy = null;
  },
  // v4 → v5 (balance update 3): the coffee log starts empty. The new walk action needs nothing
  // (a missing cooldown means "no cooldown"), and changed durations and cooldowns need nothing either:
  // a running action stores its absolute `endsAt`, and cooldowns are absolute `cooldownUntil` times.
  4: (state) => {
    state.coffeeLog = [];
  },
  // v5 → v6 (haircuts): the look is rolled when the egg appears, so a pet from an older save
  // never got one. It gets the crew cut and no mustache, without drawing from the RNG.
  5: (state) => {
    state.hair = 'crew';
    state.mustache = false;
  },
  // v6 → v7 (balance update 4): the happiness decay no longer stops at Fitness ≥ 4, so its timer
  // is unconditional. A fit pet's timer was off (null): it starts now, a full period from the load.
  6: (state) => {
    if (isRecord(state.timers) && state.timers.happinessDecay === null) state.timers.happinessDecay = 0;
  },
  // v7 → v8 (balance update 4): the Hunger-0 and Hygiene-0 Happiness timers start as inactive; the
  // first simulated minute starts them if their stat is 0.
  7: (state) => {
    if (!isRecord(state.timers)) return;
    state.timers.starvingSad = null;
    state.timers.filthySad = null;
  },
  // v8 → v9 (balance update 4): the cake log starts empty, so cakes are counted from the load.
  8: (state) => {
    state.cakeLog = [];
  },
  // v9 → v10 (balance update 4): busking Energy comes in pairs; no busk is waiting for its pair yet,
  // so the first busk after the load is free.
  9: (state) => {
    state.unpairedBuskAt = null;
  },
  // v10 → v11 (balance update 5): Hunger 0 and dirtiness now shorten the energy and happiness decay
  // periods instead of running their own timers, so the starving fatigue and the Hunger-0 and
  // Hygiene-0 Happiness timers go (their progress is dropped). The new H6 timer (Happiness 0) starts
  // as inactive; the first simulated minute starts it if Happiness is 0.
  10: (state) => {
    if (!isRecord(state.timers)) return;
    delete state.timers.starvingEnergy;
    delete state.timers.starvingSad;
    delete state.timers.filthySad;
    state.timers.miserable = null;
  },
  // v11 → v12 (balance update 5): the coffee rush. The log holds every coffee of the 24 h before the
  // last one (it is only pruned when a coffee completes), so the last coffee's rush can be rebuilt:
  // it had one if 3 or more of the others completed in the 24 h before it.
  11: (state) => {
    const log = Array.isArray(state.coffeeLog) ? state.coffeeLog.filter(isNum) : [];
    const last = log.length > 0 ? Math.max(...log) : null;
    const before = last === null ? 0 : log.filter((t) => t < last && t > last - V11_COFFEE_WINDOW_MS).length;
    state.coffeeRushUntil =
      last !== null && before >= V11_COFFEE_RUSH.fromCount ? last + V11_COFFEE_RUSH.durationMs : null;
  },
  // v12 → v13 (balance update 5): the Energy cap by Happiness (4.5). Energy above the cap is cut down
  // to it, as a Happiness drop would; a pet in bed then counts as at its cap for the auto-wake.
  12: (state) => {
    const stats = state.stats;
    if (isRecord(stats) && isNum(stats.energy) && isNum(stats.happiness)) {
      stats.energy = Math.min(stats.energy, v12EnergyCapAt(stats.happiness));
    }
  },
  // v13 → v14 (balance update 5): the anorexic Hunger cap is a hard cap, never below 2 (4.2, 6).
  // Hunger above it (it could sit above the Happiness, which was only applied after a meal) is cut
  // down to it.
  13: (state) => {
    const stats = state.stats;
    if (!isRecord(stats) || !isNum(stats.hunger) || !isNum(stats.happiness)) return;
    if (!(PET_TYPES as readonly unknown[]).includes(state.petType)) return;
    stats.hunger = Math.min(stats.hunger, v13HungerMaxAt(state.petType, stats.happiness));
  },
  // v14 → v15 (balance update 8): TIMER_UNITS 21600 → 151200 (progress × 7, the fraction of each
  // period is kept), so periods of 105 min divide it.
  14: (state) => {
    if (!isRecord(state.timers)) return;
    const timers = state.timers;
    for (const [k, v] of Object.entries(timers)) if (isNum(v)) timers[k] = v * 7;
  },
  // v15 → v16 (balance update 8): the Happiness sleep regen starts as inactive; the first simulated
  // minute starts it if the pet is asleep below Happiness 2.
  15: (state) => {
    if (isRecord(state.timers)) state.timers.happinessRegen = null;
  },
  // v16 → v17 (balance update 8): the away rule (4.5). An old save was written by a player who was
  // there, so they are present.
  16: (state) => {
    state.away = false;
  },
  // v17 → v18 (balance update 9): a meal costs Hygiene again 30 min after it. Meals eaten before the
  // update were charged under the old rule, so no delayed loss is waiting.
  17: (state) => {
    state.mealHygieneDue = [];
  },
  // v18 → v19 (balance update 9): overeating Fitness comes in pairs; no overeat is waiting for its
  // pair yet, so the first overeat after the load is free.
  18: (state) => {
    state.unpairedOvereatAt = null;
  },
  // v19 → v20 (the birthday): the look waits for each age step's cake. A pet from before the update
  // already shows the look of its age, so every step it has reached counts as celebrated.
  19: (state) => {
    state.birthdaysCelebrated = isNum(state.minutesAlive) ? v19AgeStepsReachedAt(state.minutesAlive) : 0;
  },
  // v20 → v21 (balance update 11): a workout below Hunger 2 is refused instead of giving no Fitness,
  // so the running action no longer stores whether it gives any. One already running gives it.
  20: (state) => {
    if (isRecord(state.action)) delete state.action.workoutGivesFitness;
  },
  // v21 → v22 (balance update 11): a failed walk gives +0.5 Happiness once per 3 h. None was given
  // yet, so the first failed walk after the load gives it.
  21: (state) => {
    state.walkConsolationAt = null;
  },
  // v22 → v23 (balance update 12): a burger takes 2 h off the workout cooldown. No cut is stored
  // and no running cooldown has had one, so a burger can cut one already running.
  22: (state) => {
    state.workoutCutStored = false;
    state.workoutCutCooldownEnd = null;
  },
  // v23 → v24 (milestone 7): the low-Energy Health loss (H7) has its own timer. An adult already
  // below Energy 2 starts it at the first simulated minute, like any conditional timer.
  23: (state) => {
    if (isRecord(state.timers)) state.timers.lowEnergy = null;
  },
  // v24 → v25 (milestone 7): an old pet loses Intelligence after 12 h awake without training it. A
  // pet that is already old starts its timer at the first simulated minute, so from zero.
  24: (state) => {
    if (isRecord(state.timers)) state.timers.intelligenceDecay = null;
  },
  // v25 → v26 (milestone 8): the action queue starts empty. A running action goes on.
  25: (state) => {
    state.queue = [];
  },
  // v26 → v27 (milestone 9): the vitamins pause the passive Health losses for 6 h. None taken yet.
  26: (state) => {
    state.protectedUntil = null;
  },
  // v27 → v28 (milestone 9): the outings. Nothing to change: the new version makes an older copy of the
  // game leave alone a save that may hold an action it doesn't know.
  27: () => {},
  // v28 → v29 (milestone 9): the restaurant and the drinks with friends. Nothing to change, for the same reason.
  28: () => {},
  // v29 → v30 (milestone 10): the illness. The pet is healthy, and its count starts at the first simulated minute.
  29: (state) => {
    state.ill = null;
    state.immuneUntil = null;
    state.sneezing = null;
    if (isRecord(state.timers)) {
      state.timers.illnessCount = null;
      state.timers.illnessLoss = null;
    }
  },
  // v30 → v31 (milestone 10): fame. None yet, and an adult's count starts at the first simulated minute.
  30: (state) => {
    if (isRecord(state.stats)) state.stats.fame = 0;
    if (isRecord(state.timers)) state.timers.fameDecay = null;
  },
  // v31 → v32 (milestone 11): no minigame running, no board game wanted.
  31: (state) => {
    state.minigame = null;
    state.wantedBoardGame = null;
  },
  // v32 → v33 (milestone 11, part 2): three more board games. No field changes, but a version 32 build would find
  // a save that names one of them unreadable; a newer version makes it leave the save alone (3.1).
  32: () => {},
  // v33 → v34 (milestone 12): cooking. A running action is no cooked dish.
  33: (state) => {
    if (isRecord(state.action)) state.action.dish = null;
  },
  // v34 → v35 (milestone 12, part 2): the craving. None yet: the next visit to the kitchen draws one. Two more dishes
  // can be in a save, which a version 34 build must leave alone.
  34: (state) => {
    state.craving = null;
  },
  // v35 → v36 (petting and perfume): no perfume used yet, never petted.
  35: (state) => {
    state.perfumedUntil = null;
    state.pettingReadyAt = null;
  },
};

interface SaveFile {
  version: number;
  state: GameState;
}

export function serialize(s: GameState): string {
  const file: SaveFile = { version: SAVE_VERSION, state: s };
  return JSON.stringify(file);
}

/**
 * What reading a save gives: the state, or why it can't be loaded. `newer` is a save from a later
 * SAVE_VERSION (the game was rolled back): it must be left untouched. `unreadable` is anything else
 * (bad JSON, a version with no migration path, a migration that throws, a malformed state).
 */
export type ReadSave = { ok: true; state: GameState } | { ok: false; reason: 'newer' | 'unreadable' };

/** Parse a save, migrating it from an older version if needed (spec 3.1). */
export function readSave(text: string): ReadSave {
  const unreadable: ReadSave = { ok: false, reason: 'unreadable' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return unreadable;
  }
  if (!isRecord(parsed) || !isNum(parsed.version)) return unreadable;
  if (parsed.version > SAVE_VERSION) return { ok: false, reason: 'newer' };
  if (!isRecord(parsed.state)) return unreadable;
  let version = parsed.version;
  const state = parsed.state;
  try {
    while (version < SAVE_VERSION) {
      const migrate = MIGRATIONS[version];
      if (!migrate) return unreadable;
      migrate(state);
      version += 1;
    }
  } catch {
    return unreadable;
  }
  if (version !== SAVE_VERSION) return unreadable;
  return isGameState(state) ? { ok: true, state } : unreadable;
}

/** Parse a save. Returns null if it can't be loaded (readSave says why). */
export function deserialize(text: string): GameState | null {
  const read = readSave(text);
  return read.ok ? read.state : null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isNumOrNull = (v: unknown): boolean => v === null || isNum(v);
/** A 0–5 stat: within its range and on the 0.5 grid (spec 2). */
const isStat = (v: unknown): boolean => isNum(v) && v >= 0 && v <= STAT_MAX && Number.isInteger(v / STAT_STEP);

const isActionId = (v: unknown): boolean => (ACTION_IDS as readonly unknown[]).includes(v);

const isMinigameId = (v: unknown): boolean => (MINIGAME_IDS as readonly unknown[]).includes(v);
const isBoardGame = (v: unknown): boolean => (BOARD_GAMES as readonly unknown[]).includes(v);

const isRecipe = (v: unknown): boolean => (RECIPES as readonly unknown[]).includes(v);

function isCraving(v: unknown): boolean {
  return isRecord(v) && isRecipe(v.recipe) && isNumOrNull(v.metAt);
}

function isDish(v: unknown): boolean {
  return isRecord(v) && isRecipe(v.recipe) && [1, 2, 3].includes(v.step as number);
}

function isActiveAction(v: unknown): boolean {
  return (
    isRecord(v) &&
    (v.id === 'cookedMeal' ? isDish(v.dish) : isActionId(v.id) && v.dish === null) &&
    isNum(v.startedAt) &&
    isNum(v.endsAt) &&
    isNum(v.bathSteps) &&
    isNum(v.laborPayMalus)
  );
}

function isRunningMinigame(v: unknown): boolean {
  return (
    isRecord(v) &&
    isMinigameId(v.id) &&
    (v.id === 'cooking' ? v.game === null : isBoardGame(v.game)) &&
    isNum(v.seed) &&
    isNum(v.startedAt)
  );
}

function isSneezing(v: unknown): boolean {
  return isRecord(v) && isNum(v.strikesAt) && typeof v.seen === 'boolean';
}

function isGameState(v: unknown): v is GameState {
  if (!isRecord(v)) return false;
  const { stats, timers } = v;
  if (!isRecord(stats) || !isRecord(timers)) return false;
  return (
    isNum(v.rng) &&
    isNum(v.generation) &&
    (PET_TYPES as readonly unknown[]).includes(v.petType) &&
    (HAIR_STYLES as readonly unknown[]).includes(v.hair) &&
    typeof v.mustache === 'boolean' &&
    ['egg', 'alive', 'dead', 'departed'].includes(v.phase as string) &&
    isNum(v.eggStartedAt) &&
    isNumOrNull(v.bornAt) &&
    isNumOrNull(v.endedAt) &&
    isNum(v.lastTickAt) &&
    isNum(v.lastSeenAt) &&
    isNum(v.minutesAlive) &&
    typeof v.inBed === 'boolean' &&
    typeof v.pendingCollapse === 'boolean' &&
    isNumOrNull(v.autoWakeAtMinute) &&
    typeof v.fitnessBonusActive === 'boolean' &&
    isNumOrNull(v.naturalDeathAtMinute) &&
    typeof v.hatchAnimationPending === 'boolean' &&
    Number.isInteger(v.birthdaysCelebrated) &&
    (v.birthdaysCelebrated as number) >= 0 &&
    (v.birthdaysCelebrated as number) <= AGE_STEP_YEARS.length &&
    (v.action === null || isActiveAction(v.action)) &&
    (v.minigame === null || isRunningMinigame(v.minigame)) &&
    (v.wantedBoardGame === null || isBoardGame(v.wantedBoardGame)) &&
    (v.craving === null || isCraving(v.craving)) &&
    Array.isArray(v.queue) &&
    v.queue.every((id) => id === 'bed' || isActionId(id)) &&
    isRecord(v.cooldownUntil) &&
    Object.entries(v.cooldownUntil).every(([k, t]) => (isActionId(k) || isMinigameId(k)) && isNum(t)) &&
    isNumOrNull(v.cakeBonusAt) &&
    isNumOrNull(v.saladBonusAt) &&
    isNumOrNull(v.walkConsolationAt) &&
    Array.isArray(v.coffeeLog) &&
    v.coffeeLog.every(isNum) &&
    Array.isArray(v.cakeLog) &&
    v.cakeLog.every(isNum) &&
    isNumOrNull(v.coffeeRushUntil) &&
    isNumOrNull(v.protectedUntil) &&
    isNumOrNull(v.perfumedUntil) &&
    isNumOrNull(v.pettingReadyAt) &&
    (v.ill === null || (ILLNESS_STATS as readonly unknown[]).includes(v.ill)) &&
    isNumOrNull(v.immuneUntil) &&
    (v.sneezing === null || isSneezing(v.sneezing)) &&
    isNumOrNull(v.unpairedBuskAt) &&
    isNumOrNull(v.unpairedOvereatAt) &&
    Array.isArray(v.mealHygieneDue) &&
    v.mealHygieneDue.every(isNum) &&
    typeof v.workoutCutStored === 'boolean' &&
    isNumOrNull(v.workoutCutCooldownEnd) &&
    typeof v.away === 'boolean' &&
    BAR_STATS.every((k) => isStat(stats[k])) &&
    isNum(stats.money) &&
    ALL_TIMERS.every((k) =>
      (UNCONDITIONAL_TIMERS as readonly string[]).includes(k) ? isNum(timers[k]) : isNumOrNull(timers[k]),
    )
  );
}

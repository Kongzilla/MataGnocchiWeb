import type { ActionId, BarStat, PetType, StatKey, Stats } from './types';

// Every number here comes from the spec (docs/spec/).

export const MINUTE_MS = 60_000;
export const EGG_DURATION_MS = 30_000; // 8.1
export const HATCH_ANIMATION_WINDOW_MS = 10 * MINUTE_MS; // 8.1

export const STAT_MIN = 0;
export const STAT_MAX = 5;
export const STAT_STEP = 0.5;

/**
 * Timer progress unit: one period = TIMER_UNITS. 151200 is the LCM of every rule period below
 * (105 min included), so each minute adds the whole number TIMER_UNITS / period and the arithmetic
 * is exact.
 */
export const TIMER_UNITS = 151_200;

/** Rule periods in minutes (section 4). */
export const PERIOD_MIN = {
  hungerAwake: 45,
  hungerAsleep: 90,
  hungerHyperphagic: 36,
  hygiene: 90,
  energyDecay: 90,
  energyDecayVeryFit: 105,
  energyRegen: 45,
  energyRegenSad: 60,
  /** Happiness sleep regen (4.3): asleep, below HAPPINESS_SLEEP_REGEN_BELOW. */
  happinessRegen: 60,
  /** H1 (+0.5), H1b (+0.5) and H2 (+1) share one timer: switching between them is a rate change (4.1). */
  healthRegenH1: 60,
  healthRegenH1b: 2 * 60,
  healthRegenH2: 60,
  /** H3: Hunger = 0, awake or asleep. */
  starving: 4 * 60,
  /** H4: Hygiene = 0, awake or asleep. */
  filthy: 6 * 60,
  /** H6: Happiness = 0, awake or asleep. */
  miserable: 9 * 60,
  /** H7: Energy below HEALTH_REGEN.minEnergy from the adult cake, then from the old one (8.5), awake or asleep. */
  lowEnergyAdult: 6 * 60,
  lowEnergyOld: 4 * 60,
  /** Before the cuts of HAPPINESS_DECAY_CUT (4.3). */
  happinessDecay: 6 * 60,
  /** Awake, from the adult cake (8.5), before the same cuts. Asleep it stays `happinessDecay`. */
  happinessDecayAdultAwake: 4 * 60,
  fitnessDecay: 24 * 60,
  /** From the old cake (4.6, 8.5). */
  fitnessDecayOld: 12 * 60,
  /** From the old cake (4.7, 8.5), counting only the time awake (the timer is paused asleep). */
  intelligenceDecay: 12 * 60,
  /** From the adult cake (4.11), awake or asleep; only a completed stream starts it over. */
  fameDecay: 12 * 60,
  randomSleep: 60,
  /** The time spent well enough to catch an illness (4.10), in total: it pauses, and doesn't start again. */
  illnessCount: 6 * 60,
  /** The illness's Health loss (4.10), awake or asleep. */
  illnessLoss: 4 * 60,
} as const;

/**
 * Minutes taken off the awake energy decay period (4.5): at Hunger 0, and during a coffee rush
 * (COFFEE_RUSH). They add up. The cut periods are rate changes of the same timer, and each one
 * divides TIMER_UNITS (tested).
 */
export const ENERGY_DECAY_CUT = { starving: 15, coffeeRush: 15 } as const;

/**
 * Minutes added to every awake energy decay period from the adult cake (4.5, 8.5), before
 * ENERGY_DECAY_CUT: 105, or 120 at Fitness 5. The cake is a rate change of the same timer.
 */
export const ENERGY_DECAY_ADULT_EXTRA = 15;

/** The Happiness sleep regen (4.3) runs below this Happiness, and its +0.5 steps stop at it. */
export const HAPPINESS_SLEEP_REGEN_BELOW = 2;

/**
 * Minutes taken off the happiness decay period (4.3): at Hunger 0 (awake or asleep), and awake
 * below `filthyBelowHygiene` (asleep the Hygiene doesn't matter). They add up: awake at Hunger 0
 * and Hygiene < 2, 6 h − 2 h − 1 h = 3 h, and 1 h for an adult. Rate changes of the same timer.
 */
export const HAPPINESS_DECAY_CUT = {
  starvingAwake: 2 * 60,
  starvingAsleep: 60,
  filthyAwake: 60,
  filthyBelowHygiene: 2,
} as const;

/**
 * Health regen conditions (4.1): no regen below `h1MinHunger` or `h1MinHappiness`; from there,
 * H1 at `minEnergy` or more, else H1b (the slow regen); H2 at Hunger 5 from `h2MinHappiness`, at
 * `minEnergy` or more. From the adult cake, H1b gives way to a loss below `minEnergy` (H7).
 */
export const HEALTH_REGEN = { minEnergy: 2, h1MinHunger: 2.5, h1MinHappiness: 0.5, h2MinHappiness: 2 } as const;

export const DECAY_STEP = 0.5;

/**
 * Energy cap (4.5): the most Energy the pet can have at each Happiness below `fullFromHappiness`
 * (from it, 5). A hard maximum: gains stop at it, and a Happiness drop cuts Energy down to it.
 * Never below 3, so the cut can't empty Energy (no collapse, no overflow).
 */
export const ENERGY_CAP = {
  fullFromHappiness: 2,
  byHappiness: { 0: 3, 0.5: 3.5, 1: 4, 1.5: 4.5 } as Readonly<Partial<Record<number, number>>>,
} as const;

/**
 * Happiness overdraft (4.3): an action's Happiness cost that would take Happiness strictly below 0
 * also costs this much Intelligence, flat, at most once per action.
 */
export const HAPPINESS_OVERDRAFT_INTELLIGENCE = -0.5;
export const H5_EXHAUSTED_LOSS = 1;

export const RANDOM_SLEEP_CHANCE = 0.1; // 4.3
export const AUTO_WAKE_DELAY_MIN = { min: 180, max: 300 } as const; // 4.5
/** Going to bed is only allowed when Energy < this. */
export const BED_ENERGY_LIMIT = 3;
/** The player can only wake the pet when Energy >= this. */
export const WAKE_MIN_ENERGY = 0.5;
/** Waking the pet (or cancelling a power nap) at Energy <= this costs Happiness (4.5). */
export const TIRED_WAKE_MAX_ENERGY = 2;
export const TIRED_WAKE_HAPPINESS = -0.5;
/** While the player is away, an awake pet at Energy <= this goes to bed on its own, without collapsing (4.5). */
export const AWAY_BEDTIME_MAX_ENERGY = 0.5;

export const MINUTES_PER_YEAR = 120; // 4.8
/**
 * Age (whole years) of the adult step (7.3, 8.5): the haircut, once its birthday cake has played. Both
 * steps also raise the doctor's price (5.7), by the age alone.
 */
export const ADULT_FROM_AGE = 20;
/** Age (whole years) of the old step (7.3, 8.5): the cane, once its birthday cake has played. */
export const OLD_FROM_AGE = 50;
/** The age steps in order (8.5), each celebrated with a birthday cake: adult, then old. */
export const AGE_STEP_YEARS = [ADULT_FROM_AGE, OLD_FROM_AGE] as const;
export const BASE_LIFESPAN_YEARS = 60;
export const LIFESPAN_BONUS_YEARS = 12;
export const NATURAL_DEATH_WINDOW_MIN = 24 * 60;

export const FIRST_PET_TYPE: PetType = 'regular';

/**
 * The next pet's type (6, 8.4), by the age in whole years of the pet before it, when the reset runs:
 * below `allTypesFromAge`, only the `young` weights (Active, Artistic and Nerd, equal); from it, the
 * `old` weights (all 7, slightly favoring the three hardest; percent, they sum to 100). A type missing
 * from a table can't be drawn. One random number per roll.
 */
export const NEXT_PET_TYPE = {
  allTypesFromAge: 72,
  young: { active: 1, artistic: 1, nerd: 1 },
  old: { regular: 13, active: 13, artistic: 13, nerd: 13, hyperphagic: 16, depressive: 16, anorexic: 16 },
} as const satisfies { allTypesFromAge: number; young: Partial<Record<PetType, number>>; old: Record<PetType, number> };

/**
 * Stat inheritance (8.2, 8.4): after a natural death only, the new pet starts with `bonus` more in
 * each of `stats` that was at least `from` in the previous pet, `fullBonus` if it was `fullFrom`.
 */
export const INHERITANCE = {
  stats: ['intelligence', 'art', 'fitness', 'fame'],
  from: 4,
  bonus: 0.5,
  fullFrom: 5,
  fullBonus: 1,
} as const;
export type InheritedStat = (typeof INHERITANCE.stats)[number];

/**
 * The stats shown only from an age step (2, 9.2): the number of birthday cakes played (8.5). Fame
 * from the adult cake. The others are always shown.
 */
export const STAT_SHOWN_FROM_STEP: Readonly<Partial<Record<BarStat, 1 | 2>>> = { fame: 1 };

/** Chance that a new pet gets the rare mustache (7.3), rolled when its egg appears. */
export const MUSTACHE_CHANCE = 0.1;

/** Starting values (section 2 and section 6). */
export function startingStats(type: PetType): Stats {
  return {
    health: 2,
    hunger: 2,
    happiness: type === 'anorexic' ? 3 : 2,
    hygiene: 2,
    energy: 5,
    fitness: 0,
    intelligence: 0,
    art: 0,
    fame: 0,
    money: 8,
  };
}

// ---------- Actions (section 5, type changes from section 6) ----------

export const SECOND_MS = 1000;
export const HOUR_MS = 60 * MINUTE_MS;

/**
 * Food (5.3). `hunger` is the Hunger gain. Drinks (coffee, water) are not meals: no Hygiene cost,
 * and they are allowed at full Hunger. Like the doctor's, the price follows the birthday cakes that
 * have played (8.5): `costByAgeStep` holds it before the adult cake, from it, and from the old one.
 */
export const FOOD = {
  burger: { durationMs: 30 * SECOND_MS, costByAgeStep: [3, 4, 4], hunger: 3.5, cooldownMs: 0, drink: false },
  cake: { durationMs: 10 * SECOND_MS, costByAgeStep: [2, 3, 3], hunger: 1.5, cooldownMs: 0, drink: false },
  salad: { durationMs: 20 * SECOND_MS, costByAgeStep: [1, 2, 2], hunger: 2.5, cooldownMs: 0, drink: false },
  potato: { durationMs: 8 * SECOND_MS, costByAgeStep: [1, 1, 1], hunger: 1.5, cooldownMs: 0, drink: false },
  coffee: { durationMs: 5 * SECOND_MS, costByAgeStep: [5, 5, 5], hunger: 0.5, cooldownMs: 0, drink: true },
  water: { durationMs: 5 * SECOND_MS, costByAgeStep: [0, 0, 0], hunger: 1, cooldownMs: 4 * HOUR_MS, drink: true },
  ketchup: { durationMs: 5 * SECOND_MS, costByAgeStep: [0, 0, 0], hunger: 1, cooldownMs: 0, drink: false },
} as const;
/**
 * Meals' Hygiene (4.4, 5.3): `cost` at completion, then `delayedCost` more `delayMs` later, applied in
 * the minute step whose end reaches that time (with the passive losses, 3.3). Drinks cost nothing.
 */
export const MEAL_HYGIENE = { cost: 1, delayedCost: 0.5, delayMs: 30 * MINUTE_MS } as const;
export const COFFEE_ENERGY = 1;
/** Too much coffee (5.3): a coffee completed with this many already in the window costs `health`. */
export const COFFEE_OVERDOSE = { freeCount: 4, windowMs: 24 * HOUR_MS, health: -0.5 } as const;
/**
 * Coffee rush (4.5, 5.3): a coffee completed with at least `fromCount` others in the same 24 h
 * window (so the 4th and later) speeds up the energy decay for `durationMs` from its completion.
 * During it, the player can put the pet to bed or start a power nap only below `sleepBelowEnergy`
 * (instead of BED_ENERGY_LIMIT and POWER_NAP.maxEnergy).
 */
export const COFFEE_RUSH = { fromCount: 3, durationMs: 6 * HOUR_MS, sleepBelowEnergy: 1 } as const;
/**
 * Coffee haste (5.1, 5.3): an action started less than `windowMs` after the last completed coffee
 * (any coffee) takes `durationFactor` of its time, applied last, in exact ms. Work is excluded, and
 * cooldowns don't change.
 */
export const COFFEE_HASTE = { windowMs: 90 * MINUTE_MS, durationFactor: 0.5 } as const;
/**
 * Actions offered only from an age step (5.3): 1 from the adult birthday cake, 2 from the old one
 * (8.5), any other from birth. Before its cake, the menu leaves the action out, and starting it is
 * refused with no head shake (checked at the start only).
 */
export const OFFERED_FROM_STEP: Readonly<Partial<Record<ActionId, 1 | 2>>> = {
  coffee: 1,
  potato: 1,
  perfume: 1,
  vitamins: 1,
  hospital: 1,
  restaurant: 1,
  cinema: 1,
  drinks: 1,
  barber: 1,
  spa: 1,
  influencer: 1,
  gardening: 2,
  meditation: 2,
};
export const KETCHUP_HAPPINESS = -0.5;
/**
 * Burger and the workout (5.3): a burger takes this off the running workout cooldown (never ending it
 * before the burger's completion), or, with none running, off the next workout's cooldown. At most
 * once per cooldown.
 */
export const BURGER_WORKOUT_CUT_MS = 2 * HOUR_MS;
/** Cake overindulgence (5.3): a cake completed with this many already in the window costs `fitness`, or Health when there is no Fitness left. */
export const CAKE_OVERINDULGENCE = {
  freeCount: 2,
  windowMs: 6 * HOUR_MS,
  fitness: -0.5,
  healthAtNoFitness: -0.5,
} as const;
/** Too sad to eat (4.3): food is refused at Happiness <= maxHappiness, unless Hunger is below minHunger. */
export const FOOD_REFUSAL_SAD = { maxHappiness: 1, minHunger: 1 } as const;
/** The bonuses of the cake and the salad (5.3), each given at most once per `windowMs`, counted from the last one given. */
export const CAKE_BONUS = { happiness: 1, windowMs: 4 * HOUR_MS } as const;
export const SALAD_BONUS = { health: 0.5, windowMs: 6 * HOUR_MS } as const;
/**
 * Overeating (4.2): a meal pushing Hunger at least `margin` above a maximum of 5. Overeats come in
 * pairs: one completed less than `pairWindowMs` after the last free one that isn't paired yet costs
 * `fitnessLoss` and pairs with it; any other is free and becomes the unpaired one.
 */
export const OVEREAT = { margin: 1, fitnessLoss: 0.5, pairWindowMs: 6 * HOUR_MS } as const;
/**
 * Anorexic type (4.2, 6): its Hunger can't go above its Happiness, but this cap is never below
 * `minCap`, so a Happiness drop can't empty Hunger.
 */
export const ANOREXIC_HUNGER_CAP = { minCap: 2 } as const;
/** Hunger overflow (4.2): a meal pushing Hunger above the maximum by any amount. Exempt from the cap. */
export const HUNGER_OVERFLOW_HAPPINESS_HYPERPHAGIC = 0.5;
export const HUNGER_OVERFLOW_HAPPINESS_ANOREXIC = -0.5;

/** Power nap (5.4): refused when Energy >= maxEnergy. */
export const POWER_NAP = { durationMs: 15 * MINUTE_MS, cooldownMs: 3 * HOUR_MS, maxEnergy: 4, energy: 1.5 } as const;

/**
 * Bath (5.5): stops after 50 s, and gives +0.5 Hygiene at each of `steps` equal steps of its length
 * (every full 5 s), applied as it goes.
 */
export const BATH = { steps: 10, durationMs: 50 * SECOND_MS, hygienePerStep: 0.5 } as const;
/** Wash hands (5.5): all-or-nothing. */
export const WASH_HANDS = { durationMs: 3 * SECOND_MS, cooldownMs: 15 * MINUTE_MS, hygiene: 1 } as const;

/** Perfume (5.5): all-or-nothing, never refused. For `protectionMs` from its completion, no Hygiene is lost (4.4). */
export const PERFUME = {
  durationMs: 5 * SECOND_MS,
  cost: 1,
  cooldownMs: 5 * HOUR_MS,
  protectionMs: 3 * HOUR_MS,
} as const;

/** Activities (5.6). */
export const READING = {
  durationMs: 12 * MINUTE_MS,
  cooldownMs: 4 * HOUR_MS,
  intelligence: 0.5,
  happiness: 0.5,
} as const;
/**
 * Video games (5.6): one roll at completion against `happiness`, a list of bands (chance, Happiness)
 * that sum to 1, the biggest gain first: the lowest rolls give the most (like the busking pay).
 */
export const VIDEO_GAMES = {
  durationMs: 6 * MINUTE_MS,
  cooldownMs: 90 * MINUTE_MS,
  happiness: [
    { chance: 0.4, happiness: 1.5 },
    { chance: 0.6, happiness: 1 },
  ],
} as const;
/** Nerd type: its own video-game bands (6). */
export const VIDEO_GAMES_NERD = {
  happiness: [
    { chance: 0.1, happiness: 2 },
    { chance: 0.6, happiness: 1.5 },
    { chance: 0.3, happiness: 1 },
  ],
} as const;
export const WORKOUT = {
  durationMs: 10 * MINUTE_MS,
  cooldownMs: 6 * HOUR_MS,
  fitness: 0.5,
  /**
   * Costs by the Fitness at completion, before the workout's own gain: the highest tier reached
   * (4.6). Every type but the active one, which has its own (WORKOUT_ACTIVE).
   */
  costsByFitness: [
    { fromFitness: 0, energy: -0.5, hunger: -1, hygiene: -2 },
    { fromFitness: 3, energy: 0, hunger: -2, hygiene: -2 },
    { fromFitness: 5, energy: 0, hunger: -0.5, hygiene: -2 },
  ],
  /** Refused below this Hunger (4.6, 5.2), every type. */
  minHunger: 2,
} as const;
/** Active type (6): shorter, gives Happiness, and has its own costs by Fitness, read like WORKOUT's. */
export const WORKOUT_ACTIVE = {
  durationMs: 3 * MINUTE_MS,
  happiness: 0.5,
  costsByFitness: [
    { fromFitness: 0, energy: -0.5, hunger: -1, hygiene: -2 },
    { fromFitness: 1, energy: 0, hunger: -1, hygiene: -2.5 },
    { fromFitness: 3, energy: 0, hunger: -1.5, hygiene: -2 },
    { fromFitness: 5, energy: 0, hunger: -0.5, hygiene: -2 },
  ],
} as const;
/**
 * Arts (5.6): one roll at completion against the percent chance in `chanceByArt` for the Art at
 * completion (one entry per 0.5 Art, 0 to 5). Success gives `art` (and `happiness` for the artistic
 * type). At Art 5 the roll is still drawn and can't raise Art: its entry (the same as 4.5) only
 * matters for the artistic type's Happiness. No Energy cost.
 */
export const ARTS = {
  durationMs: 8 * MINUTE_MS,
  cooldownMs: 2 * HOUR_MS,
  art: 0.5,
  /** Art 0, 0.5, 1 ... 4.5, 5. */
  chanceByArt: [100, 90, 80, 70, 60, 55, 50, 45, 40, 35, 35],
} as const;
/** Artistic type (6): its arts chance is the table's + `chanceBonus` points, at most 100. */
export const ARTS_ARTISTIC = {
  durationMs: 15 * MINUTE_MS,
  cooldownMs: 90 * MINUTE_MS,
  chanceBonus: 20,
  happiness: 0.5,
} as const;
/**
 * Go for a walk (5.6): one roll at completion. Chance = baseChance + a bonus for each of `chanceStats`
 * (the highest tier of `chanceByStat` reached, the tiers don't add up), plus the low-Happiness bonus
 * for the Happiness at completion (none from 2), all in whole percents, like ARTS. The chance can
 * exceed 100%. Success gives `happiness`;
 * a failure gives `consolation.happiness`, at most once per `consolation.windowMs`, counted from the
 * last walk that gave it. No costs, not exercise.
 */
export const WALK = {
  durationMs: 3 * MINUTE_MS,
  cooldownMs: 1 * HOUR_MS,
  happiness: 1,
  consolation: { happiness: 0.5, windowMs: 3 * HOUR_MS },
  baseChance: 30,
  chanceStats: ['hunger', 'energy', 'hygiene', 'health'],
  chanceByStat: [
    { from: 3, bonus: 5 },
    { from: 4, bonus: 10 },
  ],
  lowHappinessBonus: { 0: 70, 0.5: 40, 1: 20, 1.5: 10 } as Readonly<Partial<Record<number, number>>>,
} as const;

/** Gardening and meditation (5.6): the old pet's activities, from the old cake. Not exercise (4.6). */
export const GARDENING = {
  durationMs: 6 * MINUTE_MS,
  cooldownMs: 2 * HOUR_MS,
  health: 0.5,
  happiness: 0.5,
} as const;
export const MEDITATION = { durationMs: 20 * MINUTE_MS, cooldownMs: 3 * HOUR_MS, health: 1, happiness: 1 } as const;
/**
 * Cooking (5.3): what each plate gives and costs in all, by birthday cakes played (like the food), and how long it
 * takes to eat. The cooldown starts once a plate is eaten. A finished recipe, the third plate, also costs Energy
 * and cuts the workout cooldown like a burger.
 */
export const COOKING = {
  cooldownMs: HOUR_MS,
  plates: [
    { durationMs: 10 * SECOND_MS, hunger: [1.5, 1.5, 1.5], costByAgeStep: [1, 1, 1] },
    { durationMs: 20 * SECOND_MS, hunger: [2.5, 3, 3], costByAgeStep: [1, 2, 2] },
    { durationMs: 30 * SECOND_MS, hunger: [3.5, 3.5, 3.5], costByAgeStep: [2, 3, 3] },
  ],
  finishedStep: 3,
  finishedEnergy: -0.5,
  /** The dish the pet craves, finished; the next craving comes `everyMs` after the end of that meal. */
  craving: { happiness: 0.5, everyMs: 6 * HOUR_MS },
} as const;
/**
 * The board games (5.6): no duration, a minigame lasts as long as the player plays. A success adds
 * `successHappiness`, and the gain goes past a type's Happiness cap by `capOverflow` at most.
 */
export const BOARD_GAME = {
  cooldownMs: 90 * MINUTE_MS,
  happiness: 1,
  successHappiness: 0.5,
  capOverflow: 0.5,
} as const;

/**
 * Healing (5.7). Doctor and hospital are refused at Health 5, therapy at Happiness 5. The doctor's
 * price follows the birthday cakes that have played (8.5), not the age in years: `costByAgeStep` holds it before
 * the adult cake, from it, and from the old one. Checked at the start and charged at completion.
 * `others`: what a completed visit also gives in each of the four other vitals, the hospital's too.
 */
export const DOCTOR = {
  durationMs: 13 * MINUTE_MS,
  costByAgeStep: [6, 7, 9],
  cooldownMs: 4 * HOUR_MS,
  health: 2.5,
  others: 0.5,
} as const;
/** The action queue (5.1): one action can wait from the adult cake, a second from this Intelligence. */
export const QUEUE = { secondSlotIntelligence: 4 } as const;

export const THERAPY = { durationMs: 8 * MINUTE_MS, cost: 6, cooldownMs: 4 * HOUR_MS, happiness: 3 } as const;
export const THERAPY_DEPRESSIVE_HAPPINESS = 3.5;
/**
 * Vitamins (5.7): never refused. For `protectionMs` from their completion, the passive Health losses
 * are paused (4.1).
 */
export const VITAMINS = {
  durationMs: 5 * SECOND_MS,
  cost: 6,
  cooldownMs: 6 * HOUR_MS,
  health: 1,
  protectionMs: 6 * HOUR_MS,
} as const;
/**
 * Petting (4.3): `happiness`, then nothing until a hidden wait is over, drawn in whole minutes (`waitMin`,
 * both ends included).
 */
export const PETTING = { happiness: 0.5, waitMin: { min: 120, max: 360 } } as const;
/**
 * The illness (4.10, 5.7). An adult is well enough to catch it while Health and `otherStats` of the four others
 * are above `above`. Each full count rolls `chance`, plus `chancePerStep` for every `stepYears` over
 * `ADULT_FROM_AGE`. A hit makes the pet sneeze for `sneezeMin` (whole minutes, both ends included) before the
 * strike, at least `returnMs` of them after the player's first return. The strike takes `health` (never below `healthFloor`), `main` from one stat, at random
 * among those above `above`, and `others.loss` from `others.count` more, never taking Energy below `energyFloor`.
 * Until the cure, the main stat's maximum is `capLoss` lower. A cure gives `immuneMs` without illness.
 */
export const ILLNESS = {
  above: 3,
  otherStats: 3,
  chance: 0.1,
  chancePerStep: 0.01,
  stepYears: 2,
  sneezeMin: { min: 60, max: 120 },
  returnMs: 1 * HOUR_MS,
  health: 1,
  healthFloor: 0.5,
  main: 2,
  others: { count: 2, loss: 0.5 },
  energyFloor: 0.5,
  capLoss: 2,
  immuneMs: 6 * HOUR_MS,
} as const;
/** Hospital (5.7): the free way to heal, slow. `healthFloor`: the Health never goes below it during the visit. */
export const HOSPITAL = {
  durationMs: HOUR_MS,
  cooldownMs: 9 * HOUR_MS,
  health: 1,
  others: 0.5,
  healthFloor: 0.5,
} as const;

/*
 * Outings (5.9): paid treats, from the adult cake. A pair is a random range: the lowest and the highest
 * value, every half point between them as likely.
 */

/**
 * The restaurant (5.9) is a meal, out of `FOOD`. It has no Hunger gain: it always fills the pet to half a
 * point over its maximum, so it overflows (4.2) but never overeats (a point over).
 */
export const RESTAURANT = {
  durationMs: 8 * MINUTE_MS,
  cost: 5,
  cooldownMs: 3 * HOUR_MS,
  happiness: 1,
  energy: -0.5,
} as const;
/** The cinema's popcorn is not a meal: none of the meal rules apply to its Hunger. */
export const CINEMA = {
  durationMs: 10 * MINUTE_MS,
  cost: 4,
  cooldownMs: 6 * HOUR_MS,
  happiness: [1, 2],
  hunger: 1,
  energy: -0.5,
  hygiene: -1,
} as const;
/**
 * Drinks with friends (5.9). One roll picks the evening (`chance` in percent), then one roll each, inside it, for
 * the price, the Happiness, the Energy and the Hunger (`rollDrinks`). `cost`: the lowest and the highest
 * price of all the evenings; the pet needs the highest to go. Not a meal, like the popcorn.
 */
export const DRINKS = {
  durationMs: 16 * MINUTE_MS,
  cooldownMs: 15 * HOUR_MS,
  cost: [4, 8],
  health: -0.5,
  hygiene: -1.5,
  evenings: [
    { mood: 'quiet', chance: 40, cost: [4, 5], happiness: [1.5, 2], energy: [0, 1], hunger: [-1, 0] },
    { mood: 'good', chance: 35, cost: [5, 6], happiness: [2, 2.5], energy: [-1, 0], hunger: [0, 1] },
    { mood: 'wild', chance: 25, cost: [7, 8], happiness: [2.5, 3], energy: [-2, -1], hunger: [1, 2] },
  ],
} as const;
/** A new random haircut, never the current one (`rollNewHaircut`). */
export const BARBER = { durationMs: 10 * MINUTE_MS, cost: 12, cooldownMs: 24 * HOUR_MS, happiness: 1 } as const;
export const SPA = {
  durationMs: 20 * MINUTE_MS,
  cost: 9,
  cooldownMs: 12 * HOUR_MS,
  happiness: 1.5,
  energy: 2.5,
  health: 1,
} as const;

/**
 * Work (5.8). Every job costs `hygiene` at completion (4.4). Pay = basePay + floor(Intelligence) for the desk job.
 * Manual labor: basePay + the Fitness bonus − malus, never below 0. The Fitness bonus is the highest
 * tier of `fitnessPayBonus` reached (the tiers don't add up), none below the first. The malus is
 * 1 coin per full point of Energy below `malusEnergy`, measured at the start. The cooldown is
 * `cooldownMs` minus `cooldownPerFitnessStepMs` per 0.5 Fitness (STAT_STEP), both at completion.
 */
export const DESK_JOB = {
  durationMs: 15 * MINUTE_MS,
  cooldownMs: 4 * HOUR_MS,
  basePay: 2,
  energy: -0.5,
  hygiene: -1.5,
} as const;
/** Fitness from which the pet counts as "fit" (4.6): no cane, and manual labor costs no Energy. */
export const FIT_THRESHOLD = 4;
export const MANUAL_LABOR = {
  durationMs: 15 * MINUTE_MS,
  /** Cooldown at Fitness 0 (4 h, so 1 h 30 at Fitness 5). */
  cooldownMs: 4 * HOUR_MS,
  cooldownPerFitnessStepMs: 15 * MINUTE_MS,
  basePay: 1,
  fitnessPayBonus: [
    { fromFitness: 2.5, bonus: 1 },
    { fromFitness: 5, bonus: 2 },
  ],
  /** Energy and Hunger costs by the Fitness at completion: the highest tier reached (every type). */
  costsByFitness: [
    { fromFitness: 0, energy: -1, hunger: -0.5 },
    { fromFitness: 0.5, energy: -0.5, hunger: -0.5 },
    { fromFitness: 2, energy: -0.5, hunger: 0 },
    { fromFitness: FIT_THRESHOLD, energy: 0, hunger: -0.5 },
  ],
  malusEnergy: 2,
  hygiene: -2.5,
} as const;
export const MANUAL_LABOR_NERD_HAPPINESS = -0.5;
/** Artistic type: desk job and manual labor cost this much Happiness (not busking). */
export const WORK_ARTISTIC_HAPPINESS = -1;
/**
 * Busking (5.8). Its pay is BUSKING_PAY. Energy in pairs: a busk completed less than `pairWindowMs`
 * after the last unpaired (free) one costs `pairEnergy` and pairs with it; otherwise it is free and
 * becomes the unpaired one.
 */
export const BUSKING = {
  durationMs: 10 * MINUTE_MS,
  cooldownMs: 90 * MINUTE_MS,
  pairWindowMs: 12 * HOUR_MS,
  pairEnergy: -0.5,
  hygiene: -1.5,
} as const;
/**
 * The influencer (5.8), from the adult cake: pays floor(Fame) (read before the roll), then one roll,
 * always drawn, the lowest rolls best: viral, then climb, then bad buzz (from `badBuzz.fromFame`), else
 * nothing. Chances in percent, `perStep` more for each 0.5 Fame. At Fame 5 before the roll, burnout
 * costs Happiness. No Energy.
 */
export const INFLUENCER = {
  durationMs: 8 * MINUTE_MS,
  cooldownMs: HOUR_MS,
  hunger: -0.5,
  hygiene: -0.5,
  viral: { chance: 5, perStep: 1, fame: 1 },
  climb: { chance: 15, perStep: 2, fame: 0.5 },
  badBuzz: { chance: 10, fromFame: 1, fame: -0.5 },
  burnout: { atFame: 5, happiness: -0.5 },
} as const;

/**
 * Busking and fame (5.8): from the adult cake, a second roll after the pay's, always drawn: `chance`
 * percent, `perArtStep` more per 0.5 Art at completion, for `fame` more Fame.
 */
export const BUSKING_FAME = { chance: 5, perArtStep: 2, fame: 0.5 } as const;

/** Percent chances of 0, 1, 2, 3, 4, 5 and 6 coins for one busk. */
export type BuskingPayRow = readonly [number, number, number, number, number, number, number];
/**
 * Busking pay (5.8): one roll at completion. Each row is the Art level (0, 0.5, ... 5), and gives
 * the percent chance of 0 to 6 coins (each row sums to 100; its average is in the spec, tested).
 */
// biome-ignore format: one row per Art level
export const BUSKING_PAY: readonly BuskingPayRow[] = [
  //  0   1   2   3   4   5   6 coins
  [40, 50, 10,  0,  0,  0,  0], // Art 0: 0.70 on average
  [20, 50, 25,  5,  0,  0,  0], // 0.5: 1.15
  [ 0, 50, 35, 15,  0,  0,  0], // 1: 1.65
  [ 0, 40, 35, 20,  5,  0,  0], // 1.5: 1.90
  [ 0, 35, 35, 20, 10,  0,  0], // 2: 2.05
  [ 0, 25, 40, 25, 10,  0,  0], // 2.5: 2.20
  [ 0, 20, 30, 25, 20,  5,  0], // 3: 2.60
  [ 0, 10, 30, 25, 20, 10,  5], // 3.5: 3.05
  [ 0,  0, 25, 25, 25, 20,  5], // 4: 3.55
  [ 0,  0, 20, 20, 35, 20,  5], // 4.5: 3.70
  [ 0,  0, 10, 20, 35, 25, 10], // 5: 4.05
];

/**
 * Job levels (5.8, display only): the stat each job's skill comes from. The level is that stat in
 * half points (STAT_STEP), so 0 to 10. It changes no rule, pay or cooldown.
 */
export const JOB_SKILL = {
  deskJob: 'intelligence',
  manualLabor: 'fitness',
  busking: 'art',
  influencer: 'fame',
} as const satisfies Partial<Record<ActionId, StatKey>>;
export type JobId = keyof typeof JOB_SKILL;

/** Depressive type: no Happiness gain above this, except therapy, walks, meditation, the barber and its activity roll (6). */
export const DEPRESSIVE_HAPPINESS_CAP = 3;
/** Depressive type: the drinks with friends go past its cap by 1 point only (5.9, 6). */
export const DEPRESSIVE_DRINKS_HAPPINESS_CAP = 4;
/** Depressive type: extra roll after every completed activity, exempt from the cap (6). */
export const DEPRESSIVE_ACTIVITY_ROLL = { chance: 0.15, happiness: 0.5 } as const;
/** Hyperphagic type: no Happiness gain above this, except therapy, meditation, the restaurant, the drinks and the hunger overflow (6). */
export const HYPERPHAGIC_HAPPINESS_CAP = 4;
/** Active type: refuses reading, video games, arts and meditation while Energy is above this (6). */
export const ACTIVE_CALM_MAX_ENERGY = 3;
/** Nerd type: every activity takes this much longer (cooldowns unchanged) (6). */
export const NERD_ACTIVITY_EXTRA_MS = 5 * MINUTE_MS;
/**
 * Happiness changes how long an activity takes (5.6), measured at the start and applied after the
 * type durations: from Happiness `fastFromHappiness` the minutes are multiplied by `fast` and
 * rounded down, below `slowBelowHappiness` by `slow` and rounded up. Work and cooldowns don't change.
 */
export const ACTIVITY_PACE = {
  fastFromHappiness: 4,
  fast: { num: 3, den: 4 },
  slowBelowHappiness: 2,
  slow: { num: 13, den: 10 },
} as const;
/** Nerd type: extra roll after every completed activity (6). */
export const NERD_ACTIVITY_ROLL = { chance: 0.1, intelligence: 0.5 } as const;
/**
 * Nerd type walk: p ≤ roll < p + this gives `happiness`, never the consolation (6). In whole
 * percents, like WALK.
 */
export const NERD_WALK_BAD = { chance: 30, happiness: -0.5 } as const;

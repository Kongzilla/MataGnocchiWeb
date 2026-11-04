export const PET_TYPES = [
  'regular',
  'depressive',
  'anorexic',
  'hyperphagic',
  'nerd',
  'active',
  'artistic',
] as const;
export type PetType = (typeof PET_TYPES)[number];

/** Stats shown as 0–5 bars, in steps of 0.5. */
export type BarStat =
  | 'health'
  | 'hunger'
  | 'happiness'
  | 'hygiene'
  | 'energy'
  | 'fitness'
  | 'intelligence';

export const BAR_STATS: readonly BarStat[] = [
  'health',
  'hunger',
  'happiness',
  'hygiene',
  'energy',
  'fitness',
  'intelligence',
];

export interface Stats {
  health: number;
  hunger: number;
  happiness: number;
  hygiene: number;
  energy: number;
  fitness: number;
  intelligence: number;
  /** Whole coins, no maximum. */
  money: number;
}

/**
 * Periodic rule timers. Progress is an integer in units of 1/TIMER_UNITS of a period
 * (see constants.ts). Unconditional timers always run. Conditional timers are `null`
 * while their condition is false.
 */
export interface Timers {
  // Unconditional (start at birth)
  hungerDecay: number;
  hygieneDecay: number;
  /** Counted from birth or the last completed workout (milestone 2). */
  fitnessDecay: number;
  // Conditional
  energyDecay: number | null;
  happinessDecay: number | null;
  /** H3: Hunger = 0 */
  starving: number | null;
  /** H4: Hygiene = 0 */
  filthy: number | null;
  energyRegen: number | null;
  /** H1 and H2 share this timer; the amount is decided when it fires. */
  healthRegen: number | null;
  randomSleep: number | null;
}
export type TimerKey = keyof Timers;
export type UnconditionalTimerKey = 'hungerDecay' | 'hygieneDecay' | 'fitnessDecay';
export type ConditionalTimerKey = Exclude<TimerKey, UnconditionalTimerKey>;

/**
 * egg      – the bag of gnocchi, before birth
 * alive    – the simulation runs minute by minute
 * dead     – health death: grave and ghost, everything frozen until the ghost is sent to heaven
 * departed – natural death: waits until the farewell animation has been shown, then a new egg starts
 */
export type Phase = 'egg' | 'alive' | 'dead' | 'departed';

export interface GameState {
  /** Seeded RNG state (uint32). */
  rng: number;
  generation: number;
  petType: PetType;
  phase: Phase;
  /** Wall-clock ms when the egg appeared. Birth = eggStartedAt + 30 s. */
  eggStartedAt: number;
  /** Wall-clock ms of birth, null during the egg phase. */
  bornAt: number | null;
  /** Wall-clock ms of the health death or natural death, null otherwise. */
  endedAt: number | null;
  /** Wall-clock ms of the last simulated minute (while alive). */
  lastTickAt: number;
  /** Wall-clock ms of the last advanceTo() call, used to detect the clock moving backward. */
  lastSeenAt: number;
  /** Simulated minutes since birth. Age in years = floor(minutesAlive / 120). */
  minutesAlive: number;
  stats: Stats;
  inBed: boolean;
  timers: Timers;
  /** Energy reached 0; the collapse happens at the next state check (after any action completes). */
  pendingCollapse: boolean;
  /** Minute index (minutesAlive) at which the pet auto-wakes, once Energy reached 5 in bed. */
  autoWakeAtMinute: number | null;
  /** Lifespan bonus: set when Fitness reaches 5, cleared when Fitness drops below 4. */
  fitnessBonusActive: boolean;
  /** Minute index (minutesAlive) of the scheduled natural death. */
  naturalDeathAtMinute: number | null;
  /** The hatching animation should be shown (cleared by the UI, or 10 min after birth). */
  hatchAnimationPending: boolean;
}

export type SleepCause = 'player' | 'collapse' | 'random';
export type WakeCause = 'player' | 'auto';

/** Things that happened during simulation, with the wall-clock ms they happened at. */
export type SimEvent =
  | { type: 'eggAppeared'; at: number; generation: number; petType: PetType }
  | { type: 'hatched'; at: number }
  | { type: 'collapsed'; at: number }
  | { type: 'fellAsleep'; at: number; cause: SleepCause }
  | { type: 'wokeUp'; at: number; cause: WakeCause }
  | { type: 'naturalDeathScheduled'; at: number; atMinute: number }
  | { type: 'naturalDeathCancelled'; at: number }
  | { type: 'diedOfHealth'; at: number }
  | { type: 'departed'; at: number }
  | { type: 'clockMovedBack'; at: number; byMs: number };

export type RefusalReason =
  | 'not-alive'
  | 'busy'
  | 'already-in-bed'
  | 'not-in-bed'
  | 'energy-too-high'
  | 'energy-too-low'
  | 'not-dead'
  | 'not-departed'
  | 'no-hatch-animation';

export type CommandResult =
  | { ok: true; events: SimEvent[] }
  | { ok: false; reason: RefusalReason; events: SimEvent[] };

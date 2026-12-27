/** The pet types (6), easiest first: the order of the spec's table, the debug tools and the next-type weights. */
export const PET_TYPES = ['regular', 'active', 'artistic', 'nerd', 'hyperphagic', 'depressive', 'anorexic'] as const;
export type PetType = (typeof PET_TYPES)[number];

/** Haircuts (7.3): each pet gets one when its egg appears, all with equal chance, shown from 20 years. */
export const HAIR_STYLES = [
  'crew',
  'sidePart',
  'spikes',
  'curls',
  'springCurl',
  'kissCurl',
  'tuft',
  'bob',
  'topBun',
  'buns',
  'sidePartFlower',
  'sideSweep',
  'sidePonytail',
] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

/** The stats the illness can strike and cap (4.10), besides Health. */
export const ILLNESS_STATS = ['happiness', 'energy', 'hunger', 'hygiene'] as const;
export type IllnessStat = (typeof ILLNESS_STATS)[number];

/** Stats shown as 0–5 bars, in steps of 0.5. */
export type BarStat =
  'health' | 'hunger' | 'happiness' | 'hygiene' | 'energy' | 'fitness' | 'intelligence' | 'art' | 'fame';

export const BAR_STATS: readonly BarStat[] = [
  'health',
  'hunger',
  'happiness',
  'hygiene',
  'energy',
  'fitness',
  'intelligence',
  'art',
  'fame',
];

export interface Stats {
  health: number;
  hunger: number;
  happiness: number;
  hygiene: number;
  energy: number;
  fitness: number;
  /** Raised by reading; lowered only by the Happiness overdraft (4.3). */
  intelligence: number;
  /** Never decreases. Raised by arts. */
  art: number;
  /** Raised by streaming and busking from the adult cake, lowered by its decay (4.11). */
  fame: number;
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
  /** Counted from birth or the last completed exercise (workout or manual labor). */
  fitnessDecay: number;
  happinessDecay: number;
  // Conditional
  energyDecay: number | null;
  /** H3: Hunger = 0 */
  starving: number | null;
  /** H4: Hygiene = 0 */
  filthy: number | null;
  /** H6: Happiness = 0 */
  miserable: number | null;
  /** H7: Energy < 2, from the adult cake (8.5) */
  lowEnergy: number | null;
  /** The illness (4.10): the time spent well enough to catch it. Off while sneezing, ill or immune. */
  illnessCount: number | null;
  /** The illness's own Health loss (4.10), while ill, under the vitamins' protection too. */
  illnessLoss: number | null;
  /** From the old cake (4.7): time awake since the last reading, video games or lucky nerd roll. Paused asleep. */
  intelligenceDecay: number | null;
  /** From the adult cake (4.11): the time since the last completed stream, asleep too. */
  fameDecay: number | null;
  energyRegen: number | null;
  /** Asleep with Happiness < 2: +0.5 Happiness (4.3). */
  happinessRegen: number | null;
  /** H1, H1b and H2 share this timer; the amount is decided when it fires. */
  healthRegen: number | null;
  randomSleep: number | null;
}
export type TimerKey = keyof Timers;
export type UnconditionalTimerKey = 'hungerDecay' | 'hygieneDecay' | 'fitnessDecay' | 'happinessDecay';
export type ConditionalTimerKey = Exclude<TimerKey, UnconditionalTimerKey>;

/**
 * egg      – the bag of gnocchi, before birth
 * alive    – the simulation runs minute by minute
 * dead     – health death: grave and ghost, everything frozen until the ghost is sent to heaven
 * departed – natural death: waits until the farewell animation has been shown, then a new egg starts
 */
export type Phase = 'egg' | 'alive' | 'dead' | 'departed';

/** The look's age stages (7.3): young, then one per age step (8.5). */
export const AGE_STAGES = ['young', 'adult', 'old'] as const;
export type AgeStage = (typeof AGE_STAGES)[number];

/** Every player action of section 5, except sleeping in bed (see goToBed / wakeUp). */
export const ACTION_IDS = [
  'burger',
  'cake',
  'salad',
  'potato',
  'coffee',
  'water',
  'ketchup',
  'powerNap',
  'bath',
  'washHands',
  'perfume',
  'reading',
  'videoGames',
  'workout',
  'arts',
  'walk',
  'gardening',
  'meditation',
  'doctor',
  'therapy',
  'vitamins',
  'hospital',
  'deskJob',
  'manualLabor',
  'busking',
  'influencer',
  'restaurant',
  'cinema',
  'drinks',
  'barber',
  'spa',
] as const;
export type ActionId = (typeof ACTION_IDS)[number];

/** What the pet can be busy with: an action, or eating what it cooked (5.3), which only the kitchen's Eat starts. */
export type RunningActionId = ActionId | 'cookedMeal';

/** The minigames (5.1): played by the player for as long as they take, so never a timed action. The kitchen (5.3) is one. */
export const MINIGAME_IDS = ['boardGames', 'cooking'] as const;
export type MinigameId = (typeof MINIGAME_IDS)[number];

/** The games of the Board games item (5.6). The pet picks one. */
export const BOARD_GAMES = ['rockPaperScissors', 'ticTacToe', 'numberGuessing', 'mentalMath'] as const;
export type BoardGame = (typeof BOARD_GAMES)[number];

/** What the pet can cook (5.3). */
export const RECIPES = ['spaghetti', 'burger', 'friedRice'] as const;
export type Recipe = (typeof RECIPES)[number];
/** The dish the pet wants to be cooked (5.3). `metAt`: wall-clock ms at which it got it, null while it still wants it. */
export interface Craving {
  recipe: Recipe;
  metAt: number | null;
}
/** How many of a recipe's three steps are cooked: each one ends on a plate the pet can eat. */
export type CookedStep = 1 | 2 | 3;
/** A cooked dish: the recipe, eaten after this step. */
export interface CookedDish {
  recipe: Recipe;
  step: CookedStep;
}
/** What a plate would give and cost now. */
export interface PlateOffer {
  step: CookedStep;
  hunger: number;
  cost: number;
  affordable: boolean;
}

/** What the menu can start: a timed action or a minigame. */
export type ChoiceId = ActionId | MinigameId;

/** How a stream went (5.8): its one roll, or null (nothing happened). */
export type FameResult = 'viral' | 'climb' | 'badBuzz';

/** What can wait in the queue (5.1): an action, or the bed (see goToBed). */
export type QueueItem = ActionId | 'bed';

/**
 * The pet has caught an illness and sneezes (4.10). It strikes at `strikesAt` (wall-clock ms), once the player
 * has been there while it sneezed (`seen`).
 */
export interface Sneezing {
  strikesAt: number;
  seen: boolean;
}

/** The action in progress. Timestamps are wall-clock ms. */
export interface ActiveAction {
  id: RunningActionId;
  startedAt: number;
  endsAt: number;
  /** Bath only: number of +0.5 Hygiene steps already applied. */
  bathSteps: number;
  /** Manual labor only: coins taken off the pay, from the Energy at the start (5.8). */
  laborPayMalus: number;
  /** What the pet is eating (5.3): with `cookedMeal`, and only with it. */
  dish: CookedDish | null;
}

/** How a minigame ended (5.1). Cancelled: by the player, by closing the page, or left alone too long: nothing happened. */
export type MinigameResult = 'success' | 'failure' | 'cancelled';

/** The minigame in progress (5.1). It has no end time: the player's own end or cancel stops it. */
export interface RunningMinigame {
  id: MinigameId;
  /** The board game played; null in the kitchen. */
  game: BoardGame | null;
  /** Everything random in the game follows from it: a new one at every start. */
  seed: number;
  /** Wall-clock ms. */
  startedAt: number;
}

export interface GameState {
  /** Seeded RNG state (uint32). */
  rng: number;
  generation: number;
  petType: PetType;
  /** Haircut, rolled when the egg appears, shown from 20 years (7.3). */
  hair: HairStyle;
  /** The rare mustache, rolled when the egg appears, shown from 20 years (7.3). */
  mustache: boolean;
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
  /**
   * How many age steps (`AGE_STEP_YEARS`) have had their birthday cake (8.5): 0 to 2. The look
   * (7.3) and the prices (5.3, 5.7) follow it, not the age. Raised by `celebrateBirthday`, one step at a time.
   */
  birthdaysCelebrated: number;
  /** The action in progress (the pet is busy), or null. */
  action: ActiveAction | null;
  /** The minigame in progress (the pet is busy too), or null. Never at the same time as `action`. */
  minigame: RunningMinigame | null;
  /** The board game the pet wants (5.6), or null: drawn at a start, kept on a cancel, cleared once completed. */
  wantedBoardGame: BoardGame | null;
  /** The dish the pet wants, or the last one it wanted and got (5.3). Null: none yet, drawn at the next visit to the kitchen. */
  craving: Craving | null;
  /**
   * What waits for the running action to end, or for the pet to wake up, the next one first (5.1): at
   * most `queueSlots`. Empty before the adult cake, and once dead or departed.
   */
  queue: QueueItem[];
  /** Wall-clock ms at which each action's or minigame's cooldown ends. Missing = no cooldown. */
  cooldownUntil: Partial<Record<ChoiceId, number>>;
  /** Wall-clock ms of the last cake that got the +1 Happiness bonus (once per 4 h). */
  cakeBonusAt: number | null;
  /** Wall-clock ms of the last salad that got the +0.5 Health bonus (once per 6 h). */
  saladBonusAt: number | null;
  /** Wall-clock ms of the last failed walk that gave the +0.5 Happiness consolation (once per 3 h, 5.6). */
  walkConsolationAt: number | null;
  /** Wall-clock ms of each coffee completed in the last 24 h, oldest first (too much coffee, 5.3). */
  coffeeLog: number[];
  /** Wall-clock ms of each cake completed in the last 6 h, oldest first (cake overindulgence, 5.3). */
  cakeLog: number[];
  /**
   * Wall-clock ms until which the energy decay is faster after too much coffee (4.5, 5.3), or null.
   * Each coffee from the 4th in 24 h sets it to its completion + 6 h. Kept once past (harmless).
   */
  coffeeRushUntil: number | null;
  /**
   * Wall-clock ms until which the vitamins pause the passive Health losses (4.1, 5.7), or null. Set to
   * their completion + 6 h. Kept once past (harmless).
   */
  protectedUntil: number | null;
  /** Wall-clock ms until which the perfume keeps the Hygiene from dropping (4.4), or null. Kept once past (harmless). */
  perfumedUntil: number | null;
  /** Wall-clock ms from which petting gives Happiness again (4.3), or null. The player is never told. Kept once past. */
  pettingReadyAt: number | null;
  /** The stat the illness struck, capped until the cure (4.10), or null when the pet isn't ill. */
  ill: IllnessStat | null;
  /** Wall-clock ms until which a cured pet can't catch another illness (5.7), or null. Kept once past (harmless). */
  immuneUntil: number | null;
  /** The illness the pet has caught and that hasn't struck yet (4.10), or null. */
  sneezing: Sneezing | null;
  /**
   * Wall-clock ms of the last busk that cost no Energy and isn't paired yet, or null (busking
   * Energy comes in pairs, 5.8).
   */
  unpairedBuskAt: number | null;
  /**
   * Wall-clock ms of the last overeat that cost no Fitness and isn't paired yet, or null (overeating
   * Fitness comes in pairs, 4.2).
   */
  unpairedOvereatAt: number | null;
  /**
   * A burger completed with no workout cooldown running has stored its cut (5.3): the next completed
   * workout gets a cooldown shorter by BURGER_WORKOUT_CUT_MS, and the cut is used.
   */
  workoutCutStored: boolean;
  /**
   * Wall-clock ms at which the workout cooldown that has had a burger's cut ends, or null (5.3). That
   * cooldown counts as cut while `cooldownUntil.workout` equals it, so a burger can't cut it again.
   */
  workoutCutCooldownEnd: number | null;
  /**
   * Wall-clock ms at which each completed meal's delayed Hygiene loss is due, one entry per meal,
   * oldest first (4.4, 5.3). Each is applied, then removed, in the minute step whose end reaches it.
   */
  mealHygieneDue: number[];
  /**
   * The player is away (set by `setAway`; the app sets it when the page is hidden or closed). It belongs
   * to the player, not the pet: a new generation keeps it. While away, a tired pet goes to bed on its
   * own (4.5).
   */
  away: boolean;
}

/** The top-level `GameState` fields whose value is a number, a nullable number or a list of numbers. */
type NumericField = {
  [K in keyof GameState]: GameState[K] extends number | null | number[] ? K : never;
}[keyof GameState];

/**
 * The top-level `GameState` fields that hold wall-clock ms (a time, a time or null, or a list of
 * times), all moved back when the clock moves back (3.1). `action`, `minigame`, `cooldownUntil`,
 * `sneezing` and `lastSeenAt` are handled on their own. A test checks every field of the state is classified.
 */
export const WALL_CLOCK_FIELDS = [
  'eggStartedAt',
  'bornAt',
  'endedAt',
  'lastTickAt',
  'cakeBonusAt',
  'saladBonusAt',
  'walkConsolationAt',
  'coffeeLog',
  'cakeLog',
  'coffeeRushUntil',
  'protectedUntil',
  'perfumedUntil',
  'pettingReadyAt',
  'immuneUntil',
  'unpairedBuskAt',
  'unpairedOvereatAt',
  'mealHygieneDue',
  'workoutCutCooldownEnd',
] as const satisfies readonly NumericField[];
export type WallClockField = (typeof WALL_CLOCK_FIELDS)[number];

export type StatKey = keyof Stats;

/** `away`: an awake pet at Energy ≤ 0.5 while the player is away (4.5). */
export type SleepCause = 'player' | 'collapse' | 'random' | 'away';
export type WakeCause = 'player' | 'auto';
/**
 * Why a waiting action left the queue without its turn (5.1): the player removed it, Intelligence
 * dropped below 4 (`slots`), or the pet fell asleep without being put to bed, died or left (`cleared`).
 */
export type UnqueueCause = 'player' | 'slots' | 'cleared';

/** Things that happened during simulation, with the wall-clock ms they happened at. */
export type SimEvent =
  /** `inherited`: what the new pet got from the one that died of old age (8.4), empty otherwise. */
  | {
      type: 'eggAppeared';
      at: number;
      generation: number;
      petType: PetType;
      inherited: Partial<Record<'intelligence' | 'art' | 'fitness' | 'fame', number>>;
    }
  | { type: 'hatched'; at: number }
  /** `stage`: the stage the pet's look moves to (8.5). */
  | { type: 'birthdayCelebrated'; at: number; stage: AgeStage }
  | { type: 'collapsed'; at: number }
  | { type: 'fellAsleep'; at: number; cause: SleepCause }
  | { type: 'wokeUp'; at: number; cause: WakeCause }
  /** The pet has caught an illness (4.10): it sneezes until it strikes, or until it is stopped. */
  | { type: 'sneezing'; at: number }
  | { type: 'sneezingStopped'; at: number; by: 'doctor' | 'vitamins' }
  /** The illness strikes (4.10): the main stat, capped until the cure, and the two others it took a little of. */
  | { type: 'fellIll'; at: number; stat: IllnessStat; others: IllnessStat[] }
  /** The player petted the pet, and it gave Happiness (4.3). */
  | { type: 'petted'; at: number }
  | { type: 'cured'; at: number; by: 'doctor' | 'hospital' }
  | { type: 'naturalDeathScheduled'; at: number; atMinute: number }
  | { type: 'naturalDeathCancelled'; at: number }
  | { type: 'diedOfHealth'; at: number }
  | { type: 'departed'; at: number }
  | { type: 'clockMovedBack'; at: number; byMs: number }
  | { type: 'actionStarted'; at: number; action: RunningActionId; endsAt: number }
  /** `changes`: how each stat changed through the action's own effects (before any collapse). */
  | {
      type: 'actionCompleted';
      at: number;
      action: RunningActionId;
      changes: Partial<Record<StatKey, number>>;
      /** How an evening with friends went (5.9). Only the drinks have one. */
      evening?: EveningMood;
      /** How the Fame went (5.8), when something happened: a stream's result, or a busk's climb. */
      fame?: FameResult;
    }
  | { type: 'actionCancelled'; at: number; action: RunningActionId }
  | { type: 'actionInterrupted'; at: number; action: RunningActionId; cause: 'diedOfHealth' | 'departed' }
  | { type: 'actionQueued'; at: number; action: QueueItem }
  | { type: 'actionUnqueued'; at: number; action: QueueItem; cause: UnqueueCause }
  /** Its turn came and the pet couldn't do it (5.1). `headShake`: false while the player is away. */
  | { type: 'queueRefused'; at: number; action: QueueItem; reason: RefusalReason; headShake: boolean }
  | { type: 'minigameStarted'; at: number; minigame: MinigameId; game: BoardGame | null; seed: number }
  /** `changes`: how each stat changed through the game's own effects (before any collapse). */
  | {
      type: 'minigameCompleted';
      at: number;
      minigame: MinigameId;
      game: BoardGame;
      success: boolean;
      changes: Partial<Record<StatKey, number>>;
    }
  | { type: 'minigameCancelled'; at: number; minigame: MinigameId; game: BoardGame | null }
  /** The player chose Eat (5.3): the kitchen closes and the pet starts eating. */
  | { type: 'mealCooked'; at: number; dish: CookedDish }
  | {
      type: 'minigameInterrupted';
      at: number;
      minigame: MinigameId;
      game: BoardGame | null;
      cause: 'diedOfHealth' | 'departed';
    }
  | { type: 'bathStep'; at: number; step: number; hygiene: number }
  /** `fitnessLoss`: 0 for a free overeat (the first of a pair, 4.2). */
  | { type: 'overate'; at: number; fitnessLoss: number };

/** How an evening with friends went (5.9): the roll at the end of the drinks picks one. */
export type EveningMood = 'quiet' | 'good' | 'wild';

export type RefusalReason =
  | 'not-alive'
  | 'busy'
  | 'already-in-bed'
  | 'not-in-bed'
  | 'energy-too-high'
  | 'energy-too-low'
  | 'not-dead'
  | 'not-departed'
  | 'no-hatch-animation'
  | 'not-egg'
  | 'no-birthday'
  // Actions (section 5)
  /** Adult food (coffee) before the adult birthday cake (5.3): not in the menu. */
  | 'too-young'
  | 'asleep'
  | 'cooldown'
  | 'not-busy'
  /** The minigame to end isn't running (5.1): none is, or another one has started since. */
  | 'not-playing'
  /**
   * The queue (5.1): no free slot; already running or waiting, and too soon to do again; nothing to remove.
   */
  | 'queue-full'
  | 'already-queued'
  | 'not-queued'
  | 'hunger-full'
  | 'too-sad-to-eat'
  | 'anorexic-hunger'
  | 'not-enough-money'
  | 'nap-energy-too-high'
  | 'health-full'
  | 'happiness-full'
  /** Ill, at the most the illness allows (4.10): a meal at the capped Hunger, therapy at the capped Happiness. */
  | 'ill-capped'
  | 'not-allowed-for-type'
  /** Active type: reading, video games and arts at Energy > 3. */
  | 'too-energetic'
  /** Working out at Hunger < 2. */
  | 'too-hungry'
  | 'too-dirty'
  /** Petted again during the hidden wait (4.3). */
  | 'petted-lately';

export type CommandResult =
  | { ok: true; events: SimEvent[] }
  /** `headShake`: the UI plays the "no" head shake (spec 5.2). */
  | { ok: false; reason: RefusalReason; headShake: boolean; events: SimEvent[] };

/**
 * What the actions menu shows for an action (spec 5.2):
 * - available: it starts, or joins the queue while an adult is busy or in bed (5.1)
 * - unavailable: the menu itself is not offered (not alive, busy, asleep), or this item isn't
 *   (adult food before the adult cake: the menu leaves it out; the queue is full, or the action is
 *   already running or waiting and its cooldown won't be over at its turn)
 * - cooldown: greyed out with a countdown to `readyAt`. One that joins the queue: only when the cooldown
 *   is still running at its turn
 * - unaffordable: greyed out with its price, no head shake (not enough money for `cost`)
 * - refused: selectable, but selecting it plays the head shake
 */
export type ActionStatus =
  | { kind: 'available' }
  | { kind: 'unavailable'; reason: 'not-alive' | 'too-young' | 'busy' | 'asleep' | 'queue-full' | 'already-queued' }
  | { kind: 'cooldown'; readyAt: number }
  | { kind: 'unaffordable'; cost: number }
  | { kind: 'refused'; reason: RefusalReason };

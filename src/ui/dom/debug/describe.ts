import {
  ACTION_IDS,
  ACTIVE_CALM_MAX_ENERGY,
  AGE_STEP_YEARS,
  ALL_TIMERS,
  AWAY_BEDTIME_MAX_ENERGY,
  BAR_STATS,
  BED_ENERGY_LIMIT,
  BURGER_WORKOUT_CUT_MS,
  CAKE_BONUS,
  COFFEE_OVERDOSE,
  ENERGY_DECAY_CUT,
  FOOD_REFUSAL_SAD,
  H5_EXHAUSTED_LOSS,
  HATCH_ANIMATION_WINDOW_MS,
  HOUR_MS,
  MINIGAME_IDS,
  MINUTE_MS,
  PETTING,
  POWER_NAP,
  SALAD_BONUS,
  STAT_MAX,
  STAT_STEP,
  WAKE_MIN_ENERGY,
  WALK,
  WORKOUT,
  ageStepsReached,
  ageYears,
  bonusReadyAt,
  busyInfo,
  lookStage,
  queueSlots,
  hatchAt,
  illnessCap,
  lifespanBonuses,
  lifespanYears,
  recentCoffees,
  timerInfo,
  walkChance,
  workoutCutState,
} from '../../../sim';
import type { BoardGame, GameState, MinigameId, RefusalReason, SimEvent } from '../../../sim';
import type { DebugClock } from '../../../app/clock';

// What the debug panel writes: the events of its log and the state, as plain text. No DOM here: the panel shows them.

export const REFUSALS: Record<RefusalReason, string> = {
  'not-alive': 'the pet is not alive',
  busy: 'the pet is busy',
  'already-in-bed': 'already in bed',
  'not-in-bed': 'not in bed',
  'energy-too-high': `Energy must be below ${BED_ENERGY_LIMIT} to go to bed`,
  'energy-too-low': `Energy must be at least ${WAKE_MIN_ENERGY} to wake up`,
  'not-dead': 'there is no ghost',
  'not-departed': 'there is no farewell in progress',
  'no-hatch-animation': 'no hatching animation pending',
  'not-egg': 'already hatched',
  'no-birthday': 'no birthday cake waiting',
  asleep: 'the pet is asleep',
  cooldown: 'on cooldown',
  'not-busy': 'no action in progress',
  'not-playing': 'no minigame running',
  'queue-full': 'the queue is full',
  'already-queued': 'already running or waiting, and it has a cooldown',
  'not-queued': 'no longer waiting there',
  'hunger-full': 'Hunger is full',
  'too-sad-to-eat': `Happiness ≤ ${FOOD_REFUSAL_SAD.maxHappiness} and Hunger ≥ ${FOOD_REFUSAL_SAD.minHunger}: refuses food`,
  'anorexic-hunger': 'anorexic: Hunger ≥ its cap',
  'not-enough-money': 'not enough money',
  'too-young': 'not before the adult birthday cake',
  'nap-energy-too-high': `Energy must be below ${POWER_NAP.maxEnergy} for a power nap`,
  'health-full': 'Health is full',
  'happiness-full': 'Happiness is full',
  'ill-capped': 'ill: this stat is at the most the illness allows',
  'not-allowed-for-type': 'not allowed for this pet type',
  'too-energetic': `active: too energetic (Energy > ${ACTIVE_CALM_MAX_ENERGY}) for reading, video games, board games, arts and meditation`,
  'too-hungry': `Hunger below ${WORKOUT.minHunger}: too hungry to work out`,
  'too-dirty': 'Hygiene 0: too dirty for activities and work',
  'petted-lately': 'petted lately: the hidden wait isn’t over',
};

const MINIGAMES: Record<MinigameId, string> = { boardGames: 'board games', cooking: 'cooking' };
export const GAMES: Record<BoardGame, string> = {
  rockPaperScissors: 'rock paper scissors',
  ticTacToe: 'tic tac toe',
  numberGuessing: 'number guessing',
  mentalMath: 'mental math',
};
const gameName = (g: { minigame: MinigameId; game: BoardGame | null }) =>
  MINIGAMES[g.minigame] + (g.game ? ` (${GAMES[g.game]})` : '');

// ---------- formatting ----------

export function fmtTime(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function fmtDuration(totalMin: number): string {
  const sign = totalMin < 0 ? '-' : '';
  const m = Math.abs(Math.round(totalMin));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  const days = d ? `${d}d ` : '';
  const hours = d || h ? `${h}h ` : '';
  return `${sign}${days}${hours}${String(mm).padStart(d || h ? 2 : 1, '0')}m`;
}

/** Duration with seconds, for actions and cooldowns. */
function fmtMs(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  if (h) return `${h}h ${p(m)}m ${p(sec)}s`;
  if (m) return `${m}m ${p(sec)}s`;
  return `${sec}s`;
}

function fmtChanges(changes: Partial<Record<string, number>>): string {
  const parts = Object.entries(changes).map(([k, v = 0]) => `${v > 0 ? '+' : '−'}${Math.abs(v)} ${k}`);
  return parts.length ? parts.join(', ') : 'no change';
}

function bar(value: number): string {
  let out = '';
  for (let i = 0; i < STAT_MAX; i++) out += value >= i + 1 ? '█' : value >= i + STAT_STEP ? '▌' : '·';
  return out;
}

function inheritedText(inherited: Partial<Record<string, number>>): string {
  const parts = Object.entries(inherited).map(([k, v]) => `+${v} ${k}`);
  return parts.length ? `, inherits ${parts.join(', ')}` : '';
}

export function describeEvent(e: SimEvent): string {
  switch (e.type) {
    case 'eggAppeared':
      return `Egg appeared (generation ${e.generation}, type ${e.petType}${inheritedText(e.inherited)})`;
    case 'hatched':
      return 'Hatched: the pet is born';
    case 'birthdayCelebrated':
      return `Birthday celebrated: the ${e.stage} look shows`;
    case 'collapsed':
      return `Collapsed from exhaustion (H5: −${H5_EXHAUSTED_LOSS} Health)`;
    case 'fellAsleep':
      return `Fell asleep in bed (${e.cause})`;
    case 'wokeUp':
      return `Woke up (${e.cause})`;
    case 'fellIll':
      return `Fell ill: ${e.stat} struck and capped, a little less ${e.others.join(' and ')}`;
    case 'sneezing':
      return 'Caught an illness: sneezing';
    case 'sneezingStopped':
      return `Sneezing stopped by the ${e.by}`;
    case 'petted':
      return `Petted (+${PETTING.happiness} Happiness, within the cap): the hidden wait starts`;
    case 'cured':
      return `Cured by the ${e.by}`;
    case 'naturalDeathScheduled':
      return `Age reached lifespan: natural death scheduled at minute ${e.atMinute}`;
    case 'naturalDeathCancelled':
      return 'Lifespan back above age: scheduled natural death cancelled';
    case 'diedOfHealth':
      return 'Died (Health 0): grave and ghost, everything frozen (click the ghost, or Say goodbye)';
    case 'departed':
      return 'Natural death: farewell animation';
    case 'clockMovedBack':
      return `Clock moved backward by ${fmtDuration(e.byMs / MINUTE_MS)}: nothing simulated`;
    case 'actionStarted':
      return `Started ${e.action} (ends ${fmtTime(e.endsAt)})`;
    case 'actionCompleted':
      return `Completed ${e.action}${e.evening ? ` (a ${e.evening} evening)` : ''}${e.fame ? ` (fame: ${e.fame})` : ''}: ${fmtChanges(e.changes)}`;
    case 'actionCancelled':
      return `Cancelled ${e.action}: no effect, no cooldown`;
    case 'actionInterrupted':
      return `${e.action} interrupted by ${e.cause === 'departed' ? 'the natural death' : 'the health death'}`;
    case 'actionQueued':
      return `Queued ${e.action}`;
    case 'actionUnqueued': {
      const why = { player: 'removed', slots: 'no slot left', cleared: 'queue cleared' };
      return `${e.action} left the queue: ${why[e.cause]}`;
    }
    case 'queueRefused':
      return `${e.action} refused at its turn: ${REFUSALS[e.reason]}${e.headShake ? '' : ' (no head shake: away)'}`;
    case 'minigameStarted':
      return `Started ${gameName(e)}, seed ${e.seed}`;
    case 'minigameCompleted':
      return `Completed ${gameName(e)}, ${e.success ? 'success' : 'failure'}: ${fmtChanges(e.changes)}`;
    case 'minigameCancelled':
      return `Cancelled ${gameName(e)}: no effect, no cooldown`;
    case 'mealCooked':
      return `Cooked ${e.dish.recipe}, plate ${e.dish.step}`;
    case 'minigameInterrupted':
      return `${gameName(e)} interrupted by ${e.cause === 'departed' ? 'the natural death' : 'the health death'}`;
    case 'bathStep':
      return `Bath step ${e.step}: Hygiene ${e.hygiene.toFixed(1)}`;
    case 'overate':
      return e.fitnessLoss > 0 ? `Overate: −${e.fitnessLoss} Fitness (paired)` : 'Overate: free (unpaired)';
  }
}

export function describeState(
  s: GameState,
  clock: DebugClock,
  realNow: number,
  now: number,
  lastInputAt: number | null,
): string {
  const L: string[] = [];
  const minutesUntil = (minute: number) => minute - s.minutesAlive;

  L.push('CLOCK');
  L.push(`  real time   ${fmtTime(realNow)}`);
  L.push(
    `  game time   ${fmtTime(now)}   (offset ${fmtDuration(clock.offsetMs / MINUTE_MS)}, speed ${clock.multiplier}×)`,
  );
  L.push('');
  L.push('PET');
  L.push(`  generation ${s.generation}   type ${s.petType}   phase ${s.phase}`);
  L.push(
    `  look           ${s.hair}${s.mustache ? ' + mustache' : ''} (shown from the ${AGE_STEP_YEARS[0]} years cake)`,
  );
  L.push(
    `  birthdays      look ${lookStage(s)}, ${s.birthdaysCelebrated} of ${ageStepsReached(s)} reached steps celebrated (steps at ${AGE_STEP_YEARS.join(', ')} years)`,
  );
  L.push(`  egg appeared   ${fmtTime(s.eggStartedAt)}`);
  if (s.phase === 'egg') L.push(`  hatches in     ${Math.max(0, Math.ceil((hatchAt(s) - now) / 1000))} s`);
  if (s.bornAt !== null) {
    L.push(`  born           ${fmtTime(s.bornAt)}`);
    L.push(
      `  hatch animation pending: ${s.hatchAnimationPending ? `yes (window ends ${fmtTime(s.bornAt + HATCH_ANIMATION_WINDOW_MS)})` : 'no'}`,
    );
  }
  if (s.endedAt !== null) L.push(`  ended          ${fmtTime(s.endedAt)}`);

  if (s.phase !== 'egg') {
    const b = lifespanBonuses(s);
    const flag = (on: boolean) => (on ? 'ON' : 'off');
    L.push(`  age            ${ageYears(s)} years   (${s.minutesAlive} min alive, ${fmtDuration(s.minutesAlive)})`);
    L.push(
      `  lifespan       ${lifespanYears(s)} years   bonuses: intelligence ${flag(b.intelligence)}, fitness ${flag(b.fitness)}, happiness ${flag(b.happiness)}`,
    );
    L.push(
      `  natural death  ${
        s.naturalDeathAtMinute === null
          ? 'not scheduled'
          : `scheduled at minute ${s.naturalDeathAtMinute} (in ${fmtDuration(minutesUntil(s.naturalDeathAtMinute))})`
      }`,
    );
    L.push(
      `  sleep          ${s.inBed ? 'IN BED' : 'awake'}${
        s.autoWakeAtMinute !== null
          ? `   auto-wake at minute ${s.autoWakeAtMinute} (in ${fmtDuration(minutesUntil(s.autoWakeAtMinute))})`
          : ''
      }`,
    );
    L.push(`  pending collapse: ${s.pendingCollapse ? 'yes' : 'no'}`);
    L.push(`  player away: ${s.away ? `yes (tired pet goes to bed at Energy ≤ ${AWAY_BEDTIME_MAX_ENERGY})` : 'no'}`);

    L.push('');
    L.push('ACTION');
    const busy = busyInfo(s, now);
    if (busy && s.action) {
      const cells = 20;
      const done = Math.round((1 - busy.fractionRemaining) * cells);
      let extra = '';
      if (s.action.id === 'bath') extra = `   (${s.action.bathSteps} bath steps)`;
      if (s.action.dish) extra = `   (${s.action.dish.recipe}, plate ${s.action.dish.step})`;
      L.push(
        `  busy: ${busy.action}   [${'#'.repeat(done)}${'.'.repeat(cells - done)}]   ` +
          `${fmtMs(busy.remainingMs)} left of ${fmtMs(busy.endsAt - busy.startedAt)}${extra}`,
      );
    } else {
      L.push('  not busy');
    }
    if (s.minigame) {
      const { id, game, seed, startedAt } = s.minigame;
      const input = lastInputAt === null ? '' : `, last input ${fmtMs(now - lastInputAt)} ago`;
      L.push(`  minigame: ${gameName({ minigame: id, game })}, seed ${seed}, started ${fmtTime(startedAt)}${input}`);
    } else {
      L.push('  no minigame');
    }
    L.push(`  wanted board game: ${s.wantedBoardGame ? GAMES[s.wantedBoardGame] : 'none'}`);
    L.push(`  queue (${queueSlots(s)} slots): ${s.queue.length ? s.queue.join(', ') : 'empty'}`);
    const cooling = [...ACTION_IDS, ...MINIGAME_IDS].filter((id) => (s.cooldownUntil[id] ?? -Infinity) > now);
    L.push(
      `  cooldowns: ${cooling.length ? cooling.map((id) => `${id} ${fmtMs(s.cooldownUntil[id]! - now)}`).join(', ') : 'none'}`,
    );
    const bonus = (lastAt: number | null, windowMs: number) => {
      const ready = bonusReadyAt(lastAt, windowMs);
      return ready === null || now >= ready ? 'available' : `in ${fmtMs(ready - now)}`;
    };
    L.push(
      `  cake bonus (+${CAKE_BONUS.happiness} Happiness) ${bonus(s.cakeBonusAt, CAKE_BONUS.windowMs)}   ` +
        `salad bonus (+${SALAD_BONUS.health} Health) ${bonus(s.saladBonusAt, SALAD_BONUS.windowMs)}`,
    );
    const cut = { stored: 'waiting for the next workout', used: 'used on the running cooldown', none: 'none' };
    L.push(`  burger cut (−${BURGER_WORKOUT_CUT_MS / HOUR_MS} h workout cooldown): ${cut[workoutCutState(s, now)]}`);
    L.push(
      `  walk: ${walkChance(s.stats)}% chance of +${WALK.happiness} Happiness   ` +
        `failed-walk +${WALK.consolation.happiness} Happiness ${bonus(s.walkConsolationAt, WALK.consolation.windowMs)}`,
    );
    const coffees = recentCoffees(s, now);
    L.push(
      `  coffees in the last ${COFFEE_OVERDOSE.windowMs / HOUR_MS} h: ${coffees}` +
        (coffees >= COFFEE_OVERDOSE.freeCount ? `   (the next one costs ${-COFFEE_OVERDOSE.health} Health)` : ''),
    );
    if (s.coffeeRushUntil !== null && now < s.coffeeRushUntil) {
      L.push(
        `  coffee rush: energy decay ${ENERGY_DECAY_CUT.coffeeRush} min faster for ${fmtMs(s.coffeeRushUntil - now)}`,
      );
    }
    if (s.protectedUntil !== null && now < s.protectedUntil) {
      L.push(`  vitamins: passive Health losses paused for ${fmtMs(s.protectedUntil - now)}`);
    }
    if (s.perfumedUntil !== null && now < s.perfumedUntil) {
      L.push(`  perfume: no Hygiene lost for ${fmtMs(s.perfumedUntil - now)}`);
    }
    if (s.pettingReadyAt !== null && now < s.pettingReadyAt) {
      L.push(`  petting gives Happiness again in ${fmtMs(s.pettingReadyAt - now)}`);
    }
    if (s.ill !== null) L.push(`  ill: ${s.ill} struck, at most ${illnessCap(s, s.ill)}`);
    if (s.sneezing) {
      const when = s.sneezing.seen ? '' : ', an hour after the player returns at the soonest';
      L.push(`  sneezing: ill in ${fmtMs(Math.max(0, s.sneezing.strikesAt - now))}${when}`);
    }
    if (s.immuneUntil !== null && now < s.immuneUntil) L.push(`  immune for ${fmtMs(s.immuneUntil - now)}`);
  }

  L.push('');
  L.push('STATS');
  for (const k of BAR_STATS) L.push(`  ${k.padEnd(13)} ${s.stats[k].toFixed(1).padStart(4)}  ${bar(s.stats[k])}`);
  L.push(`  ${'money'.padEnd(13)} ${String(s.stats.money).padStart(4)}  coins`);

  if (s.phase !== 'egg') {
    L.push('');
    L.push(`TIMERS${s.phase === 'alive' ? '' : '  (frozen)'}`);
    for (const k of ALL_TIMERS) {
      const t = timerInfo(s, k);
      if (t.progress === null || t.periodMin === null || t.fraction === null) {
        L.push(`  ${k.padEnd(15)} inactive`);
        continue;
      }
      const into = (t.fraction * t.periodMin).toFixed(1);
      L.push(
        `  ${k.padEnd(15)} period ${String(t.periodMin).padStart(4)} min   ${into.padStart(6)} / ${t.periodMin} min   ${t.minutesUntilFire === null ? 'paused' : `fires in ${fmtDuration(t.minutesUntilFire)}`}`,
      );
    }
  }

  return L.join('\n');
}

import {
  ACTION_IDS,
  ACTIVE_CALM_MAX_ENERGY,
  AGE_STEP_YEARS,
  ALL_TIMERS,
  AWAY_BEDTIME_MAX_ENERGY,
  BAR_STATS,
  BED_ENERGY_LIMIT,
  BURGER_WORKOUT_CUT_MS,
  CAKE_HAPPINESS_BONUS,
  COFFEE_OVERDOSE,
  ENERGY_DECAY_CUT,
  FOOD_BONUS_WINDOW_MS,
  FOOD_REFUSAL_SAD,
  H5_EXHAUSTED_LOSS,
  HAIR_STYLES,
  HATCH_ANIMATION_WINDOW_MS,
  HOUR_MS,
  ILLNESS_STATS,
  BOARD_GAMES,
  MINIGAME_IDS,
  MINUTE_MS,
  PET_TYPES,
  POWER_NAP,
  RECIPES,
  SALAD_HEALTH_BONUS,
  STAT_MAX,
  STAT_STEP,
  WAKE_MIN_ENERGY,
  WALK,
  WORKOUT,
  ageStepsReached,
  ageYears,
  bonusReadyAt,
  busyInfo,
  cravedRecipe,
  lookStage,
  queueSlots,
  createGame,
  debugCure,
  debugWantBoardGame,
  debugWantRecipe,
  debugFallIll,
  debugSneeze,
  debugNewEgg,
  debugSetField,
  debugSetLook,
  debugSetPetType,
  hatchAt,
  illnessCap,
  lifespanBonuses,
  lifespanYears,
  recentCoffees,
  timerInfo,
  walkChance,
  workoutCutState,
} from '../../../sim';
import type {
  BoardGame,
  DebugField,
  GameState,
  HairStyle,
  IllnessStat,
  PetType,
  MinigameId,
  Recipe,
  RefusalReason,
  SimEvent,
  Stats,
} from '../../../sim';
import type { DebugClock } from '../../../app/clock';
import { forceTheme, forcedTheme } from '../theme';
import { randomSeed } from '../../../app/seed';
import { clearGame } from '../../../app/storage';
import type { KeyValueStore } from '../../../app/storage';
import type { ControllerNotice, GameController } from '../../controller';

// Debug tools (spec 1): development and preview builds only. main.ts loads this module with a
// dynamic import behind a build-time flag, so production builds never contain it.

/** Also checked by scripts/check-build.mjs to tell whether a build contains the debug tools. */
export const DEBUG_PANEL_TITLE = 'MataGnocchi debug tools';

const MULTIPLIERS: [number, string][] = [
  [1, '1× (real time)'],
  [60, '60× (1 min = 1 h)'],
  [600, '600× (1 min = 10 h)'],
  [3600, '3600× (1 s = 1 h)'],
  [86400, '86400× (1 s = 1 day)'],
];

const REFUSALS: Record<RefusalReason, string> = {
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
};

const MINIGAMES: Record<MinigameId, string> = { boardGames: 'board games', cooking: 'cooking' };
const GAMES: Record<BoardGame, string> = {
  rockPaperScissors: 'rock paper scissors',
  ticTacToe: 'tic tac toe',
  numberGuessing: 'number guessing',
  mentalMath: 'mental math',
};
const gameName = (g: { minigame: MinigameId; game: BoardGame | null }) =>
  MINIGAMES[g.minigame] + (g.game ? ` (${GAMES[g.game]})` : '');

const LOG_SIZE = 200;
const REFRESH_MS = 200;

// ---------- formatting ----------

function fmtTime(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function fmtDuration(totalMin: number): string {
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

function describeEvent(e: SimEvent): string {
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
    case 'cured':
      return `Cured by the ${e.by}`;
    case 'naturalDeathScheduled':
      return `Age reached lifespan: natural death scheduled at minute ${e.atMinute}`;
    case 'naturalDeathCancelled':
      return 'Lifespan back above age: scheduled natural death cancelled';
    case 'diedOfHealth':
      return 'Died (Health 0): grave and ghost, everything frozen (click the ghost)';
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

function describeState(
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
    const bonus = (lastAt: number | null, windowMs: number = FOOD_BONUS_WINDOW_MS) => {
      const ready = bonusReadyAt(lastAt, windowMs);
      return ready === null || now >= ready ? 'available' : `in ${fmtMs(ready - now)}`;
    };
    L.push(
      `  cake bonus (+${CAKE_HAPPINESS_BONUS} Happiness) ${bonus(s.cakeBonusAt)}   ` +
        `salad bonus (+${SALAD_HEALTH_BONUS} Health) ${bonus(s.saladBonusAt)}`,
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

  L.push('');
  L.push('RAW STATE');
  L.push(JSON.stringify(s, null, 2));
  return L.join('\n');
}

// ---------- DOM helpers ----------

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  return el('button', { type: 'button', textContent: label, onclick: onClick });
}

// ---------- panel ----------

export interface DebugPanelOptions {
  controller: GameController;
  clock: DebugClock;
  store: KeyValueStore;
  /** True when the game came from a save (the first update is then an offline catch-up). */
  loaded: boolean;
  /** Redraw the game right away (after a debug change). */
  refresh: () => void;
}

export function mountDebugPanel(root: HTMLElement, opts: DebugPanelOptions): void {
  const { controller, clock, store, refresh } = opts;
  const log: string[] = [];
  const statusLine = el('div', { className: 'status' });
  const statePre = el('pre', { className: 'state' });
  const logPre = el('pre', { className: 'log' });

  function note(text: string, at = clock.now()): void {
    log.unshift(`[${fmtTime(at)}] ${text}`);
    if (log.length > LOG_SIZE) log.length = LOG_SIZE;
  }

  // Stat change log: compare the stats with the last snapshot after every update or command.
  // Live play at 1× gives one entry per change; catch-up and fast speeds merge many minutes into one.
  let prevStats: Stats | null = null;
  let prevGeneration = -1;
  function logStatChanges(): void {
    const s = controller.state;
    if (prevStats && s.generation === prevGeneration && s.phase !== 'egg') {
      const parts: string[] = [];
      for (const k of [...BAR_STATS, 'money'] as const) {
        const from = prevStats[k];
        const to = s.stats[k];
        if (from !== to) parts.push(`${k} ${from} → ${to} (${to > from ? '+' : '−'}${Math.abs(to - from)})`);
      }
      if (parts.length) note(`Stats: ${parts.join(', ')}`);
    }
    prevStats = { ...s.stats };
    prevGeneration = s.generation;
  }

  function onNotice(n: ControllerNotice): void {
    for (const e of n.events) note(describeEvent(e), e.at);
    if (n.command) {
      const { label, result } = n.command;
      if (result.ok) note(`${label}: done`);
      else note(`${label}: refused (${REFUSALS[result.reason]})${result.headShake ? '  →  head shake' : ''}`);
      statusLine.textContent = result.ok ? `${label}: done` : `${label}: refused (${REFUSALS[result.reason]})`;
    }
    logStatChanges();
  }

  const s0 = controller.state;
  if (opts.loaded)
    note(`Loaded save (last seen ${fmtDuration((clock.now() - s0.lastSeenAt) / MINUTE_MS)} ago): catching up`);
  else note(`New game: egg appeared (generation ${s0.generation}, type ${s0.petType})`, s0.eggStartedAt);
  logStatChanges();
  controller.subscribe(onNotice);

  const debugChange = (label: string, run: (s: GameState, now: number) => SimEvent[]) => {
    controller.mutate(run);
    note(`Debug: ${label}`);
    statusLine.textContent = label;
    refresh();
  };

  // ----- controls -----
  const speedSelect = el(
    'select',
    { onchange: () => clock.setMultiplier(Number(speedSelect.value)) },
    MULTIPLIERS.map(([m, label]) => el('option', { value: String(m), textContent: label })),
  );
  speedSelect.value = String(clock.multiplier);

  const skipInput = el('input', { type: 'number', value: '1', min: '0', step: '0.25', size: 5 });
  const skipButton = button('Skip hours', () => {
    const hours = Number(skipInput.value);
    if (!Number.isFinite(hours) || hours <= 0) {
      statusLine.textContent = 'Skip: enter a positive number of hours';
      return;
    }
    refresh();
    note(`Skipping ${hours} h…`);
    clock.skip(hours * 60 * MINUTE_MS);
    refresh();
  });

  const fieldSelect = el(
    'select',
    {},
    [...BAR_STATS, 'money', 'age'].map((f) => el('option', { value: f, textContent: f })),
  );
  const fieldInput = el('input', { type: 'number', value: '5', step: '0.5', size: 5 });
  const setFieldButton = button('Set', () => {
    const field = fieldSelect.value as DebugField;
    const value = Number(fieldInput.value);
    if (!Number.isFinite(value)) {
      statusLine.textContent = 'Set: enter a number';
      return;
    }
    debugChange(`set ${field} to ${value}${field === 'age' ? ' years' : ''}`, (s, now) =>
      debugSetField(s, now, field, value),
    );
  });

  const typeSelect = el(
    'select',
    {},
    PET_TYPES.map((t) => el('option', { value: t, textContent: t })),
  );
  const setTypeButton = button("Set current pet's type", () => {
    const t = typeSelect.value as PetType;
    debugChange(`pet type set to ${t}`, (s, now) => debugSetPetType(s, now, t));
  });
  const newEggButton = button('New egg with this type', () => {
    const t = typeSelect.value as PetType;
    debugChange(`new egg (${t})`, (s, now) => debugNewEgg(s, now, t));
  });

  const hairSelect = el(
    'select',
    {},
    HAIR_STYLES.map((h) => el('option', { value: h, textContent: h })),
  );
  const mustacheInput = el('input', { type: 'checkbox' });
  const setLookButton = button("Set current pet's look", () => {
    const hair = hairSelect.value as HairStyle;
    const mustache = mustacheInput.checked;
    debugChange(`look set to ${hair}${mustache ? ' + mustache' : ''}`, (s, now) =>
      debugSetLook(s, now, hair, mustache),
    );
  });

  const illnessSelect = el(
    'select',
    {},
    ILLNESS_STATS.map((k) => el('option', { value: k, textContent: k })),
  );
  const fallIllButton = button('Fall ill', () => {
    const stat = illnessSelect.value as IllnessStat;
    debugChange(`ill on ${stat}`, (s, now) => debugFallIll(s, now, stat));
  });
  const sneezeButton = button('Sneeze', () => debugChange('sneezing', debugSneeze));
  const healthyButton = button('Healthy again', () => debugChange('healthy again', debugCure));

  // The board game the pet wants next (5.6): '' for a random one. It follows the state, so it is back to
  // random once a game is finished.
  const nextGameSelect = el('select', {}, [
    el('option', { value: '', textContent: 'random' }),
    ...BOARD_GAMES.map((g) => el('option', { value: g, textContent: GAMES[g] })),
  ]);
  nextGameSelect.addEventListener('change', () => {
    const game = (nextGameSelect.value || null) as BoardGame | null;
    debugChange(`next board game: ${game ? GAMES[game] : 'random'}`, (s, now) => debugWantBoardGame(s, now, game));
  });

  // The running minigame (5.1): end it at once, a board game with its result and the kitchen with a plate (5.3), or
  // see its solution.
  const endButtons = (['success', 'failure'] as const).map((result) =>
    button(`End: ${result}`, () => {
      controller.endGame(result, 'debug');
      refresh();
    }),
  );
  const recipeSelect = el(
    'select',
    {},
    RECIPES.map((r) => el('option', { value: r, textContent: r })),
  );
  // The dish the pet craves (5.3): '' lets the next visit to the kitchen draw one. It follows the state too.
  const cravingSelect = el('select', {}, [
    el('option', { value: '', textContent: 'none' }),
    ...RECIPES.map((r) => el('option', { value: r, textContent: r })),
  ]);
  cravingSelect.addEventListener('change', () => {
    const recipe = (cravingSelect.value || null) as Recipe | null;
    debugChange(`craves ${recipe ?? 'nothing yet'}`, (s, now) => debugWantRecipe(s, now, recipe));
  });
  const eatButtons = ([1, 2, 3] as const).map((step) =>
    button(`Eat plate ${step}`, () => {
      controller.eatDish({ recipe: recipeSelect.value as Recipe, step }, 'debug');
      refresh();
    }),
  );
  const solutionInput = el('input', { type: 'checkbox' });
  const solutionText = el('span');
  function showMinigame(): void {
    const wanted = controller.state.wantedBoardGame ?? '';
    if (nextGameSelect.value !== wanted) nextGameSelect.value = wanted;
    const craved = cravedRecipe(controller.state) ?? '';
    if (cravingSelect.value !== craved) cravingSelect.value = craved;
    const solution = controller.gameSolution();
    const running = controller.state.minigame?.id;
    for (const b of endButtons) b.disabled = running !== 'boardGames';
    for (const b of eatButtons) b.disabled = running !== 'cooking';
    solutionText.textContent = solutionInput.checked ? (solution ?? '') : '';
  }
  solutionInput.addEventListener('change', showMinigame);
  showMinigame();

  // Away (4.5) without leaving the tab, to watch it at a high speed. Hiding and showing the page
  // still set it as usual (showing it marks the player present again).
  const awayLabel = () => (controller.state.away ? 'Come back (player present)' : 'Leave (player away)');
  const awayButton = button(awayLabel(), () => {
    controller.setAway(!controller.state.away);
    awayButton.textContent = awayLabel();
    refresh();
  });

  // The page's theme, to check both without changing the system's setting. Not saved: a reload
  // follows the system again.
  const themeSelect = el('select', {}, [
    el('option', { value: 'system', textContent: 'System' }),
    el('option', { value: 'light', textContent: 'Light' }),
    el('option', { value: 'dark', textContent: 'Dark' }),
  ]);
  themeSelect.value = forcedTheme() ?? 'system';
  themeSelect.addEventListener('change', () => {
    const v = themeSelect.value;
    forceTheme(v === 'light' || v === 'dark' ? v : null);
    refresh();
  });

  const wipeButton = button('Wipe save and clock, new game', () => {
    if (!confirm('Delete the save and start a new game?')) return;
    clearGame(store);
    clock.reset();
    speedSelect.value = '1';
    log.length = 0;
    controller.replaceState(createGame(randomSeed(), clock.now()));
    prevStats = null;
    note(`New game: egg appeared (generation ${controller.state.generation}, type ${controller.state.petType})`);
    logStatChanges();
    refresh();
  });

  const row = (label: string, ...items: Node[]) =>
    el('div', { className: 'row' }, [el('span', { className: 'label', textContent: label }), ...items]);

  const body = el('div', { className: 'debug-body' }, [
    row('Time', speedSelect, skipInput, skipButton),
    row('Set stat', fieldSelect, fieldInput, setFieldButton),
    row('Pet type', typeSelect, setTypeButton, newEggButton),
    row(`Look (${AGE_STEP_YEARS[0]}+)`, hairSelect, el('label', {}, [mustacheInput, 'mustache']), setLookButton),
    row('Illness', illnessSelect, fallIllButton, sneezeButton, healthyButton),
    row('Minigame', el('label', {}, ['Next game ', nextGameSelect]), ...endButtons),
    row('Cooking', el('label', {}, ['Craves ', cravingSelect]), recipeSelect, ...eatButtons),
    row('', el('label', {}, [solutionInput, 'Show the solution']), solutionText),
    row('Player', awayButton),
    row('Theme', themeSelect),
    row('Save', wipeButton),
    row('Pages', el('a', { href: './gallery.html', textContent: 'Sprite gallery →' })),
    statusLine,
    el('div', { className: 'columns' }, [
      el('section', {}, [el('h2', { textContent: 'State' }), statePre]),
      el('section', {}, [el('h2', { textContent: 'Event log (newest first)' }), logPre]),
    ]),
  ]);
  const details = el('details', { className: 'debug', open: true }, [
    el('summary', { textContent: DEBUG_PANEL_TITLE }),
    body,
  ]);
  root.append(details);

  setInterval(() => {
    if (!details.open) return;
    statePre.textContent = describeState(controller.state, clock, Date.now(), clock.now(), controller.lastInputAt());
    showMinigame();
    awayButton.textContent = awayLabel();
    logPre.textContent = log.join('\n');
  }, REFRESH_MS);
}

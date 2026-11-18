import {
  ACTION_IDS,
  ALL_TIMERS,
  BAR_STATS,
  COFFEE_OVERDOSE,
  FOOD_BONUS_WINDOW_MS,
  H5_EXHAUSTED_LOSS,
  MINUTE_MS,
  PET_TYPES,
  HATCH_ANIMATION_WINDOW_MS,
  ackHatchAnimation,
  actionStatus,
  advanceTo,
  ageYears,
  busyInfo,
  cancelAction,
  createGame,
  debugNewEgg,
  debugSetField,
  debugSetPetType,
  finishDeparture,
  goToBed,
  hatchAt,
  lifespanBonuses,
  lifespanYears,
  recentCoffees,
  sendGhostToHeaven,
  startAction,
  timerInfo,
  wakeUp,
} from '../sim';
import type {
  ActionId,
  ActionStatus,
  CommandResult,
  DebugField,
  GameState,
  PetType,
  Stats,
  RefusalReason,
  SimEvent,
} from '../sim';
import { DebugClock } from './clock';
import { browserStore, clearGame, loadGame, saveGame } from './storage';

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
  'energy-too-high': 'Energy must be below 3 to go to bed',
  'energy-too-low': 'Energy must be at least 0.5 to wake up',
  'not-dead': 'there is no ghost',
  'not-departed': 'there is no farewell in progress',
  'no-hatch-animation': 'no hatching animation pending',
  asleep: 'the pet is asleep',
  cooldown: 'on cooldown',
  'not-busy': 'no action in progress',
  'hunger-full': 'Hunger is full',
  'too-sad-to-eat': 'Happiness below 2: refuses food',
  'anorexic-hunger': 'anorexic: Hunger ≥ Happiness',
  'not-enough-money': 'not enough money',
  'nap-energy-too-high': 'Energy must be below 4 for a power nap',
  'health-full': 'Health is full',
  'happiness-full': 'Happiness is full',
  'not-allowed-for-type': 'not allowed for this pet type',
  'too-energetic': 'active: too energetic (Energy > 3) for reading, video games and arts',
  'too-dirty': 'Hygiene 0: too dirty for activities and work',
};

const ACTION_LABELS: Record<ActionId, string> = {
  burger: 'Burger',
  cake: 'Cake',
  salad: 'Salad',
  coffee: 'Coffee',
  water: 'Water',
  ketchup: 'Ketchup',
  powerNap: 'Power nap',
  bath: 'Bath',
  washHands: 'Wash hands',
  reading: 'Reading',
  videoGames: 'Video games',
  workout: 'Workout',
  arts: 'Arts',
  walk: 'Go for a walk',
  doctor: 'Doctor',
  therapy: 'Therapy',
  deskJob: 'Desk job',
  manualLabor: 'Manual labor',
  busking: 'Busking',
};

/** Actions menu categories (spec 9.3). Sleep in bed / Wake up are in the "Pet" row. */
const ACTION_MENU: [string, ActionId[]][] = [
  ['Food', ['burger', 'cake', 'salad', 'coffee', 'water', 'ketchup']],
  ['Sleeping', ['powerNap']],
  ['Bathing', ['bath', 'washHands']],
  ['Activities', ['reading', 'videoGames', 'workout', 'arts', 'walk']],
  ['Healing', ['doctor', 'therapy']],
  ['Work', ['deskJob', 'manualLabor', 'busking']],
];

const LOG_SIZE = 200;
const AUTOSAVE_MS = 30_000;
const UPDATE_MS = 200;

function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!;
}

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
  return sign + (d ? `${d}d ` : '') + (d || h ? `${h}h ` : '') + `${String(mm).padStart(d || h ? 2 : 1, '0')}m`;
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

function statusText(st: ActionStatus, now: number): string {
  switch (st.kind) {
    case 'available':
      return '';
    case 'unavailable':
      return ` (${st.reason})`;
    case 'cooldown':
      return ` (⏳ ${fmtMs(st.readyAt - now)})`;
    case 'refused':
      return ` (✗ ${st.reason})`;
  }
}

function bar(value: number): string {
  let out = '';
  for (let i = 0; i < 5; i++) out += value >= i + 1 ? '█' : value >= i + 0.5 ? '▌' : '·';
  return out;
}

function describeEvent(e: SimEvent): string {
  switch (e.type) {
    case 'eggAppeared':
      return `Egg appeared (generation ${e.generation}, type ${e.petType})`;
    case 'hatched':
      return 'Hatched: the pet is born';
    case 'collapsed':
      return `Collapsed from exhaustion (H5: −${H5_EXHAUSTED_LOSS} Health)`;
    case 'fellAsleep':
      return `Fell asleep in bed (${e.cause})`;
    case 'wokeUp':
      return `Woke up (${e.cause})`;
    case 'naturalDeathScheduled':
      return `Age reached lifespan: natural death scheduled at minute ${e.atMinute}`;
    case 'naturalDeathCancelled':
      return 'Lifespan back above age: scheduled natural death cancelled';
    case 'diedOfHealth':
      return 'Died (Health 0): grave and ghost, everything frozen';
    case 'departed':
      return 'Natural death: farewell animation (press "Finish farewell")';
    case 'clockMovedBack':
      return `Clock moved backward by ${fmtDuration(e.byMs / MINUTE_MS)}: nothing simulated`;
    case 'actionStarted':
      return `Started ${ACTION_LABELS[e.action]} (ends ${fmtTime(e.endsAt)})`;
    case 'actionCompleted':
      return `Completed ${ACTION_LABELS[e.action]}: ${fmtChanges(e.changes)}`;
    case 'actionCancelled':
      return `Cancelled ${ACTION_LABELS[e.action]}: no effect, no cooldown`;
    case 'actionInterrupted':
      return `${ACTION_LABELS[e.action]} interrupted by ${e.cause === 'departed' ? 'the natural death' : 'the health death'}`;
    case 'bathStep':
      return `Bath step ${e.step}: Hygiene ${e.hygiene.toFixed(1)}`;
    case 'overate':
      return `Overate: −${e.fitnessLoss} Fitness`;
  }
}

function describeState(s: GameState, clock: DebugClock, realNow: number, now: number): string {
  const L: string[] = [];
  const minutesUntil = (minute: number) => minute - s.minutesAlive;

  L.push('CLOCK');
  L.push(`  real time   ${fmtTime(realNow)}`);
  L.push(`  game time   ${fmtTime(now)}   (offset ${fmtDuration(clock.offsetMs / MINUTE_MS)}, speed ${clock.multiplier}×)`);
  L.push('');
  L.push('PET');
  L.push(`  generation ${s.generation}   type ${s.petType}   phase ${s.phase}`);
  L.push(`  egg appeared   ${fmtTime(s.eggStartedAt)}`);
  if (s.phase === 'egg') {
    L.push(`  hatches in     ${Math.max(0, Math.ceil((hatchAt(s) - now) / 1000))} s`);
  }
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

    L.push('');
    L.push('ACTION');
    const busy = busyInfo(s, now);
    if (busy && s.action) {
      const cells = 20;
      const done = Math.round((1 - busy.fractionRemaining) * cells);
      let extra = '';
      if (s.action.id === 'bath') extra = `   (${s.action.bathSteps} bath steps)`;
      if (s.action.id === 'workout') {
        extra = `   (gives Fitness: ${s.action.workoutGivesFitness ? 'yes' : 'no, Hunger < 2 at the start'})`;
      }
      L.push(
        `  busy: ${ACTION_LABELS[busy.action]}   [${'#'.repeat(done)}${'.'.repeat(cells - done)}]   ` +
          `${fmtMs(busy.remainingMs)} left of ${fmtMs(busy.endsAt - busy.startedAt)}${extra}`,
      );
    } else {
      L.push('  not busy');
    }
    const cooling = ACTION_IDS.filter((id) => (s.cooldownUntil[id] ?? -Infinity) > now);
    L.push(
      `  cooldowns: ${
        cooling.length ? cooling.map((id) => `${ACTION_LABELS[id]} ${fmtMs(s.cooldownUntil[id]! - now)}`).join(', ') : 'none'
      }`,
    );
    const bonus = (lastAt: number | null) =>
      lastAt === null || now >= lastAt + FOOD_BONUS_WINDOW_MS ? 'available' : `in ${fmtMs(lastAt + FOOD_BONUS_WINDOW_MS - now)}`;
    L.push(`  cake bonus (+0.5 Happiness) ${bonus(s.cakeBonusAt)}   salad bonus (+0.5 Health) ${bonus(s.saladBonusAt)}`);
    const coffees = recentCoffees(s, now);
    L.push(
      `  coffees in the last 24 h: ${coffees}` +
        (coffees >= COFFEE_OVERDOSE.freeCount ? '   (the next one costs 0.5 Health)' : ''),
    );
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
        `  ${k.padEnd(15)} period ${String(t.periodMin).padStart(4)} min   ${into.padStart(6)} / ${t.periodMin} min   fires in ${fmtDuration(t.minutesUntilFire ?? 0)}`,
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

// ---------- page ----------

export function startDebugPage(root: HTMLElement): void {
  const store = browserStore();
  const clock = new DebugClock(store);
  const log: string[] = [];
  let state: GameState;
  let lastSavedTick = -1;
  let lastSavedPhase = '';

  const statusLine = el('div', { className: 'status' });
  const statePre = el('pre', { className: 'state' });
  const logPre = el('pre', { className: 'log' });

  function note(text: string, at = clock.now()): void {
    log.unshift(`[${fmtTime(at)}] ${text}`);
    if (log.length > LOG_SIZE) log.length = LOG_SIZE;
  }

  // Stat change log: compare the stats with the last snapshot after every advance or command.
  // Live play at 1× gives one entry per change; catch-up and fast speeds merge many minutes into one.
  let prevStats: Stats | null = null;
  let prevGeneration = -1;

  function logStatChanges(at = clock.now()): void {
    const s = state.stats;
    if (prevStats && state.generation === prevGeneration && state.phase !== 'egg') {
      const parts: string[] = [];
      for (const k of [...BAR_STATS, 'money'] as const) {
        const from = prevStats[k];
        const to = s[k];
        if (from !== to) parts.push(`${k} ${from} → ${to} (${to > from ? '+' : '−'}${Math.abs(to - from)})`);
      }
      if (parts.length) note(`Stats: ${parts.join(', ')}`, at);
    }
    prevStats = { ...s };
    prevGeneration = state.generation;
  }

  function record(events: SimEvent[]): void {
    for (const e of events) note(describeEvent(e), e.at);
    logStatChanges();
  }

  function save(): void {
    clock.persist();
    saveGame(store, state);
    lastSavedTick = state.lastTickAt;
    lastSavedPhase = state.phase;
  }

  function show(message: string): void {
    statusLine.textContent = message;
  }

  function runCommand(label: string, cmd: (now: number) => CommandResult): void {
    const result = cmd(clock.now());
    record(result.events);
    if (result.ok) show(`${label}: done`);
    else show(`${label}: refused (${REFUSALS[result.reason]})${result.headShake ? '  →  HEAD SHAKE' : ''}`);
    save();
    render();
  }

  function newGame(): void {
    state = createGame(randomSeed(), clock.now());
    note(`New game: egg appeared (generation 1, type ${state.petType})`, state.eggStartedAt);
    prevStats = null; // fresh pet: resync without logging
    logStatChanges();
  }

  // Load or start
  const loaded = loadGame(store);
  if (loaded) {
    state = loaded;
    const now = clock.now();
    const away = (now - state.lastSeenAt) / MINUTE_MS;
    logStatChanges(now); // snapshot before the catch-up
    record(advanceTo(state, now));
    note(`Loaded save (last seen ${fmtDuration(away)} ago): offline catch-up done`, now);
  } else {
    newGame();
  }
  save();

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
    if (!Number.isFinite(hours) || hours <= 0) return show('Skip: enter a positive number of hours');
    update();
    note(`Skipping ${hours} h…`);
    clock.skip(hours * 60 * MINUTE_MS);
    update();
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
    if (!Number.isFinite(value)) return show('Set: enter a number');
    record(debugSetField(state, clock.now(), field, value));
    note(`Debug: set ${field} to ${value}${field === 'age' ? ' years' : ''}`);
    show(`Set ${field}`);
    save();
    render();
  });

  const typeSelect = el(
    'select',
    {},
    PET_TYPES.map((t) => el('option', { value: t, textContent: t })),
  );
  const setTypeButton = button("Set current pet's type", () => {
    const t = typeSelect.value as PetType;
    record(debugSetPetType(state, clock.now(), t));
    note(`Debug: pet type set to ${t}`);
    save();
    render();
  });
  const newEggButton = button('New egg with this type', () => {
    record(debugNewEgg(state, clock.now(), typeSelect.value as PetType));
    save();
    render();
  });

  const wipeButton = button('Wipe save and clock, new game', () => {
    if (!confirm('Delete the save and start a new game?')) return;
    clearGame(store);
    clock.reset();
    speedSelect.value = '1';
    log.length = 0;
    newGame();
    save();
    render();
  });

  const row = (label: string, ...items: Node[]) =>
    el('div', { className: 'row' }, [el('span', { className: 'label', textContent: label }), ...items]);

  // Action buttons: the label shows the status. Cooldown and "unavailable" are greyed out (spec 5.2);
  // refusals stay clickable and report the head shake.
  const actionButtons = new Map<ActionId, HTMLButtonElement>();
  const actionRows = ACTION_MENU.map(([category, ids]) =>
    row(
      category,
      ...ids.map((id) => {
        const b = button(ACTION_LABELS[id], () => runCommand(ACTION_LABELS[id], (now) => startAction(state, now, id)));
        actionButtons.set(id, b);
        return b;
      }),
    ),
  );
  const cancelButton = button('Cancel action', () => runCommand('Cancel', (now) => cancelAction(state, now)));

  // The sprite gallery only exists in dev and in builds made with VITE_GALLERY=1 (see vite.config.ts).
  const galleryLink =
    import.meta.env.DEV || import.meta.env.VITE_GALLERY === '1'
      ? [el('div', { className: 'row' }, [el('a', { href: './gallery.html', textContent: 'Sprite gallery →' })])]
      : [];

  root.append(
    el('h1', { textContent: 'MataGnocchi: simulation debug page' }),
    ...galleryLink,
    row('Time', speedSelect, skipInput, skipButton),
    row(
      'Pet',
      button('Sleep', () => runCommand('Sleep', (now) => goToBed(state, now))),
      button('Wake', () => runCommand('Wake', (now) => wakeUp(state, now))),
      button('Send ghost to heaven', () => runCommand('Ghost', (now) => sendGhostToHeaven(state, now))),
      button('Finish farewell', () => runCommand('Farewell', (now) => finishDeparture(state, now))),
      button('Hatch animation played', () => runCommand('Hatch animation', (now) => ackHatchAnimation(state, now))),
    ),
    el('h2', { textContent: 'Actions' }),
    ...actionRows,
    row('Busy', cancelButton),
    row('Set stat', fieldSelect, fieldInput, setFieldButton),
    row('Pet type', typeSelect, setTypeButton, newEggButton),
    row('Save', wipeButton),
    statusLine,
    el('div', { className: 'columns' }, [
      el('section', {}, [el('h2', { textContent: 'State' }), statePre]),
      el('section', {}, [el('h2', { textContent: 'Event log (newest first)' }), logPre]),
    ]),
  );

  // ----- loop -----
  function render(): void {
    const realNow = Date.now();
    const now = clock.now();
    for (const [id, b] of actionButtons) {
      const st = actionStatus(state, now, id);
      b.textContent = ACTION_LABELS[id] + statusText(st, now);
      b.disabled = st.kind === 'cooldown' || st.kind === 'unavailable';
      b.title = st.kind === 'refused' ? `Head shake: ${REFUSALS[st.reason]}` : '';
    }
    cancelButton.disabled = state.action === null;
    statePre.textContent = describeState(state, clock, realNow, now);
    logPre.textContent = log.join('\n');
  }

  function update(): void {
    const events = advanceTo(state, clock.now());
    record(events);
    // Save after every state change.
    if (events.length > 0 || state.lastTickAt !== lastSavedTick || state.phase !== lastSavedPhase) save();
    render();
  }

  setInterval(update, UPDATE_MS);
  setInterval(save, AUTOSAVE_MS);
  document.addEventListener('visibilitychange', save);
  window.addEventListener('pagehide', save);
  render();
}

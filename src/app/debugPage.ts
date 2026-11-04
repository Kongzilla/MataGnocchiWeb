import {
  ALL_TIMERS,
  BAR_STATS,
  MINUTE_MS,
  PET_TYPES,
  HATCH_ANIMATION_WINDOW_MS,
  ackHatchAnimation,
  advanceTo,
  ageYears,
  createGame,
  debugNewEgg,
  debugSetField,
  debugSetPetType,
  finishDeparture,
  goToBed,
  hatchAt,
  lifespanBonuses,
  lifespanYears,
  sendGhostToHeaven,
  timerInfo,
  wakeUp,
} from '../sim';
import type { CommandResult, DebugField, GameState, PetType, RefusalReason, SimEvent } from '../sim';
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
};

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
      return 'Collapsed from exhaustion (H5: −0.5 Health)';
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

  function record(events: SimEvent[]): void {
    for (const e of events) note(describeEvent(e), e.at);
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
    else show(`${label}: refused (${REFUSALS[result.reason]})`);
    save();
    render();
  }

  function newGame(): void {
    state = createGame(randomSeed(), clock.now());
    note(`New game: egg appeared (generation 1, type ${state.petType})`, state.eggStartedAt);
  }

  // Load or start
  const loaded = loadGame(store);
  if (loaded) {
    state = loaded;
    const now = clock.now();
    const away = (now - state.lastSeenAt) / MINUTE_MS;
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

  root.append(
    el('h1', { textContent: 'MataGnocchi: simulation debug page' }),
    row('Time', speedSelect, skipInput, skipButton),
    row(
      'Pet',
      button('Sleep', () => runCommand('Sleep', (now) => goToBed(state, now))),
      button('Wake', () => runCommand('Wake', (now) => wakeUp(state, now))),
      button('Send ghost to heaven', () => runCommand('Ghost', (now) => sendGhostToHeaven(state, now))),
      button('Finish farewell', () => runCommand('Farewell', (now) => finishDeparture(state, now))),
      button('Hatch animation played', () => runCommand('Hatch animation', (now) => ackHatchAnimation(state, now))),
    ),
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
    statePre.textContent = describeState(state, clock, realNow, clock.now());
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

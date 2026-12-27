import {
  AGE_STEP_YEARS,
  BAR_STATS,
  HAIR_STYLES,
  ILLNESS_STATS,
  BOARD_GAMES,
  MINUTE_MS,
  PET_TYPES,
  RECIPES,
  ageYears,
  cravedRecipe,
  createGame,
  debugCure,
  debugWantBoardGame,
  debugWantRecipe,
  debugFallIll,
  debugSneeze,
  debugNewEgg,
  debugResetCooldowns,
  debugSetField,
  debugSetLook,
  debugSetPetType,
  debugSetVitals,
} from '../../../sim';
import type {
  BoardGame,
  DebugField,
  GameState,
  HairStyle,
  IllnessStat,
  PetType,
  Recipe,
  SimEvent,
  Stats,
} from '../../../sim';
import type { DebugClock } from '../../../app/clock';
import { GAMES, REFUSALS, describeEvent, describeState, fmtDuration, fmtTime } from './describe';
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

/** The age slider's end, in years: past the longest life (60 years and its three bonuses, 4.8). */
const AGE_SLIDER_MAX = 100;
const LOG_SIZE = 200;
const REFRESH_MS = 200;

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
  const rawPre = el('pre', { className: 'state' });
  const rawDetails = el('details', {}, [el('summary', { textContent: 'Raw state' }), rawPre]);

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
  speedSelect.setAttribute('aria-label', 'Speed');

  const skipInput = el('input', { type: 'number', value: '1', min: '0', step: '0.25', size: 5 });
  skipInput.setAttribute('aria-label', 'Hours to skip');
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

  // What most tests of a rule start with: a pet in the middle, or full, and nothing to wait for.
  const vitalButtons = [3, 5].map((v) =>
    button(`Vitals to ${v}`, () => debugChange(`vitals to ${v}`, (s, now) => debugSetVitals(s, now, v))),
  );
  const resetButton = button('Reset cooldowns', () => debugChange('cooldowns reset', debugResetCooldowns));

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

  // The age, set when the slider is released: every year passed on the way would play its rules. Until it is
  // held, it follows the pet.
  const ageSlider = el('input', { type: 'range', min: '0', max: String(AGE_SLIDER_MAX), step: '1' });
  const ageText = el('span', { className: 'age' });
  let ageHeld = false;
  const showAge = () => {
    if (!ageHeld) ageSlider.value = String(ageYears(controller.state));
    ageSlider.disabled = controller.state.phase !== 'alive';
    ageText.textContent = `${ageSlider.value} years`;
  };
  ageSlider.addEventListener('input', () => {
    ageHeld = true;
    showAge();
  });
  ageSlider.addEventListener('change', () => {
    ageHeld = false;
    const age = Number(ageSlider.value);
    debugChange(`set age to ${age} years`, (s, now) => debugSetField(s, now, 'age', age));
    showAge();
  });
  // Put back where it was, it changes nothing and says nothing: let it follow the pet again.
  for (const end of ['pointerup', 'pointercancel', 'blur']) {
    ageSlider.addEventListener(end, () => {
      ageHeld = false;
    });
  }
  showAge();

  const typeSelect = el(
    'select',
    {},
    PET_TYPES.map((t) => el('option', { value: t, textContent: t })),
  );
  const setTypeButton = button('Set type', () => {
    const t = typeSelect.value as PetType;
    debugChange(`pet type set to ${t}`, (s, now) => debugSetPetType(s, now, t));
  });
  const newEggButton = button('New egg of this type', () => {
    const t = typeSelect.value as PetType;
    debugChange(`new egg (${t})`, (s, now) => debugNewEgg(s, now, t));
  });

  const hairSelect = el(
    'select',
    {},
    HAIR_STYLES.map((h) => el('option', { value: h, textContent: h })),
  );
  const mustacheInput = el('input', { type: 'checkbox' });
  const setLookButton = button('Set look', () => {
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

  // ----- layout: the shortcuts, always in view, the other tools in cards, then the state and the log -----
  const row = (...items: Node[]) => el('div', { className: 'row' }, items);
  const field = (label: string, control: Node) => el('label', {}, [label, control]);
  const card = (title: string, ...rows: Node[]) =>
    el('section', { className: 'debug-card' }, [el('h2', { textContent: title }), ...rows]);

  const body = el('div', { className: 'debug-body' }, [
    el('div', { className: 'debug-bar' }, [
      row(speedSelect, skipInput, skipButton, ...vitalButtons, resetButton),
      statusLine,
    ]),
    el('div', { className: 'debug-cards' }, [
      card(
        'Pet',
        row(field('Type', typeSelect), setTypeButton, newEggButton),
        row(field('Hair', hairSelect), el('label', {}, [mustacheInput, 'mustache']), setLookButton),
        el('p', { textContent: `The look shows from the ${AGE_STEP_YEARS[0]} years cake.` }),
      ),
      card(
        'Stats',
        row(field('Set', fieldSelect), field('to', fieldInput), setFieldButton),
        el('div', { className: 'row slider' }, [field('Age', ageSlider), ageText]),
      ),
      card('Illness', row(field('On', illnessSelect), fallIllButton), row(sneezeButton, healthyButton)),
      card(
        'Minigames',
        row(field('Next game', nextGameSelect)),
        row(...endButtons),
        row(field('Craves', cravingSelect), field('Dish', recipeSelect)),
        row(...eatButtons),
        row(el('label', {}, [solutionInput, 'Show the solution']), solutionText),
      ),
      card(
        'Page',
        row(awayButton),
        row(field('Theme', themeSelect), wipeButton),
        row(el('a', { href: './gallery.html', textContent: 'Sprite gallery →' })),
      ),
    ]),
    el('div', { className: 'columns' }, [
      el('section', {}, [el('h2', { textContent: 'State' }), statePre, rawDetails]),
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
    showAge();
    awayButton.textContent = awayLabel();
    logPre.textContent = log.join('\n');
    if (rawDetails.open) rawPre.textContent = JSON.stringify(controller.state, null, 2);
  }, REFRESH_MS);
}

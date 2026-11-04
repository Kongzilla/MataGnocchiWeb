# MataGnocchi

Browser virtual pet (Tamagotchi-like). **`docs/spec.md` is the source of truth.** If code and spec disagree, or the spec is ambiguous, ask instead of guessing. When the user corrects a rule, update the spec, the code and the tests together.

## Status
Milestone 1 (simulation core + plain-text debug page) is done. Next: milestone 2 (actions). See spec section 10.

## Stack
Vite + TypeScript (strict) + Vitest. No runtime dependencies. Plain HTML canvas later (no game engine).

## Layout
- `docs/spec.md`: game specification
- `index.html`, `src/main.ts`: entry point (currently the plain-text debug page)
- `src/sim/`: simulation core, pure TypeScript
  - `types.ts` (state and event types), `constants.ts` (every spec number), `rng.ts` (seeded mulberry32)
  - `stats.ts` (clamp, `changeStat`, `setStat`), `conditions.ts` (awake/asleep/busy, current period of each timer, health regen amount)
  - `timers.ts` (timer stepping and sync), `tick.ts` (one simulated minute, spec 3.3 order)
  - `sleep.ts` (collapse, auto-wake, random sleep), `lifecycle.ts` (age, lifespan bonuses, egg, hatch, deaths, reset)
  - `simulate.ts` (`advanceTo`), `commands.ts` (player commands), `debug.ts` (debug-only setters), `save.ts`, `index.ts` (public API)
- `src/app/`: browser glue: `storage.ts` (localStorage adapter + in-memory fallback), `clock.ts` (debug clock), `debugPage.ts`
- `tests/`: Vitest. `tests/helpers.ts` has shared helpers (`newborn`, `runTo`, `setStats`, `surviveTo`). `tests/sim/*.test.ts` cover each spec section.

## Commands
- `npm run dev`: dev server (http://localhost:5173/)
- `npm test`: run all tests once (`npm run test:watch` to watch)
- `npm run typecheck`: type-check everything, plus `src/sim` without DOM types
- `npm run build`: typecheck + production build

## Rules
- The simulation core (`src/sim/`) never touches the DOM, `localStorage`, timers, or the real clock. Time comes in as a `now` argument. `tsconfig.sim.json` and a purity test enforce this.
- All randomness uses the seeded RNG in `src/sim/rng.ts`, whose state lives in the save. Never `Math.random()`. The only exception is the seed of a brand-new game, created in `src/app/`.
- Time only moves forward through `advanceTo(state, now)`, used for both live play and offline catch-up. Commands catch up first, then apply. A test checks live and offline give identical results.
- Every spec number lives in `src/sim/constants.ts`.
- Changing the save format means bumping `SAVE_VERSION` in `src/sim/save.ts` (unknown versions are rejected, no migrations yet).

## State shape (`GameState`, `src/sim/types.ts`)
- `rng` (uint32), `generation`, `petType`, `phase`: `egg | alive | dead | departed`
- Wall-clock ms: `eggStartedAt`, `bornAt`, `endedAt`, `lastTickAt` (last simulated minute), `lastSeenAt` (for clock-rewind detection)
- `minutesAlive` (age = floor(minutesAlive / 120)), `stats` (7 bar stats 0–5 in 0.5 steps, plus whole-coin `money`), `inBed`, `timers`
- `pendingCollapse`, `autoWakeAtMinute`, `naturalDeathAtMinute` (minute indexes, not wall-clock, so a clock rewind can't shift them), `fitnessBonusActive`, `hatchAnimationPending`
- Intelligence and happiness lifespan bonuses are derived from the stats. Only the fitness bonus needs a stored flag (on at Fitness 5, off below 4).

## Timers
- Progress is an integer in 1/7200ths of a period (`TIMER_UNITS`). Each minute adds `7200 / period`, the effect fires at 7200. Any new period must divide 7200 (tested).
- Unconditional timers (hunger, hygiene, fitness decay) start at 0 at birth. Conditional timers are `null` while their condition is false and start at 0 when it becomes true, with no gain that same minute, so the first effect lands one full period later.
- A rate change on the same timer keeps the fractional progress (e.g. hunger awake 60 min ↔ asleep 180 min).
- `syncConditionalTimers` runs after every tick and every command, so timers start and reset at the moment a condition changes.

## Rule interpretations agreed with the user
- **Waking (by the player):** needs Energy ≥ 0.5 only. Happiness does not matter. (The old "Happiness < 1 can't be woken" rule was removed.) Auto-wake is never blocked.
- **Energy timers on sleep/wake:** going to bed resets the decay timer, waking resets the regen timer. Fitness-5 (75→90) and sad (60→90) changes are rate changes that keep progress.
- **H1 and H2** share one health-regen timer. The amount (+0.5 or +1) is decided when it fires. Losses run before gains, so hunger decaying from 5 to 4.5 in the same minute gives H1's +0.5, not H2's +1.
- **Natural death:** goes to phase `departed` and waits for the UI to call `finishDeparture` after the farewell animation, then the new egg starts. Health death waits for `sendGhostToHeaven`. Both then reset (spec 8.4). Stats and timers are frozen while waiting.
- **Anorexic:** Hunger is only clamped to Happiness after eating (milestone 2), not when Happiness decays.
- **Random sleep:** a conditional 60-min timer that rolls 25% each time it fires. Collapse and random sleep ignore the "Energy < 3" bed rule.
- **Random delays:** auto-wake is a uniform whole number of minutes in 30–120. Natural death is a uniform minute in the next 1–1440.
- **Hatching animation:** `hatchAnimationPending` is set at birth, cleared by `ackHatchAnimation` or once `now > bornAt + 10 min`.
- **Clock moved backward:** nothing is simulated. All stored wall-clock timestamps shift back by the same amount, so the partial minute is kept.
- **Debug tools** (`src/sim/debug.ts`, debug page): set any stat, money or age; set the current pet's type; start a new egg with a chosen type. The debug clock offset and multiplier are stored separately from the save.
- Milestone 2 hooks already in place: `isBusy` (always false for now), `resetFitnessDecay` is still to be added when workouts exist, power nap counts as asleep via `isAsleep` (currently only `inBed`).

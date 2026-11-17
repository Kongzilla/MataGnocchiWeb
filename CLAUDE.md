# MataGnocchi

Browser virtual pet (Tamagotchi-like). **`docs/spec.md` is the source of truth.** If code and spec disagree, or the spec is ambiguous, ask instead of guessing. When the user corrects a rule, update the spec, the code and the tests together.

## Status
Milestones 1 (simulation core + plain-text debug page) and 2 (action logic) are done, plus balance update 1 (overflow rule, Art stat, new actions, save migration) and balance update 2 (Hunger-0 and Hygiene-0 rules, save migration). Next: milestone 3 (sprite system). See spec section 10.

## Stack
Vite + TypeScript (strict) + Vitest. No runtime dependencies. Plain HTML canvas later (no game engine).

## Layout
- `docs/spec.md`: game specification
- `index.html`, `src/main.ts`: entry point (currently the plain-text debug page)
- `src/sim/`: simulation core, pure TypeScript
  - `types.ts` (state and event types), `constants.ts` (every spec number), `rng.ts` (seeded mulberry32)
  - `stats.ts` (clamp, `changeStat` with the Hunger → Energy → Health overflow, `setStat` for debug without overflow), `conditions.ts` (awake/asleep/busy, current period of each timer, health regen amount)
  - `timers.ts` (timer stepping and sync), `tick.ts` (one simulated minute, spec 3.3 order)
  - `sleep.ts` (collapse, auto-wake, random sleep), `lifecycle.ts` (age, lifespan bonuses, egg, hatch, deaths, reset)
  - `actions.ts` (section 5 actions: durations, cooldowns, refusals, effects, type modifiers, busy info)
  - `simulate.ts` (`advanceTo`), `commands.ts` (player commands, incl. `startAction` / `cancelAction`), `debug.ts` (debug-only setters), `save.ts`, `index.ts` (public API)
- `src/app/`: browser glue: `storage.ts` (localStorage adapter + in-memory fallback), `clock.ts` (debug clock), `debugPage.ts`
- `tests/`: Vitest. `tests/helpers.ts` has shared helpers (`newborn`, `runTo`, `setStats`, `surviveTo`, and `rigNextRoll` / `performWithRoll` to force the next RNG roll). `tests/sim/*.test.ts` cover each spec section.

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
- Changing the save format means bumping `SAVE_VERSION` in `src/sim/save.ts` and adding a migration from the previous version to `MIGRATIONS` there, with a test that loads an old save (see `V2_SAVE` in `tests/sim/offline-save.test.ts`). Versions with no migration path are rejected. Current: 4. v2 → v3: Art = 0, `laborPayMalus` = 0. v3 → v4: timer progress × 3 (`TIMER_UNITS` 7200 → 21600), `starvingEnergy` = null. Old-save tests: `V2_SAVE`, `V3_SAVE`.

## State shape (`GameState`, `src/sim/types.ts`)
- `rng` (uint32), `generation`, `petType`, `phase`: `egg | alive | dead | departed`
- Wall-clock ms: `eggStartedAt`, `bornAt`, `endedAt`, `lastTickAt` (last simulated minute), `lastSeenAt` (for clock-rewind detection)
- `minutesAlive` (age = floor(minutesAlive / 120)), `stats` (8 bar stats 0–5 in 0.5 steps incl. `art`, plus whole-coin `money`), `inBed`, `timers`
- `pendingCollapse`, `autoWakeAtMinute`, `naturalDeathAtMinute` (minute indexes, not wall-clock, so a clock rewind can't shift them), `fitnessBonusActive`, `hatchAnimationPending`
- Actions (wall-clock ms, shifted on clock rewind): `action` (`id`, `startedAt`, `endsAt`, `bathSteps`, `workoutGivesFitness`, `laborPayMalus`) or null, `cooldownUntil` (per action id), `cakeBonusAt`, `saladBonusAt`
- Intelligence and happiness lifespan bonuses are derived from the stats. Only the fitness bonus needs a stored flag (on at Fitness 5, off below 4).

## Timers
- Progress is an integer in 1/21600ths of a period (`TIMER_UNITS`, the LCM of all periods). Each minute adds `21600 / period`, the effect fires at 21600. Any new period must divide 21600 (tested). Changing `TIMER_UNITS` means a save migration that rescales stored progress.
- Unconditional timers (hunger, hygiene, fitness decay) start at 0 at birth. Conditional timers are `null` while their condition is false and start at 0 when it becomes true, with no gain that same minute, so the first effect lands one full period later.
- A rate change on the same timer keeps the fractional progress (e.g. hunger awake 60 min ↔ asleep 180 min).
- `syncConditionalTimers` runs after every tick, every command and every action event, so timers start and reset at the moment a condition changes.

## Actions
- Timed to the millisecond. `advanceTo` interleaves minute ticks and action events (bath steps, completions) in time order. On an exact tie the tick runs first, then the action event (same as a command at that moment), so anything the action starts or resets counts from the next minute.
- `actionStatus(s, now, id)` is the read-only menu state: `available`, `unavailable` (not alive, busy, asleep), `cooldown` (greyed, `readyAt`), `refused` (head shake). Order: alive, busy, asleep, cooldown, refusal.
- Refusals in `CommandResult` carry `headShake` (`isHeadShake(reason)`).
- Completion order: effects, cooldown, then collapse check, health-death check, fitness bonus, timer sync. Cancel runs the same checks without effects.
- Happiness gains go through `gainHappiness` (depressive cap 3.5, therapy exempt). Every cost uses `changeStat`, so Hunger and Energy decreases overflow (Hunger → Energy → Health).
- Random rolls (arts, busking) happen at completion with the seeded RNG, and are always drawn (even at Art 5). Values the action needs from its start (`workoutGivesFitness`, `laborPayMalus`) are stored on `action`.
- Food items have a `drink` flag (coffee, water): no Hygiene cost, allowed at Hunger 5.
- Tests for actions: `tests/sim/actions-*.test.ts`, `pet-types-actions.test.ts`, `overflow.test.ts`. Helpers `pet`, `begin`, `perform`, `completedChanges`, `performWithRoll`.

## Rule interpretations agreed with the user
- **Waking (by the player):** needs Energy ≥ 0.5 only. Happiness does not matter. (The old "Happiness < 1 can't be woken" rule was removed.) Auto-wake is never blocked.
- **Tired wake:** waking from bed or cancelling a power nap at Energy ≤ 2 (measured at that moment) costs −0.5 Happiness. A refused wake, auto-wake and a completed nap cost nothing.
- **Overflow:** applies to every `changeStat` decrease (actions and passive decay), not to debug setters, with one exception: the passive hunger decay does nothing at Hunger 0 (checked in `tick.ts`). Action Hunger costs (workout, manual labor) still overflow into Energy. Collapse (−1 Health) only when Energy goes from above 0 to 0; drains at Energy 0 go straight to Health. Hygiene never overflows (a meal at Hygiene 0 costs nothing more).
- **Hunger 0:** H3 costs −0.5 Health every 6 h (awake or asleep). The `starvingEnergy` conditional timer (Hunger 0 and awake, all types including hyperphagic) costs −0.5 Energy every 3 h, overflowing into Health at Energy 0. Going to bed resets it, waking restarts it from 0.
- **Hygiene 0:** H4 costs −0.5 Health every 9 h (awake or asleep). Activities and work are refused with `too-dirty` (head shake), except arts and busking for the artistic type. Checked after the type refusal (artistic video games stay `not-allowed-for-type`). An action already running when Hygiene hits 0 completes.
- **Energy timers on sleep/wake:** going to bed resets the decay timer, waking resets the regen timer. Fitness-5 (75→90) and sad (60→90) changes are rate changes that keep progress.
- **H1 and H2** share one health-regen timer. The amount (+0.5 or +1) is decided when it fires. Losses run before gains, so hunger decaying from 5 to 4.5 in the same minute gives H1's +0.5, not H2's +1.
- **Natural death:** goes to phase `departed` and waits for the UI to call `finishDeparture` after the farewell animation, then the new egg starts. Health death waits for `sendGhostToHeaven`. Both then reset (spec 8.4). Stats and timers are frozen while waiting.
- **Anorexic:** Hunger is only clamped to Happiness after eating, not when Happiness decays. The maximum for a meal is the Happiness before that meal's own effects (cake's +0.5, ketchup's −1: ketchup can leave Hunger above Happiness).
- **Drinks:** coffee and water skip only the Hunger-5 refusal. Happiness < 2, the anorexic rule and money still apply.
- **Arts:** no Intelligence for any type (the artistic type included). Artistic: a successful 60% roll gives the Happiness even at Art 5.
- **Random sleep:** a conditional 60-min timer (Happiness < 1 and awake) that rolls 25% each time it fires. Being busy doesn't reset it: a roll that lands during an action is skipped (no random number drawn). A power nap counts as asleep, so it resets it. Collapse and random sleep ignore the "Energy < 3" bed rule.
- **Random delays:** auto-wake is a uniform whole number of minutes in 30–120. Natural death is a uniform minute in the next 1–1440.
- **Hatching animation:** `hatchAnimationPending` is set at birth, cleared by `ackHatchAnimation` or once `now > bornAt + 10 min`.
- **Clock moved backward:** nothing is simulated. All stored wall-clock timestamps shift back by the same amount, so the partial minute is kept.
- **Debug tools** (`src/sim/debug.ts`, debug page): set any stat (Art included), money or age; set the current pet's type; start a new egg with a chosen type. The debug clock offset and multiplier are stored separately from the save. The debug page's event log also records stat changes (`logStatChanges` in `debugPage.ts`): it diffs the stats against the last snapshot after each advance or command, so catch-up and high speeds merge many minutes into one entry, and entries carry no cause. It lives in the app layer, not the sim.
- **Death during an action:** interrupts it (`actionInterrupted`): no effect, no cost, no cooldown. A bath keeps the steps already applied.
- **Collapse after an action:** happens at the completion moment (or at cancel), not at the next minute.
- **24 h food bonuses:** counted from the completion that got the bonus, and used up even if the stat was already capped.
- **Refusals:** doctor at Health 5 and therapy at Happiness 5 head-shake. Money is checked at the start, charged at completion. Cooldown and busy durations use the pet type at the time (debug type changes mid-action only affect what's computed after).

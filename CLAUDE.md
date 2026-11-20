# MataGnocchi

Browser virtual pet (Tamagotchi-like). **`docs/spec.md` is the source of truth.** If code and spec disagree, or the spec is ambiguous, ask instead of guessing. When the user corrects a rule, update the spec, the code and the tests together.

## Status
Milestones 1 (simulation core + plain-text debug page) and 2 (action logic) are done, plus balance update 1 (overflow rule, Art stat, new actions, save migration) and balance update 2 (Hunger-0 and Hygiene-0 rules, save migration) and balance update 3 (new durations and cooldowns, walk, coffee limit, type changes, save migration), milestone 3 (sprite system: pixel-grid format, layered rendering, the base gnocchi, the sprite gallery), and milestone 4 (main UI: main screen, stats screen, actions menu, cooldowns and head shake, busy clock, game loop, lifecycle placeholders, debug panel out of production). Next: milestone 5 (art and animations). See spec section 10.

## Stack
Vite + TypeScript (strict) + Vitest + Biome (format and lint). No runtime dependencies. Plain HTML canvas (no game engine), no image files: every sprite is TypeScript data.

## Layout
- `docs/spec.md`: game specification
- `index.html`, `src/main.ts`: the game page. `main.ts` picks the clock (real in production, `DebugClock` in debug builds), loads or creates the game, mounts the UI, and in debug builds loads the debug panel with a guarded dynamic import
- `src/sim/`: simulation core, pure TypeScript
  - `types.ts` (state and event types), `constants.ts` (every spec number), `rng.ts` (seeded mulberry32)
  - `stats.ts` (clamp, `changeStat` with the Hunger → Energy → Health overflow, `setStat` for debug without overflow), `conditions.ts` (awake/asleep/busy, current period of each timer, health regen amount)
  - `timers.ts` (timer stepping and sync), `tick.ts` (one simulated minute, spec 3.3 order)
  - `sleep.ts` (collapse, auto-wake, random sleep), `lifecycle.ts` (age, lifespan bonuses, egg, hatch, deaths, reset)
  - `actions.ts` (section 5 actions: durations, cooldowns, refusals, effects, type modifiers, busy info)
  - `simulate.ts` (`advanceTo`), `commands.ts` (player commands, incl. `startAction` / `cancelAction`), `debug.ts` (debug-only setters), `save.ts`, `index.ts` (public API)
- `src/app/`: browser glue: `storage.ts` (localStorage adapter + in-memory fallback), `clock.ts` (debug clock), `seed.ts` (seed of a new game)
- `src/ui/`: the main UI (spec 9). Pure modules (no DOM, no clock), type-checked by `tsconfig.ui.json`:
  - `constants.ts` (every UI number: screen positions, icon/bar/pie sizes, head-shake and placeholder timings, autosave, page layout)
  - `bars.ts` (`barSegments`, `STAT_ROWS` with icons and bar colors), `format.ts` (`formatCountdown`), `pie.ts` (`pieSprite`: the busy clock, generated in 60 steps)
  - `menu.ts` (`CATEGORIES`, labels, icons, `itemView` / `categoryViews` / `itemViews` from `actionStatus`, `actionCost`, `isBusy`, `inBed`), `nav.ts` (open screen, `mainButtons`, `normalizeNav`), `view.ts` (`controlsView`: buttons and the open panel as plain data)
  - `effects.ts` (head shake, egg wobble, hatching pop, departure slide, all on real time), `scene.ts` (`sceneCommands`: everything drawn in the 160×144 screen; `hitGhost`)
  - `controller.ts` (`GameController`: owns the state, nav and effects; `update()`, `press()`, `clickScreen()`, the save policy, the lifecycle hooks; `subscribe` / `mutate` / `replaceState` for the debug panel)
  - `dom/`: the DOM glue: `app.ts` (canvas, HTML controls, loop, save triggers, layout), `icons.ts` (icon and bar canvases), `debug/panel.ts` (the debug tools: speed, skip hours, set stat/money/age, type, new egg, wipe, state dump, event and stat log, gallery link)
- `src/render/`: sprites and drawing (spec 7). Reads sim state, never imported by `src/sim/`.
  - `constants.ts` (`FRAME_MS` 500, screen 160×144, pet cell 32×32 and origin, visual-status and age thresholds), `palette.ts` (`PALETTE`, 23 colors, `RECOLORS`, `resolveColor`)
  - `sprite.ts` (`defineSprite`, `validateSprite`, anchors, `buildLibrary`), `animation.ts` (`PoseFrame`, `frameIndex` / `frameAt` from elapsed time)
  - `appearance.ts` (`appearanceFromState`: type, recolor, age stage, mustache/cane, visual statuses, asleep, action), `compose.ts` (`LAYERS`, `petParts`, `composePet`, `composeAppearance`, `pickAnimation`), `layout.ts` (`fitScale`)
  - `canvas.ts` (`PixelScreen`, `spriteCanvas` cache): the only render file that touches the DOM
  - `sprites/`: the art (`gnocchi.ts`: trunk, arms, legs, eyes, mouth, cheeks, idle animation; `icons.ts`: bar segments, stat icons, coin, chart, moon; `menuIcons.ts`: category and item icons; `placeholders.ts`: egg, pop, grave, ghost), `sprites/index.ts` (`ALL_SPRITES`, `LIBRARY`, `ANIMATIONS`)
- `gallery.html`, `src/gallery/main.ts`: sprite gallery (development only): composer, animations, sprites with anchors, palette; scale and background selectors
- `netlify.toml`: Netlify deploy (Node 22, runs `npm run build`, publishes `dist`). Production (`main`) is the game only. Branch deploys and deploy previews set `VITE_GALLERY=1`, so they also get the gallery and the debug tools.
- `scripts/check-build.mjs`: runs after `vite build`; fails unless the gallery, the debug panel and the debug clock are all in `dist` when `VITE_GALLERY=1`, and all absent otherwise
- `vite.config.ts` (build inputs: `index.html`, plus `gallery.html` only when `VITE_GALLERY=1`; Vitest config), `tsconfig.json`, `tsconfig.sim.json` (sim core without DOM types), `tsconfig.render.json` (render without DOM types, except `canvas.ts`), `tsconfig.ui.json` (`src/ui` without DOM types, except `src/ui/dom`)
- `tests/`: Vitest. `tests/helpers.ts` has shared helpers (`newborn`, `runTo`, `setStats`, `surviveTo`, `rigNextRoll` / `rigNextRolls` / `performWithRoll` to force the next one or two RNG rolls, and `rollsAtCompletion` / `drawsBetween` to count rolls drawn). `tests/sim/*.test.ts` cover each spec section. `tests/render/*.test.ts` cover sprites and palette, frame timing, composition and `appearanceFromState`. `tests/ui/*.test.ts` cover the UI's pure modules and the controller (`tests/ui/helpers.ts`: `harness` with a fake game clock, a fake real clock and recorded saves; `deadPet`, `departedPet`), plus the ui purity and import-direction rules (`purity.test.ts`).
- `lefthook.yml` (Git hooks: commitlint on commit-msg, typecheck + tests + lint on pre-commit, `npm run build` on pre-push), `commitlint.config.js` (Conventional Commits: allowed types and scopes, header ≤ 72 chars)
- `.github/workflows/ci.yml`: GitHub Actions CI on every pull request and push to `main`: Biome (`biome ci`), typecheck, tests on Node 22 and 26, both builds (production and `VITE_GALLERY=1`, on the Node read from `netlify.toml`, then a clean-working-tree check), and the pull request's commit messages (commitlint, skipped for Dependabot). The `CI passed` job sums them up: it is the one check to require in branch protection. `.github/dependabot.yml`: weekly updates of the npm dev dependencies (minor and patch grouped, majors one by one) and the GitHub Actions, as `chore(deps)` commits
- `biome.json` (Biome: TS/JS/JSON only, never Markdown; single quotes, semicolons, trailing commas, width 120; recommended lint rules minus `noNonNullAssertion`; `src/render/sprites/` is not formatted, so pixel grids keep one row per line; elsewhere protect a grid with `// biome-ignore format: pixel grid`), `.editorconfig` (indent and LF, also read by Biome), `.vscode/` (format on save with the Biome extension), `.git-blame-ignore-revs` (the one-off reformat)
- `.claude/`: Claude Code project config. `settings.json` runs `scripts/claude-guard-git.mjs` before every Bash and PowerShell command; `skills/commit/SKILL.md` is the `/commit` skill (split the changes into atomic, buildable commits)
- `scripts/claude-guard-git.mjs`: the guard hook. Blocks skipping Git hooks (`--no-verify`, `commit -n`, `LEFTHOOK=0`, `core.hooksPath`), force pushes, pushing to or committing on `main`, `git reset --hard` and `git clean -f` (exit code 2). Test it by piping a hook payload (see the comment at the top)

## Commands
- `npm run dev`: dev server (http://localhost:5173/: the game with the debug panel under it; gallery at `/gallery.html`)
- `npm test`: run all tests once (`npm run test:watch` to watch)
- `npm run typecheck`: type-check everything, plus `src/sim` and the pure parts of `src/render` and `src/ui` without DOM types
- `npm run lint`: Biome check (formatting + lint, no writes); `npm run format` applies the formatting and the safe lint fixes
- `npm run build`: typecheck + production build + `check-build.mjs` (no gallery, no debug tools; `VITE_GALLERY=1 npm run build` includes both)

## Rules
- The simulation core (`src/sim/`) never touches the DOM, `localStorage`, timers, or the real clock. Time comes in as a `now` argument. `tsconfig.sim.json` and a purity test enforce this.
- All randomness uses the seeded RNG in `src/sim/rng.ts`, whose state lives in the save. Never `Math.random()`. The only exception is the seed of a brand-new game, created in `src/app/`.
- Time only moves forward through `advanceTo(state, now)`, used for both live play and offline catch-up. Commands catch up first, then apply. A test checks live and offline give identical results.
- Every spec number lives in `src/sim/constants.ts` (visual numbers of spec 7 in `src/render/constants.ts`, UI numbers of spec 9 in `src/ui/constants.ts`).
- `src/sim/` never imports from `src/render/`, `src/app/` or `src/gallery/`. In `src/render/`, only `canvas.ts` touches the DOM. In `src/ui/`, only `dom/` touches the DOM; the pure modules never import `dom/`, `render/canvas` or `src/app/`, and use the sim only through `src/sim/index.ts`. `src/sim` and `src/render` never import `src/ui`. Animation frames and countdowns come from a `now` argument (elapsed time), never from counting callbacks. Nothing imports `src/ui/dom/debug/panel.ts` statically: `main.ts` loads it behind `import.meta.env.DEV || import.meta.env.VITE_GALLERY === '1'`. Tests enforce all of this.
- Changing the save format means bumping `SAVE_VERSION` in `src/sim/save.ts` and adding a migration from the previous version to `MIGRATIONS` there, with a test that loads an old save (see `V2_SAVE` in `tests/sim/offline-save.test.ts`). Versions with no migration path are rejected. Current: 5. v2 → v3: Art = 0, `laborPayMalus` = 0. v3 → v4: timer progress × 3 (`TIMER_UNITS` 7200 → 21600), `starvingEnergy` = null. v4 → v5: `coffeeLog` = [] (new actions need nothing, since `cooldownUntil` is partial; changed durations and cooldowns need nothing, since `endsAt` and `cooldownUntil` are absolute). Old-save tests: `V2_SAVE`, `V3_SAVE`, `V4_SAVE`.

## Git
- `main` is production (Netlify). Work on a branch (`milestone-N-name`, `fix-name`, `balance-N`, `chore/name` for tooling) and merge by pull request. Never commit or push to `main`. Never push unless the user asks.
- Commit only when the user asks (or runs `/commit`), or when an agreed plan says so. Commits go through the `/commit` skill, which only the user can run (Claude can't invoke it): when changes are ready, Claude says so and asks the user to run `/commit` instead of running `git commit` by hand.
- Conventional Commits: `type(scope): summary`. Types: feat, fix, refactor, test, docs, chore, build, perf. Scopes (optional): sim, render, ui, app, gallery, spec, build, deps. Imperative, lower-case start, max 72 chars, no period. The body explains the why and cites the spec section. commitlint enforces the format.
- One logical change per commit, with its own tests. A rule change is spec + code + tests in one commit. A save-format change is `SAVE_VERSION` + migration + old-save test in one commit.
- Refactors go in their own commit, before the feature that needs them. No behavior change, tests green before and after.
- Every commit must pass `npm run typecheck`, `npm test` and `npm run lint` (the pre-commit hook runs all three, ~4 s); every push must pass `npm run build` (pre-push hook). The hooks check the working tree, not only the staged files, so after committing part of the changes, check each new commit on its own (`/commit` step 4).
- Never skip the hooks (`--no-verify`, `-n`, `LEFTHOOK=0`): fix the failure instead. `scripts/claude-guard-git.mjs` blocks these, plus plain force pushes (`--force-with-lease` is allowed, never on `main`), `git reset --hard` and `git clean -f`: ask the user instead of working around it.
- Hooks are installed per clone: `npx lefthook install` (npm may skip lefthook's postinstall).
- CI (`.github/workflows/ci.yml`) runs the same checks on GitHub for every pull request; merge only when `CI passed` is green. When a check is added to the hooks or to `npm run build`, add it to CI too. Commit type for CI changes: `chore(build)` (commitlint has no `ci` type).
- No unrelated formatting or drive-by edits (formatting is Biome's output: run `npm run format` before committing, don't hand-format). Do not commit `dist/` or `node_modules/`.
- Line endings: `.gitattributes` stores text files with LF.

## State shape (`GameState`, `src/sim/types.ts`)
- `rng` (uint32), `generation`, `petType`, `phase`: `egg | alive | dead | departed`
- Wall-clock ms: `eggStartedAt`, `bornAt`, `endedAt`, `lastTickAt` (last simulated minute), `lastSeenAt` (for clock-rewind detection)
- `minutesAlive` (age = floor(minutesAlive / 120)), `stats` (8 bar stats 0–5 in 0.5 steps incl. `art`, plus whole-coin `money`), `inBed`, `timers`
- `pendingCollapse`, `autoWakeAtMinute`, `naturalDeathAtMinute` (minute indexes, not wall-clock, so a clock rewind can't shift them), `fitnessBonusActive`, `hatchAnimationPending`
- Actions (wall-clock ms, shifted on clock rewind): `action` (`id`, `startedAt`, `endsAt`, `bathSteps`, `workoutGivesFitness`, `laborPayMalus`) or null, `cooldownUntil` (per action id), `cakeBonusAt`, `saladBonusAt`, `coffeeLog` (completion times of coffees in the last 24 h, pruned when a coffee completes)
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
- Happiness gains go through `gainHappiness(s, amount, source)`, which applies the type cap from `happinessCap(type, source)`: depressive 3 (exempt: `therapy`, `walk`, `depressiveRoll`), hyperphagic 4 (exempt: `therapy`, `hungerOverflow`). Every cost uses `changeStat`, so Hunger and Energy decreases overflow (Hunger → Energy → Health).
- Activities (`isActivity`): reading, video games, workout, arts, walk. They get the nerd's +5 min, the depressive and nerd extra rolls (`activityTypeRoll`), and the Hygiene-0 refusal. Work is not an activity.
- Random rolls (arts, walk, busking, then the type's activity roll) happen at completion with the seeded RNG, and are always drawn (even at Art 5). Values the action needs from its start (`workoutGivesFitness`, `laborPayMalus`) are stored on `action`.
- Food items have a `drink` flag (coffee, water): no Hygiene cost, allowed at Hunger 5.
- Tests for actions: `tests/sim/actions-*.test.ts`, `pet-types-actions.test.ts`, `overflow.test.ts`. Helpers `pet`, `begin`, `perform`, `completedChanges`, `performWithRoll`.

## Sprites (`src/render/`)
- **Format:** `defineSprite({ name, rows, origin, anchors })`. `rows` is one string per row, one character per pixel: a palette key from `PALETTE` (`k` outline, `w` white, `b`/`s`/`h` gnocchi body/shade/highlight, `B`/`S`/`H` their pale versions, `p` blush, then Paint-like colors, including `N` dark brown (wood shade), `R` dark red (red shade) and `e` beige (paper, light wood)) or `.` for transparent. `origin` is the pixel placed on the point the sprite attaches to. `defineSprite` throws on uneven rows, unknown colors, or an origin or anchor outside the sprite.
- **Anchors:** `headTop`, `eyes`, `mouth`, `cheeks`, `handL`, `handR`, `footL`, `footR`. Body parts provide them (trunk: head and face, arms: hands, legs: feet); every other layer attaches its origin to one. Every idle frame provides all of them (tested).
- **Body parts** are 32×32 cells with origin `[16, 31]` (`PET_ORIGIN`), drawn in the frame's order: legs, trunk, arms. Moving the trunk down 1 px hides the top of the legs under its outline (that's the idle bob).
- **Layer order** (`LAYERS`): `propBack`, `body`, `eyes`, `mouth`, `cheeks`, `ageTrait`, `typeTrait`, `status`, `propFront`. The pet's palette swap applies to every layer except the two prop layers.
- **What gets drawn:** `appearanceFromState(state)` → `petParts(appearance, frame)` lists requests (layer, candidate sprite ids best first, anchor) → `composePet` resolves them against `LIBRARY` in layer order and skips any id that doesn't exist or any anchor no body part provides → `PixelScreen.draw`. Requested ids not drawn yet (milestone 5): `mouth.smile`, `cheeks.round`, `cheeks.hollow`, `trait.mustache`, `trait.cane`, `trait.glasses`, `trait.headband`, `trait.curlyHair`, `status.sulk`, `status.dust`, `status.darkCircles`, `<body part>.fit` (fit variant, e.g. `gnocchi.arms.fit`), `prop.<action>.back` / `.front`, `prop.bed.back` / `.front`, `prop.zzz`. Animations: `pose.<action>`, `pose.sleep` (fallback `pose.idle`). `egg`, `grave`, `ghost` and `fx.pop` exist as crude **placeholders** (`sprites/placeholders.ts`), to be redrawn in milestone 5 with the same ids. The ghost shares the pet origin with the grave, so its origin sits below its drawn pixels. The bag's gnocchi avoid the body colors so the depressive palette swap can't reveal the type.
- **Adding a sprite:** define it in a module of `src/render/sprites/` with one of the ids above (or a new id, plus the request in `petParts`), add it to `ALL_SPRITES` in `sprites/index.ts`. It then appears in the gallery and the sprite tests check it. Animations: a `PoseFrame[]` with body parts, eyes open/closed and optional offsets, added to `ALL_ANIMATIONS`. Every frame lasts `FRAME_MS` (500 ms); `frameAt(anim, startedAt, now)` picks it.
- **Color variants** are palette swaps (`RECOLORS`), never new sprites. Depressive: `pale` (`b`→`B`, `s`→`S`, `h`→`H`).
- **Base gnocchi** (agreed with the user, spec 7.1): original pillow shape, three ridges per side at rows 13, 17, 21 (outline notch + 2-px groove + 2-px highlight), no ridges on the front, highlight spot at (9, 10) and (8, 11), original hands and feet.

## Main UI (`src/ui/`, spec 9, agreed with the user)
- **Layout:** the canvas draws the scene (pet, Health/Energy bars, busy pie, moon, lifecycle art). Buttons, the actions menu and the stats screen are HTML below the screen (beside it from 760 px wide), with icons drawn as small canvases from sprite data. Text is HTML.
- **Menu:** categories, then items, with Back and Close. Items show icon, name, price (when > 0) and a countdown when on cooldown. The state comes only from `actionStatus` (available or refused → enabled; cooldown → greyed with countdown; unavailable → disabled). Sleep in bed / Wake up has no status of its own: enabled when alive and not busy, refusals come back from `goToBed` / `wakeUp`. A successful start closes the menu; a refusal keeps it open. Asleep in bed, only Wake up is enabled. Busy: Cancel (with the action's icon and name) replaces Actions, and the menu closes.
- **Commands:** every button sends its command; the UI never pre-checks a rule. `CommandResult.headShake` starts the head shake (a cooldown refusal has `headShake: false`).
- **Head shake:** the whole composed pet moves by `HEAD_SHAKE_OFFSETS` (−1, +1, −1, +1 px), one per 500 ms frame (2 s), over any pose. A new refusal restarts it.
- **Phases:** egg: the wobbling bag, no bars, no buttons. Hatching: when `hatchAnimationPending`, the bag jumps, then pops (1 s on real time), then `ackHatchAnimation` (a refusal because the sim already cleared it is ignored). Departed: the pet slides right 16 px per frame for 3 s, then `finishDeparture`. Dead: grave and ghost; a click within 2 px of the ghost's drawn pixels calls `sendGhostToHeaven`. The chart works in every phase except the egg; Actions is greyed out when dead or departed.
- **Clocks:** the sim, countdowns and the pie use game time (`clock.now()`: `Date.now()` in production, `DebugClock` in debug builds). Idle, head shake, egg wobble, pop and departure use real time (`performance.now()`), so they stay watchable at any debug speed. Action poses (milestone 5) are timed from the action's start in game time.
- **Busy pie:** 15×15, outline `k`, remaining `u`, elapsed `w`; the elapsed part grows clockwise from 12 o'clock. The remaining fraction is rounded up to one of 60 steps (anything left shows at least one step).
- **Saving (3.1):** after every update where the sim moved (events, `lastTickAt`, phase or generation changed), after every command, every 30 s (that interval also runs `update()`, which keeps a background tab simulating), on `visibilitychange` (hidden) and `pagehide`. Becoming visible runs an update at once (catch-up).
- **Debug panel:** a collapsible panel under the game in dev and `VITE_GALLERY=1` builds, driving the same `GameController` (no second copy of the state, so no two-tab conflicts). It logs the controller's events, commands and stat changes.

## Rule interpretations agreed with the user
- **Waking (by the player):** needs Energy ≥ 0.5 only. Happiness does not matter. (The old "Happiness < 1 can't be woken" rule was removed.) Auto-wake is never blocked.
- **Tired wake:** waking from bed or cancelling a power nap at Energy ≤ 2 (measured at that moment) costs −0.5 Happiness. A refused wake, auto-wake and a completed nap cost nothing.
- **Overflow:** applies to every `changeStat` decrease (actions and passive decay), not to debug setters, with one exception: the passive hunger decay does nothing at Hunger 0 (checked in `tick.ts`). Action Hunger costs (workout, manual labor) still overflow into Energy. Collapse (−1 Health) only when Energy goes from above 0 to 0; drains at Energy 0 go straight to Health. Hygiene never overflows (a meal at Hygiene 0 costs nothing more).
- **Hunger 0:** H3 costs −0.5 Health every 6 h (awake or asleep). The `starvingEnergy` conditional timer (Hunger 0 and awake, all types including hyperphagic) costs −0.5 Energy every 3 h, overflowing into Health at Energy 0. Going to bed resets it, waking restarts it from 0.
- **Hygiene 0:** H4 costs −0.5 Health every 9 h (awake or asleep). Activities (walk included) and work are refused with `too-dirty` (head shake), except arts and busking for the artistic type. Checked after the type refusals (artistic video games stay `not-allowed-for-type`, active `too-energetic`). An action already running when Hygiene hits 0 completes.
- **Energy timers on sleep/wake:** going to bed resets the decay timer, waking resets the regen timer. Fitness-5 (75→90) and sad (60→90) changes are rate changes that keep progress.
- **H1 and H2** share one health-regen timer. The amount (+0.5 or +1) is decided when it fires. Losses run before gains, so hunger decaying from 5 to 4.5 in the same minute gives H1's +0.5, not H2's +1.
- **Natural death:** goes to phase `departed` and waits for the UI to call `finishDeparture` after the farewell animation, then the new egg starts. Health death waits for `sendGhostToHeaven`. Both then reset (spec 8.4). Stats and timers are frozen while waiting.
- **Anorexic:** Hunger is only clamped to Happiness after eating, not when Happiness decays. The maximum for a meal is the Happiness before that meal's own effects (cake's +0.5, ketchup's −1: ketchup can leave Hunger above Happiness).
- **Hunger overflow (types):** meals only (never drinks), when the target Hunger is strictly above the maximum: hyperphagic +0.5 Happiness (cap-exempt), anorexic −0.5 Happiness. Applied at the end of the meal, after the item's own effects (so a cake's capped +0.5 is applied first, then the exempt overflow gain). The anorexic loss doesn't change that meal's maximum. Separate from the Fitness overeating penalty (≥ 1 over): −0.5 Fitness for every type, hyperphagic included (it used to be −1).
- **Drinks:** coffee and water skip only the Hunger-5 refusal. Happiness < 2, the anorexic rule and money still apply.
- **Too much coffee:** at a coffee's completion, coffees completed in the previous 24 h are counted (a coffee exactly 24 h old no longer counts, same boundary as the food bonuses). With 4 or more, this coffee costs −0.5 Health (through `changeStat`, so it can kill). Every completed coffee is logged, the costly ones included. A cancelled coffee is not logged. Never refused.
- **Arts:** no Intelligence of their own for any type. The nerd can get Intelligence from its 10% activity roll. Artistic: a successful 60% roll gives the Happiness even at Art 5, and the artistic type has no extra roll.
- **Walk:** one roll at completion. p = 20% + 10% per stat among Hunger, Energy, Happiness, Hygiene that is ≥ 4, measured at completion. +0.5 Happiness if roll < p. Nerd: the same roll gives −0.5 if p ≤ roll < p + 30%. Not exercise (fitness decay timer untouched).
- **Roll order at completion:** the action's own roll (arts, walk, busking) first, then the type's extra activity roll (depressive 15% Happiness, nerd 10% Intelligence). Every roll that applies is always drawn, even when it can't change anything. Other types draw no extra roll, and work never gets one.
- **Depressive:** cap 3. Exempt: therapy (which gives +2 to this type), walks, and its own 15% roll. Within one activity, the capped gain is applied before the exempt roll.
- **Active:** reading, video games and arts are refused with `too-energetic` (head shake) at Energy > 3, checked at the start only. Order: cooldown, type refusals, too-dirty, money.
- **Nerd:** activities take 5 min longer (cooldowns unchanged). Video games give +1 Happiness and no Intelligence of their own.
- **Random sleep:** a conditional 60-min timer (Happiness < 1 and awake) that rolls 25% each time it fires. Being busy doesn't reset it: a roll that lands during an action is skipped (no random number drawn). A power nap counts as asleep, so it resets it. Collapse and random sleep ignore the "Energy < 3" bed rule.
- **Random delays:** auto-wake is a uniform whole number of minutes in 30–120. Natural death is a uniform minute in the next 1–1440.
- **Hatching animation:** `hatchAnimationPending` is set at birth, cleared by `ackHatchAnimation` or once `now > bornAt + 10 min`.
- **Clock moved backward:** nothing is simulated. All stored wall-clock timestamps shift back by the same amount, so the partial minute is kept.
- **Debug tools** (`src/sim/debug.ts`, debug page): set any stat (Art included), money or age; set the current pet's type; start a new egg with a chosen type. The debug clock offset and multiplier are stored separately from the save. The debug page's event log also records stat changes (`logStatChanges` in `debugPage.ts`): it diffs the stats against the last snapshot after each advance or command, so catch-up and high speeds merge many minutes into one entry, and entries carry no cause. It lives in the app layer, not the sim.
- **Death during an action:** interrupts it (`actionInterrupted`): no effect, no cost, no cooldown. A bath keeps the steps already applied.
- **Collapse after an action:** happens at the completion moment (or at cancel), not at the next minute.
- **24 h food bonuses:** counted from the completion that got the bonus, and used up even if the stat was already capped.
- **Refusals:** doctor at Health 5 and therapy at Happiness 5 head-shake. Money is checked at the start, charged at completion. Cooldown and busy durations use the pet type at the time (debug type changes mid-action only affect what's computed after).

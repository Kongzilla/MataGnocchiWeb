# MataGnocchi

Browser virtual pet (Tamagotchi-like). **The spec is the source of truth:** `docs/spec/`, one file per section group (`1-3-core.md`, `4-passive.md`, `5-actions.md`, `6-types.md`, `7-visuals.md`, `8-lifecycle.md`, `9-interface.md`, `10-milestones.md`), indexed in `docs/spec/README.md`. If code and spec disagree, or the spec is ambiguous, ask instead of guessing. When the user corrects a rule, update the spec, the code and the tests together.

## Status
Milestones 1 to 12 and balance updates 1 to 13 are done, and parts 1 and 2 of the adjustments after milestone 12 (the full history is in `docs/history.md`). Next: part 3 of the adjustments (`docs/adjustments.md`), then milestone 13 (`docs/new-features.md`), agreed but not built.

## Stack
Vite + TypeScript (strict) + Vitest + Biome (format and lint). No runtime dependencies. Plain HTML canvas (no game engine), no image files: every sprite is TypeScript data. The only images, in `public/`, are generated from it (`npm run images`).

## Layout
One line per top-level entry; what every file holds is in `docs/layout.md`.
- `docs/`: the spec and the detailed notes (see the Docs index below)
- `index.html`, `src/main.ts`: the game page (picks the clock, loads or creates the game, mounts the UI, loads the debug panel in debug builds)
- `src/sim/`: simulation core, pure TypeScript (state, rules, actions, lifecycle, save; public API in `index.ts`)
- `src/app/`: browser glue (storage, which copy of the game plays, new versions, debug clock, seed of a new game)
- `src/sw/`: the service worker (offline copy, off switch; spec 9.7), a program of its own that the game never imports; `scripts/make-sw.mjs` bundles it into `dist/sw.js`
- `src/ui/`: the main UI (spec 9): pure modules, plus `dom/` for the DOM glue and the debug panel
- `src/render/`: sprites and drawing (spec 7); only `canvas.ts` touches the DOM, the art is in `sprites/`
- `src/preview/`, `public/`: the link preview image, the icons (spec 9.6) and the web app manifest; the images are drawn from the sprites by `npm run images` and committed in `public/`; never imported by the game
- `gallery.html`, `src/gallery/main.ts`: sprite gallery (development only)
- `netlify.toml`: Netlify deploy; production (`main`) is the game only, branch deploys and deploy previews add the gallery and the debug tools (`VITE_GALLERY=1`); the `debug` branch (kept equal to `main` by `.github/workflows/sync-debug.yml`, never committed to) is the permanent debug site
- `scripts/`: `make-sw.mjs` (writes `dist/sw.js`), `check-build.mjs` (what `dist` must and must not contain), `check-up-to-date.mjs` (branches must be rebased on `main`), `run-vitest.mjs` (starts Vitest for `npm test`), `make-images.mjs` (`npm run images`) and `claude-guard-git.mjs` (the Claude Code guard hook)
- `vite.config.ts`, `tsconfig*.json`: build inputs, Vitest config, the type-checks with and without DOM types
- `tests/`: Vitest, one folder per layer (`sim`, `render`, `ui`, `app`, `preview`, `scripts`), shared helpers in `tests/helpers.ts`
- `lefthook.yml`, `commitlint.config.js`: Git hooks and the commit-message rules
- `.github/`: CI (`ci.yml`, summed up by `CI passed`), the `debug` sync, the check of open pull requests against `main` (`pr-up-to-date.yml`) and Dependabot
- `biome.json`, `.editorconfig`, `.vscode/`, `.git-blame-ignore-revs`: formatting and lint
- `.claude/`: Claude Code project config (the guard hook, the `/commit` and `/amend` skills)

## Commands
- `npm run dev`: dev server (http://localhost:5173/: the game with the debug panel under it; gallery at `/gallery.html`)
- `npm test`: run all tests once (`npm run test:watch` to watch)
- `npm run typecheck`: type-check everything, plus `src/sim` and the pure parts of `src/render` and `src/ui` without DOM types
- `npm run lint`: Biome check (formatting + lint, no writes); `npm run format` applies the formatting and the safe lint fixes
- `npm run build`: typecheck + production build + `make-sw.mjs` + `check-build.mjs` (no gallery, no debug tools; `VITE_GALLERY=1 npm run build` includes both; `SW_OFF=1 npm run build` makes the off switch of the offline copy, see `docs/mobile-app.md`)
- `npm run images`: redraw `public/` (the link preview image, the favicon, the app icons) from the sprites after changing the art they show, then commit them

## Rules
- The simulation core (`src/sim/`) never touches the DOM, `localStorage`, timers, or the real clock. Time comes in as a `now` argument. `tsconfig.sim.json` and a purity test enforce this.
- All randomness uses the seeded RNG in `src/sim/rng.ts`, whose state lives in the save. Never `Math.random()`. The only exception is the seed of a brand-new game, created in `src/app/`.
- Time only moves forward through `advanceTo(state, now)`, used for both live play and offline catch-up. Commands catch up first, then apply. A test checks live and offline give identical results.
- Every spec number lives in `src/sim/constants.ts` (visual numbers of spec 7 in `src/render/constants.ts`, UI numbers of spec 9 in `src/ui/constants.ts`).
- `src/sim/` never imports from `src/render/`, `src/app/` or `src/gallery/`. In `src/render/`, only `canvas.ts` touches the DOM. In `src/ui/`, only `dom/` touches the DOM; the pure modules never import `dom/`, `render/canvas` or `src/app/`, and use the sim only through `src/sim/index.ts`. `src/sim` and `src/render` never import `src/ui`. Animation frames and countdowns come from a `now` argument (elapsed time), never from counting callbacks. Nothing imports `src/ui/dom/debug/panel.ts` statically: `main.ts` loads it behind `import.meta.env.DEV || import.meta.env.VITE_GALLERY === '1'`. Tests enforce all of this.
- Changing the save format means bumping `SAVE_VERSION` in `src/sim/save.ts` and adding a migration from the previous version to `MIGRATIONS` there, with a test that loads an old save (see `V2_SAVE` in `tests/sim/offline-save.test.ts`). Versions with no migration path are rejected. Current: 36. The migrations so far and the old-save tests: `docs/save-versions.md`.

## Git
- `main` is production (Netlify). Work on a branch (`milestone-N-name`, `fix-name`, `balance-N`, `chore/name` for tooling) and merge by pull request. Never commit or push to `main`. Never push unless the user asks. Never merge a pull request without asking the user to confirm that merge first, naming the pull request and how it will be merged; if either changes, ask again.
- Branches stay rebased on `main`. Run `git fetch` first and create a branch from `origin/main` (`git switch --no-track -c <name> origin/main`), never from a local `main` that may be stale. Bring a branch up to date with `git rebase origin/main`, never by merging `main` into it, then `git push --force-with-lease`. A branch stacked on another is rebased once its parent is merged. `scripts/check-up-to-date.mjs` refuses to push (pre-push hook), and fails in CI, a branch that is behind or holds a merge commit; after a push to `main`, `.github/workflows/pr-up-to-date.yml` marks the open pull requests left behind. A Dependabot pull request is rebased with a `@dependabot rebase` comment.
- Claude commits finished work itself, with its own message, without asking. It stops before committing only when there is a question the user should decide, or something for them to test or to review visually (a look, a feel, a phone): it says what to check, and commits once they are happy. Commits follow the steps of `.claude/skills/commit/SKILL.md` (Claude can't invoke the skill, so it reads the file; the user can still run `/commit`). A change that corrects an unpushed commit of the branch goes into that commit, by the steps of `.claude/skills/amend/SKILL.md`, rather than into a new `fix` commit.
- Conventional Commits: `type(scope): summary`. Types: feat, fix, refactor, test, docs, chore, build, perf. Scopes (optional): sim, render, ui, app, gallery, spec, build, deps. Imperative, lower-case start, max 72 chars, no period. The body explains the why and cites the spec section. commitlint enforces the format.
- One logical change per commit, with its own tests. A rule change is spec + code + tests in one commit. A save-format change is `SAVE_VERSION` + migration + old-save test in one commit.
- Refactors go in their own commit, before the feature that needs them. No behavior change, tests green before and after.
- Every commit must pass `npm run typecheck`, `npm test` and `npm run lint` (the pre-commit hook runs all three, ~4 s); every push must pass `npm run build` and, for any branch but `main` and `debug`, be rebased on `main` (pre-push hook). The hooks check the working tree, not only the staged files, except that lefthook hides the unstaged part of a partially staged file while it runs: a commit that stages only part of some files is checked against a mix of staged and working-tree files. Park the rest first (`git stash push --keep-index --include-untracked`, then `git stash pop` after the commit; on a conflict, take each file from the stash with `git checkout stash@{0} -- <file>`). After committing part of the changes, check each new commit on its own (`/commit` step 4).
- Never skip the hooks (`--no-verify`, `-n`, `LEFTHOOK=0`): fix the failure instead. `scripts/claude-guard-git.mjs` blocks these, plus plain force pushes (`--force-with-lease` is allowed, never on `main`), `git reset --hard` and `git clean -f`: ask the user instead of working around it.
- Hooks are installed per clone: `npx lefthook install` (npm may skip lefthook's postinstall).
- CI (`.github/workflows/ci.yml`) runs the same checks on GitHub for every pull request; GitHub refuses to merge into `main` until `CI passed` is green and the branch is up to date with `main` (the repository is public, with rules on `main`: pull requests only, no force push, no deletion). Merge with a merge commit, the only method allowed. When a check is added to the hooks or to `npm run build`, add it to CI too. Commit type for CI changes: `chore(build)` (commitlint has no `ci` type).
- No unrelated formatting or drive-by edits (formatting is Biome's output: run `npm run format` before committing, don't hand-format). Do not commit `dist/` or `node_modules/`.
- Line endings: `.gitattributes` stores text files with LF.

## Docs index
When adding to these docs, put each entry under its topic's heading (a new heading for a new topic), never at the end by default, and keep every line under 800 characters. In `layout.md`, one line per file. A notes file that passes about 12 KB is split by topic.

- `docs/spec/`: the game specification, the source of truth, one file per section group; `README.md` says which file holds which sections. Read the sections a task touches before changing a rule, a number or a look.
- `docs/rules/`: rule interpretations agreed with the user (sim rules the spec leaves open), one file per topic: `passive.md` (decays, regens, caps, overflow, sleep, away), `illness.md` (catching it, the strike, its cap, the cure), `fame.md` (the stat, its row, its decay, its inheritance), `food.md` (meals, drinks, coffee, overeating, washing hands), `actions.md` (rolls, refusals, the queue, work, activities, healing), `outings.md` (prices, what each one gives), `care.md` (petting, perfume), `boardGames.md` (what they give, leaving one, why each game is the way it is), `life.md` (ages, birthdays, look, egg, death, types, debug tools). Read the topics a task touches before changing anything in `src/sim/`.
- `docs/sim.md`: the state shape, the timers (progress units, conditional starts, sync) and how actions are timed, ordered, rolled and tested. Read before working in `src/sim/` or `tests/sim/`.
- `docs/save-versions.md`: every save migration so far and the old-save tests. Read before changing the save format.
- `docs/sprites/`: the agreed conventions of the art, one file per topic: `format.md` (sprite format, anchors, layers, slots, views, sequences, scenery, adding a sprite), `pet.md` (the base gnocchi, statuses, traits, haircuts), `actions.md` (the poses of food, bath, sleep, activities, healing), `work.md` (the poses of the jobs, the influencer's stream included), `outings.md`, `lifecycle.md` (egg, farewell, birthday, idle trips), `boardGames.md` (the minigame stage and its room, the cards, the Back button, the game faces, the reactions), `cooking.md` (the kitchen: its shaded style, its room, what blinks). Read `format.md` and the topics a task touches before touching `src/render/` or drawing art.
- `docs/ui.md`: the main UI's agreed conventions (layout, menu, commands, head shake, draw order, night, phases, clocks, busy pie, capped bars, minigames, saving, debug panel). Read before touching `src/ui/`.
- `docs/mobile-app.md`: the phone layout, the installed app, the offline copy, updates, the off switch, and which copy of the game plays. Read before touching the page layout, the service worker, the tab lock or leaving and returning.
- `docs/layout.md`: what every file holds, test files included. Read when looking for where something lives or which test covers it.
- `docs/history.md`: what each milestone and balance update added. Read when you need to know when something came in.
- `docs/adjustments.md`: the agreed design of the adjustments after milestone 12, in three parts: parts 1 and 2 are built, part 3 (looks) is not. Read before building it.
- `docs/new-features.md`: the agreed design and roadmap of what isn't in the game yet: milestone 13 (notifications). Read before planning it.

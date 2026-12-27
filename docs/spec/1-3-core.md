## 1. Platform and technology

| Item | Decision |
|---|---|
| Platform | Desktop and phone browsers (iPhone and Android, from 320 px wide), and the same page installed as an app (9.7, `9-interface.md`) |
| Language | TypeScript |
| Build tool | Vite |
| Rendering | Plain HTML canvas, no game engine |
| Tests | Vitest |
| Persistence | `localStorage`, versioned JSON |
| Runtime dependencies | None unless clearly justified |

### Architecture rules
- The **simulation core** (`src/sim/`) is pure TypeScript with no DOM or canvas access. It owns all stats, timers, rules, actions and lifecycle logic.
- The same simulation code runs both the live game and the offline catch-up.
- All randomness goes through a **seeded RNG** stored in the save, so a reload replays the same random events.
- Rendering and UI (`src/ui/`, `src/render/`) only read state and send player commands to the simulation.
- A **debug mode** (development builds only) provides a time multiplier (for example 1 real minute = 1 game hour), a "skip time" button, a way to set stats (one, or the five vitals at once to 3 or 5), end every cooldown, force a pet type and set the pet's look, and a log of events and stat changes. It is a collapsible panel under the game, working on the same game as the UI. It exists in development and in Netlify branch deploys and deploy previews, never in the production site, which uses the real clock.

---

## 2. Stats

All stats except Age and Money range from **0 to 5 in steps of 0.5** and are clamped to that range. They are displayed as a bar of 5 segments, where a value of x.5 shows a half-filled segment. A bar also shows its stat's cap, if any (9.2, `9-interface.md`).

| Stat | Start value | Icon | Notes |
|---|---|---|---|
| Health | 2 | Green cross | Reaching 0 kills the pet |
| Hunger | 2 | Burger | Higher is better (5 = full stomach) |
| Happiness | 2 (anorexic: 3) | Blue heart | |
| Hygiene | 2 | Soap bubble *(proposed)* | |
| Energy | 5 | Lightning bolt *(proposed)* | Capped by Happiness: at most 3 at Happiness 0, 5 from Happiness 2 (4.5, `4-passive.md`) |
| Fitness | 0 | Dumbbell *(proposed)* | |
| Intelligence | 0 | Book *(proposed)* | Decreases only through the Happiness overdraft (4.3, `4-passive.md`) and, in an old pet, without training (4.7) |
| Art | 0 | Paint palette *(proposed)* | Can never decrease |
| Fame | 0 | Gold star | Shown from the adult cake (8.5, `8-lifecycle.md`); loses 0.5 every 12 h without a stream (4.11, `4-passive.md`) |
| Age | 0 years | Shown as a number | Not a bar |
| Money | 8 coins | Coin | Whole coins, no maximum |

---

## 3. Time and simulation

### 3.1 Clock
- Game time is real time. The simulation advances in **1-minute steps**.
- Live play computes elapsed time from `Date.now()` differences, never by counting timer callbacks. That keeps it correct when the browser throttles a background tab.
- On load, the game simulates every minute from the last saved simulation time up to now, so the result is identical to having kept the game open.
- If the device clock moved backward (now is earlier than the last saved time), nothing is simulated and the saved time is updated to now. Every saved timestamp (egg start, birth, the end of the life, last simulated minute, the running action, cooldowns, the workout cooldown a burger has cut, food bonuses, the last failed walk that gave Happiness, coffees, the coffee rush, the vitamins' protection, the end of the perfume, the petting's hidden wait, the illness on its way and the immunity, cakes, the last unpaired busk and overeat, the meals' delayed Hygiene losses) moves back by the same amount, so the partial minute, the action's remaining time and the cooldowns stay as they were.
- The game saves after every state change, on `visibilitychange` and `pagehide`, and every 30 seconds.
- A save the game can't read is never written over. A save from a newer version of the game stops it: the page says so and saves nothing. Any other unreadable save is copied aside, then a new egg starts.
- Hiding or closing the page marks the player as away (4.5, `4-passive.md`), and the save says so. Showing the page again, or loading it in a visible tab, catches up as away, then marks the player present.
- A save that still says the player is present was not closed cleanly (the browser crashed or was killed): the player counts as away from the last moment it holds until the page opens.
- A computer that sleeps with the page visible often doesn't hide it first. So when more than 5 minutes of real time pass between two updates of a visible page, the player counts as away from the last update until now, and the catch-up plays that gap out as away. Only real time counts (the debug clock's speed and skips don't).
- The game plays in one copy at a time (a tab, a window or the installed app), and it is the last one the player opened, came back to or clicked. That copy takes over, from the latest save, even if another one is still in view. A copy that is hidden or closed, or that another one takes over from, marks the player away, saves, then lets go: it simulates and saves nothing more. A hidden copy does all of it at once, since a phone may freeze it at any moment. If it is still in view, it says that the player is now playing elsewhere, and plays again when it is clicked, or once the other is hidden or closed. One exception: a copy that can't save its pet (storage full) doesn't step aside while it is in view, so as not to lose it; the other one then says that the game is open elsewhere, and starts once that copy is hidden or closed. A page opened in the background starts when it is first shown (a new egg too).

### 3.2 Timer rules
- **Unconditional periodic rules** (for example hunger loss) start their timer at birth (the moment the egg hatches).
- **Conditional rules** (for example health loss while hunger is 0) start their timer at the moment the condition becomes true. The timer resets when the condition becomes false.
- A **paused** timer keeps its progress and gains none until it goes on. The old pet's Intelligence loss pauses while the pet sleeps (4.7, `4-passive.md`), and the Health losses H3, H4, H6 and H7 pause under the vitamins' protection (4.1), the Hygiene decay pauses under the perfume (4.4), and the count toward an illness pauses while the pet isn't well enough to catch one (4.10).
- A rule's **first effect** happens one full period after its timer starts.
- When a rule's **rate changes** (for example hunger loss is slower while asleep), progress is kept as a fraction of the period. Each minute adds `1 / period` of progress, and the effect fires each time the progress reaches 1.

### 3.3 Order within each simulated minute
1. Complete any action whose timer has ended.
2. Apply passive **losses** (the meals' delayed Hygiene loss included, 4.4, `4-passive.md`).
3. Apply passive **gains** (the Happiness sleep regen before the Energy one, 4.3, `4-passive.md`).
4. Check states, in this order: illness (the strike, or the count and its roll, 4.10), energy collapse, away bedtime (4.5, `4-passive.md`), auto-wake, random sleep, health death, natural death.

Actions are timed to the exact millisecond, not rounded to minutes (a 5-second coffee takes 5 seconds). The simulation processes minute steps and action events (completions, bath steps) in time order, so an action always completes before the passive rules of the following minute (step 1). An action event that falls exactly on a minute boundary is processed right after that minute's step, the same as a player command at that moment.

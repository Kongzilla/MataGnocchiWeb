# Simulation notes

## State shape (`GameState`, `src/sim/types.ts`)
- `rng` (uint32), `generation`, `petType`, `hair` (one of `HAIR_STYLES`) and `mustache` (the look, 7.3), `phase`: `egg | alive | dead | departed`
- Wall-clock ms: `eggStartedAt`, `bornAt`, `endedAt`, `lastTickAt` (last simulated minute), `lastSeenAt` (for clock-rewind detection)
- `minutesAlive` (age = floor(minutesAlive / 120)), `stats` (8 bar stats 0–5 in 0.5 steps incl. `art`, plus whole-coin `money`), `inBed`, `timers`
- `away`: the player is away (set by `setAway`; belongs to the player, kept across generations)
- `pendingCollapse`, `autoWakeAtMinute`, `naturalDeathAtMinute` (minute indexes, not wall-clock, so a clock rewind can't shift them), `fitnessBonusActive`, `hatchAnimationPending`, `birthdaysCelebrated` (age steps whose cake has played, 0 to 2: the look follows it, 8.5)
- Actions (wall-clock ms, shifted on clock rewind): `action` (`id`, `startedAt`, `endsAt`, `bathSteps`, `laborPayMalus`) or null, `cooldownUntil` (per action id), `cakeBonusAt`, `saladBonusAt`, `walkConsolationAt` (the last failed walk that gave its +0.5 Happiness, or null), `coffeeLog` (completion times of coffees in the last 24 h, pruned when a coffee completes), `cakeLog` (the same for cakes, 12 h), `coffeeRushUntil` (end of the coffee rush, or null), `unpairedBuskAt` (the last free busk not paired yet, or null), `unpairedOvereatAt` (the same for overeating's Fitness), `mealHygieneDue` (when each completed meal's delayed −0.5 Hygiene is due, applied by the minute step whose end reaches it), `workoutCutCooldownEnd` (the end of the workout cooldown a burger has cut, or null; it counts as cut while `cooldownUntil.workout` equals it). Not a time: `workoutCutStored` (a burger's cut waits for the next workout, 5.3), `queue` (what waits, the next one first: action ids and `'bed'`, 5.1)
- A clock rewind (`advanceTo`, `shiftWallClock`) moves back every field of `WALL_CLOCK_FIELDS` (`types.ts`: the top-level times, nullable times and lists of times), plus `action`, `cooldownUntil` and `lastSeenAt`. A test in `actions-general.test.ts` lists every `GameState` field as a time, special or not a time, so a new field must be classified there.
- Intelligence and happiness lifespan bonuses are derived from the stats (the Intelligence one is active only while Intelligence is 5: it can drop through the Happiness overdraft). Only the fitness bonus needs a stored flag (on at Fitness 5, off below 4).

## Timers
- Progress is an integer in 1/151200ths of a period (`TIMER_UNITS`, a common multiple of all periods). Each minute adds `151200 / period`, the effect fires at 151200. Any new period must divide 151200 (tested). Changing `TIMER_UNITS` means a save migration that rescales stored progress.
- Unconditional timers (hunger, hygiene, fitness and happiness decay) start at 0 at birth. Conditional timers are `null` while their condition is false and start at 0 when it becomes true, with no gain that same minute, so the first effect lands one full period later.
- A paused timer (`isPaused`: only `intelligenceDecay`, asleep) keeps its progress and gains none.
- A rate change on the same timer keeps the fractional progress (e.g. hunger awake 45 min ↔ asleep 90 min).
- `syncConditionalTimers` runs after every tick, every command and every action event, so timers start and reset at the moment a condition changes.

## Actions
- Timed to the millisecond. `advanceTo` interleaves minute ticks and action events (bath steps, completions) in time order. On an exact tie the tick runs first, then the action event (same as a command at that moment), so anything the action starts or resets counts from the next minute.
- `actionStatus(s, now, id)` is the read-only menu state: `available`, `unavailable` (not alive, busy, asleep), `cooldown` (greyed, `readyAt`), `unaffordable` (greyed with its price, `cost`; `startAction` answers `not-enough-money` without a head shake), `refused` (head shake). Order: alive, busy, asleep, cooldown, money, refusal.
- **The queue** (5.1, `queue.ts`): `queueSlots(s)` is 0 before the adult cake, then 1, or 2 from Intelligence 4. While `joinsQueue(s)` (slots, and busy, in bed or something waiting), `actionStatus` answers for the queue: `already-queued` or `cooldown` (too soon at its turn, `turnOutlook`), money (unless a job comes first), `queue-full`, else `available`; the refusals aren't checked. `startAction` then pushes the id (`actionQueued`). `bedStatus` and `goToBed` do the same for the bed. `clearQueue` runs in `enterBed` (unless the player chose to sleep) and in both deaths, `trimQueue` after every minute, action end and debug change.
- Refusals in `CommandResult` carry `headShake` (`isHeadShake(reason)`).
- Completion order: effects, cooldown, then collapse check, health-death check, fitness bonus, timer sync. Cancel runs the same checks without effects.
- Happiness gains go through `gainHappiness(s, amount, source)`, which applies the type cap from `happinessCap(type, source)`: depressive 3 (exempt: `therapy`, `walk`, `depressiveRoll`), hyperphagic 4 (exempt: `therapy`, `hungerOverflow`). Every cost uses `changeStat`, so Hunger and Energy decreases overflow (Hunger → Energy → Health).
- Activities (`isActivity`): reading, video games, workout, arts, walk. They get the nerd's +5 min, the depressive and nerd extra rolls (`activityTypeRoll`), and the Hygiene-0 refusal. Work is not an activity.
- Random rolls (video games, arts, walk, busking, then the type's activity roll) happen at completion with the seeded RNG, and are always drawn (even at Art 5). A value the action needs from its start (`laborPayMalus`) is stored on `action`.
- Food items have a `drink` flag (coffee, water): no Hygiene cost, allowed at Hunger 5.
- Tests for actions: `tests/sim/actions-*.test.ts`, `pet-types-actions.test.ts`, `overflow.test.ts`. Helpers `pet`, `begin`, `perform`, `completedChanges`, `performWithRoll`.

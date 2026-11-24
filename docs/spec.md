# MataGnocchi — Game Specification

A small browser-based virtual pet game inspired by Tamagotchi. The name combines "Tamagotchi", "gnocchi" (the Italian pasta) and "Mata ne!" (Japanese for "see you later").

The player raises one pet at a time, a **MataGnocchi**: a cute gnocchi with small eyes, hands and feet. It moves around on its own with idle animations, has stats that change over time, and reacts to the player's actions. Time keeps passing while the game is closed.

---

## 1. Platform and technology

| Item | Decision |
|---|---|
| Platform | Desktop browser first, mobile browser later (installable PWA in the last milestone) |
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
- A **debug mode** (development builds only) provides a time multiplier (for example 1 real minute = 1 game hour), a "skip time" button, a way to set stats, force a pet type and set the pet's look, and a log of events and stat changes. It is a collapsible panel under the game, working on the same game as the UI. It exists in development and in Netlify branch deploys and deploy previews, never in the production site, which uses the real clock.

---

## 2. Stats

All stats except Age and Money range from **0 to 5 in steps of 0.5** and are clamped to that range. They are displayed as a bar of 5 segments, where a value of x.5 shows a half-filled segment. A bar also shows its stat's cap, if any (9.2).

| Stat | Start value | Icon | Notes |
|---|---|---|---|
| Health | 2 | Green cross | Reaching 0 kills the pet |
| Hunger | 2 | Burger | Higher is better (5 = full stomach) |
| Happiness | 2 (anorexic: 3) | Blue heart | |
| Hygiene | 2 | Soap bubble *(proposed)* | |
| Energy | 5 | Lightning bolt *(proposed)* | Capped by Happiness: at most 3 at Happiness 0, 5 from Happiness 2 (4.5) |
| Fitness | 0 | Dumbbell *(proposed)* | |
| Intelligence | 0 | Book *(proposed)* | Decreases only through the Happiness overdraft (4.3) |
| Art | 0 | Paint palette *(proposed)* | Can never decrease |
| Age | 0 years | Shown as a number | Not a bar |
| Money | 5 coins | Coin | Whole coins, no maximum |

---

## 3. Time and simulation

### 3.1 Clock
- Game time is real time. The simulation advances in **1-minute steps**.
- Live play computes elapsed time from `Date.now()` differences, never by counting timer callbacks. That keeps it correct when the browser throttles a background tab.
- On load, the game simulates every minute from the last saved simulation time up to now, so the result is identical to having kept the game open.
- If the device clock moved backward (now is earlier than the last saved time), nothing is simulated and the saved time is updated to now. Every saved timestamp (egg start, birth, last simulated minute, the running action, cooldowns, food bonuses, coffees, the coffee rush, cakes, the last unpaired busk) moves back by the same amount, so the partial minute, the action's remaining time and the cooldowns stay as they were.
- The game saves after every state change, on `visibilitychange` and `pagehide`, and every 30 seconds.

### 3.2 Timer rules
- **Unconditional periodic rules** (for example hunger loss) start their timer at birth (the moment the egg hatches).
- **Conditional rules** (for example health loss while hunger is 0) start their timer at the moment the condition becomes true. The timer resets when the condition becomes false.
- A rule's **first effect** happens one full period after its timer starts.
- When a rule's **rate changes** (for example hunger loss is slower while asleep), progress is kept as a fraction of the period. Each minute adds `1 / period` of progress, and the effect fires each time the progress reaches 1.

### 3.3 Order within each simulated minute
1. Complete any action whose timer has ended.
2. Apply passive **losses**.
3. Apply passive **gains**.
4. Check states, in this order: energy collapse, auto-wake, random sleep, health death, natural death.

Actions are timed to the exact millisecond, not rounded to minutes (a 5-second coffee takes 5 seconds). The simulation processes minute steps and action events (completions, bath steps) in time order, so an action always completes before the passive rules of the following minute (step 1). An action event that falls exactly on a minute boundary is processed right after that minute's step, the same as a player command at that moment.

---

## 4. Passive rules

"Awake" means not sleeping in bed and not in a power nap.

### 4.0 Overflow
- Any decrease that would take **Hunger** below 0 sets Hunger to 0, and the remainder is subtracted from **Energy**.
- Any decrease that would take **Energy** below 0 sets Energy to 0, and the remainder is subtracted from **Health**.
- This applies to every decrease from an action (food, activities, work) and to the other costs that go through Hunger or Energy, **except the passive Hunger and Energy decays**, which just stop at 0: no passive rule takes Energy or Health through an empty stat. For example, a workout (−1 Hunger) at Hunger 0.5 sets Hunger to 0 and costs 0.5 more Energy.
- Energy reaching 0 (from an action or the passive decay) still triggers the collapse (H5). Any overflow into Health is applied in addition to it.
- Other stats just stop at 0. For example, a meal at Hygiene 0 leaves Hygiene at 0 and costs nothing else. Setting a stat with the debug tools doesn't overflow.

### 4.1 Health
| Rule | Condition | Effect | Period |
|---|---|---|---|
| H1 Regen | Hunger ≥ 2.5 AND Happiness ≥ 0.5 AND Energy ≥ 2 | +0.5 | 60 min |
| H1b Slow regen | Hunger ≥ 2.5 AND Happiness ≥ 0.5 AND Energy < 2 | +0.5 | 2 h |
| H2 Full regen | Hunger = 5 AND Happiness ≥ 2 AND Energy ≥ 2 (replaces H1) | +1 | 60 min |
| H3 Starving | Hunger = 0 | −0.5 | 4 h |
| H4 Filthy | Hygiene = 0 | −0.5 | 12 h |
| H5 Exhausted | Energy goes from above 0 to 0 | −1 | Once, at the moment it reaches 0 |
| H6 Miserable | Happiness = 0 | −0.5 | 9 h |

Health rules apply both awake and asleep. Below Hunger 2.5 or at Happiness 0 there is no passive regen (only the salad and the doctor heal); at Hunger 5 and Happiness 0.5 to 1.5 it is H1. Below Energy 2 the pet still heals, at half H1's pace (H1b, whatever the Hunger above 2.5 and the Happiness above 0), so a pet asleep in bed at low Energy heals slowly until the sleep regen brings it back to 2. Like any conditional rule, the regen timer resets when its conditions stop holding (3.2). H1, H1b and H2 share one timer: switching between them (Energy crossing 2, Hunger reaching or leaving 5) is a rate change that keeps the progress, and the amount is the one that applies when it fires. Overflow damage (4.0) from actions stacks on top of H3, H5 and H6. When Health reaches 0, the pet dies (see 8.4).

### 4.2 Hunger
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay (awake) | Awake | −0.5 | 45 min |
| Decay (asleep) | Asleep | −0.5 | 90 min |
| Decay (hyperphagic) | Hyperphagic type, awake, Happiness < 3 | −0.5 | 36 min (replaces the awake rate) |

- At Hunger 5, the pet refuses all meals. Drinks (coffee, water) are still allowed, and Hunger stays at 5.
- At Hunger 0, the hunger decay has no effect (it doesn't overflow into Energy). Hunger 0 has three effects instead, for every type:
  - **Energy:** the awake energy decay is 15 min faster (75 → 60 min, 90 → 75 at Fitness 5, 4.5).
  - **Health:** H3 costs 0.5 Health every 4 h, awake or asleep (4.1).
  - **Happiness:** the happiness decay is 2 h faster awake (6 → 4 h) and 1 h faster asleep (6 → 5 h, 4.3).
- **The maximum:** Hunger can't go above 5, or for the anorexic type above its cap: its Happiness, but never below 2 (Happiness 0 to 2 → 2, 3 → 3, 5 → 5).
- **The anorexic cap is a hard cap,** like the Energy cap (4.5): no meal or drink takes Hunger above it, and the excess is lost. When Happiness drops (the decay, ketchup, any cause), Hunger above the new cap is cut down to it at that moment, and lost; Hunger at or below it is untouched, and nothing comes back when Happiness rises. The cap is at least 2, so the cut never empties Hunger.
- **Overeating:** if a meal would push Hunger at least 1 point above a maximum of 5, Fitness drops by 0.5 (every type, hyperphagic included, and the anorexic type at Happiness 5, when its cap is 5). Hunger is then clamped to the maximum. While the anorexic cap is below 5, a meal that overshoots it is just cut to the cap, at no Fitness cost.
- For a meal, the anorexic maximum is its cap **before** the meal's own effects (a cake's +0.5 Happiness doesn't raise it). The hard cap still applies afterwards: ketchup's −1 Happiness, and the overflow loss below, cut Hunger to the new cap.
- **Hunger overflow (types):** when a **meal** would push Hunger above the maximum by any amount (more than 0), the hyperphagic type gains +0.5 Happiness (exempt from its Happiness cap), and the anorexic type loses 0.5 Happiness. Drinks never trigger it. This is applied after the meal's own effects (so a cake's capped +0.5 comes first), and it is measured against the maximum from before the meal. Then the anorexic hard cap applies to the result. The Fitness penalty above is separate (at least 1 point over a maximum of 5).

### 4.3 Happiness
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay | Always (awake and asleep, whatever the Fitness) | −0.5 | 6 h, from birth, shorter at Hunger 0 and when dirty (below) |
| Random sleep | Happiness < 1 and awake | 10% chance to fall asleep in bed (no roll if busy with an action when it fires) | Every 60 min |

- Happiness ≤ 1: the pet refuses food (5.2), unless Hunger < 1: a starving pet eats whatever its Happiness.
- Happiness < 2: sleep energy regen is slower (see 4.5), and Energy is capped below 5 (4.5): a Happiness drop cuts the Energy above the new cap.
- **Decay period:** Hunger 0 takes 2 h off the 6 h period awake and 1 h asleep. Hygiene < 2 (1.5 and below) takes 1 h off awake, and doesn't matter asleep. The cuts add up:

| | Normal | Hunger 0 | Hygiene < 2 | Hunger 0 and Hygiene < 2 |
|---|---|---|---|---|
| Awake | 6 h | 4 h | 5 h | 3 h |
| Asleep (bed or power nap) | 6 h | 5 h | 6 h | 5 h |

- It is one timer: a change of period (Hunger reaching 0, Hygiene dropping below 2, falling asleep or waking up) is a rate change that keeps the progress (3.2).
- Happiness 0: H6 costs 0.5 Health every 9 h, awake or asleep (4.1).
- **Overdraft:** when an action's Happiness cost would take Happiness strictly below 0, the action also costs 0.5 Intelligence, flat (not the remainder), at most once per action, applied with the action's effects at completion. At Happiness 0.5, a −0.5 cost that lands on 0 doesn't count; at Happiness 0, any cost does. Intelligence stops at 0.
  - Actions only (food, activities, work): ketchup (−1), the nerd's bad walk (−0.5, which in practice can't overdraw: the walk always succeeds at Happiness 0, and at 0.5 the loss lands on 0), the artistic type's desk job and manual labor (−1), the nerd's manual labor (−0.5). Not the tired wake (4.5) nor any passive decay.
  - The anorexic type's food is exempt (ketchup and its own hunger-overflow loss), not its activities or work.
  - The desk job's pay is computed before its costs, so it uses the Intelligence from before the loss.
- **Type caps (6):** the depressive type's Happiness gains are capped at 3, the hyperphagic type's at 4. A gain that would cross the cap is clamped to it, and a gain while at or above the cap has no effect. Losses are not affected. Each type has its own cap-exempt sources (see 6).

### 4.4 Hygiene
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay | Always (awake and asleep) | −0.5 | 90 min |

- Eating a meal costs −0.5 Hygiene. Drinks (coffee, water) don't count as meals.
- Working out costs −2 Hygiene.
- Hygiene doesn't overflow (4.0): at Hygiene 0, its decay and meal costs have no effect. The only Hygiene-0 damage is H4 (−0.5 Health every 12 h, awake or asleep).
- Hygiene < 2 (1.5 and below), awake: the happiness decay is 1 h faster (6 → 5 h, 4.3).
- **Too dirty:** at Hygiene 0, the pet refuses all activities (5.6) and work (5.8) with a head shake. Exception: the artistic type can still do arts and busking. Food, sleeping, bathing and healing stay available. An action already running when Hygiene reaches 0 completes normally.

### 4.5 Energy
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay | Awake, Fitness < 5 | −0.5 | 75 min, 15 min less at Hunger 0 and in a coffee rush (below) |
| Decay (very fit) | Awake, Fitness = 5 | −0.5 | 90 min, 15 min less at Hunger 0 and in a coffee rush |
| Sleep regen | Asleep, Happiness ≥ 2 | +0.5 | 60 min |
| Sleep regen (sad) | Asleep, Happiness < 2 | +0.5 | 90 min |

- Energy does not decay while asleep.
- At Hunger 0, the decay period is 15 min shorter (4.2).
- **Coffee rush:** for 6 h after too much coffee (the 4th or later coffee within 24 h, 5.3), the decay period is 15 min shorter. Each further coffee in that window restarts the full 6 h from its own completion. A minute ending exactly 6 h after the coffee is no longer faster.
- The two add up: 75 → 60 → 45 min (Fitness 5: 90 → 75 → 60). Each change (Hunger reaching 0 or going above 0, a rush starting or ending) is a rate change that keeps the progress (3.2).
- **Collapse:** when Energy goes from above 0 to 0, the pet loses 1 Health (H5) and falls asleep in bed. If it's busy with an action, the action completes first, then it collapses at that same moment (or right after the action is cancelled). Energy that is already 0 doesn't collapse again: further action costs overflow into Health (4.0), and the passive Energy decay has no effect.
- **Energy cap:** the most Energy the pet can have depends on its Happiness:

| Happiness | 0 | 0.5 | 1 | 1.5 | 2 or more |
|---|---|---|---|---|---|
| Most Energy | 3 | 3.5 | 4 | 4.5 | 5 |

  - It is a hard maximum, not a cost: no gain goes above it (sleep regen, the power nap, coffee), and the excess is lost.
  - When Happiness drops (for any reason), Energy above the new cap is cut down to it at that moment, and lost. Energy at or below the cap is untouched. When Happiness rises, the cap rises, but nothing comes back.
  - The cap is at least 3, so the cut never empties Energy: no collapse, no overflow. The debug tools respect it too.
  - Every other rule sees the capped Energy. For example, at Happiness 0 (cap 3) the player can't put the pet to bed (Energy < 3), the walk's Energy ≥ 4 bonus is out of reach at Happiness 0.5 or less, and a power nap at Happiness 0.5 gains at most what the cap allows.
- **Going to bed** (by the player) is only allowed when Energy < 3, or Energy < 1 during a coffee rush (the power nap too, 5.4). Collapse and random sleep put the pet in bed at any Energy.
- **Waking up** (by the player) is only allowed when Energy ≥ 0.5 (not at Energy 0).
- **Waking a tired pet:** when the player wakes the pet from bed, or cancels a power nap, with Energy ≤ 2, it loses 0.5 Happiness. Auto-wake and a power nap that completes don't count.
- **Auto-wake:** while sleeping in bed with Energy at its cap (5 from Happiness 2), the pet wakes up after a random delay of 30–120 minutes, counted from the moment Energy reached the cap. A cap dropping onto the Energy (Happiness decaying) counts as reached; Energy falling below the cap again (Happiness rising) restarts the wait. Auto-wake is not limited by the waking rule.

### 4.6 Fitness
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay | No exercise completed in the period | −0.5 | 24 h, counted from the last completed exercise (or from birth) |

- Fitness only increases through workouts (+0.5, at most once per 6 h by the workout cooldown).
- Exercise = a completed workout or manual labor. Manual labor gives no Fitness, but resets the decay timer. A walk is not exercise.
- A workout gives no Fitness if Hunger < 2 **at the start** of the workout. It still counts as exercise for the decay timer.
- Fitness ≥ 4: the "fit" visual shows, the pet has no cane, and manual labor costs less energy.
- Fitness = 5: energy decays every 90 minutes instead of 75.

### 4.7 Intelligence and Art
- Intelligence is increased by reading and, for the nerd type, a 10% roll after every completed activity (6). It decreases only through the Happiness overdraft (4.3). The desk job's pay (5.8) and the inheritance (8.4) read it as it is at that moment.
- Art never decreases. Increased only by arts (a random roll, see 5.6). It raises the busking pay (5.8).

### 4.8 Age and lifespan
- Age increases by 1 year every 120 minutes after birth, awake or asleep. Base lifespan is 60 years (5 real days).
- Lifespan bonuses:

| Bonus | Activation | Duration |
|---|---|---|
| +12 years | Intelligence = 5 | Active while Intelligence = 5 (it can drop through the Happiness overdraft, 4.3) |
| +12 years | Fitness reaches 5 | Active while Fitness ≥ 4. Once lost, Fitness must reach 5 again to reactivate it |
| +12 years | Happiness ≥ 4 | Active while Happiness ≥ 4 |

- Maximum possible lifespan: 96 years (8 days).
- When Age ≥ current lifespan, a natural death is scheduled at a random moment within the next 24 hours. If a bonus brings the lifespan back above the Age before that moment, the scheduled death is cancelled.

### 4.9 Money
- Whole coins. Earned through work (desk job, manual labor, busking), spent on food and healing.

---

## 5. Actions

### 5.1 General rules
- The pet does one action at a time. While busy, the actions menu is unavailable and a **Cancel** button is shown.
- Every action plays its own animation.
- **Costs and effects apply when the action completes,** unless stated otherwise. Cancelling gives no effect and charges nothing.
- A cooldown starts when an action **completes**. A cancelled action doesn't start its cooldown.
- Closing the game doesn't interrupt an action. It completes during the offline simulation.
- While asleep (bed or power nap), no actions are available except **Wake up** (bed only).
- An action that drains Energy to 0 still completes, then the pet collapses (see 4.5).
- Negative effects can push a stat to 0, which then triggers that stat's 0 rules.
- Refusal conditions (and money) are checked when the action starts. Money is charged when it completes.
- If the pet dies (Health 0 or the natural death moment) during an action, the action is interrupted: no effect, no cost, no cooldown. A bath keeps the Hygiene already earned.

### 5.2 Unavailable actions
| Reason | Behavior |
|---|---|
| Cooldown | Button greyed out, with a countdown to when it becomes available |
| Not enough money | Button greyed out, with its price and no countdown. Selecting it does nothing (no head shake) |
| Any other reason (full, refused, not allowed by type) | Button still selectable. Selecting it plays a short "no" head shake with no other effect |

**Food is refused when:** Hunger = 5 (meals only: drinks are allowed), OR (Happiness ≤ 1 AND Hunger ≥ 1), OR (anorexic) Hunger ≥ its cap (its Happiness, never below 2, 4.2).

**Other refusals (head shake):** power nap at Energy ≥ 4 (≥ 1 during a coffee rush, 4.5), doctor at Health 5, therapy at Happiness 5, video games for the artistic type, reading, video games and arts for the active type at Energy > 3 ("too energetic"), activities and work at Hygiene 0 (artistic: except arts and busking, see 4.4), going to bed at Energy ≥ 3 (≥ 1 during a coffee rush), waking up (or cancelling a power nap) at Energy 0.

A cooldown is checked first, then the money, then these refusals: a button on cooldown is greyed out even if the action would also be refused, and so is a button the pet can't afford (a burger at Hunger 5 with no money is greyed out, not a head shake). Type refusals are checked before the Hygiene-0 refusal.

### 5.3 Feeding
All-or-nothing: cancelling has no effect. Meals cost −0.5 Hygiene. **Drinks** (coffee, water) cost no Hygiene and are allowed at Hunger 5 (Hunger stays clamped at its maximum). They are still refused for the other food reasons.

| Item | Kind | Duration | Cost | Cooldown | Effects |
|---|---|---|---|---|---|
| Burger | Meal | 30 s | 3 | None | +3.5 Hunger |
| Cake | Meal | 10 s | 2 | None | +1.5 Hunger. +0.5 Happiness, at most once per 24 h (the cake itself stays available). The 24 h count starts at the cake that got the bonus, even if Happiness was already at its cap. −0.5 Fitness from the 3rd cake within 12 h (see below) |
| Salad bowl | Meal | 20 s | 1 | None | +2.5 Hunger. +0.5 Health, at most once per 24 h (the salad itself stays available). The 24 h count starts at the salad that got the bonus, even if Health was already 5 |
| Ketchup | Meal | 5 s | Free | None | +1 Hunger, −1 Happiness (below 0, also −0.5 Intelligence, 4.3; not for the anorexic type) |
| Coffee | Drink | 5 s | 5 | None | +0.5 Hunger, +1 Energy. From the 4th coffee within 24 h, a 6 h coffee rush; from the 5th, −0.5 Health (see below) |
| Water | Drink | 5 s | Free | 4 h | +0.5 Hunger |

**Too much coffee:** the coffees completed in the previous 24 h are counted when a coffee completes (the window is rolling: a coffee exactly 24 h old no longer counts, and every completed coffee counts in it, the costly ones too; a cancelled coffee doesn't).
- With 3 or more (this coffee is at least the 4th), it starts a **coffee rush**: for 6 h from this completion, the awake energy decay is 15 min faster (4.5), and the player can put the pet to bed or start a power nap only at Energy < 1 (5.4), and its open eyes are 1 px taller (7.2). A later coffee in the rush restarts the 6 h.
- With 4 or more (at least the 5th), it also costs 0.5 Health. The Health loss can kill the pet (8.3).
- Coffee is never refused for this.

**Cake overindulgence:** a cake completed when 2 or more cakes were already completed in the previous 12 h also costs 0.5 Fitness. The window is rolling (a cake exactly 12 h old no longer counts), and the cakes that cost Fitness count in it too. A cancelled cake doesn't count. It stacks with the overeating penalty (4.2), and cake is never refused for it.

**What they look like** (front view, no table; the food never covers the eyes or the mouth):
- **Meals** (burger, cake, salad): the food is held in both hands. Every 2 s the pet raises it to just under its mouth and takes a bite with its mouth wide open (a chomp, flat on top), then lowers it and chews (its body bobs once). The food shrinks at a few bites (whole, then three eaten stages), and the last bite finishes it. For the last 2 s the hands are free and a few crumbs fall. The salad is a bowl in the left hand and a fork in the right, which brings a leaf up to the mouth. The cane is put aside while the hands are busy.
- **Coffee:** a white mug held by its handle in the left hand, at the side, steam rising from it. The pet raises it under its mouth for two sips. The right hand keeps the cane.
- **Water:** a glass held in both hands, raised for two sips, the water level dropping at each one.
- **Ketchup:** the pet holds the red bottle upside down over its head with both hands, its arms in front of the haircut and every accessory, and squeezes it twice into its open mouth with its eyes screwed shut ("> <"), then shivers.

### 5.4 Sleeping
| Action | Duration | Cooldown | Rules |
|---|---|---|---|
| Sleep in bed | None (until woken or auto-wake) | None | Only if Energy < 3 (< 1 during a coffee rush, 5.3). The pet lies in a small bed with "Zzz" above it, and a small moon shows in the top corner of the screen. The button becomes **Wake up**, which follows the wake rules in 4.5 (including the Happiness cost at Energy ≤ 2) |
| Power nap | 15 min | 3 h | Refused if Energy ≥ 4 (≥ 1 during a coffee rush, 5.3). +1 Energy at the end. Counts as asleep for passive rules. Cancelling follows the wake rules in 4.5 (including the Happiness cost at Energy ≤ 2) and gives no effect |

**What they look like** (eyes closed, statuses and traits showing, the cane put aside):
- **In bed:** a wooden bed seen from the side, headboard on the right. The pet lies on its side (7.1), head on a plump white pillow (rounded on top, shaded grey along the bottom, sunk a little into the mattress), under a blue blanket that rounds up over its body to a folded white sheet just under its cheeks. It breathes once every 2 s (the blanket rises 1 px), and three z's of growing size appear one by one above its head, then a 1 s pause (4 s loop). A depressed pet's sulk lines stand upright over the top of its head (the hair end, on the right), just touching it, under the z's.
- **Night:** while the pet sleeps in bed, the screen turns to night: a night-blue background, and the whole scene (pet, bed, scenery) is dimmed and tinted blue by a filter. The Health bar and the moon stay at full brightness on top. It switches back as soon as the pet wakes up. The power nap is a daytime nap: no night.
- **Power nap:** the pet sits in a red armchair, front view, hands on the armrests, feet dangling in front of the cushion. Its head nods off: it sinks 1 px, then 2 px, then snaps back up (4 s loop), with only two small z's.

### 5.5 Bathing
**Bath**
- The pet bathes in a boiling metal pot, with a small towel on its forehead.
- +0.5 Hygiene for every full 5 seconds, applied as it goes. Stops automatically after 50 seconds.
- Cancelling keeps the Hygiene already earned.
- Allowed at full Hygiene, but has no effect. No cost, no cooldown.

**Wash hands**
- 3 seconds, +1 Hygiene at the end, 3 h cooldown. All-or-nothing: cancelling has no effect.
- Allowed at full Hygiene, but has no effect (the cooldown still starts). No cost.

**What they look like:**
- **Bath:** a grey pasta pot with big loop handles, on short legs over a small fire. The pet sits in the water up to its chest, eyes closed, hands resting on the rim, a small white towel folded on top of its head, over its hair (the béret is put aside; the glasses and the eyebrow ring stay; the sulking lines stay on top). One 4 s loop for the whole bath: the fire flickers, bubbles pop on the water, steam rises at both ends of the pot. The pot and the fire stay still in the head shake.
- **Wash hands:** a low white washbasin in front of the pet, with a gooseneck tap coming from the right. The hands rub together under the running water, soap bubbles appear, a rinse, then the pet shakes the water off its hands.

### 5.6 Activities
All-or-nothing: cancelling has no effect.

| Activity | Duration | Cooldown | Effects | Animation |
|---|---|---|---|---|
| Reading | 12 min | 4 h | +0.5 Intelligence, +0.5 Happiness | Reads in the armchair, turning a page every 2 s, a thought bubble showing what the book is about |
| Video games | 6 min | 1.5 h | One roll at completion: 40% +1 Happiness, 60% +0.5 (nerd: see 6). The type caps apply | Sits in a gaming chair with a controller, in front of a slowly flashing screen |
| Working out | 10 min | 6 h | +0.5 Fitness (see 4.6), −0.5 Energy, −1 Hunger, −2 Hygiene. Resets the fitness decay timer | Loops between pull-ups, bench press and treadmill |
| Arts | 8 min | 2 h | A 40% chance of +0.5 Art (one roll at completion). No costs (no Energy), no Happiness, no Intelligence, no coins (except the type rolls of 6) | Loops between playing the guitar and painting |
| Go for a walk | 3 min | 1 h | A chance of +0.5 Happiness (one roll at completion, see below). No costs, no Fitness, not exercise (4.6) | The gnocchi is seen from the side, walking in a park. Trees, flowers, rocks and benches scroll past in both the background and the foreground |

**Happiness changes how long an activity takes** (not work, and never the cooldowns). It is measured when the activity starts, and applied after the type durations (6: the nerd's +5 min, the active type's 3-min workout, the artistic type's 15-min arts): at Happiness ≥ 4 the duration is × 0.75, rounded down to a whole minute; at Happiness < 2 it is × 1.3, rounded up. In minutes:

| Activity | Happiness < 2 | Happiness 2 to 3.5 | Happiness ≥ 4 | Nerd, < 2 | Nerd, 2 to 3.5 | Nerd, ≥ 4 |
|---|---|---|---|---|---|---|
| Reading | 16 | 12 | 9 | 23 | 17 | 12 |
| Video games | 8 | 6 | 4 | 15 | 11 | 8 |
| Working out | 13 (active: 4) | 10 (active: 3) | 7 (active: 2) | 20 | 15 | 11 |
| Arts | 11 (artistic: 20) | 8 (artistic: 15) | 6 (artistic: 11) | 17 | 13 | 9 |
| Go for a walk | 4 | 3 | 2 | 11 | 8 | 6 |

**Walk chance:** 20%, plus 10% for each of Hunger, Energy, Happiness and Hygiene that is ≥ 4, plus a bonus when Happiness is low: +80% at Happiness 0, +50% at 0.5, +20% at 1, +10% at 1.5 (none from 2). All measured at completion, before the walk's own effect. The chance can exceed 100%, and then the walk always succeeds.

Random rolls use the seeded RNG. A roll is always made, even when it can't change anything (for example Art already 5). An action's own roll (video games, arts, walk) is drawn first, then the type's extra activity roll (depressive or nerd, see 6).

**What they look like** (nothing covers the eyes or the mouth; furniture stays still in the head shake):
- **Reading** (24 s loop): the pet sits in the power nap's red armchair (5.4), raised like in the nap, an open book on its lap, lying flat, wider than the body, held by its outer edges, the hands over it. The book is slim: one row of pages at the edges, three near the spine, a grey crease in the middle, a blue cover. Every 2 s a page turns: it peels up at the right edge, arches over the spine to the right, then to the left, then a rest. The page is 2 px thick, white with a grey underside, no outline, and never rises above the mouth. The pet blinks every 8 s. Every 6 s a thought rises from the head, up and to the right: a dot, a second dot, then a thought bubble (a white ellipse with an outline, like therapy's) showing what the book is about for 4 s, then the bubble pops (short strokes bursting out) and a pause. The thought never touches the pet, its hair or its accessories, and stays clear of the bars and the busy clock. No reading glasses (the nerd keeps its own). The cane is put aside. The four topics, in order:
  - **Science:** E=mc² in blue ink beside a round flask of green liquid; a bubble rises from its neck every other frame.
  - **Science fiction:** a white spaceship with red fins flying through black space toward the right, a flickering flame behind it, stars twinkling in turn, an orange ringed planet, a soft blue glow at the bottom (dithered).
  - **Love story:** a couple dancing the tango, cheek to cheek, their joined hands held out: her in a red dress, him in a black suit. Her back leg stretches out on the floor, then kicks up behind her. Beside them, a heart cracks, breaks in two, cracks again as it mends, and is whole again with two yellow sparkles.
  - **Fairy tale:** a knight in silver armor and a blue surcoat with a gold belt, a red plume, his lance raised with a red pennant, gallops a bay horse (black mane, tail and lower legs; a blue saddle cloth with a gold trim) toward a castle on a green hill; the castle's flag flaps.
- **Video games:** the pet sits in a black racing chair with red stripes (the headrest above its head, a star base on wheels), a controller seen from above in both hands, grips toward it, a button lit every other frame. A flat TV on a low wooden cabinet stands at the right, its right side nearer and taller. The screen changes color every 1 s (blue, green, purple, light blue) with a little game on it, and a dotted patch of the same light sits on the floor. The pet leans 1 px left once and blinks once per 4 s loop.
- **Working out** (12 s loop, 4 s each):
  - **Pull-ups** (front view): a bar on two posts, in front of the pet and of everything on it, the sulk lines included. The pet hangs, pulls up halfway, then gets its chin over the bar, where only its screwed-shut eyes show; its mouth is behind the bar. The hands stay on the same spot of the bar and the pet goes straight up.
  - **Bench press** (side view, lying on its back, head on the left): on a red padded bench, pushing a barbell seen end-on (a plate in its hand) up and down. A depressed pet's sulk lines stand upright over the top of its head (on the left), just touching it.
  - **Treadmill** (side view): the walk cycle on a dark belt whose marks move, a console in front. The cane shows, since the hand is free.
- **Arts** (12 s loop, 6 s each):
  - **Guitar:** an orange acoustic guitar across the body, neck to the left. The fretting arm comes from under the neck with the hand over it; the strumming forearm crosses the guitar to the sound hole, moving 2 px. Two music notes rise on the right, the pet sings (its mouth opens every other second) and blinks.
  - **The music by Art:** below Art 3 the notes are small and black. From Art 3, one note of the two on each side is pink or gold instead (a different one at each rise), and the other stays black: a bit bigger, with no black outline, drawn in 2-px strokes of the color with a darker side (purple on the pink, orange on the gold) and a white glint on the heads. At Art 5, three butterflies flutter around too (orange, light blue, pink), on small loops above the notes and on both sides of the head, beating their wings every other frame; they don't move with the head shake. The same goes for busking (5.8).
  - **Painting:** an easel at the right, a palette over the left hand, a brush in the right one dabbing at the canvas, its tip in the color being painted. The blank canvas fills in every 1.5 s: sky and grass, the sun, a flower.
  - **The painting by Art:** the canvas grows with the pet's Art, its left edge always at the brush's tip, clear of the pet, and fills in at the same pace. From Art 3, a wide landscape on a bigger easel: the sky and snowy mountains, then green hills, a lake and a tree, then the sun, a red-roofed house and flowers (the brush blue, green, then red). At Art 5, a tall 30×44 portrait canvas with Leonardo da Vinci's Mona Lisa, turned slightly to the left, lit from the upper left, its in-between tones dithered (checkers of two palette colors; the one sprite allowed more than one shade per material, 7.1); its easel comes in two pieces, the canvas and the stand, since a prop is at most 48 px tall (7.1). It fills in as a hazy landscape (crags, a lake, a winding road, a bridge), then her dark hair (a high hairline, falling straight down to the shoulders, right against the neck), dark dress (a deep U neckline with a gold trim) and golden sleeves (the forearms crossing low to the hands) around a blank face, neck and hands, then her face (heavy-lidded eyes looking at us, the nose's shadow, the smile), neck and chest, and her folded hands, the right one on top (the brush blue, dark brown, then beige).
- **Walk:** side view (7.1), the pet centered on the screen, walking right: 4 steps every 2 s, the body bobbing 1 px on the first and third step, a blink every 4 s. The cane goes along in the near hand. The park scrolls past: a still ground (lawn, a beige path the pet walks on, lawn in front), trees, bushes, a bench and a lamp post behind it at 4 px per frame, and flowers, rocks and grass tufts on the near lawn at 8 px per frame, below its feet (never over the pet). Both scrolling layers repeat every 320 px.

### 5.7 Healing
All-or-nothing: cancelling has no effect.

| Action | Duration | Cost | Cooldown | Effects |
|---|---|---|---|---|
| Doctor | 13 min | 4 | 4 h | +1.5 Health. Refused at Health 5 |
| Therapy | 8 min | 6 | 9 h | +1.5 Happiness (depressive: +2). Exempt from the depressive and hyperphagic Happiness caps (6). Refused at Happiness 5 |

**What they look like** (nothing covers the eyes or the mouth; the furniture and the other characters stay still in the head shake; the cane is put aside):
- **Doctor** (8 s loop): the pet sits on the edge of a blue exam table with a paper sheet, its feet dangling in front of the pad, its hands resting on the table. An eye chart hangs on the wall. The doctor is a ravioli (a square of pasta with a crimped edge) with a head mirror on a grey band, a white coat with lapels and a pen in its pocket, and light-blue gloves, standing on a wooden step stool just in front of the table's right end. It is another character, never a gnocchi, so it can't give a pet's tint away.
  - **Stethoscope** (4 s): the chest piece on the belly at two spots. At each one the pet breathes in (its body rises 1 px, eyes closed), holds, then breathes out (mouth open). The doctor blinks once.
  - **Reflex hammer** (2 s, twice): raised, a tap just below the right knee, then the right foot kicks out to the side, the hands coming up off the table and the mouth open in surprise.
- **Therapy** (8 s loop): the pet lies on its back on a green chaise longue, turned like in bed (7.1), its head against the rolled end at the right, on three thick, rounded seat pads. The couch is seen a little from above: the seat's top, a tufted back sloping up to the head end, bun feet. The hands rest on the belly. The pet talks for the first 4 s (the mouth opens every other frame, one hand gesturing every other time) and blinks twice. A thought bubble floats above it, its small circles ending above the forehead: a rain cloud with falling drops, the sun peeking out, then the sun shining. The therapist sits at the left in a brown wingback armchair seen from behind: only a grey head with a bun peeks out of the dip in its top, and a forearm in a purple sleeve comes out from behind it, writing on a clipboard (half hidden behind the puffy rolled armrest) that fills with lines. A depressed pet's sulk lines stand upright over the top of its head, as in bed.

### 5.8 Work
All-or-nothing: cancelling has no effect. Each job has its own cooldown.

| Job | Duration | Cooldown | Pay | Effects | Animation |
|---|---|---|---|---|---|
| Desk job | 15 min | 4 h | 2 + floor(Intelligence) coins | −0.5 Energy | Loops between typing on a laptop at a desk, drawing on a whiteboard, and making a coffee at a coffee machine (no effect). No glasses |
| Manual labor | 15 min | 4 h | 1 + floor(Fitness) − malus coins, never below 0 | −1 Energy (−0.5 if Fitness ≥ 4), −1 Hunger. Counts as exercise (4.6) | Wears a hard hat. Loops between mining and using a jackhammer |
| Busking | 10 min | 2 h | 0 to 3 coins, by Art (table below), one roll at completion | −0.5 Energy for every second busk within 12 h (see below) | The pet plays the guitar and sings into a microphone on a mic stand, eyes closed, with music notes flying around it. Behind it are a bench and a bush, and a very small Eiffel Tower in the far background. Passers-by walk past in front |

- Desk job pay uses only Intelligence. Manual labor pay uses only Fitness.
- **Busking Energy comes in pairs:** a busk is free unless it completes less than 12 h after the last free busk that isn't paired yet. Then it costs 0.5 Energy (it overflows and can make the pet collapse, 4.0, 4.5) and pairs with it; otherwise it is free and becomes the unpaired one. So 4 busks within 12 h cost 1 Energy, 3 cost 0.5, and one per 12 h costs nothing. A busk exactly 12 h later counts as free. Cancelled busks don't count.
- **Busking pay:** one roll at completion, against the chances for the pet's Art. The chance of at least one coin is 40% + 5% per 0.5 Art (90% at Art 5).

| Art | 0 coins | 1 coin | 2 coins | 3 coins |
|---|---|---|---|---|
| 0 | 60% | 30% | 10% | 0% |
| 0.5 | 55% | 30% | 15% | 0% |
| 1 | 50% | 25% | 20% | 5% |
| 1.5 | 45% | 25% | 25% | 5% |
| 2 | 40% | 20% | 35% | 5% |
| 2.5 | 35% | 15% | 40% | 10% |
| 3 | 30% | 15% | 45% | 10% |
| 3.5 | 25% | 15% | 45% | 15% |
| 4 | 20% | 15% | 50% | 15% |
| 4.5 | 15% | 15% | 50% | 20% |
| 5 | 10% | 15% | 50% | 25% |

- **Manual labor malus:** −1 coin per full point of Energy below 2, measured when the job starts: Energy 1.5 → no malus, 1 or 0.5 → −1, 0 → −2.

**What they look like** (nothing covers the eyes or the mouth; the furniture, the ground and the passers-by stay still in the head shake):
- **Desk job** (12 s loop, 4 s each). No glasses (the nerd keeps its own).
  - **Typing:** seated behind a wooden desk, the laptop's lid seen from the back just under the mouth, the hands partly behind it, tapping in turn. A mouse with its cable at the left, a potted plant on the desk.
  - **Whiteboard:** a whiteboard on a stand at the right, turned toward the pet (its right edge nearer and taller), covered in a brainstorm: a big blue circle with words, a red triangle, a green box, arrows, scribbled words, a yellow and a pink sticky note. A marker in its right hand, the pet draws a new green circle at the board's edge, a quarter per frame, then an arrow from it, then blinks and looks at it.
  - **Coffee:** a sleek bean-to-cup machine (a clear hopper with a few beans on top, a black body, a silver front with a display, a dual spout, a red start button on its side) on a wooden counter at the left. The left hand reaches up to the button, two streams fill the white mug, it steams, then two sips with the coffee's own mug (5.3).
  - The cane is put aside, except at the coffee machine and once the drawing is done, when the right hand is free.
- **Manual labor** (12 s loop, 6 s each): a yellow hard hat over the hair, front and side versions (the béret and the headband are put aside; the glasses and the eyebrow ring stay). The cane is put aside.
  - **Mining** (side view, facing right): three swings of a pickaxe over dirt ground, at a rocky cliff on the right (faceted grey stone, a dirt cap, dirt pockets, big lumps of coal, gold specks); a mine cart heaped with coal and gold on a short track at the left. The wind-up (the pickaxe behind the head, the arm crossing the back of the body, never the face), overhead (the pickaxe above the hat), then the strike: the pet leans in 1 px and closes its eye, the pickaxe's front spike hits the cliff face, chips fly and a pebble falls. Each strike spreads a crack, and the pile of pebbles at the cliff's foot grows.
  - **Jackhammer** (front view): on a concrete sidewalk beside a road with lane markings, a traffic cone at the left, three cinder blocks and a messy heap of bricks at the right. The body, the arms and the jackhammer shake while the legs stay put; dust puffs at the bit and cracks spread in the slab.
- **Busking** (24 s loop): the guitar and the strumming of arts (5.6), eyes closed all along, the mouth open every other second. A black mic stand at the left, the mic just beside the face at mouth height; notes rise on both sides, some of them pink and gold from Art 3, with butterflies at Art 5, as in arts (5.6). An open guitar-shaped case lies at the right with coins in it: every 6 s a coin flies in and lands with a sparkle. The cane is put aside.
  - **Passers-by:** one at a time walks across the bottom of the screen, seen from behind (no faces), 16 px per frame, a new one every 6 s, in alternating directions: a ravioli, a penne with a red cap, a farfalle, a pasta shell with a béret. They are other pastas, never gnocchis: a normal-colored gnocchi beside a depressive pet would give its paler tint away.
  - **The busking spot** is still (no scrolling, nothing in front): a sandy square, a green bench at the left, a bush at the right, two plane trees, and far behind a row of trees with a very small Eiffel Tower.

---

## 6. Pet types

- The first pet is always **Regular**. Every later pet is drawn at random from all 7 types with equal chance (Regular included).
- The type is decided when the egg appears, and is shown only by a small physical trait (no text label).
- Rules below override the base rules.

| Type | Trait | Rule changes |
|---|---|---|
| Regular | None | None |
| Depressive | Slightly paler | Happiness gains are capped at 3 (4.3), except therapy, walks and the extra activity roll. Therapy gives +2 Happiness. Every completed activity (reading, video games, working out, arts, walk; never work) has an extra 15% roll for +0.5 Happiness, exempt from the cap |
| Anorexic | Slightly hollowed cheeks, never any blush | Starts with Happiness 3. Hunger can't exceed its cap, the Happiness but never below 2 (4.2): a hard cap, so a Happiness drop cuts Hunger down to it. Food is refused when Hunger ≥ the cap. A meal whose Hunger overflows the cap by any amount costs −0.5 Happiness (4.2); overeating costs Fitness only at Happiness 5 (cap 5). Below Happiness 2.5 the cap keeps Hunger under H1's 2.5 (4.1): no passive Health regen. Its food never takes Intelligence through the Happiness overdraft (4.3); its activities and work still can |
| Hyperphagic | One puffed cheek (a slight arc at the end of a longer mouth line) | When awake with Happiness < 3, Hunger decays every 36 min. Happiness gains are capped at 4 (4.3), except therapy and the hunger overflow: a meal pushing Hunger above 5 by any amount gives +0.5 Happiness (4.2) |
| Nerd | Round glasses | Every activity takes 5 min longer (reading 17, video games 11, working out 15, arts 13, walk 8; cooldowns unchanged), before the Happiness pace (5.6). Every completed activity has an extra 10% roll for +0.5 Intelligence. Video games: its own roll gives 10% +1.5 Happiness, 60% +1, 30% +0.5 (instead of 40% +1, 60% +0.5). Walk: the single walk roll r gives +0.5 Happiness if r < p, −0.5 Happiness if p ≤ r < p + 30%, and nothing otherwise (p = the walk chance). Manual labor costs −0.5 Happiness. Both losses can overdraw Happiness and take Intelligence (4.3) |
| Active | White sweatband with a blue stripe across the forehead | Working out takes 3 min, costs no Energy, and gives +0.5 Happiness. Refuses reading, video games and arts while Energy > 3 (head shake). Manual labor costs −0.5 Energy, or none if Fitness ≥ 4 |
| Artistic | Mini black French artist's béret, tilted to the right and slightly to the front, and a small silver ring through its left eyebrow | Arts: 15 min, 1.5 h cooldown, and a single 60% roll that gives both +0.5 Art and +0.5 Happiness (neither if it fails; the Happiness even at Art 5). No coins, no Intelligence. Desk job and manual labor cost −1 Happiness (busking doesn't), which can overdraw Happiness and take Intelligence (4.3). Can't play video games (head shake). Can still do arts and busking at Hygiene 0 (4.4) |

- Extra type rolls are drawn after the action's own roll, and are always drawn, even when they can't change anything (Happiness or Intelligence already 5).

---

## 7. Visuals

### 7.1 Art direction
- A mix of Microsoft Paint and Tamagotchi pixel art: in color, with a simple palette and minimal shading.
- All animations run at **1 frame per 500 ms**.
- The MataGnocchi has a round body shaped like a gnocchi, with short arms and legs drawn as a single black line, and plain white hands and feet with black outlines.
- **All artwork is drawn by Claude in code.** Sprites are small palette-indexed pixel grids stored as TypeScript data and rendered to the canvas at an integer scale with `image-rendering: pixelated`.
- Sprites are **layered** (body, eyes, mouth, cheeks, age traits, type trait, front, status overlays with the sulk lines last, action props), so combinations are composed automatically. The front layer holds what goes over the face and the accessories but under the statuses: arms raised in front of the head (the ketchup bottle) and things worn on it (the bath towel). Action props are split in two: props behind the pet (bed, gaming chair, back of the pot) are drawn first, props in front of it (Zzz, front of the pot, the supermarket's doors) last, over the whole pet, its statuses included. Props belong to each frame of a pose, so they can change from frame to frame (a page turning, steam, music notes). Furniture stands on the ground and doesn't move with the pet; held props (a book, a controller) and the Zzz follow it. A held prop can also be drawn between the body parts, so the hands that hold it go over it (the guitar under the strumming hand, the book under the hands holding its edges).
- A pose can hide single parts it covers or doesn't need (the cane while the right hand is busy, the béret under the bath towel), and can open the mouth (biting, sipping) or screw the eyes shut (the ketchup).
- Long actions can loop between **sub-sequences** (workout: pull-ups, bench press, treadmill), each with its own props. The current one comes from the time elapsed since the action started.
- **Side view** (the walk, the treadmill, the bench press, the farewell): the pet has a side-view body, and every face, trait and status part has a side version. It faces right; to face left, a pose mirrors the whole pet and what it holds (furniture doesn't move), so no part needs a left-facing version. A pose is never mirrored and turned at once. The ridges are only on its back (left); it has one eye, the mouth near the front edge (the smile touches it) and one cheek. Only the near arm shows, a short line with the hand on the belly. The crew cut covers the whole head as from the front, the flower sits on top of the head, the side sweep covers the upper back down to the shoulder and the ponytail hangs behind the head. The cane's handle peeks out in front of the hand and hooks down, the shaft going down from under the hand. The nerd's lens is one row shorter than from the front, so it closes above the mouth.
- **Lying down** (sleeping in bed, the bench press, therapy): the whole pet, face, traits and statuses included, is turned a quarter around its origin, so no part needs a lying version. What it holds and the Zzz follow it but stay upright; furniture doesn't move. The sulk lines stay upright too, at their usual height, centered over the top of the head (the hair end, whichever side it is on) and just touching it (the sad eyebrows turn with the face).
- **Scenery** (park, busking spot, street, supermarket) is not a pet layer and never palette-swapped. It has a background, drawn behind the pet and its props, and an optional foreground drawn in front of them. A scrolling scenery (the park, the street) moves one step per 500 ms frame, from elapsed time; the busking spot and the supermarket are still. A pose can change scenery from frame to frame (the farewell: the street, the supermarket, then home with none). The bars, the moon and the busy clock are always drawn on top.
- A **sprite gallery** page (development only) shows every sprite, layer combination and animation for review. It is never part of the production site (Netlify branch deploys and deploy previews include it).

**Screen and palette**
- The game screen is **160×144** logical pixels, drawn at the largest integer scale that fits.
- Every pet layer is drawn in a **32×32** cell. The pet's origin is the ground point under its feet.
- Props (bed, pot, desk, armchair...) may be bigger than the pet cell, up to **64×48**. Scenery may fill the whole screen.
- One shared palette of 23 flat colors (Paint-like hues, plus the gnocchi's own body, shade and highlight, a dark brown shade for wood, a dark red shade for red, and a beige for paper and light wood). At most one shade and one highlight per material, and black (`#1a1a1a`) outlines. The Mona Lisa (5.6) is the exception: a painting inside the game, modeled with several tones and their dithered mixes. The space scene in the reading thought bubble (5.6) also dithers: a blue glow fading into its black sky. The one exception is the night filter (5.4), which multiplies the scene by a single blue, so its pixels fall between palette colors.
- Color variants are palette swaps, not new sprites: the depressive type's "slightly paler" look swaps the body colors for paler ones. Props, scenery, the egg, the hatching pop, the grave and the ghost never use the gnocchi body colors, so the swap can't give the type away.

**The base gnocchi**
- A pasta-yellow pillow shape (22×18 px) with a black outline, a small highlight spot at the top left, and a darker shade line along the bottom.
- **Ridges:** three on each side, each a 1-px notch in the outline with a short groove and a highlight line under it, hinting at the ridges running across its back. None on the front, so the face stays clear.
- Face: two small black eyes (1×2 px), a 2-px mouth, and pink blush on the cheeks while Happiness ≥ 3 (7.2).
- Short single-line arms ending in small round white hands, and short single-line legs ending in flat white oval feet with the toes pointing out.
- **Idle animation:** 8 frames (4 s loop). The body sinks by 1 px on every other frame while the feet stay on the ground, and the pet blinks once per loop.
- **Side trips:** unless depressed (Happiness < 2: it stays put with the plain idle animation), the idle pet keeps wandering, one trip after the other. Each trip: it idles in the middle of the screen for 2 to 8 s, walks to the left or the right (side view, facing the way it goes, the walk's steps at 4 px per frame) for 2 to 14 steps (8 to 56 px: the farthest it goes, the widest look stays clear of both screen edges, even while shaking its head), stays there 2 to 8 s in front view (the idle bob and blink), then walks back to the middle, and the next trip starts. Waits and stays are whole frames (500 ms); every value, side and number of steps is equally likely. The choice is purely visual: it comes from the time the idle animation started and the trip's number (no game randomness, nothing saved). The idle animation restarts in the middle whenever the pet becomes idle (after an action, on waking, on loading the game, when it stops being depressed).

### 7.2 Visual statuses
These can combine. They also show while asleep (in bed or during a power nap), with the dark circles under the closed eyes.

| Status | Condition | Look |
|---|---|---|
| Depressed | Happiness < 2 | Japanese-style sulking lines: vertical bluish lines floating at the upper left of its head, drawn over the pet and everything on it (accessories, raised arms, the towel), and small sad eyebrows on the face. A prop in front of the pet (furniture like the pull-up bar) covers both, as it covers the rest of the pet. Lying down, the lines stay upright, over the top of the head (7.1) |
| Happy | Happiness ≥ 4 | Visible smile |
| Blushing | Happiness ≥ 3 | Pink blush on the cheeks (the hyperphagic's puffed cheek is drawn with or without it; the anorexic type never blushes) |
| Fit | Fitness ≥ 4 | Slightly thicker arms with tiny bulges (the trunk and legs don't change) |
| Dirty | Hygiene < 2 | A few discreet grey dust spots on its face |
| Tired | Energy < 2 | Discreet dark circles under its eyes |
| Wired | In a coffee rush (5.3) | Its open eyes are 1 px taller, the extra pixel on top (just under the sad eyebrows), so the dark circles stay right under them. Closed and screwed-shut eyes don't change. The nerd's lenses grow one row at the top to hold them (from the side, the lens moves up a row), for the whole rush, blinks and sleep included |

### 7.3 Age traits
| Age | Look |
|---|---|
| Under 30 | Regular |
| 30 to 50 | Its haircut, and for one pet in ten a cartoon fake mustache with curled-up tips, over the mouth |
| Over 50 | The same, plus a wooden cane held behind the right hand (no cane if Fitness ≥ 4) |

Age is in whole years: 30 to 50 includes both 30 and 50, and the cane appears at 51. The cane is put aside while asleep and while an action keeps the right hand busy (holding something with it, or with both hands).

- **Haircut:** every pet has one of 13 short haircuts, all with the same chance, whatever its type: crew cut, side part, short spikes, short curls, spring curl (one hair rolling up into a spiral), kiss curl (one hair curling on the forehead), flame tuft, bob with bangs, top bun, two buns, side part with a flower, long side sweep, side ponytail. Dark brown hair; the type traits (béret, headband, glasses) sit on it.
- **Mustache:** a rare extra, 10% of pets, worn with any haircut.
- Both are rolled when the egg appears (8.1), right after the type, and never change during the pet's life. They only show from 30 years.

---

## 8. Lifecycle

### 8.1 Egg phase
- A new game, or a new generation, starts with a wobbling plastic bag of gnocchi pasta. No information or stats are shown. The pet's look (haircut and rare mustache, 7.3) is rolled now, even for the first pet.
- **The bag:** clear plastic tied at the top, the gnocchi showing through it, a red label with a little gnocchi on it. It wobbles by squashing (wider, shorter) and stretching (narrower, taller) in place, its bottom on the ground: upright, squashed, upright, stretched (2 s loop). It stands on the pet's spot, where the departing pet put it down (8.2).
- After 30 seconds the bag pops and the pet is born. Birth time = egg start + 30 seconds. All timers and aging start at birth.
- **Hatching** (1 s): the bag jumps 2 px, stretched (500 ms), then bursts (500 ms): a yellow and white star, torn bits of plastic and gnocchi flying out. Then the pet appears.
- If the player is away at hatching time and returns **within 10 minutes after birth**, the hatching animation plays as if it just happened. Aging and stats still count from the real birth time.
- If the player returns more than 10 minutes after birth, the animation is skipped.

### 8.2 Natural death
- Happens at the scheduled moment (see 4.8).
- Animation (the farewell, 17.5 s, in side view): the pet walks down a street of houses (3 s, the street scrolling past), buys a bag of gnocchi pasta at the supermarket (4 s: in the doorway, the sliding doors close over it, a coin pops up, the doors open on it holding the bag), then comes home (10.5 s: in from the left carrying the bag in front of it, puts it down on its own spot, blinks, and walks off to the right, behind the bag).
- The pet looks as it does, its type traits, haircut, mustache and cane (if not fit) included, but shows no status (7.2) except the blush, like the ghost, and it is awake even if it left from its bed.
- Then the game resets (8.4) and a new egg phase begins: the bag on the floor is the new egg, on the same spot. The new pet inherits the old one's trained stats (8.4).

### 8.3 Death from health
- When Health reaches 0, the pet becomes a small grave, with a cute ghost MataGnocchi (ghost-shaped, no arms or legs) with a halo above it.
- **The grave:** a rounded grey headstone with a little gnocchi carved on it, on a mound of earth with grass and a flower. **The ghost:** the gnocchi's pillow shape in white with two ridges, a wavy hem instead of legs, the pet's own neutral face (eyes, mouth, blush) and a gold halo. It hovers over the headstone and bobs 1 px every 500 ms.
- All stats and timers freeze.
- Clicking or tapping the ghost sends it to heaven: it floats up off the screen, faster and faster (3 s), the grave staying behind. Then the game resets (8.4) and a new egg phase begins.

### 8.4 Reset
- All stats return to their starting values, including Money (5 coins).
- **Inheritance**, after a natural death only (8.2; never after a death from health): the new pet starts with +0.5 in each of Intelligence, Art and Fitness that was 4 or 4.5 in the old pet when it died, and +1 for each that was 5. It is computed from the old pet's frozen stats when the reset runs.
- All cooldowns, timers and bonuses are cleared.
- The generation counter increases by 1, and a new type is rolled (see 6), then a new look (7.3).

---

## 9. Interface

### 9.0 Layout
- The game screen (160×144, 7.1) shows the scene: the pet, the Health bar, the busy clock, the moon and the lifecycle art.
- The buttons, the actions menu and the stats screen are drawn around the screen (below it, or beside it on a wide window), with pixel-art icons from the same palette. Names, prices and countdowns are plain text.

### 9.1 Main screen
- The pet, with idle animations when not busy.
- The Health bar, alone: Energy and the other stats are on the stats screen (9.2).
- A **chart** button that opens the stats screen.
- An **Actions** button that opens the actions menu. While the pet is busy, it is replaced by **Cancel** (5.1).

What the main screen shows in each phase:

| Phase | Screen | Buttons |
|---|---|---|
| Egg (8.1) | The wobbling bag only | None |
| Hatching (8.1) | The bag jumps, stretched, then bursts (1 s). The pet appears after it | Chart, Actions |
| Alive | The pet and the Health bar. In bed: night (5.4) and the moon in the top corner. Busy: the busy clock (9.4) | Chart, Actions (or Cancel) |
| Departed (8.2) | The farewell (17.5 s), then the next egg. No bars | Chart, Actions greyed out |
| Dead (8.3) | The grave and the ghost, no bars. Clicking or tapping the ghost makes it float up off the screen (3 s), then sends it to heaven. A rising ghost can't be clicked again | Chart (frozen stats), Actions greyed out |

- While asleep in bed, the actions menu still opens, but only **Wake up** can be selected.

### 9.2 Stats screen
- Bars for all 0–5 stats, plus Age as a number and Money as a coin count.
- **Caps on the bars,** half points included:
  - **Hard caps** (the stat can't go above them: the Energy cap by Happiness, 4.5, and the anorexic Hunger cap, 4.2): the segments above the cap are not drawn at all. A cap at x.5 ends the bar with the left half of a segment (filled when the stat is at the cap), open on the right: only a whole segment has a right outline. Energy at Happiness 0.5 shows three segments and a half one.
  - **Conditional caps** (gains stop there, but some sources go past: the depressive type's Happiness cap 3 and the hyperphagic type's 4, 6): the empty segments above the cap are grey, outlined in dark grey. A Happiness already above the cap shows as usual, only its empty part above the cap is grey: in a half-filled segment, the empty half is grey with a dark grey outline, and the filled half keeps its black outline.
- Each row has its icon: the stat icons of section 2, a coin for Money, and for Age a blue stick figure, slightly hunched, with a cane.
- The chart button opens it and closes it again.

### 9.3 Actions menu
| Category | Icon | Contents |
|---|---|---|
| Food | Knife and fork | Burger, cake, salad bowl, ketchup, coffee, water |
| Sleeping | zZz | Sleep in bed / Wake up, power nap |
| Bathing | Sponge and foamy soap | Bath, wash hands |
| Activities | Gamepad and tennis racket with ball | Reading, video games, working out, arts, go for a walk |
| Healing | Green medkit | Doctor, therapy |
| Work | Coin | Desk job, manual labor, busking |

- Two levels: the six category icons, then the items of the chosen category, with **Back** and **Close** buttons.
- Each item shows its icon, its name and its price in coins (when it costs something). An item the pet can't afford is greyed out with its price (5.2). An item on cooldown is greyed out with its countdown (5.2): hours and minutes from one hour on ("2h 05m"), minutes and seconds below ("4:59").
- Selecting an item that starts (or going to bed, or waking up) closes the menu. A refusal plays the head shake and leaves the menu open.
- **Head shake** (5.2): the whole pet moves 1 px left, right, left, right, one step per 500 ms frame (2 s). It plays over whatever the pet is doing (idle, asleep, power nap), and a new refusal restarts it. What the pet holds (and the Zzz) moves with it; furniture (bed, armchair) and scenery stay still. While it shakes, the pet shuts its eyes (screwed-shut eyes stay so), frowns with the small sad eyebrows (7.2), and a red × floats at the upper right of its head (two crossing bars with some volume: a black outline, lit from above with a pink upper edge and a dark red lower edge), opposite the sulk lines and clear of its hair and accessories. The × is drawn like the sulk lines: over the pet and everything on it, under a prop in front, and upright when the pet lies down, beside the sulk lines on the head-end side (over the pillow in bed; the face side is taken by the Zzz and the thought bubble).

### 9.4 Busy indicator
- While the pet is busy with a timed action, a **clock symbol** is shown in the top corner of the screen. The clock starts full and disappears in a circular sweep, proportionally to the remaining time, like a pie countdown: the emptied part grows clockwise from 12 o'clock.
- It's shown for every timed action, including the power nap and bathing (50 s maximum). It is **not** shown while sleeping in bed.
- To the left of the clock, the whole minutes left (rounded down) and "m", in a small black pixel font: "12m". Nothing is written in the last minute.

### 9.5 Animation clocks
- Countdowns and the busy clock follow game time, so the debug time multiplier speeds them up too.
- Purely visual animations (idle, sleeping, every action's animation and its scenery, the head shake, the egg's wobble, the hatching, the farewell, the ghost's bob and rise) follow real time, so they keep their speed at any debug multiplier. The idle animation with side trips (7.1) starts when the pet becomes idle. An action's animation starts with the action and plays from there in real time; when the game is reloaded mid-action, it picks up as far in as the action has run. At a high multiplier the action may end before its animation has played through. Both come from elapsed time, never from counting frames (3.1).

---

## 10. Milestones

1. **Simulation core:** project setup, state model, passive rules, sleep and wake, aging, lifespan, deaths, reset, offline catch-up, persistence, debug time speed, tests, and a plain-text debug page.
2. **Action logic:** all actions, costs, cooldowns, refusals and type modifiers in the simulation, with tests.
3. **Sprite system:** pixel-grid format, layered rendering, the base gnocchi, and the sprite gallery page.
4. **Main UI:** main screen, stats screen, actions menu, cooldown and head-shake behavior, busy clock.
5. **Art and animations:** action animations, visual statuses, age and type traits, egg, deaths.
6. **Mobile and PWA:** touch-friendly layout, scaling, installable app.

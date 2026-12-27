## 4. Passive rules

"Awake" means not sleeping in bed and not in a power nap.

### 4.0 Overflow
- Any decrease that would take **Hunger** below 0 sets Hunger to 0, and the remainder is subtracted from **Energy**.
- Any decrease that would take **Energy** below 0 sets Energy to 0, and the remainder is subtracted from **Health**.
- This applies to every decrease from an action (food, activities, work) and to the other costs that go through Hunger or Energy, **except the passive Hunger and Energy decays**, which just stop at 0: no passive rule takes Energy or Health through an empty stat. For example, manual labor at Fitness 1 (−0.5 Energy, −0.5 Hunger) at Hunger 0 leaves Hunger at 0 and costs 0.5 more Energy.
- Energy reaching 0 (from an action or the passive decay) still triggers the collapse (H5). Any overflow into Health is applied in addition to it.
- Other stats just stop at 0. For example, a meal at Hygiene 0 leaves Hygiene at 0 and costs nothing else. Setting a stat with the debug tools doesn't overflow.

### 4.1 Health
| Rule | Condition | Effect | Period |
|---|---|---|---|
| H1 Regen | Hunger ≥ 2.5 AND Happiness ≥ 0.5 AND Energy ≥ 2 | +0.5 | 60 min |
| H1b Slow regen | Young pet (before the adult cake) AND Hunger ≥ 2.5 AND Happiness ≥ 0.5 AND Energy < 2 | +0.5 | 2 h |
| H2 Full regen | Hunger = 5 AND Happiness ≥ 2 AND Energy ≥ 2 (replaces H1) | +1 | 60 min |
| H3 Starving | Hunger = 0 | −0.5 | 4 h |
| H4 Filthy | Hygiene = 0 | −0.5 | 6 h |
| H5 Exhausted | Energy goes from above 0 to 0 | −1 | Once, at the moment it reaches 0 |
| H6 Miserable | Happiness = 0 | −0.5 | 9 h |
| Ill | While ill (4.10) | −0.5 | 4 h |
| H7 Worn out | From the adult cake (8.5, `8-lifecycle.md`), Energy < 2, whatever the Hunger and the Happiness | −0.5 | 6 h, 4 h from the old cake |

Health rules apply both awake and asleep. Below Hunger 2.5 or at Happiness 0 there is no passive regen (only the salad and the healing actions, 5.7, heal), and none at all while the pet is ill (4.10); at Hunger 5 and Happiness 0.5 to 1.5 it is H1. Below Energy 2 a young pet still heals, at half H1's pace (H1b, whatever the Hunger above 2.5 and the Happiness above 0), so a pet asleep in bed at low Energy heals slowly until the sleep regen brings it back to 2. Like any conditional rule, the regen timer resets when its conditions stop holding (3.2, `1-3-core.md`). H1, H1b and H2 share one timer: switching between them (Energy crossing 2, Hunger reaching or leaving 5) is a rate change that keeps the progress, and the amount is the one that applies when it fires. From the adult cake to the end of its life, H1b is gone: below Energy 2 there is no passive regen, and H7 costs Health instead. H7 has its own timer, separate from the regen's: it starts from zero when Energy drops below 2 (or at the cake) and resets when Energy is back to 2, while the regen's timer does the opposite. The old cake (6 h → 4 h) is a rate change that keeps the progress. H3, H4, H6, H7 and the illness's loss add up. Overflow damage (4.0) from actions stacks on top of H3, H5, H6 and H7. When Health reaches 0, the pet dies (see 8.4, `8-lifecycle.md`).

**Vitamins' protection:** for 6 h after the vitamins (5.7, `5-actions.md`), the timers of H3, H4, H6 and H7 are paused (3.2): they keep their progress and go on from it when the protection ends. One that starts during the protection starts from zero then, and one whose condition stops holding still resets. Nothing else changes: the collapse (H5), the overflow damage (4.0) the Health an action costs (5.3) and the illness (4.10) still count, and the regen goes on.

**At the hospital** (5.7, `5-actions.md`): the Health never goes below 0.5, whatever the loss.

### 4.2 Hunger
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay (awake) | Awake | −0.5 | 45 min |
| Decay (asleep) | Asleep | −0.5 | 90 min |
| Decay (hyperphagic) | Hyperphagic type, awake, Happiness < 3 | −0.5 | 36 min (replaces the awake rate) |

- At Hunger 5, the pet refuses all meals. Drinks (coffee, water) are still allowed, and Hunger stays at 5.
- At Hunger 0, the hunger decay has no effect (it doesn't overflow into Energy). Hunger 0 has three effects instead, for every type:
  - **Energy:** the awake energy decay is 15 min faster (4.5).
  - **Health:** H3 costs 0.5 Health every 4 h, awake or asleep (4.1).
  - **Happiness:** the happiness decay is 2 h faster awake and 1 h faster asleep (4.3).
- **The maximum:** Hunger can't go above 5, or for the anorexic type above its cap: its Happiness, but never below 2 (Happiness 0 to 2 → 2, 3 → 3, 5 → 5). An illness can lower it to 3 (4.10).
- **The anorexic cap is a hard cap,** like the Energy cap (4.5): no meal or drink takes Hunger above it, and the excess is lost. When Happiness drops (the decay, ketchup, any cause), Hunger above the new cap is cut down to it at that moment, and lost; Hunger at or below it is untouched, and nothing comes back when Happiness rises. The cap is at least 2, so the cut never empties Hunger.
- **Overeating:** a meal (never a drink) that would push Hunger at least 1 point above a maximum of 5 is an overeat (every type, hyperphagic included, and the anorexic type at Happiness 5, when its cap is 5). Hunger is then clamped to the maximum. While the anorexic cap is below 5, a meal that overshoots it is just cut to the cap, and is not an overeat.
- **Overeating costs Fitness in pairs:** an overeat is free unless it happens less than 6 h after the last free overeat that isn't paired yet. Then it costs 0.5 Fitness and pairs with it; otherwise it is free and becomes the unpaired one. So 2 overeats within 6 h cost 0.5 Fitness, 4 cost 1, and one every 6 h costs nothing. An overeat exactly 6 h later counts as free. It is the meal's completion that counts (a cancelled meal is no overeat), and a reset clears the unpaired one (8.4, `8-lifecycle.md`).
- For a meal, the anorexic maximum is its cap **before** the meal's own effects (a cake's +1 Happiness doesn't raise it), except at the restaurant, whose Happiness comes first (5.9, `5-actions.md`). The hard cap still applies afterwards: ketchup's −0.5 Happiness, and the overflow loss below, cut Hunger to the new cap.
- **Hunger overflow (types):** when a **meal** would push Hunger above the maximum by any amount (more than 0), the hyperphagic type gains +0.5 Happiness (exempt from its Happiness cap), and the anorexic type loses 0.5 Happiness. Drinks never trigger it. This is applied after the meal's own effects (so a cake's capped +0.5 comes first), and it is measured against the maximum from before the meal. Then the anorexic hard cap applies to the result. The Fitness penalty above is separate (at least 1 point over a maximum of 5).

### 4.3 Happiness
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay | Always (awake and asleep, whatever the Fitness) | −0.5 | 6 h, from birth, shorter awake from the adult cake, at Hunger 0 and when dirty (below) |
| Sleep regen | Asleep (bed or power nap), Happiness < 2 | +0.5, up to 2 | 60 min |
| Random sleep | Happiness < 1 and awake | 10% chance to fall asleep in bed (no roll if busy with an action, or if Energy is at its cap, when it fires) | Every 60 min |

- Happiness ≤ 1: the pet refuses food (5.2, `5-actions.md`), unless Hunger < 1: a starving pet eats whatever its Happiness.
- **Random sleep** is a sad pet dozing off when tired: at its Energy cap (4.5) it is rested, so that hour's roll is skipped, like a roll while busy. So a pet is never put in bed at its cap, where the auto-wake wait would start (4.5).
- Happiness < 2: sleep energy regen is slower (see 4.5), and Energy is capped below 5 (4.5): a Happiness drop cuts the Energy above the new cap.
- **Sleep regen:** a sad pet cheers up while it sleeps. Below Happiness 2, it gains 0.5 Happiness every 60 min asleep (in bed or during a power nap), whatever its Energy (it keeps going once Energy is full), until Happiness is back to 2. Like any conditional rule, the timer starts when the pet falls asleep below 2 (or drops below 2 while asleep) and resets when it wakes up or reaches 2 (3.2, `1-3-core.md`). It is a gain, so the losses of the same minute come first (3.3, `1-3-core.md`), and it comes before that minute's energy sleep regen, so the Energy cap it raises (4.5) already applies to it. It never reaches the type caps (6, `6-types.md`).
- **Decay period:** 6 h, or 4 h awake from the adult cake (8.5, `8-lifecycle.md`), to the end of its life. Hunger 0 takes 2 h off it awake and 1 h asleep. Hygiene < 2 (1.5 and below) takes 1 h off awake, and doesn't matter asleep. The cuts add up:

| | Normal | Hunger 0 | Hygiene < 2 | Hunger 0 and Hygiene < 2 |
|---|---|---|---|---|
| Awake, young | 6 h | 4 h | 5 h | 3 h |
| Awake, adult and old | 4 h | 2 h | 3 h | 1 h |
| Asleep (bed or power nap), every age | 6 h | 5 h | 6 h | 5 h |

- It is one timer: a change of period (Hunger reaching 0, Hygiene dropping below 2, falling asleep or waking up, the adult cake) is a rate change that keeps the progress (3.2, `1-3-core.md`).
- Happiness 0: H6 costs 0.5 Health every 9 h, awake or asleep (4.1).
- **Overdraft:** when an action's Happiness cost would take Happiness strictly below 0, the action also costs 0.5 Intelligence, flat (not the remainder), at most once per action, applied with the action's effects at completion. At Happiness 0.5, a −0.5 cost that lands on 0 doesn't count; at Happiness 0, any cost does. Intelligence stops at 0.
  - Actions only (food, activities, work): ketchup (−0.5), the nerd's bad walk (−0.5, which in practice can't overdraw: the walk always succeeds at Happiness 0, and at 0.5 the loss lands on 0), the artistic type's desk job and manual labor (−1), the nerd's manual labor (−0.5). Not the tired wake (4.5) nor any passive decay.
  - The anorexic type's food is exempt (ketchup and its own hunger-overflow loss), not its activities or work.
  - The desk job's pay is computed before its costs, so it uses the Intelligence from before the loss.
- **Petting,** a secret the game never mentions, in no text: three taps on the pet (9.1, `9-interface.md`) give +0.5 Happiness, from birth. Then petting gives nothing for a hidden wait of 2 h to 6 h, drawn in whole minutes. The pet must be awake and free, or asleep in bed (it sleeps on): not busy with an action (the power nap is one) or a minigame. A sad, dirty, ill or sneezing pet can be petted too. An ordinary gain, so every cap holds, and at the cap the wait starts all the same.
- **Type caps (6, `6-types.md`):** the depressive type's Happiness gains are capped at 3, the hyperphagic type's at 4. A gain that would cross the cap is clamped to it, and a gain while at or above the cap has no effect. Losses are not affected. Each type has its own cap-exempt sources. The drinks with friends raise the depressive cap to 4, and the board games go past either cap by 0.5 at most: up to 3.5 and 4.5 (see 6, `6-types.md`).

### 4.4 Hygiene
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay | Always (awake and asleep) | −0.5 | 90 min |

- Eating a meal (what the pet cooks, 5.3, and the restaurant, 5.9, included, `5-actions.md`) costs −1 Hygiene when it completes, then −0.5 more 30 min later. Drinks (coffee, water) don't count as meals. The later loss counts as a passive loss: it is applied in the minute step whose end reaches it (3.3, `1-3-core.md`), awake or asleep, one for each meal, and a reset clears the ones still waiting (8.4, `8-lifecycle.md`).
- Working out costs −2 Hygiene, or −2.5 for the active type from Fitness 1 to 2.5 (4.6).
- Work costs Hygiene, every type (5.8, `5-actions.md`): −1.5 for the desk job and busking, −2.5 for manual labor.
- So do two outings (5.9, `5-actions.md`): −1 for the cinema, −1.5 for the drinks with friends.
- **Perfumed** (5.5, `5-actions.md`), the pet loses no Hygiene for 3 h: the decay is paused and keeps its progress, and the meals, the workouts, the work and the outings that end within the 3 h cost none. A meal's later loss that falls due within them is gone, not delayed; one that falls due after them is still lost. Only an illness striking the Hygiene (4.10) takes it. The bath and washing hands clean as usual.
- Hygiene doesn't overflow (4.0): at Hygiene 0, its decay, meal, work and outing costs have no effect. The only Hygiene-0 damage is H4 (−0.5 Health every 6 h, awake or asleep).
- Hygiene < 2 (1.5 and below), awake: the happiness decay is 1 h faster (4.3).
- **Too dirty:** at Hygiene 0, the pet refuses all activities (5.6, `5-actions.md`), work (5.8, `5-actions.md`) and outings (5.9, `5-actions.md`) with a head shake. Exception: the artistic type can still do arts and busking. Food, sleeping, bathing and healing stay available. An action already running when Hygiene reaches 0 completes normally.

### 4.5 Energy
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay | Awake, Fitness < 5 | −0.5 | 90 min, 105 from the adult cake, 15 min less at Hunger 0 and in a coffee rush (below) |
| Decay (very fit) | Awake, Fitness = 5 | −0.5 | 105 min, 120 from the adult cake, 15 min less at Hunger 0 and in a coffee rush |
| Sleep regen | Asleep, Happiness ≥ 2 | +0.5 | 45 min |
| Sleep regen (sad) | Asleep, Happiness < 2 | +0.5 | 60 min |

- Energy does not decay while asleep.
- **From the adult cake** (8.5, `8-lifecycle.md`), to the end of its life, the decay period is 15 min longer.
- At Hunger 0, the decay period is 15 min shorter (4.2).
- **Coffee rush:** for 6 h after too much coffee (the 4th or later coffee within 24 h, 5.3, `5-actions.md`), the decay period is 15 min shorter. Each further coffee in that window restarts the full 6 h from its own completion. A minute ending exactly 6 h after the coffee is no longer faster.
- The two cuts add up, for an adult: 105 → 90 → 75 min (Fitness 5: 120 → 105 → 90). A young pet never has a rush (coffee is adult food, 5.3, `5-actions.md`): 90 → 75 min at Hunger 0 (Fitness 5: 105 → 90). Each change (Hunger reaching 0 or going above 0, a rush starting or ending, the cake) is a rate change that keeps the progress (3.2, `1-3-core.md`).
- **Collapse:** when Energy goes from above 0 to 0, the pet loses 1 Health (H5) and falls asleep in bed. If it's busy with an action, the action completes first, then it collapses at that same moment (or right after the action is cancelled), before any waiting action starts (5.1, `5-actions.md`). Energy that is already 0 doesn't collapse again: further action costs overflow into Health (4.0), and the passive Energy decay has no effect.
- **Energy cap:** the most Energy the pet can have depends on its Happiness:

| Happiness | 0 | 0.5 | 1 | 1.5 | 2 or more |
|---|---|---|---|---|---|
| Most Energy | 3 | 3.5 | 4 | 4.5 | 5 |

  - It is a hard maximum, not a cost: no gain goes above it (sleep regen, the power nap, coffee), and the excess is lost.
  - When Happiness drops (for any reason), Energy above the new cap is cut down to it at that moment, and lost. Energy at or below the cap is untouched. When Happiness rises, the cap rises, but nothing comes back.
  - An illness can lower it to 3 (4.10); the lowest one wins.
  - The cap is at least 3, so the cut never empties Energy: no collapse, no overflow. The debug tools respect it too.
  - Every other rule sees the capped Energy. For example, at Happiness 0 (cap 3) the player can't put the pet to bed (Energy < 3), the walk's higher Energy bonus (+10% at Energy ≥ 4, 5.6, `5-actions.md`) is out of reach at Happiness 0.5 or less (the +5% at Energy ≥ 3 isn't), and a power nap at Happiness 0.5 gains at most what the cap allows.
- **Going to bed** (by the player) is only allowed when Energy < 3, or Energy < 1 during a coffee rush (the power nap too, 5.4, `5-actions.md`). Collapse and random sleep put the pet in bed at any Energy (random sleep below its cap, 4.3).
- **Waking up** (by the player) is only allowed when Energy ≥ 0.5 (not at Energy 0).
- **Waking a tired pet:** when the player wakes the pet from bed, or cancels a power nap, with Energy ≤ 2, it loses 0.5 Happiness. Auto-wake and a power nap that completes don't count.
- **Auto-wake:** while sleeping in bed with Energy at its cap (5 from Happiness 2), the pet wakes up after a random delay of 3 to 5 hours (180–300 minutes), counted from the moment Energy reached the cap. A cap dropping onto the Energy (Happiness decaying) counts as reached; Energy falling below the cap again (Happiness rising) restarts the wait. Auto-wake is not limited by the waking rule.
- **While the player is away** (the game page is hidden or closed), the pet looks after its own bedtime:
  - **Bedtime:** an awake pet at Energy 0.5 or less goes to bed on its own, without collapsing (no Health loss). This is checked every minute, right after the collapse (3.3, `1-3-core.md`), so the passive decay never takes an idle pet to 0. If it's busy, it goes to bed when the action ends (completed or cancelled), even with actions waiting (they are cleared, unless the bed is the next one, 5.1, `5-actions.md`). If its Energy is already 0.5 or less when the player leaves, it goes to bed at that moment.
  - Energy that reaches 0 during an action while away (the action's own cost, or the passive decay while it lasts) still collapses when the action ends (−1 Health, H5): leaving during an action is the player's risk.
  - The auto-wake doesn't change: the pet wakes up at its time, whether the player is there or not.
  - Leaving and returning count at the moment they happen, so playing on and catching up later give the same result (3.1, `1-3-core.md`).

### 4.6 Fitness
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Decay | No exercise completed in the period | −0.5 | 24 h, 12 h from the old cake (8.5, `8-lifecycle.md`), counted from the last completed exercise (or from birth) |

- The old cake is a rate change that keeps the progress (3.2, `1-3-core.md`): with the last exercise 20 h before it (20/24 done), the Fitness drops 2 h after it.
- Fitness only increases through workouts (+0.5, at most once per 6 h by the workout cooldown, 4 h after a burger, 5.3, `5-actions.md`).
- Exercise = a completed workout or manual labor. Manual labor gives no Fitness, but resets the decay timer. A walk is not exercise.
- A workout is refused (head shake) at Hunger < 2, for every type (5.2, `5-actions.md`). Only the Hunger **at the start** counts: if it drops below 2 during the workout, the workout still completes and gives its Fitness.
- A workout at Fitness 5 is allowed: it gives no Fitness, but still counts as exercise for the decay timer.
- **Workout costs** depend on the Fitness at completion, before the workout's own +0.5 (so the workout from 2.5 to 3 still pays the lower tier), and on the type:

| Pet | Fitness | Energy | Hunger | Hygiene |
|---|---|---|---|---|
| Every type but active | 0 to 2.5 | −0.5 | −1 | −2 |
| Every type but active | 3 to 4.5 | 0 | −2 | −2 |
| Every type but active | 5 | 0 | −0.5 | −2 |
| Active | 0 and 0.5 | −0.5 | −1 | −2 |
| Active | 1 to 2.5 | 0 | −1 | −2.5 |
| Active | 3 to 4.5 | 0 | −1.5 | −2 |
| Active | 5 | 0 | −0.5 | −2 |
- Manual labor pays more from Fitness 2.5, its Energy and Hunger costs depend on Fitness, and its cooldown gets shorter as Fitness rises (5.8, `5-actions.md`).
- Fitness ≥ 4: the "fit" visual shows, the pet has no cane, and manual labor costs no Energy.
- Fitness = 5: energy decays 15 min slower (90 → 105 min, 105 → 120 from the adult cake, 4.5).

### 4.7 Intelligence and Art
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Intelligence decay | From the old cake (8.5, `8-lifecycle.md`), nothing trained it in the period | −0.5 Intelligence | 12 h awake |

- **The old pet's decay** starts from zero at the old cake, and stops at Intelligence 0. A completed reading, completed video games (which give no Intelligence, but keep the mind busy), a completed meditation, a finished board game (won or lost, 5.6, `5-actions.md`) or a nerd's extra roll that succeeds (6, `6-types.md`) restarts the 12 h, at any Intelligence. No other activity does, nor work. The timer is **paused** while the pet sleeps (in bed or in a power nap): it keeps its progress and goes on when the pet wakes.
- Intelligence is increased by reading and, for the nerd type, a 10% roll after every completed activity (6, `6-types.md`). It decreases only through the Happiness overdraft (4.3) and the old pet's decay. The desk job's pay (5.8, `5-actions.md`) and the inheritance (8.4, `8-lifecycle.md`) read it as it is at that moment.
- Art never decreases. Increased only by arts (a random roll, see 5.6, `5-actions.md`). It raises the busking pay (5.8, `5-actions.md`).

### 4.8 Age and lifespan
- Age increases by 1 year every 120 minutes after birth, awake or asleep. Base lifespan is 60 years (5 real days).
- The pet reaches its adult step at 20 years and its old step at 50, each celebrated with a birthday cake (8.5, `8-lifecycle.md`).
- Lifespan bonuses:

| Bonus | Activation | Duration |
|---|---|---|
| +12 years | Intelligence = 5 | Active while Intelligence = 5 (it can drop through the Happiness overdraft, 4.3, and the old pet's decay, 4.7) |
| +12 years | Fitness reaches 5 | Active while Fitness ≥ 4. Once lost, Fitness must reach 5 again to reactivate it |
| +12 years | Happiness ≥ 4 | Active while Happiness ≥ 4 |

- Maximum possible lifespan: 96 years (8 days).
- When Age ≥ current lifespan, a natural death is scheduled at a random moment within the next 24 hours. If a bonus brings the lifespan back above the Age before that moment, the scheduled death is cancelled. A pet at the hospital waits for the end of its visit, whose Happiness can still cancel it (5.7, `5-actions.md`).

### 4.9 Money
- Whole coins. Earned through work (desk job, manual labor, busking, influencer), spent on food and healing.

### 4.10 Illness
A well-kept adult can fall ill. It costs Health until the doctor or the hospital cures it (5.7, `5-actions.md`).

**Catching it:**

| Step | Rule |
|---|---|
| Who | From the adult cake (8.5, `8-lifecycle.md`). The pet is well enough to catch it while Health **and** any 3 of Happiness, Energy, Hunger and Hygiene are above 3 |
| Count | 6 h of being well enough, **in total**: the count pauses while the pet isn't, or while the vitamins protect it (4.1), and never starts again for that. The three stats can change on the way |
| Roll | After the 6 h: 10%, +1% per 2 years over 20 (25% at 50 years, 36% at 72, 48% at 96). Then the count starts again from zero |
| Sneezing | On a hit, the pet sneezes, and the illness strikes at a random moment 1 h to 2 h later (whole minutes, equally likely), even if its stats drop meanwhile |

- The count is off while the pet sneezes, is ill or is immune (below), and starts from zero afterwards.
- **Sneezing while the player is away** (4.5): the strike waits for the first return after the sneezing starts, and leaves at least 1 h from then. After that it strikes at its time, even if the player leaves again.
- **Stopping it:** vitamins, or a completed doctor's visit (5.7, `5-actions.md`), before it strikes. Not the hospital.

**The strike,** the moment the illness starts:

| Hit | Rule |
|---|---|
| Health | −1, never below 0.5 |
| Main stat | −2 in one of Happiness, Energy, Hunger and Hygiene, at random among those above 3 at that moment (among all four if none is) |
| Two others | −0.5 each in two of the three other stats, at random |

- These losses stop at 0 and don't overflow (4.0). Energy stops at 0.5, so the strike never makes the pet collapse. A stat already below its limit doesn't change. So the strike itself never kills; the illness that follows can.
- Health goes first, then the two others, then the main stat, then the caps (below).
- **Old pets:** Happiness is left alone, by the −2 and the −0.5 alike, while the +12 years of the Happiness bonus (4.8) are all that keeps the pet alive: Happiness ≥ 4 and age ≥ lifespan − 12 (from 84 to 96 with all three bonuses, from 60 to 72 with only this one). The main stat and the two others are then the three other stats.

**While ill:**
- **Health:** −0.5 every 4 h, awake or asleep, also under the vitamins' protection (4.1). No passive regen (H1, H1b and H2 are off). The salad, the vitamins, the spa and every other action still give their Health.
- **Cap:** the main stat's maximum is 2 points lower, so it can't go above **3** until the cure. It is a hard cap, like the Energy cap (4.5): a stat above it is cut to it, no gain goes past it, whatever gives it, and nothing comes back at the cure. The other hard caps (4.2, 4.5) still apply, and the lowest one wins: they don't lose the 2 points too.
  - **Hunger:** at 3 the pet refuses meals, the restaurant included (5.2, `5-actions.md`), so no coins are wasted. Drinks are allowed. Overeating and the hunger overflow (4.2) are still measured against the usual maximum, then the cap cuts.
  - **Happiness:** at 3 the pet refuses therapy (5.2, `5-actions.md`).
  - **Energy:** the auto-wake (4.5) counts from the cap.
  - **Hygiene:** a bath stops at 3.

**Immunity:** for 6 h after a cure (5.7, `5-actions.md`), the pet can't catch another illness.

### 4.11 Fame
| Rule | Condition | Effect | Period |
|---|---|---|---|
| Fame decay | From the adult cake (8.5, `8-lifecycle.md`), no completed stream in the period | −0.5 Fame | 12 h, awake or asleep |

- **The count** starts from zero at the adult cake and never pauses: it runs asleep too. Only a completed stream (the influencer, 5.8, `5-actions.md`) starts it over; busking doesn't. It stops at Fame 0.
- A young pet doesn't lose an inherited Fame (8.4, `8-lifecycle.md`): its count starts at its adult cake.

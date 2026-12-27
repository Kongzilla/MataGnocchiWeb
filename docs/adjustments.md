# Adjustments after milestone 12: agreed design

Asked by the user on 2026-12-27, answered on a questions page the same day. Not built yet. When a part is built, its rules move into the spec, with the code and the tests, and its section here is deleted.

**Why:** paid care must be worth its price, the pet must feel closer to the player, and testing must go faster.

**Must not happen:** Happiness too easy to manage, or therapy useless because something cheaper does the same. Perfume that hides a bad Hygiene for ever. A pet from an old save losing anything.

"(call)" marks what Claude filled in: correct it freely. The rest is the user's decision.

## Approaches
| Way | For | Against |
|---|---|---|
| **Three parts, three pull requests (chosen)** | Each is tested on its own preview; the new debug buttons speed up testing the rest | Three merges |
| Two parts: rules, then looks | Fewer merges | The first is large, and the petting's look waits for the second |
| One branch | One test session | Long, and a problem in one point holds back all the others |

| Part | Branch | Contents | Save |
|---|---|---|---|
| 1 | `balance-13` | Debug tools, cake, therapy, outing prices, doctor, hospital | Unchanged |
| 2 | `petting-perfume` | Petting, perfume, the icons beside the bars | New version (36), old pets carry on |
| 3 | `looks-13` | Lines between the stats, the goodbye button, the side smile, the menu's columns, the happy animation of "YAY!", the link preview | Unchanged |

## Part 1: debug tools and balance

### Debug tools
- **A bar of shortcuts, always in view** at the top of the panel: the speed, skip hours, **Vitals to 3**, **Vitals to 5**, **Reset cooldowns**, and the result of the last command.
- **Cards below it,** in a grid, one column on a phone: Pet (type, new egg, look), Stats (set one), Illness, Minigames (board games and cooking), Page (player away, theme, wipe the save, gallery).
- **Then State and Log,** side by side. The raw state is folded away (call). No tool is removed. It follows the light and dark themes.
- **Vitals to 3 or 5** sets Health, Happiness, Hunger, Hygiene and Energy, down as well as up. Happiness goes first: it limits Energy, and Hunger for the anorexic type. The limits of the type and of an illness still hold (call).
- **Reset cooldowns** clears every action's and minigame's cooldown, and the hidden waits: the cake's, the salad's and the failed walk's bonuses, the craving, and the petting from part 2. It keeps the penalties (coffees and cakes already counted, overeating, the paired busk) and the effects that are running (call).

### Numbers
| What | Now | Next | Spec |
|---|---|---|---|
| Cake, Happiness | +0.5, once per 6 h | +1, once per 4 h | 5.3 |
| Cake, Fitness | −0.5 from the 3rd cake within 12 h | −0.5 from the 3rd cake within 6 h | 5.3 |
| Therapy | 7 coins, +2.5 (depressive +3) | 6 coins, +3 (depressive +3.5) | 5.7, 6 |
| Restaurant | 6 coins | 5 | 5.9 |
| Cinema | 5 coins | 4 | 5.9 |
| Drinks, quiet, good, wild | 5 or 6, 7 or 8, 9 or 10 | 4 or 5, 5 or 6, 7 or 8 (split: call) | 5.9 |
| Drinks, coins needed to go | 10 | 8 | 5.9 |
| Spa | 10 coins | 9 | 5.9 |
| Doctor | +2.5 Health | The same, +0.5 Happiness, Hunger, Hygiene and Energy | 5.7 |
| Hospital | 40 min, +1 Health | 1 h, +1 Health, +0.5 in the four others | 5.7 |

- The outings give what they gave: raising their Happiness was refused. The barber stays at 12 coins. The salad keeps its 6 h.
- **Too many cakes with no Fitness left:** when the 3rd cake comes at Fitness 0, it costs 0.5 Health instead. A new pet starts at Fitness 0, so this counts from birth. It can kill, like the 5th coffee (call). Overeating at Fitness 0 still costs nothing (call).
- One cake every 4 h never costs anything: the 3rd comes 8 h after the 1st.

### Doctor and hospital
- **Order** (call): the cure, Happiness, Hunger, Hygiene, Energy, then Health. The gains are ordinary: the types' Happiness caps and every other cap hold. The Hunger is not a meal: no overeating, no overflow, no Hygiene cost.
- The refusals don't change (Health 5, unless ill; for the doctor, sneezing too).
- **A pet can't die at the hospital:** during the visit, Health never goes below 0.5, and an old pet whose moment comes leaves right after the visit. The losses stopped at 0.5 are forgotten, not kept for later (call).
- Cancelling ends the protection. The coffee haste still halves the hour (call).
- The old pet leaves at the very moment the visit ends or is cancelled: nothing waiting in the queue starts first (call).
- A pet that runs out of Energy during the visit still collapses at its end (−1 Health), but survives a completed visit: at least 0.5, +1, −1 (call).

## Part 2: petting, perfume and icons

### Petting (hidden: no text in the game mentions it)
- **A tap on the pet:** for 0.5 s, its eyes are screwed shut ("> <") and its knees bend like in the idle animation. It faces the player where it is. A wandering pet stops, waits 1.5 s after the last tap, then goes on with its trip from there (call).
- **Three taps,** each within 1.5 s of the one before (call): +0.5 Happiness, and a small red heart rises from its head for 1.5 s (call).
- **Then a hidden wait** of 2 h to 6 h, drawn in whole minutes with the game's own random numbers. Meanwhile the pet still reacts to each tap, with no heart.
- **When:** from birth, awake and free, or asleep in bed. Not during an action (the power nap is one), a minigame, a birthday cake, the hatching or a head shake.
- **In bed** it sleeps on: its eyes stay closed, it sinks 1 px and smiles, and the third tap brings the same heart and Happiness. An ill pet doesn't smile (7.2) (call).
- A sad, dirty, ill or sneezing pet can be petted too. The caps on Happiness hold. At the cap, the heart still comes and the wait still starts (call).

### Perfume
- In **Bathing**, from the adult cake. 1 coin, 5 s, all-or-nothing like the vitamins (call).
- **For 3 h, no Hygiene is lost:** the decay is paused and keeps its progress, and the meals (30 min later too), the workouts, the jobs and the outings cost none. What falls in the 3 h is gone, not delayed (call). Only an illness striking Hygiene still takes it (call).
- **Cooldown 5 h,** from the same moment as the 3 h: at best 3 h in 5 are covered.
- It doesn't clean. The bath and washing hands work as usual during it. Never refused, at Hygiene 0 too (call).
- **Look:** the pet sprays itself from a small bottle, a cloud, then sparkles. To show the user before the commit.

### Icons beside the bars (9.2)
| Bar | Icon | While |
|---|---|---|
| Health | Skull, pill (both there today), then a shield | The shield: the 6 h without illness after a cure |
| Hygiene | Perfume bottle | Its 3 h |
| Energy | Coffee cup | Actions take half the time (1.5 h after a coffee) |
| Fitness | Burger | A burger waits to shorten the next workout, not once it is used (call) |

Never on a dead pet. The 12 extra years stay out, since the game never mentions them, and so do the penalties.

## Part 3: looks

- **Stats screen:** a thin line after Energy and another before Money. The switch to smaller icons (9.2) counts their height.
- **Goodbye button:** under a grave, **Say goodbye** takes the place of the greyed Actions. It does what a tap on the ghost does, and that tap still works. Greyed while the ghost rises.
- **Side smile:** 1 px closer to the front edge, which its end now joins, in every side view.
- **The menu's columns** (9.3): the categories go to 3 columns, like the items. On a phone too small for their third row without scrolling, they keep 4 columns ("4 rows for small phones", read as 4 per row). The items stay at 3.
  - The room is measured with the queue frame there, for every pet, so no tile moves at the adult cake (call). Three rows of the smallest tiles need 321 px.
  - So 3 columns on a computer and on the tallest phones (412×830, 412×915, 430×932), and 4 on the others, most iPhones included (390×763 has 271 px), and on a phone held sideways.
- **"YAY!" in the board games** (9.8): the pet plays its happy reaction (hops, eyes shut, sparkles) for the 2 s of the word, in all four games. Today it stands still. "AWW" doesn't change.
- **Link preview** (9.6): the big pet stays in the middle. The two minigames are on a diagonal. The description and the icons don't change.
  - Top left: the finished spaghetti in the upright kitchen, with a hyperphagic pet behind it, smiling and blushing: the face it has once its happy animation is over.
  - Bottom left: busking.
  - Top right: drinks at night, with two friends of different types and three different drinks.
  - Bottom right: rock paper scissors, a round the pet has just lost: the player's card beats its own, and it is sad, a tear on its cheek. Of the active type (the pale depressive one was refused).
- Messaging apps keep an old preview for some days.

## Left to the builder
The sprites within the looks above, the exact wording of the icons' names, the layout of the debug cards, and how the hospital's floor and the paused trip are coded.

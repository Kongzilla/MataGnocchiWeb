# Adjustments after milestone 12: agreed design

Asked by the user on 2026-12-27, answered on a questions page the same day. Part 1 is built; parts 2 and 3 are not. When a part is built, its rules move into the spec, with the code and the tests, and its section here is deleted.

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
| 1 (done) | `balance-13` | Debug tools, cake, therapy, outing prices, doctor, hospital | Unchanged |
| 2 | `petting-perfume` | Petting, perfume, the icons beside the bars | New version (36), old pets carry on |
| 3 | `looks-13` | Lines between the stats, the goodbye button, the side smile, the menu's columns, the happy animation of "YAY!", the link preview | Unchanged |

## Part 2: petting, perfume and icons

### Petting (hidden: no text in the game mentions it)
- **A tap on the pet:** for 0.5 s, its eyes are screwed shut ("> <") and its knees bend like in the idle animation. It faces the player where it is. A wandering pet stops, waits 1.5 s after the last tap, then goes on with its trip from there (call).
- **Three taps,** each within 1.5 s of the one before (call): +0.5 Happiness, and a small red heart rises from its head for 1.5 s (call).
- **Then a hidden wait** of 2 h to 6 h, drawn in whole minutes with the game's own random numbers. Meanwhile the pet still reacts to each tap, with no heart.
- **Reset cooldowns,** in the debug panel, clears this wait too.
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
The sprites within the looks above, the exact wording of the icons' names, and how the paused trip is coded.

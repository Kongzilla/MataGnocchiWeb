# New features: agreed design and roadmap

Agreed with the user on 2026-12-18, after a full review against the spec as of balance update 12. Milestones 6 to 10 and part 1 of milestone 11 are built; nothing else here is in the game yet. Milestone 13 was added on 2026-12-19.

**How to use this file**
- `docs/spec/` stays the source of truth for what the game does. When a milestone below is built, its rules move into the spec, with the code and the tests, and its section here is deleted.
- **Decided** rules are the user's decisions: don't change them without asking.
- **To confirm** lists gaps found while writing this down, each with a suggested default. Ask about a milestone's gaps before building it.
- "Adult" and "old" always mean **from the birthday cake** of that step (spec 8.5), not the age in years.
- Every chance uses the seeded RNG, every number lives in `constants.ts`, and every change of the save needs a migration (CLAUDE.md rules).

## Roadmap

| Milestone | Contents | Why here |
|---|---|---|
| 6 (done) | Mobile and PWA (spec 9.0, 9.3, 9.6, 9.7) | Minigames need good touch controls, and the new layout parts are then designed once for phone and desktop |
| 7 (done) | Adult and old age rules, therapy (spec 4.1, 4.3, 4.5 to 4.7, 5.7) | Small changes to existing rules |
| 8 (done) | The action queue (spec 4.5, 5.1, 9.0, 9.1, 9.3) | Changes the busy rules and the layout once, before many actions are added |
| 9, part 1 (done) | Vitamins, hospital, gardening and meditation (spec 4.1, 5.6, 5.7, 9.3) | Existing menu categories, one new rule (the vitamins' protection) |
| 9, part 2 (done) | The Outings category, cinema, barber, spa (spec 5.9, 7.1, 9.3) | Ordinary timed actions: mostly art. A new light effect for the cinema |
| 9, part 3 (done) | Restaurant, drinks with friends (spec 5.9, 7.1, 9.3) | The most art, and the random looks |
| 10, part 1 (done) | Illness (spec 4.1, 4.10, 5.2, 5.7, 7.1, 7.2, 9.2, 9.3) | A new system. It needs the hospital and the vitamins |
| 10, part 2 (done) | Fame (spec 2, 4.11, 5.8, 5.9, 8.4, 9.2, 9.3) | A new stat and a new job |
| 11, part 1 (done) | The shared minigame code, the Board games item, rock paper scissors (spec 4.3, 4.7, 5.1, 5.2, 5.6, 6, 9.1, 9.3, 9.8) | First minigame: it pays for the shared code. Rock paper scissors reuses the existing faces |
| 11, part 2 | Tic tac toe, number guessing, mental math | The pet's choice then covers all four games |
| 12 | Cooking | The most new art |
| 13 | Notifications | Needs the installed app (6) and a small server. Independent of 7 to 12, so it can move earlier |

Each milestone, or part of one, gets its own branch, its own plan and its own pull request. Milestones 11 and 12 are big enough to split further.

---

## Minigames (milestones 11 and 12): shared rules

### Decided
- The rules every minigame shares are in the spec (5.1, `spec/5-actions.md`): never queued, time passes, a cancel is a free retry, the 3 min without input, what waits for its end and what interrupts it.
- **Full screen,** big objects and bold one-word commands in the look of WarioWare, with much more visual detail than the rest of the game. The pace stays calm, and **the pet stays visible**.
- The scene animates at the game's 500 ms per frame. Only what the player moves is smooth.
- **Three gestures:** tap, drag onto a target, rub back and forth.
- **Only the current step's items** are on screen, the next one blinking. No shelf.

### Approach
- **Simulation (built):** `minigames.ts` and the `minigame` save field (`docs/sim.md`, Actions). Cooking needs its id in `MINIGAME_IDS` and its own rules at the end.
- **UI:** each minigame is a pure module with its own small generator from that seed, tested like the other pure modules. Drag input comes from Pointer Events, and lives in `dom/`.

---

## Milestone 11, part 2: the three other board games

### Decided
- Part 1 is built: the Board games item, its gains and refusals, the game the pet wants and rock paper scissors are in the spec (5.6, `spec/5-actions.md`), the stage in 9.8 (`spec/9-interface.md`). Part 2 adds three games to `BOARD_GAMES`, and the pet's choice then covers all four.
- After each round, the pet plays the same happy animation if the player succeeded, or the sad one if not.
- **When a game stops:** tic tac toe and number guessing stop as soon as their result is settled, either way, like rock paper scissors, once the round is over and the pet has reacted. Mental math always plays its 6 rounds: it is the shortest and gets harder, and 3 quick mistakes would otherwise be a fast +1 Happiness.
- **The success rates differ on purpose** (simulated 2026-12-22; careful = sensible but not thinking ahead, careless = taps anything allowed). Lengths simulated 2026-12-23, with 2 s per player move.

| Game | Best play | Careful | Careless | Length |
|---|---|---|---|---|
| Rock paper scissors (built) | 100% | 100% | 32% | ~33 s |
| Tic tac toe | 100% | 96% | 63% | ~36 s |
| Number guessing | 79% | 45% | 45% | ~53 s |
| Mental math | 100% | 100% | 10% | ~37 s |

**The same in the four games** (answers of 2026-12-23)
- The room, the Back button, the reactions, YAY! and AWW, one disc per round. The pet shows the plain face, whatever its statuses, but for its reactions. What can be tapped blinks. A tap at any other time does nothing.
- **Keys:** a first arrow shows where the keyboard is. Up from the top row goes to the Back button, down comes back. Enter or Space plays.
- **Debug panel:** choose the game the pet wants next (for one finished game, then random again), and show the running game's solution: the faces of rock paper scissors, the pet's number, the right answer. Tic tac toe has none.

**Tic tac toe** (the player must lose)
- The pet always starts, and **plays at random**, even when it could win (changed 2026-12-22: the player has to steer a clumsy pet into winning). A careless player can win or draw by accident.
- Success: lose 2 rounds out of 3. The game stops at the second loss, or once the player has won or drawn 2 rounds. A draw isn't a loss.
- LOSE! for 2 s. A white board like the cards, the pet a red X, the player a blue O. The pet plays in 1 s: a short pause, then its mark. Then the free squares blink softly.
- **A round's end:** a gold line crosses the three marks for 1 s (a draw: 1 s without a line), then the reaction.
- **Keys:** the arrows move over the squares, with a pale blue O where the player would play; 1 to 9 play a square, 1 at the top left.

**Number guessing**
- The pet thinks of a number from 1 to 10. It is drawn after the first guess, so the first guess is never right. (1 to 12 with 4 guesses was tried on paper and dropped on 2026-12-23: too easy, or needing 4 rounds out of 5.)
- A red up arrow means higher, a blue down arrow lower. The numbers ruled out disappear.
- 5 rounds, and each one goes on until the number is found. A round succeeds in **3 guesses or fewer**.
- Success: 3 rounds out of 5 (about 79% with the best play). The pet never guesses.
- GUESS! for 2 s. Ten white tiles in two rows of five. The pet's thought shows "?" for 1 s, then the arrow of the last guess, until the next one. The tapped number is yellow for 1 s, then the numbers ruled out vanish and the others stay in place.
- **Guesses left:** three yellow dots under the thought, one goes grey with each guess. After a third miss the round goes on, and its disc turns red only when the number is found.
- **Found:** the tile turns yellow and the number shows in the thought for 1 s, then the reaction.
- **Keys:** 1 to 9 guess that number, 0 guesses 10. The arrows skip the numbers gone, and the number under the keyboard is yellow.

**Mental math**
- 6 rounds: 2 additions, then 2 subtractions, of numbers from 1 to 20, then 2 multiplications of numbers from 1 to 10. Results can be negative.
- 3 answer cards in random order: the right one, one off by 1 to 3, one off by 5 to 10, above or below. A wrong answer can be negative whatever the operation.
- Success: 4 right answers out of 6, all 6 always played.
- SOLVE! for 2 s. The sum shows on a blackboard on the wall ("12 - 19 ="), and the cards 0.5 s later.
- **After an answer:** the chosen card rises, green if right, red if wrong; the right one turns green too. 1 s, then the reaction.
- **Keys:** arrows and Enter or Space only. 1 to 3 do nothing: with the cards 3, 12 and 7, pressing 3 would pick 7.

### Approach
- **One interface for the four games** (picked over a switch in the controller, which every game would make longer, and over one class per game, which would hide state): each game is a pure set of rules (`GameRules`) that the controller calls without knowing which game runs. Rock paper scissors moves to it first, alone, with no change in how it plays.
- **The save goes to version 33** although its fields don't change: a version 32 build would reject a save that names a new game and start a new egg, when a newer number makes it show the "newer save" notice.

---

## Milestone 12: cooking

### Decided
- One item in Food, available from birth. **The player chooses the recipe,** and small surprises happen inside it (a tomato rolls away, the pot boils over).
- **Cost:** 1 coin, 2 from the adult cake, and −0.5 Energy. **1 h cooldown.**
- **3 steps.** After each one the food is shown on a plate, with an **Eat** button. Going on with the next step hides it.
- **Hunger:** 1.5 after step 1, 2.5 after step 2, 3.5 after step 3.
- **It is a meal:** all the meal rules apply. Its Hygiene cost is the usual one (−1, then −0.5 30 min later), not added on top.
- Eating starts an ordinary meal action, with the dish and the existing bite animation.

| Step | Spaghetti al pomodoro | Burger | Fried rice |
|---|---|---|---|
| 1 | Pour water in the pot, turn on the stove (boils at once), put the pasta in. 2 s later: a plate of plain spaghetti | Turn on the stove, put the steak in the pan (cooked in 2 s), sauce in the buns, steak in the buns | Pour water in the rice cooker, then the rice, turn it on (cooked in 2 s) |
| 2 | Open a can of tomato sauce and pour it in the pot (1 tap), turn on the stove. Hot in 2 s: bubbles, a bit of steam | Tomato on the chopping board, chop (2 taps), add the cheese, add the tomato | Turn on the stove under the wok, pour the oil, stir with the spatula, pour the eggs, stir |
| 3 | Grate parmesan over it, pick basil leaves and put them on top | Lettuce on the chopping board, chop (3 taps), put it in the burger, add sauce | Pour the vegetables (carrot bits and peas), stir, chop the scallions (2 taps), put it all on the plated rice |

### To confirm

| Gap | Suggested default |
|---|---|
| When the coins, the Energy and the cooldown apply | When the meal is finished, like every action. Cancelling it while eating costs nothing |
| How long eating takes | 20 s, like the salad |
| When the food refusals are checked | When the cooking starts |

---

## Milestone 13: notifications

### Decided
- The phone can alert the player when the pet needs them, even with the game closed. This needs a small online program (a server): the phone tells it when to send the next alert.
- **The game stays on Netlify, and the alerts run on Cloudflare's free plan,** so a bug or a sudden crowd can never take the game offline. The simulation stays on the phone: the server only knows when to alert, never the pet.

| (checked 2026-12-19) | Netlify, free legacy plan | Cloudflare, free plan |
|---|---|---|
| Program runs | 125,000 a month per site | 100,000 a day |
| Alerts on time | A timer that checks who is due | One alarm per phone, at the exact moment |
| Past a limit | Every site of the account is paused, the game included, until a paid plan | Only the alerts stop, until midnight UTC |

- iPhone only allows notifications from the installed app, not from the browser.

### To confirm

| Gap | Suggested default |
|---|---|
| Which events alert | Hunger or Health getting low, and a finished job. Few, and never at night |
| How the player turns them on | A button, asked for once, off by default |
| The limits above | Check them again before building: free plans change |

**Before sharing the app widely or publishing it on the Play Store:** pets and installed apps are tied to the web address. Decide first whether to take a domain name of our own, which would let the game change host without losing pets.

---

## Considered and left out
- **Extra help for struggling players:** not needed for now. By hand from the rules, an adult with no coins and Hunger, Energy, Happiness and Hygiene all at 0 recovers for free in about 5 h: a bath, water, a walk (always succeeds at Happiness 0), sleep, then ketchup and a desk job. To watch in the user's tests: whether players find that route.
- **A bonus for regular therapy,** a choice of haircuts, picking the board game, a shelf of ingredients, no negative results in mental math.

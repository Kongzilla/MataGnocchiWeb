# New features: agreed design and roadmap

Agreed with the user on 2026-12-18, after a full review against the spec as of balance update 12. Milestones 6 to 11 are built; nothing else here is in the game yet. Milestone 13 was added on 2026-12-19.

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
| 11, part 2 (done) | Tic tac toe, number guessing, mental math (spec 5.6, 9.8) | The pet's choice then covers all four games |
| 12 | Cooking | The most new art |
| 13 | Notifications | Needs the installed app (6) and a small server. Independent of 7 to 12, so it can move earlier |

Each milestone, or part of one, gets its own branch, its own plan and its own pull request. Milestones 11 and 12 are big enough to split further.

---

## Minigames (milestone 12): shared rules

### Decided
- The rules every minigame shares are in the spec (5.1, `spec/5-actions.md`): never queued, time passes, a cancel is a free retry, the 3 min without input, what waits for its end and what interrupts it.
- **Full screen,** big objects and bold one-word commands in the look of WarioWare, with much more visual detail than the rest of the game. The pace stays calm, and **the pet stays visible**.
- The scene animates at the game's 500 ms per frame. Only what the player moves is smooth.
- **Three gestures:** tap, drag onto a target, rub back and forth.
- **Only the current step's items** are on screen, the next one blinking. No shelf.

### Approach
- **Simulation (built):** `minigames.ts` and the `minigame` save field (`docs/sim.md`, Actions). Cooking needs its id in `MINIGAME_IDS` and its own rules at the end.
- **UI (built for the board games):** each minigame is a pure set of rules (`GameRules`, `src/ui/minigame/game.ts`) with its own small generator from that seed; the controller never knows which one runs. Drag input comes from Pointer Events, and lives in `dom/`.

---

## Milestone 12: cooking

Agreed with the user on 2026-12-26.

### Decided: the rules
- **One item in Food,** Cooking, after the salad bowl, available from birth. It opens a minigame (spec 5.1): the player picks one of three recipes on its first page, then cooks it in 3 steps.
- **After each step the food is on a plate,** with an **Eat** button and its price. The next step's first item blinks beside it: using it hides the plate and goes on. After step 3, only Eat.
- **What a plate gives and costs,** the total and not a sum of the plates. The three recipes are equal:

| Eaten after | Hunger, young | Coins, young | Hunger, from the adult cake | Coins, from the adult cake | Eating takes |
|---|---|---|---|---|---|
| Step 1 | +1.5 | 1 | +1.5 | 1 | 10 s |
| Step 2 | +2.5 | 1 | +3 | 2 | 20 s |
| Step 3 | +3.5 | 2 | +3.5 | 3 | 30 s |

- **A finished recipe (step 3)** also costs 0.5 Energy, and takes 2 h off the workout cooldown by the burger's rules (spec 5.3): at most once per cooldown, bought and cooked meals together. All three recipes do it, so they stay equal.
- **Money:** 1 coin is enough to start. When the pet can't pay for the next plate, only Eat shows. The menu shows "1-2", or "1-3" from the adult cake, greyed out below 1 coin.
- **It is a meal:** all the meal rules apply, with the usual Hygiene cost. It is not an activity: no type rolls, and no type refuses it.
- **Eating is an ordinary action,** on the normal screen, with the dish and the existing bite animation. The coffee haste applies to it, not to the cooking. The coins, the Energy, the 1 h cooldown and the effects come when it is finished. Cancelling it costs nothing and loses the dish: a young pet's Cancel asks first ("Cancel?").
- **The refusals** are checked when the cooking starts, not at Eat.
- **It starts right at Eat:** a waiting birthday cake or collapse comes after the meal, so the price can't change in between. Leaving before Eat cancels everything, like the board games.
- **The craving (part 2):** a thought bubble on the recipe page shows the dish the pet wants, drawn at random. Finishing that recipe gives +0.5 Happiness (a normal gain: the types' caps apply). The next craving comes 6 h later.

### Decided: the recipes
T: tap, D: drag onto a target, R: rub back and forth. **×2** and **×3** are that many gestures.

| Step | Spaghetti al pomodoro (15) | Burger (15) | Fried rice (14) |
|---|---|---|---|
| 1 | Water in the pot (D), stove (T), pasta (D), 2 s, drain it on the plate (D) | Stove (T), steak in the pan (D), 2 s, sauce on the bun (D), steak on the bun (D) | Water in the rice cooker (D), rice (D), button (T), 2 s |
| 2 | The can over the pan (D), open it (T), stove (T), stir (R), 2 s, pour it over the pasta (D) | Tomato on the board (D), chop (T ×2), cheese (D), tomato (D) | Stove under the wok (T), oil (D), eggs (D), stir (R), the rice in the wok (D), stir (R) |
| 3 | The grater over the plate (D), rub the parmesan on it (R), basil leaves picked from the plant (D ×3), olive oil (D) | Lettuce on the board (D), chop (T ×3), lettuce (D), sauce (D) | Carrots and peas (D), stir (R), chop the scallions (T ×2), serve (D) |

- **No failing:** a wrong gesture does nothing, and an item dropped in the wrong place slides back.
- **A free moment in each recipe,** only for the look and never saved: as much parmesan as the player likes, the burger's sauce line drawn with a finger, the wok tossed.
- **Surprises,** 40% each, so 0 to 2 per meal: the recipe's own (the pot boils over: tap the stove; the tomato rolls away: tap it; the wok flames up: drag the lid on), and the pet taking a bite, in any recipe: it climbs on the worktop and eats, its hands on the edge of the dish (tap it).

### Decided: playing
- **Command words** (POUR!, HEAT!, ADD!, CHOP!, STIR!, GRATE!, SERVE!, OPEN!) stay until the gesture is done. SAVE! for the recipe's surprise, CATCH! for the pet's bite.
- **The Hunger bar under the plate:** orange for what the pet has, green for what the plate adds, and a small star where the finished recipe would bring it, empty until the recipe is finished, then yellow (changed after the first trials, 2026-12-26). Past the maximum, it stays on the last point.
- **Mouse and touch** always need the real gesture. **Keyboard:** Enter or Space does what blinks, left and right in turn rub, the arrows choose a recipe or Eat.
- **Backspace leaves a minigame,** like Escape, in the board games too.
- Nothing to drag starts near the screen's side edges, where phones have their back gesture.

### Decided: the look
- **More realistic than the rest of the game** (the user, 2026-12-26): shades and highlights, light from the upper left, cast shadows, the worktop seen from above in perspective. Not isometric: the pet faces us.
- **The pet** watches from behind the worktop in a chef's hat (the béret and the headband put aside), with its usual look and statuses. It reacts to the surprises and the plates.
- **Eat and every other button** use the bold letters of the Back button.
- **Outlines:** each object in a darker shade of its own color. The pet and the buttons keep black.
- **The dishes:** the spaghetti is a loose nest of thin strands, in bundles that cross at different slants, under plenty of sauce that drips a little down the sides, with parmesan and basil leaves turned different ways. The fried rice has carrot cubes, peas and omelette flakes spread up to the edge and a small, uneven handful of scallions on top, in a white bowl with a blue traditional Chinese pattern.
- **The parmesan** is a wedge with its rind, rubbed on a standing grater. **The basil** grows in a small pot.
- **The kitchen:** a bottle of oil and one of wine stand with the spices on the wall shelves. The knife is a chef's knife, lying on the board with its handle towards us, its point away and its cutting edge on the left.
- The cooking stage gets its own shaded colors, an exception to spec 7.1 (one shade and one highlight per material), like the Mona Lisa. The dish the pet eats on the normal screen keeps the style of the other meals.

### Decided: the work
- **Part 1:** the shared code (dragging, rubbing, Backspace), the kitchen, the rules, the save (version 34: the dish being eaten and its step) and spaghetti, with no recipe page. Spaghetti is first built with plain rectangles, for the user to try on a phone, before any art.
- **Part 2:** the burger, fried rice, the recipe page and the craving.
- Dragging needs two things the stage doesn't have (`dom/minigame.ts`): the end of a drag outside the stage, and `pointercancel`.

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

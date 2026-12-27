# New features: agreed design and roadmap

Agreed with the user on 2026-12-18, after a full review against the spec as of balance update 12. Milestones 6 to 11 and part 1 of milestone 12 are built; nothing else here is in the game yet. Milestone 13 was added on 2026-12-19.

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
| 12, part 1 (done) | The kitchen, its gestures, the plates and spaghetti (spec 5.1, 5.3, 7.1, 9.3, 9.8) | It pays for the shared code and the style |
| 12, part 2 | The burger, the fried rice, the recipe page and the craving | The most new art |
| 13 | Notifications | Needs the installed app (6) and a small server. Independent of 7 to 12, so it can move earlier |

Each milestone, or part of one, gets its own branch, its own plan and its own pull request.

---

## Milestone 12, part 2: cooking, the other recipes

Agreed with the user on 2026-12-26, its open points on 2026-12-27. Part 1 is in the spec (5.3, 9.8), with its art in `sprites/cooking.md` and its code in `ui.md` (Minigames): what holds for the spaghetti holds for every recipe, and isn't repeated here.

### Decided: the rules
- **The recipe page:** Cooking opens on it, and the player picks one of three recipes. The dish the pet craves is the one at the front (the burger without a craving). On a keyboard, the arrows choose. Hidden, it waits 3 min like the rest of the kitchen, and shows the same craving on return.
- **Back,** Escape and the phone's back gesture leave the kitchen at any moment: they never return to the recipe page.
- **The three recipes are equal:** the same plates, prices, Hunger, eating times and finished-recipe effects (spec 5.3).
- **The craving:** a thought bubble on the recipe page shows the dish the pet wants, drawn at random when the kitchen opens. It stays until the pet has finished eating that dish, cooked to step 3: leaving, cancelling the meal, another recipe or a reload don't change it.
- **A craving met** gives +0.5 Happiness (a normal gain: the types' caps apply) at the end of that meal. The bubble comes back with a heart at the finished plate, for that dish only.
- **The next craving** comes 6 h after the end of that meal, even if Happiness was already at its limit. It is one of the other two dishes. Until then there is no bubble. A new pet has a craving from its first visit.
- **The save** goes to version 35: the dish wanted, and when the last craving was met. An old save gets a craving at its next visit.

### Decided: the recipes
T: tap, D: drag onto a target, L: draw a line of sauce, R: rub back and forth, always 6 strokes, S: toss the wok, twice at least. **×3** is three gestures. The spaghetti has 18: it had 15, and felt too easy beside the other two once they were done, so on 2026-12-27 the user added stirring the pasta, draining it over the sink, and salt in the sauce before it is stirred. The user tried them in plain shapes on 2026-12-27 and asked for the flip, the third chops, the lines of ketchup, the tosses and the soy sauce: the burger and the rice felt short beside the spaghetti.

| Step | Burger (19) | Fried rice (21) |
|---|---|---|
| 1 | Stove (T), steak in the pan (D), 2 s, flip (T), 2 s, ketchup on the bun (L), steak on the bun (D) | The rice in the water of the cooker's pot (D), wash (R), drain over the sink (D), clean water (D), button (T), 2 s |
| 2 | Tomato on the board (D), chop (T ×3), cheese (D), tomato (D) | Oil in the wok (D), stove (T), eggs (D), stir (R), the rice in the wok (D), stir (R), toss (S) |
| 3 | Lettuce on the board (D), chop (T ×3), lettuce (D), ketchup (L), mustard (L), the top bun (D) | Carrots and peas (D), stir (R), soy sauce in the wok (D), toss (S), chop the scallions (T ×3), serve (D), the scallions on top (D) |

- **The burger's top bun:** on plates 1 and 2 it comes by itself, and lifts off when the player goes on. At the end the player puts it on, so the lines of sauce stay in view until then.
- **The oil comes before the stove** in the rice's step 2 (changed 2026-12-27): at plate 1 the bowl stands where the stove goes, so the next step must start with something beside Eat.
- **The rice's bowl** fills by itself after steps 1 and 2. Picking up the carrots and peas brings the wok back with the rice in it.
- **A free moment in each recipe,** only for the look and never saved, like the parmesan:
  - The ketchup and the mustard draw wherever the finger goes on the bottom bun or the lettuce, until they are let go. On a keyboard, Enter draws a zigzag.
  - The tosses go on for as long as the player holds the wok, past the two the recipe asks for; letting go ends them.
  - While the wok is held before serving, each quick move up tosses the rice. Letting it go away from the bowl tosses it too, as the wok slides back. On a keyboard, left and right do it.
- **Surprises,** 40% each: the recipe's own, and the pet's bite, as in the spaghetti.
  - The tomato rolls slowly off the board before the first chop and stops at the front of the worktop (CATCH!): tap it, while it rolls too.
  - The wok flames up once the rice is in it, before the last stir of step 2 (SAVE!): drag the lid on. The lid appears only then.
- **The knife** follows the pointer over the board once the food is on it, seen from above so that only the thin back of its blade shows, and goes back to its place when the pointer leaves.
- **The soy sauce** goes in the wok, and the tosses mix it in: the rice turns golden (changed 2026-12-27: it was poured on the full bowl at the end). The rice is fried in a plain, yellow oil, not in olive oil.
- **Washing the rice** (the user's wish, 2026-12-27): it is rubbed in the cooker's own pot until its water turns milky, then the pot is lifted out and tipped over a sink, as it is really done, over a sieve or a bowl whose water vanishes. The pot has its first water in it from the start.
- Five more command words: CHOP!, FLIP!, TOSS!, WASH! and DRAIN!.

### Decided: the look
- **The burger** keeps the size and the place of its draft, on a plate, but not its drawing: the user finds that its layers lack detail, texture and volume (2026-12-27). It is drawn again, seen a little from above, at the plate's own angle (8.B of the sketches). The lettuce is three large leaves with curly edges, each turned its own way, that fit together to make its bed, not one round leaf.
- **The fried rice** has carrot cubes, peas and omelette flakes spread up to the edge, on a slightly uneven mound, and a generous, uneven handful of scallions at its top, in a white bowl with a blue traditional Chinese pattern.
- **The knife** is a chef's knife, lying on the board with its handle towards us, its point away and its cutting edge on the left.
- **The board** keeps its draft's size when the stage is upright, and the plate comes below it after the chopping. Sideways it is a little less deep.
- Everything else follows the kitchen of part 1. The dishes the pet eats on the normal screen keep the style of the other meals: the burger in both hands, like the bought one, and the rice from its blue bowl with chopsticks.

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

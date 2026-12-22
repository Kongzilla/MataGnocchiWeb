# New features: agreed design and roadmap

Agreed with the user on 2026-12-18, after a full review against the spec as of balance update 12. Milestones 6 to 9 and part 1 of milestone 10 (illness) are built; nothing else here is in the game yet. Milestone 13 was added on 2026-12-19.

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
| 10, part 2 | Fame | A new stat and a new job |
| 11 | Board games | First minigames: they pay for the shared minigame code. Start with rock paper scissors, which reuses the existing faces |
| 12 | Cooking | The most new art |
| 13 | Notifications | Needs the installed app (6) and a small server. Independent of 7 to 12, so it can move earlier |

Each milestone, or part of one, gets its own branch, its own plan and its own pull request. Milestones 11 and 12 are big enough to split further.

---

## Milestone 10, part 2: fame

### Fame: decided
- **Fame** is a new stat from 0 to 5, starting at 0, shown on the stats screen only from the adult cake.
- **Influencer**, a new job from the adult cake: 8 min, 1 h cooldown. It costs −0.5 Hygiene and −0.5 Hunger, no Energy.
- **Pay:** 1 coin per full point of fame, counted before the roll. Below fame 1 a stream pays nothing, on purpose: the path is thankless at first, and very rewarding later (high risk, high maintenance, high reward). The first stream gets no guaranteed climb.
- **One roll per stream,** one result at most:

| Fame | Viral (+1) | Climb (+0.5) | Bad buzz (−0.5) |
|---|---|---|---|
| 0 | 5% | 15% | – |
| 1 | 7% | 19% | 10% |
| 2 | 9% | 23% | 10% |
| 3 | 11% | 27% | 10% |
| 4 | 13% | 31% | 10% |
| 5 | 15% | 35% | 10% |

  Viral gains 1% and the climb 2% per 0.5 fame. Bad buzz is a flat 10%, only from fame 1.
- **Burnout:** at fame 5, each stream also costs 0.5 Happiness.
- **Busking** can raise fame too, only from the adult cake: 5%, +2% per 0.5 **Art** (25% at Art 5), for +0.5. A talented busker gets noticed.
- **Decay:** −0.5 for every 12 h without a stream. The count starts at the adult cake and runs asleep too. Only streaming resets it.
- A sick pet (4.10) can stream, like the other jobs.
- **Job level** (spec 5.8): fame × 2.
- **Inherited** like the other trained stats: +0.5 from fame 4 or 4.5, +1 at 5.
- Coffee haste doesn't apply (it is work). At Hygiene 0 every type refuses, the artistic type included.
- The median pet reaches fame 5 in 29 streams (17 for the luckiest 10%, 49 for the unluckiest), without busking.

### How long it takes (simulated 2026-12-22)
A regular pet doing arts whenever it can from birth, busking and streaming from the adult cake. Each check-in queues every action that is ready; check-ins drift by up to 20 min and 1 in 10 is skipped. By the adult cake such a pet has Art 4 (median; 20% have Art 5, 93% of artistic pets). Times count from the adult cake. The goal: reachable well before age 80, and fast only for someone who plays all day.

| Player | Fame 5 (median) | Pet's age then | Reached by age 60 |
|---|---|---|---|
| Perfect: back the minute each action is ready | 1.0 day | 32 | almost all |
| No job, every hour, 15 h awake | 2.1 days | 45 | 91% |
| Office job: every hour before and after it, 4 times during it | 2.7 days | 53 | 71% |
| Every 2 h, 14 h awake | 2.6 days | 51 | 75% |
| 5 times a day | 4.1 days | 69 | 29% |

The 1 h cooldown starts when the 8 min stream ends, so a player who comes every hour often finds it not ready yet: only one who comes back at the exact minute gets the 1-day pace. With busking at +1% per 0.5 Art instead, the 5-times-a-day player's median rose to age 79, too close to 80. The pet's own needs (meals, baths, its sleep) slow every row a little more.

### Looks: decided
- **The influencer** (a long loop, two parts): one desk scene, the pet seated behind a desk facing the player, the gaming chair's headrest behind it. A keyboard and a mouse low on the desk, under the mouth; a desktop monitor turned to the side so it never covers the face; a ring light, a studio microphone, and a webcam or a DSLR-looking camera. It loops between typing and using the mouse while talking, and playing a video game on the computer while talking. Distinct from the video games activity (chair facing the player, a controller, the TV beside it, no desk).
- **The stream's result** shows when the pet is back home, like the cure (spec 5.7): a climb gives blue thumbs up and small blue "subscriber +" icons (a minimal person with a plus); viral gives stars and more blue "subscriber +"; bad buzz gives red thumbs down and red "subscriber −". Nothing shows when nothing happened.
- **Fame shows outside the job** (look only, no rule): from fame 3 the busking passers-by turn around or raise a phone; at fame 5 the pet wears sunglasses on outings.

### To confirm
Nothing yet. Left out: a passer-by asking for an autograph on an idle side trip (too much).

---

## Minigames (milestones 11 and 12): shared rules

### Decided
- Minigames can't be queued (5.1).
- **Full screen,** big objects and bold one-word commands in the look of WarioWare, with much more visual detail than the rest of the game. The pace stays calm, and **the pet stays visible**.
- The scene animates at the game's 500 ms per frame. Only what the player moves is smooth.
- **Three gestures:** tap, drag onto a target, rub back and forth.
- **Only the current step's items** are on screen, the next one blinking. No shelf.
- Time keeps passing. Cancelling, leaving or closing the game means nothing happened: no cost, no effect, no cooldown.

### Approach
- **Simulation:** a "minigame running" state. The pet is busy, with no duration, so it can't doze off and a birthday cake waits. Leaving the page is already a simulation event, and it cancels the minigame. Starting draws one seed from the RNG. One command ends it, with the result.
- **UI:** each minigame is a pure module with its own small generator from that seed, tested like the other pure modules. Drag input comes from Pointer Events, and lives in `dom/`.
- **Needs:** a save migration, and a check of every place that assumes "busy" means "a timed action".

---

## Milestone 11: board games

### Decided
- One item in Activities, available from birth. Free, 1 h cooldown.
- **+1 Happiness** at the end, **+0.5 more if the player succeeds.** It can go past a type's Happiness cap **by 0.5 at most** (depressive 3.5, hyperphagic 4.5): the player's attention gets through.
- It counts as an **activity**: the type rolls and refusals apply. The artistic type can play.
- It restarts the old pet's Intelligence timer (spec 4.7), like reading and video games.
- No coffee haste or Happiness pace, since it has no duration.
- **The pet chooses the game,** at random. If the player cancels, it wants the same one next time.
- After each round, the pet plays a happy animation if the player succeeded, a sad one if not.

**Rock paper scissors** (the player must lose)
- The pet uses 3 expressions out of 4, drawn for the game: depressed, happy (blush and smile), tired, wired. Each is tied to one sign for the whole game.
- Each round, the pet starts neutral, blinks the expression twice, **then** the player picks a card, and the pet plays its sign.
- Success: lose 3 rounds out of 6. A tie uses up a round. The game stops at the third loss.

**Tic tac toe** (the player must lose)
- The pet always starts. It takes a winning square when it has one, and otherwise plays at random.
- Success: lose 2 rounds out of 3. The game stops if the player wins the first 2. A draw isn't a loss.

**Number guessing**
- The pet thinks of a number from 1 to 10. It is drawn after the first guess, so the first guess is never right.
- A red up arrow means higher, a blue down arrow lower. The numbers ruled out disappear.
- 5 rounds, and each one goes on until the number is found. A round succeeds in **3 guesses or fewer**.
- Success: 3 rounds out of 5 (about 79% with the best play). The pet never guesses.

**Mental math**
- 6 rounds: 2 additions and 2 subtractions of numbers from 1 to 20, then 2 multiplications of numbers from 1 to 10. Results can be negative.
- 3 answer cards in random order: the right one, one off by 1 to 3, one off by 5 to 10.
- Success: 4 right answers out of 6.

### To confirm

| Gap | Suggested default |
|---|---|
| The active type at Energy > 3 | Refuses, like video games |
| Tic tac toe after 2 losses, or when success is out of reach | Stops at once, like rock paper scissors |
| Does the player see which expression means which sign | No: finding out is the game |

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

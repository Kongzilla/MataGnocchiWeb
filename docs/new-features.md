# New features: agreed design and roadmap

Agreed with the user on 2026-12-18, after a full review against the spec as of balance update 12. Nothing here is in the game yet. Milestone 13 was added on 2026-12-19.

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
| 7 | Adult and old age rules, therapy | Small changes to existing rules |
| 8 | The action queue | Changes the busy rules and the layout once, before many actions are added |
| 9 | Outings, healing, gardening and meditation | Ordinary timed actions: mostly art |
| 10 | Illness and fame | New systems. Illness needs the hospital and the vitamins |
| 11 | Board games | First minigames: they pay for the shared minigame code. Start with rock paper scissors, which reuses the existing faces |
| 12 | Cooking | The most new art |
| 13 | Notifications | Needs the installed app (6) and a small server. Independent of 7 to 12, so it can move earlier |

Each milestone gets its own branch, its own plan and its own pull request. Milestones 9, 11 and 12 are big enough to split further.

---

## Milestone 7: adult and old age rules, therapy

### Decided

**Therapy:** the cooldown goes from 9 h to 4 h, for every age. Nothing else changes.

**Adult, to the end of its life:**
- **Energy decay** is 15 min slower: 90 → 105 min, and 105 → 120 min at Fitness 5. The cuts for Hunger 0 and the coffee rush still apply.
- **Happiness decay** is faster awake, unchanged asleep. Time to lose 0.5:

| | Normal | Hygiene < 2 | Hunger 0 | Both |
|---|---|---|---|---|
| Awake, young (today) | 6 h | 5 h | 4 h | 3 h |
| Awake, adult and old | 4 h | 3 h | 2 h | 1 h |
| Asleep, every age (today) | 6 h | 6 h | 5 h | 5 h |

- **Low Energy:** below Energy 2, the slow regen (H1b) is replaced by a loss of 0.5 Health every 6 h, **whatever the Hunger and the Happiness**. It has its own timer, separate from the regen's. Like H1b, it counts awake and asleep.

**Old:**
- The low-Energy loss comes every 4 h instead of 6 h.
- Fitness decays after 12 h without exercise instead of 24 h.
- Intelligence loses 0.5 for every 12 h without an activity that gives Intelligence. The timer is paused while the pet sleeps.

### To confirm

| Gap | Suggested default |
|---|---|
| What resets the Intelligence timer | A completed reading, or a nerd's extra roll that succeeds |
| When the Intelligence and the shorter Fitness timers start | At the old cake: an earlier start doesn't cost a point at once |

**Balance note:** this milestone makes adult life harder, and the new sources of Happiness only arrive in milestone 9. Therapy at 4 h softens it meanwhile. The user will tune by playing.

---

## Milestone 8: the action queue

### Decided
- From the adult cake, the player can queue **1 action**, and **2 from Intelligence 4**.
- **The frame** sits below the two main buttons, as wide as both together. From the adult cake it is **always visible**, with empty slots, so the menu under it never jumps.
- An item shows only its action's icon. The current action is highlighted.
- Clicking a queued item removes it.
- The actions menu stays usable while the pet is busy. The actions are greyed out because of the queue only when it is full.
- **When an item's turn comes** and it can't be done (not hungry, for example), the pet says no (the head shake) and the item is removed.
- **Cancel** stops only the current action, and the next one starts.
- A birthday cake plays between two actions.
- Falling asleep, a collapse or death clears the queue.
- Dropping below Intelligence 4 removes the second item.
- Minigames can't be queued.

### To confirm

| Gap | Suggested default |
|---|---|
| Going to bed and the power nap in the queue | Bed can't be queued. A nap can, and it doesn't clear the queue |
| An action on cooldown, or too expensive, when the player wants to queue it | Greyed out as today |
| The next item when the player is away | It starts as usual. A refused one is removed without its head shake |
| An item that became unaffordable when its turn comes | Same as a refusal: head shake, removed |
| Where Cancel goes, since Actions must stay available while busy | On the highlighted current action in the frame |

---

## Milestone 9: outings, healing, gardening and meditation

### Decided

**Menu:** a new **Outings** category, shown from the adult cake: restaurant, cinema, drinks with friends, barber, spa. Vitamins and hospital go to Healing, gardening and meditation to Activities.

| Action | From | Duration | Cooldown | Price | Effects |
|---|---|---|---|---|---|
| Restaurant | Adult | 3 min | 3 h | 6 | Hunger filled to 0.5 over its maximum, +1 Happiness, −0.5 Energy, the meal's Hygiene cost (−1, then −0.5) |
| Cinema | Adult | 10 min | 6 h | 4 | +1.5 Happiness, +1 Hunger, −0.5 Energy |
| Drinks with friends | Adult | 16 min | 15 h | 5 to 10, random | +1 to +2 Happiness, −0.5 to +1.5 Energy, −1 to +2 Hunger (each random), −0.5 Health |
| Barber | Adult | 10 min | 24 h | 12 | A new random haircut, +1 Happiness |
| Spa | Adult | 20 min | 12 h | 10 | +2.5 Energy, +1.5 Happiness, +1 Health |
| Vitamins | Adult | 5 s | 6 h | 6 | +1 Health, and 6 h of protection (below) |
| Hospital | Adult | 40 min | 9 h | Free | +1 Health, cures an illness (milestone 10) |
| Gardening | Old | 6 min | 2 h | Free | +0.5 Health, +0.5 Happiness |
| Meditation | Old | 20 min | 3 h | Free | +1 Health, +1 Happiness |

**Intelligence timer** (spec 4.7): a completed meditation restarts the old pet's 12 h, like reading and video games.

**Happiness caps.** Each type has one reason that gets past its cap: *care and connection* for the depressive type, *indulgence* for the hyperphagic type.

| Source | Past the depressive cap (3) | Past the hyperphagic cap (4) |
|---|---|---|
| Barber | Yes | No |
| Restaurant (the +1 and the overflow's +0.5) | No | Yes |
| Drinks with friends | No | Yes |
| Meditation | Yes | Yes |
| Cinema, spa, gardening | No | No |

**Coffee haste** (spec 5.1) halves all of these. **The Happiness pace** (spec 5.6) applies to gardening (8, 6 or 4 min) and meditation (26, 20 or 15 min), not to the outings or the healing.

**Restaurant**
- It is a **meal**: refused at Hunger 5 and at Happiness ≤ 1 (unless Hunger < 1), and at the anorexic cap.
- Going 0.5 over never costs Fitness (an overeat starts at 1 point), but it counts as an overflow. Hyperphagic: +0.5 Happiness more. Anorexic: −0.5, so +0.5 in total.

**Cinema:** the popcorn is **not a meal**: a full or sad pet can go, and there is no Hygiene cost, overeating or overflow effect. The anorexic hard cap still holds.

**Drinks with friends**
- Needs at least 10 coins. The menu shows "5-10".
- The Hunger is applied after the Happiness, because of the anorexic cap.

**Barber**
- The new haircut is random, and never the one the pet has. The high price is on purpose: most players should keep their pet's own haircut.

**Vitamins**
- For 6 h they stop every passive Health loss except the illness's own, and they block illness (milestone 10).

**Hospital:** allowed at Health 5 only if the pet is ill.

### What they look like
- **Restaurant:** one of three loops, picked at random for the whole meal.
  - Italian: pasta, a glass of wine, ice cream.
  - Asian: tempura, ramen, a beer.
  - Mexican: nachos with two dips (guacamole and salsa), a taco, an agua fresca.
- **Cinema:** dark (the night filter, without the moon), a few rows of empty red seats, the screen's light flashing on the pet. It eats from a theater popcorn box, then drinks a soda. Its eyes loop between normal, drooping and sad, and screwed shut with the mouth open. The flashing light is drawn after the filter, so it stays bright.
- **Drinks with friends:** an evening café terrace with string lights. The pet sits in the middle behind a small round table, a friend on each side: **two gnocchis**, one male, one female, with random haircuts and types, different each time. Each one has a random drink: soda, coffee, beer or wine. They chat, clink glasses, sip, then one tells a joke and they all laugh.
  - The friends keep the body color of their own type. The paler depressive pet may then be recognized beside them: the user accepts this, since it is meant to be a distinguishable trait. It is an exception to the "never a gnocchi" rule of the doctor and the passers-by (spec 5.7, 5.8), which stays for them.
- **Barber:** the pet sits in a barber chair facing us. Sinks and shampoo bottles behind it, and a mirror elsewhere, **not right behind the pet**, drawn with a plain thick "glass" reflection (it never shows the pet). The hairdresser is a round ravioli standing behind the pet. Two sub-sequences: cutting, with bits of hair flying, then a blow dryer, the pet's eyes screwed shut (> <), its hair still.
- **Vitamins** take the doctor's current icon, and the doctor gets a stethoscope.

### To confirm

| Gap | Suggested default |
|---|---|
| Steps and odds of the random ranges (drinks) | Steps of 0.5 (1 coin for the price), all values as likely |
| The drinks' Hunger roll and the meal rules | Like the popcorn: not a meal |
| Too dirty (Hygiene 0) | Refuses the outings, gardening and meditation, like an activity. Never the hospital or the vitamins |
| Do gardening and meditation get the type rolls and the nerd's +5 min | Yes: they are activities |
| When the cinema's Hunger is applied | After the Happiness, like the drinks |
| Do vitamins stop the collapse's −1 Health (H5) | No: it is an event, not a decay |
| Looks of the spa, vitamins, hospital, gardening and meditation | Draft with the user |
| The friends' "male" and "female" looks | By haircut. Draft with the user |

---

## Milestone 10: illness and fame

### Illness: decided
It is meant for **diligent players**: it targets a well-kept pet on purpose, to break the routine. The chance grows with age because an older pet has more money and skills to recover. About 2.5 illnesses in a 72-year life and 4.2 in a 96-year one, if the pet always qualifies.

1. **Trigger:** from the adult cake, Health **and** any 3 of Happiness, Energy, Hunger and Hygiene stay above 3 for 6 h. The three can change during the 6 h: if one drops as another rises, the count goes on.
2. **Roll:** when the 6 h are up, 10%, +1% per 2 years over 20. Then the count starts again.
3. **Sneezing:** a pet that catches it sneezes first. The illness strikes at a random moment between 1 h and 2 h later. Vitamins taken before that prevent it.
4. **Strike:** −1 Health, and −2 in one of the three qualifying stats, at random.
5. **While ill:** −0.5 Health every 3 h, and **no passive Health regen**.
6. **Cure:** the doctor or the hospital, nothing else.
7. **Immunity:** 12 h after a cure.

**Look:** a small, cute skull and bone at the top right, where the head shake's × goes. It hides while the × shows, then comes back. The pet has the sad eyebrows.

### Fame: decided
- **Fame** is a new stat from 0 to 5, starting at 0, shown on the stats screen only from the adult cake.
- **Influencer**, a new job from the adult cake: 8 min, 1 h cooldown. It costs −0.5 Hygiene and −0.5 Hunger, no Energy.
- **Pay:** 1 coin per full point of fame, counted before the roll.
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
- **Busking** can raise fame too: 5%, +2% per 0.5 fame, for +0.5.
- **Decay:** −0.5 for every 12 h without a stream, from the adult cake. Only streaming resets it.
- **Job level** (spec 5.8): fame × 2.
- **Inherited** like the other trained stats: +0.5 from fame 4 or 4.5, +1 at 5.
- Coffee haste doesn't apply (it is work). At Hygiene 0 every type refuses, the artistic type included.
- Simulated with perfect play, the median pet reaches fame 5 in 30 streams (17 for the luckiest 10%, 49 for the unluckiest), about 2 days of real time.

### To confirm

| Gap | Suggested default |
|---|---|
| Must the stats stay above 3 during the sneezing | No: once it sneezes, only vitamins stop it |
| Sneezing while the player is away | It waits: at least 1 h of it is left when the player returns |
| Which stats the −2 can hit when all 4 are above 3 | Any of the 4 |
| Does "no regen while ill" cover the salad and the vitamins | No: only the passive regen |
| Does the immunity also start when vitamins prevent an illness | No |
| Can busking raise fame before the adult cake, when fame is hidden | No |
| The look of the influencer job | Draft with the user |

---

## Minigames (milestones 11 and 12): shared rules

### Decided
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

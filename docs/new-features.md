# New features: agreed design and roadmap

Agreed with the user on 2026-12-18, after a full review against the spec as of balance update 12. Milestones 6 to 12 are built; nothing else here is in the game yet. Milestone 13 was added on 2026-12-19.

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
| 12, part 2 (done) | The burger, the fried rice, the recipe page and the craving (spec 5.3, 9.8) | The most new art |
| Before 13, part 1 (done) | Adjustments: debug tools, cake, therapy, outing prices, doctor, hospital (spec 5.3, 5.7, 5.9, 6, 8.2) | Asked after milestone 12. The debug tools make the rest faster to test |
| Before 13, part 2 (done) | Adjustments: petting, perfume, the icons beside the bars (spec 4.3, 4.4, 5.5, 7.1, 9.1, 9.2, 9.3) | Asked after milestone 12 |
| Before 13, part 3 (done) | Adjustments: looks (spec 5.6, 7.1, 8.3, 9.1, 9.2, 9.3, 9.6) | Asked after milestone 12 |
| 13 | Notifications | Needs the installed app (6) and a small server. Independent of 7 to 12, so it can move earlier |

Each milestone, or part of one, gets its own branch, its own plan and its own pull request.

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

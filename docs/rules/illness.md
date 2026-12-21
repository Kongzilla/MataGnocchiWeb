# Illness rule notes

Milestone 10, part 1 (spec 4.10, 5.7; `src/sim/illness.ts`, `ILLNESS` in `constants.ts`). Agreed with the user on 2026-12-21.

## Catching it
- **The count** is the conditional `illnessCount` timer. "Not well enough" is in `isPaused` (`illnessQualifies`), never in `currentPeriod`: there it would reset the count, and bot players showed that almost nobody but a non-stop player would then ever see an illness. `currentPeriod` is null (a reset) before the adult cake and while the pet sneezes, is ill or is immune.
- **It follows the adult cake,** not the age; the chance follows the age in years (`illnessChance`).
- `checkIllness` is the first state check of the minute: the strike if its moment has come, else the count and its roll. One number is drawn on a miss, a second (the moment, 60 to 120 min) only on a hit, and nothing while the count runs. So any adult that is well for 6 h draws a number of its own: a test that needs a fixed sequence of random numbers keeps a stat at 3, or sets them again.
- **Away** (`Sneezing.seen`): an illness that nobody saw coming never strikes. The first return sets `seen` and moves `strikesAt` to an hour later at the soonest (`seeSneezing`, in `setAway`, after the catch-up). Only the first one: with every return, short and frequent visits would keep the pet safe for ever.
- **Stopping it** (`stopSneezing`): vitamins at their completion, or a completed doctor's visit, which also gives the immunity. The doctor lets a sneezing pet in at Health 5, so a player can use it as a test for the sneezing at exactly Health 5 (known, left as it is).

## The strike and the cap
- **The strike** (`strike`): Health, then the two others, then the main stat, then the caps. The order only matters when a Happiness loss lowers another cap (the anorexic Hunger, a sad pet's Energy): the small losses come first, so they are not taken from an already cut stat. It draws the main stat, then which of the three others is spared; when the Happiness is protected there are only two others, so nothing is drawn for them.
- **It never kills, collapses or ends a life:** each loss stops at its floor (`lose`: Health 0.5, Energy 0.5, the others 0), so nothing overflows, and `happinessKeepsAlive` spares an old pet's Happiness.
- **The cap is "2 points lower", not "at 2"** (the user's correction): `illnessCap` is 3 for the struck stat (`s.ill`). It is one of the caps of `statCap`, `energyCap` and `hungerMax`, so every rule that reads those, and the bars, follow it. The lowest cap wins; the 2 points don't come off the lower ones.
  - Waking a pet at its capped Energy costs nothing without a rule of its own: the tired wake is at 2 or less. The bed needs Energy < 3, so the player never puts a pet in bed at its cap.
  - The meal rules (`eat`, `dine`, the anorexic refusal) read `hungerMaxAt`, the usual maximum: no overeat and no hunger overflow comes from the illness's cap. The restaurant always overflows the usual maximum, so the types feel it, ill or not.
- **Refused at the cap** (`ill-capped`, head shake), so that no coins are wasted: every meal at the capped Hunger, therapy at the capped Happiness (the user's agreement; the other paid treats give something else too). A bath and a power nap stay allowed, as at 5.

## The cure
- `cureIllness` runs before the visit's own Health, on the pet as it is at the end of the visit: an illness that struck during it is healed. Immunity only comes with a cure.
- The debug panel's Healthy again is not a cure: no immunity, no event.

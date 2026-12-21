# Illness rule notes

Milestone 10, part 1 (spec 4.10, 5.7; `src/sim/illness.ts`, `ILLNESS` in `constants.ts`). Agreed with the user on 2026-12-21.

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

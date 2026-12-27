# Petting and perfume rule notes

Agreed with the user on 2026-12-27 (spec 4.3, 4.4, 5.5; `tests/sim/care.test.ts`).

## Petting
- **Hidden:** no label, tooltip or cursor tells the player. Only the debug panel names it, and its "Reset cooldowns" ends the wait.
- **Who does what:** the UI counts the taps, on real time, and plays the reaction. The third tap sends `petThePet`, which owns the Happiness and the wait (`pettingReadyAt`). During the wait it answers `petted-lately`: no head shake, no heart.
- **One random number,** the wait, drawn only when the Happiness is given. A refused petting draws none.
- At the Happiness cap it still counts: the `petted` event, so the heart, and the wait.

## Perfume
- **One question,** `isPerfumed(s, at)`, asked at the moment of each loss: an action's end (`loseHygiene`), the time a meal's later loss falls due (not the minute that applies it), and the minute step for the decay (`isPaused`). At the exact end of the 3 h, it is over.
- **The action** is all-or-nothing like the vitamins: the coin, the 3 h and the 5 h of cooldown all come at its end. `perfumedUntil` is set, never added to. It needs no Hygiene check, so it is never refused, only `unaffordable`.
- **What isn't covered:** an illness striking the Hygiene, which changes the stat on its own (`illness.ts`). A new Hygiene cost of an action must go through `loseHygiene`.

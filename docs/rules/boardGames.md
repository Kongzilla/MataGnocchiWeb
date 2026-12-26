# Board games: the rules agreed with the user

The rules are in the spec (5.6, `spec/5-actions.md`; the keys in 9.8, `spec/9-interface.md`). This holds what it leaves open, and why the games are the way they are.

## All the games
- **Leaving a minigame always cancels it** (Back, the keys, the back gesture, closing the page), even while its last word (YAY! or AWW) shows, up to 6 s after the last pick, or rounds after the one that settled it (the user's decision at the final review of milestone 11, part 1, over counting the result). A free retry after a failure is fine: the player pays with their own time and attention. To stay consistent, a win left early is lost too.
- **A hidden page isn't leaving** (the user's change after playing on a phone: switching tabs or the screen going off lost the dish, then the same rule for the board games). `setAway(true)` leaves the minigame running, so the pet stays busy: no away bedtime meanwhile. The 3 min are the UI's: `comeBack` (`controller.ts`) ends it at the moment they ran out, before the rest of the catch-up. A board game left with nothing more to play (its last words) counts, from the moment the player left: a visible page would have finished it. Coming back in time counts as an input. The play is only in the page's memory, so a closed or discarded page loses it.
- **Board games** (milestone 11, `minigames.ts`): `finishBoardGame` gives +1, or +1.5 as **one** gain on a success (source `boardGames`: the caps 3.5 and 4.5 stop the whole of it, agreed with the user), then `activityTypeRoll` (one number for the depressive and the nerd), then `restartIntelligenceDecay`, then the 1.5 h cooldown (1 h at first; the user's change). An activity for the refusals (`too-energetic`, `too-dirty`, the artistic type's Hygiene-0 pass doesn't cover it), but not in `ACTIVITIES`: it has no duration, so no pace, no nerd's 5 min and no coffee haste. The artistic type can play, unlike video games.
  - Agreed with the user (2026-12-22): an attentive player always succeeds at rock paper scissors, and a cancel is a free retry, which deals new faces.
- **Every round is always played,** whatever the score (2026-12-23, after playing them). They used to stop as soon as the result was settled, except mental math.
- **The pet idles only while the player chooses** (2026-12-23), so that what it shows or does stands out.
- **The success rates differ on purpose.** Careful: sensible, but not thinking ahead; careless: taps anything allowed. Simulated 2026-12-22, the lengths on 2026-12-23 with 2 s per choice of the player:

| Game | Best play | Careful | Careless | Length |
|---|---|---|---|---|
| Rock paper scissors | 100% | 100% | 32% | ~55 s |
| Tic tac toe | 100% | 96% | 63% | ~46 s |
| Number guessing | 79% | 45% | 45% | ~66 s |
| Mental math | 100% | 100% | 10% | ~37 s |

## Tic tac toe
- **The pet plays at random,** even when it could win (2026-12-22): the player has to steer a clumsy pet into winning, and can win or draw by accident.

## Number guessing
- **The number is drawn after the first guess,** so that one is never right. From 1 to 12 with 4 guesses was dropped (2026-12-23): too easy, or needing 4 rounds out of 5.
- **The dots** turn yellow again when the next round's numbers wait for a guess, not when the round before ends (2026-12-23).
- **The pet thinks ("...") only over a wrong guess** (2026-12-23): the right one is found at once.

## Mental math
- **The operations come in random order** (2026-12-23): the additions and subtractions first felt easy.
- **No number keys:** with the cards 3, 12 and 7, pressing 3 would pick 7.

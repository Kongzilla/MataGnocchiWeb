# Fame rule notes

Milestone 10, part 2 (spec 2, 4.11, 8.4, 9.2; `stats.fame`, `timers.fameDecay`). Agreed with the user on 2026-12-22.

## The stat and its row
- **Fame** is a ninth bar stat, 0 to 5 in steps of 0.5, starting at 0. The stats screen shows its row only from the adult cake (`statShown`, `STAT_SHOWN_FROM_STEP` in `constants.ts`: the number of cakes played, not the age), after Art and before Money. A dead adult keeps the row; a debug age back under 20 hides it again, and leaves the fame as it is.
- **Inherited** like Intelligence, Art and Fitness (`INHERITANCE.stats`): +0.5 from 4 or 4.5, +1 at 5. A young pet keeps an inherited fame until its adult cake: nothing lowers it before.

## The influencer
- **A job** (`WORK` in `actions.ts`): no coffee haste, the Hygiene-0 refusal for every type (it isn't in `DIRTY_ALLOWED_ARTISTIC`), no type Happiness cost, no type roll (not an activity), and the queue's money check counts it as a job. A sick pet can stream: no illness refusal.
- **Completion** (`stream` in `actions.ts`, the chances in `src/sim/fame.ts`): the pay (`floor` of the Fame before the roll), one `randomFloat` always drawn (`streamResult`: viral, then climb, then bad buzz from Fame 1, the lowest rolls best), the Fame change through `changeStat` (clamped to 5), Hunger, Hygiene, the burnout through `loseHappiness` if the Fame **before** the roll was 5 (so the overdraft can take Intelligence), then `timers.fameDecay` = 0 (it is non-null: only adults stream).
- **The event:** `actionCompleted.fame` holds the result when there is one, for the look back home.
- **The queue:** no refusal from the Fame; a stream waiting while the Fame drops still starts at its turn and pays the Fame at its completion.
- **The look** follows the Fame live (`actionPoseNames`): the studio from 4, the ring light and the panels from 2, else at home.

## Busking
- From the adult cake, a busk draws a second number right after its pay's (`buskingFameChance`, 5% + 2% per 0.5 Art at completion): +0.5 Fame on a hit, and the event's `fame: 'climb'` (the climb's look back home, even at Fame 5 where nothing changes). Before the cake nothing is drawn for it. It doesn't reset the decay's count.

## The decay
- **The count** is the conditional `fameDecay` timer: on from the adult cake (`isAdult`, in `currentPeriod`), never in `isPaused`, so it runs asleep too. 12 h a step, −0.5 Fame, stopping at 0 (Fame has no overflow).
- **Only a completed stream** resets it to 0. Busking, even when it raises the fame, doesn't.
- **Old saves** (v30 → v31): Fame 0 and the count null, so an adult's count starts at its first simulated minute.

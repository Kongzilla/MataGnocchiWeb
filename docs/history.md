# History

## Milestones 1 and 2, balance updates 1 to 3
Milestones 1 (simulation core + plain-text debug page) and 2 (action logic) are done, plus balance update 1 (overflow rule, Art stat, new actions, save migration) and balance update 2 (Hunger-0 and Hygiene-0 rules, save migration) and balance update 3 (new durations and cooldowns, walk, coffee limit, type changes, save migration).

## Milestones 3 and 4
Milestone 3 (sprite system: pixel-grid format, layered rendering, the base gnocchi, the sprite gallery), and milestone 4 (main UI: main screen, stats screen, actions menu, cooldowns and head shake, busy clock, game loop, lifecycle placeholders, debug panel out of production).

## Milestone 5
- Milestone 5 (art and animations) is done: 5a (render infrastructure: frame props, sub-sequences, slots, side view, scenery, gallery pose player and combinations matrix, completeness test)
- 5b (visual statuses, type and age traits, fit arms, plus the haircuts: a random look per pet, save migration)
- 5c (sleep: the quarter turn for lying down, the bed, the power-nap armchair)
- 5d (food and bathing: the open mouth and squint, the front layer, the meal, drink and ketchup poses, the bath pot and the sink)
- 5e (activities and the walk: props among the body parts, the sulk lines on top, the side view, the walk in the park, reading, video games, workout, arts)
- 5f (healing and work: the doctor, therapy, the desk job, manual labor, busking and the busking spot; the sulk lines over the head of a lying pet)
- And 5g (the lifecycle: the egg and its wobble, the hatching, the grave and the rising ghost, the farewell through the street, the supermarket and home; furniture in front now covers the sulk lines; no placeholder left).

## Balance update 4 and 5h
Balance update 4 and 5h are done (merged from `balance-4`): Energy 5 at birth, arts cost no Energy, faster hunger, food refused only at Happiness ≤ 1, the low-Happiness walk bonus, activity pace by Happiness, unaffordable actions greyed out, the busking pay table and Energy pairs, the unconditional happiness decay, Hunger-0 and Hygiene-0 sadness, cake overindulgence, stat inheritance (saves v7 to v10); then the flip, the blush by Happiness, the head-shake look, the age icon, the minutes left by the busy clock, the Art variants of the music and the painting (the Mona Lisa at Art 5), reading in the armchair with a thought bubble, and the idle side trips.

## Balance update 5
- Balance update 5 is done on branch `balance-5`: slower health regen (H1 every 2 h from Hunger 2.5 and Happiness 0.5, H2 at Hunger 5 and Happiness ≥ 2, both from Energy 2), the passive Energy decay stops at 0, Happiness decays every 6 h, Hunger 0 and Hygiene < 2 shorten the energy and happiness decays instead of their own timers (H3 every 4 h, H4 every 12 h), H6 at Happiness 0, the coffee rush, the Happiness overdraft into Intelligence (the Intelligence lifespan bonus only at 5), the video-game roll and 1.5 h cooldown, the 1 h walk cooldown (saves v10 to v12).
- Then its third part: random sleep a 10% roll, the Energy cap by Happiness (auto-wake at the cap), the anorexic hard Hunger cap max(Happiness, 2), bed and power nap only at Energy < 1 in a coffee rush, the capped bars (cut off at a hard cap, greyed above a type's Happiness cap), the taller open eyes in a coffee rush, the plump pillow, and the Health bar alone on the main screen, H1 every hour and the slow regen H1b (+0.5 every 2 h below Energy 2) (saves v12 to v14).

## Balance update 6
Balance update 6 is done on branch `balance-6-manual-labor`: manual labor pays 1 coin, +1 from Fitness 2.5 and +2 at Fitness 5 (instead of 1 + floor(Fitness)), the malus still on top, and its 4 h cooldown is 15 min shorter per 0.5 Fitness (1 h 30 at Fitness 5), both measured at completion (no save change).

## Balance update 7
Balance update 7 is done on branch `balance-7`: the doctor costs 6 coins (7 for an adult, the adult age now shared by the sim and the age looks) and therapy 7; the arts chance drops as Art rises (100% at Art 0 to 35% at 4.5, the artistic type 20 points more); busking pays 0 to 6 coins by Art (0.70 on average at Art 0, 4.05 at Art 5); each job's button shows its level, "Lv 0" to "Lv 10" (twice its stat, display only); water gives +1 Hunger, and drinks never count as overeating; the pet is an adult from 20 years (the haircut and the mustache show, and the doctor costs 7), instead of 30; the cane still comes at 51.

## Link preview
The link preview (spec 9.6) is on branch `feature/link-preview`: Open Graph and X/Twitter card tags and a 1200×630 image drawn from the sprites by `npm run images` (`src/preview/`), plus the favicon and the Apple touch icon from the same gnocchi.

## Balance update 8
- Balance update 8 is done on branch `balance-8`, after players found too much work for food early on, Energy falling fast, and the pet waking before them and decaying meanwhile: timer units rescaled to 151200 so 105-min periods fit (save v15); the awake energy decay every 90 min (105 at Fitness 5, 15 min less at Hunger 0 and in a coffee rush) and the sleep regen every 45 min (60 when sad).
- Auto-wake 3 to 5 h after Energy reaches the cap; manual labor costs by Fitness for every type (the active type's cheaper manual labor gone); the busking cooldown 1 h 30; 8 coins at birth; a sad pet regains 0.5 Happiness every hour asleep, up to 2 (save v16).
- And the away rule: while the page is hidden or closed, an awake pet at Energy 0.5 or less goes to bed on its own without collapsing (an action cost reaching 0 still collapses), and auto-wake is held until the player returns (save v17), with a debug-panel toggle, and a computer sleeping with the page visible counted as away; random sleep no longer happens at the Energy cap.

## Balance update 9
Balance update 9 is done on branch `balance-9`: the power nap gives +1.5 Energy; washing hands has a 15 min cooldown; work costs Hygiene (the desk job and busking −1.5, manual labor −2.5); a meal costs −1 Hygiene, then −0.5 more 30 min later (save v18); overeating costs Fitness in pairs, the second within 6 h of a free one (save v19); the next pet's type depends on the age its predecessor reached (under 72: Active, Artistic or Nerd; from 72: all 7, the harder ones a little more often), and the types are listed easiest first; and the coffee haste: for 1.5 h after a coffee, every action but work takes half its time, the bath stepping faster and the meal, drink, ketchup and hand-washing poses showing every other frame.

## Hatching early
Hatching early is on branch `feature/egg-tap-hatch`: three quick taps on the waiting bag (within 1.5 s) hatch it at once, each tap squashing it for a frame (`hatchNow`).

## Balance update 10
Balance update 10 is done on branch `balance-10` (spec 6): when the previous pet reached 72 years or more, the next pet's type is drawn in two tiers, Regular, Active, Artistic and Nerd 13% each, Hyperphagic, Depressive and Anorexic 16% each; under 72 and the first pet are unchanged (no save change).

## Hidden farewell fix
The hidden farewell fix is on branch `fix-hidden-farewell` (spec 8.1 and 8.2): the hatching and the farewell only play while the player is there (not away, a computer sleeping with the page visible included); while away they wait (the hatching within its 10 minutes after birth, the farewell however long), and one cut short by leaving starts over. Before, the 30 s autosave kept ticking in a hidden tab, so a pet that left in the background had its farewell played out unseen and the player came back to a new pet already hatched (no save change).

## Birthday
- The birthday is on branch `feature/birthday` (spec 8.5, 7.3, 9.1, 9.2): the stats screen lists Money above Age.
- The pet has two age steps, adult at 20 years and old at 50 (the cane moved from 51), each celebrated once with a birthday cake, and the step's look (the haircut and the rare mustache, then the cane) shows only after its cake (`birthdaysCelebrated`, save v20, an old save getting every step it had reached).
- The cake (5.5 s: the pet behind a table blows out three candles, four balloons float away) plays as soon as the player is there and the pet is free (awake, out of bed, not busy, back in the middle from a side trip), one cut short starts over, two waiting play one after the other, and a pet that dies or leaves drops it; Actions is greyed out while it plays.
- And the birthday bar under the Age number shows how far the pet has come toward its next step, the dot on the tick while a cake waits. The debug panel got a Theme row (System, Light, Dark) to check the dark page.

## Balance update 11
- Balance update 11 is done on branch `balance-11`: ketchup costs 0.5 Happiness (was 1); the cake's Happiness and the salad's Health bonuses come every 6 h (was 24 h); video games give +1.5 or +1 Happiness (the nerd +2, +1.5 or +1).
- A workout is refused below Hunger 2, instead of giving no Fitness (save v21), and its costs depend on Fitness: no Energy from Fitness 3 and −2 Hunger from there, the active type free of Energy only from Fitness 1, with −2.5 Hygiene from 1 to 2.5 and −1.5 Hunger from 3; at Fitness 5 a workout costs only −0.5 Hunger for every type.
- A successful walk gives +1 Happiness, a failed one +0.5 at most once per 3 h (save v22; the nerd's bad walk stays), and its chance starts at 30% (was 20%) and counts Health instead of Happiness, in two tiers (+5% from 3, +10% from 4), with 10 points less from the low-Happiness bonus at 0 and 0.5; the doctor gives +2.5 Health and costs 9 coins from age 50.
- Therapy gives +2 Happiness (the depressive type +2.5); and Hygiene 0 costs 0.5 Health every 6 h (was 12 h).

## Balance update 12
Balance update 12 is done on branch `balance-12`: what changes at 20 waits for the adult birthday cake, not the age in years; the doctor's price follows the cakes (7 coins from the adult cake, 9 from the old one); from the adult cake a burger costs 4 coins, a cake 3 and a salad 2; coffee and a new meal, the potato (a plain boiled potato: 8 s, 1 coin, +1.5 Hunger, between the salad and the ketchup), exist only from the adult cake and are left out of the menu before it (refused as `too-young`, no head shake); and a burger takes 2 h off the running workout cooldown, never ending it before the burger's completion, or with none running stores the cut so the next workout's cooldown is 4 h, once per cooldown (save v23), shown in the debug panel.

## Milestone 6
Milestone 6 (mobile and PWA) is done on branch `milestone-6-mobile`: the page fits phones from 320 px wide, upright and sideways, with in-between screen scales; the actions menu is made of tiles, three per row, under a title row with Back and Close; an app icon and a web app manifest make the game installable; the copy being looked at plays, whichever tab, window or app it is (it was the first one opened); a service worker keeps the whole game playable offline, with an off switch (`SW_OFF=1`); new versions switch in silently when the player comes back; and iPhone and iPad browsers show a card under the egg saying how to install before it hatches. The save format didn't change.

## Milestone 7
Milestone 7 (adult and old age rules) is done on branch `milestone-7-adult-old-age`: therapy has a 4 h cooldown (was 9 h); from the adult cake to the end of its life, the Energy decay is 15 min slower, the awake Happiness decay takes 4 h instead of 6 h (the same cuts at Hunger 0 and below Hygiene 2), and below Energy 2 the slow Health regen gives way to a loss of 0.5 Health every 6 h (H7, save v24); from the old cake, that loss comes every 4 h, Fitness decays after 12 h without exercise instead of 24 h, and Intelligence loses 0.5 for every 12 h awake without reading, video games or a nerd's lucky roll, on the first timer that pauses during sleep (save v25).

## Milestone 8
Milestone 8 (the action queue) is done on branch `milestone-8-action-queue`: from the adult cake, one action (two from Intelligence 4) can wait while the pet is busy or in bed, the bed included (save v26); only what can't possibly work at its turn is greyed out, and one refused at its turn gets the head shake; a frame under the main buttons shows the running action, which asks before it is cancelled, and the waiting ones; the actions menu stays usable while an adult is busy; and the auto-wake is no longer held while the player is away (it was since balance update 8).

## Milestone 9, part 1
Milestone 9, part 1 (healing, gardening and meditation) is done on branch `milestone-9-healing-gardening`: from the adult cake, vitamins (+1 Health, then 6 h during which the four passive Health losses are paused, save v27), with a small pill by the Health bar while they protect, and a free 40-min hospital stay (+1 Health); from the old cake, gardening and meditation, two free activities that give Health and Happiness, meditation also restarting the old pet's Intelligence timer and getting past the type caps; and the doctor's icon became a stethoscope, the vitamins taking its old one.

## Milestone 9, part 2
Milestone 9, part 2 (the outings) is done on branch `milestone-9-outings`: from the adult cake, a seventh menu category with the cinema (+1.5 Happiness, +1 Hunger, −0.5 Energy), the barber (a new random haircut, +1 Happiness past the depressive cap, stars around the head when it is done) and the spa (+2.5 Energy, +1.5 Happiness, +1 Health), save v28; the categories are four per row, so the seven fit in two rows; and the cinema is a dark room where the edges facing the screen light up.

## Milestone 9, part 3
- Milestone 9, part 3 (the last outings) is done on branch `milestone-9-friends`: the restaurant (6 coins, 8 min: +1 Happiness, Hunger filled to half a point over its maximum), one of three places at random, Italian, Asian or Mexican.
- The drinks with friends (5 to 10 coins, 16 min), where one roll picks a quiet, good or wild evening and small rolls its price, Happiness, Energy and Hunger, for 0.5 Health and 1.5 Hygiene, on one of three terraces with two random gnocchi friends, never of the pet's type nor with its haircut; back home, stars after a good evening and a swirl after a wild one; a price can be a range in the menu.
- The cinema now costs 5 coins, gives +1 to +2 Happiness at random and costs 1 Hygiene; and therapy gives 0.5 Happiness more, +2.5 and +3 for the depressive type (save v29, nothing changed in the state).

## Milestone 10, part 1
- Milestone 10, part 1 (illness) is done on branch `milestone-10-illness`: from the adult cake, a pet that stays well (Health and any 3 of Happiness, Energy, Hunger and Hygiene above 3) for 6 h in total rolls 10%, +1% per 2 years over 20, to catch an illness. It sneezes, then falls ill 1 h to 2 h later, never while the player hasn't seen it sneeze. The vitamins or the doctor stop the sneezing.
- The strike takes 1 Health, 2 points of one stat and half a point of two others, and never kills; the struck stat's maximum drops to 3, meals and therapy are refused at that cap, and the pet loses 0.5 Health every 4 h with no passive regen. The doctor or the hospital cure it, with 6 h of immunity (save v30).
- The ill pet is yellow-green (Hunger or Hygiene struck) or feverish (Energy or Happiness), with the sad eyebrows and a small skull by its head; it sneezes now and then, small and quick on purpose. A skull by the Health bar and on the Healing tiles that cure it; green crosses at the cure, the barber's stars when only the sneezing stops.

## Milestone 10, part 2
- Milestone 10, part 2 (fame) is done on branch `milestone-10-fame`: Fame, a ninth stat from 0 to 5, shown from the adult cake after Art. From the cake it loses 0.5 every 12 h without a stream, asleep too; it is inherited like Intelligence, Art and Fitness (save v31).
- The influencer, the fourth job, from the adult cake (8 min, 1 h cooldown, 0.5 Hunger and 0.5 Hygiene): it pays floor(Fame), then one roll goes viral (+1), climbs (+0.5), gets a bad buzz (−0.5, from Fame 1) or does nothing; at Fame 5, burnout costs 0.5 Happiness. Busking can raise the Fame too, 5% + 2% per 0.5 Art.
- The stream at a gaming desk, at home below Fame 2, with a ring light and LED panels from 2, in a studio from 4; its result back home (thumbs and subscribers, stars when it goes viral). From Fame 3 the busking crowd films the pet; at 5 it wears sunglasses at the restaurant and the drinks.

## Milestone 11, part 1
- Milestone 11, part 1 (board games) is done on branch `milestone-11-board-games`: the Board games item, from birth, the first minigame. The player plays with the pet, full screen, for as long as the game takes: +1 Happiness, +1.5 on a success, half a point past a type's cap at most, with a 1.5 h cooldown (1 h at first).
- Rock paper scissors: lose 3 rounds of 6 by finding out which of the pet's faces goes with which sign. It is played with taps or keys on a pixel stage, upright or sideways, in a game-night room that runs to the window's edges.
- A minigame isn't a timed action: it can't wait in the queue, time keeps passing, and cancelling means nothing happened. Leaving the page, the phone's back gesture, Escape and 3 min without input cancel it. The pet keeps wanting the same board game until one is finished (save v32).
- The anorexic pet now blushes like the others, on its hollow cheeks.

## Milestone 11, part 2
- Milestone 11, part 2 (more board games) is done on branch `milestone-11-more-board-games`: the pet chooses among four games at random (save v33). Tic tac toe: lose 2 rounds of 3 to a pet that plays at random. Number guessing: find its number from 1 to 10 in 3 guesses or fewer, in 3 rounds of 5. Mental math: 4 right answers out of 6.
- Every game plays all its rounds, rock paper scissors too (it used to stop once settled), and the pet idles while the player chooses.
- The games share one interface (`GameRules`) and one stage. The debug panel chooses the next game and shows the solution of the running one.

## Milestone 12, part 1
- Milestone 12, part 1 (cooking) is done on branch `milestone-12-cooking`: the Cooking item in Food, from birth, opens a kitchen where the player cooks spaghetti al pomodoro in 3 steps and 15 gestures: taps, drags onto a target and rubs, with a mouse, a finger or the keys. No gesture can fail.
- After each step the player eats the plate or goes on: +1.5, +2.5 (+3 from the adult cake) or +3.5 Hunger, for 1 to 3 coins. The meal is then an ordinary action on the main screen. A finished recipe costs 0.5 Energy and shortens the workout cooldown like a burger (save v34).
- Two surprises, 40% each: the pot boils over, and the pet climbs on the worktop to eat from a plate.
- A hidden page no longer cancels a minigame, board games included: it waits 3 min for the player, like a visible one.
- The kitchen is more realistic than the rest of the game: sprites can carry their own shaded colors, only there. Backspace leaves every minigame.

## Milestone 12, part 2
- Milestone 12, part 2 (the other recipes) is done on branch `milestone-12-recipes`: the kitchen opens on a page of three recipes, equal in what they give and cost: spaghetti, a burger (19 gestures) and fried rice (21).
- The pet craves one of the three dishes, shown in a thought and at the front of the page. Cooked to step 3 and eaten, it gives +0.5 Happiness, and the next craving comes 6 h later (save v35).
- New gestures: chopping with a knife that follows the pointer, flipping the steak, lines of ketchup and mustard drawn by hand, washing and draining the rice, tossing the wok for as long as the player likes.
- A surprise for each new recipe: the tomato rolls off the board, the wok flames up.
- The spaghetti goes from 15 to 18 gestures, too easy beside the others: the pasta is stirred, then drained, and the sauce is salted.
- The spoon and the spatula are taken anywhere on what they stir in.

## Balance update 13
- Balance update 13 is done on branch `balance-13`, the first of the three parts of the adjustments asked after milestone 12. The save format didn't change.
- The cake gives +1 Happiness once per 4 h (was +0.5 per 6 h), and the 3rd one within 6 h (was 12 h) costs 0.5 Fitness, or 0.5 Health with no Fitness left.
- Therapy costs 6 coins (was 7) and gives +3 Happiness, +3.5 for the depressive type (was +2.5 and +3).
- Lower prices for the outings: restaurant 5 coins, cinema 4, drinks with friends 4 to 8, spa 9 (were 6, 5, 5 to 10 and 10).
- The doctor and the hospital also give +0.5 Happiness, Hunger, Hygiene and Energy. The hospital takes 1 h (was 40 min), and the pet can't die there: an old one whose time comes leaves when the visit ends.
- The debug panel has a bar of shortcuts that stays in view, with buttons for the vitals at 3 or 5 and for the cooldowns, its other tools in cards, and a slider for the age.

## Petting and perfume
- Petting and perfume are done on branch `petting-perfume`, the second of the three parts of the adjustments asked after milestone 12 (save v36).
- Petting, a secret: a tap on the pet, awake and free or asleep in bed, screws its eyes shut and bends its knees. The third tap gives +0.5 Happiness and a red heart, then nothing for a hidden wait of 2 to 6 h, which "Reset cooldowns" in the debug panel ends.
- The perfume, in Bathing from the adult cake: 1 coin, 5 s, then 3 h without Hygiene loss, 5 h of cooldown.
- The stats screen shows four more icons beside the bars: the 6 h without illness after a cure, the perfume, a coffee's half-time actions, and a burger waiting for the next workout.
- The work poses have their own notes, `docs/sprites/work.md`.

## Looks
- The looks are done on branch `looks-13`, the last of the three parts of the adjustments asked after milestone 12. The save format didn't change.
- The stats screen has a thin line after Energy and another before Money.
- Under a grave, "Say goodbye" takes the place of Actions and does what a tap on the ghost does. It is greyed while the ghost rises.
- The menu's categories go to 3 columns, like the items, and keep 4 on a phone too small for their third row.
- The pet hops with joy under "YAY!" in the four board games, where it stood still.
- Seen from the side, the smile joins the front edge and the normal mouth sits right beside it.
- The link preview shows the kitchen, drinks with friends, busking and a lost round of rock paper scissors around the big pet.
- A tap on the game screen no longer flashes grey on a phone.

## Next
Next: milestone 13, notifications (`new-features.md`).

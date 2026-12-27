## 5. Actions

### 5.1 General rules
- The pet does one action at a time. While a young pet is busy, the actions menu is unavailable and a **Cancel** button is shown. From the adult cake (8.5, `8-lifecycle.md`), more actions can wait in **the queue** (below).
- Every action plays its own animation.
- **Costs and effects apply when the action completes,** unless stated otherwise. Cancelling gives no effect and charges nothing.
- A cooldown starts when an action **completes**. A cancelled action doesn't start its cooldown.
- Closing the game doesn't interrupt an action. It completes during the offline simulation.
- While asleep (bed or power nap), no actions are available except **Wake up** (bed only). From the adult cake, actions can be queued for when the pet wakes up.
- An action that drains Energy to 0 still completes, then the pet collapses (see 4.5, `4-passive.md`).
- Negative effects can push a stat to 0, which then triggers that stat's 0 rules.
- Refusal conditions (and money) are checked when the action starts. Money is charged when it completes.
- If the pet dies (Health 0 or the natural death moment) during an action, the action is interrupted: no effect, no cost, no cooldown. A bath keeps the Hygiene already earned. At the hospital, it can't die (5.7).
- **Coffee haste:** an action started less than 1.5 h after a coffee completed (any coffee, 5.3) takes half its time. A later coffee restarts the 1.5 h; exactly 1.5 h after the last coffee, it is over.
  - Every action but work (desk job, manual labor, busking, influencer): food (coffee included), activities (working out included), healing, outings, the power nap, the bath, washing hands and the perfume.
  - It is measured when the action starts (an action running past the 1.5 h stays halved), and applied last, after the type durations and the Happiness pace (5.6), to the exact millisecond (no rounding: a 23-min reading takes 11 min 30 s). Cooldowns and effects don't change (a halved bath still gives +5 Hygiene, in steps of 2.5 s, 5.5).
  - The animation fits: a pose as long as its action (the meals, the drinks, ketchup, washing hands) plays twice as fast by showing every other frame, still one frame per 500 ms (7.1, `7-visuals.md`), so the food is still finished and the crumbs still fall. The other poses loop as usual. The busy clock follows the halved time (9.4, `9-interface.md`).

**The queue** (from the adult cake, 8.5, `8-lifecycle.md`):
- While the pet is busy or in bed, choosing an action makes it wait instead of starting. **1** action can wait, and **2** from Intelligence 4.
- Every action can wait, the power nap and going to bed included. The bed can wait only once, and not while the pet is in bed. The same action can wait twice (two salads).
- What the pet would refuse at that moment (a burger at Hunger 5 during a workout, the bed at Energy 4) can still be added: refusals are checked when its turn comes.
- Only an action that can't possibly work when its turn comes is greyed out (5.2):
  - **Cooldown:** it will still be running at its turn. Its turn comes after what is left of the running action and the lengths of those waiting before it, as they would be now. An action already running or waiting counts with the cooldown it will start, and a burger, or a finished recipe being eaten, before a workout takes its 2 h off (5.3). Nobody knows how long the pet sleeps, so behind the bed no cooldown counts.
  - **Money:** it costs more than the pet has at that moment, and no job (5.8) is running or waiting before it. The price of the running action, or of one already waiting, isn't counted.
- **Its turn** comes at the very moment the running action ends or is cancelled, or the pet wakes up (the player or the auto-wake, 4.5, `4-passive.md`). It then starts like any action: its duration, its price and the refusals follow the pet at that moment.
- An action that can't be done when its turn comes (refused, or too expensive by then) is removed with a head shake (5.2), and the one after it gets its turn at once.
- **The bed's turn** puts the pet to bed, as if the player had chosen it, and the one after it waits for the pet to wake up.
- **Cancel** stops only the running action, and the next one starts. A cancelled power nap still follows the wake rules (4.5, `4-passive.md`).
- **A waiting birthday cake** (8.5, `8-lifecycle.md`) plays between two actions: the next one starts once the cake has played (once both have, if two are waiting). An action chosen meanwhile waits behind the others.
- **While the player is away** (4.5, `4-passive.md`), the actions go on one after the other. One that can't be done is removed without its head shake, and a waiting cake doesn't hold the next one: an action held by a cake starts when the player leaves. A tired pet whose next turn is the bed goes there as planned, so what waits behind it stays.
- The player can remove a waiting action. A choice made on a picture that has just changed does nothing: removing a waiting action at the moment the running one ends never removes another, and neither does Cancel stop the one that has just started.
- Sleep the player didn't choose (a collapse, random sleep, the away bedtime), death and leaving **clear** the queue. Going to bed, waking up and a power nap don't.
- Intelligence dropping below 4 removes the second one at that moment.
- A minigame can't be queued, and nothing can be queued while one runs (below).

**Minigames** (the board games, 5.6, and cooking, 5.3): the player plays with the pet, full screen, for as long as the game takes.
- The pet is **busy**, like during an action: the menu and the bed are unavailable, at every age. It starts only when the pet is free, with nothing waiting in the queue, and is refused and greyed out like an action (5.2).
- It has no duration, so no coffee haste and no Happiness pace (5.6), and **time keeps passing**: the stats go down as usual.
- Its effects and its cooldown come when the game is finished, whether the player succeeds or fails. Cooking has neither success nor failure: it ends when the player chooses to eat, and its effects come with the meal (5.3).
- **Cancelling it means nothing happened:** no cost, no effect, no cooldown. Starting again at once is a free retry. This holds until the game closes by itself, even once its result is known, won or lost: the reward is for staying to the end. Leaving the game or closing the page cancels it, and so do 3 min (game time) without any input from the player. A save loaded with a minigame running cancels it too.
- **It waits for the player:** hiding the page (another tab, the phone's screen off) doesn't cancel it, only the 3 min without input do, hidden or not. Back in time, the player finds it where it was, with 3 min again. Back later, it was cancelled at the end of the 3 min, and the pet has looked after itself since (4.5, `4-passive.md`). A board game with nothing left to play counts, however late the player is back.
- A collapse (4.5, `4-passive.md`) and a birthday cake (8.5, `8-lifecycle.md`) wait for its end, cancelled or not. A death interrupts it: nothing happened. An illness on its way strikes as usual (4.10, `4-passive.md`), and the game goes on.
- What is random in the game is new at every start, a retry included.

### 5.2 Unavailable actions
| Reason | Behavior |
|---|---|
| Cooldown | Button greyed out, with a countdown to when it becomes available |
| Not enough money | Button greyed out, with its price and no countdown. Selecting it does nothing (no head shake) |
| Queue full, or an action already running or waiting that would come too soon after itself (5.1) | Button greyed out. Selecting it does nothing |
| Any other reason (full, refused, not allowed by type) | Button still selectable. Selecting it plays a short "no" head shake with no other effect |

**Food (cooking, 5.3, and the restaurant, 5.9, included) is refused when:** Hunger = 5 (meals only: drinks are allowed), OR (Happiness ≤ 1 AND Hunger ≥ 1), OR (anorexic) Hunger ≥ its cap (its Happiness, never below 2, 4.2, `4-passive.md`), OR (ill, meals only) Hunger at the most its illness allows (3, 4.10, `4-passive.md`).

**Other refusals (head shake):** power nap at Energy ≥ 4 (≥ 1 during a coffee rush, 4.5, `4-passive.md`), doctor and hospital at Health 5 (not an ill pet, nor for the doctor a sneezing one), therapy at Happiness 5, or at the most an illness allows (3, 4.10, `4-passive.md`), video games for the artistic type, working out at Hunger < 2 (every type, 4.6, `4-passive.md`), reading, video games, board games, arts and meditation for the active type at Energy > 3 ("too energetic"), activities, work and outings at Hygiene 0 (artistic: except arts and busking, see 4.4, `4-passive.md`), going to bed at Energy ≥ 3 (≥ 1 during a coffee rush), waking up (or cancelling a power nap) at Energy 0.

A cooldown is checked first, then the money, then these refusals: a button on cooldown is greyed out even if the action would also be refused, and so is a button the pet can't afford (a burger at Hunger 5 with no money is greyed out, not a head shake). Type refusals are checked before the Hygiene-0 refusal.

### 5.3 Feeding
All-or-nothing: cancelling has no effect. Meals cost −1 Hygiene, then −0.5 more 30 min later (4.4, `4-passive.md`). **Drinks** (coffee, water) cost no Hygiene and are allowed at Hunger 5 (Hunger stays clamped at its maximum). They are still refused for the other food reasons.

| Item | Kind | Duration | Cost | Cooldown | Effects |
|---|---|---|---|---|---|
| Burger | Meal | 30 s | 3 (from the adult cake: 4) | None | +3.5 Hunger. Takes 2 h off the workout cooldown (see below) |
| Cake | Meal | 10 s | 2 (from the adult cake: 3) | None | +1.5 Hunger. +1 Happiness, at most once per 4 h (the cake itself stays available). The 4 h count starts at the cake that got the bonus, even if Happiness was already at its cap. −0.5 Fitness, or Health, from the 3rd cake within 6 h (see below) |
| Salad bowl | Meal | 20 s | 1 (from the adult cake: 2) | None | +2.5 Hunger. +0.5 Health, at most once per 6 h (the salad itself stays available). The 6 h count starts at the salad that got the bonus, even if Health was already 5 |
| Cooking | Meal | 10, 20 or 30 s to eat, once cooked | 1 to 2 (from the adult cake: 1 to 3) | 1 h | A minigame: the player cooks, then the pet eats. The effects depend on how far the recipe went (see **Cooking** below) |
| Potato | Meal | 8 s | 1 | None | +1.5 Hunger. Only from the adult birthday cake (see below) |
| Ketchup | Meal | 5 s | Free | None | +1 Hunger, −0.5 Happiness (below 0, also −0.5 Intelligence, 4.3, `4-passive.md`; not for the anorexic type) |
| Coffee | Drink | 5 s | 5 | None | Only from the adult birthday cake (see below). +0.5 Hunger, +1 Energy. For 1.5 h, the actions started take half the time (the coffee haste, 5.1). From the 4th coffee within 24 h, a 6 h coffee rush; from the 5th, −0.5 Health (see below) |
| Water | Drink | 5 s | Free | 4 h | +1 Hunger |

**Food prices** go up with the adult birthday cake (8.5, `8-lifecycle.md`): burger, cake and salad cost 1 coin more from it to the end of the pet's life, and so do the last two plates of cooking. A pet that is 20 but whose cake is still waiting pays the young prices. Coffee, water and ketchup keep their price, and the potato always costs 1. The price is checked at the start and charged at completion; a cake only plays when the pet is free, so both are the same.

**Adult food:** coffee and the potato are offered only from the adult birthday cake (8.5, `8-lifecycle.md`): before it, they are not in the menu at all, not even greyed out. A pet that is 20 but whose cake is still waiting doesn't have them yet. It is checked at the start only: one already running still completes.

**Cooking:** from birth, the player cooks a recipe in 3 steps, in a minigame (5.1, 9.8, `9-interface.md`), then the pet eats it. Three recipes, equal in everything below: spaghetti al pomodoro, a burger and fried rice.
- The kitchen opens on a page of the three recipes, and the player picks one. Leaving it is always leaving the kitchen: there is no way back to the page.
- After each step the food is on a plate, with **Eat** and its price: the player eats it, or goes on with the next step. After step 3, only Eat is left. The plate chosen gives and costs, in all and not on top of the ones before:

| Eaten after | Hunger, young | Coins, young | Hunger, from the adult cake | Coins, from the adult cake | Eating takes |
|---|---|---|---|---|---|
| Step 1 | +1.5 | 1 | +1.5 | 1 | 10 s |
| Step 2 | +2.5 | 1 | +3 | 2 | 20 s |
| Step 3 | +3.5 | 2 | +3.5 | 3 | 30 s |

- **A finished recipe** (step 3) also costs 0.5 Energy, and takes 2 h off the workout cooldown like a burger (below): at most once per cooldown, bought and cooked meals together.
- **The craving:** from its first visit to the kitchen, the pet wants one of the three dishes, drawn at random when the kitchen opens. It wants it until it has finished eating that dish, cooked to step 3: leaving the kitchen, cancelling the meal, another dish or a reload don't change it. That meal then gives +0.5 Happiness when it ends (a normal gain: the types' caps apply, 4.3, `4-passive.md`).
- **The next craving** comes 6 h after the end of that meal, even if Happiness was already at its limit, and is one of the other two dishes.
- **Money:** 1 coin is enough to start. When the pet can't pay for the next plate, only Eat shows.
- **It is a meal:** the usual refusals, Hygiene cost, overeating and hunger overflow apply. It is not an activity: no type rolls, and no type or Hygiene 0 refuses it. The refusals are checked when the cooking starts, not at Eat.
- **Eating is an action,** on the main screen. The coffee haste applies to it, not to the cooking. The coins, the effects and the 1 h cooldown come when it is finished. Cancelling it costs nothing and loses the dish.
- **It starts right at Eat:** a birthday cake or a collapse that waits for the pet to be free comes after the meal.
- **The steps of the spaghetti:** (1) water in the pot, the stove, the pasta, stirring, 2 s of cooking, the pot tipped over the sink, then the pasta onto the plate; (2) the can of tomatoes over the pan, then opened, the stove, salt, stirring, 2 s, then over the pasta; (3) the grater over the plate, parmesan rubbed against it, then three leaves picked from the basil plant, one by one, and a dash of olive oil, only for the look: the dish shines. The stove takes 1 s to heat.
- **The steps of the burger:** (1) the stove, the steak in the pan, 2 s of cooking, a flip, 2 s on the other side, a line of ketchup on the bottom bun, then the steak on it; (2) the tomato on the board, 3 chops, a slice of cheese on the burger, then the tomato; (3) the lettuce on the board, 3 chops, the lettuce on the burger, a line of ketchup, a line of mustard, then the top bun. On the plates of steps 1 and 2 the top bun is there by itself, and lifts off when the player goes on.
- **The steps of the fried rice:** (1) the rice in the rice cooker's pot, which has water in it, washing it until the water turns milky, the pot tipped over the sink, clean water, the button, then 2 s of cooking; (2) plain oil in the wok, the stove, the eggs, stirring, the rice, stirring, at least 2 tosses of the wok; (3) carrots and peas in the wok, stirring, a dash of soy sauce, at least 2 tosses, which turn the rice golden, 3 chops of the scallions, the wok over the bowl, then the scallions on top. The bowl of steps 1 and 2 fills by itself, and the wok comes back with the rice in it when the player goes on.
- **No failing:** a wrong gesture does nothing, and an item dropped in the wrong place slides back.
- **Two surprises,** 40% each, new at every start. The recipe's own: the spaghetti's pot boils over in the middle of the 2 s (tap the stove); the burger's tomato rolls slowly off the board before the first chop, and stops at the front of the worktop (tap it, while it rolls too); the fried rice's wok flames up once the rice is in it (drag the lid on it, which only appears then). And the pet's: it climbs on the worktop to eat from one of the three plates (it stands behind it, a little hidden by the food), just before Eat shows (tap the pet).

**Burger and the workout:** a burger, or a finished recipe, takes 2 h off a workout cooldown, at most once per cooldown. Every type alike.
- When a burger completes while the workout cooldown is running and that cooldown hasn't had a cut, the cooldown ends 2 h earlier, but never before the burger's completion: the rest of the 2 h is lost.
- When a burger completes with no workout cooldown running, it stores the cut. The next completed workout then gets a 4 h cooldown instead of 6 h, and that cooldown counts as already cut.
- A burger does nothing to the workout while a cut is stored, or once the running cooldown has had its cut.
- A cancelled burger does nothing. A cancelled workout keeps the stored cut.

**Too much coffee:** the coffees completed in the previous 24 h are counted when a coffee completes (the window is rolling: a coffee exactly 24 h old no longer counts, and every completed coffee counts in it, the costly ones too; a cancelled coffee doesn't).
- With 3 or more (this coffee is at least the 4th), it starts a **coffee rush**: for 6 h from this completion, the awake energy decay is 15 min faster (4.5, `4-passive.md`), and the player can put the pet to bed or start a power nap only at Energy < 1 (5.4), and its open eyes are 1 px taller (7.2, `7-visuals.md`). A later coffee in the rush restarts the 6 h.
- With 4 or more (at least the 5th), it also costs 0.5 Health. The Health loss can kill the pet (8.3, `8-lifecycle.md`).
- Coffee is never refused for this.

**Cake overindulgence:** a cake completed when 2 or more cakes were already completed in the previous 6 h also costs 0.5 Fitness. With no Fitness left, it costs 0.5 Health instead, and can kill, like the 5th coffee: a new pet starts at Fitness 0, so this counts from birth. The window is rolling (a cake exactly 6 h old no longer counts), and the cakes that cost something count in it too. A cancelled cake doesn't count. It stacks with the overeating penalty (4.2, `4-passive.md`: the second overeat of a pair), which comes first: if it takes the last 0.5 Fitness, the cake costs Health. Cake is never refused for it. One cake every 4 h always gives its Happiness and never costs anything.

**What they look like** (front view, no table; the food never covers the eyes or the mouth):
- **Meals** (burger, cake, salad, potato): the food is held in both hands. Every 2 s the pet raises it to just under its mouth and takes a bite with its mouth wide open (a chomp, flat on top), then lowers it and chews (its body bobs once). The food shrinks at a few bites (whole, then three eaten stages), and the last bite finishes it. For the last 2 s the hands are free and a few crumbs fall. The salad is a bowl in the left hand and a fork in the right, which brings a leaf up to the mouth. The potato is a plain boiled potato, small and round, brown with a few darker spots, nothing else; its bites show its yellow inside, and its 8 s make three bites, so it has two eaten stages. The cane is put aside while the hands are busy.
- **A cooked dish,** as far as the recipe went:
  - **Spaghetti:** like the salad, the plate in the left hand and the fork in the right: plain pasta, with its sauce, or with the parmesan and the basil.
  - **Burger:** in both hands, like the bought one: the steak, then tomato and cheese, then lettuce and mustard too.
  - **Fried rice:** like the salad, with its blue and white bowl and red chopsticks: white rice, then with egg, then golden under its scallions.
- **Coffee:** a white mug held by its handle in the left hand, at the side, steam rising from it. The pet raises it under its mouth for two sips. The right hand keeps the cane.
- **Water:** a glass held in both hands, raised for two sips, the water level dropping at each one.
- **Ketchup:** the pet holds the red bottle upside down over its head with both hands, its arms in front of the haircut and every accessory, and squeezes it twice into its open mouth with its eyes screwed shut ("> <"), then shivers.

### 5.4 Sleeping
| Action | Duration | Cooldown | Rules |
|---|---|---|---|
| Sleep in bed | None (until woken or auto-wake) | None | Only if Energy < 3 (< 1 during a coffee rush, 5.3). The pet lies in a small bed with "Zzz" above it, and a small moon shows in the top corner of the screen. The button becomes **Wake up**, which follows the wake rules in 4.5 (`4-passive.md`) (including the Happiness cost at Energy ≤ 2) |
| Power nap | 15 min | 3 h | Refused if Energy ≥ 4 (≥ 1 during a coffee rush, 5.3). +1.5 Energy at the end (no more than the Energy cap allows, 4.5, `4-passive.md`). Counts as asleep for passive rules. Cancelling follows the wake rules in 4.5 (`4-passive.md`) (including the Happiness cost at Energy ≤ 2) and gives no effect |

**What they look like** (eyes closed, statuses and traits showing, the cane put aside):
- **In bed:** a wooden bed seen from the side, headboard on the right. The pet lies on its side (7.1, `7-visuals.md`), head on a plump white pillow (rounded on top, shaded grey along the bottom, sunk a little into the mattress), under a blue blanket that rounds up over its body to a folded white sheet just under its cheeks. It breathes once every 2 s (the blanket rises 1 px), and three z's of growing size appear one by one above its head, then a 1 s pause (4 s loop). A depressed pet's sulk lines stand upright over the top of its head (the hair end, on the right), just touching it, under the z's.
- **Night:** while the pet sleeps in bed, the screen turns to night: a night-blue background, and the whole scene (pet, bed, scenery) is dimmed and tinted blue by a filter. The Health bar and the moon stay at full brightness on top. It switches back as soon as the pet wakes up. The power nap is a daytime nap: no night.
- **Power nap:** the pet sits in a red armchair, front view, hands on the armrests, feet dangling in front of the cushion. Its head nods off: it sinks 1 px, then 2 px, then snaps back up (4 s loop), with only two small z's.

### 5.5 Bathing
**Bath**
- The pet bathes in a boiling metal pot, with a small towel on its forehead.
- +0.5 Hygiene for every full 5 seconds, applied as it goes. Stops automatically after 50 seconds. Halved by the coffee haste (5.1), it lasts 25 s and gives the same +0.5 every 2.5 s.
- Cancelling keeps the Hygiene already earned.
- Allowed at full Hygiene, but has no effect. No cost, no cooldown.

**Wash hands**
- 3 seconds, +1 Hygiene at the end, 15 min cooldown. All-or-nothing: cancelling has no effect.
- Allowed at full Hygiene, but has no effect (the cooldown still starts). No cost.

**Perfume**
- Only from the adult birthday cake (8.5, `8-lifecycle.md`): before it, the menu doesn't show it.
- 5 seconds, 1 coin, 5 h cooldown. All-or-nothing: cancelling has no effect and charges nothing.
- For 3 h from its completion, the pet loses no Hygiene (4.4, `4-passive.md`). The cooldown starts at the same moment, so at best 3 h in 5 are covered. Used again before the end (the debug panel can end the cooldown), the 3 h start over; they don't add up.
- It doesn't clean: the Hygiene doesn't change. The bath and washing hands work as usual during it.
- Never refused, at any Hygiene, 0 included.

**What they look like:**
- **Bath:** a grey pasta pot with big loop handles, on short legs over a small fire. The pet sits in the water up to its chest, eyes closed, hands resting on the rim, a small white towel folded on top of its head, over its hair (the béret is put aside; the glasses and the eyebrow ring stay; the sulking lines stay on top). One 4 s loop for the whole bath: the fire flickers, bubbles pop on the water, steam rises at both ends of the pot. The pot and the fire stay still in the head shake.
- **Wash hands:** a low white washbasin in front of the pet, with a gooseneck tap coming from the right. The hands rub together under the running water, soap bubbles appear, a rinse, then the pet shakes the water off its hands.
- **Perfume:** the pet raises a pink bottle with a squeeze bulb in its left hand and sprays twice over its head, eyes closed. Violet and light-blue droplets spread above it, then fall around it. It hops, with the vitamins' sparkles (5.7). An old pet keeps its cane. The bottle and the droplets move with it in the head shake.

### 5.6 Activities
All-or-nothing: cancelling has no effect.

| Activity | Duration | Cooldown | Effects | Animation |
|---|---|---|---|---|
| Reading | 12 min | 4 h | +0.5 Intelligence, +0.5 Happiness | Reads in the armchair, turning a page every 2 s, a thought bubble showing what the book is about |
| Video games | 6 min | 1.5 h | One roll at completion: 40% +1.5 Happiness, 60% +1 (nerd: see 6, `6-types.md`). The type caps apply | Sits in a gaming chair with a controller, in front of a slowly flashing screen |
| Board games | As long as the player plays | 1.5 h | A minigame (5.1), from birth. +1 Happiness, +0.5 more if the player succeeds, see below. Restarts the old pet's Intelligence decay (4.7, `4-passive.md`). Free, no other effect | Full screen, see below |
| Working out | 10 min | 6 h (4 h after a burger, 5.3) | +0.5 Fitness (see 4.6, `4-passive.md`), Energy, Hunger and Hygiene costs by Fitness and type (4.6, `4-passive.md`). Resets the fitness decay timer. Refused at Hunger < 2 | Loops between pull-ups, bench press and treadmill |
| Arts | 8 min | 2 h | A chance of +0.5 Art that drops as Art rises (one roll at completion, see below). No costs (no Energy), no Happiness, no Intelligence, no coins (except the type rolls of 6, `6-types.md`) | Loops between playing the guitar and painting |
| Go for a walk | 3 min | 1 h | A chance of +1 Happiness, else +0.5 at most once per 3 h (one roll at completion, see below). No costs, no Fitness, not exercise (4.6, `4-passive.md`) | The gnocchi is seen from the side, walking in a park. Trees, flowers, rocks and benches scroll past in both the background and the foreground |
| Gardening | 6 min | 2 h | Only from the old birthday cake (8.5, `8-lifecycle.md`): before it, the menu doesn't show it. +0.5 Health, +0.5 Happiness. No costs, not exercise (4.6, `4-passive.md`) | Waters and digs in a garden full of plants, see below |
| Meditation | 20 min | 3 h | Only from the old birthday cake, like gardening. +1 Health, +1 Happiness, past the depressive and hyperphagic caps (6, `6-types.md`). Restarts the old pet's Intelligence decay (4.7, `4-passive.md`). No costs | Sits cross-legged on a cushion, floating up a little now and then, see below |

**Happiness changes how long an activity takes** (not work, never the cooldowns, nor the board games, which have no duration). It is measured when the activity starts, and applied after the type durations (6, `6-types.md`: the nerd's +5 min, the active type's 3-min workout, the artistic type's 15-min arts): at Happiness ≥ 4 the duration is × 0.75, rounded down to a whole minute; at Happiness < 2 it is × 1.3, rounded up. The coffee haste (5.1) then halves the result. In minutes, without it:

| Activity | Happiness < 2 | Happiness 2 to 3.5 | Happiness ≥ 4 | Nerd, < 2 | Nerd, 2 to 3.5 | Nerd, ≥ 4 |
|---|---|---|---|---|---|---|
| Reading | 16 | 12 | 9 | 23 | 17 | 12 |
| Video games | 8 | 6 | 4 | 15 | 11 | 8 |
| Working out | 13 (active: 4) | 10 (active: 3) | 7 (active: 2) | 20 | 15 | 11 |
| Arts | 11 (artistic: 20) | 8 (artistic: 15) | 6 (artistic: 11) | 17 | 13 | 9 |
| Go for a walk | 4 | 3 | 2 | 11 | 8 | 6 |
| Gardening | 8 | 6 | 4 | 15 | 11 | 8 |
| Meditation | 26 | 20 | 15 | 33 | 25 | 18 |

**Walk chance:** 30%, plus a bonus for each of Hunger, Energy, Hygiene and Health: +5% if it is ≥ 3, +10% if it is ≥ 4 (the two don't add up, so each stat gives at most 10%), plus a bonus when Happiness is low: +70% at Happiness 0, +40% at 0.5, +20% at 1, +10% at 1.5 (none from 2). All measured at completion, before the walk's own effect. The chance can exceed 100%, and then the walk always succeeds (always at Happiness 0).

**A failed walk** still gives +0.5 Happiness, at most once per 3 h. The 3 h count starts at the failed walk that gave it (its completion), even if Happiness was already at its cap; exactly 3 h later it is given again. A successful walk doesn't use it up or restart it. The type caps treat it like any walk gain (6, `6-types.md`). The nerd's bad walk isn't softened: it costs its 0.5 and doesn't use up the +0.5 (6, `6-types.md`).

**Arts chance:** one roll at completion, against the chance for the pet's Art at that moment. The artistic type adds 20 points, at most 100% (6, `6-types.md`).

| Art | 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 4.5 |
|---|---|---|---|---|---|---|---|---|---|---|
| Chance of +0.5 Art | 100% | 90% | 80% | 70% | 60% | 55% | 50% | 45% | 40% | 35% |
| Artistic | 100% | 100% | 100% | 90% | 80% | 75% | 70% | 65% | 60% | 55% |

Art 5 is the maximum: the roll is still made (below), at the same chance as 4.5 (35%, artistic 55%), which only matters for the artistic type's Happiness.

Random rolls use the seeded RNG. A roll is always made, even when it can't change anything (for example Art already 5). An action's own roll (video games, arts, walk) is drawn first, then the type's extra activity roll (depressive or nerd, see 6, `6-types.md`).

**Board games:** a minigame (5.1) in which the player plays against the pet, which counts as an activity: the refusals (5.2) and the types' extra rolls (6, `6-types.md`) apply.
- **The gain** comes once the game is finished, won or not: +1 Happiness, or +1.5 if the player succeeds. It goes past a type's Happiness cap by 0.5 at most (depressive 3.5, hyperphagic 4.5), and the whole gain stops there. The illness's cap still wins (4.10, `4-passive.md`). Then comes the type's extra roll.
- **The pet chooses the game,** at random, each as likely: rock paper scissors, tic tac toe, number guessing or mental math. If the player cancels, it wants the same one next time, after a sleep, a birthday or a reload too. Once a game is finished, it wants none. A new pet starts with none.
- **Every round is played,** in every game, even once the result is settled.

**Rock paper scissors:** the player must **lose** 3 rounds out of 6.
- **The faces:** 3 of the 4 game faces (depressed, happy, tired, wired) are drawn at the start, each tied to one sign for the whole game. The player isn't told which means which: finding out is the game. The pet's sign is drawn each round, all three equally likely.
- **A round:** the pet is neutral for 1 s, shows the face of the sign it will play for 0.5 s, twice, each time followed by 0.5 s neutral. Then the three cards show, blinking together, until the player picks one: earlier taps do nothing, and a round takes only one pick. The card rises, the pet's card flips (0.5 s), stays for 1 s, and the pet reacts for 2 s: happy if the player lost the round, sad otherwise.
- **A tie** uses up a round, and the pet is sad.

**Tic tac toe:** the player must **lose** 2 rounds out of 3.
- **A round:** the pet always starts, with a red X, and plays on a free square at random, even when it could win: the player has to steer it into winning. Its turn takes 1 s: a 0.5 s pause, then its mark. Then the free squares blink until the player puts a blue O on one of them. A tap on a taken square, or during the pet's turn, does nothing.
- **The end of a round:** three marks in a row, or a full board. A gold line crosses the three marks for 1 s (a draw: 1 s without a line), then the pet reacts for 2 s: happy if it won, sad otherwise.
- **A draw** isn't a loss: it uses up a round, and the pet is sad.

**Number guessing:** the player must find the pet's number, from 1 to 10, in **3 guesses or fewer**, in 3 rounds out of 5.
- **A round:** the pet thinks for 1 s, then the ten numbers blink until the player picks one. The pet's number is drawn after that first guess, among the nine others, all equally likely: the first guess is never right. A wrong guess turns yellow and the pet thinks it over for 1 s ("..."), then answers: a red arrow up says its number is higher, a blue arrow down that it is lower. The numbers ruled out disappear at once, and the others wait for the next guess in their places.
- **Guesses:** three dots, one goes grey with each guess. After a third miss the round goes on until the number is found, but it is failed. The dots turn yellow again when the next round's numbers wait for a guess.
- **Found:** the number turns green and shows in the pet's thought for 1 s, then the pet reacts for 2 s: happy if the round succeeded, sad otherwise, the three grey dots blinking red.
- **How hard:** halving the numbers left at every guess succeeds about 79% of the time.

**Mental math:** the player must answer **4 sums out of 6** right.
- **The sums:** 2 additions and 2 subtractions of numbers from 1 to 20, and 2 multiplications of numbers from 1 to 10, in random order. An answer can be negative.
- **The cards:** three, in random order: the right answer, one off by 1 to 3 and one off by 5 to 10, each above or below it. A wrong answer can be negative whatever the operation.
- **A round:** the sum shows alone for 0.5 s, then the cards, blinking until the player picks one. The card rises, green if it is right, red if it is wrong, and the right one turns green too. After 1 s the pet reacts for 2 s: happy if the answer was right, sad otherwise.

**What they look like** (nothing covers the eyes or the mouth; furniture stays still in the head shake):
- **Reading** (24 s loop): the pet sits in the power nap's red armchair (5.4), raised like in the nap, an open book on its lap, lying flat, wider than the body, held by its outer edges, the hands over it. The book is slim: one row of pages at the edges, three near the spine, a grey crease in the middle, a blue cover. Every 2 s a page turns: it peels up at the right edge, arches over the spine to the right, then to the left, then a rest. The page is 2 px thick, white with a grey underside, no outline, and never rises above the mouth. The pet blinks every 8 s. Every 6 s a thought rises from the head, up and to the right: a dot, a second dot, then a thought bubble (a white ellipse with an outline, like therapy's) showing what the book is about for 4 s, then the bubble pops (short strokes bursting out) and a pause. The thought never touches the pet, its hair or its accessories, and stays clear of the bars and the busy clock. No reading glasses (the nerd keeps its own). The cane is put aside. The four topics, in order:
  - **Science:** E=mc² in blue ink beside a round flask of green liquid; a bubble rises from its neck every other frame.
  - **Science fiction:** a white spaceship with red fins flying through black space toward the right, a flickering flame behind it, stars twinkling in turn, an orange ringed planet, a soft blue glow at the bottom (dithered).
  - **Love story:** a couple dancing the tango, cheek to cheek, their joined hands held out: her in a red dress, him in a black suit. Her back leg stretches out on the floor, then kicks up behind her. Beside them, a heart cracks, breaks in two, cracks again as it mends, and is whole again with two yellow sparkles.
  - **Fairy tale:** a knight in silver armor and a blue surcoat with a gold belt, a red plume, his lance raised with a red pennant, gallops a bay horse (black mane, tail and lower legs; a blue saddle cloth with a gold trim) toward a castle on a green hill; the castle's flag flaps.
- **Video games:** the pet sits in a black racing chair with red stripes (the headrest above its head, a star base on wheels), a controller seen from above in both hands, grips toward it, a button lit every other frame. A flat TV on a low wooden cabinet stands at the right, its right side nearer and taller. The screen changes color every 1 s (blue, green, purple, light blue) with a little game on it, and a dotted patch of the same light sits on the floor. The pet leans 1 px left once and blinks once per 4 s loop.
- **Board games:** on the full-screen stage of the minigames (9.8, `9-interface.md`), a cosy game-night room: a light wallpaper with small olive diamonds, a wooden floor, a shelf with game boxes, a floor lamp and a violet rug. The pet stays visible all along: it idles like at home (7.1, `7-visuals.md`) while the player chooses, and otherwise stands still or reacts.
  - **Rock paper scissors:** three white cards with bold pictures and no text (a grey rock, a sheet of lined paper, red-handled scissors); their outline turns gold when they blink. The pet's card waits face down, a violet lattice. "LOSE!" in big blocky letters for 2 s at the start; "YAY!" or "AWW" for 2 s at the end. Six discs at the top left, one per round: grey, then a green tick for a round the player lost, or a red cross.
  - **Tic tac toe:** a white board like the cards, with grey lines. The free squares turn a very light green when they blink. "LOSE!", "YAY!" and "AWW" as above, the board waiting for them to go. Three discs, one per round. The pet keeps its neutral face but for its reactions.
  - **Number guessing:** "GUESS!" for 2 s at the start. Ten white tiles in two rows of five, with a gold outline when they blink. The pet's thought is a white bubble beside its head: "?" until the round's first guess, "..." while it thinks a wrong one over, then the arrow of the last guess, then the number once found. A wrong guess is yellow, the number once found green. Three yellow dots under the thought, the guesses left: grey once used, blinking red when the pet is sad. Five discs.
  - **Mental math:** "SOLVE!" for 2 s at the start. The sum in white on a blackboard with a brown frame, on the wall ("12 - 19 ="), and three white cards with the answers. Six discs.
  - **Only the game's faces show:** neutral is the plain face, whatever the pet's statuses. An ill pet keeps its marks (green body, fever, skull) but not the illness's sad face. The body color and the accessories of its type stay.
  - **Reactions:** happy, it hops twice, eyes screwed shut and mouth open, with two yellow sparkles; sad, it sinks a little, eyes closed, with sad eyebrows and a tear rolling down. It is happy again for the 2 s of "YAY!", whatever its last round, and stands still under "AWW".
- **Working out** (12 s loop, 4 s each):
  - **Pull-ups** (front view): a bar on two posts, in front of the pet and of everything on it, the sulk lines included. The pet hangs, pulls up halfway, then gets its chin over the bar, where only its screwed-shut eyes show; its mouth is behind the bar. The hands stay on the same spot of the bar and the pet goes straight up.
  - **Bench press** (side view, lying on its back, head on the left): on a red padded bench, pushing a barbell seen end-on (a plate in its hand) up and down. A depressed pet's sulk lines stand upright over the top of its head (on the left), just touching it.
  - **Treadmill** (side view): the walk cycle on a dark belt whose marks move, a console in front. The cane shows, since the hand is free.
- **Arts** (12 s loop, 6 s each):
  - **Guitar:** an orange acoustic guitar across the body, neck to the left. The fretting arm comes from under the neck with the hand over it; the strumming forearm crosses the guitar to the sound hole, moving 2 px. Two music notes rise on the right, the pet sings (its mouth opens every other second) and blinks.
  - **The music by Art:** below Art 3 the notes are small and black. From Art 3, one note of the two on each side is pink or gold instead (a different one at each rise), and the other stays black: a bit bigger, with no black outline, drawn in 2-px strokes of the color with a darker side (purple on the pink, orange on the gold) and a white glint on the heads. At Art 5, three butterflies flutter around too (orange, light blue, pink), on small loops above the notes and on both sides of the head, beating their wings every other frame; they don't move with the head shake. The same goes for busking (5.8).
  - **Painting:** an easel at the right, a palette over the left hand, a brush in the right one dabbing at the canvas, its tip in the color being painted. The blank canvas fills in every 1.5 s: sky and grass, the sun, a flower.
  - **The painting by Art:** the canvas grows with the pet's Art, its left edge always at the brush's tip, clear of the pet, and fills in at the same pace. From Art 3, a wide landscape on a bigger easel: the sky and snowy mountains, then green hills, a lake and a tree, then the sun, a red-roofed house and flowers (the brush blue, green, then red). At Art 5, a tall 30×44 portrait canvas with Leonardo da Vinci's Mona Lisa, turned slightly to the left, lit from the upper left, its in-between tones dithered (checkers of two palette colors; the one sprite allowed more than one shade per material, 7.1, `7-visuals.md`); its easel comes in two pieces, the canvas and the stand, since a prop is at most 48 px tall (7.1, `7-visuals.md`). It fills in as a hazy landscape (crags, a lake, a winding road, a bridge), then her dark hair (a high hairline, falling straight down to the shoulders, right against the neck), dark dress (a deep U neckline with a gold trim) and golden sleeves (the forearms crossing low to the hands) around a blank face, neck and hands, then her face (heavy-lidded eyes looking at us, the nose's shadow, the smile), neck and chest, and her folded hands, the right one on top (the brush blue, dark brown, then beige).
- **Walk:** side view (7.1, `7-visuals.md`), the pet centered on the screen, walking right: 4 steps every 2 s, the body bobbing 1 px on the first and third step, a blink every 4 s. The cane goes along in the near hand. The park scrolls past: a still ground (lawn, a beige path the pet walks on, lawn in front), trees, bushes, a bench and a lamp post behind it at 4 px per frame, and flowers, rocks and grass tufts on the near lawn at 8 px per frame, below its feet (never over the pet). Both scrolling layers repeat every 320 px.
- **Gardening:** a 24 s loop in a garden that stands still: a white fence with two little pots hung on it, sunflowers, tomatoes on a stake, beds of strawberries, flowers, lettuces and carrots, and two big pots in front, a basil and tulips. The pet wears a straw hat (no béret, no headband, the cane put aside) and jumps straight from one of six places to the next, 4 s at each: it waters the basil, digs in the front bed, waters the tulips, digs by the strawberries, waters the tomatoes, digs by the flowers. A plant that has had its water glints. It holds the trowel by its red handle. An orange butterfly flutters above, never over the pet.
- **Meditation:** a 16 s loop. The pet sits on a round purple cushion on a straw mat, its legs crossed, its hands on its knees, its eyes closed, perfectly still. For 4 s of the 16 it floats up 3 pixels, just enough to see its crossed legs above the cushion, under a faint arc of at most five small dots. Incense smokes at the left, a candle burns at the right, and a little behind the pet are a small untidy pile of three old leather books, brown and dark red (left) and a small bonsai in a low grey tray (right). The cane is put aside.

### 5.7 Healing
All-or-nothing: cancelling has no effect.

| Action | Duration | Cost | Cooldown | Effects |
|---|---|---|---|---|
| Doctor | 13 min | 6 (from the adult birthday cake: 7, from the old one: 9) | 4 h | Cures an illness and stops the sneezing, then +0.5 Happiness, Hunger, Hygiene and Energy, +2.5 Health. Refused at Health 5, unless ill or sneezing |
| Therapy | 8 min | 6 | 4 h | +3 Happiness (depressive: +3.5). Exempt from the depressive and hyperphagic Happiness caps (6, `6-types.md`). Refused at Happiness 5 |
| Vitamins | 5 s | 6 | 6 h | Only from the adult birthday cake (8.5, `8-lifecycle.md`): before it, the menu doesn't show them. +1 Health, then 6 h of protection (4.1, `4-passive.md`), and stops the sneezing. Never refused, at Health 5 too |
| Hospital | 1 h | None | 9 h | Only from the adult birthday cake, like the vitamins. Cures an illness, then +0.5 Happiness, Hunger, Hygiene and Energy, +1 Health. Refused at Health 5, unless ill |

- **The cure:** a completed visit to the doctor or the hospital heals an illness (4.10, `4-passive.md`), even one that struck during the visit. It frees the capped stat before the visit's gains, and gives 6 h of immunity. The doctor, not the hospital, also stops the sneezing before an illness, with the same immunity. A healthy patient gets no immunity. Nothing else cures an illness: not the vitamins, the salad nor the spa. The vitamins stop the sneezing, with no immunity of their own: their 6 h of protection already hold the count (4.10, `4-passive.md`).
- **The visit's gains** come in the order of the table: the Happiness first lifts the Energy cap (4.5, `4-passive.md`) and the anorexic Hunger's (4.2). They are ordinary gains: the types' Happiness caps hold (6, `6-types.md`), and the Hunger isn't a meal (no overeating, no overflow, no Hygiene cost).
- **Safe at the hospital:** a pet can't die during the visit. Its Health never goes below 0.5, and the losses stopped there are forgotten, not kept for later. An old pet whose moment comes (4.8, `4-passive.md`) stays until the visit ends, then leaves at that very moment, before anything waiting in the queue. The care can still save it: if the visit's Happiness brings back enough years (4.8), the pet lives on. Cancelling the visit ends the protection at once, and the coffee haste halves it with the visit. A pet out of Energy still collapses at the end of the visit (H5, 4.1), and survives it if the visit was completed.
- **The cure shows** when the pet is back home (real time, 9.5, `9-interface.md`): small plain green crosses around its head for 2 s when an illness is healed, the stars of a new haircut (5.9) for 1 s when only the sneezing is stopped (the doctor or the vitamins). Not for a healthy patient, nor after a cancelled visit, and not if another action, a birthday cake, the bed or a head shake comes first.
- **The doctor's price** goes up with the birthday cakes (8.5, `8-lifecycle.md`), not the age in years: 6 coins, 7 from the adult cake (20 years), 9 from the old one (50 years) to the end of its life. A pet that is 20 but whose cake is still waiting pays 6. A cake only plays when the pet is free, so the price checked at the start is the price charged at completion, even if the pet turns 20 or 50 during the visit.
- **Vitamins' protection:** for 6 h from their completion, the passive Health losses are paused (4.1, `4-passive.md`). It lasts as long as the cooldown, so a player who takes them on time, for 24 coins a day, keeps the pet protected.

**What they look like** (nothing covers the eyes or the mouth; the furniture and the other characters stay still in the head shake; the cane is put aside, except with the vitamins):
- **Doctor** (8 s loop): the pet sits on the edge of a blue exam table with a paper sheet, its feet dangling in front of the pad, its hands resting on the table. An eye chart hangs on the wall. The doctor is a ravioli (a square of pasta with a crimped edge) with a head mirror on a grey band, a white coat with lapels and a pen in its pocket, and light-blue gloves, standing on a wooden step stool just in front of the table's right end. It is another character, never a gnocchi, so it can't give a pet's tint away.
  - **Stethoscope** (4 s): the chest piece on the belly at two spots. At each one the pet breathes in (its body rises 1 px, eyes closed), holds, then breathes out (mouth open). The doctor blinks once.
  - **Reflex hammer** (2 s, twice): raised, a tap just below the right knee, then the right foot kicks out to the side, the hands coming up off the table and the mouth open in surprise.
- **Therapy** (8 s loop): the pet lies on its back on a green chaise longue, turned like in bed (7.1, `7-visuals.md`), its head against the rolled end at the right, on three thick, rounded seat pads. The couch is seen a little from above: the seat's top, a tufted back sloping up to the head end, bun feet. The hands rest on the belly. The pet talks for the first 4 s (the mouth opens every other frame, one hand gesturing every other time) and blinks twice. A thought bubble floats above it, its small circles ending above the forehead: a rain cloud with falling drops, the sun peeking out, then the sun shining. The therapist sits at the left in a brown wingback armchair seen from behind: only a grey head with a bun peeks out of the dip in its top, and a forearm in a purple sleeve comes out from behind it, writing on a clipboard (half hidden behind the puffy rolled armrest) that fills with lines. A depressed pet's sulk lines stand upright over the top of its head, as in bed.
- **Vitamins** (5 s, played once): the pet tosses a red and white pill up with its left hand, catches it in its open mouth, gulps with its eyes closed, then hops with yellow sparkles around it. The cane stays in its right hand.
- **Hospital** (8 s loop): the pet lies awake in a white bed on wheels, turned like in its own bed (7.1, `7-visuals.md`), under a light-blue blanket that rises as it breathes. A bag of tomato sauce hangs right next to its pole, dripping, and a heartbeat monitor stands at the right, a beat every 2 s. The tube and the monitor's blue wire, which drops straight down from the screen, go behind the pet: they are fixed on its back. A ravioli nurse with a red cross on its cap writes on a clipboard at the foot of the bed. A depressed pet's sulk lines stand upright over the top of its head, as in bed.

### 5.8 Work
All-or-nothing: cancelling has no effect. Each job has its own cooldown.

| Job | Duration | Cooldown | Pay | Effects | Animation |
|---|---|---|---|---|---|
| Desk job | 15 min | 4 h | 2 + floor(Intelligence) coins | −0.5 Energy, −1.5 Hygiene | Loops between typing on a laptop at a desk, drawing on a whiteboard, and making a coffee at a coffee machine (no effect). No glasses |
| Manual labor | 15 min | 4 h, 15 min less per 0.5 Fitness (see below) | 1 + Fitness bonus − malus coins, never below 0 (see below) | Energy and Hunger by Fitness (see below), −2.5 Hygiene. Counts as exercise (4.6, `4-passive.md`) | Wears a hard hat. Loops between mining and using a jackhammer |
| Busking | 10 min | 1 h 30 | 0 to 6 coins, by Art (table below), one roll at completion | −0.5 Energy for every second busk within 12 h (see below), −1.5 Hygiene (at Hygiene 0, for the artistic type, nothing) | The pet plays the guitar and sings into a microphone on a mic stand, eyes closed, with music notes flying around it. Behind it are a bench and a bush, and a very small Eiffel Tower in the far background. Passers-by walk past in front |
| Influencer | 8 min | 1 h | floor(Fame) coins, read before the roll (so 0 below Fame 1) | One roll at completion changes the Fame (below); −0.5 Hunger, −0.5 Hygiene, no Energy. At Fame 5, burnout (below). Only from the adult birthday cake (8.5, `8-lifecycle.md`) | Streams from a gaming desk (see below) |

- Desk job pay uses only Intelligence. Manual labor pay uses only Fitness.
- **Job level** (display only, 9.3, `9-interface.md`): each job has a level from 0 to 10, twice its stat (one level per 0.5): desk job → Intelligence, manual labor → Fitness, busking → Art, influencer → Fame. It shows how much the pet's skill counts for that job and changes no rule, pay or cooldown.
- **Manual labor and Fitness:** the pay is 1 coin plus a Fitness bonus: +1 from Fitness 2.5, +2 at Fitness 5 (the highest bonus reached, they don't add up: Fitness 0 to 2 → 1 coin, 2.5 to 4.5 → 2, 5 → 3). Then the malus (below) applies, and the pay never goes below 0. The cooldown is 4 h minus 15 min per 0.5 Fitness: 4 h at Fitness 0, 3 h 45 at 0.5, 2 h 45 at 2.5, 1 h 30 at 5. Both use the Fitness when the job completes.
- **Manual labor costs** also depend on the Fitness when the job completes, the same for every type:

| Fitness | 0 | 0.5 to 1.5 | 2 to 3.5 | 4 to 5 |
|---|---|---|---|---|
| Energy | −1 | −0.5 | −0.5 | 0 |
| Hunger | −0.5 | −0.5 | 0 | −0.5 |

- **Busking Energy comes in pairs:** a busk is free unless it completes less than 12 h after the last free busk that isn't paired yet. Then it costs 0.5 Energy (it overflows and can make the pet collapse, 4.0, 4.5, `4-passive.md`) and pairs with it; otherwise it is free and becomes the unpaired one. So 4 busks within 12 h cost 1 Energy, 3 cost 0.5, and one per 12 h costs nothing. A busk exactly 12 h later counts as free. Cancelled busks don't count.
- **Busking and Fame:** from the adult birthday cake (8.5, `8-lifecycle.md`), a second roll after the pay's, always drawn (Fame 5 included): 5%, +2% per 0.5 Art at completion (25% at Art 5), for +0.5 Fame. A talented busker gets noticed. It doesn't start the count of the Fame decay over (4.11, `4-passive.md`). Before the cake, only the pay is rolled.
- **Busking pay:** one roll at completion, against the chances for the pet's Art at that moment. Columns are the coins earned, cells the chances (– is 0%). From Art 1 a busk always pays at least 1 coin. No pet type changes it.

| Art | 0 | 1 | 2 | 3 | 4 | 5 | 6 | Average |
|---|---|---|---|---|---|---|---|---|
| 0 | 40% | 50% | 10% | – | – | – | – | 0.70 |
| 0.5 | 20% | 50% | 25% | 5% | – | – | – | 1.15 |
| 1 | – | 50% | 35% | 15% | – | – | – | 1.65 |
| 1.5 | – | 40% | 35% | 20% | 5% | – | – | 1.90 |
| 2 | – | 35% | 35% | 20% | 10% | – | – | 2.05 |
| 2.5 | – | 25% | 40% | 25% | 10% | – | – | 2.20 |
| 3 | – | 20% | 30% | 25% | 20% | 5% | – | 2.60 |
| 3.5 | – | 10% | 30% | 25% | 20% | 10% | 5% | 3.05 |
| 4 | – | – | 25% | 25% | 25% | 20% | 5% | 3.55 |
| 4.5 | – | – | 20% | 20% | 35% | 20% | 5% | 3.70 |
| 5 | – | – | 10% | 20% | 35% | 25% | 10% | 4.05 |

- **Manual labor malus:** −1 coin per full point of Energy below 2, measured when the job starts: Energy 1.5 → no malus, 1 or 0.5 → −1, 0 → −2.
- **The influencer's roll** (one per stream, always drawn, Fame 5 included), against the Fame before it, one result at most. Viral gains 1% and the climb 2% per 0.5 Fame; bad buzz is a flat 10%, only from Fame 1. Fame stays within 0 to 5 (viral at 4.5 gives 5).

| Fame | Viral (+1 Fame) | Climb (+0.5) | Bad buzz (−0.5) | Nothing |
|---|---|---|---|---|
| 0 | 5% | 15% | – | 80% |
| 1 | 7% | 19% | 10% | 64% |
| 2 | 9% | 23% | 10% | 58% |
| 3 | 11% | 27% | 10% | 52% |
| 4 | 13% | 31% | 10% | 46% |
| 5 | 15% | 35% | 10% | 40% |

- **Burnout:** a stream started at Fame 5 (read before the roll) also costs 0.5 Happiness, which can overdraw it and take Intelligence (4.3, `4-passive.md`). One that only reaches 5 with its roll doesn't.
- **The order at completion:** the pay, the roll and its Fame, Hunger, Hygiene, the burnout; then the count of the Fame decay starts over (4.11, `4-passive.md`). A cancelled stream changes nothing, the count included.
- A stream waiting in the queue (5.1) starts at its turn whatever the Fame by then, and pays the Fame at its completion.
- **How a stream went shows** when the pet is back home (real time, 9.5, `9-interface.md`), for 2 s, like the cure (5.7): a climb gives a flat blue thumb up and two small blue "subscriber +" icons (a minimal person with a plus) around its head; viral gives yellow stars and four blue "subscriber +"; a bad buzz gives a red thumb down and two red "subscriber −". Nothing shows when nothing happened. The look follows the roll, so a climb at Fame 5 still shows. A busk that raises the Fame (above) shows the climb's. Not if another action, a birthday cake, the bed or a head shake comes first.

**What they look like** (nothing covers the eyes or the mouth; the furniture, the ground and the passers-by stay still in the head shake):
- **Desk job** (12 s loop, 4 s each). No glasses (the nerd keeps its own).
  - **Typing:** seated behind a wooden desk, the laptop's lid seen from the back just under the mouth, the hands partly behind it, tapping in turn. A mouse with its cable at the left, a potted plant on the desk.
  - **Whiteboard:** a whiteboard on a stand at the right, turned toward the pet (its right edge nearer and taller), covered in a brainstorm: a big blue circle with words, a red triangle, a green box, arrows, scribbled words, a yellow and a pink sticky note. A marker in its right hand, the pet draws a new green circle at the board's edge, a quarter per frame, then an arrow from it, then blinks and looks at it.
  - **Coffee:** a sleek bean-to-cup machine (a clear hopper with a few beans on top, a black body, a silver front with a display, a dual spout, a red start button on its side) on a wooden counter at the left. The left hand reaches up to the button, two streams fill the white mug, it steams, then two sips with the coffee's own mug (5.3).
  - The cane is put aside, except at the coffee machine and once the drawing is done, when the right hand is free.
- **Manual labor** (12 s loop, 6 s each): a yellow hard hat over the hair, front and side versions (the béret and the headband are put aside; the glasses and the eyebrow ring stay). The cane is put aside.
  - **Mining** (side view, facing right): three swings of a pickaxe over dirt ground, at a rocky cliff on the right (faceted grey stone, a dirt cap, dirt pockets, big lumps of coal, gold specks); a mine cart heaped with coal and gold on a short track at the left. The wind-up (the pickaxe behind the head, the arm crossing the back of the body, never the face), overhead (the pickaxe above the hat), then the strike: the pet leans in 1 px and closes its eye, the pickaxe's front spike hits the cliff face, chips fly and a pebble falls. Each strike spreads a crack, and the pile of pebbles at the cliff's foot grows.
  - **Jackhammer** (front view): on a concrete sidewalk beside a road with lane markings, a traffic cone at the left, three cinder blocks and a messy heap of bricks at the right. The body, the arms and the jackhammer shake while the legs stay put; dust puffs at the bit and cracks spread in the slab.
- **Busking** (24 s loop): the guitar and the strumming of arts (5.6), eyes closed all along, the mouth open every other second. A black mic stand at the left, the mic just beside the face at mouth height; notes rise on both sides, some of them pink and gold from Art 3, with butterflies at Art 5, as in arts (5.6). An open guitar-shaped case lies at the right with coins in it: every 6 s a coin flies in and lands with a sparkle. The cane is put aside.
  - **Passers-by:** one at a time walks across the bottom of the screen, seen from behind (no faces), 16 px per frame, a new one every 6 s, in alternating directions: a ravioli, a penne with a red cap, a farfalle, a pasta shell with a béret. They are other pastas, never gnocchis: a normal-colored gnocchi beside a depressive pet would give its paler tint away.
  - **A famous busker** (from Fame 3, 4.11, `4-passive.md`; a look only): the penne and the shell hold up a phone at their right as they cross, filming the pet; the ravioli and the farfalle pass as usual. Same speed, same order.
  - **The busking spot** is still (no scrolling, nothing in front): a sandy square, a green bench at the left, a bush at the right, two plane trees, and far behind a row of trees with a very small Eiffel Tower.
- **Influencer** (16 s loop, 8 s each): one desk scene, the pet seated behind a black gaming desk facing the player, a purple light strip under its top, the racing chair's headrest of the video games (5.6) behind it. A keyboard and a mouse low on the desk, under the mouth; a monitor on the desk at the right, turned toward the pet so it never covers the face, showing the chat and the red dot of the live stream, with a small facecam in its corner; a podcast microphone on a short desk stand beside the face. The cane is put aside; the béret and the headband stay.
  - **Working:** the left hand typing, the right one on the mouse, while talking.
  - **Gaming:** a space shooter on the monitor, the pet leaning in, the left hand faster on the keys, talking; the boss blown up, a cheer at the end, both arms up beside the head.
  - **The setup grows with the Fame** (a look only): below 2, at home, with a small webcam on the monitor, its red recording dot blinking; from 2, a ring light on a stand at the left with a camera in its middle, and hexagonal LED panels on the wall right above the pet, in a wave of pastel colors (light blue, violet, pink, mint) that move along every 2 s, their light catching the top of the chair and the monitor's top-left corner; from 4, the studio: a grey wall with two squares of dark acoustic foam in the upper corners, and a wooden floor.

### 5.9 Outings
Paid treats, only from the adult birthday cake (8.5, `8-lifecycle.md`): before it, the menu doesn't show the category. All-or-nothing: cancelling has no effect and charges nothing.

| Outing | Duration | Cost | Cooldown | Effects |
|---|---|---|---|---|
| Restaurant | 8 min | 5 | 3 h | +1 Happiness, then Hunger filled to 0.5 over its maximum, −0.5 Energy, the meal's Hygiene cost (−1, then −0.5 30 min later) |
| Cinema | 10 min | 4 | 6 h | +1, +1.5 or +2 Happiness (one roll at completion, a third each), then +1 Hunger, −0.5 Energy, −1 Hygiene |
| Drinks with friends | 16 min | 4 to 8 | 15 h | Random, from the evening (below): Happiness, then Hunger and Energy. Always −0.5 Health, −1.5 Hygiene |
| Barber | 10 min | 12 | 24 h | A new random haircut, +1 Happiness |
| Spa | 20 min | 9 | 12 h | +1.5 Happiness, then +2.5 Energy, +1 Health |

- **An outing is not an activity** (5.6): the Happiness pace, the nerd's 5 extra minutes and the type rolls don't apply, and no type refuses one (the active type goes out at any Energy). The coffee haste (5.1) does apply.
- **Refused** at Hygiene 0 (4.4, `4-passive.md`), by every type, the artistic one included. The restaurant is also refused like a meal (below). Otherwise allowed at full stats.
- An old pet's Intelligence decay (4.7, `4-passive.md`) doesn't restart.
- **The restaurant is a meal** (4.2, `4-passive.md`): refused like one (5.2), at Hunger 5, at Happiness 1 or less (unless Hunger is below 1) and at the anorexic cap, and it costs the Hygiene of one (5.3). It is not a burger: the workout cooldown doesn't change (5.3).
  - **It always goes 0.5 over the maximum:** never an overeat (that starts 1 point over), but always a hunger overflow: 0.5 more Happiness for the hyperphagic type, 0.5 less for the anorexic type.
  - **The Happiness comes first,** so it raises the anorexic maximum, unlike a meal at home (4.2): from Happiness 3 and Hunger 2, the pet leaves with 3.5 of each (4 each, then the overflow's loss cuts both).
  - Its +1 Happiness goes past the hyperphagic cap, not the depressive one (6, `6-types.md`).
- **The cinema's popcorn is not a meal:** a full or sad pet can go, and there is no later Hygiene loss (4.4, `4-passive.md`), no overeating and no hunger overflow (4.2, `4-passive.md`). The anorexic hard cap still holds: the Happiness comes first, so it makes room for the Hunger. The depressive and hyperphagic Happiness caps hold too (6, `6-types.md`).
- **Drinks with friends:** one roll at completion picks the evening, then one roll each picks its price, Happiness, Energy and Hunger among the values below, each as likely:

| Evening | Chance | Price | Happiness | Energy | Hunger |
|---|---|---|---|---|---|
| Quiet | 40% | 4 or 5 | +1.5 or +2 | 0, +0.5 or +1 | −1, −0.5 or 0 |
| Good | 35% | 5 or 6 | +2 or +2.5 | −1, −0.5 or 0 | 0, +0.5 or +1 |
| Wild | 25% | 7 or 8 | +2.5 or +3 | −2, −1.5 or −1 | +1, +1.5 or +2 |

  - **The pet needs 8 coins to go,** the most it can cost: with less, the outing is greyed out (5.2). The menu shows "4-8" (9.3, `9-interface.md`).
  - **Effects, in this order:** the price, Happiness (it raises the anorexic Hunger cap and a sad pet's Energy cap), Hunger, Energy, −0.5 Health, −1.5 Hygiene. Losses overflow as usual (4.0, `4-passive.md`).
  - **At Health 0.5 the pet can go, and dies of it,** like the 5th coffee (5.3).
  - **Not a meal,** like the popcorn: a full or sad pet can go, with no later Hygiene loss, no overeating and no hunger overflow. The anorexic hard cap still holds. A coffee drunk there is only a picture: no haste, and it doesn't count toward too much coffee (5.3).
  - Its Happiness goes past the hyperphagic cap, and past the depressive one by 1 point only, up to 4 (6, `6-types.md`).
  - **How it went shows when the pet is back home** (real time, 9.5, `9-interface.md`): nothing after a quiet evening, the stars of a new haircut (below) for 1 s after a good one, three small purple spirals circling its head for 2 s after a wild one. Not if another action, a birthday cake, the bed (a collapse) or a head shake comes first.
- **The barber's haircut** (7.3, `7-visuals.md`) is one of the 12 others with equal chance, never the one the pet has. It shows when the action ends: until then, and after a cancel, the pet keeps its own. The mustache never changes. The price is high on purpose, so that most pets keep their own haircut. The +1 Happiness goes past the depressive cap, not the hyperphagic one (6, `6-types.md`).
- **The spa's Happiness comes first,** so it raises a sad pet's Energy cap (4.5, `4-passive.md`) before the Energy: from Happiness 0 and Energy 2, the pet leaves with 4.5 Energy. It goes past neither the depressive nor the hyperphagic Happiness cap; the Energy and the Health are gained all the same.
- **Restaurant look:** one of three restaurants, each as likely, for the whole meal. The pet sits facing us behind a table, its glass beside its plate, and has three courses in turn, 4 s each. The cane is put aside.
  - **Italian:** pasta, a sip of red wine, ice cream. Red brick, a window on the sea and a volcano, a checkered tablecloth.
  - **Asian:** fried shrimp, steaming ramen, a sip of beer. Paper walls, blue curtains, red lanterns, a wooden counter; chopsticks.
  - **Mexican:** nachos with guacamole and salsa, a taco held in both hands, a sip of agua fresca through a straw. A pink and blue wall, paper flags, a cactus, a sombrero, a striped tablecloth.
- **Cinema look:** a dark room (7.1, `7-visuals.md`), the pet in the middle of the front row, two darker rows of empty red seats behind it. It eats popcorn from a striped box, then drinks a soda. The light and its face follow the film: white and pale blue, the eyes open; blue, with sad eyebrows, drooping eyes and a tear; yellow, laughing with the eyes screwed shut. The cane is put aside.
- **Drinks look:** an evening on a café terrace under string lights, one of three, each as likely: above the roofs at sunset, in front of the lit café under its awning, or above the roofs on a starry night. The pet sits behind a small round table, facing us, between two friends seen from the side on red chairs. They chat, clink their glasses, sip, then one of the three, picked at random, tells a joke and they all laugh. 12 s, looping. The cane is put aside.
  - **The friends** are gnocchis, one male and one female, on either side. They are told apart by their haircut: crew cut, side part, short spikes, short curls, spring curl, kiss curl and flame tuft for the male one; bob, top bun, two buns, side part with a flower, side sweep and side ponytail for the female one. Their types are random too, in the colors and with the traits of the type. A friend never has the pet's type nor its haircut. They blush and show no other status, and one male friend in ten has the mustache.
  - **Everyone has a drink,** random: a soda, a coffee, a beer or a glass of wine. It is only a picture.
  - Nothing is saved: the whole evening comes from the moment it starts, so a reload shows the same one.
- **Barber look:** the pet sits facing us in a red barber chair with orange highlights, the hairdresser behind it: a square ravioli with a side parting, a curled mustache, a white coat and a bow tie. First the scissors, bits of hair flying, then a red hair dryer, the pet's eyes screwed shut. A sink and shampoo bottles on one side, a mirror on the other: never behind the pet, and it never shows it. The cane, the béret and the headband are put aside; the mustache stays.
- **The new haircut sparkles** for 1 s: yellow stars around the head of the standing pet, when the barber is done (real time, 9.5, `9-interface.md`). Not if another action, a birthday cake, the bed or a head shake comes first.
- **Spa look:** three places in turn, 4.5 s each, the pet's eyes closed: a sauna (on a wooden bench, a towel on its lap and another on its head, beside a hot stove), an outdoor hot spring in the snow (in the water up to the chin, the towel on its head), and a hot-stone massage (lying on a table under a sheet, three warm stones on its back, a ravioli masseur beside it). The cane is put aside, and the béret and the headband where the towel goes.
- **Sunglasses** (a look only): from Fame 5, the pet wears sunglasses on its eyes at the restaurant and the drinks with friends, the only thing ever drawn over its eyes: a black frame over the hair and dark lenses; the nerd's round glasses get dark lenses instead (one pair). The dark circles don't show behind them; the sad eyebrows, the eyebrow ring and the headband stay. Not at the cinema, the barber or the spa, and never on the friends. They follow the Fame as it is: one that drops below 5 during the outing takes them off.

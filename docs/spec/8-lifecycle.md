## 8. Lifecycle

### 8.1 Egg phase
- A new game, or a new generation, starts with a wobbling plastic bag of gnocchi pasta. No information or stats are shown. The pet's look (haircut and rare mustache, 7.3, `7-visuals.md`) is rolled now, even for the first pet. Only the barber (5.9, `5-actions.md`) can change the haircut later.
- **The bag:** clear plastic tied at the top, the gnocchi showing through it, a red label with a little gnocchi on it. It wobbles by squashing (wider, shorter) and stretching (narrower, taller) in place, its bottom on the ground: upright, squashed, upright, stretched (2 s loop). It stands on the pet's spot, where the departing pet put it down (8.2).
- After 30 seconds the bag pops and the pet is born. Birth time = egg start + 30 seconds. All timers and aging start at birth.
- **Hatching early:** the player can hatch the bag before its 30 seconds are up (9.1, `9-interface.md`). The pet is then born at that moment, and everything else is the same: the hatching animation, and all timers and aging from that birth time.
- **Hatching** (1 s): the bag jumps 2 px, stretched (500 ms), then bursts (500 ms): a yellow and white star, torn bits of plastic and gnocchi flying out. Then the pet appears.
- If the player is away at hatching time and returns **within 10 minutes after birth**, the hatching animation plays as if it just happened. Aging and stats still count from the real birth time.
- If the player returns more than 10 minutes after birth, the animation is skipped.
- The animation only plays while the player is there (not away, 4.5): one cut short by the player leaving plays again from the start when they return, within the same 10 minutes.

### 8.2 Natural death
- Happens at the scheduled moment (see 4.8, `4-passive.md`), or at the end of the hospital's visit for a pet that is there and that the care doesn't save (5.7, `5-actions.md`).
- Animation (the farewell, 17.5 s, in side view): the pet walks down a street of houses (3 s, the street scrolling past), buys a bag of gnocchi pasta at the supermarket (4 s: in the doorway, the sliding doors close over it, a coin pops up, the doors open on it holding the bag), then comes home (10.5 s: in from the left carrying the bag in front of it, puts it down on its own spot, blinks, and walks off to the right, behind the bag).
- The pet looks as it does, its type traits, haircut, mustache and cane (if not fit) included (the look of the last birthday cake it had, 8.5), but shows no status (7.2, `7-visuals.md`) except the blush, like the ghost, and it is awake even if it left from its bed.
- The farewell only plays while the player is there: if the pet leaves while the player is away (4.5), the farewell waits for them, however long they are away, and plays in full when they return. One cut short by the player leaving plays again from the start.
- Then the game resets (8.4) and a new egg phase begins: the bag on the floor is the new egg, on the same spot. The new pet inherits the old one's trained stats (8.4).

### 8.3 Death from health
- When Health reaches 0, the pet becomes a small grave, with a cute ghost MataGnocchi (ghost-shaped, no arms or legs) with a halo above it. Never at the hospital (5.7, `5-actions.md`).
- **The grave:** a rounded grey headstone with a little gnocchi carved on it, on a mound of earth with grass and a flower. **The ghost:** the gnocchi's pillow shape in white with two ridges, a wavy hem instead of legs, the pet's own neutral face (eyes, mouth, blush) and a gold halo. It hovers over the headstone and bobs 1 px every 500 ms.
- All stats and timers freeze.
- Clicking or tapping the ghost, or the **Say goodbye** button (9.1, `9-interface.md`), sends it to heaven: it floats up off the screen, faster and faster (3 s), the grave staying behind. Then the game resets (8.4) and a new egg phase begins.

### 8.4 Reset
- All stats return to their starting values, including Money (8 coins).
- **Inheritance**, after a natural death only (8.2; never after a death from health): the new pet starts with +0.5 in each of Intelligence, Art, Fitness and Fame that was 4 or 4.5 in the old pet when it died, and +1 for each that was 5. It is computed from the old pet's frozen stats when the reset runs.
- All cooldowns, timers and bonuses are cleared.
- The craving for a dish (5.3, `5-actions.md`) is the old pet's: the new one gets its own at its first visit to the kitchen.
- The generation counter increases by 1, and a new type is rolled by the age the old pet reached (see 6, `6-types.md`; read from its frozen state, like the inheritance), then a new look (7.3, `7-visuals.md`).

### 8.5 Birthdays
- The pet has two age steps (7.3, `7-visuals.md`): adult at 20 years, old at 50. Each is celebrated once, with a birthday cake. The step's new look (the haircut and the rare mustache at 20, the cane at 50) shows only after its cake.
- **When it plays:** as soon as the step is reached, if the player is there (not away, 4.5, `4-passive.md`) and the pet is free: awake, out of bed and not busy with an action. A pet on a side trip (7.1, `7-visuals.md`) is free, but the cake waits until it is back in the middle of the screen, in front view. Otherwise the cake waits, however long it takes, until all of this holds: the player returning, the pet waking up, its action ending. It comes before the actions waiting in the queue (5.1, `5-actions.md`). One cut short (the player leaving, the pet collapsing or falling asleep) plays again from the start once it all holds again.
- **Both steps waiting:** if the pet reached both steps before the first cake played (the player away for days), the two cakes play one after the other, each followed by its new look.
- **Dropped at the end:** if the pet dies (8.3) or leaves (8.2) with a cake still waiting, the cake is dropped: the ghost or the farewell takes over, with the look of the last cake it had.
- While a cake plays, Actions is greyed out and an open actions menu closes; the stats screen still opens (9.1, `9-interface.md`).
- **The cake** (front view, 5.5 s): the pet stands behind a big dark wooden table seen slightly from above, nearer than the pet, so it reaches below the pet's spot. On it, a round cake on a plate, also seen slightly from above: round, a thick pink frosting top, a little wider than the side, a few big pink drips down the side over a yellow sponge with a white cream layer, and three white candles, their orange flames flickering. Four big balloons (red and yellow on the left, green high on the right near the middle, blue low on the right) bob beside it, and float away once the candles are out, gone by the end. The pet breathes in with its mouth wide open (the eating animation's mouth, 5.3, `5-actions.md`), blows through a small round mouth, and the flames go out, small wisps of smoke drifting up from the wicks. It shows no status (7.2, `7-visuals.md`), only the smile and the blush, with the look of the step before: the new look comes after the cake.
- The cakes change the look, the birthday bar (9.2, `9-interface.md`), the doctor's and the food's prices (5.7 and 5.3, `5-actions.md`), the actions offered (from the adult cake: coffee and the potato, 5.3, the perfume, 5.5, the vitamins and the hospital, 5.7, and the outings, 5.9; from the old cake: gardening and meditation, 5.6) and some passive rules: from the adult cake, the Energy and Happiness decays (4.5 and 4.3, `4-passive.md`), the low-Energy Health loss (H7, 4.1) and Fame's decay (4.11), and the Fame row of the stats screen (9.2, `9-interface.md`); from the old cake, a faster H7, a faster Fitness decay (4.6) and the Intelligence decay (4.7). The age itself (4.8, `4-passive.md`) and the next pet's type (6, `6-types.md`) follow the age in years.

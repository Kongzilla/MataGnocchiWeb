# Outing rule notes

The outings (spec 5.9). The other actions are in `actions.md`.

## Prices and rules
- **Prices** (balance update 13): restaurant 5, cinema 4, drinks 4 to 8 (8 needed to go), spa 9; the barber stays at 12. Only the prices went down: the user refused more Happiness, which would make it too easy to manage and the therapy useless.
- **Outings** (milestone 9, `OUTINGS`): not activities, so none of the pace, the type rolls and the nerd's 5 min apply. Agreed with the user: refused at Hygiene 0 by every type, the artistic one included; allowed at full stats; no refusal by type (the active type above Energy 3 goes to the cinema too); a film doesn't restart the old pet's Intelligence timer.
  - The cinema's Happiness comes before its Hunger (the anorexic cap follows it), and its Hunger goes straight through `changeStat`, never `eat`: no meal rule applies. Its Happiness is one roll (`rollRange`, every half point of the range as likely); its −1 Hygiene is its own, not a meal's (both agreed with the user in part 3, with a price of 5, 4 since balance update 13, so that it doesn't beat the drinks with friends).
  - The restaurant (`dine`) is a meal that isn't in `FOOD`: `isMeal` gives it the refusals, the Hygiene and the hunger overflow, with no Hunger gain to compare with a maximum: it fills the pet, and always overflows. Its Happiness comes first (the user's choice, not the usual maximum from before the meal).
  - The drinks with friends (`goForDrinks`, agreed with the user in part 3): the evening is rolled first, then each value inside it (`rollDrinks`, always 5 draws, `DRINKS.evenings`), so a dear evening is also a happier and more tiring one; `actionCost` is the most they can cost (8), used by the menu, the money check and the queue, and the price charged is the evening's; never through `eat`, no `coffeeLog` entry; the Health loss can kill. Their Happiness source `drinks` is exempt from the hyperphagic cap and has a depressive cap of its own (`raised`, 4).
  - SAVE_VERSION 28 changes nothing in the save: it makes an older copy of the game leave it alone.
  - The barber draws one random number at completion (`rollNewHaircut` in `lifecycle.ts`, the 12 other haircuts in `HAIR_STYLES` order), after its Happiness; nothing is drawn at the start or at a cancel.
  - The spa's Happiness comes before its Energy, so a sad pet's Energy cap rises first.

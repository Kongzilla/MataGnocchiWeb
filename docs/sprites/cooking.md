# Cooking: the kitchen

The art of milestone 12, from the drafts the user approved on 2026-12-26. It is drawn on the full-screen stage of a minigame (`boardGames.md`, `docs/ui.md`), in both orientations. What the pet eats on the game screen is in `actions.md`.

## The style
- **More realistic than the rest of the game** (the user's choice, spec 7.1): shades and highlights, light from the upper left, shadows, the worktop seen from above in perspective. The pet still faces us.
- **Colors of their own** (`SpriteDef.colors`, `format.md`): only the kitchen's sprites, the chef's hat and the strand the pet slurps included. The shared palette gets no new color for them. The pet, the words, Back and Eat keep to the palette, with `k` outlines.
- **Outlines:** each thing in a darker shade of its own color, 1 px.
- Nothing on the stage uses the gnocchi body colors (`b s h B S H`), like the props and the scenery (tested).

## Where it lives
- `sprites/cookingArt.ts`: the drawings, as rows and colors, one entry per thing with its states. They were made with a drawing script that isn't in the repository, like the rest of the art. States that share rows reuse them.
- `sprites/cooking.ts`: their names, the shadows, the bar, the star, the words and the pet's poses. `boldLetters.ts`: the letters of the words and of Eat.
- `kitchen.ts`: the room, the only art drawn by code, since its size follows the window. `kitchenRoom` gives the wall and the worktop as two sprites, so the pet stands between them, and keeps the last few sizes.
- The sizes are `KITCHEN_SIZES` and `DISH_SIZES`, and the places `KITCHEN_LAYOUT` (`src/ui/constants.ts`): the art fills them, it never changes them (tested).

## The things
- **The room:** cream tiles, darker away from the light, and planks that run to a point behind the pet, each its own shade. Two shelves: oil, tomato and herbs; pasta, tomato and wine. Upright they are on both sides of the pet, sideways both on its right.
- **The hob** is the only big dark shape, so the pot and the pan have bright steel sides, and the pan a dark inside that shows the sauce. Its sides run to the same point as the planks (`vanishingPoint`, tested), so each orientation has its own (`hob.upright`, `hob.sideways`): sideways it stands left of that point and leans.
- **The burner** (`burner.off`, `burner.on.1|2`) is about as wide as the pot, whose foot hides most of it, and the knob lies whole on the hob's top, in front of it. On: the knob's mark turns, blue flames flicker around the pot, and the water or the sauce bubbles (`boil`, `simmer`): whole bubbles inside the liquid's surface, never over the rim, smaller at the back of the pot. No steam: white doesn't show on the cream wall.
- **The shine** of the finished recipe (`shineOf`, `render/sprite.ts`) crosses the star alone, thin and slow, over its black outline too (the user's choice, over a wide one across the whole bar).
- **The spoon** stands in the sauce, its end hidden under it.
- **Pouring:** the jug and the can are tipped on the right of the pot or the pan, not over its middle, so their short stream (`stream`) falls in the middle and is seen. The can stands in the middle of the pan only until it is opened. The pot and the pan are turned upside down over the plate.
- **The plate** is the approved draft at its full size: the nest of spaghetti is a mound that rises well above the plate's far edge (box 90×47). The pet that takes a bite stands behind it, a little hidden by the food, its hands too, and its face clear above it; only the strand it slurps is drawn over the food.
- **The oil** (`oil`, `oil.pour`) ends the recipe: held above the plate, on its right, so its thin stream shows. The dish shines from then on: `shine`, under the flakes (white highlights on the sauce and the strands, a short, thin trace against the pasta), and `shine.top`, on the leaves. Only a little (the user's wish): the sauce keeps its color.
- **The grater** stands on the food, its base at the middle of the sauce. It hides part of the pet, like the can: the user doesn't mind (2026-12-26).
- **The parmesan** is a wedge (the user's wish): a pale cut face, its rind on the right. The flakes cover the sauce up to its top. The leaves of basil are lighter than their plant, each turned its own way; on the plate they meet at the top of the sauce, one up and one to each side.

## Blinking and holding
- What waits for the player gets a yellow line around it (`haloOf`), drawn under it, so its picture never changes. For the pet that takes a bite, the lines of all its parts are drawn before the parts, so the line goes around the whole pet and its face stays clear.
- What stands on the worktop has a see-through shadow (`cooking.shadow.*`), which falls further from it once it is in the hand.

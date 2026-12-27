# Cooking: the kitchen

The art of milestone 12, from the drafts the user approved on 2026-12-26. It is drawn on the full-screen stage of a minigame (`boardGames.md`, `docs/ui.md`), in both orientations. What the pet eats on the game screen is in `actions.md`.

## The style
- **More realistic than the rest of the game** (the user's choice, spec 7.1): shades and highlights, light from the upper left, shadows, the worktop seen from above in perspective. The pet still faces us.
- **Colors of their own** (`SpriteDef.colors`, `format.md`): only the kitchen's sprites, the chef's hat and the strand the pet slurps included. The shared palette gets no new color for them. The pet, the words, Back and Eat keep to the palette, with `k` outlines.
- **Outlines:** each thing in a darker shade of its own color, 1 px.
- Nothing on the stage uses the gnocchi body colors (`b s h B S H`), like the props and the scenery (tested).

## Where it lives
- `sprites/cookingArt.ts`, `burgerArt.ts` for the burger, `riceArt.ts` for the fried rice and `pageArt.ts` for the recipe page: the drawings, as rows and colors, one entry per thing with its states. They were made with a drawing script that isn't in the repository, like the rest of the art. States that share rows reuse them.
- `sprites/cooking.ts`: their names, the shadows, the bar, the star, the words and the pet's poses. `boldLetters.ts`: the letters of the words and of Eat.
- `kitchen.ts`: the room, the only art drawn by code, since its size follows the window. `kitchenRoom` gives the wall and the worktop as two sprites, so the pet stands between them, and keeps the last few sizes.
- The sizes are `KITCHEN_SIZES` and `DISH_SIZES`, and the places `KITCHEN_LAYOUT` (`src/ui/constants.ts`): the art fills them, it never changes them (tested).

## The things
- **The room:** cream tiles, darker away from the light, and planks that run to a point behind the pet, each its own shade. Two shelves: oil, tomato and herbs; pasta, tomato and wine. Upright they are on both sides of the pet, sideways both on its right.
- **The hob** is the only big dark shape, so the pot and the pan have bright steel sides, and the pan a dark inside that shows the sauce. Its sides run to the same point as the planks (`vanishingPoint`, tested), so each orientation has its own (`hob.upright`, `hob.sideways`): sideways it stands left of that point and leans.
- **The burner** (`burner.off`, `burner.on.1|2`) is about as wide as the pot, whose foot hides most of it, and the knob lies whole on the hob's top, in front of it. On: the knob's mark turns, blue flames flicker around the pot, and the water or the sauce bubbles (`boil`, `simmer`): whole bubbles inside the liquid's surface, never over the rim, smaller at the back of the pot. No steam: white doesn't show on the cream wall.
- **The shine** of the finished recipe (`shineOf`, `render/sprite.ts`) crosses the star alone, thin and slow, over its black outline too (the user's choice, over a wide one across the whole bar).
- **The spoon** stands in the sauce, or in the pasta's water (`spoon.water`), its end hidden under it.
- **The pasta in the pot** goes in as a straight bundle (`pot.bundle`) and comes loose at the third stroke, so that stirring shows. Drained (`pot.drained`), it lies at the bottom of the bare steel.
- **Draining** (`pot.drain`): the pot is tipped to the left like the rice's, over the same sink: the pasta stays behind its lip and the water runs over it. The sink comes once the pasta is in the pot, and goes once it has been used. The stove goes off by itself when the pasta is cooked.
- **The salt** is a glass shaker with a steel cap, tipped beside the middle of the pan like the oil. Its grains fall in two pictures (`stream.salt`), then lie on the sauce (`salt.grains`) until the third stroke.
- **Pouring:** the jug and the can are tipped on the right of the pot or the pan, not over its middle, so their short stream (`stream`) falls in the middle and is seen. The can stands in the middle of the pan only until it is opened. The pot and the pan are turned upside down over the plate.
- **The plate** is the approved draft at its full size: the nest of spaghetti is a mound that rises well above the plate's far edge (box 90×47). The pet that takes a bite stands behind it, a little hidden by the food, its hands too, and its face clear above it; only the strand it slurps is drawn over the food. Behind the burger and the bowl of rice, its mouth is just above the food and its hands lie on it, drawn over it (`grabs`); it stands lower while the burger is not as tall (`petLower`).
- **The oil** (`oil`, `oil.pour`) ends the recipe: held above the plate, on its right, so its thin stream shows. The dish shines from then on: `shine`, under the flakes (white highlights on the sauce and the strands, a short, thin trace against the pasta), and `shine.top`, on the leaves. Only a little (the user's wish): the sauce keeps its color.
- **The grater** stands on the food, its base at the middle of the sauce. It hides part of the pet, like the can: the user doesn't mind (2026-12-26).
- **The parmesan** is a wedge (the user's wish): a pale cut face, its rind on the right. The flakes cover the sauce up to its top. The leaves of basil are lighter than their plant, each turned its own way; on the plate they meet at the top of the sauce, one up and one to each side.

## The burger
- **The burger** is seen a little from above, at the plate's own angle (the user's pick among three sketches): a crust that rounds in at the plate, a rough steak a little wider than the bun, a square slice of cheese whose corners fold down over it, three overlapping slices of tomato, the lettuce, then the bun with its sesame.
- **The lettuce** is three broad leaves with curly edges, each turned its own way, one behind and two in front, that fit together in one ruffled round (the user's wish, over one round leaf and over three narrow ones). The chopped lettuce on the board is the same three leaves.
- **The open burger** (`burger.*`) has one picture per layer, 8 px taller than its place, for the leaves. The top bun is a thing of its own, with its shadow on what is under it.
- **The steak** is raw on top until it is flipped: raw, on its edge in the air, cooked. In the hand and on the small bun it is smaller than on the plate, like the bun.
- **A line of sauce** is drops along its points: all their dark edges first, then all their colors, so the line has one outline.
- **The board** is pale maple with a groove, and its sides run to the same point as the planks (tested), so each orientation has its own. The food and the knife keep inside them.
- **The knife** lies on the board as a chef's knife: its point away, its cutting edge on the left, its handle towards us. In the hand (`held`: it follows the pointer, chops, or slides back) it is seen from above, its edge down on the board (the user's wish): the back of the blade is a thin line, and the handle still points towards us. Its shadow stays where it will come down.
- **The frying pan** is the burger's own, not the saucepan of the spaghetti (the user's wish): wide, shallow and dark, with a light rim and a long handle to the right, over the hob's edge. The steak lies whole inside its rim, with some of the pan showing all around (tested).
- **The fat that spits** (`sizzle`) goes all around the steak in two halves: the far one (`back`) is drawn behind the steak, the near one (`front`) over its edge.
- **The chops** open dark gaps in the tomato and the lettuce, until the last one leaves the slices and the leaves.
- **The rolling tomato** really turns: 12 pictures a turn for each orientation (`tomato.rolling`), its star and its pale underside going round under a light that stays where it is. It makes as many turns as its size needs for the way it goes (`ROLL`), over the knife, and lies still where it stops.

## The fried rice
- **The bowl** is the approved draft at its full size: white china with a blue band of Chinese frets. Empty, only its far wall shows: its bottom is hidden by its near edge. One picture per step, golden from the last on.
- **The rice** is a mound that is neither round nor lopsided (the user's wish): small bumps and loose grains, its peak almost in the middle. Its carrot cubes, peas and flakes of omelette are spread up to the edge, and no two flakes side by side have the same shape.
- **The scallions** are a picture of their own over the bowl (`bowl.scallions`), 6 px higher than it: a generous handful at the very top of the mound, with three pieces that stick out over its edge near the middle, clear of the pet's mouth.
- **The rice cooker** is white, its lid open behind it until its button is pressed, then closed, with a little steam over the worktop. Without its pot, its heating plate shows. The button is a thing of its own, red then lit orange.
- **Its pot** (`innerPot`) is dark: in the cooker only its mouth shows, in the hand it is whole, and it is tipped over the sink. The washing turns its water from clear to milky in three pictures, under a white ripple that follows the hand (`ripple`). The rice is lower in it once drained.
- **The sink** is a steel basin let into the worktop, its tap in the middle and facing us. It goes once the pot has been drained. Upright, the jug stands behind the cup of rice.
- **The wok** is dark with a light rim, wider than the burner. Its two big loops lie in the plane of the rim, seen from as high, also when it is turned over. While it stands on the lit stove, big flames lick up its two sides from behind (`flames.back`), and the near ones go over its bottom edge (`flames.front`). Once it is lifted, only the burner's own ring shows (the user's wish, tested). The food lies deep in it, inside its rim (tested): the far wall shows above it, and the near rim hides its front. The soy sauce is a dark puddle until the first toss turns the grains golden. It is turned over above the bowl to serve: then its light rim is out of sight, and the loops sit just above its edge.
- **The flames** of the surprise rise from the rice, two pictures, and stay behind the near edge of the wok. The steel lid is as wide as its mouth and seen from as high (tested).
- **The scallions** lie on their own small board, white ends on the left. Each chop turns the green end, on the right, into rings. The small knife is the chef's knife, shorter, and is seen from above in the hand too.
- **The bottles:** the rice's oil is a plain yellow one with a red cap, not the olive oil of the shelf; the soy sauce is a dark bottle with a red cap. Both are tipped beside the middle, like the olive oil, so their stream falls on the food.
- The raw rice and the vegetables wait in small pale green bowls, so they don't look like the bowl to eat from.

## The recipe page
- **The dishes** (`page.back.*`, `page.front.*`) are the finished dishes, smaller, so what the page promises is what gets cooked. They were made from the big drawings with their own shades and a new dark edge; the frets of the bowl are drawn again at each size, since they turn to noise when reduced. When a big dish changes, its small ones do too.
- Their sizes are `PAGE_SIZES`; they stand on the middle of their bottom, each with its shadow.
- **The thought** is number guessing's bubble, as it is. The spaghetti and the rice in it (`craving.*`) are reduced the same way; the burger is drawn by hand, without its plate, which would leave it too small. The **heart** has a light upper left and goes over the bubble's corner.

## Blinking and holding
- What waits for the player gets a yellow line around it (`haloOf`), drawn under it, so its picture never changes. For the pet that takes a bite, the lines of all its parts are drawn before the parts, so the line goes around the whole pet and its face stays clear.
- What stands on the worktop has a see-through shadow (`cooking.shadow.*`), which falls further from it once it is in the hand.

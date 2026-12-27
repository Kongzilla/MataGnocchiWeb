## 7. Visuals

### 7.1 Art direction
- A mix of Microsoft Paint and Tamagotchi pixel art: in color, with a simple palette and minimal shading.
- All animations run at **1 frame per 500 ms**.
- The MataGnocchi has a round body shaped like a gnocchi, with short arms and legs drawn as a single black line, and plain white hands and feet with black outlines.
- **All artwork is drawn by Claude in code.** Sprites are small palette-indexed pixel grids stored as TypeScript data and rendered to the canvas at a whole number of display pixels per sprite pixel (see Screen and palette), with `image-rendering: pixelated`.
- Sprites are **layered** (body, eyes, mouth, cheeks, age traits, type trait, front, status overlays with the sulk lines last, action props), so combinations are composed automatically. The front layer holds what goes over the face and the accessories but under the statuses: arms raised in front of the head (the ketchup bottle) and things worn on it (the bath towel). Action props are split in two: props behind the pet (bed, gaming chair, back of the pot) are drawn first, props in front of it (Zzz, front of the pot, the supermarket's doors) last, over the whole pet, its statuses included. Props belong to each frame of a pose, so they can change from frame to frame (a page turning, steam, music notes). Furniture stands on the ground and doesn't move with the pet; held props (a book, a controller) and the Zzz follow it. A held prop can also be drawn between the body parts, so the hands that hold it go over it (the guitar under the strumming hand, the book under the hands holding its edges).
- A pose can hide single parts it covers or doesn't need (the cane while the right hand is busy, the béret under the bath towel), and can open the mouth (biting, sipping) or screw the eyes shut (the ketchup).
- Long actions can loop between **sub-sequences** (workout: pull-ups, bench press, treadmill), each with its own props. The current one comes from the time elapsed since the action started.
- **Side view** (the walk, the treadmill, the bench press, the farewell): the pet has a side-view body, and every face, trait and status part has a side version. It faces right; to face left, a pose mirrors the whole pet and what it holds (furniture doesn't move), so no part needs a left-facing version. A pose is never mirrored and turned at once. The ridges are only on its back (left); it has one eye, the mouth right beside the front edge (the smile's end joins it) and one cheek. Only the near arm shows, a short line with the hand on the belly. The crew cut covers the whole head as from the front, the flower sits on top of the head, the side sweep covers the upper back down to the shoulder and the ponytail hangs behind the head. The cane's handle peeks out in front of the hand and hooks down, the shaft going down from under the hand. The nerd's lens is one row shorter than from the front, so it closes above the mouth.
- **Lying down** (sleeping in bed, the bench press, therapy, the hospital, the spa's massage): the whole pet, face, traits and statuses included, is turned a quarter around its origin, so no part needs a lying version. What it holds and the Zzz follow it but stay upright; furniture doesn't move. The sulk lines stay upright too, at their usual height, centered over the top of the head (the hair end, whichever side it is on) and just touching it (the sad eyebrows turn with the face).
- **Scenery** (park, garden, busking spot, street, supermarket, the three restaurants, cinema, the three terraces, barber shop, the spa's three places, the influencer's desk at home, with the LED panels and in the studio) is not a pet layer and never palette-swapped. It has a background, drawn behind the pet and its props, and an optional foreground drawn in front of them. A scrolling scenery (the park, the street) moves one step per 500 ms frame, from elapsed time; the others are still. A pose can change scenery from frame to frame (the farewell: the street, the supermarket, then home with none; the spa). The bars, the moon and the busy clock are always drawn on top.
- **A dark room lit by a screen** (the cinema, 5.9, `5-actions.md`): the whole scene is dimmed and tinted, like the night (5.4, `5-actions.md`) but with no moon, by a color that changes with the film. On top, bright pixels run along the edges that face the screen: the first pixels inside the pet's outline (its haircut and accessories included, so they fit every look) and the tops of the seats, brighter in the front row than behind. Nothing covers the face. The bars and the busy clock stay at full brightness, and the minutes beside it turn white.
- A **sprite gallery** page (development only) shows every sprite, layer combination and animation for review. It is never part of the production site (Netlify branch deploys and deploy previews include it).

**Screen and palette**
- The game screen is **160×144** logical pixels, drawn at the largest scale that fits (9.0, `9-interface.md`) where every logical pixel is a whole number of the display's own pixels, so they all stay square and the same size. On an ordinary monitor that is a whole-number scale; a phone, with 2 or 3 display pixels per page pixel, gets the steps in between (×2.33, for example).
- Every pet layer is drawn in a **32×32** cell. The pet's origin is the ground point under its feet.
- Props (bed, pot, desk, armchair...) may be bigger than the pet cell, up to **64×48**. Scenery may fill the whole screen.
- One shared palette of 40 flat colors (Paint-like hues, plus the gnocchi's own body, shade and highlight, a dark brown shade for wood, a dark red shade for red, a beige for paper and light wood, four darker ones for the rows of the dark cinema, two violets and a night blue for the evening sky, and for the ill pet (7.2) two greens with their shade and highlight, a flush and its lines, a gold for fame, and a pastel mint for the influencer's LED panels). At most one shade and one highlight per material, and black (`#1a1a1a`) outlines. The Mona Lisa (5.6, `5-actions.md`) is the exception: a painting inside the game, modeled with several tones and their dithered mixes. The space scene in the reading thought bubble (5.6, `5-actions.md`) also dithers: a blue glow fading into its black sky. So do the glows of the influencer's LED panels (5.8) on the wall. The one exception is the filter of the night (5.4, `5-actions.md`) and of the dark cinema (above), which multiplies the scene by a single color, so its pixels fall between palette colors.
- **The kitchen** (9.8, `9-interface.md`) looks more realistic than the rest of the game: its own sprites, the chef's hat included, have shaded colors of their own, highlights, see-through shadows, and outlines in a darker shade of each thing's color. The pet, the buttons, the menu icon and the dish the pet eats on the game screen keep to the shared palette.
- Color variants are palette swaps, not new sprites: the depressive type's "slightly paler" look swaps the body colors for paler ones, and an ill pet can turn green (7.2). Props, scenery, the egg, the hatching pop, the grave and the ghost never use the gnocchi body colors, so the swap can't give the type away.

**The base gnocchi**
- A pasta-yellow pillow shape (22×18 px) with a black outline, a small highlight spot at the top left, and a darker shade line along the bottom.
- **Ridges:** three on each side, each a 1-px notch in the outline with a short groove and a highlight line under it, hinting at the ridges running across its back. None on the front, so the face stays clear.
- Face: two small black eyes (1×2 px), a 2-px mouth, and pink blush on the cheeks while Happiness ≥ 3 (7.2).
- Short single-line arms ending in small round white hands, and short single-line legs ending in flat white oval feet with the toes pointing out.
- **Idle animation:** 8 frames (4 s loop). The body sinks by 1 px on every other frame while the feet stay on the ground, and the pet blinks once per loop.
- **Side trips:** unless depressed (Happiness < 2) or ill (4.10, `4-passive.md`), when it stays put with the plain idle animation, the idle pet keeps wandering, one trip after the other. Each trip: it idles in the middle of the screen for 2 to 8 s, walks to the left or the right (side view, facing the way it goes, the walk's steps at 4 px per frame) for 2 to 14 steps (8 to 56 px: the farthest it goes, the widest look stays clear of both screen edges, even while shaking its head), stays there 2 to 8 s in front view (the idle bob and blink), then walks back to the middle, and the next trip starts. Waits and stays are whole frames (500 ms); every value, side and number of steps is equally likely. The choice is purely visual: it comes from the time the idle animation started and the trip's number (no game randomness, nothing saved). The idle animation restarts in the middle whenever the pet becomes idle (after an action, on waking, on loading the game, when it stops being depressed or ill).
- **Petted** (4.3, `4-passive.md`): at each tap on the pet (9.1, `9-interface.md`), its eyes screw shut ("> <") and its knees bend for 0.5 s, facing the player. On a side trip, it stops where it is, waits until 1.5 s after the last tap, then goes on with its trip from there. The tap that gives Happiness also sends a small red heart up from its head, for 1.5 s.
  - In bed, it sleeps on: its eyes stay closed, it sinks 1 px and smiles (an ill pet doesn't, 7.2), with the same heart, left of the Zzz.
  - An action, the birthday cake or a head shake replaces all of it at once.
- **Sneezing** (4.10, `4-passive.md`): a pet about to fall ill sneezes about every 10 s, quickly and discreetly, so the player has to pay attention. Nothing else tells of it.
  - The sneeze: a breath, its eyes closed and its mouth open, then its eyes screw shut, its head sinks 2 px and four tiny drops fly under its mouth. 1 s in all.
  - Free, it keeps its side trips and sneezes once at each stop, facing the player, right after it stops: in the middle and at the far end. Depressed, it stays in the middle and sneezes every 10 s.
  - In bed, it sleeps on: its mouth opens, then its eyes screw shut and it sinks 1 px, with no drops. The Zzz waits for the sneeze to be over.
  - The first sneeze comes within 2 s, whenever the pet becomes free or goes to bed, and again when the player returns: its trips then start over from the middle.
  - Busy, it keeps its action's animation and doesn't sneeze.

### 7.2 Visual statuses
These can combine. They also show while asleep (in bed or during a power nap), with the dark circles under the closed eyes.

| Status | Condition | Look |
|---|---|---|
| Depressed | Happiness < 2 | Japanese-style sulking lines: vertical bluish lines floating at the upper left of its head, drawn over the pet and everything on it (accessories, raised arms, the towel), and small sad eyebrows on the face. A prop in front of the pet (furniture like the pull-up bar) covers both, as it covers the rest of the pet. Lying down, the lines stay upright, over the top of the head (7.1) |
| Happy | Happiness ≥ 4 | Visible smile |
| Blushing | Happiness ≥ 3 | Pink blush on the cheeks (the hyperphagic's puffed cheek and the anorexic's hollow cheeks are drawn with or without it) |
| Fit | Fitness ≥ 4 | Slightly thicker arms with tiny bulges (the trunk and legs don't change) |
| Dirty | Hygiene < 2 | A few discreet grey dust spots on its face |
| Tired | Energy < 2 | Discreet dark circles under its eyes |
| Wired | In a coffee rush (5.3, `5-actions.md`) | Its open eyes are 1 px taller, the extra pixel on top (just under the sad eyebrows), so the dark circles stay right under them. Closed and screwed-shut eyes don't change. The nerd's lenses grow one row at the top to hold them (from the side, the lens moves up a row), for the whole rush, blinks and sleep included |
| Ill | From the illness's strike to its cure (4.10, `4-passive.md`) | See below |

**The ill pet:**
- **Green,** if the illness struck Hunger or Hygiene: the whole pet is a sickly yellow-green, paler for the depressive type.
- **Feverish,** if it struck Energy or Happiness: an orange flush runs from one cheek to the other over the nose, with two slanted red lines on each cheek, like an anime blush. It is on the skin, under the eyes and the mouth. Never both.
- Whatever its Happiness, it doesn't smile or blush, and it has the small sad eyebrows of the depressed pet.
- **The skull:** a small white skull floats at the upper right of its head, where the head shake's cross goes (5.2, `5-actions.md`); the cross takes its place while the pet shakes its head. Like the sulk lines and the cross, it stays upright when the pet lies down. It always shows, in front of everything: music notes, butterflies, cut hair and sparkles pass behind it.
  - It moves to the upper left where something is already at the right (the power nap, reading, the guitar and the easel, the whiteboard, the treadmill), and a few pixels for the video games, gardening and the mine.
  - At the barber it is a little further right, clear of the hairdresser's hands. During the pull-ups it stays still beside the bar while the pet goes up and down.
- The birthday cake (8.5, `8-lifecycle.md`), the farewell and the ghost show the pet's usual colors, with no sign of the illness.

### 7.3 Age traits
| Step | Look |
|---|---|
| Young (from birth) | Regular |
| Adult (from its 20th birthday) | Its haircut, and for one pet in ten a cartoon fake mustache with curled-up tips, over the mouth |
| Old (from its 50th birthday) | The same, plus a wooden cane held behind the right hand (no cane if Fitness ≥ 4) |

Age is in whole years: the pet reaches the adult step at 20 years and the old step at 50. A step's look shows only once its birthday cake has played (8.5, `8-lifecycle.md`): until then the pet keeps the look of the step before, even past its age. The cane is put aside while asleep and while an action keeps the right hand busy (holding something with it, or with both hands).

- **Haircut:** every pet has one of 13 short haircuts, all with the same chance, whatever its type: crew cut, side part, short spikes, short curls, spring curl (one hair rolling up into a spiral), kiss curl (one hair curling on the forehead), flame tuft, bob with bangs, top bun, two buns, side part with a flower, long side sweep, side ponytail. Dark brown hair; the type traits (béret, headband, glasses) sit on it.
- **Mustache:** a rare extra, 10% of pets, worn with any haircut.
- Both are rolled when the egg appears (8.1, `8-lifecycle.md`), right after the type. Only the barber (5.9, `5-actions.md`) changes the haircut; the mustache never changes. They only show from its 20th birthday cake (8.5, `8-lifecycle.md`).

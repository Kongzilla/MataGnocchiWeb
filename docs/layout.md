# Layout

## Game page and docs
- `docs/spec/`: game specification, one file per section group (index in `docs/spec/README.md`); the other files in `docs/` are listed in CLAUDE.md's Docs index
- `index.html`, `src/main.ts`: the game page (its head has the description, the link preview tags and the icon links, spec 9.6). `main.ts` gives the page's events (shown, hidden, closed) to `PlayingCopy`, which waits for the play lock, plus the clicks and the messages of the other copies (the last one opened or clicked plays, the others show a notice); then it opens the save (a save from a newer version shows a notice instead of the game), picks the clock (real in production, `DebugClock` in debug builds), loads or creates the game, mounts the UI, and in debug builds loads the debug panel with a guarded dynamic import

## `src/sim/`
Simulation core, pure TypeScript.

- `types.ts`: state and event types
- `constants.ts`: every spec number
- `rng.ts`: seeded mulberry32
- `stats.ts`: clamp, the Energy, anorexic Hunger and illness caps, `changeStat` with the Hunger → Energy → Health overflow, `setStat` for debug without overflow, `statShown` (Fame's row from the adult cake)
- `conditions.ts`: awake/asleep/busy, adult/old, current period of each timer, paused timers, health regen amount
- `timers.ts`: timer stepping and sync
- `tick.ts`: one simulated minute, spec 3.3 order
- `sleep.ts`: collapse, away bedtime, auto-wake, random sleep
- `lifecycle.ts`: age, the age steps and birthdays, lifespan bonuses, egg, hatch, deaths, reset, the next type by the age at death
- `illness.ts`: the illness: the roll, the sneezing, what its strike takes, the old pet's spared Happiness, the cure
- `fame.ts`: the influencer's chances by Fame and its one roll (`streamChances`, `streamResult`), what each result does (`FAME_CHANGE`), busking's chance of raising it (`buskingFameChance`)
- `queue.ts`: the action queue: its slots, what cuts or clears it
- `actions.ts`: section 5 actions: durations, cooldowns, refusals, effects, type modifiers, busy info
- `minigames.ts`: the minigames: `beginMinigame` (the game the pet wants, the seed), `finishMinigame`, the board games' gains and cooldown
- `simulate.ts`: `advanceTo`
- `commands.ts`: player commands, incl. `startAction` / `cancelAction`, `setAway` and `celebrateBirthday`
- `debug.ts`: debug-only setters: one stat, all the vitals, the cooldowns, the type, the look, an illness, a new egg
- `save.ts`: `serialize`, `readSave` / `deserialize`, the migrations
- `index.ts`: public API

## `src/app/`
Browser glue.

- `storage.ts`: localStorage adapter, a store that refuses every write when the browser blocks it, `openSave`: loads the save, leaves a newer one untouched, backs up an unreadable one; `closableStore`: no write once a copy has let go
- `playingCopy.ts`: `PlayingCopy`: the last copy opened or clicked plays, with a Web Lock
- `updates.ts`: `Updates`: switches to a downloaded version when the player comes, looks for new ones
- `clock.ts`: debug clock
- `seed.ts`: seed of a new game
- `constants.ts`: the message that makes a waiting service worker take over

## `src/sw/`
The service worker (spec 9.7), a program of its own, never imported by the game (tested).

- `worker.ts`: pure: install, activate, which requests it answers, the off switch's clean-up
- `main.ts`: its events
- `off.ts`: the off switch, `SW_OFF=1`
- `scope.ts`: types

## `src/ui/`
The main UI (spec 9). Pure modules (no DOM, no clock), type-checked by `tsconfig.ui.json`.

- `constants.ts`: every UI number: screen positions, icon/bar/pie sizes, head-shake timings, the hatching and farewell lengths (from their poses), the ghost's rise, autosave, page layout, the pixel font's spacing and the minutes-left position; the minigame stage (`STAGE_SIZE`, `STAGE_LAYOUT`, `STAGE_TIMES`, `STAGE_BLINK_MS`, `STAGE_CANCEL_TARGET_CSS`, `MINIGAME_IDLE_CANCEL_MS`), and each board game's numbers and places (`RPS`, `TTT`, `GUESS`, `MATH`, and `*_LAYOUT`)
- `bars.ts`: `barSegments` with the caps, `barCaps`, `STAT_ROWS` with icons and bar colors
- `format.ts`: `formatCountdown`, `minutesLeft`, `formatMoney`
- `pie.ts`: `pieSprite`: the busy clock, generated in 60 steps
- `birthdayBar.ts`: `birthdayBarSprite`: the stats screen's birthday bar, one sprite per dot column; `birthdayDotColumn`
- `menu.ts`: `CATEGORIES`, labels, icons, `itemView` / `categoryViews` / `itemViews` from `actionStatus`, `actionCost`, `isBusy`, `inBed`; `infoParts`: a tile's information line
- `nav.ts`: open screen, `mainButtons`, `normalizeNav`
- `queue.ts`: the queue frame: `queueView`, its places, and `queueMoved`, which holds its taps back
- `installCard.ts`: which browsers need the install card, and its text
- `view.ts`: `controlsView`: buttons, the open panel and the install card as plain data; `itemsPanel`: a category's items, and the money in its title when one has a price
- `layout.ts`: `pageLayout`: where the controls go, the screen's scale, the tiles' height and the categories' columns, from the window's size and the display's pixel ratio; `statsHeight`: what the stats screen needs at its usual size
- `effects.ts`: head shake, the taps on the egg (`tapEgg`, `isEggSquashed`) and on the pet (`tapPet`, `heartRise`, the held trip: `holdTrip`, `tripElapsed`), hatching, the birthday cake (`birthdayFrame`), the ghost's rise, the action clock, the idle clock, all on real time
- `scene.ts`: `sceneCommands`: everything drawn in the 160×144 screen; `textCommands` (the pixel font), `isIdleTrip`, `isSneezing`, `hitEgg`, `hitGhost`, `hitPet`
- `minigame/`: the minigames' full-screen stage (milestone 11), pure:
  - `stage.ts`: `stageLayout` (upright or sideways, the whole-pixel scale from the window and the pixel ratio), `placeStage` (where it goes in the page, and the room around it), `toStage` (css pixels to stage pixels)
  - `gestures.ts`: dragging and rubbing (milestone 12): what is held, a drop on a target, the slide back, a finger's target, the strokes of a rub
  - `pointer.ts`: `trackPointer`: which pointer plays, until it is let go
  - `recipes.ts`: the recipes as data: the gestures of each step
  - `cooking.ts`: cooking's rules: `startCooking`, `cookView` (what shows at a real time), `act`, `stroke`, `cookKey`, the two surprises, `plateBar`
  - `kitchenHands.ts`: what the pointer hits, takes, drops, rubs and tosses in the kitchen, and the knife that follows it
  - `kitchenScene.ts`: `kitchenCommands` (the whole kitchen, back to front: the room, the pet, the recipe's picture, the bar, Eat, the word), `RECIPE_RULES`; `backdrop` and the pet's thought, shared with the page
  - `recipePage.ts`: the page of the recipes, and `COOKING_RULES`: the whole kitchen, from the page to the dish eaten
  - `kitchenBench.ts`: `bench`: what the recipes' pictures share (shadows, what blinks, the hand, pouring, the stove); `RecipeScene`
  - `spaghettiScene.ts`: the picture of the spaghetti, step by step, and its plate
  - `burgerScene.ts`: the same for the burger: the pan and the flip, the board, the lines of sauce
  - `riceScene.ts`: the same for the fried rice: the rice cooker and its pot, the wok and its flying rice, the bowl
  - `game.ts`: what every minigame is: its pure rules (`GameRules`) and a game being played (`StageGame`), all the session and the controller know
  - `games.ts`: `startGame`: which rules each board game has; `startRunning`: the running minigame, the kitchen included
  - `stageScene.ts`: what every game's scene shares: the room and the pet behind, the discs, the word and the Back button in front, `hitsBack`
  - `keyboard.ts`: where the keyboard is: the Back button's keys (`backKey`), a row of cards (`cardRowKey`)
  - `rockPaperScissors.ts`: the game: `dealRps` (the faces and signs from the seed), `startRps`, `rpsView` (what shows at a real time: word, hint, pick, reveal, reaction, end), `rpsPick`, `rpsKey` (the keys, the Back button's focus), `rpsResult`
  - `session.ts`: `MinigameSession`: what the page knows of the running game (the play, the last input), `syncSession`, `idleExpired`
  - `rpsScene.ts`: `rpsSceneCommands` (the room, the pet's face or reaction, the cards, the cursor, the pips, the word, the Back button), `rpsHit` (what a tap hits)
  - `ticTacToe.ts`: the game: `startTtt`, `tttView` (the board, whose turn, the winning line), `tttTap`, `tttKey`, `LINES`
  - `tttScene.ts`: `tttSceneCommands` (the board, the marks, the line), `tttHit`, `TTT_RULES`
  - `numberGuessing.ts`: the game: `startGuess`, `guessView` (the numbers left, the pet's thought, the dots), `guessNumber`, `guessKey`
  - `guessScene.ts`: `guessSceneCommands` (the tiles, the thought, the dots), `guessHit`, `GUESS_RULES`
  - `mentalMath.ts`: the game: `dealMath` (the six sums and their cards), `startMath`, `mathView`, `mathPick`, `mathKey`
  - `mathScene.ts`: `mathSceneCommands` (the blackboard, the cards), `mathHit`, `MATH_RULES`
  - `digits.ts`: `textCommands`: numbers and signs in big digits, centred
- `controller.ts`: `GameController`: owns the state, nav and effects; `update()`, `press()`, `clickScreen()` (the taps on the egg, the ghost), the save policy, `setAway` (the player leaving and returning, 4.5, and a long pause of a visible page counted as away), the lifecycle hooks (the hatching and the farewell wait while the player is away), the running minigame (`stageInput`, `stageCommands`, `endGame`); `subscribe` / `mutate` / `replaceState` for the debug panel
- `dom/`: the DOM glue:
  - `app.ts`: canvas, HTML controls, loop (start, suspend, resume, stop), layout
  - `minigame.ts`: `mountMinigame`: the full-screen stage over the game, its pointer and keys (spec 9.8)
  - `minigameHistory.ts`: `MinigameHistory`: the back gesture closes the game, not the page
  - `icons.ts`: icon, bar and birthday bar canvases
  - `theme.ts`: the page's light or dark theme: `currentTheme`, and `forceTheme` for the debug panel
  - `notice.ts`: the one-line notice shown instead of the game
  - `debug/describe.ts`: the debug panel's texts: the events of its log, the refusals, the state
  - `debug/panel.ts`: the debug tools: speed, skip hours, the vitals to 3 or 5, reset the cooldowns, set stat/money/age (a slider for the age too), type, new egg, an illness, the running minigame, the player away, the theme, wipe, state dump, event and stat log, gallery link

## `src/render/`
Sprites and drawing (spec 7). Reads sim state, never imported by `src/sim/`.

- `constants.ts`: `FRAME_MS` 500, screen 160×144, pet cell 32×32 and origin, `PROP_MAX` 64×48, visual-status thresholds, `ART_POSES`, `IDLE_TRIP`, `SHAKE_CROSS_BESIDE_SULK_LINES`, `SCREEN_LIGHTS`, `STAGE_SCENE` (the minigame stage's room)
- `palette.ts`: `PALETTE`, 27 colors, `RECOLORS`, `resolveColor`
- `sprite.ts`: `defineSprite`, `validateSprite`, anchors, `buildLibrary`, `turnSprite`, `mirrorSprite`
- `animation.ts`: `PoseFrame` with props, view, turn, flip, hides, eyes `open | closed | squint`, mouth `open`, scenery; `BodyPart.front`; `PropPart`, `SLOTS`, `frameIndex` / `frameAt` from elapsed time, `timedToAction` poses fitted to a shorter action (`fittedFrameIndex`, `poseFrameAt`: every other frame at half length), `sequence` for looping sub-sequences, `sceneryOf` (the frame's scenery, else the animation's)
- `appearance.ts`: `gameFaceAppearance` (the pet in a minigame: only the game's face, `minigameFace`); `appearanceFromState`: type, recolor, age stage (from the birthdays celebrated), haircut/mustache/cane, visual statuses, asleep, action, its real length (`actionLengthMs`), Art, `sneezing`, `shaking` (set by the scene); a departed pet is awake and only blushes (`FAREWELL_STATUSES`), `shownStatuses`, `birthdayAppearance` (the usual look, for the cake)
- `compose.ts`: `LAYERS`, `petParts`, `composePet`, `composeAppearance` with `hidden` / `shift`, `pickAnimation`: the phase's pose, else the action's (its Art variant first, or the restaurant's menu, `actionPoseNames`), the bed's, or idle (with side trips unless depressed)
- `scenery.ts`: `Scenery` layers, `scrollShift`, `sceneryCommands`
- `kitchen.ts`: `kitchenRoom`: the kitchen's wall and worktop, drawn by code for the window's size; `vanishingPoint`
- `light.ts`: `litEdges`: the edges a cinema screen lights, on the pet and the room
- `hash.ts`: the looks nothing saves, like the idle trips, from a hash of a moment
- `friends.ts`: an evening with friends: who comes, where, the drinks
- `layout.ts`: `fitScale`
- `canvas.ts` (`PixelScreen`, `spriteCanvas` cache): the only render file that touches the DOM

## `src/render/sprites/`
The art.

- `gnocchi.ts`: trunk, arms and fit arms, legs, eyes (open, closed, squint), mouth (neutral, open), cheeks (the blush), idle animation
- `traits.ts`: smile, sulk, the head shake's cross, the ill pet's skull, dust, dark circles, puffed (with and without blush) and hollow cheeks, glasses, headband, béret, eyebrow ring, the 13 haircuts, mustache, cane
- `icons.ts`: bar segments (and the capped bars' half-wide end and grey segments), stat icons (Age included), the vitamins' pill and the skull of an ill pet (`icon.ill`), the shield of a cured one (`icon.immune`), the perfume's small bottle (`icon.perfumed`), coin, chart, the menu's Back and Close, moon
- `menuIcons.ts`: category and item icons
- `font.ts`: the 3×5 pixel font (`font.<char>`: digits and `m`)
- `lifecycle.ts`: the egg (and its squash and stretch), the pop, the grave, the ghost, `pose.egg`, `pose.hatch`, `pose.ghost`
- `farewell.ts`: the carrying arm, the street and supermarket sceneries, the doors and coin, `pose.farewell`
- `birthday.ts`: the blowing mouth, the table, the cake, the candles, the smoke, the balloons, `pose.birthday`
- `boardGames.ts`: the minigame stage (milestone 11): the rock paper scissors cards (with the back and the flip), the round pips, the words (LOSE!, GUESS!, SOLVE!, YAY!, AWW), the Back button, the keyboard cursor, the room (wall, floor, lamp, shelf, rug), the sparkles and the tear, `pose.boardGames.stand|happy|sad`
- `cooking.ts`: the kitchen's sprites (milestone 12): the names of the drawings, the shadows, the bar and its star, the words, `pose.cooking.*`
- `cookingArt.ts`: the kitchen's drawings, rows and their own shaded colors
- `burgerArt.ts`, `riceArt.ts`: the same for the burger and the fried rice
- `pageArt.ts`: the same for the recipe page: the small dishes, the ones in the pet's thought, the heart
- `cookedMeals.ts`: the cooked dishes the pet eats on the main screen, one pose per dish and step
- `boldLetters.ts`: the letters of the kitchen's words and of Eat
- `ticTacToe.ts`: tic tac toe's board, X, O, free square and winning lines
- `digits.ts`: the big digits and signs (`digits.*`)
- `numberGuessing.ts`: the tile, the pet's thought, its arrows and "...", the dot of a guess
- `mentalMath.ts`: the blackboard, the card and its marked version
- `sleep.ts`: bed, blanket, Zzz, armchair, `pose.sleep` and `pose.powerNap`
- `perfume.ts`: the bottle, the droplets, `pose.perfume`
- `petting.ts`: the heart, the petted frames, awake and in bed
- `sneeze.ts`: the drops, the breath and the sneeze (put into the trips' stops by `idleTrip.ts`), `pose.idle.sneeze` (depressed) and `pose.sleep.sneeze`
- `food.ts`: the holding, raised, fork, sip and overhead arms, the food, glass, mug, ketchup and the seven food poses
- `bathing.ts`: the pot, fire, bubbles, steam, towel, sink, tap, the washing arms, `pose.bath` and `pose.washHands`
- `side.ts`: the side view: trunk, standing and walking legs, walking arms, and the `.side` version of every face part, trait, status and haircut
- `walk.ts`: the park scenery, `walkStep` (shared with the treadmill and the idle trips) and `pose.walk`
- `idleTrip.ts`: the idle side trips (`tripCycle`, `cycleFrame`, `idleTripFrame`, `idleTripInMiddle`, `pose.idle.trip`)
- `activities.ts`: the reading (thought bubble and topics), video-game, workout and arts arms, props and poses, the colored notes, butterflies and paintings by Art (`ArtLevel`, `PAINTINGS`)
- `healing.ts`: the green crosses of a cure (`CURE_CROSSES_1`, `_2`), the doctor (sitting arms, the kick, the table, the eye chart, the ravioli doctor) and therapy (lying arms, the couch, the therapist's armchair, clipboard and forearm, the thought bubble)
- `vitamins.ts`: the pill, the sparkles, the tossing arms, `pose.vitamins`
- `hospital.ts`: the bed on wheels, its blanket, the drip, the monitor and its wire, the ravioli nurse, `pose.hospital`
- `gardening.ts`: the garden scenery `GARDEN`, the big pots, the straw hat, the watering can, the trowel, their arms, `pose.gardening`
- `meditation.ts`: the crossed legs, the cushion, the mat, the incense, the candle, the books, the bonsai, the halo, `pose.meditation`
- `restaurant.ts`: the three restaurants, their tables, dishes, glasses and tools, the arms at a table, `restaurantMenu`, `pose.restaurant.italian` / `.asian` / `.mexican`
- `cinema.ts`: the dark room and its lit edges, the popcorn, the soda, the tear, `pose.cinema`
- `drinks.ts`: the three terraces, the table, the glasses, the friends' side-view parts, `drinksPose`, `pose.drinks`, the swirl after a wild evening
- `barber.ts`: the shop, the ravioli hairdresser, the chair, the scissors, the hair dryer, the stars of the new haircut, `pose.barber`
- `spa.ts`: the sauna, the hot spring, the massage room, the towels, the stones, the ravioli masseur, `pose.spa`
- `work.ts`: the desk job, manual labor (hard hat, pickaxe, cliff, jackhammer, the ground tiles) and busking (mic stand, case, coin, passers-by) and its Art variants, the busking scenery `BUSKING`
- `influencer.ts`: the influencer at its gaming desk (the arms, the desk, keyboard, mouse, podcast mic, webcam, the monitor's screens, the ring light, the chair), its three setups by Fame (home, the LED panels, the studio, with their lit layers), `pose.influencer` / `.fame2` / `.fame4`, and the stream's results back home (`FAME_CLIMB_*`, `FAME_VIRAL_*`, `FAME_BAD_BUZZ_*`)
- `sprites/index.ts`: `ALL_SPRITES`, `LIBRARY`, `ANIMATIONS`, `SCENERIES`

## `src/preview/`, `public/` and the gallery
- `src/preview/`: the link preview image and the icons (spec 9.6), never imported by the game (tested). Pure:
  - `raster.ts`: `Raster`, an RGBA buffer: draw sprites with the palette, fill, rect, `multiply` (the night filter), whole-number scale, crop, blit, `opaqueBounds`
  - `encode.ts`: `encodePng` with the caller's deflate, `crc32`, `encodeSvg`: one crisp rectangle per run of a row
  - `images.ts`: `PREVIEW` layout, `MIDDLE_PET` and `SCREENS`, made-up pets through the debug setters and `startAction`, each with how it is drawn, `screenRaster` from `sceneLayers`, `petRaster`, `previewLayout`, `previewRaster`, `ICONS`, `iconRaster` (the favicon), `appIconRaster` (the app icon: the pet as big as a round crop allows), `previewFiles`
  - `stages.ts`: the two minigames of the preview, from their own scenes: `kitchenRaster` (the finished spaghetti) and `lostRoundRaster` (rock paper scissors)
- `public/`: copied as is into `dist`: `og-image.png`, `favicon.svg` and the app icon (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`), written by `npm run images` and committed; `manifest.webmanifest` (spec 9.7), written by hand
- `gallery.html`, `src/gallery/main.ts`: sprite gallery (development only): the Board games section first (any of the four games, or cooking, played on both stages, upright and sideways, with the pointer and the keys; the reactions; every type's game faces), then composer with the pose player (pose picker, the lifecycle poses, the Art variants and the idle trips included, play/pause, time scrubber, head shake), combinations matrix (every type × a few looks, blushing and wired ones included, at the player's pose and time), animations, sceneries, sprites with anchors, palette; scale and background selectors

## Build and scripts
- `netlify.toml`: Netlify deploy (Node 22, runs `npm run build`, publishes `dist`). Production (`main`) is the game only. Branch deploys and deploy previews set `VITE_GALLERY=1`, so they also get the gallery and the debug tools.
- `scripts/check-build.mjs`: runs after `vite build`; fails unless the gallery, the debug panel and the debug clock are all in `dist` when `VITE_GALLERY=1`, and all absent otherwise, and unless every build has `og-image.png` and the `og:image` (absolute production URL) and `twitter:card` tags, the favicon and Apple touch icon with their links, and the manifest with its link and icons, and the service worker, which it runs to see the files it downloads (all there, nothing the page links to missing; the off switch when `SW_OFF=1`)
- `scripts/make-sw.mjs`: runs after `vite build`, writes `dist/sw.js` with the list of the game's files and a version made from their contents (the off switch when `SW_OFF=1`); `scripts/sw-files.mjs` (what goes in the list, `tryWorker`) is shared with `check-build.mjs` (types for its test in `sw-files.d.mts`)
- `scripts/check-up-to-date.mjs`: refuses a branch that doesn't contain the tip of `main` or holds a merge commit of its own. `--pre-push <remote>` (the pre-push hook, Git's ref lines on stdin: fetches `main`, skips `main`, `debug`, tags and deletions) or `<base> <head>` (CI)
- `scripts/run-vitest.mjs` (`npm test`, `npm run test:watch`): starts Vitest from the project's native real path, since on Windows every test file fails when the working directory has a lower-case drive letter (`e:\`, as VS Code opens it)
- `scripts/make-images.mjs` (`npm run images`): loads `src/preview/images.ts` through Vite's `runnerImport` and writes its files into `public/` with `node:zlib`'s deflate
- `vite.config.ts`: build inputs: `index.html`, plus `gallery.html` only when `VITE_GALLERY=1`; Vitest config
- `tsconfig.json`
- `tsconfig.sim.json`: sim core without DOM types
- `tsconfig.render.json`: render without DOM types, except `canvas.ts`
- `tsconfig.ui.json`: `src/ui` without DOM types, except `src/ui/dom`

## `tests/`
Vitest.

- `tests/helpers.ts` has shared helpers (`newborn`, `runTo`, `setStats`, `surviveTo`, `rigNextRoll` / `rigNextRolls` / `performWithRoll` to force the next one or two RNG rolls, and `rollsAtCompletion` / `drawsBetween` to count rolls drawn)
- `tests/sim/*.test.ts` cover each spec section; `care.test.ts` petting and the perfume; `debug.test.ts` the vitals and the cooldowns set by the debug panel
- `tests/app/playing-copy.test.ts` covers `PlayingCopy`: several copies sharing a fake lock manager, store and timers
- `tests/app/storage.test.ts` the closable store
- `tests/app/updates.test.ts` the switch to a new version with a fake registration
- `tests/sw/worker.test.ts` covers the service worker with fake caches
- `tests/scripts/sw-files.test.ts` its list of files
- `tests/scripts/claude-guard-git.test.ts` runs the guard hook on push commands in a temporary `git init` repository
- `tests/render/*.test.ts` cover sprites and palette, the birthday cake (`birthday.test.ts`), the lit edges of a dark room (`light.test.ts`), frame timing and sub-sequences (and the frames fitted to a shorter action), composition, scenery and `appearanceFromState`
  - `compose.test.ts` composes every type × status preset × haircut (with and without mustache and cane) at every distinct frame of idle, sleep and each drawn action pose once (about 50 000 compositions, in a `beforeAll` with its own timeout) and checks the eye, mouth and sulk rules in that one pass on a pixel grid
  - `food-bathing.test.ts` covers the 5d poses (durations, the poses timed to their action and a halved meal on screen, bites, cane, head shake, towel, ketchup arms)
  - `activities.test.ts` covers the 5e indoor poses (furniture in the head shake, cane, page turn, pull-ups, bench press, treadmill, sub-sequence timing, canvas stages) and reading's thought (timeline, pictures inside the bubble, never touching the pet or the bars)
  - `art-poses.test.ts` covers the Art variants (choice by Art, fallbacks, colored notes and butterflies clear of everything, the paintings)
  - `ill-pet.test.ts` covers the ill pet: green or fever, its face, and the skull and the fever in every pose
  - `board-games.test.ts` covers the pet in a minigame (the five game faces over every type, look and illness, the illness's marks kept) and the stage art (the reactions, one size for the cards and the pips, the words)
  - `cooking.test.ts` covers the kitchen's art (the sizes the layout needs, a picture for each state, the hob in line with the planks, the room at any size) and the pet's poses there
  - `influencer.test.ts` covers the influencer (the setups by Fame and how a stream picks one, the two parts, what is put aside, nothing over the eyes or the mouth) and the stream's results around the head
  - `sneeze.test.ts` covers the sneeze: which pose, the sneezes at the trips' stops, timing, how little it moves, the drops, the bed
  - `idle-trip.test.ts` covers the idle trips (cycle shape, even spread, hash, playing order, the farthest trip clear of the screen edges and the bars, the middle where the birthday cake waits)
  - `walk.test.ts` covers the side view (anchors, every side part), the walk (steps, bob, blink, cane) and the park (layers, seamless scrolling, the front layer below the feet)
  - `healing-work.test.ts` covers the 5f poses (furniture, characters and passers-by still in the head shake, the cane, sub-sequence timing, the hard hat, busking's eyes, coin and passers-by, the still busking spot, the sulk lines of a lying pet)
  - `healing-garden.test.ts` covers the milestone 9 poses (the pill's flight, the hospital's tube and wire behind the pet, the garden's six places, the hand on the trowel's handle, the water on the pots, meditation's float and halo)
  - `outings.test.ts` covers the outings (the film's lights and faces, the rows of seats, the lit edges off the face, the barber's two parts and its mirror, the spa's three places and its stones)
  - `restaurant.test.ts` covers the restaurant (which one by the start, the courses in order, what stays still in the head shake)
  - `friends.test.ts` covers the friends (who comes, the drinks, the other gnocchis of a frame)
  - `drinks.test.ts` covers the evening on the terrace (the order of events, the glasses, the faces of all three, the head shake)
  - `lifecycle.test.ts` covers the 5g poses (the wobble on the ground, the hatch jump, the ghost over the grave, the farewell's shots, carry, doors, coin and set-down, the street's seamless scrolling)
  - `completeness.test.ts` walks every type × status preset × age stage × situation (egg, farewell, ghost, idle, bed, each action; plus the hatching) and checks every requested sprite, pose and scenery (each frame's) exists, apart from `NOT_DRAWN_YET` (which must match exactly, and is empty since 5f) and the commented `FALLBACKS`
- `tests/ui/*.test.ts` cover the UI's pure modules (`birthdayBar.test.ts`: the bar's line, tick and dot) and the controller (the birthdays in `controller.test.ts`, petting in `petting.test.ts`; `tests/ui/helpers.ts`: `harness` with a fake game clock, a fake real clock and recorded saves; `deadPet`, `departedPet`), plus the ui purity and import-direction rules (`purity.test.ts`)
- Minigames, in `tests/ui/`: `minigame-stage.test.ts` (the stage's orientation, scale and place in the page, `toStage`), `minigame-session.test.ts` (the session and the 3 min without input), `minigame-history.test.ts` (the back gesture, with a fake history), `rock-paper-scissors.test.ts` (the deal, the timeline, picks, the result, the keyboard) and `rps-scene.test.ts` (the hits, the Back button's target, every orientation fits, the cursor, the whole game's look)
  - `minigame-game.test.ts`: what every board game must do, whichever runs
  - `minigame-gestures.test.ts`, `minigame-pointer.test.ts`: dragging, rubbing, and which pointer plays
  - `minigame-away.test.ts`: a board game whose page is hidden
  - `cooking.test.ts`: what holds for every recipe, then the spaghetti's gestures, surprises, plates and keys; `burger.test.ts`: the burger's flip, knife, chops, rolling tomato, sauces and picture; `fried-rice.test.ts`: the fried rice's cooker, flames, tosses and picture; `recipe-page.test.ts`: choosing a recipe, and the craving's thought; `kitchen-scene.test.ts`: what the kitchen shows; `cooking-game.test.ts`: cooking in the menu, the session and the main screen; `kitchen.ts`: a player in the kitchen, for these tests
  - `tic-tac-toe.test.ts`, `number-guessing.test.ts`, `mental-math.test.ts`: each game's rules, timeline and keys; `ttt-scene.test.ts`, `guess-scene.test.ts`, `math-scene.test.ts`: its scene and hits; `stage.ts`: what the scene tests share
- `tests/preview/preview.test.ts` covers the raster, the PNG encoding (CRC, chunks, pixels decoded back with `node:zlib`), the preview's layout and pets, the committed `public/og-image.png`'s size, the SVG encoding and the icons (the app icon's safe circle, the committed files equal to what the script writes), the manifest, and that the game never imports `src/preview/`, which stays pure

## Git, CI and Claude Code
- `lefthook.yml`: Git hooks: commitlint on commit-msg, typecheck + tests + lint on pre-commit; the rebased-on-`main` check, then `npm run build`, on pre-push
- `commitlint.config.js`: Conventional Commits: allowed types and scopes, header ≤ 72 chars
- `.github/workflows/ci.yml`: GitHub Actions CI on every pull request and push to `main`: Biome (`biome ci`), typecheck, tests on Node 22 and 26, the three builds (production, `VITE_GALLERY=1` and `SW_OFF=1`, on the Node read from `netlify.toml`, then a clean-working-tree check), the pull request's commit messages (commitlint, skipped for Dependabot), and that its branch is rebased on its base (`check-up-to-date.mjs`). The `CI passed` job sums them up: it is the one check to require in branch protection. `.github/dependabot.yml`: weekly updates of the npm dev dependencies (minor and patch grouped, majors one by one) and the GitHub Actions, as `chore(deps)` commits
- `.github/workflows/pr-up-to-date.yml`: on every push to `main` (and by hand), sets an `Up to date with main` status on the head of every open pull request into `main`, red when it is behind: CI's own result goes stale when `main` moves. It only warns (branch protection needs a public repository or a paid plan)
- `.github/workflows/sync-debug.yml`: on every push to `main` (and by hand), fast-forwards the `debug` branch to `main` (`git push origin HEAD:refs/heads/debug`; the first run creates it). Netlify builds `debug` as a branch deploy with the debug tools, at `debug--<site-name>.netlify.app`. Nobody commits to `debug`: a commit there makes the push fail
- `biome.json`: Biome: TS/JS/JSON only, never Markdown; single quotes, semicolons, trailing commas, width 120; recommended lint rules minus `noNonNullAssertion`; `src/render/sprites/` is not formatted, so pixel grids keep one row per line; elsewhere protect a grid with `// biome-ignore format: pixel grid`
- `.editorconfig`: indent and LF, also read by Biome
- `.vscode/`: format on save with the Biome extension
- `.git-blame-ignore-revs`: the one-off reformat
- `.claude/`: Claude Code project config. `settings.json` runs `scripts/claude-guard-git.mjs` before every Bash and PowerShell command; `skills/commit/SKILL.md` is the `/commit` skill (split the changes into atomic, buildable commits), `skills/amend/SKILL.md` the `/amend` skill (fold a fix into an unpushed commit of the branch, HEAD or older, and check every rewritten commit builds)
- `scripts/claude-guard-git.mjs`: the guard hook. Blocks skipping Git hooks (`--no-verify`, `commit -n`, `LEFTHOOK=0`, `core.hooksPath`), force pushes, pushing to `main` (by name, or `HEAD` or `@` while on it) or committing on it, `git reset --hard` and `git clean -f`, and in the project only `npm ci` and deleting `node_modules` (a running dev server locks files, so they fail halfway; `npm install` repairs in place) (exit code 2). Test it by piping a hook payload (see the comment at the top); `tests/scripts/claude-guard-git.test.ts` runs it that way against a throwaway repository

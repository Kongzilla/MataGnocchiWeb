# Board games: the minigame stage

The art of milestone 11 (`sprites/boardGames.ts`, and a file per game added in part 2), agreed with the user on 2026-12-23 (the questions page). It is drawn on the full-screen stage of a minigame, not on the 160×144 game screen.

## The stage and its room
- **The room (decision 3, picked at the review of 2026-12-23 over bold stripes and six other wallpapers):** a cosy game night. `STAGE_SCENE` (`render/constants.ts`) names its `fill` (`J`, the color behind it all), its wall `tile` (repeated over the whole stage, and around it to the window's edges and under the notch, like the floor; `around` in `stageScene.ts`), its `floor` tile (repeated from just above the pet's feet down), the floor's `edge` (a strip along its top) and its `props` (behind the pet, placed from its origin).
  - The wall (`boardGames.room.tile`, 16×16, seamless): a light wallpaper in the game screen's background color (`J`, `#f0f3d3`, close to the screen's `#eef3e2`) with small olive (`I`) diamonds, two per tile.
  - A wooden floor of planks (`boardGames.room.floor`, under `boardGames.room.edge`), a wall shelf with two game boxes and a die, a floor lamp on the left, a violet rug under the pet.
- **The Back button (decision 9, a real button since the review of 2026-12-23, so the player never feels stuck: the game's own buttons are hidden):** `boardGames.button.back`, 45×13, a white key with a `k` outline, a grey bottom edge, a left arrow and BACK in bold 5×7 letters (each letter drawn twice, 1 px apart), in the stage's top-right corner (picked at the review of 2026-12-23 over a sharp-cornered key with a hard shadow, an isometric keycap, a tag and a dark key). It answers on all of it, out to the corner, and on at least a 48 css px box there. The pips go to the top left to make room for it.
- Nothing on the stage uses the gnocchi body colors (`b s h B S H`), like the props and the scenery.

## Cards, pips and words
- **Cards (decision 2, white since the review of 2026-12-23):** 30×40, white with rounded corners and a `k` outline. The outline is the only `k`, so the blink recolors it gold (`{ k: 't' }`); the pictures are outlined with `x`. No text. All five share one size.
  - Rock: a faceted grey stone (a lit flat top, a dark side, a crack and a few specks).
  - Paper: a white lined sheet with a pink margin and a folded corner.
  - Scissors: wide open and crossed like real scissors, the right blade (light grey) lying over the left one (dark grey) at the gold screw. Each blade has a straight cutting edge on the inside, running from the tip down to the screw and shining white on its wide part, and a back edge that tapers into the tip. The handles are thin red loops with a darker bottom and a small white hole.
  - At the review of 2026-12-23 the scissors' blades were drawn from shapes (two hand-drawn tries looked turned the wrong way, then bent, with the blades fused at the base) and the thin hand-drawn handles were kept, as rounder, thicker rings looked heavy.
  - The pet's card: face down, a violet lattice (`boardGames.card.back`), then edge-on half way through its flip (`boardGames.card.flip`): 3 px wide, a white sliver in its `k` outline and nothing else. It was 6 px with a violet side until the phone test of 2026-12-23, and looked like a mahjong tile.
- **Pips (decision 5):** 7×7 discs: grey for a round not played, green with a white tick for a round the pet lost (a success), red with a white cross for a round it won or tied.
- **Words (decisions 4, 10):** big blocky letters (a 5×7 font doubled, a `k` outline and a 1-px shadow): "LOSE!" in white for 2 s at the start, "YAY!" in yellow on success, "AWW" in light blue on failure.

## The pet's faces
- **Only the game's face (decisions 7a-7c):** `gameFaceAppearance(base, face)` shows neutral (the plain face, whatever the pet's own statuses) or one of four statuses: depressed (the sad eyebrows and the sulk lines), happy (the smile and the blush), tired (the dark circles) or wired (the taller eyes). With `null`, no status: the reaction poses draw the face. Fitness stays; dirt does not. The pet is awake, out of bed, with no action, not shaking or sneezing.
- **The ill pet in a game (decision 7b):** it keeps the illness's marks (the green body, the fever cheeks, the skull) but not its face rules (no smile, no blush, the sad eyebrows), so the four faces still read: `Appearance.minigameFace` turns them off in `petParts`. Every type, with or without a mustache, healthy, green or feverish, shows five different faces (tested pixel for pixel).
- The faces are shown on `pose.boardGames.stand`: the idle body standing still, eyes open, no blink. While the game waits for the player's choice (`StageFrame.waitMs`), the pet plays `pose.idle` instead, its usual sinking by 1 px and its blink (the user's idea): each wait starts it from standing, so it never jumps.

## The reactions (decision 8)
- Played for 2 s after each round, shared later by all the board games. They have their own faces.
- **Happy** (`pose.boardGames.happy`, after a round the pet lost): two 2-px hops (up, down, up, down), eyes screwed shut, mouth open, two yellow sparkles, a big and a small one, at the upper left and the lower right of the head, swapping sizes on each hop. They stay clear of the ill pet's skull, at the upper right. It plays again under "YAY!" (`lastWord` in `minigame/game.ts`, for the four games), from its first frame, even after a sad last round.
- **Sad** (`pose.boardGames.sad`, after a round it won or tied): it sinks 1 px from the second frame, eyes closed, the sad eyebrows without the sulk lines (`PoseFrame.brows`, added at the review), and a blue tear (`prop.boardGames.tear.1|2|3`) wells up under its left eye and rolls down the cheek.

## The keyboard cursor
- `boardGames.cursor` (added at the review of 2026-12-23, with the arrow keys): a small yellow arrow pointing down, centred 1 px above the card the left and right arrows point at, shown only while the cards wait for a pick and the keyboard isn't on the Back button.
- The up arrow puts the keyboard on the Back button (when it answers: spec 9.8): the button turns yellow (`{ w: 'y', g: 't' }`, the cursor's colors) and the card cursor hides. The down arrow brings it back to the card it left (the middle one if none yet). Enter or Space on the button cancels the game, like a tap.

## Tic tac toe (`sprites/ticTacToe.ts`)
- **The board** (`ticTacToe.board`, 84×84): a white card with a `k` outline and 2-px grey lines (the user's choice, after trying black); squares of 24×24, 26 apart (`TTT_LAYOUT`), the first one 4 px in from the board's corner.
- **Marks:** 16×16, in the middle of their square: the pet's X in red (`r`), the player's O in blue (`u`). The keyboard's square shows the same O in light blue (`{ u: 'c' }`), the user's idea, instead of a yellow arrow. It is always on a free square (the user's choice at the final review: it was hidden on a taken one, so at the start of most turns).
- **The free squares** blink with a full square of `J`, the light wall's color: soft, and no body color (the mockups' cream was one).
- **The winning line:** 4 px of gold (`t`), a sprite per direction (row, column, both diagonals), 76 px long, over the marks.

## Number guessing (`sprites/numberGuessing.ts`, `sprites/digits.ts`)
- **Tiles** (`numberGuessing.tile`, 20×30): white cards whose `k` is the outline only, so they blink gold; the tapped one and the keyboard's are yellow (`{ w: 'y' }`), so no arrow is needed over them, and the pet's number once found is green (`{ w: 'l' }`). Two rows of five, 33 apart (`GUESS_LAYOUT`); the numbers ruled out leave their place empty.
- **Numbers** (`digits.*`): a 5×7 font doubled (14 px tall, 2-px strokes), drawn in `k` and recolored to any ink. `textCommands` (`src/ui/minigame/digits.ts`) centres a text. "10" on a tile uses a narrow 0 (`digits.0.narrow`).
- **The thought** (`numberGuessing.thought`, a 28×24 bubble and a small one toward the head) shows the "?", the "..." (`numberGuessing.thinking`, three 4×4 dots), a red arrow up, a blue arrow down (14×16) or the number. Under it, three 6×6 dots, yellow, then grey (`{ y: 'g' }`), blinking red (`{ y: 'r' }`) while the pet cries.
- **"GUESS!"** (`boardGames.word.guess`) is in the letters of "LOSE!".

## Mental math (`sprites/mentalMath.ts`)
- **The blackboard** (`mentalMath.board`, 104×30): a brown frame (`n`) around dark slate (`x`), hung on the wall (`MATH_LAYOUT`), the sum in white with its "=".
- **The cards** (`mentalMath.card`, 36×34, wide enough for "-29" or "100"): white, the outline their only `k`, gold when they blink. Answered, `mentalMath.card.marked` has a 2-px outline, green (`l`) or red (`r`) like its number; the chosen one rises 6 px. The keyboard's yellow arrow is the one of rock paper scissors.
- **"SOLVE!"** (`boardGames.word.solve`) is in the letters of "LOSE!".

## The menu icon
- `icon.item.boardGames` (decision 11b): a white die showing four, leaning on a small red and black checkerboard in a wooden frame.

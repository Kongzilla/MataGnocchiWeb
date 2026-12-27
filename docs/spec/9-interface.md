## 9. Interface

### 9.0 Layout
- The game screen (160×144, 7.1, `7-visuals.md`) shows the scene: the pet, the Health bar, the busy clock, the moon and the lifecycle art.
- The buttons, the actions menu and the stats screen are drawn around the screen, with pixel-art icons from the same palette. Names, prices, countdowns and amounts of money are plain text.
- **Upright or sideways:** the controls are beside the screen when the window is wider than tall, or at least 760 px wide; otherwise they are below it. Turning the phone switches between the two at once, and keeps the open menu.
- **Size of the screen:** the largest that fits (7.1, `7-visuals.md`) while leaving room for the controls. Below the screen: the two main buttons, the menu's title and two rows of tiles. If that would make the screen smaller than ×1.5 (240 px wide), room for one row is enough. Beside it: a column at least 288 px wide. The screen is never smaller than ×1, and the buttons never shrink. The size doesn't change when a menu opens or closes. The queue frame (9.1) doesn't change it either: from the adult cake it takes its room from the menu, which scrolls sooner on a small window, unless less than one row of tiles would be left. When only the side borders are in the way of the next size, they are left out.
- **The page doesn't scroll:** the game fills the window, and an open menu or stats screen that doesn't fit scrolls inside its own frame, so the pet and the main buttons stay in place. Only a window too short for one row of tiles scrolls as a whole.
- **Phones:** the background color fills the display, and nothing to read or tap sits under the notch, the rounded corners or the home bar. A double tap doesn't zoom, pulling down doesn't reload the page, and a long press selects nothing. Zooming with two fingers still works, for those who need bigger text.
- Instead of the game, the page can show a one-line notice: the save comes from a newer version (with a Reload button, 9.7), the player is now playing in another copy (with a **Play here** button that takes the game back, 3.1, `1-3-core.md`), or the game is open in another one that can't step aside (3.1).

### 9.1 Main screen
- The pet, with idle animations when not busy.
- The Health bar, alone: Energy and the other stats are on the stats screen (9.2).
- A **chart** button that opens the stats screen.
- An **Actions** button that opens the actions menu. While a young pet is busy, it is replaced by **Cancel** (5.1, `5-actions.md`). From the adult cake (8.5, `8-lifecycle.md`) it stays, and Cancel is on the queue frame.
- Under a grave (8.3, `8-lifecycle.md`), **Say goodbye** takes the place of Actions, for a young pet and an adult alike. It does nothing for the first 0.5 s after the death, in real time, so a tap meant for Actions or Cancel doesn't send the ghost away.
- **The queue frame**, from the adult cake: a row of flat places under the two buttons, with a small gap between them. Under Stats, the running action; under Actions, one place for each action that can wait (5.1, `5-actions.md`): one, or two from Intelligence 4.
  - Each action shows only its icon, with a small × in its corner. The running one is light blue. While the pet sleeps in bed, it is the bed.
  - **A tap on the running action** only asks: its place turns pink with **Cancel?** (**Wake up?** for the bed). A second tap within 3 s does it, by the usual rules (4.5, `4-passive.md`). The question goes away after the 3 s, with any other button, and when the action ends. The young pet's Cancel button asks the same way for a dish the player has cooked (5.3, `5-actions.md`), and for nothing else.
  - **A tap on a waiting action** removes it at once.
  - **Empty places** have a dashed outline. The one where the next choice goes shows a **+**: a tap opens the actions menu. No + while Actions is greyed out.
  - The icon of an action that joins the queue hops (0.3 s), since the menu stays open (9.3).
  - The frame is always there, even with nothing running, so the menu under it never moves. After a death or a departure it stays, empty, until the next egg.
  - When its icons have just moved (an action ended or was cancelled, the pet woke up, or a waiting one was removed), taps on its actions are ignored for 0.5 s of real time, so a tap meant for one action doesn't hit the next.

What the main screen shows in each phase:

| Phase | Screen | Buttons |
|---|---|---|
| Egg (8.1, `8-lifecycle.md`) | The wobbling bag only. Each click or tap on the bag squashes it for one frame (500 ms); the third within 1.5 s (the last less than 1.5 s after the first) hatches it at once (8.1, `8-lifecycle.md`). Slower taps never add up | None. In an iPhone or iPad browser, the install card (9.7) |
| Hatching (8.1, `8-lifecycle.md`) | The bag jumps, stretched, then bursts (1 s). The pet appears after it | Chart, Actions |
| Alive | The pet and the Health bar. In bed: night (5.4, `5-actions.md`) and the moon in the top corner. Busy: the busy clock (9.4) | Chart, Actions (Cancel instead for a busy young pet). From the adult cake, the queue frame |
| Playing a minigame (5.1, `5-actions.md`) | The minigame's stage, over the whole page (9.8) | The stage's own Back button |
| Birthday (8.5, `8-lifecycle.md`) | The pet blows out the candles of its birthday cake (about 5.5 s), and the Health bar. Its new look shows after it | Chart, Actions greyed out |
| Departed (8.2, `8-lifecycle.md`) | The farewell (17.5 s), then the next egg. No bars | Chart, Actions greyed out |
| Dead (8.3, `8-lifecycle.md`) | The grave and the ghost, no bars. Clicking or tapping the ghost, or **Say goodbye**, makes it float up off the screen (3 s), then sends it to heaven. A rising ghost can't be clicked again | Chart (frozen stats), **Say goodbye** instead of Actions, greyed out while the ghost rises |

- **Tapping the pet** pets it (4.3, `4-passive.md`): it reacts to each click or tap on it, within 2 px (7.1, `7-visuals.md`). Three taps, each less than 1.5 s after the one before, give the Happiness, or nothing during the hidden wait. While it is awake and free, or asleep in bed; not while hatching, blowing out its candles or shaking its head. Nothing tells the player: no text, and no pointer over the pet, unlike the egg and the ghost.
- A birthday cake (8.5, `8-lifecycle.md`) that comes due meanwhile waits until 1.5 s after the last tap.
- While a young pet sleeps in bed, the actions menu still opens, but only **Wake up** can be selected.
- While an adult is busy or in bed, the actions menu opens as usual, every category included. The actions that can't wait are greyed out (5.1 and 5.2, `5-actions.md`), all of them once the queue is full.

### 9.2 Stats screen
- Bars for all 0–5 stats, then Money as a coin count, then Age as a number. Fame's bar, after Art, shows from the adult cake (8.5, `8-lifecycle.md`), and stays on a dead adult's stats.
- **Two thin lines** split the screen in three groups: one after Energy, one before Money.
- **Birthday bar:** under the Age number, a thin line exactly as wide as the stat bars, with a small upright tick at its right end, and a dot on the line showing how far the pet has come toward its next age step (8.5, `8-lifecycle.md`): from birth to 20 years (40 h) while young, from 20 to 50 years (60 h) once adult. The dot follows the exact time since the last step, not whole years, moving one pixel at a time. While a birthday cake is waiting, the dot stays on the tick; it starts again from the left once the cake has played. After the old step's cake there is no bar. A dead pet's bar is frozen, like its stats.
- **Caps on the bars,** half points included:
  - **Hard caps** (the stat can't go above them: the Energy cap by Happiness, 4.5, `4-passive.md`, the anorexic Hunger cap, 4.2, `4-passive.md`, and the illness's cap of 3 on the stat it struck, 4.10, `4-passive.md`, which comes on top of a conditional cap): the segments above the cap are not drawn at all. A cap at x.5 ends the bar with the left half of a segment (filled when the stat is at the cap), open on the right: only a whole segment has a right outline. Energy at Happiness 0.5 shows three segments and a half one.
  - **Conditional caps** (gains stop there, but some sources go past: the depressive type's Happiness cap 3 and the hyperphagic type's 4, 6, `6-types.md`): the empty segments above the cap are grey, outlined in dark grey. A Happiness already above the cap shows as usual, only its empty part above the cap is grey: in a half-filled segment, the empty half is grey with a dark grey outline, and the filled half keeps its black outline.
- Each row has its icon: the stat icons of section 2 (`1-3-core.md`), a coin for Money, and for Age a blue stick figure, slightly hunched, with a cane.
- **What is running on a stat** shows as small icons just left of its bar, each with its name. None on a dead pet's stats. The penalties and the 12 extra years never show.

| Bar | Icon | While |
|---|---|---|
| Health | A white skull | The pet is ill (4.10, `4-passive.md`) |
| Health | Then a red and white pill | The vitamins protect it (4.1, `4-passive.md`) |
| Health | Then a blue shield | The 6 h without illness after a cure (4.10, `4-passive.md`) |
| Hygiene | A pink perfume bottle | The 3 h without Hygiene loss after a perfume (4.4, `4-passive.md`) |
| Energy | A cup of coffee | Actions take half the time (5.1, `5-actions.md`) |
| Fitness | A burger | A burger waits to shorten the next workout's cooldown (5.3, `5-actions.md`); not once it is used |

- The chart button opens it and closes it again.
- When the rows and the two lines don't fit the space below the screen, the icons and bars are drawn one size smaller (×2 instead of ×3), the rows a little closer together, and whatever still doesn't fit scrolls.

### 9.3 Actions menu
| Category | Icon | Contents |
|---|---|---|
| Food | Knife and fork | Burger, cake, salad bowl, cooking, potato, ketchup, coffee, water (the potato and the coffee from the adult birthday cake, 5.3, `5-actions.md`) |
| Sleeping | zZz | Sleep in bed / Wake up, power nap |
| Bathing | Sponge and foamy soap | Bath, wash hands, perfume (from the adult birthday cake, 5.5, `5-actions.md`) |
| Activities | Gamepad and tennis racket with ball | Reading, video games, board games, working out, arts, go for a walk, gardening, meditation (the last two from the old birthday cake, 5.6, `5-actions.md`) |
| Healing | Green medkit | Doctor, therapy, vitamins, hospital (the last two from the adult birthday cake, 5.7, `5-actions.md`) |
| Work | Coin | Desk job, manual labor, busking, influencer (from the adult birthday cake, 5.8, `5-actions.md`) |
| Outings | Buildings with lit windows | Restaurant, cinema, drinks with friends, barber, spa (the whole category from the adult birthday cake, 5.9, `5-actions.md`) |

- Two levels: the category icons, then the items of the chosen category. A category with nothing for the pet yet (Outings before the adult cake) is left out. Both are **tiles**, on every screen size, **three per row**. Where three rows of the smallest tiles don't fit without scrolling, the categories go **four per row**, so that all seven fit in two rows. The room is measured with the queue frame there (9.1), for every pet, so no tile moves at the adult cake: only the window's size counts.
- **Title row:** at the top of the menu, always in view. The items have **Back** at the left (a pixel-art U-turn arrow), then the category's icon and name; the categories have the title "Actions", 12 px in from the tiles' left edge, and no Back. **Close** (a pixel-art ×) is at the right. Both are at least 48 px tall.
- **Item tile:** the icon, the name under it (on two lines if it has to), then an information line, kept empty when there is nothing to say so all the tiles of a menu have the same height: the job's level, the price and the countdown, in that order, those that apply ("Lv 2  2h 05m"). A category tile has only its icon and name, in the middle. The tiles are 76 px tall, and up to 88 px where two rows of them fit, or three where the categories take three: they take the room left once the size of the screen is settled, never the other way round.
- **Money in the title:** when at least one item of the category has a price (today Food, Healing, Outings, and Bathing from the adult cake), the title row shows the pet's money before the Close button: the amount, the same number as on the Money row (9.2), then the coin icon ("12" and the coin), in the same order as the item prices below it. It is decided from the items' prices, so a category that gains a priced item shows it too, and one with none (Sleeping, Activities, Work) doesn't. It always shows the current money and follows it while the menu is open. When there is no room, it moves under the title rather than overlap it.
- Each item shows its price in coins when it costs something: "4", or "4-8" when it varies: the drinks with friends (5.9, `5-actions.md`), greyed out below the highest, and cooking ("1-2", "1-3" from the adult cake, 5.3, `5-actions.md`), greyed out below the lowest. Each job shows its level (5.8, `5-actions.md`), "Lv 4", whether the tile is greyed out or not. It follows the stat. An item the pet can't afford is greyed out with its price (5.2, `5-actions.md`). An item on cooldown is greyed out with its countdown (5.2, `5-actions.md`): hours and minutes from one hour on ("2h 05m"), minutes and seconds below ("4:59").
- **Ill** (4.10, `4-passive.md`): while the pet is ill, a small white skull sits in the top right corner of the Healing category's tile and of the doctor's and the hospital's, those that cure it. A phone has no mouse, so a tooltip isn't enough. Nothing shows while it only sneezes.
- Selecting an item that starts (or going to bed, or waking up) closes the menu. A refusal plays the head shake and leaves the menu open. An action that joins the queue (5.1, `5-actions.md`) leaves it open too, so a second one is quick to add, and so does a waiting action that starts.
- **Head shake** (5.2, `5-actions.md`): the whole pet moves 1 px left, right, left, right, one step per 500 ms frame (2 s). It plays over whatever the pet is doing (idle, asleep, power nap), and a new refusal restarts it. What the pet holds (and the Zzz) moves with it; furniture (bed, armchair) and scenery stay still. While it shakes, the pet shuts its eyes (screwed-shut eyes stay so), frowns with the small sad eyebrows (7.2, `7-visuals.md`), and a red × floats at the upper right of its head (two crossing bars with some volume: a black outline, lit from above with a pink upper edge and a dark red lower edge), opposite the sulk lines and clear of its hair and accessories. The × is drawn like the sulk lines: over the pet and everything on it, under a prop in front, and upright when the pet lies down, beside the sulk lines on the head-end side (over the pillow in bed; the face side is taken by the Zzz and the thought bubble).

### 9.4 Busy indicator
- While the pet is busy with a timed action, a **clock symbol** is shown in the top corner of the screen. The clock starts full and disappears in a circular sweep, proportionally to the remaining time, like a pie countdown: the emptied part grows clockwise from 12 o'clock.
- It's shown for every timed action, including the power nap and bathing (50 s maximum). It is **not** shown while sleeping in bed.
- To the left of the clock, the whole minutes left (rounded down) and "m", in a small black pixel font (white in the dark cinema, 7.1, `7-visuals.md`, and on the night terrace, 5.9, `5-actions.md`): "12m". Nothing is written in the last minute.

### 9.5 Animation clocks
- Countdowns and the busy clock follow game time, so the debug time multiplier speeds them up too.
- Purely visual animations (idle, sleeping, every action's animation and its scenery, the head shake, the egg's wobble, the hatching, the birthday cake, the farewell, the ghost's bob and rise) follow real time, so they keep their speed at any debug multiplier. The idle animation with side trips (7.1, `7-visuals.md`) starts when the pet becomes idle, and stands still while the player pets it. The taps on the pet are counted in real time too. An action's animation starts with the action and plays from there in real time; when the game is reloaded mid-action, it picks up as far in as the action has run. At a high multiplier the action may end before its animation has played through. Both come from elapsed time, never from counting frames (3.1, `1-3-core.md`).

### 9.6 Link preview and icon
- Sharing the game's address (WhatsApp, messages, social networks) shows a preview card: the title "MataGnocchi", the description "A tiny virtual gnocchi that lives in your browser. Feed it, wash it, send it to work and keep it happy.", and a 1200×630 image (Open Graph and X/Twitter card tags, pointing to the production site).
- The image is drawn from the game's own sprites and screens, at whole-number scales so the pixels stay square, on the page's cream background:
  - In the middle, big: the plain young regular gnocchi (no haircut, no type trait), blushing and smiling, so a square crop of the middle still shows it.
  - Two game screens on each side, as the game draws them (Health bar and busy clock included), each with a dark border. The two minigames are on a diagonal.
    - Top left: cooking. The finished spaghetti in the upright kitchen, the dish the pet craved (the thought with its heart), and behind it the hyperphagic type with the side part and flower, smiling and blushing: its face once its happy animation is over.
    - Bottom left: the artistic type with the side sweep and the mustache busking at Art 5.
    - Top right: drinks at night (5.9, `5-actions.md`). A regular gnocchi with the kiss curl, two friends of different types, three different drinks.
    - Bottom right: rock paper scissors, a round the pet has just lost: the player's card beats its own, and the active type with the spring curl is sad, a tear on its cheek.
- **Icon:** the browser tab shows the same plain regular gnocchi as the image's middle, drawn from the same pixels (a sharp SVG, transparent around the pet).
- **App icon** (home screen, 9.7): the same whole pet, centered on a plain tomato red (`#c8423a`), with enough margin that nothing is cut when a phone crops it round. The same picture on iPhone (180×180) and Android (192×192 and 512×512). Also drawn from the sprites by `npm run images`.

### 9.7 Installed app, offline and updates
- **Installing:** the page can be installed from the browser's own menu ("Add to Home Screen" on iPhone, "Install app" on Android). The app is called **MataGnocchi**, opens without the browser's bars, upright or sideways, on the cream background. The phone's own bars, above and below the game, follow its light or dark theme. The game has no install button.
- **The pet belongs to where it was raised.** On Android the app and the browser share it. On iPhone and iPad the installed app has its own storage: it starts a new egg, and a pet raised in the browser stays there. There is no way to move a pet. Safari may also erase a pet kept in the browser after 7 days of use without opening the game; the installed app is not concerned. This is accepted: a pet left alone that long rarely survives.
- **Install card:** so, in an iPhone or iPad browser (never in the installed app, never elsewhere), a small card shows under the waiting egg, for every egg, and goes away when it hatches. It is left out in the browsers built into other apps (Instagram, Facebook...), which can't install anything:
  > **Want it as an app?**
  > 1. Tap [share symbol] Share (it may be behind ⋯)
  > 2. Add to Home Screen
  >
  > Do it before your pet hatches: it can't move there later.
- **Offline:** after the first visit the whole game works without internet, in the browser as in the app. Nothing on screen says whether there is a connection.
- **New versions** arrive silently. The game looks for one each time it is opened or shown again, and downloads it whole in the background; a download cut short changes nothing. It switches the next time the game is opened or shown again, before anything moves and before the player counts as present (4.5, `4-passive.md`), so it never interrupts a farewell, a hatching or a birthday cake. A minigame the player comes back to in time (5.1) keeps the old version until the next return. A page that stays visible keeps its version. The pet is saved before the switch, and nothing is lost but an open menu.
- **The Reload button** of the newer-save notice (9.0) asks the internet for the new version, switches to it, then reloads. Without internet it just reloads, and the notice stays: the offline copy is never deleted for it.
- **Off switch:** if the part that keeps the offline copy is ever faulty, a special version can be published that deletes the copy and removes itself, so the game loads from the internet again. It never touches the pet.

### 9.8 Minigames
- **The stage** covers the whole page while a minigame runs (5.1, `5-actions.md`): a fixed pixel stage, 208×120 when the window is wider than tall, else 120×208, in the middle. It is drawn at the largest whole number of display pixels per stage pixel that fits, clear of the notch and the home bar. The room's wall and floor go on around it, to the edges of the window. The game under it can't be pressed.
- **Turning the phone** (or resizing the window) switches between the two shapes at once. The round goes on where it was.
- **Playing:** a tap or a click on what blinks, or the keys: the arrows move a cursor, and Enter or Space plays what is under it. A tap that hits nothing, or that comes at any other time, does nothing. In tic tac toe and number guessing, neither does an arrow in the pet's turn, while it thinks, or while a round's result shows: a key pressed too early can't lead to the Back button. Escape and Backspace always work. Some games have number keys too:
  - **Rock paper scissors:** 1, 2 and 3 pick a card, from left to right. A yellow arrow shows the cursor.
  - **Tic tac toe:** 1 to 9 play a square, 1 at the top left, then along the rows. The cursor is a pale blue O, always on a free square: when its own is taken it goes to the nearest one, and the arrows skip the taken squares.
  - **Number guessing:** 1 to 9 guess that number, 0 guesses 10. The arrows skip the numbers that are gone, and the number under the cursor is yellow.
  - **Mental math:** no number keys: with an answer 3 on the cards, pressing 3 could pick another one. A yellow arrow shows the cursor.
- **The recipe page** (5.3, `5-actions.md`): the three dishes lie on the worktop and blink. The one the pet craves is at the front, in the middle and a little bigger (the burger without a craving). A tap chooses one, or left and right, then Enter or Space (the first arrow shows the one at the front, and only the dish under the keyboard blinks from then on). For 0.3 s after that nothing can be pressed, so a double tap only chooses.
  - **The craving:** the dish the pet wants is in a thought bubble beside it. It comes back with a heart at the finished plate of that dish. Without a craving there is no bubble.
- **Cooking** (5.3, `5-actions.md`): what to use next blinks, under a word that stays until the gesture is done (POUR!, HEAT!, ADD!, STIR!, SERVE!, OPEN!, GRATE!, CHOP!, FLIP!, TOSS!, WASH!, DRAIN!, and SAVE! and CATCH! for the two surprises).
  - **The look** (7.1, `7-visuals.md`): a tiled wall with two shelves of bottles and jars, and a wooden worktop seen from above, lit from the upper left. The pet watches from behind the worktop in a chef's hat (the béret and the headband put aside), with its usual look and statuses, and reacts to the surprises and the plates.
  - What blinks gets a yellow line around it. When the stove is on, its knob is turned, its flame flickers and the water or the sauce bubbles, on its surface only. Under the burger's steak, the fat spits around it. The stove goes off by itself once the pasta, or both sides of the steak, have cooked. What is in the hand leaves its shadow on the worktop.
  - **Mouse and touch:** a tap, a drag onto the pot or the plate, or rubbing back and forth (6 strokes). A drag is a move of 8 stage pixels at least: a tap never drops anything, however close the target is. The spoon and the spatula are thin: a press anywhere on the pot, the saucepan or the wok they stir in takes them. The gesture goes on outside the stage. Nothing to drag starts near the screen's side edges, where phones have their back gesture.
  - **Keyboard:** Enter or Space does what blinks, and left and right in turn rub. At a plate, left goes to Eat and right to the next item.
  - **At a plate:** Eat with its price, and the Hunger bar: orange for what the pet has, green for what the plate adds, and a small star where the finished recipe would bring it (on the last point at most), empty until the recipe is finished, then yellow, with a thin white shine that slowly crosses it from left to right, every 3 s. The next step's first item blinks beside it: holding it already shows where it goes, using it goes on, and letting it go elsewhere brings the plate back. With nothing to go on with, Eat blinks.
  - **The parmesan** stays under the finger, and is grated only where it touches the grater. Once there is enough, it can go on for as long as the player holds it: only the look changes. Letting it go puts the grater away. On a keyboard, left and right go on until Enter takes the basil.
  - **Chopping:** each tap on the food is a chop, as fast as the player taps. Once the food is on the board, the knife follows the pointer over it and a little around it, its blade under the pointer, and comes down at each chop. In the hand it is seen from above, its edge on the board: only the thin back of its blade shows, its handle still towards us. When the pointer goes away, the knife slides back to its place; a finger that is lifted leaves it where it is. From the keyboard, it comes down where it cuts the food.
  - **The flip:** a tap on the steak, once its first side has cooked, makes it jump and turn over.
  - **The ketchup and the mustard** are turned over in the hand, their tip under the finger, and draw wherever they go on the bottom bun or the lettuce, up to a longest line. Letting the bottle go ends the line; after a mere dab, or a gesture the phone takes away, it goes home, what is drawn stays, and the player goes on. The last two lines stay in view until the top bun is on. On a keyboard, Enter draws a zigzag.
  - **Tossing:** with the wok in the hand, each quick move up is a toss, in one hold or several. The recipe asks for 2 at least: after those the word goes, the player can toss for as long as the wok is held, and letting it go puts it back on the stove and goes on. A wok lifted slowly tosses once when it is let go. On a keyboard, left and right toss, and so does Enter until there are enough tosses, then it puts the wok back. Before it is served, the wok can be tossed again for the look, by a quick move, or by letting it go away from the bowl.
  - **Waits:** while the stove heats or the food cooks, a small clock that stands still shows where the word goes, except while the pot boils over.
- **Leaving:** the **Back** button, in the top right corner at any moment (up from the top row, then Enter or Space, on a keyboard), Escape or Backspace, or the phone's back gesture or the browser's back button, which close the minigame and stay on the main screen. All of them cancel it, during the last word too (5.1). With a mouse, the pointer is a hand over the Back button, and over what can be played.
- **Left alone:** 3 minutes without a tap or a key cancel it. They follow game time. Hiding the page doesn't: the minigame waits for the player, for the same 3 minutes (5.1). Closing the page cancels it at once.
- A minigame that ends, whichever way, goes back to the main screen.

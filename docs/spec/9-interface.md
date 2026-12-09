## 9. Interface

### 9.0 Layout
- The game screen (160×144, 7.1, `7-visuals.md`) shows the scene: the pet, the Health bar, the busy clock, the moon and the lifecycle art.
- The buttons, the actions menu and the stats screen are drawn around the screen (below it, or beside it on a wide window), with pixel-art icons from the same palette. Names, prices, countdowns and amounts of money are plain text.
- Instead of the game, the page can show a one-line notice: the save comes from a newer version (with a Reload button), or the game is open in another tab.

### 9.1 Main screen
- The pet, with idle animations when not busy.
- The Health bar, alone: Energy and the other stats are on the stats screen (9.2).
- A **chart** button that opens the stats screen.
- An **Actions** button that opens the actions menu. While the pet is busy, it is replaced by **Cancel** (5.1, `5-actions.md`).

What the main screen shows in each phase:

| Phase | Screen | Buttons |
|---|---|---|
| Egg (8.1, `8-lifecycle.md`) | The wobbling bag only. Each click or tap on the bag squashes it for one frame (500 ms); the third within 1.5 s (the last less than 1.5 s after the first) hatches it at once (8.1, `8-lifecycle.md`). Slower taps never add up | None |
| Hatching (8.1, `8-lifecycle.md`) | The bag jumps, stretched, then bursts (1 s). The pet appears after it | Chart, Actions |
| Alive | The pet and the Health bar. In bed: night (5.4, `5-actions.md`) and the moon in the top corner. Busy: the busy clock (9.4) | Chart, Actions (or Cancel) |
| Birthday (8.5, `8-lifecycle.md`) | The pet blows out the candles of its birthday cake (about 5.5 s), and the Health bar. Its new look shows after it | Chart, Actions greyed out |
| Departed (8.2, `8-lifecycle.md`) | The farewell (17.5 s), then the next egg. No bars | Chart, Actions greyed out |
| Dead (8.3, `8-lifecycle.md`) | The grave and the ghost, no bars. Clicking or tapping the ghost makes it float up off the screen (3 s), then sends it to heaven. A rising ghost can't be clicked again | Chart (frozen stats), Actions greyed out |

- While asleep in bed, the actions menu still opens, but only **Wake up** can be selected.

### 9.2 Stats screen
- Bars for all 0–5 stats, then Money as a coin count, then Age as a number.
- **Birthday bar:** under the Age number, a thin line exactly as wide as the stat bars, with a small upright tick at its right end, and a dot on the line showing how far the pet has come toward its next age step (8.5, `8-lifecycle.md`): from birth to 20 years (40 h) while young, from 20 to 50 years (60 h) once adult. The dot follows the exact time since the last step, not whole years, moving one pixel at a time. While a birthday cake is waiting, the dot stays on the tick; it starts again from the left once the cake has played. After the old step's cake there is no bar. A dead pet's bar is frozen, like its stats.
- **Caps on the bars,** half points included:
  - **Hard caps** (the stat can't go above them: the Energy cap by Happiness, 4.5, `4-passive.md`, and the anorexic Hunger cap, 4.2, `4-passive.md`): the segments above the cap are not drawn at all. A cap at x.5 ends the bar with the left half of a segment (filled when the stat is at the cap), open on the right: only a whole segment has a right outline. Energy at Happiness 0.5 shows three segments and a half one.
  - **Conditional caps** (gains stop there, but some sources go past: the depressive type's Happiness cap 3 and the hyperphagic type's 4, 6, `6-types.md`): the empty segments above the cap are grey, outlined in dark grey. A Happiness already above the cap shows as usual, only its empty part above the cap is grey: in a half-filled segment, the empty half is grey with a dark grey outline, and the filled half keeps its black outline.
- Each row has its icon: the stat icons of section 2 (`1-3-core.md`), a coin for Money, and for Age a blue stick figure, slightly hunched, with a cane.
- The chart button opens it and closes it again.

### 9.3 Actions menu
| Category | Icon | Contents |
|---|---|---|
| Food | Knife and fork | Burger, cake, salad bowl, potato, ketchup, coffee, water (the potato and the coffee from the adult birthday cake, 5.3, `5-actions.md`) |
| Sleeping | zZz | Sleep in bed / Wake up, power nap |
| Bathing | Sponge and foamy soap | Bath, wash hands |
| Activities | Gamepad and tennis racket with ball | Reading, video games, working out, arts, go for a walk |
| Healing | Green medkit | Doctor, therapy |
| Work | Coin | Desk job, manual labor, busking |

- Two levels: the six category icons, then the items of the chosen category, with **Back** and **Close** buttons.
- **Money in the title:** when at least one item of the category has a price (today Food and Healing), the category's title shows the pet's money at its right: the amount, the same number as on the Money row (9.2), then the coin icon ("12" and the coin), in the same order as the item prices below it. It is decided from the items' prices, so a category that gains a priced item shows it too, and one with none (Sleeping, Bathing, Activities, Work) doesn't. It always shows the current money and follows it while the menu is open. On a narrow screen it moves under the title rather than overlap it.
- Each item shows its icon, its name and its price in coins (when it costs something). Each job also shows its level (5.8, `5-actions.md`), "Lv 4", after its name, whether the button is greyed out or not. It follows the stat. An item the pet can't afford is greyed out with its price (5.2, `5-actions.md`). An item on cooldown is greyed out with its countdown (5.2, `5-actions.md`): hours and minutes from one hour on ("2h 05m"), minutes and seconds below ("4:59").
- Selecting an item that starts (or going to bed, or waking up) closes the menu. A refusal plays the head shake and leaves the menu open.
- **Head shake** (5.2, `5-actions.md`): the whole pet moves 1 px left, right, left, right, one step per 500 ms frame (2 s). It plays over whatever the pet is doing (idle, asleep, power nap), and a new refusal restarts it. What the pet holds (and the Zzz) moves with it; furniture (bed, armchair) and scenery stay still. While it shakes, the pet shuts its eyes (screwed-shut eyes stay so), frowns with the small sad eyebrows (7.2, `7-visuals.md`), and a red × floats at the upper right of its head (two crossing bars with some volume: a black outline, lit from above with a pink upper edge and a dark red lower edge), opposite the sulk lines and clear of its hair and accessories. The × is drawn like the sulk lines: over the pet and everything on it, under a prop in front, and upright when the pet lies down, beside the sulk lines on the head-end side (over the pillow in bed; the face side is taken by the Zzz and the thought bubble).

### 9.4 Busy indicator
- While the pet is busy with a timed action, a **clock symbol** is shown in the top corner of the screen. The clock starts full and disappears in a circular sweep, proportionally to the remaining time, like a pie countdown: the emptied part grows clockwise from 12 o'clock.
- It's shown for every timed action, including the power nap and bathing (50 s maximum). It is **not** shown while sleeping in bed.
- To the left of the clock, the whole minutes left (rounded down) and "m", in a small black pixel font: "12m". Nothing is written in the last minute.

### 9.5 Animation clocks
- Countdowns and the busy clock follow game time, so the debug time multiplier speeds them up too.
- Purely visual animations (idle, sleeping, every action's animation and its scenery, the head shake, the egg's wobble, the hatching, the birthday cake, the farewell, the ghost's bob and rise) follow real time, so they keep their speed at any debug multiplier. The idle animation with side trips (7.1, `7-visuals.md`) starts when the pet becomes idle. An action's animation starts with the action and plays from there in real time; when the game is reloaded mid-action, it picks up as far in as the action has run. At a high multiplier the action may end before its animation has played through. Both come from elapsed time, never from counting frames (3.1, `1-3-core.md`).

### 9.6 Link preview and icon
- Sharing the game's address (WhatsApp, messages, social networks) shows a preview card: the title "MataGnocchi", the description "A tiny virtual gnocchi that lives in your browser. Feed it, wash it, send it to work and keep it happy.", and a 1200×630 image (Open Graph and X/Twitter card tags, pointing to the production site).
- The image is drawn from the game's own sprites and screens, at whole-number scales so the pixels stay square, on the page's cream background:
  - In the middle, big: the plain young regular gnocchi (no haircut, no type trait), blushing and smiling, so a square crop of the middle still shows it.
  - Two game screens on each side, as the game draws them (Health bar, busy clock or moon included), each with a dark border, all four pets blushing: left, the artistic type with the side sweep and the mustache busking at Art 5, then the nerd with the side ponytail reading, thinking of space; right, the hyperphagic type with the side part and flower playing video games, smiling, then a regular gnocchi with the kiss curl asleep in bed, at night.
- **Icon:** the browser tab shows the same plain regular gnocchi as the image's middle, drawn from the same pixels (a sharp SVG, transparent around the pet). Saved to a phone's home screen, it is the same pet on the cream background (180×180).

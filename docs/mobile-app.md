# Phone layout, installed app and updates: design notes

The design of milestone 6, agreed with the user on 2026-12-19. The rules are in the spec: 3.1 (one copy plays), 7.1 (scale), 9.0 (layout), 9.1 to 9.3 (egg card, stats screen, tiles), 9.6 (app icon), 9.7 (installed app, offline, updates). This file holds the why, the choices and how the parts fit together.

## Why
The player wants the pet in their pocket: opened many times a day for a few seconds, on most phones, with or without internet. Milestone 8 added a queue frame under the main buttons; later ones add a 7th category and longer menus (9) and full-screen minigames (11, 12), so the layout must leave room for them.

- **Goals:** plays well on iPhone and Android from 320 px wide, upright and sideways; installable; works offline; updates itself without being noticed.
- **Must never happen:** losing or overwriting a pet, two copies writing the same save, an update interrupting an animation, players stuck on an old version, the pet hidden while choosing an action (a refusal is shown by its head shake).
- **Not in this milestone:** notifications (milestone 13, `new-features.md`), the Play Store, moving a pet between browser and app, an install button, the queue frame, minigames, macOS's "Add to Dock".

## Choices
Picked by the user, with what was left aside:

| Question | Chosen | Left aside |
|---|---|---|
| A menu longer than the space | Tiles, three per row (on a small window, four for the categories: spec 9.3) | Rows that scroll (3 or 4 items in view); shrinking the pet while the menu is open (the picture jumps) |
| Phone held sideways | Works both ways | Upright only: iPhone and browsers can't be locked |
| New version | Silent, on coming back | A button (nags); at once (interrupts) |
| App icon | Whole pet on tomato red | Cream (pale on light wallpapers), basil green, a close-up (arms cut off) |
| Back | U-turn arrow | Straight, quarter turn |
| iPhone storage warning | Card with the two steps | One grey line (doesn't say how) |
| Offline copy | Our own small service worker | `vite-plugin-pwa` / Workbox (several dev packages for four files, and the update timing would still be ours); internet first, last download as a fallback (slow on a weak connection, can mix two versions) |

## Layout
- The scale comes from the window, the safe areas and the display's pixel ratio (`devicePixelRatio`, `dpr`): the largest whole number of display pixels per logical pixel that fits. The canvas holds exactly that many pixels, and its CSS size is that number divided by `dpr`. This is a pure function, tested with the table below. It runs again on `resize` and when `dpr` changes.
- Room kept for the controls is computed from constants (buttons, gaps, title row, tile rows), not measured, so it can't depend on what is open: 337 px with two rows, 255 px with one. The queue frame (milestone 8, 58 px with its gap) isn't added to it: the user preferred the pet's screen to keep its size at the adult cake, so on the smallest phones the open menu shows one row and a half, and scrolls. The screen only loses a step where less than one row would be left.
- Expected screen widths, border included, with the sizes above (exact paddings may move one by a step). The browser's bars take height, so the same phone can get a smaller screen there than in the installed app:

| Window | dpr | Screen |
|---|---|---|
| 320×460 (smallest iPhone, Safari) | 2 | 168 px (×1), one row of tiles |
| 320×548 (smallest iPhone, app) | 2 | 248 px (×1.5) |
| 360×560 (small Android, Chrome) | 3 | 275 px (×1.67), one row |
| 360×700 | 3 | 328 px (×2) |
| 375×553 (iPhone SE, Safari) | 2 | 248 px (×1.5) |
| 375×647 (iPhone SE, app) | 2 | 328 px (×2) |
| 390×664 (iPhone, Safari) | 3 | 328 px (×2) |
| 390×763 (iPhone, app) | 3 | 381 px (×2.33) |
| 412×830 | 2.625 | 374 px (×2.29) |
| 430×850 | 3 | 427 px (×2.67), no side borders |
| 568×320 (smallest iPhone, sideways) | 2 | 248 px (×1.5), controls beside it |
| 780×360 (sideways) | 3 | 381 px (×2.33), controls beside it |
| 1280×900 | 1 | a whole-number scale, as before |

- The tiles were cramped at 76 px on a real phone (the user's Pixel 8a), though most phones have room to spare under two rows (three where the categories take three, on the tallest phones and computers): they grow with that room, up to 88 px. A taller fixed size would have made the menu scroll on a phone held sideways, and cost some phones a step of scale.
- A minigame's stage (spec 9.8) covers the display, notch and home bar included: the room's wall and floor go on to the edges, and the stage itself is centered in the safe area, so its Back button is never under the notch. Turning the phone in the middle of a round only draws it in the other shape: the round isn't part of the layout. Two-finger zoom doesn't start on the stage (`touch-action: none`), only around it.
- The debug panel stays under the game in debug builds, so there the page scrolls to reach it. Production has nothing below the game.
- The iPhone card is HTML in the controls' place. Detection lives in `dom/`; the pure view gets a flag. Safari's default layout since iOS 26 puts Share behind "⋯", hence the card's wording.
- The longest information line ("Lv 2  2h 05m") needs about 71 px at 11 px; a tile in the narrowest column (288 px) has about 78.

## The installed app's bars
The manifest has no `theme_color`, on purpose. Chrome on Android paints the phone's bars (status bar, navigation bar) of an installed app with it even in dark mode, and a manifest can't give a second color for dark: the app had cream bars around a dark page. Without it, the bar above follows the page's two `theme-color` tags (light and dark), and the one below the phone's theme. The manifest is read when the app is installed: after a change there, installing again shows it at once, otherwise Chrome may take days. `background_color` stays cream: it is only the splash while the app opens.

## One copy plays
Today the first tab keeps the play lock until it closes, even hidden. On Android, someone who installs from Chrome then opens the app would find it blocked by the forgotten Chrome tab.

- **Hidden or closed** (`visibilitychange` hidden, `pagehide`, whichever comes first, once): mark the player away, save, stop the loop and the 30 s interval, release the lock, all in the event itself. A phone may freeze a hidden page before any timer runs, and its lock with it: the first release waited 200 ms before freeing it, and a page frozen in that time blocked every other copy. From then on this copy must not write anything, whatever event follows.
- **Shown** (`visibilitychange` visible, `pageshow` from the back-forward cache; both can fire, only the first counts): take the lock. Once granted, if the save in storage is the last text this copy successfully wrote or loaded, go on from memory and mark the player present. If not, another copy has played: reload the page, without writing, so it starts from the newer save.
- **A save that failed to write** (storage full or blocked) must not look like another copy's: hence "successfully" above. Storage blocked from the start counts as failing every save. After a failed save the page doesn't reload by itself, not even for an update, since memory holds the only good copy; except when the stored save is another copy's, which has played since. An empty store is never another copy's save.
- **The lock doesn't order storage.** Browsers don't promise that a save written by one copy is visible to another the moment the lock changes hands. So a copy that is shown again holds the lock for 200 ms (`SAVE_SETTLE_MS`) before it reads the save, and a copy in view that steps aside keeps it 200 ms (`LOCK_RELEASE_MS`) after saving. A page that was just loaded doesn't wait: loading it took longer. And a playing copy that sees a `storage` event on the save stops at once without writing, then reloads: someone else's newer save has just arrived.
- **Opened or clicked while another copy is in view** (the app's window beside the browser, a split screen): the last one wins. At first it waited for the other to be hidden, with a notice; the user expected the last one opened to play (2026-12-19). It asks for the lock, then sends the others the time it was opened or clicked. The one that plays saves, lets go, shows a notice with a Play here button, and waits behind it. Only the player's actions make a copy the last one (opening, coming back, focus, the button), so two copies can't pass the game back and forth by themselves. The game's own reloads don't count: the page keeps the time of the player's last action in `sessionStorage` across them, and a copy that plays answers an older time with its own. A reload also frees the lock for a moment, so a copy that only waits its turn leaves it 1.5 s (`RELOAD_GAP_MS`) before it asks for it, since a new page's request can reach the browser after its message, and again before it plays. A message older than a copy's own last claim is ignored: a page asleep in the background gets its old messages when it wakes up.
- **A copy that can't save doesn't step aside:** the other would start from an older save, and memory holds the only good one.
- **Lock held by a copy that doesn't step aside:** wait in the queue, and leave it when hidden. The notice shows after 1.5 s, so that switching doesn't flash it.
- Nothing is lost by not simulating in a hidden tab: the catch-up gives the same result (spec 3.1, tested).
- Without Web Locks (a page on plain HTTP, an old browser, or a browser that refuses them because site data is blocked), copies used one after the other are still protected by the comparison. Two visible at once are not, as today, and the `storage` event is ignored there (they would reload each other for ever).
- The debug clock keeps its offset in storage beside the save. A copy that reloads picks up both.

## Offline copy and updates
A service worker at `/sw.js`, never renamed, written by the build with the list of the game's files and a version made from their contents. Its logic is a module tested with fakes; the build step only fills in the list.

- **Install:** download every file afresh into a new cache named after the version. All of them, or the install fails and the old version goes on.
- **Serve:** the page and the listed files from its cache. Everything else (link preview image, gallery, Netlify's own paths) goes to the internet.
- **Activate:** delete the older caches of the game, and only those.
- **A finished download waits.** The page tells it to take over, only at the two moments of spec 9.7: when the page opens, before the save is read; and when it is shown again, before the player is marked present. Then the page reloads once that worker says it is `activated` (not on `controllerchange`, which never fires on a first visit). If that doesn't happen within 3 s, the game goes on with the version it has, and a late takeover waits for the next return: never a reload in the middle of play.
- **Another copy switched meanwhile:** a page shown again whose worker was replaced since it loaded reloads too, so old code never runs against a newer save. The same rule covers a first visit: its page came from the internet, not from the worker, so browsers let the next version take over without waiting, and the page moves to it on the next return.
- **Looking for a version:** `registration.update()` on open and on each return, with the HTTP cache bypassed for `/sw.js`.
- **Reload on the newer-save notice:** looks for a version, waits for its download (the button is disabled meanwhile), switches, reloads. Offline, or with nothing newer, it reloads only.
- **The worker runs** in production, branch deploys and deploy previews. Never in `npm run dev`.

### With the two notices and with leaving (spec 4.5)
| Situation | What happens |
|---|---|
| A new version is ready when the player comes back | The copy already marked the player away and saved when it was hidden. It reloads before marking them present; the new page catches up as away, as on any opening |
| The same, with a minigame the player left less than 3 min ago (5.1) | It goes on with the old version (`midGame`): a reload would lose it. It switches at the next return |
| The save is newer than this copy's code | Only possible if another copy updated first. A hidden copy notices on return and reloads. One waiting behind the notice gets the lock, finds a newer save, and shows the newer-save notice, whose button now fetches the new version |
| Production is rolled back, to a build that has a worker | The worker installs the older files like any new version. A newer save then shows the notice until the newer version is published again, as before |
| Production is rolled back to a build from before this milestone | `/sw.js` is missing there, and browsers then keep the old worker: players would stay on the version being withdrawn. Never do it directly: publish the off switch instead |
| A farewell, a hatching or a cake is waiting | It hasn't started (the player isn't present yet), so it plays in the new version |

### Off switch
A build with `SW_OFF=1` writes a replacement `/sw.js` that takes over at once, deletes the game's caches and unregisters itself; the page of that build doesn't register a worker. To publish it: set `SW_OFF = "1"` under `[build.environment]` in `netlify.toml`, through a pull request. It works even if our page code is broken, because the browser itself looks for a new `/sw.js` when the page is opened. `localStorage` is never touched. Remove the line to bring offline play back.

### Netlify's badge
Netlify can add a "Powered by Netlify" script to every page it serves, so the offline copy would contain it too. The user can turn it off in Netlify: Project configuration, General, Powered by Netlify badge.

## Checks
- **Tests:** the scale and the place of the controls for the windows above; the tiles' view; taking and letting go of the lock, with no write after letting go, a failed save, and a late save from another copy; the worker's install, serve, activate and half-finished download; the switch and its 3 s limit; the off switch.
- **`check-build.mjs`:** the manifest, the icons and `/sw.js` are in every build, every file in the worker's list exists, and nothing the page needs is missing from it.
- **On a real phone** (the user): notch and home bar, double tap, pull down, long press, turning the phone, installing, plane mode, an update arriving, the iPhone card's wording.
  - Layout only: `npm run dev -- --host`, then open the "Network" address on the same Wi-Fi.
  - Installing, offline and updates need HTTPS: the Netlify preview of the pushed branch. It is a separate site, so it has its own pet.

## Left to the builder
File names, the split into modules, how the build writes `/sw.js`, exact paddings and gaps, the drawing of the × and of the U-turn arrow (12×12, from the agreed mockup), and the app's theme color in light and dark.

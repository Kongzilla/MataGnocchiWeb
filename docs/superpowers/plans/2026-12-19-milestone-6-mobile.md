# Milestone 6: Mobile and PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** MataGnocchi plays well on phones, installs as an app, works offline and updates itself silently.

**Architecture:** A pure function computes the page layout and the in-between scale; the DOM glue applies it. One state machine decides which copy of the game plays (lock, hide, show). A small service worker, written by the build, keeps the offline copy; the page switches to a new version only when opened or shown again.

**Tech Stack:** TypeScript (strict), Vite 8, Vitest, Biome, Web Locks, Service Worker. No new packages.

**Spec:** `docs/spec/` sections 3.1, 7.1, 9.0 to 9.3, 9.6, 9.7, and the design notes `docs/mobile-app.md`. Read both before starting.

## Global Constraints

- No new dependency, runtime or development.
- `src/sim/` and the save format don't change (`SAVE_VERSION` stays 23).
- In `src/ui/`, only `dom/` touches the DOM; pure modules never import `dom/`, `render/canvas` or `src/app/`. `tests/ui/purity.test.ts` must stay green.
- UI numbers live in `src/ui/constants.ts`.
- Phones from 320 px wide, iPhone and Android, upright and sideways.
- App name "MataGnocchi", `display: standalone`, icon background `#c8423a`, page background `#f4efe1`.
- Nothing may write the save after a copy has let go of the lock.
- Never `npm ci`. Never commit by hand: at each commit step, **stop and ask the user to run `/commit`** with the suggested message. Never push without being asked.
- Every commit passes `npm run typecheck`, `npm test`, `npm run lint`; Tasks 4, 6 and 7 also `npm run build`.
- Each task updates the lines of `docs/ui.md` and `docs/layout.md` that it makes wrong.

## Review Focus

1. The app switcher or a notification hides the page for a blink (under 200 ms): the game goes on, with one loop and one lock. (Task 5)
2. The page is hidden while the game is still starting: it lets go as soon as it has started, and plays when shown. (Task 5)
3. Storage is blocked or full: the game plays from memory and never reloads by itself. (Task 5)
4. Service workers are missing or refuse to register (plain HTTP on the Wi-Fi, private mode): the game starts at once, as today. (Task 7)
5. A cooldown ends while the player has scrolled the menu: the list keeps its position. (Task 3)

## Browser checks

There is no DOM test library, so steps marked **browser** drive the installed Edge, headless, from scripts kept in the scratchpad (never in the repo): a fresh `--user-data-dir` per run, and the DevTools protocol (Node's built-in `WebSocket`) to set the window size and pixel ratio with `Emulation.setDeviceMetricsOverride`, go offline and read the page. Look at each screenshot. Stop only the processes started by the script.

---

### Task 1: Layout calculation and in-between scales

**Files:**
- Create: `src/ui/layout.ts`
- Modify: `src/ui/constants.ts`, `src/render/canvas.ts`
- Test: `tests/ui/layout.test.ts`

**Interfaces:**
- Produces:
  - `interface PageLayout { beside: boolean; scale: number; sideBorders: boolean; compactStats: boolean }`
  - `pageLayout(width: number, height: number, dpr: number): PageLayout`, from the window without its safe areas, in CSS pixels. `scale` is CSS pixels per logical pixel; `scale * dpr` is always whole.
  - `PixelScreen.setScale(scale: number, dpr = 1): void`. `PixelScreen.scale` stays the whole number of canvas pixels per logical pixel.
  - Constants: `PAGE_PADDING = 8`, `PAGE_GAP = 10`, `SCREEN_BORDER = 4`, `BUTTON_ROW = 51` (48 and its 3 px shadow), `PANEL_CHROME = 22`, `PANEL_GAP = 8`, `TILE_HEIGHT = 76`, `TILE_GAP = 6`, `COLUMN_MIN = 288`, `COLUMN_MAX = 360`, `SMALL_SCREEN_SCALE = 1.5`, `STATS_HEIGHT = 440`. `WIDE_LAYOUT_MIN_WIDTH` stays 760. `CONTROLS_WIDTH_PX`, `SCREEN_CHROME_PX` and `NARROW_SCREEN_HEIGHT_SHARE` go away in Task 2.

- [ ] **Step 1: Write the failing test**

```ts
// [window w, h, dpr, beside, screen width with its borders]
const CASES = [
  [320, 460, 2, false, 168], [320, 548, 2, false, 248], [360, 560, 3, false, 275],
  [360, 700, 3, false, 328], [375, 553, 2, false, 248], [375, 647, 2, false, 328],
  [390, 664, 3, false, 328], [390, 763, 3, false, 381], [412, 830, 2.625, false, 374],
  [430, 850, 3, false, 427], [568, 320, 2, true, 248], [667, 375, 2, true, 328],
  [780, 360, 3, true, 381], [1280, 900, 1, true, 808],
] as const;
it.each(CASES)('%i×%i at %f', (w, h, dpr, beside, screen) => {
  const l = pageLayout(w, h, dpr);
  expect(l.beside).toBe(beside);
  expect(Math.round(160 * l.scale + (l.sideBorders ? 8 : 0))).toBe(screen);
  expect(l.scale * dpr).toBeCloseTo(Math.round(l.scale * dpr), 6);
});
it('never overflows sideways, never under ×1, for every size and ratio', () => {
  for (const dpr of [1, 1.25, 1.5, 2, 2.625, 3, 3.5])
    for (let w = 320; w <= 1000; w += 7)
      for (let h = 300; h <= 1000; h += 13) {
        const l = pageLayout(w, h, dpr);
        expect(l.scale).toBeGreaterThanOrEqual(1);
        expect(160 * l.scale).toBeLessThanOrEqual(w + 1e-6);
      }
});
it('compact stats only where the full rows do not fit', () => {
  expect(pageLayout(390, 763, 3).compactStats).toBe(true);
  expect(pageLayout(1280, 900, 1).compactStats).toBe(false);
});
```

- [ ] **Step 2: Run it:** `npm test -- tests/ui/layout.test.ts`. Expected: FAIL, `src/ui/layout` not found.
- [ ] **Step 3: Implement `pageLayout`.** The tests alone don't determine the choice of scale:

```ts
const step = (scale: number) => Math.floor(scale * dpr + 1e-9) / dpr; // whole display pixels
// beside = width > height || width >= WIDE_LAYOUT_MIN_WIDTH
// room(rows) = 2 * PAGE_PADDING + 2 * PAGE_GAP + BUTTON_ROW + PANEL_CHROME + BUTTON_ROW (title row) + PANEL_GAP
//              + rows * TILE_HEIGHT + (rows - 1) * TILE_GAP + 2 * SCREEN_BORDER
// beside: scale = step(min((width - 2*PAGE_PADDING - PAGE_GAP - COLUMN_MIN - 2*SCREEN_BORDER) / 160,
//                          (height - 2*PAGE_PADDING - 2*SCREEN_BORDER) / 144))
// below:  byWidth = max(step((width - 2*SCREEN_BORDER) / 160), step(width / 160))
//         scale = min(byWidth, step((height - room(2)) / 144))
//         least = ceil(SMALL_SCREEN_SCALE * dpr - 1e-9) / dpr
//         if (scale < least) scale = max(scale, min(least, byWidth, step((height - room(1)) / 144)))
// both:   at least the smallest step that is >= 1
// sideBorders = 160 * scale + 2 * SCREEN_BORDER <= width
// compactStats = the height left for the panel < STATS_HEIGHT
```

- [ ] **Step 4: `PixelScreen.setScale(scale, dpr)`:** the canvas gets `Math.round(scale * dpr)` pixels per logical pixel. When `dpr !== 1`, set `style.width` and `style.height` to `logical size * scale` px, with `box-sizing: content-box` (the page sets `border-box` on everything, which would count the canvas's border); when it is 1, clear them.
- [ ] **Step 5: Run** `npm test && npm run typecheck && npm run lint`. Expected: all pass.
- [ ] **Step 6: Ask for `/commit`:** `feat(ui): compute the page layout and in-between screen scales`

---

### Task 2: The page fills the window

**Files:**
- Modify: `index.html`, `src/ui/dom/app.ts`, `src/ui/constants.ts`
- Docs: `docs/ui.md` (Layout)

**Interfaces:**
- Consumes: `pageLayout`, `PixelScreen.setScale(scale, dpr)`; the `scale` argument that the canvases of `src/ui/dom/icons.ts` already take.
- Produces: the panel's scrolling part is `.panel .scroll`; `#app` has class `beside` (was `wide`).

- [ ] **Step 1: Page CSS.**
  - The viewport meta gets `viewport-fit=cover`.
  - `html`: `overscroll-behavior: none; touch-action: manipulation; -webkit-text-size-adjust: 100%`.
  - `body`: no padding, `user-select: none; -webkit-touch-callout: none`. `#debug` keeps `user-select: text` and gets the 16 px padding.
  - `.game`: `height: 100dvh`; top and bottom padding `calc(8px + env(safe-area-inset-…))`; left and right `env(safe-area-inset-…)`, with 8 px more when beside.
  - `.controls`: a flex column, `min-height: 0`, at most `COLUMN_MAX` wide, 8 px clear of the page's edges.
  - `.panel .scroll`: `overflow-y: auto; min-height: 0; overscroll-behavior: contain`. `.panel` is at least one row of tiles high, so only a window shorter than that scrolls as a whole.
- [ ] **Step 2: `layout()` in `app.ts`:** measure `.game` (`clientWidth` and `clientHeight`, minus the safe areas read from its computed padding), not `window.innerWidth`, which changes with a two-finger zoom on iPhone. Pass `devicePixelRatio`. Run it on `resize` and when a `(resolution: Xdppx)` media query stops matching, then redraw at once. Set `beside` and the side borders.
- [ ] **Step 3: Stats screen:** with `compactStats`, its icons, bars and birthday bar are drawn at `HTML_ICON_SCALE_SMALL = 2`. Add it to `renderControls`' comparison key.
- [ ] **Step 4: Remove** the three old layout constants.
- [ ] **Step 5: Browser:** screenshots at 320×548@2, 360×700@3, 390×763@3, 430×850@3, 667×375@2, 780×360@3, 768×1024@2 and 1280×900@1, with the stats open. Expected: the screen widths of Task 1, nothing cut, and in a production build `document.scrollingElement.scrollHeight` equals the window's height. Then turn 390×763 into 763×390. Expected: the layout switches and the stats stay open.
- [ ] **Step 6: Run** `npm test && npm run typecheck && npm run lint`. Expected: all pass.
- [ ] **Step 7: Ask for `/commit`:** `feat(ui): fit the page to phones, upright and sideways`

---

### Task 3: Tiles and title row in the actions menu

**Files:**
- Modify: `src/render/sprites/icons.ts` (listed wherever `ICON_CHART` is), `src/ui/menu.ts`, `src/ui/dom/app.ts`, `index.html`
- Test: `tests/ui/menu.test.ts`
- Docs: `docs/ui.md` (Menu, Money in a menu title, Job level)

**Interfaces:**
- Produces: sprites `icon.back`, `icon.close`; `type InfoPart = { kind: 'level' | 'price' | 'countdown'; text: string }`; `infoParts(item: MenuItemView): InfoPart[]`.

- [ ] **Step 1: Write the failing tests**

```ts
it('the information line: level, price, countdown, in that order, only those that apply (9.3)', () => {
  const base = { id: 'manualLabor', label: '', icon: '', state: { kind: 'enabled' } } as const;
  const cooling = { kind: 'cooldown', readyAt: 0, countdown: '2h 05m' } as const;
  expect(infoParts({ ...base, level: null, price: null })).toEqual([]);
  expect(infoParts({ ...base, level: 2, price: null, state: cooling })).toEqual([
    { kind: 'level', text: 'Lv 2' },
    { kind: 'countdown', text: '2h 05m' },
  ]);
  expect(infoParts({ ...base, level: null, price: 3, state: cooling })).toEqual([
    { kind: 'price', text: '3' },
    { kind: 'countdown', text: '2h 05m' },
  ]);
});
// and 'icon.back', 'icon.close' join the list of icons that must exist (beside 'icon.chart').
```

- [ ] **Step 2: Run** `npm test -- tests/ui/menu.test.ts`. Expected: FAIL, `infoParts` missing.
- [ ] **Step 3: Sprites**, from the agreed mockup:

```
icon.back                icon.close
....k.......             ............
...kk.......             .kk......kk.
..kkkkkkk...             .kkk....kkk.
.kkkkkkkkk..             ..kkk..kkk..
..kkkkkkkkk.             ...kkkkkk...
...kk...kkk.             ....kkkk....
....k....kk.             ....kkkk....
.........kk.             ...kkkkkk...
........kkk.             ..kkk..kkk..
...kkkkkkk..             .kkk....kkk.
...kkkkkk...             .kk......kk.
............             ............
```

  Black is hard to see on the dark page's buttons: there, recolor `k` to white, as the birthday bar does.
- [ ] **Step 4: Implement `infoParts`,** then the DOM.
  - Title row, outside `.scroll`: Back (items only), icon and name ("Actions" for the categories), the money, Close. Both buttons are 52×48, with `aria-label` "Back" and "Close".
  - Tiles: three per row; the icon at ×3, the name at 11 to 12 px, which may wrap, then the information line, always 14 px high.
  - The old bottom row of buttons and the "⏳" go away. Countdowns are still updated in place.
- [ ] **Step 5: Keep the scroll position:** when the controls are rebuilt with the same panel open (same kind, same category), put `.scroll`'s `scrollTop` back.
- [ ] **Step 6: Browser:** the Food, Activities and Work menus at 320×548@2, 360×700@3, 568×320@2 and 1280×900@1, light and dark, the debug tools setting an adult pet, 12 coins and a running cooldown. Expected: no text cut, "Lv 2 2h 05m" on one line at 568×320. Then scroll Food to the end at 360×560@3 and change the money from the debug panel. Expected: the same scroll position.
- [ ] **Step 7: Run** `npm test && npm run typecheck && npm run lint`. Expected: all pass.
- [ ] **Step 8: Ask for `/commit`:** `feat(ui): show the actions menu as tiles with a title row`

---

### Task 4: App icon and manifest

**Files:**
- Modify: `src/preview/images.ts`, `index.html`, `scripts/check-build.mjs`
- Create: `public/manifest.webmanifest`; by `npm run images`: `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, and a new `public/apple-touch-icon.png`
- Test: `tests/preview/preview.test.ts`

**Interfaces:**
- Produces: `appIconRaster(size: number, safeRadius: number): Raster`, the middle pet at the largest whole scale whose every pixel is within `safeRadius * size` of the center, on `ICONS.appBackground = '#c8423a'`.

- [ ] **Step 1: Write the failing tests**
  - For 180, 192 and 512 with `safeRadius` 0.46, and 512 with 0.4 (the area Android guarantees for a maskable icon): the raster is `size` square, its corner pixel is `[200, 66, 58, 255]`, no pet pixel is farther than the radius, and one scale more would be.
  - The committed files equal what `previewFiles` returns.
  - The manifest parses: `name` and `short_name` "MataGnocchi"; `id`, `start_url` and `scope` "/"; `display` "standalone"; no `orientation`; `background_color` and `theme_color` "#f4efe1"; icons 192 and 512 (`any`) and 512 (`maskable`), each file existing.
  - These replace the old Apple icon test (cream background).
- [ ] **Step 2: Run** `npm test -- tests/preview`. Expected: FAIL, `appIconRaster` missing.
- [ ] **Step 3: Implement,** run `npm run images`, look at the four icons. Expected: `git status` shows no change to `og-image.png` or `favicon.svg`.
- [ ] **Step 4: `index.html`:** the manifest link, `theme-color` for light (`#f4efe1`) and dark (`#1d1c1a`), `apple-mobile-web-app-title`.
- [ ] **Step 5: `check-build.mjs`:** the manifest, its link and its icons are in every build.
- [ ] **Step 6: Run** `npm test`, `npm run lint` and `npm run build`. Expected: all pass, the new lines `ok`.
- [ ] **Step 7: Ask for `/commit`:** `feat(ui): add the app icon and the web app manifest`

---

### Task 5: The copy being looked at plays

**Files:**
- Create: `src/app/playingCopy.ts`; Delete: `src/app/tabLock.ts`
- Modify: `src/main.ts`, `src/app/storage.ts`, `src/ui/dom/app.ts`, `src/ui/constants.ts`
- Test: `tests/app/playing-copy.test.ts` (replaces `tab-lock.test.ts`, keeping its fake lock manager, with `signal` support added)
- Docs: `docs/ui.md` (Saving, One tab at a time, Away)

**Interfaces:**
- Produces:

```ts
export interface RunningGame {
  /** Mark the player away, save, stop the loop and the interval. */
  suspend(): void;
  /** Start the loop again and mark the player present. */
  resume(): void;
  /** Stop for good, without saving. */
  abandon(): void;
  /** The last text this copy wrote or loaded (null: none yet). */
  lastText(): string | null;
  /** The last write failed: memory holds the only good copy. */
  unsaved(): boolean;
}
export interface CopyDeps {
  locks: LockManagerLike | undefined;
  /** Open the save and run it. Null: the newer-save notice is shown instead. */
  start(): Promise<RunningGame | null>;
  /** Just before starting or resuming, holding the lock. True: a reload is coming, do nothing more (Task 7). */
  beforePlay(): Promise<boolean>;
  showWaiting(): void;
  readSave(): string | null;
  reload(): void;
  /** setTimeout, returning its cancel. */
  later(ms: number, run: () => void): () => void;
}
export class PlayingCopy {
  constructor(deps: CopyDeps);
  shown(): void; // also the first time, if the page opens visible
  hidden(closing: boolean): void; // closing: pagehide
  saveChanged(text: string | null): void; // a storage event on the save
}
```

  - `LockManagerLike` moves here, with `signal?: AbortSignal` in its options; `LOCK_RELEASE_MS = 200`.
  - `saveGame(store, s): string | null`: the text written, or null when it failed. `OpenedSave`'s `loaded` gains `text: string`.
  - `AppHandle` becomes `{ start(); suspend(); resume(); stop(); refresh() }`. `app.ts` no longer listens to `visibilitychange`, `pagehide` or `pageshow`: `main.ts` does, and calls `PlayingCopy`.

- [ ] **Step 1: Write the failing tests,** with two copies sharing a fake lock manager, a fake store and a fake `later`. One test each:
  - opened visible: starts once; opened hidden: nothing is started or read until `shown()`
  - `hidden(false)`: suspends at once, and the lock is free only after 200 ms; `hidden(true)`: free at once
  - `hidden(false)` then `hidden(true)`: suspended once, freed once
  - hidden then shown within 200 ms: one `resume`, the lock never freed, no second request
  - `shown()` twice: one lock request
  - A hides, B (waiting) starts from A's save; A shown while B is visible: `showWaiting`; B hides: A reloads, and never resumes
  - A hides and comes back, nobody played: `resume`, no reload
  - A hides, B plays and saves, B hides, A comes back: `reload`, and A writes nothing
  - hidden while `start()` is pending: suspended when it resolves, then plays when shown
  - hidden while waiting for the lock: leaves the queue (the lock freeing up later doesn't start it)
  - `start()` gives null (newer save): the lock is still freed when hidden, and `shown()` calls `start()` again
  - `unsaved()` true and the store unchanged: resumes, no reload, `beforePlay` not called
  - `saveChanged` while playing, with a text that is neither `lastText()` nor the one it started from: `abandon`, then `reload`; with one of those two, while hidden, or without locks: nothing
  - without locks: starts, suspends, resumes and reloads by the same comparison
  - `beforePlay()` true: neither `start` nor `resume` is called
- [ ] **Step 2: Run** `npm test -- tests/app`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `PlayingCopy`.** Leaving the queue uses the lock request's `signal`; its `AbortError` is expected and swallowed. A copy that has shown the waiting notice after having started always reloads once granted, since the notice replaced its page.
- [ ] **Step 4: Wire `main.ts` and `app.ts`.** One gate for every write: the controller's `save` dependency (the debug clock's `persist` included) does nothing once the copy is suspended or abandoned, and opens again in `resume`. `suspend` is `setAway(true)`, `save()`, then the gate closes. Nothing else may call `saveGame`. `beforePlay` resolves to false for now.
- [ ] **Step 5: Notice:** `OTHER_TAB_NOTICE = 'MataGnocchi is open in another tab or window. Close or hide it to play here.'`
- [ ] **Step 6: Browser,** on a production build under `vite preview`: two tabs of one profile, switched with `Target.activateTarget` (first check that `document.visibilityState` really changes). Give the pet water in A, go to B. Expected: B plays, with the water's effect and no notice. Back to A. Expected: it has reloaded with B's state. Then two windows side by side. Expected: the second shows the notice, and plays once the first closes.
- [ ] **Step 7: Run** `npm test && npm run typecheck && npm run lint`. Expected: all pass.
- [ ] **Step 8: Ask for `/commit`:** `feat(app): let the visible copy of the game play`

---

### Task 6: Offline copy and off switch

**Files:**
- Create: `src/sw/worker.ts` (pure), `src/sw/main.ts`, `src/sw/off.ts`, `src/app/constants.ts`, `scripts/make-sw.mjs`, `scripts/sw-files.mjs`
- Modify: `package.json` (`build`: typecheck, `vite build`, `make-sw.mjs`, `check-build.mjs`), `vite.config.ts`, `src/main.ts`, `scripts/check-build.mjs`, `.github/workflows/ci.yml`, `tests/ui/purity.test.ts`
- Test: `tests/sw/worker.test.ts`, `tests/scripts/sw-files.test.ts`

**Interfaces:**
- Produces:
  - `interface Offline { version: string; files: readonly string[] }`, `CACHE_PREFIX = 'matagnocchi-'`
  - `install(caches, fetchFile, o: Offline): Promise<void>`, `activate(caches, o: Offline): Promise<void>`, `removeOfflineCopy(caches): Promise<void>`
  - `cachedFile(request: { url: string; method: string; mode: string }, origin: string, files: readonly string[]): string | null`
  - `offlineFiles(distFiles: string[]): string[]` in `scripts/sw-files.mjs`
  - `SWITCH_MESSAGE = 'matagnocchi.switch'` in `src/app/constants.ts`: makes a waiting worker call `skipWaiting()`
  - `__SW_OFF__: boolean`, a `define` of `vite.config.ts` from `SW_OFF === '1'`

- [ ] **Step 1: Write the failing tests**
  - `install` stores every file under `matagnocchi-<version>`, each fetched with `{ cache: 'reload' }`; one 404 or one network error: it rejects and leaves no cache of that version behind
  - `activate` deletes the other `matagnocchi-*` caches, never a cache with another name
  - `removeOfflineCopy` deletes every `matagnocchi-*` cache and nothing else
  - `cachedFile`: `/`, `/?x=1` and `/index.html` as navigations give `'/'`; a listed asset gives itself; `POST`, another origin, `/og-image.png`, `/gallery.html` and `/.netlify/scripts/hud` give null
  - `offlineFiles(['index.html', 'gallery.html', 'og-image.png', 'sw.js', 'assets\\main-a.js', 'favicon.svg', 'manifest.webmanifest'])` gives `['/', '/assets/main-a.js', '/favicon.svg', '/manifest.webmanifest']`
  - purity: no module outside `src/sw/` imports from it
- [ ] **Step 2: Run** `npm test -- tests/sw tests/scripts`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement the worker.** `main.ts` is only events: `install`, `activate`, `fetch` (the cached file, or the internet when the cache misses), `message`. It never calls `skipWaiting()` by itself. `off.ts`: `skipWaiting()` on install; on activate, `removeOfflineCopy`, then `registration.unregister()`.
- [ ] **Step 4: `make-sw.mjs`:** bundles `main.ts` (`off.ts` when `SW_OFF=1`) with Vite's `build()` into one classic script, `dist/sw.js`, holding the file list and a version: the first 12 hex digits of the SHA-256 of every listed file's path and contents.
- [ ] **Step 5: Register** in `src/main.ts` after the game has started, with `updateViaCache: 'none'`, unless `import.meta.env.DEV` or `__SW_OFF__`. A failure is ignored.
- [ ] **Step 6: `check-build.mjs`:** `sw.js` exists; every file in its list exists; every script, icon and manifest that `index.html` links to is in the list; with `SW_OFF=1`, `sw.js` has no list. CI: a third build, "off switch", with `SW_OFF: '1'`.
- [ ] **Step 7: Browser:** production build, open, wait for the worker, go offline, reload. Expected: the game opens and an action starts. Build again with `SW_OFF=1`, same profile, open the page twice. Expected: no registration, no `matagnocchi-*` cache, the same pet.
- [ ] **Step 8: Run** `npm test`, `npm run lint`, then `npm run build` plain, with `VITE_GALLERY=1` and with `SW_OFF=1`. Expected: all pass.
- [ ] **Step 9: Ask for `/commit`:** `feat(app): play offline from a copy kept by a service worker`

---

### Task 7: Silent updates

**Files:**
- Create: `src/app/updates.ts`
- Modify: `src/main.ts`, `src/ui/dom/notice.ts`, `src/ui/constants.ts`
- Test: `tests/app/updates.test.ts`
- Docs: `docs/ui.md` (A save that can't be loaded)

**Interfaces:**
- Consumes: `CopyDeps.beforePlay`, `SWITCH_MESSAGE`.
- Produces:

```ts
export interface UpdateDeps {
  /** The existing registration, without using the internet. Undefined: none, or no service workers. */
  current(): Promise<RegistrationLike | undefined>;
  register(): Promise<RegistrationLike | undefined>;
  later(ms: number, run: () => void): () => void;
}
export class Updates {
  constructor(deps: UpdateDeps);
  /** Register if needed, then look for a new version. Never throws, never waited for. */
  look(): void;
  /** Switch to a version that is ready. True: the page must reload. */
  switchIfReady(): Promise<boolean>;
  /** For the Reload button: look, wait for the download, switch. Resolves when it is time to reload. */
  getNewest(): Promise<void>;
}
```

  - `RegistrationLike` is the part of `ServiceWorkerRegistration` in use, so tests can pass a fake.
  - `SWITCH_TIMEOUT_MS = 3_000`, `DOWNLOAD_TIMEOUT_MS = 20_000`.
  - `showNotice(root, text, opts: { reload?: () => Promise<void> })`: once clicked, the button is disabled and reads "Loading…" until it resolves, then the page reloads.

- [ ] **Step 1: Write the failing tests,** with a fake registration. One test each:
  - nothing waiting: false, at once, without calling `update()`
  - a waiting worker: gets `SWITCH_MESSAGE`; true once its state is `activated`
  - not activated within 3 s: false; activated later: nothing happens, and the next `switchIfReady` gives true
  - the active worker is no longer the one seen first (another copy switched): true; on a first visit, the first worker to activate doesn't count
  - no service workers, `current()` or `register()` rejecting: false at once, `look()` doesn't throw
  - `getNewest` resolves in every case, and nothing is ever unregistered or deleted: a new version downloaded and switched to; nothing new; offline (`update()` rejects); a failed download (`redundant`); a download longer than 20 s
- [ ] **Step 2: Run** `npm test -- tests/app/updates.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement,** then wire: `beforePlay` is `switchIfReady`, followed by a reload when true. `look()` runs after every start and every return, replacing Task 6's plain registration. The newer-save notice's button calls `getNewest`.
- [ ] **Step 4: Browser,** on a folder whose build is replaced between steps, the versions told apart by a button's text:
  - open v1, publish v2, hide and show. Expected: still v1. Hide and show again. Expected: v2, the same pet, no notice.
  - publish v3 with one listed file missing. Expected: stays on v2.
  - put a save from version 99 in storage, publish v4. Expected: the notice; Reload gives v4 (and the notice again, as v4 can't read it either). The same offline: the notice stays, and the offline copy is still there.
- [ ] **Step 5: Run** `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Expected: all pass.
- [ ] **Step 6: Ask for `/commit`:** `feat(app): switch to a new version when the player comes back`

---

### Task 8: Install card under the egg on iPhone

**Files:**
- Create: `src/ui/installCard.ts`
- Modify: `src/render/sprites/icons.ts`, `src/ui/view.ts`, `src/ui/controller.ts`, `src/ui/dom/app.ts`, `src/main.ts`, `index.html`
- Test: `tests/ui/install-card.test.ts`
- Docs: `docs/ui.md` (Phases)

**Interfaces:**
- Produces: `needsInstallCard(b: { userAgent: string; maxTouchPoints: number; standalone: boolean }): boolean`; `ControllerDeps.installCard?: boolean`; `ControlsView.installCard: boolean`; sprite `icon.share`.

- [ ] **Step 1: Write the failing tests**
  - true: iPhone Safari, Chrome on iPhone (`CriOS`), an iPad calling itself "Macintosh" with 5 touch points
  - false: the same iPhone with `standalone`; Android Chrome; a Mac with 0 touch points; Windows; an iPhone user agent holding `Instagram`, `FBAN/`, `FBAV/`, `LinkedInApp`, `Snapchat`, `TikTok`, `musical_ly` or `Line/`
  - `controlsView(...).installCard`: true only in the egg phase with the flag, a second generation's egg included
- [ ] **Step 2: Run** `npm test -- tests/ui/install-card.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** The sprite, `u` being the palette's blue:

```
.....uu.....
....uuuu....
...u.uu.u...
.....uu.....
..uu.uu.uu..
..u..uu..u..
..u..uu..u..
..u......u..
..u......u..
..u......u..
..uuuuuuuu..
............
```

  The card's text, exactly: "Want it as an app?" / "1. Tap [icon.share] Share (it may be behind ⋯)" / "2. Add to Home Screen" / "Do it before your pet hatches: it can't move there later."
- [ ] **Step 4: Browser:** an iPhone user agent at 390×664@3 and 320×460@2. Expected: the card under the egg, nothing cut, three taps on the egg still hatch it, and the buttons replace the card.
- [ ] **Step 5: Run** `npm test && npm run typecheck && npm run lint`. Expected: all pass.
- [ ] **Step 6: Ask for `/commit`:** `feat(ui): show iPhone players how to install before the egg hatches`

---

### Task 9: Project docs and the real phone

**Files:**
- Modify: `CLAUDE.md` (Status, Layout, Commands), `README.md` (the milestone line), `docs/history.md`, `docs/layout.md`, `docs/new-features.md` (milestone 6 done)
- Delete: this plan (the spec and `docs/mobile-app.md` hold what lasts)

- [ ] **Step 1: Update the docs.** Expected: `grep -rn "tabLock\|playWhenOnlyTab" docs src tests CLAUDE.md` finds nothing.
- [ ] **Step 2: Ask for `/commit`:** `docs: record milestone 6`
- [ ] **Step 3: Phone, layout only** (possible any time after Task 3): `npm run dev -- --host`, then open the "Network" address on the phone, on the same Wi-Fi. Windows may ask to let Node through the firewall: allow private networks only.
- [ ] **Step 4: Phone, everything else:** it needs HTTPS, so **ask the user whether to push the branch**, then use its Netlify preview. The user checks: notch and home bar, double tap, pull down, long press, two-finger zoom, turning the phone with a menu open, installing (icon, name, no browser bars), plane mode, an update (a second push, then leaving and returning twice), the app and Chrome on Android sharing the pet without the notice, the iPhone card's wording.

## Final checks

- [ ] `npm run build`, `VITE_GALLERY=1 npm run build` and `SW_OFF=1 npm run build`. Expected: all pass.
- [ ] The gallery still draws (its screens use `PixelScreen` with no ratio).
- [ ] `git status` is clean and `git merge-base --is-ancestor origin/main HEAD` succeeds.

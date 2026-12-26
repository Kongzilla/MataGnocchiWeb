import { DebugClock } from './app/clock';
import { randomSeed } from './app/seed';
import { PLAY_LOCK, PlayingCopy } from './app/playingCopy';
import type { RunningGame } from './app/playingCopy';
import { SAVE_KEY, browserStore, closableStore, openSave, readSaveText, saveGame } from './app/storage';
import type { ClosableStore } from './app/storage';
import { Updates } from './app/updates';
import { createGame } from './sim';
import { ASIDE_NOTICE, NEWER_SAVE_NOTICE, OTHER_TAB_NOTICE } from './ui/constants';
import { GameController } from './ui/controller';
import { mountApp } from './ui/dom/app';
import { showNotice } from './ui/dom/notice';
import { needsInstallCard } from './ui/installCard';

// Entry point of the game page. Debug builds (dev, and VITE_GALLERY=1 builds for Netlify
// branch deploys and previews) add the debug clock and the debug panel. Production builds use
// the real clock and never contain the panel: both checks are replaced at build time, so the
// dead branches and the dynamic import disappear (scripts/check-build.mjs verifies it).

/** A build-time switch (vite.config.ts): the build that removes the offline copy registers no worker. */
declare const __SW_OFF__: boolean;

const root = document.getElementById('app')!;

/**
 * Everything this copy of the game reads or writes goes through this store, closed whenever the copy
 * doesn't play (spec 3.1). Made on first use: a copy that waits doesn't touch storage.
 */
let opened: ClosableStore | null = null;
function storage(): ClosableStore {
  opened ??= closableStore(browserStore());
  return opened;
}

/** Open the save and run the game. Only the copy holding the play lock gets here (spec 3.1). */
async function start(): Promise<RunningGame | null> {
  root.replaceChildren();
  const store = storage();
  const save = openSave(store);
  // A save from a newer version (spec 3.1): the game doesn't run, so nothing writes over it.
  if (save.kind === 'newer') {
    showNotice(root, NEWER_SAVE_NOTICE, { reload: () => updates.getNewest() });
    return null;
  }
  const debugClock = import.meta.env.DEV || import.meta.env.VITE_GALLERY === '1' ? new DebugClock(store) : null;
  const clock = debugClock ?? { now: () => Date.now() };
  const loaded = save.kind === 'loaded';
  let lastText = loaded ? save.text : null;
  let unsaved = false;
  const controller = new GameController(loaded ? save.state : createGame(randomSeed(), clock.now()), {
    clock,
    realNow: () => performance.now(),
    wallNow: () => Date.now(),
    installCard: needsInstallCard({
      userAgent: navigator.userAgent,
      maxTouchPoints: navigator.maxTouchPoints,
      standalone: isInstalledApp(),
    }),
    save: (s) => {
      if (!store.open) return;
      const text = saveGame(store, s);
      unsaved = text === null;
      lastText = text ?? lastText;
      debugClock?.persist();
    },
  });
  const app = mountApp(root, controller);

  if (import.meta.env.DEV || import.meta.env.VITE_GALLERY === '1') {
    const { mountDebugPanel } = await import('./ui/dom/debug/panel');
    const debugRoot = document.getElementById('debug');
    if (debugRoot && debugClock)
      mountDebugPanel(debugRoot, { controller, clock: debugClock, store, loaded, refresh: app.refresh });
  }
  app.start();

  return {
    suspend(): void {
      app.suspend();
      store.open = false;
    },
    resume(): void {
      store.open = true;
      app.resume();
    },
    abandon(): void {
      store.open = false;
      app.stop();
    },
    lastText: () => lastText,
    unsaved: () => unsaved,
    midGame: () => controller.minigameGoesOn(),
  };
}

/** Opened from the home screen. `navigator.standalone` is Apple's own way to say it. */
function isInstalledApp(): boolean {
  const { standalone } = navigator as Navigator & { standalone?: boolean };
  return standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}

/** setTimeout, returning its cancel. */
function later(ms: number, run: () => void): () => void {
  const timer = setTimeout(run, ms);
  return () => clearTimeout(timer);
}

/**
 * The offline copy and its new versions (spec 9.7). Without them the game plays as usual: in dev, in the
 * build that removes them, and where there are no service workers (plain HTTP, an old browser).
 */
const noWorkers = import.meta.env.DEV || __SW_OFF__;
// Read inside the functions: where site data is blocked, even naming it can throw.
const updates = new Updates({
  current: async () => (noWorkers ? undefined : navigator.serviceWorker?.getRegistration()),
  // `none`: the browser asks the internet for /sw.js each time, never its own HTTP cache.
  register: async () =>
    noWorkers ? undefined : navigator.serviceWorker?.register('/sw.js', { updateViaCache: 'none' }),
  later,
});

/** Between the copies of the game: "I was opened or clicked at this time" (spec 3.1). */
function openChannel(): BroadcastChannel | null {
  try {
    return new BroadcastChannel(PLAY_LOCK);
  } catch {
    // An old browser, or site data blocked: the other copy has to be hidden or closed.
    return null;
  }
}
const channel = openChannel();

/** Kept in this tab across the game's own reloads: when the player last opened or clicked it (spec 3.1). */
const CLAIM_KEY = 'matagnocchi.claim';
/** Read once: a reload asked by the player counts as opening the game. */
function takeReloadClaim(): number | null {
  try {
    const at = sessionStorage.getItem(CLAIM_KEY);
    sessionStorage.removeItem(CLAIM_KEY);
    return at === null ? null : Number(at);
  } catch {
    return null;
  }
}
function reload(claimedAt: number): void {
  try {
    if (Number.isFinite(claimedAt)) sessionStorage.setItem(CLAIM_KEY, String(claimedAt));
  } catch {
    // Site data blocked: the reload counts as opening the game.
  }
  location.reload();
}

const copy = new PlayingCopy(
  {
    locks: navigator.locks,
    start,
    beforePlay: async () => {
      const switched = await updates.switchIfReady();
      if (!switched) updates.look();
      return switched;
    },
    showWaiting: (steppedAside) => {
      document.getElementById('debug')?.replaceChildren();
      if (steppedAside) showNotice(root, ASIDE_NOTICE, { playHere: () => copy.focused() });
      else showNotice(root, OTHER_TAB_NOTICE);
    },
    claim: (at) => channel?.postMessage(at),
    now: () => Date.now(),
    readSave: () => readSaveText(storage()),
    reload,
    later,
  },
  takeReloadClaim(),
);

const isVisible = () => document.visibilityState === 'visible';
document.addEventListener('visibilitychange', () => (isVisible() ? copy.shown() : copy.hidden()));
window.addEventListener('focus', () => copy.focused());
window.addEventListener('pagehide', () => copy.hidden());
// Back from the back-forward cache: the page was left, not closed.
window.addEventListener('pageshow', (e) => {
  if (e.persisted && isVisible()) copy.shown();
});
channel?.addEventListener('message', (e: MessageEvent<unknown>) => {
  if (typeof e.data === 'number') copy.claimedElsewhere(e.data);
});
window.addEventListener('storage', (e) => {
  if (e.key === SAVE_KEY) copy.saveChanged(e.newValue);
});
// A page opened in a background tab starts when it is first shown.
if (isVisible()) copy.shown(true);

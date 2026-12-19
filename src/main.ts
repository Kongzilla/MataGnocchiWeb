import { DebugClock } from './app/clock';
import { randomSeed } from './app/seed';
import { PlayingCopy } from './app/playingCopy';
import type { RunningGame } from './app/playingCopy';
import { SAVE_KEY, browserStore, closableStore, openSave, readSaveText, saveGame } from './app/storage';
import type { ClosableStore } from './app/storage';
import { createGame } from './sim';
import { NEWER_SAVE_NOTICE, OTHER_TAB_NOTICE } from './ui/constants';
import { GameController } from './ui/controller';
import { mountApp } from './ui/dom/app';
import { showNotice } from './ui/dom/notice';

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
    showNotice(root, NEWER_SAVE_NOTICE, { reload: true });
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
  void keepOffline();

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
  };
}

/** Keep a copy of the game to play without internet (spec 9.7). Without it, the game plays as usual. */
async function keepOffline(): Promise<void> {
  if (import.meta.env.DEV || __SW_OFF__) return;
  try {
    // `none`: the browser asks the internet for /sw.js each time, never its own HTTP cache.
    await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
  } catch {
    // No service workers (plain HTTP, an old browser) or refused (private mode).
  }
}

const copy = new PlayingCopy({
  locks: navigator.locks,
  start,
  beforePlay: async () => false,
  showWaiting: () => {
    document.getElementById('debug')?.replaceChildren();
    showNotice(root, OTHER_TAB_NOTICE);
  },
  readSave: () => readSaveText(storage()),
  reload: () => location.reload(),
  later: (ms, run) => {
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  },
});

const isVisible = () => document.visibilityState === 'visible';
document.addEventListener('visibilitychange', () => (isVisible() ? copy.shown() : copy.hidden(false)));
window.addEventListener('pagehide', () => copy.hidden(true));
// Back from the back-forward cache: the page was left, not closed.
window.addEventListener('pageshow', (e) => {
  if (e.persisted && isVisible()) copy.shown();
});
window.addEventListener('storage', (e) => {
  if (e.key === SAVE_KEY) copy.saveChanged(e.newValue);
});
// A page opened in a background tab starts when it is first shown.
if (isVisible()) copy.shown();

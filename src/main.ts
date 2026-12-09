import { DebugClock } from './app/clock';
import { randomSeed } from './app/seed';
import { browserStore, openSave, saveGame } from './app/storage';
import { createGame } from './sim';
import { NEWER_SAVE_NOTICE } from './ui/constants';
import { GameController } from './ui/controller';
import { mountApp } from './ui/dom/app';
import { showNotice } from './ui/dom/notice';

// Entry point of the game page. Debug builds (dev, and VITE_GALLERY=1 builds for Netlify
// branch deploys and previews) add the debug clock and the debug panel. Production builds use
// the real clock and never contain the panel: both checks are replaced at build time, so the
// dead branches and the dynamic import disappear (scripts/check-build.mjs verifies it).

const root = document.getElementById('app')!;
const store = browserStore();
const opened = openSave(store);

async function start(): Promise<void> {
  // A save from a newer version (spec 3.1): the game doesn't run, so nothing writes over it.
  if (opened.kind === 'newer') {
    showNotice(root, NEWER_SAVE_NOTICE, { reload: true });
    return;
  }
  const debugClock = import.meta.env.DEV || import.meta.env.VITE_GALLERY === '1' ? new DebugClock(store) : null;
  const clock = debugClock ?? { now: () => Date.now() };
  const loaded = opened.kind === 'loaded';
  const controller = new GameController(loaded ? opened.state : createGame(randomSeed(), clock.now()), {
    clock,
    realNow: () => performance.now(),
    wallNow: () => Date.now(),
    save: (s) => {
      saveGame(store, s);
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
}
void start();

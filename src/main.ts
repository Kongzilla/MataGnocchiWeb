import { DebugClock } from './app/clock';
import { randomSeed } from './app/seed';
import { browserStore, loadGame, saveGame } from './app/storage';
import { createGame } from './sim';
import { GameController } from './ui/controller';
import { mountApp } from './ui/dom/app';

// Entry point of the game page. Debug builds (dev, and VITE_GALLERY=1 builds for Netlify
// branch deploys and previews) add the debug clock and the debug panel. Production builds use
// the real clock and never contain the panel: both checks are replaced at build time, so the
// dead branches and the dynamic import disappear (scripts/check-build.mjs verifies it).

const store = browserStore();
const debugClock = import.meta.env.DEV || import.meta.env.VITE_GALLERY === '1' ? new DebugClock(store) : null;
const clock = debugClock ?? { now: () => Date.now() };

const loaded = loadGame(store);
const controller = new GameController(loaded ?? createGame(randomSeed(), clock.now()), {
  clock,
  realNow: () => performance.now(),
  wallNow: () => Date.now(),
  save: (s) => {
    saveGame(store, s);
    debugClock?.persist();
  },
});

const app = mountApp(document.getElementById('app')!, controller);

async function start(): Promise<void> {
  if (import.meta.env.DEV || import.meta.env.VITE_GALLERY === '1') {
    const { mountDebugPanel } = await import('./ui/dom/debug/panel');
    const root = document.getElementById('debug');
    if (root && debugClock)
      mountDebugPanel(root, { controller, clock: debugClock, store, loaded: loaded !== null, refresh: app.refresh });
  }
  app.start();
}
void start();

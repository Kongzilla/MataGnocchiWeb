import { scope } from './scope';
import { removeOfflineCopy } from './worker';

// The off switch (spec 9.7): a build with SW_OFF=1 serves this as /sw.js instead of main.ts. It takes
// over at once, deletes the offline copy and removes itself, so the game loads from the internet
// again. The pet (localStorage) is never touched. How to publish it: docs/mobile-app.md.

scope.addEventListener('install', () => void scope.skipWaiting());

scope.addEventListener('activate', (e) =>
  e.waitUntil(removeOfflineCopy(caches).then(() => scope.registration.unregister())),
);

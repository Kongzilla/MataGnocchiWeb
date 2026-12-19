import { SWITCH_MESSAGE } from '../app/constants';
import { scope } from './scope';
import { activate, cachedFile, install, serve } from './worker';
import type { Offline } from './worker';

// The service worker (spec 9.7): only its events, what they do is in worker.ts. scripts/make-sw.mjs
// bundles it into dist/sw.js after each build, with the list of the game's files.

declare const __OFFLINE__: Offline;
const offline = __OFFLINE__;

scope.addEventListener('install', (e) => {
  const fetchFile = async (path: string, options: { cache: 'reload' }) => {
    const response = await fetch(path, options);
    return { ok: response.ok, redirected: response.redirected, response };
  };
  e.waitUntil(install(caches, fetchFile, offline));
});

scope.addEventListener('activate', (e) => e.waitUntil(activate(caches, offline)));

scope.addEventListener('fetch', (e) => {
  const file = cachedFile(e.request, scope.location.origin, offline.files);
  if (file !== null) e.respondWith(serve(caches, offline, file, () => fetch(e.request)));
});

// A finished download waits until the page says so: never in the middle of play.
scope.addEventListener('message', (e) => {
  if (e.data === SWITCH_MESSAGE) void scope.skipWaiting();
});

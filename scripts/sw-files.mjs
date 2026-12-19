// What the offline copy of the game holds (spec 9.7), shared by make-sw.mjs and check-build.mjs.
import { createContext, runInContext } from 'node:vm';

/** Not needed to play: their requests go to the internet. The gallery is development only. */
const LEFT_OUT = /^(og-image\.png|sw\.js|gallery\.html|assets\/gallery-.*)$/;

/** The served paths to keep offline, from the files of dist (relative, either kind of slash). */
export function offlineFiles(distFiles) {
  return distFiles
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => !LEFT_OUT.test(f))
    .map((f) => (f === 'index.html' ? '/' : `/${f}`))
    .sort();
}

/** The file of dist behind a served path. */
export function distFile(path) {
  return path === '/' ? 'index.html' : path.slice(1);
}

/**
 * Runs a built worker's install against stand-ins for the browser: the files it downloads, and
 * whether it takes over at once (only the off switch does).
 */
export async function tryWorker(code) {
  const files = [];
  const work = [];
  const listeners = {};
  let takesOver = false;
  const cache = { put: async () => {}, match: async () => undefined };
  const scope = {
    addEventListener: (type, run) => {
      listeners[type] = run;
    },
    skipWaiting: async () => {
      takesOver = true;
    },
    location: { origin: 'https://example.com' },
    registration: { unregister: async () => true },
    caches: { has: async () => false, keys: async () => [], delete: async () => true, open: async () => cache },
    fetch: async (path) => {
      files.push(path);
      return { ok: true, redirected: false };
    },
    URL,
  };
  scope.self = scope;
  runInContext(code, createContext(scope));
  listeners.install?.({ waitUntil: (p) => work.push(p) });
  await Promise.all(work);
  return { files, takesOver };
}

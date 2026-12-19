// The offline copy of the game (spec 9.7): what the service worker does, without its events, so the
// tests can run it with fakes. main.ts wires it up. Why it is built this way: docs/mobile-app.md.

/** One version of the game: a name made from its contents, and the paths it is served at. */
export interface Offline {
  version: string;
  files: readonly string[];
}

/** Each version has its own cache, "matagnocchi-<version>". */
export const CACHE_PREFIX = 'matagnocchi-';

/** The part of CacheStorage in use. `R` is a Response (a string in the tests). */
export interface CachesLike<R> {
  has(name: string): Promise<boolean>;
  keys(): Promise<string[]>;
  delete(name: string): Promise<boolean>;
  open(
    name: string,
  ): Promise<{ put(path: string, response: R): Promise<void>; match(path: string): Promise<R | undefined> }>;
}

/** A downloaded file, and what tells whether it can be kept. */
export interface Download<R> {
  ok: boolean;
  redirected: boolean;
  response: R;
}

const cacheName = (o: Offline) => CACHE_PREFIX + o.version;

/**
 * Download every file afresh (the browser's HTTP cache could mix two versions) into the version's
 * cache. All of them, or it fails: the browser then drops this worker, and the old version goes on.
 */
export async function install<R>(
  caches: CachesLike<R>,
  fetchFile: (path: string, options: { cache: 'reload' }) => Promise<Download<R>>,
  o: Offline,
): Promise<void> {
  const downloads = await Promise.all(
    o.files.map(async (path) => {
      const { ok, redirected, response } = await fetchFile(path, { cache: 'reload' });
      // A browser refuses a redirected answer for a page: the game wouldn't open.
      if (!ok || redirected) throw new Error(`Can't keep ${path}`);
      return { path, response };
    }),
  );
  // The same version may be in use already, when only the worker's own code changed.
  const inUse = await caches.has(cacheName(o));
  try {
    const cache = await caches.open(cacheName(o));
    for (const { path, response } of downloads) await cache.put(path, response);
  } catch (err) {
    if (!inUse) await caches.delete(cacheName(o));
    throw err;
  }
}

async function deleteVersions<R>(caches: CachesLike<R>, except: string | null): Promise<void> {
  const names = (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX) && name !== except);
  await Promise.all(names.map((name) => caches.delete(name)));
}

/** This version has taken over: delete the older ones. */
export function activate<R>(caches: CachesLike<R>, o: Offline): Promise<void> {
  return deleteVersions(caches, cacheName(o));
}

/** The off switch: delete every version. */
export function removeOfflineCopy<R>(caches: CachesLike<R>): Promise<void> {
  return deleteVersions(caches, null);
}

/** The listed file that answers this request, or null: it goes to the internet. */
export function cachedFile(
  request: { url: string; method: string; mode: string },
  origin: string,
  files: readonly string[],
): string | null {
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== origin) return null;
  if (request.mode === 'navigate' && url.pathname === '/index.html') return '/';
  return files.includes(url.pathname) ? url.pathname : null;
}

/** A listed file from this version's cache, or from the internet when the cache can't give it. */
export async function serve<R>(
  caches: CachesLike<R>,
  o: Offline,
  file: string,
  internet: () => Promise<R>,
): Promise<R> {
  let copy: R | undefined;
  try {
    copy = await (await caches.open(cacheName(o))).match(file);
  } catch {
    // Storage erased or blocked by the browser.
  }
  return copy ?? internet();
}

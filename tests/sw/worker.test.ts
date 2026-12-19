import { describe, expect, it } from 'vitest';
import { CACHE_PREFIX, activate, cachedFile, install, removeOfflineCopy, serve } from '../../src/sw/worker';
import type { CachesLike } from '../../src/sw/worker';

/** A CacheStorage in memory: cache name → path → body. `failPut`: storage is full. */
function fakeCaches(initial: Record<string, Record<string, string>> = {}, { failPut = false } = {}) {
  const all = new Map(Object.entries(initial).map(([name, files]) => [name, new Map(Object.entries(files))]));
  const caches: CachesLike<string> = {
    has: async (name) => all.has(name),
    keys: async () => [...all.keys()],
    delete: async (name) => all.delete(name),
    open: async (name) => {
      const files = all.get(name) ?? new Map<string, string>();
      all.set(name, files);
      return {
        put: async (path, response) => {
          if (failPut) throw new Error('quota');
          files.set(path, response);
        },
        match: async (path) => files.get(path),
      };
    },
  };
  return { caches, content: () => Object.fromEntries([...all].map(([n, f]) => [n, Object.fromEntries(f)])) };
}

const offline = { version: 'v2', files: ['/', '/assets/main-a.js'] };
const ok = (body: string) => ({ ok: true, redirected: false, response: body });

describe('installing a version (9.7)', () => {
  it('downloads every file afresh into a cache named after the version', async () => {
    const { caches, content } = fakeCaches({ 'matagnocchi-v1': { '/': 'old' } });
    const asked: [string, unknown][] = [];
    await install(
      caches,
      async (path, options) => {
        asked.push([path, options]);
        return ok(`new ${path}`);
      },
      offline,
    );
    expect(asked).toEqual([
      ['/', { cache: 'reload' }],
      ['/assets/main-a.js', { cache: 'reload' }],
    ]);
    expect(content()).toEqual({
      'matagnocchi-v1': { '/': 'old' },
      'matagnocchi-v2': { '/': 'new /', '/assets/main-a.js': 'new /assets/main-a.js' },
    });
  });

  it.each([
    ['a 404', async () => ({ ok: false, redirected: false, response: 'not found' })],
    // A redirected answer can't be served to a navigation: the game wouldn't open.
    ['a redirect', async () => ({ ok: true, redirected: true, response: 'a login page' })],
    [
      'no internet',
      async () => {
        throw new TypeError('network');
      },
    ],
  ])('%s on one file: fails, and leaves nothing behind', async (_name, failing) => {
    const { caches, content } = fakeCaches({ 'matagnocchi-v1': { '/': 'old' } });
    const fetchFile = async (path: string) => (path === '/' ? ok('new') : failing());
    await expect(install(caches, fetchFile, offline)).rejects.toThrow();
    expect(content()).toEqual({ 'matagnocchi-v1': { '/': 'old' } });
  });

  it('storage full: fails, and leaves nothing behind', async () => {
    const { caches, content } = fakeCaches({}, { failPut: true });
    await expect(install(caches, async () => ok('x'), offline)).rejects.toThrow('quota');
    expect(content()).toEqual({});
  });

  it('the same version again (only the worker changed): a failure keeps the copy in use', async () => {
    const { caches, content } = fakeCaches({ 'matagnocchi-v2': { '/': 'in use' } }, { failPut: true });
    await expect(install(caches, async () => ok('x'), offline)).rejects.toThrow('quota');
    expect(content()).toEqual({ 'matagnocchi-v2': { '/': 'in use' } });
  });
});

describe('the other caches', () => {
  const before = { 'matagnocchi-v1': {}, 'matagnocchi-v2': { '/': 'x' }, 'another-site': {}, matagnocchi: {} };

  it('activating deletes the older versions, and only those', async () => {
    const { caches, content } = fakeCaches(before);
    await activate(caches, offline);
    expect(Object.keys(content())).toEqual(['matagnocchi-v2', 'another-site', 'matagnocchi']);
  });

  it('the off switch deletes every version, and nothing else', async () => {
    const { caches, content } = fakeCaches(before);
    await removeOfflineCopy(caches);
    expect(Object.keys(content())).toEqual(['another-site', 'matagnocchi']);
  });
});

describe('serving', () => {
  const origin = 'https://matagnocchiweb.netlify.app';
  const files = ['/', '/assets/main-a.js', '/favicon.svg'];
  const ask = (url: string, mode = 'no-cors', method = 'GET') =>
    cachedFile({ url: new URL(url, origin).href, method, mode }, origin, files);

  it('the page, whatever its query, and the listed files come from the copy', () => {
    for (const url of ['/', '/?x=1', '/index.html']) expect(ask(url, 'navigate'), url).toBe('/');
    expect(ask('/assets/main-a.js')).toBe('/assets/main-a.js');
    expect(ask('/favicon.svg')).toBe('/favicon.svg');
  });

  it('everything else goes to the internet', () => {
    expect(ask('/', 'navigate', 'POST')).toBeNull();
    expect(ask('https://example.com/assets/main-a.js')).toBeNull();
    expect(ask('/og-image.png')).toBeNull();
    expect(ask('/gallery.html', 'navigate')).toBeNull();
    expect(ask('/.netlify/scripts/hud')).toBeNull();
  });

  it("from this version's cache, or the internet when the browser has erased it", async () => {
    const { caches } = fakeCaches({ 'matagnocchi-v1': { '/': 'old' }, 'matagnocchi-v2': { '/': 'copy' } });
    const internet = async () => 'internet';
    expect(await serve(caches, offline, '/', internet)).toBe('copy');
    expect(await serve(caches, { ...offline, version: 'v3' }, '/', internet)).toBe('internet');
    const broken = { ...caches, open: () => Promise.reject(new Error('blocked')) };
    expect(await serve(broken, offline, '/', internet)).toBe('internet');
  });

  it('the caches are named after the game', () => expect(CACHE_PREFIX).toBe('matagnocchi-'));
});

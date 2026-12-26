import { describe, expect, it } from 'vitest';
import {
  LOCK_RELEASE_MS,
  NOTICE_DELAY_MS,
  PLAY_LOCK,
  PlayingCopy,
  RELOAD_GAP_MS,
  SAVE_SETTLE_MS,
} from '../../src/app/playingCopy';
import type { CopyDeps, LockManagerLike, RunningGame } from '../../src/app/playingCopy';

/**
 * An in-memory Web Locks manager for one lock name: a single holder and a queue, like the browser's
 * exclusive locks. A request leaves the queue when its signal aborts.
 */
function fakeLocks() {
  let held = false;
  const queue: (() => void)[] = [];
  const names: string[] = [];
  const free: number[] = [];

  function release(): void {
    held = false;
    free.push(names.length);
    queue.shift()?.();
  }
  function grant(cb: () => Promise<void>): Promise<unknown> {
    held = true;
    return cb().finally(release);
  }
  const locks: LockManagerLike = {
    request(name, { signal }, cb) {
      names.push(name);
      if (!held) return grant(cb);
      return new Promise((resolve, reject) => {
        const turn = () => resolve(grant(cb));
        queue.push(turn);
        signal?.addEventListener('abort', () => {
          const at = queue.indexOf(turn);
          if (at < 0) return;
          queue.splice(at, 1);
          reject(new DOMException('left the queue', 'AbortError'));
        });
      });
    },
  };
  return {
    locks,
    names,
    get held() {
      return held;
    },
    get queued() {
      return queue.length;
    },
    /** How many times the lock was freed. */
    get freed() {
      return free.length;
    },
  };
}

/** Let the promises run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A browser with one save in storage: the copies opened in it share the lock, the store and the timers. */
function browser({ withLocks = true, refused = false } = {}) {
  const fake = fakeLocks();
  // Site data blocked: the browser has Web Locks, but refuses every request.
  if (refused) fake.locks.request = () => Promise.reject(new DOMException('blocked', 'SecurityError'));
  const store: { text: string | null } = { text: 'saved' };
  let now = 0;
  let timers: { at: number; run: () => void }[] = [];
  /** The pages, to pass on what one tells the others. */
  const pages: { deaf: boolean; playing: PlayingCopy }[] = [];
  let ticks = 0;

  /** A page of the game. `log` is what it did; its saves are "<name>1", "<name>2"... */
  function copy(name: string) {
    const log: string[] = [];
    const page = {
      log,
      /** The last text it wrote or loaded. */
      text: null as string | null,
      /** Writing fails (storage full). */
      full: false,
      unsaved: false,
      midGame: false,
      beforePlay: async () => false,
      /** What `start()` waits for. */
      ready: Promise.resolve(),
      newerSave: false,
      /** Doesn't step aside: a page opened before it could, or a browser without BroadcastChannel. */
      deaf: false,
      save(): void {
        if (page.full) {
          page.unsaved = true;
          return;
        }
        page.unsaved = false;
        saves++;
        page.text = `${name}${saves}`;
        store.text = page.text;
      },
      playing: null as unknown as PlayingCopy,
    };
    let saves = 0;
    const game: RunningGame = {
      suspend: () => {
        log.push('suspend');
        page.save();
      },
      resume: () => {
        log.push('resume');
        page.save();
      },
      abandon: () => log.push('abandon'),
      lastText: () => page.text,
      unsaved: () => page.unsaved,
      midGame: () => page.midGame,
    };
    /** The page is unloaded: the browser frees its lock. */
    let unload = () => {};
    let unloaded = new Promise<void>(() => {});
    /** A new page's first request reaches the browser after its message to the others (seen in Edge). */
    let firstRequest = true;
    const locks: LockManagerLike = {
      async request(lock, options, cb) {
        if (firstRequest) {
          firstRequest = false;
          await settle();
          options.signal?.throwIfAborted();
        }
        return fake.locks.request(lock, options, () => Promise.race([cb(), unloaded]));
      },
    };
    let reloadedWith: number | null = null;
    const deps: CopyDeps = {
      locks: withLocks ? locks : undefined,
      start: async () => {
        await page.ready;
        if (page.newerSave) {
          log.push('newer');
          return null;
        }
        log.push(`start ${store.text}`);
        page.text = store.text;
        page.save();
        return game;
      },
      beforePlay: () => {
        log.push('before');
        return page.beforePlay();
      },
      showWaiting: (steppedAside) => log.push(steppedAside ? 'aside' : 'wait'),
      claim: (at) => {
        for (const other of pages)
          if (other !== page && !other.deaf) queueMicrotask(() => other.playing.claimedElsewhere(at));
      },
      now: () => now + ++ticks / 1000,
      readSave: () => store.text,
      reload: (claimedAt) => {
        log.push('reload');
        reloadedWith = claimedAt;
      },
      later: (ms, run) => {
        const timer = { at: now + ms, run };
        timers.push(timer);
        return () => {
          timers = timers.filter((t) => t !== timer);
        };
      },
    };
    /** Load the page, the first time or again. */
    function load(): void {
      unloaded = new Promise((resolve) => {
        unload = resolve;
      });
      firstRequest = true;
      page.playing = new PlayingCopy(deps, reloadedWith);
      reloadedWith = null;
    }
    load();
    let opened = false;
    pages.push(page);
    return Object.assign(page, {
      /** In view: just opened the first time, else shown again, with time for the last save to arrive. */
      shown: async () => {
        const opening = !opened;
        opened = true;
        page.playing.shown(opening);
        await settle();
        if (!opening) await pass(SAVE_SETTLE_MS);
      },
      /** Hidden or closed. */
      hidden: () => {
        page.playing.hidden();
        return settle();
      },
      /** The reload it asked for begins: the page is gone, and its lock with it. */
      unload: () => {
        unload();
        return settle();
      },
      /** The reload it asked for ends: a new page, in view. */
      loaded: () => {
        load();
        page.playing.shown(true);
        return settle();
      },
      /** Its window is clicked or gets the focus. */
      focused: () => {
        page.playing.focused();
        return settle();
      },
      /** What it did since the last call, without the beforePlay calls. */
      did: () => log.splice(0).filter((l) => l !== 'before'),
    });
  }

  /** Time passes. */
  async function pass(ms: number): Promise<void> {
    now += ms;
    const due = timers.filter((t) => t.at <= now);
    timers = timers.filter((t) => t.at > now);
    for (const t of due) t.run();
    await settle();
  }
  return { fake, store, copy, pass };
}

describe('the copy being looked at plays (3.1)', () => {
  it('opened visible: starts once, holding the lock', async () => {
    const { fake, copy } = browser();
    const a = copy('a');
    await a.shown();
    expect(a.did()).toEqual(['start saved']);
    expect(fake.held).toBe(true);
    expect(fake.names).toEqual([PLAY_LOCK]);
  });

  it('opened hidden: nothing is started or read until it is shown', async () => {
    const { fake, store, copy, pass } = browser();
    const a = copy('a');
    await pass(10_000);
    expect([a.log, fake.names]).toEqual([[], []]);
    store.text = 'newer';
    await a.shown();
    expect(a.did()).toEqual(['start newer']);
  });

  it('hidden then closed: suspended once, freed once', async () => {
    const { fake, copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    a.did();
    await a.hidden();
    await a.hidden();
    expect(fake.held).toBe(false);
    await pass(LOCK_RELEASE_MS);
    expect(a.did()).toEqual(['suspend']);
    expect(fake.freed).toBe(1);
  });

  it('hidden for a blink: goes on from memory', async () => {
    const { fake, copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    a.did();
    await a.hidden();
    await a.shown();
    await pass(10_000);
    expect(a.did()).toEqual(['suspend', 'resume']);
    expect(fake.held).toBe(true);
  });

  it('shown twice (two events for one return): one lock request, one start', async () => {
    const { fake, copy } = browser();
    const a = copy('a');
    await a.shown();
    a.playing.shown();
    await settle();
    expect(a.did()).toEqual(['start saved']);
    expect(fake.names).toHaveLength(1);
  });
});

describe('two copies (3.1)', () => {
  it('one is hidden, the other starts from its save, without a notice', async () => {
    const { store, copy, pass } = browser();
    const a = copy('a');
    const b = copy('b');
    await a.shown();
    await a.hidden();
    const left = store.text;
    await b.shown();
    expect(b.did()).toEqual([`start ${left}`]);
    await pass(10_000);
    expect(b.did()).toEqual([]);
  });

  it("the other is still visible and can't step aside: the notice, then plays once it is closed", async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    const b = copy('b');
    a.deaf = true;
    await a.shown();
    await b.shown();
    await pass(NOTICE_DELAY_MS - 1);
    expect(b.did()).toEqual([]);
    await pass(1);
    expect(b.did()).toEqual(['wait']);
    await a.hidden();
    expect(b.did()).toEqual(['start a2']); // what the first saved as it closed
  });

  it('a copy that showed the notice, then started: goes on from memory like any other', async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    const b = copy('b');
    a.deaf = true;
    await a.shown();
    await b.shown();
    await pass(NOTICE_DELAY_MS);
    await a.hidden();
    expect(b.did()).toEqual(['wait', 'start a2']);
    b.full = true; // a reload would lose what it can't save
    await b.hidden();
    await b.shown();
    expect(b.did()).toEqual(['suspend', 'resume']);
  });

  it('a copy that had started and shows the notice reloads once granted, and never resumes', async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    const b = copy('b');
    b.deaf = true;
    await a.shown();
    await a.hidden();
    await pass(LOCK_RELEASE_MS);
    await b.shown();
    a.did();
    await a.shown();
    await pass(NOTICE_DELAY_MS);
    expect(a.did()).toEqual(['wait']);
    await b.hidden();
    await pass(LOCK_RELEASE_MS);
    expect(a.did()).toEqual(['reload']);
  });

  it('back with nobody else having played: goes on from memory', async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    await a.hidden();
    await pass(10_000);
    a.did();
    await a.shown();
    expect(a.did()).toEqual(['resume']);
  });

  it('back after another copy has played: reloads, writing nothing', async () => {
    const { store, copy, pass } = browser();
    const a = copy('a');
    const b = copy('b');
    await a.shown();
    await a.hidden();
    await pass(LOCK_RELEASE_MS);
    await b.shown();
    await b.hidden();
    await pass(LOCK_RELEASE_MS);
    a.did();
    const left = store.text;
    await a.shown();
    await a.hidden(); // the reload closes the page
    expect(a.did()).toEqual(['reload']);
    expect(store.text).toBe(left);
  });

  it('hidden while waiting: leaves the queue, and plays when shown again', async () => {
    const { fake, copy, pass } = browser();
    const a = copy('a');
    const b = copy('b');
    a.deaf = true;
    await a.shown();
    await b.shown();
    await b.hidden();
    expect(fake.queued).toBe(0);
    await pass(NOTICE_DELAY_MS);
    await a.hidden();
    expect(b.did()).toEqual([]);
    expect(fake.held).toBe(false);
    await b.shown();
    expect(b.did()).toEqual(['start a2']);
  });
});

describe('hidden: lets go at once, since the system may freeze the page before any timer runs (3.1)', () => {
  it('saves, then frees the lock: the copy opened next plays, without a notice', async () => {
    const { fake, store, copy } = browser();
    const a = copy('a');
    const b = copy('b');
    await a.shown();
    a.did();
    await a.hidden(); // no time passes: its timers never run
    expect(a.did()).toEqual(['suspend']);
    expect(fake.held).toBe(false);
    const left = store.text;
    await b.shown();
    expect(b.did()).toEqual([`start ${left}`]);
  });

  it('while it looks for a new version: frees the lock too, and never starts', async () => {
    const { fake, copy } = browser();
    const a = copy('a');
    const b = copy('b');
    let answer = (_reload: boolean) => {};
    a.beforePlay = () =>
      new Promise((resolve) => {
        answer = resolve;
      });
    await a.shown();
    await a.hidden();
    expect(fake.held).toBe(false);
    await b.shown();
    expect(b.did()).toEqual(['start saved']);
    answer(false);
    await settle();
    expect(a.did()).toEqual([]);
  });

  it('hidden and shown again while it looks for a new version: starts once', async () => {
    const { fake, copy } = browser();
    const a = copy('a');
    const answers: ((reload: boolean) => void)[] = [];
    a.beforePlay = () => new Promise((resolve) => answers.push(resolve));
    await a.shown();
    await a.hidden();
    await a.shown();
    for (const answer of answers) answer(false);
    await settle();
    expect(answers).toHaveLength(2);
    expect(a.did()).toEqual(['start saved']);
    expect(fake.held).toBe(true);
  });

  it("back: leaves the other copy's last save time to arrive before it goes on from memory", async () => {
    const { store, copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    await a.hidden();
    a.did();
    a.playing.shown();
    await settle();
    await pass(SAVE_SETTLE_MS - 1);
    expect(a.did()).toEqual([]);
    store.text = 'late';
    await pass(1);
    expect(a.did()).toEqual(['reload']);
  });
});

describe('the last copy opened or clicked plays, even with the others in view (3.1)', () => {
  /** Two visible copies, the second one just opened. */
  async function two() {
    const all = browser();
    const a = all.copy('a');
    const b = all.copy('b');
    await a.shown();
    a.did();
    await b.shown();
    return { ...all, a, b };
  }

  it('opened: the other saves and steps aside at once, then it starts from that save', async () => {
    const { fake, store, a, b, pass } = await two();
    expect(a.did()).toEqual(['suspend', 'aside']);
    expect(b.did()).toEqual([]);
    const left = store.text;
    await pass(LOCK_RELEASE_MS);
    expect(b.did()).toEqual([`start ${left}`]);
    await pass(10_000);
    expect([a.did(), b.did()]).toEqual([[], []]);
    expect([fake.held, fake.queued]).toEqual([true, 1]);
  });

  it('clicking the first one again: it takes the game back', async () => {
    const { a, b, pass } = await two();
    await pass(LOCK_RELEASE_MS);
    a.did();
    b.did();
    await a.focused();
    expect(b.did()).toEqual(['suspend', 'aside']);
    await pass(LOCK_RELEASE_MS);
    expect(a.did()).toEqual(['reload']);
  });

  it('clicking the one that plays, or the one that is about to: nothing more', async () => {
    const { a, b, pass } = await two();
    await b.focused();
    await pass(LOCK_RELEASE_MS);
    a.did();
    b.did();
    await b.focused();
    await pass(10_000);
    expect([a.did(), b.did()]).toEqual([[], []]);
  });

  it('clicked back before the first one has let go: still ends up playing, the only one', async () => {
    const { fake, a, b, pass } = await two();
    a.did();
    await a.focused();
    await pass(LOCK_RELEASE_MS);
    await pass(LOCK_RELEASE_MS);
    expect(a.did()).toEqual(['reload']);
    expect(b.did().at(-1)).toBe('aside');
    expect(fake.held).toBe(true);
  });

  it('the last one closed: the one in view plays again', async () => {
    const { a, b, pass } = await two();
    await pass(LOCK_RELEASE_MS);
    a.did();
    await pass(RELOAD_GAP_MS);
    await b.hidden();
    await pass(RELOAD_GAP_MS);
    expect(a.did()).toEqual(['reload']);
  });

  describe('taking the game back reloads the page, which frees the lock for a moment', () => {
    /** The first copy was clicked again, and its reload has begun. */
    async function reloading() {
      const all = await two();
      const { a, b, pass } = all;
      await pass(LOCK_RELEASE_MS);
      await a.focused();
      await pass(LOCK_RELEASE_MS);
      expect(a.did().at(-1)).toBe('reload');
      b.did();
      await a.unload();
      return all;
    }

    it("the other one doesn't jump in", async () => {
      const { store, a, b, pass } = await reloading();
      await pass(RELOAD_GAP_MS);
      await pass(RELOAD_GAP_MS - 1);
      const left = store.text;
      await a.loaded();
      expect(a.did()).toEqual([`start ${left}`]);
      await pass(10_000);
      expect([a.did(), b.did()]).toEqual([[], []]);
    });

    it('a slow reload: the other one has started to reload too, and still the last clicked plays', async () => {
      const { a, b, pass } = await reloading();
      await pass(RELOAD_GAP_MS);
      await pass(RELOAD_GAP_MS);
      expect(b.did()).toEqual(['reload']);
      await a.loaded();
      await b.unload();
      expect(a.did()).toEqual([expect.stringMatching(/^start/)]);
      await b.loaded();
      expect(b.did()).toEqual(['aside']);
      await pass(10_000);
      expect([a.did(), b.did()]).toEqual([[], []]);
    });

    it('the other one clicked meanwhile: that one plays', async () => {
      const { a, b, pass } = await reloading();
      await b.focused();
      expect(b.did()).toEqual(['reload']);
      await b.unload();
      await b.loaded();
      expect(b.did()).toEqual([expect.stringMatching(/^start/)]);
      await a.loaded();
      expect(a.did()).toEqual(['aside']);
      await pass(10_000);
      expect([a.did(), b.did()]).toEqual([[], []]);
    });
  });

  it('hidden for a blink while another one opened: the one shown last plays, the other one steps aside', async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    const b = copy('b');
    await a.shown();
    a.did();
    await a.hidden();
    await b.shown();
    await a.shown();
    await pass(SAVE_SETTLE_MS);
    expect(b.did()).toEqual([expect.stringMatching(/^start/), 'suspend', 'aside']);
    expect(a.did()).toEqual(['suspend', 'reload']);
  });

  it('stepped aside, then hidden: waits for nothing', async () => {
    const { fake, a, b, pass } = await two();
    await pass(LOCK_RELEASE_MS);
    a.did();
    await a.hidden();
    expect(fake.queued).toBe(0);
    await b.hidden();
    expect([a.did(), fake.held]).toEqual([[], false]);
  });

  it('three copies: the last one goes before the one that waits', async () => {
    const { copy, a, b, pass } = await two();
    await pass(LOCK_RELEASE_MS);
    a.did();
    b.did();
    const c = copy('c');
    await c.shown();
    await pass(LOCK_RELEASE_MS);
    expect(c.did()).toEqual([expect.stringMatching(/^start b/)]);
    expect(b.did()).toEqual(['suspend', 'aside']);
    expect(a.did()).toEqual([]);
  });

  it("a game that can't be saved stays where it is: memory holds the only good copy", async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    const b = copy('b');
    await a.shown();
    a.full = true;
    a.did();
    await b.shown();
    await pass(NOTICE_DELAY_MS);
    expect(a.did()).toEqual(['suspend', 'resume']);
    expect(b.did()).toEqual(['wait']);
  });

  it('opened while the other is still starting: that one steps aside once started', async () => {
    const { store, copy, pass } = browser();
    const a = copy('a');
    const b = copy('b');
    let go = () => {};
    a.ready = new Promise((resolve) => {
      go = resolve;
    });
    await a.shown();
    await b.shown();
    expect(a.did()).toEqual([]);
    go();
    await settle();
    expect(a.did()).toEqual(['start saved', 'suspend', 'aside']);
    const left = store.text;
    await pass(LOCK_RELEASE_MS);
    expect(b.did()).toEqual([`start ${left}`]);
  });

  it('an old message reaching a page that was asleep: ignored', async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    await pass(10_000);
    await a.hidden();
    await pass(LOCK_RELEASE_MS);
    await pass(10_000);
    await a.shown();
    a.did();
    a.playing.claimedElsewhere(5_000);
    expect(a.did()).toEqual([]);
  });
});

describe('hidden while starting (3.1)', () => {
  it('lets go as soon as it has started, and plays when shown', async () => {
    const { fake, copy, pass } = browser();
    const a = copy('a');
    let go = () => {};
    a.ready = new Promise((resolve) => {
      go = resolve;
    });
    await a.shown();
    await a.hidden();
    await pass(10_000);
    expect(a.did()).toEqual([]);
    go();
    await settle();
    expect(a.did()).toEqual(['start saved', 'suspend']);
    await pass(LOCK_RELEASE_MS);
    expect(fake.held).toBe(false);
    await a.shown();
    expect(a.did()).toEqual(['resume']);
  });

  it('a save from a newer version: still frees the lock when hidden, and tries again when shown', async () => {
    const { fake, copy, pass } = browser();
    const a = copy('a');
    a.newerSave = true;
    await a.shown();
    expect(a.did()).toEqual(['newer']);
    await a.hidden();
    await pass(LOCK_RELEASE_MS);
    expect(fake.held).toBe(false);
    a.newerSave = false;
    await a.shown();
    expect(a.did()).toEqual(['start saved']);
  });
});

describe('a save that failed to write (3.1)', () => {
  it('goes on from memory, without a reload or an update', async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    a.full = true;
    await a.hidden();
    await pass(10_000);
    a.log.length = 0;
    await a.shown();
    expect(a.log).toEqual(['resume']); // not even beforePlay
  });

  it('even when no write ever succeeded', async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    a.full = true;
    await a.shown();
    a.text = null; // the old save was unreadable: a new egg, which can't be saved
    await a.hidden();
    await pass(10_000);
    a.did();
    await a.shown();
    expect(a.did()).toEqual(['resume']);
  });

  it('but takes the save of another copy that has played since', async () => {
    const { store, copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    a.full = true;
    await a.hidden();
    await pass(LOCK_RELEASE_MS);
    a.did();
    store.text = 'b7';
    await a.shown();
    expect(a.did()).toEqual(['reload']);
  });

  it('an emptied store is not another copy: goes on from memory', async () => {
    const { store, copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    await a.hidden();
    await pass(LOCK_RELEASE_MS);
    a.did();
    store.text = null;
    await a.shown();
    a.playing.saveChanged(null);
    expect(a.did()).toEqual(['resume']);
  });
});

describe("another copy's save arriving late (3.1)", () => {
  it('while playing: stops without writing, then reloads', async () => {
    const { store, copy } = browser();
    const a = copy('a');
    await a.shown();
    a.did();
    const before = store.text;
    a.playing.saveChanged('b9');
    await a.hidden();
    expect(a.did()).toEqual(['abandon', 'reload']);
    expect(store.text).toBe(before);
  });

  it('its own text, or the one it started from: nothing', async () => {
    const { copy } = browser();
    const a = copy('a');
    await a.shown();
    a.did();
    a.playing.saveChanged(a.text);
    a.playing.saveChanged('saved');
    expect(a.did()).toEqual([]);
  });

  it('while hidden: nothing (the return compares the saves)', async () => {
    const { copy } = browser();
    const a = copy('a');
    await a.shown();
    await a.hidden();
    a.did();
    a.playing.saveChanged('b9');
    expect(a.did()).toEqual([]);
  });

  it('without Web Locks: nothing (two visible copies would reload each other for ever)', async () => {
    const { copy } = browser({ withLocks: false });
    const a = copy('a');
    await a.shown();
    a.did();
    a.playing.saveChanged('b9');
    expect(a.did()).toEqual([]);
  });
});

describe('without Web Locks', () => {
  it('starts, suspends, resumes, and reloads by the same comparison', async () => {
    const { store, copy, pass } = browser({ withLocks: false });
    const a = copy('a');
    await a.shown();
    await a.hidden();
    await pass(10_000);
    await a.shown();
    expect(a.did()).toEqual(['start saved', 'suspend', 'resume']);
    await a.hidden();
    await pass(10_000);
    store.text = 'b3';
    await a.shown();
    expect(a.did()).toEqual(['suspend', 'reload']);
  });

  it('refused by the browser (site data blocked): the same, and never the notice', async () => {
    const { copy, pass } = browser({ refused: true });
    const a = copy('a');
    await a.shown();
    await pass(NOTICE_DELAY_MS);
    expect(a.did()).toEqual(['start saved']);
    a.playing.saveChanged('b9');
    await a.hidden();
    await pass(10_000);
    await a.shown();
    await pass(NOTICE_DELAY_MS);
    expect(a.did()).toEqual(['suspend', 'resume']);
  });
});

describe('before playing (9.7)', () => {
  it('a new version is ready: reloads, does not start', async () => {
    const { copy } = browser();
    const a = copy('a');
    a.beforePlay = async () => true;
    await a.shown();
    await a.hidden(); // the reload closes the page
    expect(a.did()).toEqual(['reload']);
  });

  it('a new version is ready: reloads, does not resume', async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    await a.hidden();
    await pass(10_000);
    a.did();
    a.beforePlay = async () => true;
    await a.shown();
    await a.hidden();
    expect(a.did()).toEqual(['reload']);
  });

  it('a new version waits while a minigame goes on (5.1)', async () => {
    const { copy, pass } = browser();
    const a = copy('a');
    await a.shown();
    await a.hidden();
    await pass(10_000);
    a.did();
    a.beforePlay = async () => true;
    a.midGame = true;
    await a.shown();
    await pass(10_000);
    expect(a.did()).toEqual(['resume']);
    a.midGame = false;
    await a.hidden();
    a.did();
    await a.shown();
    await a.hidden();
    expect(a.did()).toEqual(['reload']);
  });

  it('hidden meanwhile: lets go without starting', async () => {
    const { fake, copy, pass } = browser();
    const a = copy('a');
    let answer = (_reload: boolean) => {};
    a.beforePlay = () =>
      new Promise((resolve) => {
        answer = resolve;
      });
    await a.shown();
    await a.hidden();
    answer(false);
    await settle();
    await pass(LOCK_RELEASE_MS);
    expect(a.did()).toEqual([]);
    expect(fake.held).toBe(false);
    a.beforePlay = async () => false;
    await a.shown();
    expect(a.did()).toEqual(['start saved']);
  });
});

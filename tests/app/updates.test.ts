import { describe, expect, it } from 'vitest';
import { SWITCH_MESSAGE } from '../../src/app/constants';
import { DOWNLOAD_TIMEOUT_MS, SWITCH_TIMEOUT_MS, Updates } from '../../src/app/updates';
import type { RegistrationLike } from '../../src/app/updates';

/** Let the promises run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A service worker: one downloaded version of the game. */
function worker(state: string) {
  const listeners: (() => void)[] = [];
  const it = {
    state,
    messages: [] as unknown[],
    postMessage: (message: unknown) => void it.messages.push(message),
    addEventListener: (_type: 'statechange', run: () => void) => void listeners.push(run),
    become(next: string): void {
      it.state = next;
      for (const run of [...listeners]) run();
    },
  };
  return it;
}
type FakeWorker = ReturnType<typeof worker>;

/** A browser holding one registration, or none, and its timers. */
function browser(workers: { active?: FakeWorker; waiting?: FakeWorker } | null) {
  const calls: string[] = [];
  let timers: { ms: number; run: () => void }[] = [];
  const reg = {
    active: workers?.active ?? null,
    waiting: workers?.waiting ?? null,
    installing: null as FakeWorker | null,
    /** What looking for a version finds: by default, nothing new. */
    find: async (): Promise<void> => {},
    update: () => {
      calls.push('update');
      return reg.find();
    },
  };
  const page = {
    reg,
    calls,
    registered: workers !== null,
    current: async (): Promise<RegistrationLike | undefined> => (page.registered ? reg : undefined),
    register: async (): Promise<RegistrationLike | undefined> => {
      calls.push('register');
      return reg;
    },
    open: () =>
      new Updates({
        current: () => page.current(),
        register: () => page.register(),
        later: (ms, run) => {
          const timer = { ms, run };
          timers.push(timer);
          return () => {
            timers = timers.filter((t) => t !== timer);
          };
        },
      }),
    /** The timers set for this long end. */
    async end(ms: number): Promise<void> {
      const due = timers.filter((t) => t.ms === ms);
      timers = timers.filter((t) => t.ms !== ms);
      for (const t of due) t.run();
      await settle();
    },
    timers: () => timers.length,
    /** The waiting worker takes over. */
    takeOver(): void {
      const next = reg.waiting!;
      reg.active?.become('redundant');
      reg.active = next;
      reg.waiting = null;
      next.become('activating');
      next.become('activated');
    },
    /** A new version starts downloading. */
    download(): FakeWorker {
      const next = worker('installing');
      reg.installing = next;
      return next;
    },
    downloaded(): void {
      const next = reg.installing!;
      reg.installing = null;
      reg.waiting = next;
      next.become('installed');
    },
  };
  return page;
}

/** What a promise gave so far: undefined while it is pending. */
function watch<T>(promise: Promise<T>) {
  const seen: { result?: T; done: boolean } = { done: false };
  void promise.then((result) => Object.assign(seen, { result, done: true }));
  return seen;
}

describe('switching to a version that is ready (9.7)', () => {
  it('nothing waiting: goes on at once, without the internet', async () => {
    const b = browser({ active: worker('activated') });
    expect(await b.open().switchIfReady()).toBe(false);
    expect(b.calls).toEqual([]);
    expect(b.timers()).toBe(0);
  });

  it('a version waiting: told to take over, and the page reloads once it has', async () => {
    const next = worker('installed');
    const b = browser({ active: worker('activated'), waiting: next });
    const ready = watch(b.open().switchIfReady());
    await settle();
    expect(next.messages).toEqual([SWITCH_MESSAGE]);
    next.become('activating');
    await settle();
    expect(ready.done).toBe(false);
    b.takeOver();
    await settle();
    expect(ready.result).toBe(true);
  });

  it('too slow: the game goes on, and the late version waits for the next return', async () => {
    const b = browser({ active: worker('activated'), waiting: worker('installed') });
    const updates = b.open();
    const ready = watch(updates.switchIfReady());
    await settle();
    expect(ready.done).toBe(false);
    await b.end(SWITCH_TIMEOUT_MS);
    expect(ready.result).toBe(false);
    b.takeOver();
    await settle();
    expect(ready.result).toBe(false);
    expect(await updates.switchIfReady()).toBe(true);
  });

  it('a version dropped while it was asked to take over: goes on at once', async () => {
    const next = worker('installed');
    const b = browser({ active: worker('activated'), waiting: next });
    const ready = watch(b.open().switchIfReady());
    await settle();
    b.reg.waiting = null;
    next.become('redundant');
    await settle();
    expect(ready.result).toBe(false);
  });

  it('another copy switched since this page was opened: reloads', async () => {
    const b = browser({ active: worker('activated'), waiting: worker('installed') });
    // Opened in the background: nothing is asked before it is shown.
    const updates = b.open();
    await settle();
    b.takeOver();
    expect(await updates.switchIfReady()).toBe(true);
  });

  it("first visit: the version just kept is the page's own, only a later one counts", async () => {
    const b = browser(null);
    const updates = b.open();
    expect(await updates.switchIfReady()).toBe(false);
    b.registered = true;
    b.reg.waiting = worker('installed');
    // On its way to take over by itself.
    expect(await updates.switchIfReady()).toBe(false);
    b.takeOver();
    expect(await updates.switchIfReady()).toBe(false);
    b.reg.waiting = worker('installed');
    b.takeOver();
    expect(await updates.switchIfReady()).toBe(true);
  });
});

describe('without service workers, the game plays as usual (9.7)', () => {
  it('none in this browser, or refused', async () => {
    for (const current of [async () => undefined, () => Promise.reject(new Error('refused'))]) {
      const b = browser(null);
      b.current = current;
      b.register = () => Promise.reject(new Error('refused'));
      const updates = b.open();
      expect(await updates.switchIfReady()).toBe(false);
      updates.look();
      await updates.getNewest();
      await settle();
    }
  });

  it("a browser that doesn't answer: the game starts after the limit", async () => {
    const b = browser(null);
    b.current = () => new Promise(() => {});
    const ready = watch(b.open().switchIfReady());
    await b.end(SWITCH_TIMEOUT_MS);
    expect(ready.result).toBe(false);
  });
});

describe('looking for a new version (9.7)', () => {
  it('first visit: registers the worker, which is the newest already', async () => {
    const b = browser(null);
    b.open().look();
    await settle();
    expect(b.calls).toEqual(['register']);
  });

  it('later: asks for a new version, and offline is no problem', async () => {
    const b = browser({ active: worker('activated') });
    b.reg.find = () => Promise.reject(new TypeError('offline'));
    b.open().look();
    await settle();
    expect(b.calls).toEqual(['update']);
  });
});

describe('the Reload button of the newer-save notice (9.7)', () => {
  it('a new version: waits for its download, switches, then reloads', async () => {
    const b = browser({ active: worker('activated') });
    b.reg.find = async () => void b.download();
    const ready = watch(b.open().getNewest());
    await settle();
    const next = b.reg.installing!;
    expect(ready.done).toBe(false);
    b.downloaded();
    await settle();
    expect(next.messages).toEqual([SWITCH_MESSAGE]);
    expect(ready.done).toBe(false);
    b.takeOver();
    await settle();
    expect(ready.done).toBe(true);
  });

  it('nothing new: just reloads', async () => {
    const b = browser({ active: worker('activated') });
    const ready = watch(b.open().getNewest());
    await settle();
    expect([ready.done, b.calls]).toEqual([true, ['update']]);
    expect(b.timers()).toBe(0);
  });

  it('offline: just reloads, after switching to a version already downloaded', async () => {
    const b = browser({ active: worker('activated') });
    b.reg.find = () => Promise.reject(new TypeError('offline'));
    const updates = b.open();
    const ready = watch(updates.getNewest());
    await settle();
    expect(ready.done).toBe(true);

    const next = worker('installed');
    b.reg.waiting = next;
    const again = watch(updates.getNewest());
    await settle();
    expect(next.messages).toEqual([SWITCH_MESSAGE]);
    b.takeOver();
    await settle();
    expect(again.done).toBe(true);
  });

  it('a download that fails: just reloads', async () => {
    const b = browser({ active: worker('activated') });
    b.reg.find = async () => void b.download();
    const ready = watch(b.open().getNewest());
    await settle();
    const next = b.reg.installing!;
    b.reg.installing = null;
    next.become('redundant');
    await settle();
    expect(ready.done).toBe(true);
  });

  it('a download that takes too long: just reloads', async () => {
    const b = browser({ active: worker('activated') });
    b.reg.find = async () => void b.download();
    const ready = watch(b.open().getNewest());
    await settle();
    expect(ready.done).toBe(false);
    await b.end(DOWNLOAD_TIMEOUT_MS);
    expect(ready.done).toBe(true);
  });
});

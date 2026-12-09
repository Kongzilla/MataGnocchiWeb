import { describe, expect, it } from 'vitest';
import { TAB_LOCK, playWhenOnlyTab } from '../../src/app/tabLock';
import type { LockManagerLike } from '../../src/app/tabLock';

/**
 * An in-memory Web Locks manager for one lock name: a single holder and a queue, like the browser's
 * exclusive locks. `holdElsewhere()` makes "another tab" take the lock and returns its release.
 */
function fakeLocks() {
  let held = false;
  const queue: (() => void)[] = [];
  const names: string[] = [];

  function release(): void {
    held = false;
    queue.shift()?.();
  }
  function grant(cb: (lock: unknown) => Promise<void>): Promise<unknown> {
    held = true;
    return cb({ name: TAB_LOCK }).finally(release);
  }

  const locks: LockManagerLike = {
    request(name, options, cb) {
      names.push(name);
      if (!held) return grant(cb);
      if (options.ifAvailable) return cb(null);
      return new Promise((resolve) => queue.push(() => resolve(grant(cb))));
    },
  };
  return {
    locks,
    names,
    get held() {
      return held;
    },
    holdElsewhere(): () => void {
      held = true;
      return release;
    },
  };
}

/** Let the lock manager's promises run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function calls() {
  const log: string[] = [];
  return { log, play: () => log.push('play'), onWait: () => log.push('wait') };
}

describe('one tab plays at a time (3.1)', () => {
  it('without Web Locks, plays at once', () => {
    const c = calls();
    playWhenOnlyTab(undefined, c.play, c.onWait);
    expect(c.log).toEqual(['play']);
  });

  it('with the lock free, plays and keeps the lock', async () => {
    const fake = fakeLocks();
    const c = calls();
    playWhenOnlyTab(fake.locks, c.play, c.onWait);
    await settle();
    expect(c.log).toEqual(['play']);
    expect(fake.held).toBe(true);
    expect(fake.names).toEqual([TAB_LOCK]);
  });

  it('with the lock held by another tab, waits, then plays once when it frees up', async () => {
    const fake = fakeLocks();
    const releaseOther = fake.holdElsewhere();
    const c = calls();
    playWhenOnlyTab(fake.locks, c.play, c.onWait);
    await settle();
    expect(c.log).toEqual(['wait']);

    // Never plays while the other tab holds the lock.
    await settle();
    expect(c.log).toEqual(['wait']);

    releaseOther();
    await settle();
    expect(c.log).toEqual(['wait', 'play']);
    expect(fake.held).toBe(true);

    await settle();
    expect(c.log).toEqual(['wait', 'play']);
  });

  it('a second tab waits behind the one that plays', async () => {
    const fake = fakeLocks();
    const first = calls();
    const second = calls();
    playWhenOnlyTab(fake.locks, first.play, first.onWait);
    playWhenOnlyTab(fake.locks, second.play, second.onWait);
    await settle();
    expect(first.log).toEqual(['play']);
    expect(second.log).toEqual(['wait']);
  });
});

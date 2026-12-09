// One tab plays at a time (spec 3.1): the playing tab holds a Web Lock for as long as it is open.
// Another tab waits for the lock, without touching the save, and starts playing once it frees up
// (the first tab closed), loading the save at that moment.

/** The name of the Web Lock held by the tab that plays. */
export const TAB_LOCK = 'matagnocchi.play';

/** The part of the Web Locks API we use (`navigator.locks`), so tests can pass a fake. */
export interface LockManagerLike {
  request(name: string, options: { ifAvailable?: boolean }, cb: (lock: unknown) => Promise<void>): Promise<unknown>;
}

/**
 * Call `play` once this tab holds the lock, and keep it until the page goes away. If another tab
 * holds it, call `onWait` once, then `play` when the lock is granted. Without Web Locks (an old
 * browser), play at once, as before.
 */
export function playWhenOnlyTab(locks: LockManagerLike | undefined, play: () => void, onWait: () => void): void {
  if (!locks) {
    play();
    return;
  }
  // Holding: the callback's promise never settles, so the lock is released only when the page goes.
  // An error in `play` is reported, not turned into a release: the tab still holds the game.
  const hold = (): Promise<void> => {
    try {
      play();
    } catch (err) {
      queueMicrotask(() => {
        throw err;
      });
    }
    return new Promise<void>(() => {});
  };
  void locks.request(TAB_LOCK, { ifAvailable: true }, async (lock) => {
    if (lock !== null) return hold();
    onWait();
    void locks.request(TAB_LOCK, {}, hold);
  });
}

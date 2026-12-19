// The copy of the game being looked at plays (spec 3.1): a tab, a window or the installed app. It holds
// a Web Lock while it plays, and lets go when it is hidden or closed. A copy that is shown takes the
// lock, and goes on from memory if nobody has played since, else reloads to start from the newer save.
// Why, and the cases: docs/mobile-app.md, "One copy plays".

/** The name of the Web Lock held by the copy that plays. */
export const PLAY_LOCK = 'matagnocchi.play';

/**
 * A hidden copy keeps the lock this long after saving: browsers don't promise that its save is visible
 * to another copy the moment the lock changes hands.
 */
export const LOCK_RELEASE_MS = 200;

/**
 * A copy waits this long for the lock before it says that the game is open elsewhere. Longer than a
 * hidden copy takes to let go (LOCK_RELEASE_MS, up to a second in a background tab, whose timers are
 * slowed down), so switching between two tabs doesn't flash the notice.
 */
export const NOTICE_DELAY_MS = 1_500;

/** The part of the Web Locks API we use (`navigator.locks`), so tests can pass a fake. */
export interface LockManagerLike {
  request(name: string, options: { signal?: AbortSignal }, cb: () => Promise<void>): Promise<unknown>;
}

export interface RunningGame {
  /** Mark the player away, save, stop the loop and the interval. */
  suspend(): void;
  /** Start the loop again and mark the player present. */
  resume(): void;
  /** Stop for good, without saving. */
  abandon(): void;
  /** The last text this copy wrote or loaded (null: none yet). */
  lastText(): string | null;
  /** The last write failed: memory holds the only good copy. */
  unsaved(): boolean;
}

export interface CopyDeps {
  locks: LockManagerLike | undefined;
  /** Open the save and run it. Null: the newer-save notice is shown instead. */
  start(): Promise<RunningGame | null>;
  /** Just before starting or resuming, holding the lock. True: a reload is coming, do nothing more. */
  beforePlay(): Promise<boolean>;
  showWaiting(): void;
  readSave(): string | null;
  reload(): void;
  /** setTimeout, returning its cancel. */
  later(ms: number, run: () => void): () => void;
}

export class PlayingCopy {
  private visible = false;
  /** Hidden by closing the page: let go at once. */
  private closing = false;
  /** A reload is coming: nothing more happens in this page. */
  private done = false;
  /** `play()` is waiting for `beforePlay` or `start`: it looks at `visible` once it is through. */
  private busy = false;
  private game: RunningGame | null = null;
  private running = false;
  /** The save in storage when the game started. */
  private startedFrom: string | null = null;
  /** The notice has replaced the page: a game started before can't go on. */
  private noticeShown = false;
  /** Set while waiting for the lock: leaves the queue. */
  private leaveQueue: (() => void) | null = null;
  /** Set while holding the lock: frees it. */
  private freeLock: (() => void) | null = null;
  /** Set while a hidden copy is about to free the lock. */
  private keepLock: (() => void) | null = null;

  /** Undefined: no Web Locks, or the browser refuses them (site data blocked). */
  private locks: LockManagerLike | undefined;

  constructor(private readonly deps: CopyDeps) {
    this.locks = deps.locks;
  }

  /** The page is shown; also the first time, if it opens visible. */
  shown(): void {
    if (this.done || this.visible) return;
    this.visible = true;
    this.closing = false;
    if (this.busy) return;
    if (this.freeLock) {
      // Hidden for a blink: the lock was never freed.
      this.keepLock?.();
      this.keepLock = null;
      void this.play();
    } else this.askForLock();
  }

  /** The page is hidden, or closed (`closing`: pagehide). Both can come for one departure. */
  hidden(closing: boolean): void {
    if (this.done) return;
    this.visible = false;
    this.closing ||= closing;
    this.leaveQueue?.();
    if (!this.busy) this.letGo();
  }

  /**
   * Another copy changed the save (a storage event). While playing, it can only be an older write that
   * arrives late: someone else's newer save. Stop without writing, and start again from it. Without
   * locks, two visible copies would reload each other for ever, so it is ignored.
   */
  saveChanged(text: string | null): void {
    if (this.done || !this.locks || !this.running || !this.game || !this.isForeign(text)) return;
    this.running = false;
    this.game.abandon();
    this.reload();
  }

  /** A save written by another copy. An empty store isn't one: there is nothing newer to take. */
  private isForeign(text: string | null): boolean {
    return text !== null && text !== this.startedFrom && text !== this.game?.lastText();
  }

  private reload(): void {
    this.done = true;
    this.deps.reload();
  }

  private askForLock(): void {
    const { locks } = this;
    const { later, showWaiting } = this.deps;
    if (!locks) {
      this.freeLock = () => {};
      void this.play();
      return;
    }
    const queue = new AbortController();
    const cancelNotice = later(NOTICE_DELAY_MS, () => {
      this.noticeShown = true;
      showWaiting();
    });
    const waited = () => {
      cancelNotice();
      this.leaveQueue = null;
    };
    this.leaveQueue = () => {
      waited();
      queue.abort();
    };
    const granted = (): Promise<void> => {
      // Left the queue just as the lock came: give it back.
      if (queue.signal.aborted) return Promise.resolve();
      waited();
      return new Promise((free) => {
        this.freeLock = free;
        void this.play();
      });
    };
    locks.request(PLAY_LOCK, { signal: queue.signal }, granted).catch((err) => {
      if (queue.signal.aborted) return;
      // Refused while waiting: play as a browser without Web Locks does. Once granted, it can't be.
      if (this.leaveQueue === null) throw err;
      waited();
      this.locks = undefined;
      this.askForLock();
    });
  }

  /** Holding the lock: start the game, go on from memory, or reload if another copy has played. */
  private async play(): Promise<void> {
    this.busy = true;
    try {
      // With an unsaved game, an update would lose it: no switch, so no reload.
      if (!this.game?.unsaved() && (await this.deps.beforePlay())) {
        this.done = true;
        return;
      }
      if (!this.visible) return;
      if (this.game === null) {
        this.noticeShown = false;
        this.startedFrom = this.deps.readSave();
        this.game = await this.deps.start();
        this.running = this.game !== null;
      } else if (this.noticeShown || this.isForeign(this.deps.readSave())) {
        this.reload();
      } else {
        this.game.resume();
        this.running = true;
      }
    } finally {
      this.busy = false;
      if (!this.done && !this.visible) this.letGo();
    }
  }

  /** Suspend the game at once, then free the lock: at once when closing, else after LOCK_RELEASE_MS. */
  private letGo(): void {
    if (this.running) {
      this.running = false;
      this.game?.suspend();
    }
    if (!this.freeLock) return;
    const free = () => {
      this.keepLock?.();
      this.keepLock = null;
      this.freeLock?.();
      this.freeLock = null;
    };
    if (this.closing) free();
    else this.keepLock ??= this.deps.later(LOCK_RELEASE_MS, free);
  }
}

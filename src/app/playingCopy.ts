// The last copy of the game opened or clicked plays (spec 3.1): a tab, a window or the installed app. It
// holds a Web Lock while it plays, and lets go when it is hidden or closed, or when another copy says it
// has been opened or clicked. A copy that gets the lock goes on from memory if nobody has played since,
// else reloads to start from the newer save.
// Why, and the cases: docs/mobile-app.md, "One copy plays".

/** The name of the Web Lock held by the copy that plays. */
export const PLAY_LOCK = 'matagnocchi.play';

/**
 * Browsers don't promise that a save is visible to another copy the moment the lock changes hands. A copy
 * in view that steps aside keeps the lock this long after saving. A hidden one can't: phones may freeze it
 * before any timer runs, and the lock with it, so it lets go at once.
 */
export const LOCK_RELEASE_MS = 200;

/** For the same reason, a copy that is shown again waits this long with the lock before it reads the save. */
export const SAVE_SETTLE_MS = 200;

/**
 * A copy waits this long for the lock before it says that the game is open elsewhere. Longer than
 * another copy takes to step aside (LOCK_RELEASE_MS) or to load, so switching doesn't flash the notice.
 */
export const NOTICE_DELAY_MS = 1_500;

/**
 * A copy that takes the game back often reloads, which frees the lock until its new page asks for it. A
 * copy that only waits its turn leaves it this long, twice: once before it asks for the lock (a new page's
 * request can arrive after its message), and once before it plays.
 */
export const RELOAD_GAP_MS = 1_500;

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
  /** A minigame waits for the player (spec 5.1): only this page has it, so a reload would lose it. */
  midGame(): boolean;
}

export interface CopyDeps {
  locks: LockManagerLike | undefined;
  /** Open the save and run it. Null: the newer-save notice is shown instead. */
  start(): Promise<RunningGame | null>;
  /** Just before starting or resuming, holding the lock. True: a new version is ready, reload. */
  beforePlay(): Promise<boolean>;
  /**
   * Show a notice instead of the game: another copy plays. `steppedAside`: it was opened or clicked after
   * this one, which can take the game back (`focused`). Else this one asked, and the other one keeps it.
   */
  showWaiting(steppedAside: boolean): void;
  /** Tell the other copies that this one was opened or clicked at this time (`claimedElsewhere`). */
  claim(at: number): void;
  /** The time, the same for every copy (Date.now). */
  now(): number;
  readSave(): string | null;
  /** Reload the page. The new page gets `claimedAt` back: a reload isn't the player opening the game. */
  reload(claimedAt: number): void;
  /** setTimeout, returning its cancel. */
  later(ms: number, run: () => void): () => void;
}

export class PlayingCopy {
  private visible = false;
  /** Shown again, and it hasn't played since: the save of the copy that was in view may still be on its way. */
  private returning = false;
  /** A reload is coming: nothing more happens in this page. */
  private done = false;
  /** `play()` is waiting for `beforePlay` or `start`: it looks at `visible` once it is through. */
  private busy = false;
  /** `start` is running: it can't be stopped halfway. */
  private starting = false;
  /** Counts the calls of `play()`: one that lost the lock while it waited does nothing more. */
  private attempt = 0;
  private game: RunningGame | null = null;
  private running = false;
  /** The save in storage when the game started. */
  private startedFrom: string | null = null;
  /** The notice that has replaced the page: a game started before can't go on. */
  private notice: 'waiting' | 'aside' | null = null;
  /** When this copy was last opened or clicked. Older messages from the others are ignored. */
  private claimedAt = -Infinity;
  /** It waits for the lock as the last one opened or clicked. */
  private claiming = false;
  /** Another copy was opened or clicked: this one is letting go. */
  private aside = false;
  /** Clicked again while letting go: it asks for the lock back as soon as it has. */
  private wantsBack = false;
  /** Set while waiting for the lock, or for its turn to ask for it: gives up. */
  private leaveQueue: (() => void) | null = null;
  /** Set while holding the lock: frees it. */
  private freeLock: (() => void) | null = null;
  /** Set while it holds the lock but leaves time for another copy's reload: cancels the start. */
  private cancelStart: (() => void) | null = null;
  /** Set while a copy that steps aside is about to free the lock: cancels it. */
  private keepLock: (() => void) | null = null;

  /** Undefined: no Web Locks, or the browser refuses them (site data blocked). */
  private locks: LockManagerLike | undefined;

  /** `reloadedWith`: what `reload` was given, if this page comes from it. */
  constructor(
    private readonly deps: CopyDeps,
    private reloadedWith: number | null = null,
  ) {
    this.locks = deps.locks;
  }

  /** The page is shown. `opening`: it was just loaded, in view. */
  shown(opening = false): void {
    if (this.done || this.visible) return;
    this.visible = true;
    this.returning = !opening;
    if (this.aside) this.takeBack();
    // Hidden for a blink while it was starting: it never let go.
    if (!this.busy) this.askForLock(true);
  }

  /** The page is clicked, or its window gets the focus: it plays, even if another copy is in view. */
  focused(): void {
    if (this.done || !this.visible || !this.locks) return;
    if (this.aside) {
      this.takeBack();
      return;
    }
    if (this.cancelStart) {
      this.claim();
      this.startNow();
      return;
    }
    // It plays, or it has just asked to.
    if (this.freeLock || (this.claiming && this.notice === null)) return;
    this.leaveQueue?.();
    this.askForLock(true);
  }

  private startNow(): void {
    this.cancelStart?.();
    this.cancelStart = null;
    void this.play();
  }

  /** Opened or clicked: tell the others. A page that was reloaded says when it was before that. */
  private claim(): void {
    if (!this.locks) return;
    this.claimedAt = this.reloadedWith ?? this.deps.now();
    this.reloadedWith = null;
    this.deps.claim(this.claimedAt);
  }

  private takeBack(): void {
    this.wantsBack = true;
    this.claimedAt = this.deps.now();
  }

  /**
   * Another copy was opened or clicked at this time. If this one plays, it steps aside; if it waits, it
   * goes behind the other in the queue. Not when its last save failed: memory holds the only good copy.
   */
  claimedElsewhere(at: number): void {
    if (this.done || !this.locks || !this.visible) return;
    if (at <= this.claimedAt) {
      // The other one comes from a reload, and this one was clicked meanwhile: tell it to step aside.
      if (at < this.claimedAt && this.freeLock && !this.aside) this.deps.claim(this.claimedAt);
      return;
    }
    if (this.aside) this.wantsBack = false;
    else if (this.freeLock) {
      if (this.game?.unsaved()) return;
      this.aside = true;
      if (!this.busy) this.stepAside();
    } else if (this.leaveQueue) {
      this.leaveQueue();
      this.showNotice('aside');
      this.waitTurn();
    }
  }

  /** The page is hidden or closed. Both can come for one departure. */
  hidden(): void {
    if (this.done) return;
    this.visible = false;
    this.leaveQueue?.();
    if (!this.starting) this.letGo(true);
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
    this.deps.reload(this.claimedAt);
  }

  private showNotice(notice: 'waiting' | 'aside'): void {
    if (this.notice === notice) return;
    this.notice = notice;
    this.deps.showWaiting(notice === 'aside');
  }

  /** Another copy was opened or clicked: leave it the lock, then wait behind it. */
  private waitTurn(): void {
    const cancel = this.deps.later(RELOAD_GAP_MS, () => this.askForLock(false));
    this.leaveQueue = () => {
      cancel();
      this.leaveQueue = null;
    };
  }

  /** `claim`: this copy was just opened or clicked, so the others step aside. Else it only waits. */
  private askForLock(claim: boolean): void {
    const { locks } = this;
    if (!locks) {
      this.freeLock = () => {};
      void this.play();
      return;
    }
    const queue = new AbortController();
    this.claiming = claim;
    // One that only waits shows its notice already.
    const cancelNotice = claim ? this.deps.later(NOTICE_DELAY_MS, () => this.showNotice('waiting')) : () => {};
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
        if (claim) void this.play();
        else this.cancelStart = this.deps.later(RELOAD_GAP_MS, () => this.startNow());
      });
    };
    locks.request(PLAY_LOCK, { signal: queue.signal }, granted).catch((err) => {
      if (queue.signal.aborted) return;
      // Refused while waiting: play as a browser without Web Locks does. Once granted, it can't be.
      if (this.leaveQueue === null) throw err;
      waited();
      this.locks = undefined;
      this.askForLock(claim);
    });
    // After the request: the others go behind it in the queue.
    if (claim) this.claim();
  }

  /** Holding the lock: start the game, go on from memory, or reload if another copy has played. */
  private async play(): Promise<void> {
    const attempt = ++this.attempt;
    this.busy = true;
    const settled = this.returning && new Promise<void>((resolve) => this.deps.later(SAVE_SETTLE_MS, resolve));
    this.returning = false;
    try {
      // An update would lose an unsaved game, or a minigame: no switch, so no reload. It waits for the next return.
      const keeps = this.game !== null && (this.game.unsaved() || this.game.midGame());
      const newVersion = !keeps && (await this.deps.beforePlay());
      if (attempt !== this.attempt) return;
      if (newVersion) {
        this.reload();
        return;
      }
      await settled;
      if (attempt !== this.attempt || this.aside) return;
      if (this.game === null) {
        this.notice = null;
        this.startedFrom = this.deps.readSave();
        this.starting = true;
        this.game = await this.deps.start();
        this.running = this.game !== null;
      } else if (this.notice !== null || this.isForeign(this.deps.readSave())) {
        this.reload();
      } else {
        this.game.resume();
        this.running = true;
      }
    } finally {
      if (attempt === this.attempt) {
        this.busy = false;
        this.starting = false;
        if (!this.done) {
          if (!this.visible) this.letGo(true);
          else if (this.aside) this.stepAside();
        }
      }
    }
  }

  /** Save and let go for another copy, with the notice. A game that can't be saved goes on instead. */
  private stepAside(): void {
    if (this.running && this.game) {
      this.game.suspend();
      if (this.game.unsaved()) {
        this.aside = false;
        this.wantsBack = false;
        this.game.resume();
        return;
      }
      this.running = false;
    }
    this.showNotice('aside');
    this.letGo(false);
  }

  /** Suspend the game, then free the lock: `atOnce`, or after LOCK_RELEASE_MS. */
  private letGo(atOnce: boolean): void {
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
      this.attempt++;
      this.busy = false;
      const { aside, wantsBack } = this;
      this.aside = false;
      this.wantsBack = false;
      // Still in view: it plays again once the other copy is hidden or closed, or if it is clicked.
      if (!aside || !this.visible) return;
      if (wantsBack) this.askForLock(true);
      else this.waitTurn();
    };
    // Nothing was played yet: nothing to wait for.
    const unused = this.cancelStart !== null;
    this.cancelStart?.();
    this.cancelStart = null;
    if (atOnce || unused) free();
    else this.keepLock ??= this.deps.later(LOCK_RELEASE_MS, free);
  }
}

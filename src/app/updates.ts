// New versions of the game arrive silently (spec 9.7): the service worker (src/sw/) downloads one in
// the background, then waits. The page tells it to take over only when the player comes, and reloads.
// Why, and the cases: docs/mobile-app.md, "Offline copy and updates".

import { SWITCH_MESSAGE } from './constants';

/** The game doesn't wait longer than this for a version to take over. */
export const SWITCH_TIMEOUT_MS = 3_000;
/** The Reload button doesn't wait longer than this for a download. */
export const DOWNLOAD_TIMEOUT_MS = 20_000;

/** The part of ServiceWorker in use, so tests can pass a fake. */
export interface WorkerLike {
  readonly state: string;
  postMessage(message: unknown): void;
  addEventListener(type: 'statechange', run: () => void): void;
}

/** The part of ServiceWorkerRegistration in use. */
export interface RegistrationLike {
  readonly installing: WorkerLike | null;
  readonly waiting: WorkerLike | null;
  readonly active: WorkerLike | null;
  update(): Promise<unknown>;
}

export interface UpdateDeps {
  /** The existing registration, without using the internet. Undefined: none, or no service workers. */
  current(): Promise<RegistrationLike | undefined>;
  register(): Promise<RegistrationLike | undefined>;
  /** setTimeout, returning its cancel. */
  later(ms: number, run: () => void): () => void;
}

/** Resolves once the worker's state passes the test. */
function reaches(worker: WorkerLike, test: (state: string) => boolean): Promise<void> {
  return new Promise((resolve) => {
    const look = () => {
      if (test(worker.state)) resolve();
    };
    worker.addEventListener('statechange', look);
    look();
  });
}

export class Updates {
  /** The version this page runs: the active worker when it was opened, or the first one after that. */
  private own: WorkerLike | null = null;
  private readonly opened: Promise<void>;

  constructor(private readonly deps: UpdateDeps) {
    this.opened = this.current().then((reg) => {
      this.own = reg?.active ?? null;
    });
  }

  /** Register if needed, then look for a new version. Never throws, never waited for. */
  look(): void {
    void this.download().catch(() => {});
  }

  /** Switch to a version that is ready. True: the page must reload. */
  switchIfReady(): Promise<boolean> {
    return this.atMost(SWITCH_TIMEOUT_MS, this.trySwitch(), false);
  }

  /** For the Reload button: look, wait for the download, switch. Resolves when it is time to reload. */
  async getNewest(): Promise<void> {
    await this.atMost(DOWNLOAD_TIMEOUT_MS, this.download(), undefined);
    await this.switchIfReady();
  }

  private current(): Promise<RegistrationLike | undefined> {
    return this.deps.current().catch(() => undefined);
  }

  /** Look for a new version, and wait until it is downloaded, or dropped. */
  private async download(): Promise<void> {
    let reg = await this.current();
    if (reg) await reg.update();
    else reg = await this.deps.register();
    if (reg?.installing) await reaches(reg.installing, (state) => state !== 'installing');
  }

  private async trySwitch(): Promise<boolean> {
    await this.opened;
    const reg = await this.current();
    // Without an active worker, this is the first visit: the one that waits takes over by itself.
    if (!reg?.active) return false;
    this.own ??= reg.active;
    const { waiting } = reg;
    if (waiting) {
      const decided = reaches(waiting, (state) => state === 'activated' || state === 'redundant');
      waiting.postMessage(SWITCH_MESSAGE);
      await decided;
      if (waiting.state === 'activated') return true;
    }
    // Replaced without this page: by another copy, by a version too slow the last time, or by itself
    // (after a first visit, the browser doesn't count this page as using the worker).
    return reg.active !== this.own && reg.active.state === 'activated';
  }

  /** The work's result, or `fallback` when it fails or takes longer. */
  private atMost<T>(ms: number, work: Promise<T>, fallback: T): Promise<T> {
    return new Promise((resolve) => {
      const cancel = this.deps.later(ms, () => resolve(fallback));
      work
        .catch(() => fallback)
        .then((result) => {
          cancel();
          resolve(result);
        });
    });
  }
}

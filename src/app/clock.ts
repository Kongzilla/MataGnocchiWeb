import type { KeyValueStore } from './storage';

export const CLOCK_KEY = 'matagnocchi.debugClock';

/**
 * Debug clock: game time = Date.now() + offset. The time multiplier and "skip time" grow the offset.
 * The offset is stored separately from the save, so a fast-forwarded save never looks like
 * the clock moved backward after a reload.
 */
export class DebugClock {
  offsetMs = 0;
  multiplier = 1;
  private lastReal: number;

  constructor(
    private readonly store: KeyValueStore,
    private readonly realNow: () => number = Date.now,
  ) {
    this.lastReal = realNow();
    try {
      const raw = store.getItem(CLOCK_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as { offsetMs?: unknown; multiplier?: unknown };
        if (typeof parsed.offsetMs === 'number' && Number.isFinite(parsed.offsetMs)) this.offsetMs = parsed.offsetMs;
        if (typeof parsed.multiplier === 'number' && parsed.multiplier >= 1) this.multiplier = parsed.multiplier;
      }
    } catch {
      // ignore a broken debug clock entry
    }
  }

  /** Current game time in ms. */
  now(): number {
    const real = this.realNow();
    this.offsetMs += (real - this.lastReal) * (this.multiplier - 1);
    this.lastReal = real;
    return real + this.offsetMs;
  }

  setMultiplier(multiplier: number): void {
    this.now();
    this.multiplier = multiplier;
    this.persist();
  }

  skip(ms: number): void {
    this.now();
    this.offsetMs += ms;
    this.persist();
  }

  reset(): void {
    this.offsetMs = 0;
    this.multiplier = 1;
    this.lastReal = this.realNow();
    this.persist();
  }

  persist(): void {
    try {
      this.store.setItem(CLOCK_KEY, JSON.stringify({ offsetMs: this.offsetMs, multiplier: this.multiplier }));
    } catch {
      // ignore
    }
  }
}

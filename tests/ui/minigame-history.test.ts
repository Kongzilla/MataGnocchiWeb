import { describe, expect, it } from 'vitest';
import { MinigameHistory } from '../../src/ui/dom/minigameHistory';

// The phone's back gesture and the browser's back button during a minigame (spec 9.8). The fake
// history goes back as a browser does: later, not inside the call.

class FakeHistory {
  entries: unknown[] = [null];
  at = 0;
  /** `popstate` events on their way. */
  private waiting = 0;
  onPop: (state: unknown) => void = () => {};

  get state(): unknown {
    return this.entries[this.at];
  }
  pushState(state: unknown): void {
    this.entries = [...this.entries.slice(0, this.at + 1), state];
    this.at++;
  }
  back(): void {
    this.waiting++;
  }
  /** The browser catches up with the `back()` calls. */
  settle(): void {
    while (this.waiting > 0) {
      this.waiting--;
      this.go(-1);
    }
  }
  /** The player's own back (-1) or forward (1). */
  go(step: number): void {
    if (this.entries[this.at + step] === undefined) return;
    this.at += step;
    this.onPop(this.state);
  }
}

function setup(entries: unknown[] = [null]) {
  const history = new FakeHistory();
  history.entries = entries;
  history.at = entries.length - 1;
  let cancels = 0;
  const minigames = new MinigameHistory(history, () => cancels++);
  history.onPop = (state) => minigames.popped(state);
  return { history, minigames, cancels: () => cancels };
}

describe('the back gesture during a minigame (9.8)', () => {
  it('starting a game adds one history entry', () => {
    const { history, minigames } = setup();
    minigames.sync(false);
    expect(history.entries).toEqual([null]);
    minigames.sync(true);
    expect(history.entries).toEqual([null, { minigame: true }]);
    expect(history.at).toBe(1);
  });

  it('the back gesture cancels the game once', () => {
    const { history, minigames, cancels } = setup();
    minigames.sync(true);
    history.go(-1);
    expect(cancels()).toBe(1);
    minigames.sync(false);
    history.settle();
    expect(cancels()).toBe(1);
    expect(history.at).toBe(0);
  });

  it('a game ended another way takes its entry away, and that pop cancels nothing', () => {
    const { history, minigames, cancels } = setup();
    minigames.sync(true);
    minigames.sync(false);
    minigames.sync(false);
    history.settle();
    expect(history.at).toBe(0);
    expect(cancels()).toBe(0);
    // The next game's back gesture works.
    minigames.sync(true);
    history.go(-1);
    expect(cancels()).toBe(1);
  });

  it('a second start while one shows adds nothing', () => {
    const { history, minigames } = setup();
    minigames.sync(true);
    minigames.sync(true);
    expect(history.entries).toHaveLength(2);
  });

  it('a game started before the last one took its entry away waits to add its own', () => {
    const { history, minigames, cancels } = setup();
    minigames.sync(true);
    minigames.sync(false);
    minigames.sync(true);
    history.settle();
    minigames.sync(true);
    expect(history.at).toBe(1);
    expect(history.state).toEqual({ minigame: true });
    expect(cancels()).toBe(0);
  });

  it('a reload drops a leftover entry', () => {
    const { history, minigames, cancels } = setup([null, { minigame: true }]);
    minigames.clean();
    history.settle();
    expect(history.at).toBe(0);
    expect(cancels()).toBe(0);
  });

  it('a load with nothing left over goes nowhere', () => {
    const { history, minigames } = setup(['elsewhere', null]);
    minigames.clean();
    history.settle();
    expect(history.at).toBe(1);
  });

  it('going forward to the entry of a closed game comes straight back', () => {
    const { history, minigames, cancels } = setup();
    minigames.sync(true);
    history.go(-1);
    minigames.sync(false);
    history.go(1);
    history.settle();
    expect(history.at).toBe(0);
    expect(cancels()).toBe(1);
  });
});

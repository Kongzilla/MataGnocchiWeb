import { describe, expect, it } from 'vitest';
import { DebugClock } from '../../src/app/clock';
import { SAVE_KEY, clearGame, closableStore, memoryStore, saveGame } from '../../src/app/storage';
import { newborn } from '../helpers';

describe('closableStore: nothing is written once a copy has let go (3.1)', () => {
  it('passes everything on while open', () => {
    const inner = memoryStore();
    const store = closableStore(inner);
    store.setItem('a', '1');
    expect([inner.getItem('a'), store.getItem('a')]).toEqual(['1', '1']);
    store.removeItem('a');
    expect(inner.getItem('a')).toBeNull();
  });

  it('closed: no save, no debug clock, no wipe gets through; open again, they do', () => {
    const inner = memoryStore();
    const store = closableStore(inner);
    const clock = new DebugClock(store);
    inner.setItem(SAVE_KEY, "another copy's save");
    store.open = false;
    expect(saveGame(store, newborn())).toBeNull();
    clock.skip(1000);
    clearGame(store);
    expect(inner.getItem(SAVE_KEY)).toBe("another copy's save");
    expect(inner.getItem('matagnocchi.debugClock')).toBeNull();
    store.open = true;
    const text = saveGame(store, newborn());
    expect(text).not.toBeNull();
    expect(inner.getItem(SAVE_KEY)).toBe(text);
  });

  it('a save that fails (storage full) gives null', () => {
    const full = {
      ...memoryStore(),
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(saveGame(full, newborn())).toBeNull();
  });
});

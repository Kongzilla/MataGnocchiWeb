import { deserialize, serialize } from '../sim';
import type { GameState } from '../sim';

export const SAVE_KEY = 'matagnocchi.save';

/** The subset of the Web Storage API we use, so tests can pass an in-memory store. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

/** localStorage when available, otherwise an in-memory fallback (private mode, blocked storage). */
export function browserStore(): KeyValueStore {
  try {
    const probe = '__matagnocchi_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memoryStore();
  }
}

export function loadGame(store: KeyValueStore): GameState | null {
  try {
    const text = store.getItem(SAVE_KEY);
    return text === null ? null : deserialize(text);
  } catch {
    return null;
  }
}

export function saveGame(store: KeyValueStore, s: GameState): boolean {
  try {
    store.setItem(SAVE_KEY, serialize(s));
    return true;
  } catch {
    return false;
  }
}

export function clearGame(store: KeyValueStore): void {
  try {
    store.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

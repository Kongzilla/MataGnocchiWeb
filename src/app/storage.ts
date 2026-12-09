import { readSave, serialize } from '../sim';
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

/** Where an unreadable save is copied before a new egg starts (spec 3.1). */
export const BACKUP_KEY = 'matagnocchi.save.backup';

/**
 * What opening the save found. `newer`: a save from a later version of the game, left untouched
 * (the page must not run the game). `backedUp`: an unreadable save, copied to BACKUP_KEY (or the
 * copy failed: storage is blocked); a new egg starts over it.
 */
export type OpenedSave =
  | { kind: 'none' }
  | { kind: 'loaded'; state: GameState }
  | { kind: 'newer' }
  | { kind: 'backedUp' };

export function openSave(store: KeyValueStore): OpenedSave {
  let text: string | null;
  try {
    text = store.getItem(SAVE_KEY);
  } catch {
    return { kind: 'none' };
  }
  if (text === null) return { kind: 'none' };
  const read = readSave(text);
  if (read.ok) return { kind: 'loaded', state: read.state };
  if (read.reason === 'newer') return { kind: 'newer' };
  try {
    store.setItem(BACKUP_KEY, text);
  } catch {
    // ignore: the new egg starts anyway
  }
  return { kind: 'backedUp' };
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

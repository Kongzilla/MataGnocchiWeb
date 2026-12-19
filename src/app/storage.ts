import { readSave, serialize } from '../sim';
import type { GameState } from '../sim';

export const SAVE_KEY = 'matagnocchi.save';

/** The subset of the Web Storage API we use, so tests can pass an in-memory store. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** A store in memory, for the tests. */
export function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

/** Storage blocked by the browser: it holds nothing, and every write fails. */
function blockedStore(): KeyValueStore {
  const refuse = () => {
    throw new Error('Storage is blocked');
  };
  return { getItem: () => null, setItem: refuse, removeItem: refuse };
}

/**
 * localStorage, even full: the pet in it can still be read. When the browser blocks it, a store whose
 * writes fail too, so a copy of the game always knows that memory holds its only good save (3.1).
 */
export function browserStore(localStorage: () => KeyValueStore = () => window.localStorage): KeyValueStore {
  try {
    const store = localStorage();
    store.getItem(SAVE_KEY);
    return store;
  } catch {
    return blockedStore();
  }
}

/** A store that can be closed: writes then fail, so a copy of the game that has let go writes nothing (3.1). */
export interface ClosableStore extends KeyValueStore {
  open: boolean;
}

export function closableStore(inner: KeyValueStore): ClosableStore {
  const whenOpen = (write: () => void) => {
    if (!store.open) throw new Error('This copy of the game has let go of the save');
    write();
  };
  const store: ClosableStore = {
    open: true,
    getItem: (k) => inner.getItem(k),
    setItem: (k, v) => whenOpen(() => inner.setItem(k, v)),
    removeItem: (k) => whenOpen(() => inner.removeItem(k)),
  };
  return store;
}

/** The save's text as stored, or null: none, or storage can't be read. */
export function readSaveText(store: KeyValueStore): string | null {
  try {
    return store.getItem(SAVE_KEY);
  } catch {
    return null;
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
  | { kind: 'loaded'; state: GameState; text: string }
  | { kind: 'newer' }
  | { kind: 'backedUp' };

export function openSave(store: KeyValueStore): OpenedSave {
  const text = readSaveText(store);
  if (text === null) return { kind: 'none' };
  const read = readSave(text);
  if (read.ok) return { kind: 'loaded', state: read.state, text };
  if (read.reason === 'newer') return { kind: 'newer' };
  try {
    store.setItem(BACKUP_KEY, text);
  } catch {
    // ignore: the new egg starts anyway
  }
  return { kind: 'backedUp' };
}

/** Write the save. Returns the text written, or null when it failed (storage full or blocked). */
export function saveGame(store: KeyValueStore, s: GameState): string | null {
  const text = serialize(s);
  try {
    store.setItem(SAVE_KEY, text);
    return text;
  } catch {
    return null;
  }
}

export function clearGame(store: KeyValueStore): void {
  try {
    store.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

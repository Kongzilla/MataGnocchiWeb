import { queueSlots } from '../sim';
import type { GameState, QueueItem } from '../sim';
import { CANCEL_QUESTION, WAKE_QUESTION } from './constants';
import { ACTION_ICONS, ACTION_LABELS, BED_ICONS, BED_LABELS, runningAction } from './menu';

// The queue frame under the main buttons (9.1): the running action, then the waiting ones (5.1). Pure.

/**
 * One place of the frame:
 * - item: an icon. `name` says what a tap does ("Cancel Reading"), for screen readers.
 * - add: empty, with a +: the next choice goes there. A tap opens the actions menu.
 * - empty
 */
export type PlaceView = { kind: 'item'; name: string; icon: string } | { kind: 'add' } | { kind: 'empty' };

export interface QueueView {
  /** Start of the running action: a tap names it, so the sim knows which picture the player saw. Null in bed. */
  startedAt: number | null;
  /** The running action, or the bed while the pet sleeps in it. */
  current: PlaceView;
  /** One place per action that can wait, the next one first. */
  waiting: PlaceView[];
  /** The running action has been tapped once: the question it asks before stopping, or null. */
  confirm: string | null;
  /** The waiting place an action has just joined: its icon hops. Null: none. */
  joined: number | null;
}

export interface QueueOptions {
  /** The actions menu can open: one empty place shows a +. */
  canAdd?: boolean;
  /** The running action has been tapped once. */
  asking?: boolean;
  joined?: number | null;
}

/** The frame shows from the adult cake to the next egg, so the page doesn't move during a farewell or a grave. */
export function showsQueue(s: GameState): boolean {
  return queueSlots(s) > 0;
}

const EMPTY: PlaceView = { kind: 'empty' };

function currentPlace(s: GameState): PlaceView {
  if (s.action) {
    const { label, icon } = runningAction(s.action);
    return { kind: 'item', name: `Cancel ${label}`, icon };
  }
  return s.phase === 'alive' && s.inBed ? { kind: 'item', name: BED_LABELS.wake, icon: BED_ICONS.sleep } : EMPTY;
}

function waitingPlace(id: QueueItem | undefined): PlaceView {
  if (id === undefined) return EMPTY;
  const [label, icon] = id === 'bed' ? [BED_LABELS.sleep, BED_ICONS.sleep] : [ACTION_LABELS[id], ACTION_ICONS[id]];
  return { kind: 'item', name: `Remove ${label}`, icon };
}

export function queueView(s: GameState, opts: QueueOptions = {}): QueueView | null {
  if (!showsQueue(s)) return null;
  const current = currentPlace(s);
  const waiting = Array.from({ length: queueSlots(s) }, (_, i) => waitingPlace(s.queue[i]));
  // Where the next choice goes: it starts at once when nothing runs or waits, else it waits.
  const idle = current.kind === 'empty' && s.queue.length === 0;
  const add: PlaceView = { kind: 'add' };
  if (opts.canAdd && !idle && s.queue.length < waiting.length) waiting[s.queue.length] = add;
  return {
    startedAt: s.action?.startedAt ?? null,
    current: opts.canAdd && idle ? add : current,
    waiting,
    confirm: opts.asking && current.kind === 'item' ? (s.action ? CANCEL_QUESTION : WAKE_QUESTION) : null,
    joined: opts.joined ?? null,
  };
}

/** What sits where in the frame. */
export interface QueuePlaces {
  /** The start of the running action, or the bed. Null: nothing runs. */
  current: number | 'bed' | null;
  queue: readonly QueueItem[];
}

export function queuePlaces(s: GameState): QueuePlaces {
  return { current: s.action?.startedAt ?? (s.inBed ? 'bed' : null), queue: [...s.queue] };
}

/**
 * An icon has moved or gone (9.1), so a tap on its way may land on another one. An action the player
 * starts or queues only fills an empty place.
 */
export function queueMoved(before: QueuePlaces, after: QueuePlaces): boolean {
  const filled = before.current === null && before.queue.length === 0;
  if (after.current !== before.current && !filled) return true;
  return before.queue.some((id, i) => after.queue[i] !== id);
}

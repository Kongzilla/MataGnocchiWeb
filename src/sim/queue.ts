import { QUEUE } from './constants';
import type { GameState, SimEvent, UnqueueCause } from './types';

// The action queue (5.1): how many actions can wait, and what cuts or clears them. What can join the
// queue is decided by `actionStatus`, and an item's turn by `startNextQueued` (actions.ts).

/** How many actions can wait (5.1): none before the adult cake (8.5), then 1, and 2 from Intelligence 4. */
export function queueSlots(s: GameState): number {
  if (s.birthdaysCelebrated < 1) return 0;
  return s.stats.intelligence >= QUEUE.secondSlotIntelligence ? 2 : 1;
}

/** Keep only the first `keep` waiting actions. */
function cutTo(s: GameState, keep: number, at: number, events: SimEvent[], cause: UnqueueCause): void {
  for (const action of s.queue.slice(keep)) events.push({ type: 'actionUnqueued', at, action, cause });
  s.queue = s.queue.slice(0, keep);
}

/** Intelligence has dropped below 4 (5.1): the second waiting action goes. */
export function trimQueue(s: GameState, at: number, events: SimEvent[]): void {
  const slots = queueSlots(s);
  if (s.queue.length > slots) cutTo(s, slots, at, events, 'slots');
}

/** The pet falls asleep without being put to bed (a collapse included), dies or leaves (5.1): nothing waits any more. */
export function clearQueue(s: GameState, at: number, events: SimEvent[]): void {
  if (s.queue.length > 0) cutTo(s, 0, at, events, 'cleared');
}

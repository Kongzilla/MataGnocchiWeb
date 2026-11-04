import { HATCH_ANIMATION_WINDOW_MS, MINUTE_MS } from './constants';
import { hatch, hatchAt } from './lifecycle';
import { tick } from './tick';
import type { GameState, SimEvent } from './types';

/**
 * Advance the simulation to wall-clock time `now` (ms). This is the only way time moves forward:
 * live play calls it repeatedly, offline catch-up calls it once, so both give the same result.
 * Mutates `s` and returns what happened.
 */
export function advanceTo(s: GameState, now: number): SimEvent[] {
  const events: SimEvent[] = [];

  // Device clock moved backward: simulate nothing, move the saved time to now.
  if (now < s.lastSeenAt) {
    const byMs = s.lastSeenAt - now;
    s.eggStartedAt -= byMs;
    s.lastTickAt -= byMs;
    if (s.bornAt !== null) s.bornAt -= byMs;
    if (s.endedAt !== null) s.endedAt -= byMs;
    s.lastSeenAt = now;
    events.push({ type: 'clockMovedBack', at: now, byMs });
    return events;
  }

  if (s.phase === 'egg' && now >= hatchAt(s)) hatch(s, events);

  while (s.phase === 'alive' && s.lastTickAt + MINUTE_MS <= now) tick(s, events);

  // Returning more than 10 minutes after birth skips the hatching animation.
  if (s.hatchAnimationPending && s.bornAt !== null && now > s.bornAt + HATCH_ANIMATION_WINDOW_MS) {
    s.hatchAnimationPending = false;
  }

  s.lastSeenAt = now;
  return events;
}

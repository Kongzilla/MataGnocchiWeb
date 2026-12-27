import { nextActionEventAt, processActionEvent } from './actions';
import { HATCH_ANIMATION_WINDOW_MS, MINUTE_MS } from './constants';
import { hatch, hatchAt } from './lifecycle';
import { tick } from './tick';
import { type GameState, type SimEvent, WALL_CLOCK_FIELDS, type WallClockField } from './types';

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
    shiftWallClock(s, byMs);
    events.push({ type: 'clockMovedBack', at: now, byMs });
    return events;
  }

  if (s.phase === 'egg' && now >= hatchAt(s)) hatch(s, events);

  // Minute ticks and action events (bath steps, completions) in time order, so an action
  // always completes before the passive rules of the following minute (spec 3.3 step 1).
  // An action event exactly on a minute boundary runs after that minute's tick, like a
  // command at that exact moment: anything it starts or resets counts from the next minute.
  while (s.phase === 'alive') {
    const nextTick = s.lastTickAt + MINUTE_MS;
    const nextAction = nextActionEventAt(s);
    if (Math.min(nextTick, nextAction) > now) break;
    if (nextTick <= nextAction) tick(s, events);
    else processActionEvent(s, events);
  }

  // Returning more than 10 minutes after birth skips the hatching animation.
  if (s.hatchAnimationPending && s.bornAt !== null && now > s.bornAt + HATCH_ANIMATION_WINDOW_MS) {
    s.hatchAnimationPending = false;
  }

  s.lastSeenAt = now;
  return events;
}

/**
 * Move every stored wall-clock time back by `byMs` (3.1): the fields of `WALL_CLOCK_FIELDS`, the
 * running action or minigame, the cooldowns and the illness on its way. `lastSeenAt` becomes the new, earlier time.
 */
function shiftWallClock(s: GameState, byMs: number): void {
  const times: Record<WallClockField, number | null | number[]> = s;
  for (const field of WALL_CLOCK_FIELDS) {
    const value = times[field];
    if (Array.isArray(value)) times[field] = value.map((t) => t - byMs);
    else if (value !== null) times[field] = value - byMs;
  }
  if (s.action) {
    s.action.startedAt -= byMs;
    s.action.endsAt -= byMs;
  }
  if (s.minigame) s.minigame.startedAt -= byMs;
  if (s.sneezing) s.sneezing.strikesAt -= byMs;
  if (s.craving && s.craving.metAt !== null) s.craving.metAt -= byMs;
  for (const id of Object.keys(s.cooldownUntil) as (keyof typeof s.cooldownUntil)[]) {
    s.cooldownUntil[id]! -= byMs;
  }
  s.lastSeenAt -= byMs;
}

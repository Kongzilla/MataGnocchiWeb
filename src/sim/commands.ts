import { isBusy } from './conditions';
import { BED_ENERGY_LIMIT, WAKE_MIN_ENERGY } from './constants';
import { startNextGeneration } from './lifecycle';
import { advanceTo } from './simulate';
import { enterBed, leaveBed } from './sleep';
import { syncConditionalTimers } from './timers';
import type { CommandResult, GameState, PetType, RefusalReason, SimEvent } from './types';

// Player commands. Each one first catches the simulation up to `now`, then applies.

function refuse(reason: RefusalReason, events: SimEvent[]): CommandResult {
  return { ok: false, reason, events };
}

/** Sleep in bed (5.4): only when awake, not busy, and Energy < 3. */
export function goToBed(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  if (s.inBed) return refuse('already-in-bed', events);
  if (isBusy(s)) return refuse('busy', events);
  if (s.stats.energy >= BED_ENERGY_LIMIT) return refuse('energy-too-high', events);
  enterBed(s, 'player', now, events);
  syncConditionalTimers(s);
  return { ok: true, events };
}

/** Wake up (4.5): the player can only wake the pet when Energy ≥ 0.5. */
export function wakeUp(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  if (!s.inBed) return refuse('not-in-bed', events);
  if (s.stats.energy < WAKE_MIN_ENERGY) return refuse('energy-too-low', events);
  leaveBed(s, 'player', now, events);
  syncConditionalTimers(s);
  return { ok: true, events };
}

/** Clicking the ghost (8.3): reset and start a new egg. `forcedType` is a debug option. */
export function sendGhostToHeaven(s: GameState, now: number, forcedType?: PetType): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'dead') return refuse('not-dead', events);
  startNextGeneration(s, now, events, forcedType);
  return { ok: true, events };
}

/**
 * Called by the UI once the natural-death farewell animation (8.2) has played:
 * reset and start a new egg. `forcedType` is a debug option.
 */
export function finishDeparture(s: GameState, now: number, forcedType?: PetType): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'departed') return refuse('not-departed', events);
  startNextGeneration(s, now, events, forcedType);
  return { ok: true, events };
}

/** Called by the UI once the hatching animation has played. */
export function ackHatchAnimation(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (!s.hatchAnimationPending) return refuse('no-hatch-animation', events);
  s.hatchAnimationPending = false;
  return { ok: true, events };
}

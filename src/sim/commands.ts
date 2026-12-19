import { abortAction, actionStatus, beginAction } from './actions';
import { bedEnergyLimit, isBusy } from './conditions';
import { TIRED_WAKE_HAPPINESS, TIRED_WAKE_MAX_ENERGY, WAKE_MIN_ENERGY } from './constants';
import { birthdayPending, hatch, lookStage, startNextGeneration } from './lifecycle';
import { advanceTo } from './simulate';
import { checkAutoWake, checkAwayBedtime, enterBed, leaveBed } from './sleep';
import { changeStat } from './stats';
import { syncConditionalTimers } from './timers';
import type { ActionId, CommandResult, GameState, PetType, RefusalReason, SimEvent } from './types';

// Player commands. Each one first catches the simulation up to `now`, then applies.

/**
 * Refusals that don't play the head shake (spec 5.2): the action isn't offered at all
 * (not alive, busy, asleep), it is greyed out (cooldown, not enough money), or the command has
 * nothing to act on.
 */
const NO_HEAD_SHAKE: ReadonlySet<RefusalReason> = new Set<RefusalReason>([
  'not-alive',
  'busy',
  'asleep',
  'cooldown',
  'not-enough-money',
  'too-young',
  'not-busy',
  'already-in-bed',
  'not-in-bed',
  'not-dead',
  'not-departed',
  'no-hatch-animation',
  'not-egg',
  'no-birthday',
]);

export function isHeadShake(reason: RefusalReason): boolean {
  return !NO_HEAD_SHAKE.has(reason);
}

function refuse(reason: RefusalReason, events: SimEvent[]): CommandResult {
  return { ok: false, reason, headShake: isHeadShake(reason), events };
}

/** Sleep in bed (5.4): only when awake, not busy, and Energy < 3 (< 1 during a coffee rush). */
export function goToBed(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  if (s.inBed) return refuse('already-in-bed', events);
  if (isBusy(s)) return refuse('busy', events);
  if (s.stats.energy >= bedEnergyLimit(s)) return refuse('energy-too-high', events);
  enterBed(s, 'player', now, events);
  syncConditionalTimers(s);
  return { ok: true, events };
}

/** Waking the pet while still tired (Energy <= 2) costs Happiness (4.5). Not for auto-wake. */
function tiredWakePenalty(s: GameState): void {
  if (s.stats.energy <= TIRED_WAKE_MAX_ENERGY) changeStat(s, 'happiness', TIRED_WAKE_HAPPINESS);
}

/** Wake up (4.5): the player can only wake the pet when Energy ≥ 0.5. Costs Happiness at Energy <= 2. */
export function wakeUp(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  if (!s.inBed) return refuse('not-in-bed', events);
  if (s.stats.energy < WAKE_MIN_ENERGY) return refuse('energy-too-low', events);
  tiredWakePenalty(s);
  leaveBed(s, 'player', now, events);
  syncConditionalTimers(s);
  return { ok: true, events };
}

/** Start an action (section 5). Costs and effects apply when it completes. */
export function startAction(s: GameState, now: number, id: ActionId): CommandResult {
  const events = advanceTo(s, now);
  const status = actionStatus(s, now, id);
  switch (status.kind) {
    case 'unavailable':
    case 'refused':
      return refuse(status.reason, events);
    case 'cooldown':
      return refuse('cooldown', events);
    case 'unaffordable':
      return refuse('not-enough-money', events);
    case 'available':
      beginAction(s, id, now, events);
      return { ok: true, events };
  }
}

/**
 * Cancel the action in progress: no effect, no cost, no cooldown. A bath keeps the Hygiene
 * already earned. A power nap follows the wake rules (Energy ≥ 0.5, Happiness cost at Energy <= 2).
 */
export function cancelAction(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  if (!s.action) return refuse('not-busy', events);
  if (s.action.id === 'powerNap') {
    if (s.stats.energy < WAKE_MIN_ENERGY) return refuse('energy-too-low', events);
    tiredWakePenalty(s);
  }
  abortAction(s, now, events);
  return { ok: true, events };
}

/**
 * The player leaves (`away` true: the page is hidden or closed) or returns (false). Never refused.
 * Leaving puts a tired pet to bed at once (Energy ≤ 0.5, awake, not busy); returning lets a held
 * auto-wake that is due happen now (4.5).
 */
export function setAway(s: GameState, now: number, away: boolean): CommandResult {
  const events = advanceTo(s, now);
  s.away = away;
  if (s.phase === 'alive') {
    if (away) checkAwayBedtime(s, now, events);
    else checkAutoWake(s, now, events);
    syncConditionalTimers(s);
  }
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
 * reset and start a new egg, which inherits the old pet's trained stats (8.4).
 * `forcedType` is a debug option.
 */
export function finishDeparture(s: GameState, now: number, forcedType?: PetType): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'departed') return refuse('not-departed', events);
  startNextGeneration(s, now, events, forcedType, true);
  return { ok: true, events };
}

/**
 * The player hatches the egg early (8.1: tapping the bag): the pet is born now, as if its 30 s were
 * up. Refused (no head shake) once it has hatched.
 */
export function hatchNow(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'egg') return refuse('not-egg', events);
  hatch(s, events, now);
  return { ok: true, events };
}

/** Called by the UI once the hatching animation has played. */
export function ackHatchAnimation(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (!s.hatchAnimationPending) return refuse('no-hatch-animation', events);
  s.hatchAnimationPending = false;
  return { ok: true, events };
}

/**
 * Called by the UI once a birthday cake has played (8.5): the next waiting age step is celebrated,
 * so its look shows (7.3) and its passive rules start (4). One step per call: with both waiting, the second needs its own cake.
 * Refused (no head shake) when no cake is waiting, a dead or departed pet's included.
 */
export function celebrateBirthday(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (!birthdayPending(s)) return refuse('no-birthday', events);
  s.birthdaysCelebrated += 1;
  events.push({ type: 'birthdayCelebrated', at: now, stage: lookStage(s) });
  syncConditionalTimers(s); // the rules of the new step start now
  return { ok: true, events };
}

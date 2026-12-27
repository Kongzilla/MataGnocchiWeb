import {
  abortAction,
  actionStatus,
  beginAction,
  beginCookedMeal,
  bedStatus,
  gainHappiness,
  joinsQueue,
  plateOffers,
  startNextQueued,
  statusRefusal,
} from './actions';
import { isBusy, isMinigame } from './conditions';
import { MINUTE_MS, PETTING, TIRED_WAKE_HAPPINESS, TIRED_WAKE_MAX_ENERGY, WAKE_MIN_ENERGY } from './constants';
import { seeSneezing } from './illness';
import { birthdayPending, hatch, lookStage, startNextGeneration } from './lifecycle';
import { beginMinigame, finishMinigame } from './minigames';
import { randomInt } from './rng';
import { advanceTo } from './simulate';
import { checkAwayBedtime, enterBed, leaveBed } from './sleep';
import { changeStat } from './stats';
import { syncConditionalTimers } from './timers';
import type {
  ChoiceId,
  CommandResult,
  CookedDish,
  GameState,
  MinigameResult,
  PetType,
  QueueItem,
  RefusalReason,
  SimEvent,
} from './types';

// Player commands. Each one first catches the simulation up to `now`, then applies.

/**
 * Refusals that don't play the head shake (spec 5.2): the action isn't offered at all
 * (not alive, busy, asleep), it is greyed out (cooldown, not enough money, the queue), or the command has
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
  'not-playing',
  'queue-full',
  'already-queued',
  'not-queued',
  'already-in-bed',
  'not-in-bed',
  'not-dead',
  'not-departed',
  'no-hatch-animation',
  'not-egg',
  'no-birthday',
  'petted-lately',
]);

export function isHeadShake(reason: RefusalReason): boolean {
  return !NO_HEAD_SHAKE.has(reason);
}

function refuse(reason: RefusalReason, events: SimEvent[]): CommandResult {
  return { ok: false, reason, headShake: isHeadShake(reason), events };
}

/** Add to the queue (5.1). The caller has checked that it can join. */
function enqueue(s: GameState, now: number, item: QueueItem, events: SimEvent[]): void {
  s.queue.push(item);
  events.push({ type: 'actionQueued', at: now, action: item });
}

/**
 * Sleep in bed (5.4): only when awake, not busy, and Energy < 3 (< 1 during a coffee rush). While an
 * adult is busy, the bed joins the queue instead (5.1).
 */
export function goToBed(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.inBed && s.phase === 'alive') return refuse('already-in-bed', events);
  const status = bedStatus(s);
  if (status.kind !== 'available') return refuse(statusRefusal(status), events);
  if (joinsQueue(s)) enqueue(s, now, 'bed', events);
  else enterBed(s, 'player', now, events);
  syncConditionalTimers(s);
  return { ok: true, events };
}

/** Waking the pet while still tired (Energy <= 2) costs Happiness (4.5). Not for auto-wake. */
function tiredWakePenalty(s: GameState): void {
  if (s.stats.energy <= TIRED_WAKE_MAX_ENERGY) changeStat(s, 'happiness', TIRED_WAKE_HAPPINESS);
}

/**
 * Wake up (4.5): the player can only wake the pet when Energy ≥ 0.5. Costs Happiness at Energy <= 2. The
 * next waiting action then starts (5.1).
 */
export function wakeUp(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  if (!s.inBed) return refuse('not-in-bed', events);
  if (s.stats.energy < WAKE_MIN_ENERGY) return refuse('energy-too-low', events);
  tiredWakePenalty(s);
  leaveBed(s, 'player', now, events);
  syncConditionalTimers(s);
  startNextQueued(s, now, events);
  return { ok: true, events };
}

/**
 * The player petted the pet (4.3): Happiness, within the type's cap, then a hidden wait. Awake and free, or asleep in
 * bed. The UI counts the taps and plays the reaction, which shows during the wait too.
 */
export function petThePet(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  if (isBusy(s)) return refuse('busy', events);
  if (s.pettingReadyAt !== null && now < s.pettingReadyAt) return refuse('petted-lately', events);
  gainHappiness(s, PETTING.happiness);
  s.pettingReadyAt = now + randomInt(s, PETTING.waitMin.min, PETTING.waitMin.max) * MINUTE_MS;
  events.push({ type: 'petted', at: now });
  syncConditionalTimers(s);
  return { ok: true, events };
}

/**
 * Start an action (section 5), or add it to the queue while an adult is busy or in bed (5.1). Costs and effects
 * apply when it completes. A minigame starts too, but never waits: `endMinigame` ends it.
 */
export function startAction(s: GameState, now: number, id: ChoiceId): CommandResult {
  const events = advanceTo(s, now);
  const status = actionStatus(s, now, id);
  if (status.kind !== 'available') return refuse(statusRefusal(status), events);
  if (isMinigame(id)) beginMinigame(s, id, now, events);
  else if (joinsQueue(s)) enqueue(s, now, id, events);
  else beginAction(s, id, now, events);
  return { ok: true, events };
}

/**
 * Remove the waiting action at `index` (5.1). `shownStart` is the start of the running action the
 * player saw when choosing it (null: none): if another one has started since, the waiting ones have
 * moved, so nothing is removed.
 */
export function unqueueAction(s: GameState, now: number, index: number, shownStart: number | null): CommandResult {
  const events = advanceTo(s, now);
  const action = s.queue[index];
  if (action === undefined || (s.action?.startedAt ?? null) !== shownStart) return refuse('not-queued', events);
  s.queue.splice(index, 1);
  events.push({ type: 'actionUnqueued', at: now, action, cause: 'player' });
  return { ok: true, events };
}

/**
 * Cancel the action in progress: no effect, no cost, no cooldown. A bath keeps the Hygiene
 * already earned. A power nap follows the wake rules (Energy ≥ 0.5, Happiness cost at Energy <= 2). The
 * next waiting action then starts (5.1). `shownStart` is the start of the action the player saw when
 * choosing Cancel: if it has ended since, nothing is cancelled.
 */
export function cancelAction(s: GameState, now: number, shownStart?: number): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  if (!s.action || (shownStart ?? s.action.startedAt) !== s.action.startedAt) return refuse('not-busy', events);
  if (s.action.id === 'powerNap') {
    if (s.stats.energy < WAKE_MIN_ENERGY) return refuse('energy-too-low', events);
    tiredWakePenalty(s);
  }
  abortAction(s, now, events);
  return { ok: true, events };
}

/**
 * End the running minigame (5.1) with its result: the player finished it, or cancelled it. `startedAt` is
 * the start of the game the player saw: if it has ended since, nothing happens. The kitchen has no result: it is
 * cancelled here, or `eatCooked` serves its dish.
 */
export function endMinigame(s: GameState, now: number, startedAt: number, result: MinigameResult): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  const game = s.minigame;
  if (game?.startedAt !== startedAt || (game.id === 'cooking' && result !== 'cancelled')) {
    return refuse('not-playing', events);
  }
  finishMinigame(s, now, result, events);
  return { ok: true, events };
}

/**
 * Eat what is on the plate (5.3): the kitchen closes, and the pet starts eating at the same moment, so nothing that
 * waits for it to be free (a birthday cake, a collapse) comes in between. `startedAt`: as for `endMinigame`.
 */
export function eatCooked(s: GameState, now: number, startedAt: number, dish: CookedDish): CommandResult {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return refuse('not-alive', events);
  if (s.minigame?.id !== 'cooking' || s.minigame.startedAt !== startedAt) return refuse('not-playing', events);
  if (!plateOffers(s)[dish.step - 1]!.affordable) return refuse('not-enough-money', events);
  s.minigame = null;
  events.push({ type: 'mealCooked', at: now, dish });
  beginCookedMeal(s, dish, now, events);
  return { ok: true, events };
}

/**
 * The player leaves (`away` true: the page is hidden or closed) or returns (false). Never refused.
 * Leaving doesn't cancel a running minigame: the UI does, after 3 min without input (5.1). It puts a tired pet to bed at once (Energy ≤ 0.5, awake, not busy, 4.5), and an action held by
 * a waiting cake (8.5) starts then (5.1). Returning lets an illness on its way strike (4.10).
 */
export function setAway(s: GameState, now: number, away: boolean): CommandResult {
  const events = advanceTo(s, now);
  s.away = away;
  if (!away) seeSneezing(s, now);
  if (away && s.phase === 'alive') {
    checkAwayBedtime(s, now, events);
    syncConditionalTimers(s);
    startNextQueued(s, now, events);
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
 * so its look shows (7.3) and its passive rules start (4), then the action it held back starts (5.1). One
 * step per call: with both waiting, the second needs its own cake.
 * Refused (no head shake) when no cake is waiting, a dead or departed pet's included.
 */
export function celebrateBirthday(s: GameState, now: number): CommandResult {
  const events = advanceTo(s, now);
  if (!birthdayPending(s)) return refuse('no-birthday', events);
  s.birthdaysCelebrated += 1;
  events.push({ type: 'birthdayCelebrated', at: now, stage: lookStage(s) });
  syncConditionalTimers(s); // the rules of the new step start now
  startNextQueued(s, now, events);
  return { ok: true, events };
}

import { isAsleep, isBusy } from './conditions';
import { AUTO_WAKE_DELAY_MIN, AWAY_BEDTIME_MAX_ENERGY, H5_EXHAUSTED_LOSS, RANDOM_SLEEP_CHANCE } from './constants';
import { clearQueue } from './queue';
import { randomFloat, randomInt } from './rng';
import { changeStat, energyCap } from './stats';
import { stepTimer } from './timers';
import type { GameState, SimEvent, SleepCause, WakeCause } from './types';

export function enterBed(s: GameState, cause: SleepCause, at: number, events: SimEvent[]): void {
  s.inBed = true;
  s.autoWakeAtMinute = null;
  events.push({ type: 'fellAsleep', at, cause });
  // Every sleep in bed goes through here: only the one the player chose keeps the queue (5.1).
  if (cause !== 'player') clearQueue(s, at, events);
}

export function leaveBed(s: GameState, cause: WakeCause, at: number, events: SimEvent[]): void {
  s.inBed = false;
  s.autoWakeAtMinute = null;
  events.push({ type: 'wokeUp', at, cause });
}

/**
 * Collapse (4.5): when Energy has reached 0, lose 1 Health (H5, once) and fall asleep in bed.
 * If busy with an action, the collapse waits until it completes.
 */
export function checkCollapse(s: GameState, at: number, events: SimEvent[]): void {
  if (!s.pendingCollapse || isBusy(s)) return;
  s.pendingCollapse = false;
  changeStat(s, 'health', -H5_EXHAUSTED_LOSS);
  events.push({ type: 'collapsed', at });
  if (!s.inBed) enterBed(s, 'collapse', at, events);
}

/**
 * Away bedtime (4.5): while the player is away, an awake pet that isn't busy goes to bed on its own at
 * Energy ≤ 0.5, without collapsing. A pending collapse comes first (it puts the pet in bed itself). A
 * pet whose next turn is the bed is left to it (`startNextQueued`), so what waits behind stays (5.1).
 */
export function checkAwayBedtime(s: GameState, at: number, events: SimEvent[]): void {
  if (!s.away || s.phase !== 'alive' || s.pendingCollapse || isAsleep(s) || isBusy(s)) return;
  if (s.queue[0] === 'bed') return;
  if (s.stats.energy <= AWAY_BEDTIME_MAX_ENERGY) enterBed(s, 'away', at, events);
}

/**
 * Auto-wake (4.5): in bed with Energy at its cap, wake after a random 180–300 min delay counted from
 * the moment Energy reached it (a cap dropping onto the Energy counts). Not limited by the player's
 * waking rule. Held while the player is away: a wake that is due then happens when they return.
 */
export function checkAutoWake(s: GameState, at: number, events: SimEvent[]): void {
  if (!s.inBed) return;
  if (s.stats.energy < energyCap(s)) {
    s.autoWakeAtMinute = null;
    return;
  }
  if (s.autoWakeAtMinute === null) {
    s.autoWakeAtMinute = s.minutesAlive + randomInt(s, AUTO_WAKE_DELAY_MIN.min, AUTO_WAKE_DELAY_MIN.max);
  }
  if (!s.away && s.minutesAlive >= s.autoWakeAtMinute) leaveBed(s, 'auto', at, events);
}

/**
 * Random sleep (4.3): Happiness < 1, awake, not busy and Energy below its cap → 10% chance every
 * 60 min to go to bed. A roll that can't apply is skipped (no random number drawn).
 */
export function checkRandomSleep(s: GameState, at: number, events: SimEvent[]): void {
  if (!stepTimer(s, 'randomSleep')) return;
  if (isAsleep(s) || isBusy(s) || s.stats.energy >= energyCap(s)) return;
  if (randomFloat(s) < RANDOM_SLEEP_CHANCE) enterBed(s, 'random', at, events);
}

import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  MINUTE_MS,
  POWER_NAP,
  actionStatus,
  advanceTo,
  bedStatus,
  cancelAction,
  celebrateBirthday,
  createGame,
  debugNewEgg,
  debugSetField,
  goToBed,
  isHeadShake,
  queueSlots,
  setAway,
  startAction,
  unqueueAction,
  wakeUp,
} from '../../src/sim';
import type { ActionId, DebugField, GameState, SimEvent } from '../../src/sim';
import { enterBed } from '../../src/sim/sleep';
import { T0, adult, at, begin, pet, petWithCakes, setStats } from '../helpers';

// The action queue (spec 5.1): what can be queued, removed, and what clears or cuts the queue.

const WELL = { hunger: 4, happiness: 3, hygiene: 5, energy: 3, health: 4, money: 20 } as const;

/** Queue the bed (accepted). */
function queueBed(s: GameState): void {
  const r = goToBed(s, s.lastSeenAt);
  if (!r.ok) throw new Error(`bed not queued: ${r.reason}`);
}

/** Queue `ids` behind the running action, at the current time (all must be accepted). */
function queue(s: GameState, ...ids: ActionId[]): void {
  for (const id of ids) {
    const r = startAction(s, s.lastSeenAt, id);
    if (!r.ok) throw new Error(`${id} not queued: ${r.reason}`);
  }
}

const unqueued = (events: SimEvent[]) => events.filter((e) => e.type === 'actionUnqueued');

describe('5.1 How many actions can wait', () => {
  it('none before the adult cake, even at 20 years or at Intelligence 5', () => {
    expect(queueSlots(pet('regular', { intelligence: 5 }))).toBe(0);
    expect(queueSlots(petWithCakes('regular', 0, { age: 20, intelligence: 5 }))).toBe(0);
  });

  it.each([
    [0, 1],
    [3.5, 1],
    [4, 2],
    [5, 2],
  ])('from the adult cake, at Intelligence %f: %i', (intelligence, slots) => {
    expect(queueSlots(adult('regular', { intelligence }))).toBe(slots);
    expect(queueSlots(petWithCakes('regular', 2, { age: 50, intelligence }))).toBe(slots);
  });

  it('none for an egg', () => {
    expect(queueSlots(createGame(1, T0))).toBe(0);
  });
});

describe('5.1 Queuing an action', () => {
  it('while an adult is busy, the action waits: nothing else changes', () => {
    const s = adult('regular', WELL);
    const t = at(s, 1);
    begin(s, t, 'reading');
    const running = structuredClone(s.action);
    const r = startAction(s, t + 5, 'walk');
    expect(r).toEqual({ ok: true, events: [{ type: 'actionQueued', at: t + 5, action: 'walk' }] });
    expect(s.queue).toEqual(['walk']);
    expect(s.action).toEqual(running);
  });

  it('a young pet is busy, as before', () => {
    const s = pet('regular', WELL);
    begin(s, at(s, 1), 'reading');
    expect(actionStatus(s, at(s, 1), 'walk')).toEqual({ kind: 'unavailable', reason: 'busy' });
    expect(startAction(s, at(s, 1), 'walk')).toMatchObject({ ok: false, reason: 'busy', headShake: false });
    expect(s.queue).toEqual([]);
  });

  it('full: every other action is unavailable, with no head shake', () => {
    const s = adult('regular', { ...WELL, intelligence: 4 });
    begin(s, at(s, 1), 'reading');
    queue(s, 'walk');
    expect(actionStatus(s, s.lastSeenAt, 'bath')).toEqual({ kind: 'available' });
    queue(s, 'bath');
    expect(s.queue).toEqual(['walk', 'bath']);
    expect(actionStatus(s, s.lastSeenAt, 'salad')).toEqual({ kind: 'unavailable', reason: 'queue-full' });
    expect(startAction(s, s.lastSeenAt, 'salad')).toMatchObject({ ok: false, reason: 'queue-full', headShake: false });
    expect(s.queue).toEqual(['walk', 'bath']);
  });

  it('the same action can wait twice if it has no cooldown, not if it has one', () => {
    const s = adult('regular', { ...WELL, intelligence: 4 });
    begin(s, at(s, 1), 'salad');
    queue(s, 'salad', 'salad');
    expect(s.queue).toEqual(['salad', 'salad']);

    const b = adult('regular', { ...WELL, intelligence: 4 });
    begin(b, at(b, 1), 'reading');
    const taken = { kind: 'unavailable', reason: 'already-queued' };
    expect(actionStatus(b, b.lastSeenAt, 'reading')).toEqual(taken); // running
    queue(b, 'walk');
    expect(actionStatus(b, b.lastSeenAt, 'walk')).toEqual(taken); // waiting
    expect(startAction(b, b.lastSeenAt, 'walk')).toMatchObject({
      ok: false,
      reason: 'already-queued',
      headShake: false,
    });
  });

  describe('a cooldown', () => {
    /** An adult whose hands were just washed: 15 min of cooldown. */
    const washed = (values: Partial<Record<DebugField, number>> = {}): GameState => {
      const s = adult('regular', { ...WELL, ...values });
      advanceTo(s, begin(s, at(s, 1), 'washHands'));
      return s;
    };
    const running = (s: GameState) => ({ kind: 'cooldown', readyAt: s.cooldownUntil.washHands });

    it('still running at its turn: greyed out as usual, full queue or not', () => {
      const s = washed();
      begin(s, s.lastSeenAt, 'reading'); // 12 min
      expect(actionStatus(s, s.lastSeenAt, 'washHands')).toEqual(running(s));
      expect(startAction(s, s.lastSeenAt, 'washHands')).toMatchObject({ ok: false, reason: 'cooldown' });
      queue(s, 'bath');
      expect(actionStatus(s, s.lastSeenAt, 'washHands')).toEqual(running(s));
    });

    it('over by its turn: it can wait, from the exact moment the running one ends late enough', () => {
      const s = washed();
      const end = begin(s, s.lastSeenAt, 'deskJob'); // 15 min
      expect(s.cooldownUntil.washHands).toBe(end);
      expect(actionStatus(s, s.lastSeenAt, 'washHands')).toEqual({ kind: 'available' });
      s.cooldownUntil.washHands = end + 1;
      expect(actionStatus(s, s.lastSeenAt, 'washHands')).toEqual(running(s));
    });

    it('counts the actions already waiting before it', () => {
      const s = washed({ intelligence: 4 });
      begin(s, s.lastSeenAt, 'reading');
      queue(s, 'walk'); // 12 + 3 min
      expect(actionStatus(s, s.lastSeenAt, 'washHands')).toEqual({ kind: 'available' });
    });

    it('never counts behind the bed: nobody knows how long the pet sleeps', () => {
      const s = washed({ intelligence: 4, energy: 2 });
      begin(s, s.lastSeenAt, 'salad');
      queueBed(s);
      expect(actionStatus(s, s.lastSeenAt, 'washHands')).toEqual({ kind: 'available' });
      const asleep = washed({ energy: 2 });
      goToBed(asleep, asleep.lastSeenAt);
      expect(actionStatus(asleep, asleep.lastSeenAt, 'washHands')).toEqual({ kind: 'available' });
    });

    it('a burger before a workout takes its 2 h off it, once', () => {
      const cooling = (leftMs: number): GameState => {
        const s = adult('regular', WELL);
        s.cooldownUntil.workout = at(s, 1) + leftMs;
        begin(s, at(s, 1), 'burger'); // 30 s
        return s;
      };
      const s = cooling(2 * HOUR_MS);
      expect(actionStatus(s, s.lastSeenAt, 'workout')).toEqual({ kind: 'available' });
      s.workoutCutCooldownEnd = s.cooldownUntil.workout!; // already cut
      expect(actionStatus(s, s.lastSeenAt, 'workout').kind).toBe('cooldown');
      const long = cooling(2 * HOUR_MS + 2 * MINUTE_MS);
      setStats(long, { intelligence: 4 });
      queue(long, 'burger'); // a second burger can't cut it again
      expect(actionStatus(long, long.lastSeenAt, 'workout').kind).toBe('cooldown');
    });

    it('the same action again: once the cooldown it will start is over', () => {
      const s = adult('regular', { ...WELL, intelligence: 4, energy: 2 });
      begin(s, at(s, 1), 'washHands');
      queue(s, 'reading');
      const taken = { kind: 'unavailable', reason: 'already-queued' };
      expect(actionStatus(s, s.lastSeenAt, 'washHands')).toEqual(taken); // 12 min later: too soon
      unqueueAction(s, s.lastSeenAt, 0, s.action!.startedAt);
      queue(s, 'deskJob'); // 15 min later
      expect(actionStatus(s, s.lastSeenAt, 'washHands')).toEqual({ kind: 'available' });

      const b = adult('regular', { ...WELL, intelligence: 4, energy: 2 });
      begin(b, at(b, 1), 'reading');
      queueBed(b);
      expect(actionStatus(b, b.lastSeenAt, 'reading')).toEqual({ kind: 'available' });
    });
  });

  it('too expensive right now: greyed out, unless a job before it can pay for it', () => {
    const poor = { kind: 'unaffordable', cost: 4 };
    const s = adult('regular', { ...WELL, intelligence: 4, money: 2 });
    begin(s, at(s, 1), 'reading');
    expect(actionStatus(s, s.lastSeenAt, 'burger')).toEqual(poor);
    queue(s, 'busking');
    expect(actionStatus(s, s.lastSeenAt, 'burger')).toEqual({ kind: 'available' });
    for (const job of ['deskJob', 'manualLabor', 'busking'] as const) {
      const w = adult('regular', { ...WELL, money: 0 });
      begin(w, at(w, 1), job);
      expect(actionStatus(w, w.lastSeenAt, 'burger'), job).toEqual({ kind: 'available' });
    }
  });

  it('the price counts against the money now, not what is running or waiting', () => {
    const s = adult('regular', { ...WELL, hunger: 1, money: 4 });
    begin(s, at(s, 1), 'burger');
    queue(s, 'burger');
    expect(s.queue).toEqual(['burger']);
  });

  it('what the pet would refuse right now can wait: it is only checked at its turn', () => {
    const s = adult('regular', { ...WELL, hunger: 5 });
    expect(actionStatus(s, at(s, 0), 'burger').kind).toBe('refused');
    begin(s, at(s, 1), 'workout');
    expect(actionStatus(s, at(s, 1), 'burger')).toEqual({ kind: 'available' });
    queue(s, 'burger');
    expect(s.queue).toEqual(['burger']);
  });

  it('a power nap can wait, and actions can wait behind a power nap', () => {
    const s = adult('regular', { ...WELL, intelligence: 4 });
    begin(s, at(s, 1), 'reading');
    queue(s, 'powerNap');
    const napping = adult('regular', WELL);
    begin(napping, at(napping, 1), 'powerNap');
    queue(napping, 'walk');
    expect(napping.queue).toEqual(['walk']);
  });

  describe('the bed', () => {
    it('can wait too, whatever the Energy, once', () => {
      const s = adult('regular', { ...WELL, energy: 5, intelligence: 4 });
      begin(s, at(s, 1), 'reading');
      expect(bedStatus(s)).toEqual({ kind: 'available' });
      const now = s.lastSeenAt + 5;
      expect(goToBed(s, now)).toEqual({ ok: true, events: [{ type: 'actionQueued', at: now, action: 'bed' }] });
      expect(s.inBed).toBe(false);
      expect(s.queue).toEqual(['bed']);
      expect(bedStatus(s)).toEqual({ kind: 'unavailable', reason: 'already-queued' });
      expect(goToBed(s, now)).toMatchObject({ ok: false, reason: 'already-queued', headShake: false });
      expect(unqueueAction(s, now, 0, s.action!.startedAt)).toMatchObject({ ok: true });
      expect(s.queue).toEqual([]);
    });

    it('not when the queue is full, nor while a young pet is busy', () => {
      const s = adult('regular', WELL);
      begin(s, at(s, 1), 'reading');
      queue(s, 'walk');
      expect(bedStatus(s)).toEqual({ kind: 'unavailable', reason: 'queue-full' });
      expect(goToBed(s, s.lastSeenAt)).toMatchObject({ ok: false, reason: 'queue-full', headShake: false });
      const young = pet('regular', WELL);
      begin(young, at(young, 1), 'reading');
      expect(bedStatus(young)).toEqual({ kind: 'unavailable', reason: 'busy' });
      expect(goToBed(young, young.lastSeenAt)).toMatchObject({ ok: false, reason: 'busy' });
    });

    it('for a free pet: allowed or refused as usual, and not offered in bed', () => {
      const s = adult('regular', { ...WELL, energy: 2.5 });
      expect(bedStatus(s)).toEqual({ kind: 'available' });
      setStats(s, { energy: 3 });
      expect(bedStatus(s)).toEqual({ kind: 'refused', reason: 'energy-too-high' });
      setStats(s, { energy: 2 });
      goToBed(s, s.lastSeenAt);
      expect(bedStatus(s)).toEqual({ kind: 'unavailable', reason: 'asleep' });
      expect(bedStatus(createGame(1, T0))).toEqual({ kind: 'unavailable', reason: 'not-alive' });
    });
  });

  it('in bed, actions wait for the pet to wake up, from the adult cake only', () => {
    const s = adult('regular', { ...WELL, energy: 2 });
    goToBed(s, at(s, 1));
    queue(s, 'salad');
    expect(s.inBed).toBe(true);
    expect(s.queue).toEqual(['salad']);
    expect(unqueueAction(s, s.lastSeenAt, 0, null).ok).toBe(true);
    const young = pet('regular', { ...WELL, energy: 2 });
    goToBed(young, at(young, 1));
    expect(actionStatus(young, young.lastSeenAt, 'walk')).toEqual({ kind: 'unavailable', reason: 'asleep' });
  });
});

describe('5.1 Removing a waiting action', () => {
  function queued(): GameState {
    const s = adult('regular', { ...WELL, intelligence: 4 });
    begin(s, at(s, 1), 'reading');
    queue(s, 'walk', 'bath');
    return s;
  }

  it('removes the one at that place', () => {
    const first = queued();
    const now = first.lastSeenAt + 3;
    expect(unqueueAction(first, now, 0, first.action!.startedAt)).toEqual({
      ok: true,
      events: [{ type: 'actionUnqueued', at: now, action: 'walk', cause: 'player' }],
    });
    expect(first.queue).toEqual(['bath']);
    const second = queued();
    unqueueAction(second, now, 1, second.action!.startedAt);
    expect(second.queue).toEqual(['walk']);
  });

  it('does nothing when that place is empty', () => {
    const s = queued();
    for (const index of [-1, 2, 0.5]) {
      const r = unqueueAction(s, s.lastSeenAt, index, s.action!.startedAt);
      expect(r, String(index)).toMatchObject({ ok: false, reason: 'not-queued', headShake: false });
    }
    expect(s.queue).toEqual(['walk', 'bath']);
  });

  it('does nothing when the action shown as running is no longer the one', () => {
    const s = queued();
    for (const shown of [null, s.action!.startedAt - 1]) {
      expect(unqueueAction(s, s.lastSeenAt, 0, shown)).toMatchObject({ ok: false, reason: 'not-queued' });
    }
    expect(s.queue).toEqual(['walk', 'bath']);
  });
});

describe('5.1 What clears or cuts the queue', () => {
  it('none of the refusals shakes the head', () => {
    for (const reason of ['queue-full', 'already-queued', 'not-queued'] as const)
      expect(isHeadShake(reason)).toBe(false);
  });

  it('a collapse when the action ends clears it', () => {
    const s = adult('regular', { ...WELL, energy: 0.5, intelligence: 4 });
    const end = begin(s, at(s, 1), 'deskJob');
    queue(s, 'walk', 'bath');
    const events = advanceTo(s, end);
    expect(s.inBed).toBe(true);
    expect(s.queue).toEqual([]);
    expect(unqueued(events)).toEqual([
      { type: 'actionUnqueued', at: end, action: 'walk', cause: 'cleared' },
      { type: 'actionUnqueued', at: end, action: 'bath', cause: 'cleared' },
    ]);
  });

  it('a random sleep and the away bedtime clear it, the bed the player chose does not', () => {
    for (const cause of ['collapse', 'random', 'away', 'player'] as const) {
      const s = adult('regular', { ...WELL, energy: 0.5 });
      s.queue = ['walk'];
      enterBed(s, cause, at(s, 1), []);
      expect(s.queue, cause).toEqual(cause === 'player' ? ['walk'] : []);
    }
  });

  it('waking up does not', () => {
    const s = adult('regular', { ...WELL, energy: 2, intelligence: 4 });
    goToBed(s, at(s, 1));
    queue(s, 'reading', 'walk');
    const r = wakeUp(s, s.lastSeenAt + 1);
    expect(r.ok && unqueued(r.events)).toEqual([]);
  });

  it('a death from health clears it', () => {
    const s = adult('regular', { ...WELL, health: 0.5, hygiene: 0 });
    begin(s, at(s, 1), 'powerNap');
    s.timers.filthy = 151_200 - 1;
    queue(s, 'salad');
    const events = advanceTo(s, at(s, 3));
    expect(s.phase).toBe('dead');
    expect(s.queue).toEqual([]);
    expect(unqueued(events)).toMatchObject([{ action: 'salad', cause: 'cleared' }]);
  });

  it('a natural death clears it', () => {
    const s = adult('regular', { ...WELL, age: 99 });
    begin(s, at(s, 1), 'powerNap');
    queue(s, 'salad');
    s.naturalDeathAtMinute = s.minutesAlive + 1;
    advanceTo(s, s.lastSeenAt + 2 * MINUTE_MS);
    expect(s.phase).toBe('departed');
    expect(s.queue).toEqual([]);
  });

  it('a new egg starts with none', () => {
    const s = adult('regular', WELL);
    begin(s, at(s, 1), 'reading');
    queue(s, 'walk');
    debugNewEgg(s, s.lastSeenAt);
    expect(s.queue).toEqual([]);
  });

  it('a power nap does not', () => {
    const s = adult('regular', { ...WELL, intelligence: 4 });
    begin(s, at(s, 1), 'powerNap');
    queue(s, 'walk');
    advanceTo(s, s.lastSeenAt + POWER_NAP.durationMs - MINUTE_MS);
    expect(s.queue).toEqual(['walk']);
  });

  it('Intelligence dropping below 4 in a minute step removes the second one', () => {
    const s = petWithCakes('regular', 2, { age: 50, ...WELL, intelligence: 4 });
    begin(s, at(s, 1), 'reading');
    queue(s, 'walk', 'bath');
    s.timers.intelligenceDecay = 151_200 - 1;
    const events = advanceTo(s, at(s, 2));
    expect(s.stats.intelligence).toBe(3.5);
    expect(s.queue).toEqual(['walk']);
    expect(unqueued(events)).toEqual([{ type: 'actionUnqueued', at: at(s, 2), action: 'bath', cause: 'slots' }]);
  });

  it('so does a debug change, and an age back under 20 empties it', () => {
    const s = adult('regular', { ...WELL, intelligence: 4 });
    begin(s, at(s, 1), 'reading');
    queue(s, 'walk', 'bath');
    debugSetField(s, s.lastSeenAt, 'intelligence', 3.5);
    expect(s.queue).toEqual(['walk']);
    debugSetField(s, s.lastSeenAt, 'age', 19);
    expect(s.queue).toEqual([]);
  });
});

describe('5.1 An action’s turn', () => {
  const started = (events: SimEvent[]) =>
    events.flatMap((e) => (e.type === 'actionStarted' ? [[e.action, e.at] as const] : []));
  const refused = (events: SimEvent[]) => events.filter((e) => e.type === 'queueRefused');

  it('starts at the very moment the running one ends, and the next one moves up', () => {
    const s = adult('regular', { ...WELL, intelligence: 4 });
    const end = begin(s, at(s, 1) + 123, 'reading');
    queue(s, 'walk', 'bath');
    advanceTo(s, end - 1);
    expect(s.action?.id).toBe('reading');
    expect(started(advanceTo(s, end + 5_000))).toEqual([['walk', end]]);
    expect(s.action).toMatchObject({ id: 'walk', startedAt: end });
    expect(s.queue).toEqual(['bath']);
    const walkEnd = s.action!.endsAt;
    const events = advanceTo(s, walkEnd + 60_000);
    expect(started(events)).toEqual([['bath', walkEnd]]);
    expect(s.action).toBeNull();
    expect(s.queue).toEqual([]);
  });

  it('follows the state at its start: a queued reading is halved by the coffee before it', () => {
    const s = adult('regular', WELL);
    const end = begin(s, at(s, 1), 'coffee');
    queue(s, 'reading');
    advanceTo(s, end);
    expect(s.action!.endsAt - end).toBe(6 * MINUTE_MS);
  });

  it('starts when the running one is cancelled, which still costs and gives nothing', () => {
    const s = adult('regular', WELL);
    begin(s, at(s, 1), 'reading');
    queue(s, 'walk');
    const now = at(s, 1) + 777;
    const r = cancelAction(s, now);
    expect(r.ok && started(r.events)).toEqual([['walk', now]]);
    expect(s.cooldownUntil.reading).toBeUndefined();
    expect(s.queue).toEqual([]);
  });

  it('cancelling the action the player no longer sees does nothing', () => {
    const s = adult('regular', WELL);
    const end = begin(s, at(s, 1), 'salad');
    const shown = s.action!.startedAt;
    queue(s, 'walk');
    expect(cancelAction(s, end, shown)).toMatchObject({ ok: false, reason: 'not-busy', headShake: false });
    expect(s.action?.id).toBe('walk');
    expect(cancelAction(s, end + 1, s.action!.startedAt).ok).toBe(true);
    expect(s.action).toBeNull();
  });

  it('removing one at the moment it starts never removes the next one, even the same action twice', () => {
    const s = adult('regular', { ...WELL, hunger: 0, intelligence: 4 });
    const end = begin(s, at(s, 1), 'ketchup');
    const shown = s.action!.startedAt;
    queue(s, 'salad', 'salad');
    expect(unqueueAction(s, end, 0, shown)).toMatchObject({ ok: false, reason: 'not-queued' });
    expect(s.action?.id).toBe('salad');
    expect(s.queue).toEqual(['salad']);
  });

  it('refused: the pet says no, it is removed, and the next one gets its turn at once', () => {
    const s = adult('regular', { ...WELL, hunger: 3, intelligence: 4 });
    const end = begin(s, at(s, 1), 'burger');
    queue(s, 'salad', 'walk');
    const events = advanceTo(s, end);
    expect(s.stats.hunger).toBe(5);
    expect(refused(events)).toEqual([
      { type: 'queueRefused', at: end, action: 'salad', reason: 'hunger-full', headShake: true },
    ]);
    expect(started(events)).toEqual([['walk', end]]);
    expect(s.queue).toEqual([]);
  });

  it('several refused at once: each is removed, and the pet is free', () => {
    const s = adult('regular', { ...WELL, hunger: 3, intelligence: 4 });
    const end = begin(s, at(s, 1), 'burger');
    queue(s, 'salad', 'cake');
    expect(refused(advanceTo(s, end)).length).toBe(2);
    expect(s.action).toBeNull();
    expect(s.queue).toEqual([]);
  });

  it('too expensive when its turn comes: the pet says no too', () => {
    const s = adult('regular', { ...WELL, hunger: 0, money: 4 });
    const end = begin(s, at(s, 1), 'burger');
    queue(s, 'burger');
    expect(refused(advanceTo(s, end))).toEqual([
      { type: 'queueRefused', at: end, action: 'burger', reason: 'not-enough-money', headShake: true },
    ]);
    expect(s.stats.money).toBe(0);
  });

  it('an action that empties the second slot as it ends: only the first one is left to start', () => {
    const s = adult('regular', { ...WELL, hunger: 0.5, happiness: 0, intelligence: 4 });
    const end = begin(s, at(s, 1), 'ketchup');
    queue(s, 'walk', 'bath');
    const events = advanceTo(s, end);
    expect(s.stats.intelligence).toBe(3.5);
    expect(unqueued(events)).toEqual([{ type: 'actionUnqueued', at: end, action: 'bath', cause: 'slots' }]);
    expect(s.action?.id).toBe('walk');
    expect(s.queue).toEqual([]);
  });

  it('a collapse or a death as the action ends: nothing starts', () => {
    const tired = adult('regular', { ...WELL, energy: 0.5 });
    const end = begin(tired, at(tired, 1), 'deskJob');
    queue(tired, 'walk');
    expect(started(advanceTo(tired, end))).toEqual([]);
    expect(tired.inBed).toBe(true);

    const dying = adult('regular', { ...WELL, energy: 0.5, health: 1 });
    const last = begin(dying, at(dying, 1), 'deskJob');
    queue(dying, 'walk');
    expect(started(advanceTo(dying, last))).toEqual([]);
    expect(dying.phase).toBe('dead');
  });

  describe('a power nap', () => {
    it('a completed one wakes the pet up for the next action', () => {
      const s = adult('regular', WELL);
      const end = begin(s, at(s, 1), 'powerNap');
      queue(s, 'walk');
      expect(started(advanceTo(s, end))).toEqual([['walk', end]]);
    });

    it('cancelling a tired one still costs 0.5 Happiness, then the next action starts', () => {
      const s = adult('regular', { ...WELL, energy: 2 });
      begin(s, at(s, 1), 'powerNap');
      queue(s, 'walk');
      expect(cancelAction(s, s.lastSeenAt + 10).ok).toBe(true);
      expect(s.stats.happiness).toBe(WELL.happiness - 0.5);
      expect(s.action?.id).toBe('walk');
    });

    it('at Energy 0 it still can’t be cancelled, and the queue stays', () => {
      const s = adult('regular', { ...WELL, energy: 1 });
      begin(s, at(s, 1), 'powerNap');
      queue(s, 'walk');
      debugSetField(s, s.lastSeenAt, 'energy', 0);
      expect(cancelAction(s, s.lastSeenAt)).toMatchObject({ ok: false, reason: 'energy-too-low', headShake: true });
      expect(s.action?.id).toBe('powerNap');
      expect(s.queue).toEqual(['walk']);
    });
  });

  describe('the bed', () => {
    it('its turn puts the pet to bed, and the next one waits for it to wake up', () => {
      const s = adult('regular', { ...WELL, energy: 2, intelligence: 4 });
      const end = begin(s, at(s, 1) + 5, 'salad');
      queueBed(s);
      queue(s, 'reading');
      const events = advanceTo(s, end + 2 * HOUR_MS);
      expect(events).toContainEqual({ type: 'fellAsleep', at: end, cause: 'player' });
      expect(s.inBed).toBe(true);
      expect(s.queue).toEqual(['reading']);
      expect(started(events)).toEqual([]);
    });

    it('waking the pet starts the next one, at the usual cost of waking it tired', () => {
      const s = adult('regular', { ...WELL, energy: 2 });
      goToBed(s, at(s, 1));
      queue(s, 'reading');
      const now = at(s, 1) + 777;
      const r = wakeUp(s, now);
      expect(r.ok && started(r.events)).toEqual([['reading', now]]);
      expect(s.stats.happiness).toBe(WELL.happiness - 0.5);
      expect(s.queue).toEqual([]);
    });

    it('at Energy 0 the pet can’t be woken, and the queue stays', () => {
      const s = adult('regular', { ...WELL, energy: 2 });
      goToBed(s, at(s, 1));
      queue(s, 'reading');
      setStats(s, { energy: 0 });
      expect(wakeUp(s, s.lastSeenAt)).toMatchObject({ ok: false, reason: 'energy-too-low', headShake: true });
      expect(s.queue).toEqual(['reading']);
    });

    /** In bed with a reading waiting, and the auto-wake due in one minute. */
    function wakingSoon(): GameState {
      const s = adult('regular', { ...WELL, energy: 2 });
      goToBed(s, at(s, 1));
      queue(s, 'reading');
      setStats(s, { energy: 5 });
      s.autoWakeAtMinute = s.minutesAlive + 1;
      return s;
    }

    it('the auto-wake starts it in that same minute', () => {
      const s = wakingSoon();
      const events = advanceTo(s, at(s, 2) + 5_000);
      expect(events).toContainEqual({ type: 'wokeUp', at: at(s, 2), cause: 'auto' });
      expect(started(events)).toEqual([['reading', at(s, 2)]]);
    });

    it('held while the player is away, it starts when they return', () => {
      const s = wakingSoon();
      setAway(s, s.lastSeenAt, true);
      expect(started(advanceTo(s, at(s, 60)))).toEqual([]);
      expect(s.queue).toEqual(['reading']);
      expect(started(setAway(s, at(s, 60) + 9, false).events)).toEqual([['reading', at(s, 60) + 9]]);
    });

    it('a cake reached in bed plays before it', () => {
      const s = wakingSoon();
      setStats(s, { age: 50 });
      s.autoWakeAtMinute = s.minutesAlive + 1;
      expect(started(advanceTo(s, at(s, 3)))).toEqual([]);
      expect(s.inBed).toBe(false);
      expect(started(celebrateBirthday(s, at(s, 3)).events)).toEqual([['reading', at(s, 3)]]);
    });

    it('refused at Energy 3 or more: head shake, and the next one gets its turn', () => {
      const s = adult('regular', { ...WELL, energy: 4, intelligence: 4 });
      const end = begin(s, at(s, 1), 'salad');
      queueBed(s);
      queue(s, 'walk');
      const events = advanceTo(s, end);
      expect(refused(events)).toEqual([
        { type: 'queueRefused', at: end, action: 'bed', reason: 'energy-too-high', headShake: true },
      ]);
      expect(started(events)).toEqual([['walk', end]]);
    });

    it('away and tired when the action ends: the bed was next, so the rest of the queue stays', () => {
      const s = adult('regular', { ...WELL, energy: 0.5, intelligence: 4 });
      const end = begin(s, at(s, 1), 'salad');
      queueBed(s);
      queue(s, 'reading');
      setAway(s, s.lastSeenAt, true);
      expect(advanceTo(s, end)).toContainEqual({ type: 'fellAsleep', at: end, cause: 'player' });
      expect(s.queue).toEqual(['reading']);
    });
  });

  describe('a birthday cake (8.5)', () => {
    /** An adult reading, an action waiting, that turns 50 meanwhile: the old cake is waiting. */
    function cakeWaiting(values: Partial<Record<DebugField, number>> = {}): { s: GameState; end: number } {
      const s = adult('regular', WELL);
      const end = begin(s, at(s, 1), 'reading');
      queue(s, 'walk');
      setStats(s, { age: 50, ...values });
      return { s, end };
    }

    it('plays between two actions: the next one waits for it', () => {
      const { s, end } = cakeWaiting();
      expect(started(advanceTo(s, end + 5_000))).toEqual([]);
      expect(s.action).toBeNull();
      expect(s.queue).toEqual(['walk']);
      const r = celebrateBirthday(s, end + 5_500);
      expect(r.ok && started(r.events)).toEqual([['walk', end + 5_500]]);
      expect(s.queue).toEqual([]);
    });

    it('meanwhile another choice waits behind it instead of jumping ahead', () => {
      const { s, end } = cakeWaiting({ intelligence: 4 });
      advanceTo(s, end);
      expect(startAction(s, end + 1, 'bath').ok).toBe(true);
      expect(s.action).toBeNull();
      expect(s.queue).toEqual(['walk', 'bath']);
    });

    it('holds the queue as long as another cake is waiting', () => {
      const { s, end } = cakeWaiting();
      advanceTo(s, end);
      s.birthdaysCelebrated = 0; // both cakes waiting (the debug tools only)
      celebrateBirthday(s, end + 1);
      expect(s.action).toBeNull();
      expect(s.queue).toEqual(['walk']);
      celebrateBirthday(s, end + 2);
      expect(s.action?.id).toBe('walk');
    });

    it('does not hold it while the player is away', () => {
      const { s, end } = cakeWaiting();
      setAway(s, s.lastSeenAt, true);
      expect(started(advanceTo(s, end))).toEqual([['walk', end]]);
    });

    it('the player leaving lets a held action start, unless the pet goes to bed', () => {
      const { s, end } = cakeWaiting();
      advanceTo(s, end);
      const r = setAway(s, end + 9, true);
      expect(started(r.events)).toEqual([['walk', end + 9]]);

      const tired = cakeWaiting();
      advanceTo(tired.s, tired.end);
      setStats(tired.s, { energy: 0.5 });
      expect(started(setAway(tired.s, tired.end + 9, true).events)).toEqual([]);
      expect(tired.s.inBed).toBe(true);
      expect(tired.s.queue).toEqual([]);
    });

    it('a debug age that takes the cake back lets the held action start', () => {
      const { s, end } = cakeWaiting();
      advanceTo(s, end);
      setStats(s, { age: 30 });
      expect(s.action?.id).toBe('walk');
    });
  });

  it('away, it starts as usual, and a refused one is removed without its head shake', () => {
    const s = adult('regular', { ...WELL, hunger: 3, intelligence: 4 });
    const end = begin(s, at(s, 1), 'burger');
    queue(s, 'salad', 'walk');
    setAway(s, s.lastSeenAt, true);
    const events = advanceTo(s, end);
    expect(refused(events)).toMatchObject([{ action: 'salad', headShake: false }]);
    expect(started(events)).toEqual([['walk', end]]);
  });

  it('away and tired when the action ends: the pet goes to bed instead', () => {
    const s = adult('regular', { ...WELL, energy: 0.5 });
    const end = begin(s, at(s, 1), 'reading');
    queue(s, 'walk');
    setAway(s, s.lastSeenAt, true);
    expect(started(advanceTo(s, end))).toEqual([]);
    expect(s.inBed).toBe(true);
    expect(s.queue).toEqual([]);
  });
});

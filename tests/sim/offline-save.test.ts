import { describe, expect, it } from 'vitest';
import {
  MINUTE_MS,
  SAVE_VERSION,
  advanceTo,
  cancelAction,
  createGame,
  debugSetField,
  deserialize,
  finishDeparture,
  goToBed,
  serialize,
  startAction,
  wakeUp,
} from '../../src/sim';
import type { ActionId, GameState, SimEvent } from '../../src/sim';
import { randomInt } from '../../src/sim/rng';
import { DebugClock } from '../../src/app/clock';
import { SAVE_KEY, loadGame, memoryStore, saveGame } from '../../src/app/storage';
import { T0, at, newborn, runTo, setStats } from '../helpers';

const H = 60 * MINUTE_MS;
const born = T0 + 30_000;

/**
 * A 72-hour scenario with commands at odd, sub-minute times. It covers random sleep,
 * collapse, auto-wake, a natural death, a reset into a random new type, a health death, and actions
 * (completed, cancelled, spanning minute boundaries and random-sleep rolls).
 */
type Command = [number, (s: GameState, now: number) => { events: SimEvent[] } | SimEvent[]];
const act =
  (id: ActionId) =>
  (s: GameState, now: number) =>
    startAction(s, now, id);
const COMMANDS: Command[] = (
  [
    [born + 5 * MINUTE_MS + 7_000, (s, now) => debugSetField(s, now, 'happiness', 0.5)],
    [born + 6 * MINUTE_MS, (s, now) => debugSetField(s, now, 'hunger', 5)],
    [born + 30 * MINUTE_MS + 4_321, act('bath')],
    [born + 31 * MINUTE_MS + 999, act('reading')],
    [born + 45 * MINUTE_MS + 1, act('deskJob')],
    [born + 50 * MINUTE_MS + 31_000, cancelAction],
    [born + 52 * MINUTE_MS + 500, act('arts')],
    [born + 7 * H + 2_222, act('workout')],
    [born + 8 * H + 3_333, act('powerNap')],
    [born + 8 * H + 5 * MINUTE_MS + 1, cancelAction],
    [born + 9 * H + 123, act('manualLabor')],
    [born + 13 * H + 77, act('doctor')],
    [born + 100 * MINUTE_MS + 17_000, goToBed],
    [born + 400 * MINUTE_MS + 42_500, wakeUp],
    // Life support every 6 h until the natural death; the next generation is left alone.
    ...[6, 12, 18, 24, 30, 36, 42, 48].flatMap((h): Command[] => [
      [born + h * H + 1_234, (s, now) => debugSetField(s, now, 'hunger', 5)],
      [born + h * H + 1_235, (s, now) => debugSetField(s, now, 'hygiene', 5)],
      [born + h * H + 1_236, (s, now) => debugSetField(s, now, 'health', 5)],
    ]),
    [born + 20 * H + 333, (s, now) => debugSetField(s, now, 'age', 59)],
    [born + 50 * H + 59_999, finishDeparture],
    [born + 50 * H + 60_000, wakeUp],
  ] satisfies Command[]
).sort((a, b) => a[0] - b[0]);
const END = born + 72 * H;

function eventsOf(r: { events: SimEvent[] } | SimEvent[]): SimEvent[] {
  return Array.isArray(r) ? r : r.events;
}

/** Offline: each command catches up in one go, then one final catch-up to the end. */
function runOffline(seed: number): { state: GameState; events: SimEvent[] } {
  const s = createGame(seed, T0);
  const events: SimEvent[] = [];
  for (const [time, cmd] of COMMANDS) events.push(...eventsOf(cmd(s, time)));
  events.push(...advanceTo(s, END));
  return { state: s, events };
}

/** Live: random-sized steps from 1 ms to 3 h between the same commands. */
function runLive(seed: number, chunkSeed: number): { state: GameState; events: SimEvent[] } {
  const s = createGame(seed, T0);
  const chunks = { rng: chunkSeed };
  const events: SimEvent[] = [];
  let now = T0;
  const stepTo = (target: number) => {
    while (now < target) {
      now = Math.min(target, now + randomInt(chunks, 1, 3 * H));
      events.push(...advanceTo(s, now));
    }
  };
  for (const [time, cmd] of COMMANDS) {
    stepTo(time);
    events.push(...eventsOf(cmd(s, time)));
  }
  stepTo(END);
  return { state: s, events };
}

describe('3.1 Offline catch-up', () => {
  it('gives the same result as live simulation over the same period', () => {
    for (const seed of [1, 2, 3, 99]) {
      const offline = runOffline(seed);
      const types = new Set(offline.events.map((e) => e.type));
      // The scenario really exercises the lifecycle.
      for (const t of [
        'fellAsleep',
        'wokeUp',
        'naturalDeathScheduled',
        'departed',
        'eggAppeared',
        'diedOfHealth',
        'actionCompleted',
        'actionCancelled',
        'bathStep',
      ]) {
        expect(types, `seed ${seed}: ${t}`).toContain(t);
      }
      for (const chunkSeed of [10, 20, 30]) {
        const live = runLive(seed, chunkSeed);
        expect(live.state).toEqual(offline.state);
        expect(live.events).toEqual(offline.events);
      }
    }
  });

  it('a 5-day absence from the egg equals minute-by-minute play', () => {
    const a = createGame(5, T0);
    const b = createGame(5, T0);
    advanceTo(a, T0 + 5 * 24 * H);
    for (let t = T0; t <= T0 + 5 * 24 * H; t += MINUTE_MS) advanceTo(b, t);
    expect(a).toEqual(b);
  });

  it('if the clock moved backward, nothing is simulated and the saved time moves to now', () => {
    const s = newborn();
    runTo(s, 100);
    advanceTo(s, at(s, 100) + 30_000);
    const before = structuredClone(s);
    const back = at(s, 50);
    const events = advanceTo(s, back);
    expect(events).toEqual([{ type: 'clockMovedBack', at: back, byMs: 50 * MINUTE_MS + 30_000 }]);
    expect(s.stats).toEqual(before.stats);
    expect(s.timers).toEqual(before.timers);
    expect(s.minutesAlive).toBe(100);
    expect(s.lastSeenAt).toBe(back);
    // The partial minute is kept: the next minute is simulated 30 s later.
    advanceTo(s, back + 29_999);
    expect(s.minutesAlive).toBe(100);
    advanceTo(s, back + 30_000);
    expect(s.minutesAlive).toBe(101);
  });
});

describe('Save / load', () => {
  it('round-trips the full state, including the RNG, with a version number', () => {
    const s = newborn({ seed: 1234 });
    setStats(s, { happiness: 0.5 });
    runTo(s, 300);
    const text = serialize(s);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    const loaded = deserialize(text)!;
    expect(loaded).toEqual(s);

    // A reload replays the same random events.
    const end = at(s, 3000);
    const original = advanceTo(s, end);
    const replayed = advanceTo(loaded, end);
    expect(replayed).toEqual(original);
    expect(loaded).toEqual(s);
  });

  it('rejects other versions, garbage and malformed saves', () => {
    const s = newborn();
    expect(deserialize(JSON.stringify({ version: SAVE_VERSION + 1, state: s }))).toBeNull();
    expect(deserialize('not json')).toBeNull();
    expect(deserialize('null')).toBeNull();
    const broken = JSON.parse(serialize(s));
    delete broken.state.timers.hungerDecay;
    expect(deserialize(JSON.stringify(broken))).toBeNull();
    const badPhase = JSON.parse(serialize(s));
    badPhase.state.phase = 'zombie';
    expect(deserialize(JSON.stringify(badPhase))).toBeNull();
  });

  it('localStorage adapter saves and loads under a fixed key', () => {
    const store = memoryStore();
    expect(loadGame(store)).toBeNull();
    const s = newborn();
    expect(saveGame(store, s)).toBe(true);
    expect(store.getItem(SAVE_KEY)).not.toBeNull();
    expect(loadGame(store)).toEqual(s);
  });
});

describe('Debug clock', () => {
  it('applies the time multiplier and skips, and persists the offset', () => {
    const store = memoryStore();
    let real = 1_000_000;
    const clock = new DebugClock(store, () => real);
    expect(clock.now()).toBe(1_000_000);
    clock.setMultiplier(60);
    real += 1_000;
    expect(clock.now()).toBe(1_001_000 + 59_000); // 1 real second = 1 game minute
    clock.skip(H);
    expect(clock.now()).toBe(1_060_000 + H);
    clock.persist();

    const reloaded = new DebugClock(store, () => real);
    expect(reloaded.multiplier).toBe(60);
    expect(reloaded.now()).toBe(1_060_000 + H);
  });
});

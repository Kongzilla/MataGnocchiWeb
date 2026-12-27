import { describe, expect, it } from 'vitest';
import {
  ADULT_FROM_AGE,
  BOARD_GAMES,
  MINUTE_MS,
  RECIPES,
  SAVE_VERSION,
  actionStatus,
  advanceTo,
  birthdayPending,
  cancelAction,
  celebrateBirthday,
  createGame,
  debugSetField,
  deserialize,
  eatCooked,
  finishDeparture,
  goToBed,
  readSave,
  serialize,
  setAway,
  startAction,
  timerInfo,
  wakeUp,
} from '../../src/sim';
import type { ActionId, GameState, PetType, SimEvent } from '../../src/sim';
import { randomInt } from '../../src/sim/rng';
import { DebugClock } from '../../src/app/clock';
import { BACKUP_KEY, SAVE_KEY, memoryStore, openSave, saveGame } from '../../src/app/storage';
import type { KeyValueStore } from '../../src/app/storage';
import { T0, adult, at, newborn, pet, petWithCakes, rigNextRoll, runTo, setStats, surviveTo } from '../helpers';

const H = 60 * MINUTE_MS;
const born = T0 + 30_000;

/**
 * The v19 → v20 migration's age steps, in literal minutes (pinned: 120 minutes a year, steps at
 * 20 and 50 years), so the old-save tests don't follow a later change of the live constants.
 */
const v19StepsAt = (minutesAlive: number) => (minutesAlive >= 6000 ? 2 : minutesAlive >= 2400 ? 1 : 0);

/**
 * A 72-hour scenario with commands at odd, sub-minute times. It covers random sleep,
 * collapse, auto-wake, a natural death, a reset into a random new type, a health death, and actions
 * (completed, cancelled, spanning minute boundaries and random-sleep rolls).
 */
type Command = [number, (s: GameState, now: number) => { events: SimEvent[] } | SimEvent[]];
const act = (id: ActionId) => (s: GameState, now: number) => startAction(s, now, id);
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
    [born + 10 * H + 3_500, wakeUp],
    [born + 10 * H + 2_000, (s, now) => debugSetField(s, now, 'happiness', 3)],
    [born + 10 * H + 3_000, (s, now) => debugSetField(s, now, 'energy', 4)],
    [born + 10 * H + 4_444, act('busking')],
    [born + 11 * H + 1_001, act('washHands')],
    [born + 11 * H + 30_002, act('water')],
    [born + 13 * H + 30 * MINUTE_MS, act('ketchup')],
    [born + 14 * H + 7, act('arts')],
    [born + 15 * H + 2_345, act('walk')],
    // Coffee is adult food (5.3): the pet turns 20 and its cake plays first.
    [born + 16 * H, (s, now) => debugSetField(s, now, 'age', ADULT_FROM_AGE)],
    [born + 16 * H + 5, celebrateBirthday],
    ...[0, 1, 2, 3, 4, 5].map((k): Command => [born + 16 * H + k * 7_000 + 17, act('coffee')]),
    // A stream and an adult busk (5.8): the rolls of the fame.
    [born + 16 * H + 2 * MINUTE_MS + 3_003, act('influencer')],
    [born + 16 * H + 15 * MINUTE_MS + 4_004, act('busking')],
    // Happiness 0.5 at 5 min caps Energy at 3.5 (4.5): it is 2.5 at 160 min, below the bed's 3.
    [born + 160 * MINUTE_MS + 17_000, goToBed],
    [born + 400 * MINUTE_MS + 42_500, wakeUp],
    // Life support every 6 h until the natural death; the next generation is left alone.
    ...[6, 12, 18, 24, 30, 36, 42, 48].flatMap((h): Command[] => [
      [born + h * H + 1_234, (s, now) => debugSetField(s, now, 'hunger', 5)],
      [born + h * H + 1_235, (s, now) => debugSetField(s, now, 'hygiene', 5)],
      [born + h * H + 1_236, (s, now) => debugSetField(s, now, 'health', 5)],
    ]),
    // Happiness 1 at 6 h: with the 6 h happiness decay, a random sleep would otherwise take the pet to
    // bed before the power nap at 8 h with some seeds.
    [born + 6 * H + 1_237, (s, now) => debugSetField(s, now, 'happiness', 1)],
    // A sad stretch after the coffees, for the random-sleep rolls.
    [born + 17 * H + 4_567, (s, now) => debugSetField(s, now, 'happiness', 0.5)],
    [born + 20 * H + 333, (s, now) => debugSetField(s, now, 'age', 59)],
    [born + 50 * H + 59_999, finishDeparture],
    [born + 50 * H + 60_000, wakeUp],
  ] satisfies Command[]
).sort((a, b) => a[0] - b[0]);
const END = born + 72 * H;

/**
 * A 48-hour scenario with the player leaving and returning (4.5): a bedtime from the passive decay, a
 * wake-up on its own meanwhile, a bedtime after an action, and one at the moment of leaving.
 */
const away = (value: boolean) => (s: GameState, now: number) => setAway(s, now, value);
const AWAY_COMMANDS: Command[] = (
  [
    [born + 10 * MINUTE_MS + 3_000, (s, now) => debugSetField(s, now, 'energy', 1)],
    [born + 20 * MINUTE_MS + 1_234, away(true)],
    [born + 20 * H + 777, away(false)],
    [born + 21 * H + 1_500, (s, now) => debugSetField(s, now, 'energy', 0.5)],
    [born + 21 * H + 2_000, act('reading')],
    [born + 21 * H + 3_000, away(true)],
    [born + 30 * H + 999, away(false)],
    [born + 31 * H + 5, wakeUp],
    [born + 32 * H + 4_000, (s, now) => debugSetField(s, now, 'energy', 0.5)],
    [born + 32 * H + 4_010, away(true)],
    [born + 40 * H + 61_001, away(false)],
    // Life support every 6 h.
    ...[6, 12, 18, 24, 30, 36, 42].flatMap((h): Command[] => [
      [born + h * H + 1_234, (s, now) => debugSetField(s, now, 'hunger', 5)],
      [born + h * H + 1_235, (s, now) => debugSetField(s, now, 'hygiene', 5)],
      [born + h * H + 1_236, (s, now) => debugSetField(s, now, 'health', 5)],
      [born + h * H + 1_237, (s, now) => debugSetField(s, now, 'happiness', 3)],
    ]),
  ] satisfies Command[]
).sort((a, b) => a[0] - b[0]);
const AWAY_END = born + 48 * H;

/**
 * A 60-hour scenario across both birthday cakes (8.5), for the rules that start at them: each cake
 * plays after its step was reached, between two minutes, and the pet sleeps, naps and is left alone
 * around them. Life support leaves Energy, Fitness and Intelligence to the rules.
 */
const CAKE_COMMANDS: Command[] = (
  [
    [born + 1_000, (s, now) => debugSetField(s, now, 'fitness', 5)],
    [born + 1_001, (s, now) => debugSetField(s, now, 'intelligence', 5)],
    [born + 3 * H + 10, (s, now) => debugSetField(s, now, 'age', 20)],
    [born + 4 * H + 12_345, celebrateBirthday],
    [born + 5 * H + 2_000, (s, now) => debugSetField(s, now, 'energy', 2.5)],
    [born + 5 * H + 3_000, goToBed],
    [born + 5 * H + 40 * MINUTE_MS + 7, wakeUp],
    [born + 7 * H + 500, act('powerNap')],
    [born + 8 * H + 1, away(true)],
    [born + 22 * H + 999, away(false)],
    [born + 22 * H + 1_500, (s, now) => debugSetField(s, now, 'age', 50)],
    [born + 22 * H + 2_000, (s, now) => debugSetField(s, now, 'energy', 1.5)],
    [born + 22 * H + 2_500, wakeUp],
    [born + 23 * H + 54_321, celebrateBirthday],
    [born + 24 * H + 3_000, act('reading')],
    [born + 26 * H + 11, act('powerNap')],
    [born + 27 * H + 11, act('videoGames')],
    [born + 28 * H + 11, away(true)],
    [born + 44 * H + 11, away(false)],
    // Then awake to the end: the old pet's 12 h without training (4.7) run out.
    [born + 44 * H + 500, (s, now) => debugSetField(s, now, 'energy', 5)],
    [born + 44 * H + 1_000, wakeUp],
    ...[6, 12, 18, 24, 30, 36, 42, 48, 54].flatMap((h): Command[] => [
      [born + h * H + 1_234, (s, now) => debugSetField(s, now, 'hunger', 4)],
      [born + h * H + 1_235, (s, now) => debugSetField(s, now, 'hygiene', 4)],
      [born + h * H + 1_236, (s, now) => debugSetField(s, now, 'health', 5)],
      [born + h * H + 1_237, (s, now) => debugSetField(s, now, 'happiness', 4)],
    ]),
  ] satisfies Command[]
).sort((a, b) => a[0] - b[0]);
const CAKE_END = born + 60 * H;

/**
 * A 30-hour scenario with actions waiting (5.1): a refusal, a cancel, a cake between two actions, the
 * player leaving and returning, and a collapse that clears the queue.
 */
const QUEUE_COMMANDS: Command[] = (
  [
    [born + 1_000, (s, now) => debugSetField(s, now, 'age', 20)],
    [born + 2_000, celebrateBirthday],
    [born + 2_001, (s, now) => debugSetField(s, now, 'intelligence', 5)],
    [born + 2_002, (s, now) => debugSetField(s, now, 'money', 50)],
    [born + 2_003, (s, now) => debugSetField(s, now, 'hunger', 4)],
    // The salad fills the pet up, the second one is refused, then the walk starts.
    [born + 3_000, act('salad')],
    [born + 4_000, act('salad')],
    [born + 5_000, act('walk')],
    // A cancel starts the next one; the pet turns 50 meanwhile, and the cake plays before the bath.
    [born + 1 * H + 17, act('reading')],
    [born + 1 * H + 18, act('videoGames')],
    [born + 1 * H + 19, act('bath')],
    [born + 1 * H + 61_001, cancelAction],
    [born + 1 * H + 62_000, (s, now) => debugSetField(s, now, 'age', 50)],
    [born + 1 * H + 30 * MINUTE_MS + 5_500, celebrateBirthday],
    // The player leaves with two waiting, and returns hours later.
    [born + 3 * H + 1_001, act('arts')],
    [born + 3 * H + 1_002, act('deskJob')],
    [born + 3 * H + 1_003, act('washHands')],
    [born + 3 * H + 1_004, away(true)],
    [born + 10 * H + 999, away(false)],
    [born + 10 * H + 1_000, wakeUp],
    // A job on the last of its Energy: the collapse clears the queue.
    [born + 11 * H + 1, wakeUp],
    [born + 12 * H + 1, (s, now) => debugSetField(s, now, 'hygiene', 5)],
    [born + 12 * H + 2, (s, now) => debugSetField(s, now, 'energy', 0.5)],
    [born + 12 * H + 3, act('deskJob')],
    [born + 12 * H + 4, act('walk')],
  ] satisfies Command[]
).sort((a, b) => a[0] - b[0]);
const QUEUE_END = born + 30 * H;

/** The same around the bed: queued, then a meal while the player is away, then a bath with them there. */
const BED_COMMANDS: Command[] = [
  [born + 1_000, (s, now) => debugSetField(s, now, 'age', 20)],
  [born + 2_000, celebrateBirthday],
  [born + 2_001, (s, now) => debugSetField(s, now, 'intelligence', 5)],
  [born + 2_002, (s, now) => debugSetField(s, now, 'money', 50)],
  [born + 2_003, (s, now) => debugSetField(s, now, 'hunger', 3)],
  [born + 2_004, (s, now) => debugSetField(s, now, 'energy', 2)],
  [born + 3_000, act('reading')],
  [born + 3_001, goToBed],
  [born + 3_002, act('salad')],
  [born + 4_000, away(true)],
  [born + 11 * H + 5, away(false)],
  [born + 11 * H + 5 * MINUTE_MS, (s, now) => debugSetField(s, now, 'hunger', 5)],
  [born + 11 * H + 5 * MINUTE_MS + 1, (s, now) => debugSetField(s, now, 'health', 5)],
  [born + 11 * H + 5 * MINUTE_MS + 2, (s, now) => debugSetField(s, now, 'happiness', 5)],
  [born + 11 * H + 5 * MINUTE_MS + 3, (s, now) => debugSetField(s, now, 'energy', 2)],
  [born + 11 * H + 5 * MINUTE_MS + 4, goToBed],
  [born + 11 * H + 5 * MINUTE_MS + 5, act('bath')],
  // The player stays: the pet wakes up on its own, and the bath starts.
];
const BED_END = born + 24 * H;

function eventsOf(r: { events: SimEvent[] } | SimEvent[]): SimEvent[] {
  return Array.isArray(r) ? r : r.events;
}

/** Offline: each command catches up in one go, then one final catch-up to the end. */
function runOffline(seed: number, commands = COMMANDS, end = END): { state: GameState; events: SimEvent[] } {
  const s = createGame(seed, T0);
  const events: SimEvent[] = [];
  for (const [time, cmd] of commands) events.push(...eventsOf(cmd(s, time)));
  events.push(...advanceTo(s, end));
  return { state: s, events };
}

/** Live: random-sized steps from 1 ms to 3 h between the same commands. */
function runLive(
  seed: number,
  chunkSeed: number,
  commands = COMMANDS,
  end = END,
): { state: GameState; events: SimEvent[] } {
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
  for (const [time, cmd] of commands) {
    stepTo(time);
    events.push(...eventsOf(cmd(s, time)));
  }
  stepTo(end);
  return { state: s, events };
}

describe('3.1 Offline catch-up', () => {
  it('gives the same result as live simulation over the same period', () => {
    const completed = new Set<string>();
    let randomSleeps = 0;
    let adultBusks = 0;
    // Seed 14 falls asleep at random 4 times (a 10% roll each hour of the sad stretch, 4.3).
    for (const seed of [1, 2, 3, 14]) {
      const offline = runOffline(seed);
      for (const e of offline.events) if (e.type === 'actionCompleted') completed.add(e.action);
      adultBusks += offline.events.filter(
        (e) => e.type === 'actionCompleted' && e.action === 'busking' && e.at > born + 16 * H,
      ).length;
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
      if (offline.events.some((e) => e.type === 'fellAsleep' && e.cause === 'random')) randomSleeps += 1;
      for (const chunkSeed of [10, 20, 30]) {
        const live = runLive(seed, chunkSeed);
        expect(live.state).toEqual(offline.state);
        expect(live.events).toEqual(offline.events);
      }
    }
    // Walks (random roll), coffees (the coffee log), a stream and an adult busk (the fame's rolls) really
    // run in the scenario.
    expect(completed).toContain('walk');
    expect(completed).toContain('coffee');
    expect(completed).toContain('influencer');
    expect(adultBusks).toBeGreaterThan(0);
    expect(randomSleeps).toBeGreaterThan(0); // in some seeds
  });

  it('gives the same result as live simulation with the player leaving and returning (4.5)', () => {
    for (const seed of [1, 2, 3]) {
      const offline = runOffline(seed, AWAY_COMMANDS, AWAY_END);
      const sleeps = offline.events.filter((e) => e.type === 'fellAsleep');
      // The passive bedtime at minute 90, after the reading, and at the moment of leaving.
      expect(sleeps.every((e) => e.type === 'fellAsleep' && e.cause === 'away')).toBe(true);
      expect(sleeps[0]!.at).toBe(born + 90 * MINUTE_MS);
      const reading = offline.events.find((e) => e.type === 'actionCompleted')!;
      expect(sleeps.some((e) => e.at === reading.at)).toBe(true);
      expect(sleeps.some((e) => e.at === born + 32 * H + 4_010)).toBe(true);
      // The pet wakes up on its own during the first absence.
      const wake = offline.events.find((e) => e.type === 'wokeUp')!;
      expect(wake).toMatchObject({ cause: 'auto' });
      expect(wake.at).toBeLessThan(born + 20 * H);
      expect(offline.events.some((e) => e.type === 'collapsed')).toBe(false);
      for (const chunkSeed of [10, 20, 30]) {
        const live = runLive(seed, chunkSeed, AWAY_COMMANDS, AWAY_END);
        expect(live.state).toEqual(offline.state);
        expect(live.events).toEqual(offline.events);
      }
    }
  });

  it('gives the same result as live simulation across both birthday cakes (8.5)', () => {
    // Seeds whose pet is still alive at the end; it falls ill in two of the three (4.10).
    for (const seed of [1, 2, 4]) {
      const offline = runOffline(seed, CAKE_COMMANDS, CAKE_END);
      // The scenario really celebrates both steps, sleeps and wakes between them, and stays alive.
      const stages = offline.events.flatMap((e) => (e.type === 'birthdayCelebrated' ? [e.stage] : []));
      expect(stages).toEqual(['adult', 'old']);
      const done = offline.events.flatMap((e) => (e.type === 'actionCompleted' ? [e.action] : []));
      expect(done).toEqual(['powerNap', 'reading', 'powerNap', 'videoGames']);
      expect(offline.events.filter((e) => e.type === 'fellAsleep').length).toBeGreaterThan(2);
      expect(offline.state.phase).toBe('alive');
      expect(offline.state.stats.intelligence).toBeLessThan(5); // the old pet's loss (4.7)
      for (const chunkSeed of [10, 20, 30]) {
        const live = runLive(seed, chunkSeed, CAKE_COMMANDS, CAKE_END);
        expect(live.state).toEqual(offline.state);
        expect(live.events).toEqual(offline.events);
      }
    }
  });

  it('gives the same result as live simulation with actions waiting (5.1)', () => {
    for (const seed of [1, 2, 3]) {
      const offline = runOffline(seed, QUEUE_COMMANDS, QUEUE_END);
      // The scenario really goes through everything it is meant to.
      const log = offline.events.flatMap((e) => {
        if (e.type === 'actionStarted') return [e.action];
        if (e.type === 'queueRefused') return [`${e.action} refused`];
        if (e.type === 'birthdayCelebrated' || e.type === 'collapsed') return [e.type];
        if (e.type === 'actionUnqueued') return [`${e.action} ${e.cause}`];
        return [];
      });
      expect(log).toEqual([
        ...['birthdayCelebrated', 'salad', 'salad refused', 'walk', 'reading', 'videoGames'],
        ...['birthdayCelebrated', 'bath', 'arts', 'deskJob', 'washHands', 'deskJob', 'collapsed', 'walk cleared'],
      ]);
      for (const chunkSeed of [10, 20, 30]) {
        const live = runLive(seed, chunkSeed, QUEUE_COMMANDS, QUEUE_END);
        expect(live.state).toEqual(offline.state);
        expect(live.events).toEqual(offline.events);
      }
    }
  });

  it('commands interleaved with ticks: a queued bed, and what waits for the pet to wake up', () => {
    for (const seed of [1, 2]) {
      const offline = runOffline(seed, BED_COMMANDS, BED_END);
      const log = offline.events.flatMap((e) => {
        if (e.type === 'actionStarted') return [e.action];
        if (e.type === 'fellAsleep' || e.type === 'wokeUp') return [`${e.type} ${e.cause}`];
        return [];
      });
      expect(log.slice(0, 7)).toEqual([
        ...['reading', 'fellAsleep player', 'wokeUp auto', 'salad', 'fellAsleep player', 'wokeUp auto', 'bath'],
      ]);
      for (const chunkSeed of [10, 20, 30]) {
        const live = runLive(seed, chunkSeed, BED_COMMANDS, BED_END);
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
    expect(deserialize(JSON.stringify({ version: 1, state: s }))).toBeNull(); // no migration from v1
    expect(deserialize('not json')).toBeNull();
    expect(deserialize('null')).toBeNull();
    const broken = JSON.parse(serialize(s));
    delete broken.state.timers.hungerDecay;
    expect(deserialize(JSON.stringify(broken))).toBeNull();
    const badPhase = JSON.parse(serialize(s));
    badPhase.state.phase = 'zombie';
    expect(deserialize(JSON.stringify(badPhase))).toBeNull();
  });

  it('migrates a version 2 save (before balance update 1): Art 0, no new cooldowns', () => {
    const loaded = deserialize(V2_SAVE);
    expect(loaded).not.toBeNull();
    const s = loaded!;
    const old = JSON.parse(V2_SAVE).state;
    expect(s.stats).toEqual({ ...old.stats, art: 0, fame: 0 });
    expect(s.action).toEqual({ ...v20ActionToV21(old.action), laborPayMalus: 0, dish: null });
    expect(s.cooldownUntil).toEqual(old.cooldownUntil);
    expect(s.timers).toEqual(fromV6Timers(v3TimersToV4(old.timers))); // then through the v3 → v4 migration
    expect(s.coffeeLog).toEqual([]); // and v4 → v5
    expect({ ...s, stats: null, action: null, timers: null }).toEqual(
      fromV6({ ...old, stats: null, action: null, timers: null, coffeeLog: [], ...V6_LOOK }),
    );

    // It plays on: the manual labor in progress completes with the new rules.
    const events = advanceTo(s, old.action.endsAt);
    expect(events).toContainEqual(expect.objectContaining({ type: 'actionCompleted', action: 'manualLabor' }));
    expect(s.stats.money).toBe(old.stats.money + 1 + 1); // 1 + the Fitness 2.5 bonus, no malus
    expect(s.cooldownUntil.manualLabor).toBe(old.action.endsAt + 9_900_000); // 2 h 45 at Fitness 2.5
    expect(s.timers.fitnessDecay).toBe(0); // counts as exercise now
    expect(s.stats.hygiene).toBe(0); // and costs 1.5 Hygiene (balance update 9)
    // New actions are offered (busking is refused only because the job left the pet dirty), and the
    // next save is the current version.
    expect(actionStatus(s, s.lastSeenAt, 'busking')).toEqual({ kind: 'refused', reason: 'too-dirty' });
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBe(36);
  });

  it('migrates a version 3 save (before balance update 2): timer progress × 3', () => {
    const loaded = deserialize(V3_SAVE);
    expect(loaded).not.toBeNull();
    const s = loaded!;
    const old = JSON.parse(V3_SAVE).state;
    expect(s.timers).toEqual(fromV6Timers(v3TimersToV4(old.timers)));
    expect({ ...s, timers: null }).toEqual(fromV6({ ...old, timers: null, coffeeLog: [], ...V6_LOOK }));

    // The fraction of each period is kept. H4 was half-way through 4 h; now half-way through 6 h.
    expect(timerInfo(s, 'filthy')).toMatchObject({ periodMin: 360, fraction: 0.5, minutesUntilFire: 180 });
    // H3 was a third of the way through 3 h; now a third of 4 h.
    expect(timerInfo(s, 'starving')).toMatchObject({ periodMin: 240, minutesUntilFire: 160 });
    const minute = (m: number) => old.lastTickAt + m * MINUTE_MS;
    advanceTo(s, minute(159));
    expect(s.stats.health).toBe(4);
    advanceTo(s, minute(160));
    expect(s.stats.health).toBe(3.5); // H3
    advanceTo(s, minute(179));
    expect(s.stats.health).toBe(3.5);
    advanceTo(s, minute(180));
    expect(s.stats.health).toBe(3); // H4
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 4 save (before balance update 3): empty coffee log, old timings kept', () => {
    const loaded = deserialize(V4_SAVE);
    expect(loaded).not.toBeNull();
    const s = loaded!;
    const old = JSON.parse(V4_SAVE).state;
    expect(s.coffeeLog).toEqual([]);
    expect({ ...s, coffeeLog: null }).toEqual(
      fromV6({ ...old, action: { ...v20ActionToV21(old.action), dish: null }, coffeeLog: null, ...V6_LOOK }),
    );

    // The reading started under the old rules (8 min) still ends at its stored time,
    // and the cooldown stored under the old rules is kept as is.
    expect(s.action!.endsAt - s.action!.startedAt).toBe(8 * MINUTE_MS);
    const events = advanceTo(s, old.action.endsAt);
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'actionCompleted', action: 'reading', at: old.action.endsAt }),
    );
    expect(s.cooldownUntil.workout).toBe(old.cooldownUntil.workout);
    // The new cooldown applies from now on: reading 4 h.
    expect(s.cooldownUntil.reading).toBe(old.action.endsAt + 4 * H);
    // The new walk action has no cooldown, and coffees are counted from now.
    expect(startAction(s, s.lastSeenAt, 'walk').ok).toBe(true);
    advanceTo(s, s.action!.endsAt);
    debugSetField(s, s.lastSeenAt, 'age', ADULT_FROM_AGE); // coffee is adult food (5.3)
    expect(celebrateBirthday(s, s.lastSeenAt).ok).toBe(true);
    for (let i = 0; i < 5; i++) {
      const r = startAction(s, s.lastSeenAt, 'coffee');
      expect(r.ok).toBe(true);
      advanceTo(s, s.action!.endsAt);
    }
    expect(s.coffeeLog).toHaveLength(5);
    expect(s.stats.health).toBe(old.stats.health - 0.5); // only the 5th cost Health
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 5 save (before the haircuts): crew cut, no mustache, no random draw', () => {
    const loaded = deserialize(V5_SAVE);
    expect(loaded).not.toBeNull();
    const s = loaded!;
    const old = JSON.parse(V5_SAVE).state;
    expect({ hair: s.hair, mustache: s.mustache }).toEqual(V6_LOOK);
    expect({ ...s, hair: null, mustache: null }).toEqual(fromV6({ ...old, hair: null, mustache: null }));
    expect(s.rng).toBe(old.rng); // the look of an existing pet costs no RNG draw
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 6 save (before balance update 4): the happiness decay timer of a fit pet starts', () => {
    const loaded = deserialize(V6_SAVE);
    expect(loaded).not.toBeNull();
    const s = loaded!;
    const old = JSON.parse(V6_SAVE).state;
    expect(old.timers.happinessDecay).toBeNull(); // off at Fitness ≥ 4 under the old rule
    expect(s.timers.happinessDecay).toBe(0);
    expect(s).toEqual(fromV6(old));

    // It now decays at Fitness 4.5: a full 4 h period (an adult, awake) after the last simulated minute. Hunger and
    // Hygiene are topped up every hour so they never speed it up (4.3).
    const minute = (m: number) => old.lastTickAt + m * MINUTE_MS;
    for (let m = 60; m < 240; m += 60) {
      advanceTo(s, minute(m));
      setStats(s, { hunger: 4, hygiene: 4 });
    }
    advanceTo(s, minute(239));
    expect(s.stats.happiness).toBe(4);
    advanceTo(s, minute(240));
    expect(s.stats.happiness).toBe(3.5);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('rejects a save whose happiness decay timer is off (it is unconditional from version 7)', () => {
    const bad = JSON.parse(serialize(newborn()));
    bad.state.timers.happinessDecay = null;
    expect(deserialize(JSON.stringify(bad))).toBeNull();
  });

  it('rejects an unknown haircut or a missing mustache', () => {
    const s = newborn();
    const bad = JSON.parse(serialize(s));
    bad.state.hair = 'mohawk';
    expect(deserialize(JSON.stringify(bad))).toBeNull();
    const noMustache = JSON.parse(serialize(s));
    delete noMustache.state.mustache;
    expect(deserialize(JSON.stringify(noMustache))).toBeNull();
  });

  it('migrates a version 8 save: the cake log starts empty', () => {
    // A version 6 save goes through v8 → v9 too. Its pet had a cake 400 h before: not counted.
    const s = deserialize(V6_SAVE)!;
    expect(s.cakeLog).toEqual([]);
    setStats(s, { hunger: 0, money: 10 });
    for (let i = 0; i < 2; i++) {
      expect(startAction(s, s.lastSeenAt, 'cake').ok).toBe(true);
      advanceTo(s, s.action!.endsAt);
    }
    expect(s.cakeLog).toHaveLength(2);
    expect(s.stats.fitness).toBe(4.5); // the first two cakes after the load are free
  });

  it('migrates a version 9 save: no busk waits for its pair, so the first busk is free', () => {
    const s = deserialize(V6_SAVE)!;
    expect(s.unpairedBuskAt).toBeNull();
    const energy = s.stats.energy;
    expect(startAction(s, s.lastSeenAt, 'busking').ok).toBe(true);
    advanceTo(s, s.action!.endsAt);
    expect(s.stats.energy).toBe(energy);
    expect(s.unpairedBuskAt).toBe(s.lastSeenAt);
  });

  it('migrates a version 10 save (before balance update 5): the Hunger-0 and Hygiene-0 timers go, H6 starts', () => {
    const loaded = deserialize(V10_SAVE);
    expect(loaded).not.toBeNull();
    const s = loaded!;
    const old = JSON.parse(V10_SAVE).state;
    const { starvingEnergy, starvingSad, filthySad, ...kept } = old.timers;
    expect(s.timers).toEqual({
      ...v14TimersToV15({ ...kept, miserable: null }),
      happinessRegen: null,
      lowEnergy: null,
      intelligenceDecay: null,
      illnessCount: null,
      illnessLoss: null,
      fameDecay: null,
    });
    // And v11 → v12 (no coffee rush), v12 → v13 (Energy 4 cut to 3, the cap at Happiness 0).
    expect({ ...s, timers: null }).toEqual({
      ...old,
      timers: null,
      coffeeRushUntil: null,
      stats: { ...old.stats, energy: 3, fame: 0 },
      away: false,
      mealHygieneDue: [],
      unpairedOvereatAt: null,
      birthdaysCelebrated: v19StepsAt(old.minutesAlive),
      walkConsolationAt: null,
      workoutCutStored: false,
      workoutCutCooldownEnd: null,
      queue: [],
      protectedUntil: null,
      ill: null,
      immuneUntil: null,
      sneezing: null,
      minigame: null,
      wantedBoardGame: null,
      craving: null,
      perfumedUntil: null,
      pettingReadyAt: null,
    });

    // The kept timers keep their progress, at the new periods: the happiness decay at Hunger 0 and
    // Hygiene 0 (awake) every 3 h, H3 every 4 h, H4 every 6 h.
    expect(timerInfo(s, 'happinessDecay')).toMatchObject({ periodMin: 180, fraction: 0.5, minutesUntilFire: 90 });
    expect(timerInfo(s, 'starving')).toMatchObject({ periodMin: 240, fraction: 0.25, minutesUntilFire: 180 });
    expect(timerInfo(s, 'filthy')).toMatchObject({ periodMin: 360, fraction: 0.5, minutesUntilFire: 180 });
    expect(timerInfo(s, 'energyDecay')).toMatchObject({ periodMin: 75 });

    // Happiness 0: H6 starts at the first simulated minute and fires a full 9 h later. (Not played
    // out: this pet random-sleeps, and the Happiness sleep regen would lift it off 0 first.)
    advanceTo(s, old.lastTickAt + MINUTE_MS);
    expect(s.timers.miserable).toBe(0);
    expect(timerInfo(s, 'miserable')).toMatchObject({ periodMin: 540, minutesUntilFire: 540 });
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  describe('migrates a version 11 save: the last coffee rush is rebuilt from the coffee log', () => {
    /** A current save written as version 11: no coffee rush field, this coffee log. */
    function v11(coffeeLog: number[]): string {
      const file = JSON.parse(serialize(newborn()));
      delete file.state.coffeeRushUntil;
      file.state.coffeeLog = coffeeLog;
      return JSON.stringify({ ...file, version: 11 });
    }
    // Pinned with literal ms (the frozen V11 values): a 24 h window is 86 400 000 ms, an hour
    // 3 600 000 ms, the 6 h rush 21 600 000 ms.
    const t = T0 + 180_000_000;

    it('no rush with fewer than 4 coffees in the 24 h up to the last one', () => {
      expect(deserialize(v11([]))!.coffeeRushUntil).toBeNull();
      expect(deserialize(v11([t - 10_800_000, t - 7_200_000, t]))!.coffeeRushUntil).toBeNull();
      // The first one is exactly 24 h older than the last: out of its window.
      expect(deserialize(v11([t - 86_400_000, t - 10_800_000, t - 7_200_000, t]))!.coffeeRushUntil).toBeNull();
    });

    it('a rush of 6 h from the last coffee when it was the 4th or later', () => {
      expect(deserialize(v11([t - 86_399_999, t - 10_800_000, t - 7_200_000, t]))!.coffeeRushUntil).toBe(
        t + 21_600_000,
      );
      expect(
        deserialize(v11([t - 18_000_000, t - 14_400_000, t - 10_800_000, t - 7_200_000, t]))!.coffeeRushUntil,
      ).toBe(t + 21_600_000);
    });
  });

  describe('migrates a version 12 save: Energy above its cap is cut down to it (4.5)', () => {
    /** A current save written as version 12, with these stats. */
    function v12(stats: { happiness: number; energy: number }, inBed = false): string {
      const file = JSON.parse(serialize(newborn()));
      Object.assign(file.state.stats, stats);
      file.state.inBed = inBed;
      return JSON.stringify({ ...file, version: 12 });
    }

    // Pinned with literal numbers (the frozen V12 caps: 3, 3.5, 4, 4.5, then 5 from Happiness 2).
    it('cuts Energy above the cap of its Happiness, and keeps Energy at or below it', () => {
      for (const [happiness, energy, after] of [
        [0, 5, 3],
        [0.5, 4, 3.5],
        [1, 4.5, 4],
        [1.5, 5, 4.5],
        [2, 5, 5],
        [0, 3, 3],
        [0.5, 1, 1],
      ] as const) {
        const s = deserialize(v12({ happiness, energy }))!;
        expect(s.stats.energy, `Happiness ${happiness}, Energy ${energy}`).toBe(after);
        expect(s.stats.happiness).toBe(happiness);
        expect(s.pendingCollapse).toBe(false);
      }
    });

    it('a pet in bed cut down to its cap is at its cap: the auto-wake delay starts at the next minute', () => {
      const s = deserialize(v12({ happiness: 1, energy: 4.5 }, true))!;
      expect(s.stats.energy).toBe(4);
      expect(s.autoWakeAtMinute).toBeNull();
      advanceTo(s, s.lastTickAt + MINUTE_MS);
      expect(s.autoWakeAtMinute).not.toBeNull();
    });
  });

  it('migrates a version 13 save: anorexic Hunger above its cap is cut down to it (4.2, 6)', () => {
    /** A current save written as version 13, with this type and these stats. */
    function v13(petType: PetType, stats: { happiness: number; hunger: number }): GameState {
      const file = JSON.parse(serialize(newborn()));
      file.state.petType = petType;
      Object.assign(file.state.stats, stats);
      return deserialize(JSON.stringify({ ...file, version: 13 }))!;
    }
    // Pinned with literal numbers (the frozen V13 cap: the Happiness, never below 2; 5 for other types).
    for (const [happiness, hunger, after] of [
      [3, 4, 3],
      [1, 3, 2], // never below 2
      [0, 1, 1], // at or below the cap: untouched
      [4.5, 4.5, 4.5],
    ] as const) {
      const s = v13('anorexic', { happiness, hunger });
      expect(s.stats.hunger, `Happiness ${happiness}, Hunger ${hunger}`).toBe(after);
      expect(s.stats.happiness).toBe(happiness);
    }
    expect(v13('regular', { happiness: 0, hunger: 5 }).stats.hunger).toBe(5); // other types: cap 5
  });

  describe('migrates a version 14 save (before balance update 8): timer progress × 7', () => {
    it('keeps the fraction of each period: H3 a quarter of the way through 4 h fires 3 h later', () => {
      const file = JSON.parse(serialize(newborn()));
      Object.assign(file.state.stats, { hunger: 0, health: 4 });
      Object.assign(file.state.timers, { starving: 5400, hungerDecay: 10800, energyDecay: 0 });
      const s = deserialize(JSON.stringify({ ...file, version: 14 }))!;
      expect(s.timers).toMatchObject({ starving: 37_800, hungerDecay: 75_600, energyDecay: 0 });
      expect(timerInfo(s, 'starving')).toMatchObject({ periodMin: 240, fraction: 0.25, minutesUntilFire: 180 });
      advanceTo(s, at(s, 179));
      expect(s.stats.health).toBe(4);
      advanceTo(s, at(s, 180));
      expect(s.stats.health).toBe(3.5); // H3
    });

    it('a save written in the old units plays on exactly like the current state', () => {
      const s = newborn({ seed: 77 });
      setStats(s, { health: 5, hunger: 0.5, hygiene: 0.5, happiness: 0.5 });
      runTo(s, 1000);
      expect(s.phase).toBe('alive');
      const file = JSON.parse(serialize(s));
      const timers = file.state.timers as Record<string, number | null>;
      expect(Object.values(timers).some((v) => v !== null && v > 0)).toBe(true);
      for (const [k, v] of Object.entries(timers)) {
        if (v === null) continue;
        expect(Number.isInteger(v / 7), k).toBe(true); // every step and every period is a multiple of 7
        timers[k] = v / 7;
      }
      // Awake: the Happiness sleep regen (v16) is off, as the v15 → v16 migration sets it.
      expect(timers.happinessRegen).toBeNull();
      delete timers.happinessRegen;
      const loaded = deserialize(JSON.stringify({ ...file, version: 14 }))!;
      expect(loaded).toEqual(s);
      const end = at(s, 4000);
      expect(advanceTo(loaded, end)).toEqual(advanceTo(s, end));
      expect(loaded).toEqual(s);
    });
  });

  it('migrates a version 15 save (before the Happiness sleep regen): it starts at the first minute', () => {
    const old = newborn();
    setStats(old, { happiness: 1, energy: 2 });
    goToBed(old, at(old, 0));
    runTo(old, 30);
    const file = JSON.parse(serialize(old));
    delete file.state.timers.happinessRegen;
    const s = deserialize(JSON.stringify({ ...file, version: 15 }))!;
    expect(s.timers.happinessRegen).toBeNull();
    expect({ ...s, timers: null }).toEqual({ ...old, timers: null });
    // The first simulated minute starts it, and it fires a full 60 min later.
    advanceTo(s, at(s, 31));
    expect(s.timers.happinessRegen).toBe(0);
    advanceTo(s, at(s, 90));
    expect(s.stats.happiness).toBe(1);
    advanceTo(s, at(s, 91));
    expect(s.stats.happiness).toBe(1.5);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 16 save (before the away rule): the player is present', () => {
    const old = newborn();
    runTo(old, 30);
    const file = JSON.parse(serialize(old));
    delete file.state.away;
    const s = deserialize(JSON.stringify({ ...file, version: 16 }))!;
    expect(s.away).toBe(false);
    expect(s).toEqual(old);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it("migrates a version 17 save (before the meals' delayed Hygiene): no loss is waiting", () => {
    const old = newborn();
    startAction(old, at(old, 1), 'burger'); // in progress: it gets the new rule when it completes
    const file = JSON.parse(serialize(old));
    delete file.state.mealHygieneDue;
    const s = deserialize(JSON.stringify({ ...file, version: 17 }))!;
    expect(s.mealHygieneDue).toEqual([]);
    expect(s).toEqual(old);
    advanceTo(s, at(s, 2));
    expect(s.stats.hygiene).toBe(1);
    expect(s.mealHygieneDue).toEqual([at(s, 31) + 30_000]);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 18 save (before the overeating pairs): the next overeat is free', () => {
    const old = newborn();
    runTo(old, 30);
    const file = JSON.parse(serialize(old));
    delete file.state.unpairedOvereatAt;
    const s = deserialize(JSON.stringify({ ...file, version: 18 }))!;
    expect(s.unpairedOvereatAt).toBeNull();
    expect(s).toEqual(old);
    setStats(s, { hunger: 2.5, fitness: 2 });
    const events = startAction(s, at(s, 31), 'burger').events.concat(advanceTo(s, at(s, 32)));
    expect(events).toContainEqual(expect.objectContaining({ type: 'overate', fitnessLoss: 0 }));
    expect(s.stats.fitness).toBe(2);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 19 save (before the birthday): every age step reached counts as celebrated', () => {
    // The look stays as it was: an adult keeps its haircut, an old pet its cane (7.3, 8.5).
    const cases = [
      [0, 0],
      [19, 0],
      [20, 1],
      [49, 1],
      [50, 2],
      [80, 2],
    ] as const;
    for (const [years, celebrated] of cases) {
      const old = pet('regular', { age: years });
      const file = JSON.parse(serialize(old));
      delete file.state.birthdaysCelebrated;
      const s = deserialize(JSON.stringify({ ...file, version: 19 }))!;
      expect(s.birthdaysCelebrated, `${years} years`).toBe(celebrated);
      expect(s).toEqual(old);
      expect(birthdayPending(s)).toBe(false);
      expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
    }
    // Pinned with literal minutes (the frozen V19 values: 120 minutes a year, steps at 20 and 50
    // years). Whole years: one minute short of 50 years is still one step.
    for (const [minutesAlive, celebrated] of [
      [0, 0],
      [2399, 0],
      [2400, 1],
      [5999, 1],
      [6000, 2],
      [9600, 2],
    ] as const) {
      const file = JSON.parse(serialize(pet('regular', { age: 80 })));
      file.state.minutesAlive = minutesAlive;
      delete file.state.birthdaysCelebrated;
      const s = deserialize(JSON.stringify({ ...file, version: 19 }))!;
      expect(s.birthdaysCelebrated, `${minutesAlive} minutes`).toBe(celebrated);
    }
  });

  it('migrates a version 20 save (before the workout refusal): a running workout gives Fitness', () => {
    for (const workoutGivesFitness of [true, false]) {
      const old = pet('regular', { hunger: 2 });
      startAction(old, at(old, 1), 'workout');
      const endsAt = old.action!.endsAt;
      setStats(old, { hunger: 1 }); // as if started hungry, which the old rule allowed
      const file = JSON.parse(serialize(old));
      file.state.action.workoutGivesFitness = workoutGivesFitness;
      const s = deserialize(JSON.stringify({ ...file, version: 20 }))!;
      expect(s.action).not.toHaveProperty('workoutGivesFitness');
      expect(s).toEqual(old);
      advanceTo(s, endsAt);
      expect(s.action).toBeNull();
      expect(s.stats.fitness).toBe(0.5);
      expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
    }
    // Nothing to change when the pet is idle.
    const idle = newborn();
    expect(deserialize(JSON.stringify({ ...JSON.parse(serialize(idle)), version: 20 }))).toEqual(idle);
  });

  it('migrates a version 21 save (before the failed-walk Happiness): the next failed walk gives it', () => {
    const old = pet('regular', { happiness: 2 });
    startAction(old, at(old, 1), 'walk'); // in progress: it gets the new rule when it completes
    const file = JSON.parse(serialize(old));
    delete file.state.walkConsolationAt;
    expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
    const s = deserialize(JSON.stringify({ ...file, version: 21 }))!;
    expect(s.walkConsolationAt).toBeNull();
    expect(s).toEqual(old);
    const endsAt = s.action!.endsAt;
    advanceTo(s, endsAt - 1);
    rigNextRoll(s, 0.9);
    advanceTo(s, endsAt);
    expect(s.stats.happiness).toBe(2.5);
    expect(s.walkConsolationAt).toBe(endsAt);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 22 save (before the burger’s cut): a running workout cooldown can still be cut', () => {
    const old = pet('regular', { money: 20 });
    setStats(old, { hunger: 3, energy: 4, hygiene: 4 });
    startAction(old, at(old, 1), 'workout');
    const workoutEnd = old.action!.endsAt;
    advanceTo(old, workoutEnd);
    advanceTo(old, at(old, 60));
    const file = JSON.parse(serialize(old));
    delete file.state.workoutCutStored;
    delete file.state.workoutCutCooldownEnd;
    expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
    const s = deserialize(JSON.stringify({ ...file, version: 22 }))!;
    expect(s.workoutCutStored).toBe(false);
    expect(s.workoutCutCooldownEnd).toBeNull();
    expect(s).toEqual(old);
    setStats(s, { hunger: 1 });
    startAction(s, s.lastSeenAt, 'burger');
    advanceTo(s, s.action!.endsAt);
    expect(s.cooldownUntil.workout).toBe(workoutEnd + 4 * H);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 23 save (before the low-Energy loss): it starts from zero for a tired adult', () => {
    for (const [cakes, period] of [
      [1, 360],
      [2, 240],
    ] as const) {
      const tired = { hunger: 4, hygiene: 4, happiness: 4, energy: 1.5 };
      const old = petWithCakes('regular', cakes, { age: 50, health: 4, ...tired });
      const file = JSON.parse(serialize(old));
      delete file.state.timers.lowEnergy;
      file.state.timers.healthRegen = 75_600; // half of H1b's 2 h, under the old rule
      expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
      const s = deserialize(JSON.stringify({ ...file, version: 23 }))!;
      expect(s.timers.lowEnergy).toBeNull();
      expect({ ...s, timers: null }).toEqual({ ...old, timers: null });
      // The first simulated minute starts it (and ends the slow regen), and it fires a full period later.
      advanceTo(s, at(s, 1));
      expect(s.timers).toMatchObject({ lowEnergy: 0, healthRegen: null });
      surviveTo(s, period, tired);
      expect(s.stats.health).toBe(4);
      surviveTo(s, period + 1, tired);
      expect(s.stats.health).toBe(3.5);
      expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
    }
  });

  it('migrates a version 24 save (before the Intelligence loss): it starts from zero for an old pet', () => {
    const fed = { health: 5, hunger: 4, hygiene: 4, energy: 4, happiness: 3 };
    const old = petWithCakes('regular', 2, { age: 50, intelligence: 5, ...fed });
    surviveTo(old, 700, fed);
    const file = JSON.parse(serialize(old));
    delete file.state.timers.intelligenceDecay;
    expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
    const s = deserialize(JSON.stringify({ ...file, version: 24 }))!;
    expect(s.timers.intelligenceDecay).toBeNull();
    expect({ ...s, timers: null }).toEqual({ ...old, timers: null });
    // The first simulated minute starts it, and it fires a full 12 h later.
    advanceTo(s, at(s, 701));
    expect(s.timers.intelligenceDecay).toBe(0);
    surviveTo(s, 1420, fed);
    expect(s.stats.intelligence).toBe(5);
    surviveTo(s, 1421, fed);
    expect(s.stats.intelligence).toBe(4.5);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 25 save (before the action queue): nothing is waiting, the running action goes on', () => {
    const old = adult('regular', { hunger: 4, happiness: 3, energy: 3 });
    startAction(old, old.lastSeenAt, 'reading');
    const file = JSON.parse(serialize(old));
    delete file.state.queue;
    expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
    const s = deserialize(JSON.stringify({ ...file, version: 25 }))!;
    expect(s.queue).toEqual([]);
    expect(s).toEqual(beforeIllness(old));
    expect(startAction(s, s.lastSeenAt, 'walk').ok).toBe(true);
    expect(s.queue).toEqual(['walk']);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 26 save (before the vitamins): no protection, the Health losses go on', () => {
    const old = adult('regular', { health: 4, hunger: 0, happiness: 3 });
    runTo(old, 100);
    const file = JSON.parse(serialize(old));
    delete file.state.protectedUntil;
    expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
    const s = deserialize(JSON.stringify({ ...file, version: 26 }))!;
    expect(s.protectedUntil).toBeNull();
    expect(s).toEqual(beforeIllness(old));
    const progress = s.timers.starving!;
    advanceTo(s, s.lastTickAt + MINUTE_MS);
    expect(s.timers.starving).toBeGreaterThan(progress);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 27 save (before the outings): nothing changes, the pet plays on', () => {
    const old = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    startAction(old, old.lastSeenAt, 'reading');
    const file = JSON.parse(serialize(old));
    const s = deserialize(JSON.stringify({ ...file, version: 27 }))!;
    expect(s).toEqual(beforeIllness(old));
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 28 save (before the restaurant and the drinks): nothing changes, the pet plays on', () => {
    const old = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3, money: 20 });
    startAction(old, old.lastSeenAt, 'cinema');
    const file = JSON.parse(serialize(old));
    const s = deserialize(JSON.stringify({ ...file, version: 28 }))!;
    expect(s).toEqual(beforeIllness(old));
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 29 save (before the illness): the pet is healthy, and nothing else changes', () => {
    const old = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    const file = JSON.parse(serialize(old));
    for (const field of ['ill', 'immuneUntil', 'sneezing']) delete file.state[field];
    delete file.state.timers.illnessCount;
    delete file.state.timers.illnessLoss;
    expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
    const s = deserialize(JSON.stringify({ ...file, version: 29 }))!;
    expect(s).toMatchObject({ ill: null, immuneUntil: null, sneezing: null });
    expect(s.timers).toMatchObject({ illnessCount: null, illnessLoss: null });
    expect({ ...s, timers: null }).toEqual({ ...old, timers: null });
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 30 save (before fame): fame 0, no fame count, nothing else changes', () => {
    const old = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    runTo(old, 5);
    const file = JSON.parse(serialize(old));
    delete file.state.stats.fame;
    delete file.state.timers.fameDecay;
    expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
    const s = deserialize(JSON.stringify({ ...file, version: 30 }))!;
    expect(s.stats.fame).toBe(0);
    expect(s.timers.fameDecay).toBeNull();
    expect(s).toEqual(beforeFame(old));
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 31 save (before the minigames): no game, no wanted game, nothing else changes', () => {
    const old = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    startAction(old, old.lastSeenAt, 'reading');
    runTo(old, 5);
    const file = JSON.parse(serialize(old));
    delete file.state.minigame;
    delete file.state.wantedBoardGame;
    expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
    const s = deserialize(JSON.stringify({ ...file, version: 31 }))!;
    expect(s.minigame).toBeNull();
    expect(s.wantedBoardGame).toBeNull();
    expect(s).toEqual(old);
    expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
  });

  it('migrates a version 32 save (one board game): nothing changes, a running game and the wanted one included', () => {
    const old = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    old.wantedBoardGame = 'rockPaperScissors';
    const running = structuredClone(old);
    running.minigame = { id: 'boardGames', game: 'rockPaperScissors', seed: 123, startedAt: running.lastSeenAt };
    for (const before of [old, running]) {
      const s = deserialize(JSON.stringify({ ...JSON.parse(serialize(before)), version: 32 }))!;
      expect(s).toEqual(before);
      expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
    }
  });

  it('migrates a version 33 save (before cooking): a running action goes on with no dish, a running game is kept', () => {
    const reading = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    startAction(reading, reading.lastSeenAt, 'reading');
    const playing = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    startAction(playing, playing.lastSeenAt, 'boardGames');
    for (const before of [reading, playing]) {
      const file = JSON.parse(serialize(before));
      if (file.state.action) {
        delete file.state.action.dish;
        expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
      }
      const s = deserialize(JSON.stringify({ ...file, version: 33 }))!;
      expect(s).toEqual(before);
      expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
    }
    expect(reading.action).toMatchObject({ id: 'reading', dish: null });
  });

  it('migrates a version 34 save (before the craving): none yet, and a dish being eaten goes on', () => {
    const idle = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    const eating = adult('regular', { hunger: 1, happiness: 3, energy: 3, hygiene: 3, money: 5 });
    startAction(eating, eating.lastSeenAt, 'cooking');
    eatCooked(eating, eating.lastSeenAt, eating.minigame!.startedAt, { recipe: 'spaghetti', step: 3 });
    for (const before of [idle, eating]) {
      const file = JSON.parse(serialize(before));
      delete file.state.craving;
      expect(deserialize(JSON.stringify(file))).toBeNull(); // required in the current version
      const s = deserialize(JSON.stringify({ ...file, version: 34 }))!;
      expect(s).toEqual({ ...before, craving: null });
      expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
    }
    expect(SAVE_VERSION).toBe(36);
  });

  it('migrates a version 35 save (before petting and the perfume): neither yet, and a running action goes on', () => {
    const idle = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    const busy = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
    startAction(busy, busy.lastSeenAt, 'reading');
    for (const before of [idle, busy]) {
      const file = JSON.parse(serialize(before));
      for (const field of ['perfumedUntil', 'pettingReadyAt']) {
        const { [field]: _, ...state } = file.state;
        expect(deserialize(JSON.stringify({ ...file, state })), field).toBeNull(); // required in the current version
      }
      delete file.state.perfumedUntil;
      delete file.state.pettingReadyAt;
      const s = deserialize(JSON.stringify({ ...file, version: 35 }))!;
      expect(s).toEqual({ ...before, perfumedUntil: null, pettingReadyAt: null });
      expect(JSON.parse(serialize(s)).version).toBe(SAVE_VERSION);
    }
  });

  it('keeps a craving, met or not, and rejects one for no real dish or met at no real time', () => {
    const load = (craving: unknown) => {
      const file = JSON.parse(serialize(newborn()));
      file.state.craving = craving;
      return deserialize(JSON.stringify(file));
    };
    for (const recipe of RECIPES) {
      for (const metAt of [null, T0]) expect(load({ recipe, metAt })!.craving).toEqual({ recipe, metAt });
    }
    expect(load(null)!.craving).toBeNull();
    for (const bad of [
      'burger',
      { recipe: 'pizza', metAt: null },
      { recipe: 'burger' },
      { recipe: 'burger', metAt: 'now' },
    ]) {
      expect(load(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it.each([1, 2, 3] as const)('keeps the kitchen, a dish being eaten and its step (%i)', (step) => {
    const s = adult('regular', { hunger: 1, happiness: 3, energy: 3, hygiene: 3, money: 5 });
    startAction(s, s.lastSeenAt, 'cooking');
    expect(deserialize(serialize(s))).toEqual(s);
    eatCooked(s, s.lastSeenAt, s.minigame!.startedAt, { recipe: 'spaghetti', step });
    s.cooldownUntil.cooking = s.lastSeenAt + H;
    const loaded = deserialize(serialize(s))!;
    expect(loaded).toEqual(s);
    expect(loaded.action!.dish).toEqual({ recipe: 'spaghetti', step });
  });

  it('rejects a dish on another action, a cooked meal without a real one, and a queued one', () => {
    const load = (id: string, dish: unknown, queue: string[] = []) => {
      const s = adult('regular', { hunger: 1, happiness: 3, energy: 3, hygiene: 3 });
      startAction(s, s.lastSeenAt, 'reading');
      const file = JSON.parse(serialize(s));
      Object.assign(file.state.action, { id, dish });
      file.state.queue = queue;
      return deserialize(JSON.stringify(file));
    };
    const dish = { recipe: 'spaghetti', step: 2 };
    expect(load('cookedMeal', dish)).not.toBeNull();
    expect(load('reading', null)).not.toBeNull();
    expect(load('reading', dish)).toBeNull();
    expect(load('cooking', dish)).toBeNull();
    for (const bad of [
      null,
      undefined,
      'spaghetti',
      { ...dish, step: 0 },
      { ...dish, step: '2' },
      { ...dish, recipe: 'pizza' },
    ]) {
      expect(load('cookedMeal', bad), JSON.stringify(bad)).toBeNull();
    }
    expect(load('reading', null, ['cookedMeal'])).toBeNull();
    expect(load('reading', null, ['cooking'])).toBeNull();
  });

  it.each(BOARD_GAMES)('keeps a running board game, a wanted one and the board games cooldown (%s)', (game) => {
    const s = newborn();
    s.minigame = { id: 'boardGames', game, seed: 123, startedAt: T0 + H };
    s.wantedBoardGame = game;
    s.cooldownUntil.boardGames = T0 + 2 * H;
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('rejects a malformed minigame or wanted game', () => {
    const good = { id: 'boardGames', game: 'rockPaperScissors', seed: 123, startedAt: T0 };
    const load = (fields: object) => {
      const file = JSON.parse(serialize(newborn()));
      Object.assign(file.state, fields);
      return deserialize(JSON.stringify(file));
    };
    expect(load({ minigame: good })).not.toBeNull();
    expect(load({ minigame: { ...good, id: 'reading' } })).toBeNull();
    // The kitchen has no board game, and a board game always has one.
    expect(load({ minigame: { ...good, id: 'cooking', game: null } })).not.toBeNull();
    expect(load({ minigame: { ...good, id: 'cooking' } })).toBeNull();
    expect(load({ minigame: { ...good, game: null } })).toBeNull();
    expect(load({ minigame: { ...good, game: 'chess' } })).toBeNull();
    expect(load({ minigame: { ...good, seed: undefined } })).toBeNull();
    expect(load({ minigame: { ...good, startedAt: 'now' } })).toBeNull();
    expect(load({ minigame: 'boardGames' })).toBeNull();
    expect(load({ wantedBoardGame: 'chess' })).toBeNull();
  });

  it('keeps an illness, an immunity and a sneezing', () => {
    const s = adult();
    s.ill = 'hygiene';
    s.immuneUntil = T0;
    s.sneezing = { strikesAt: T0 + H, seen: false };
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('rejects a malformed illness, immunity or sneezing', () => {
    const bad: [string, unknown][] = [
      ['ill', 'health'],
      ['ill', true],
      ['ill', undefined],
      ['immuneUntil', 'soon'],
      ['immuneUntil', undefined],
      ['sneezing', true],
      ['sneezing', undefined],
      ['sneezing', { strikesAt: null, seen: true }],
      ['sneezing', { strikesAt: T0 }],
    ];
    for (const [field, value] of bad) {
      const file = JSON.parse(serialize(newborn()));
      file.state[field] = value;
      expect(deserialize(JSON.stringify(file)), `${field} ${JSON.stringify(value)}`).toBeNull();
    }
  });

  it('rejects a protection time that is not a number or null', () => {
    for (const bad of ['soon', undefined, true]) {
      const file = JSON.parse(serialize(newborn()));
      file.state.protectedUntil = bad;
      expect(deserialize(JSON.stringify(file)), String(bad)).toBeNull();
    }
  });

  it('rejects a queue that is not a list of actions', () => {
    for (const bad of [null, 'walk', ['nap'], [1], [null]]) {
      const file = JSON.parse(serialize(newborn()));
      file.state.queue = bad;
      expect(deserialize(JSON.stringify(file)), JSON.stringify(bad)).toBeNull();
    }
  });

  it('keeps a queue with the bed in it', () => {
    const s = adult('regular', { hunger: 4, happiness: 3, energy: 2, intelligence: 4 });
    startAction(s, s.lastSeenAt, 'reading');
    goToBed(s, s.lastSeenAt);
    startAction(s, s.lastSeenAt, 'salad');
    expect(s.queue).toEqual(['bed', 'salad']);
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('rejects a birthday count that is not a whole number from 0 to 2', () => {
    for (const bad of [-1, 3, 0.5, '1', null]) {
      const file = JSON.parse(serialize(newborn()));
      file.state.birthdaysCelebrated = bad;
      expect(deserialize(JSON.stringify(file)), String(bad)).toBeNull();
    }
    const file = JSON.parse(serialize(newborn()));
    delete file.state.birthdaysCelebrated;
    expect(deserialize(JSON.stringify(file))).toBeNull();
  });

  it('rejects an unpaired overeat time that is not a number or null', () => {
    const bad = JSON.parse(serialize(newborn()));
    bad.state.unpairedOvereatAt = 'lunch';
    expect(deserialize(JSON.stringify(bad))).toBeNull();
    delete bad.state.unpairedOvereatAt;
    expect(deserialize(JSON.stringify(bad))).toBeNull();
  });

  it('rejects a meal Hygiene list that is not a list of numbers', () => {
    const bad = JSON.parse(serialize(newborn()));
    bad.state.mealHygieneDue = ['later'];
    expect(deserialize(JSON.stringify(bad))).toBeNull();
    delete bad.state.mealHygieneDue;
    expect(deserialize(JSON.stringify(bad))).toBeNull();
  });

  it('rejects a save whose away flag is missing or not a boolean', () => {
    const bad = JSON.parse(serialize(newborn()));
    bad.state.away = 'yes';
    expect(deserialize(JSON.stringify(bad))).toBeNull();
    delete bad.state.away;
    expect(deserialize(JSON.stringify(bad))).toBeNull();
  });

  it('rejects a coffee rush time that is not a number or null', () => {
    const bad = JSON.parse(serialize(newborn()));
    bad.state.coffeeRushUntil = 'tonight';
    expect(deserialize(JSON.stringify(bad))).toBeNull();
    delete bad.state.coffeeRushUntil;
    expect(deserialize(JSON.stringify(bad))).toBeNull();
  });

  it('rejects an unpaired busk time that is not a number or null', () => {
    const bad = JSON.parse(serialize(newborn()));
    bad.state.unpairedBuskAt = 'yesterday';
    expect(deserialize(JSON.stringify(bad))).toBeNull();
    delete bad.state.unpairedBuskAt;
    expect(deserialize(JSON.stringify(bad))).toBeNull();
  });

  it('rejects a cake log that is not a list of numbers', () => {
    const bad = JSON.parse(serialize(newborn()));
    bad.state.cakeLog = [null];
    expect(deserialize(JSON.stringify(bad))).toBeNull();
    delete bad.state.cakeLog;
    expect(deserialize(JSON.stringify(bad))).toBeNull();
  });

  it('rejects stats outside 0–5 or off the 0.5 grid', () => {
    const withArt = (art: number) => {
      const save = JSON.parse(serialize(newborn()));
      save.state.stats.art = art;
      return JSON.stringify(save);
    };
    for (const art of [2.3, 5.5, -0.5]) expect(deserialize(withArt(art)), `art ${art}`).toBeNull();
    for (const art of [4.5, 0]) expect(deserialize(withArt(art))?.stats.art, `art ${art}`).toBe(art);
    const store = memoryStore();
    store.setItem(SAVE_KEY, withArt(2.3));
    expect(openSave(store)).toEqual({ kind: 'backedUp' });
  });

  it('rejects a coffee log that is not a list of numbers', () => {
    const s = newborn();
    const bad = JSON.parse(serialize(s));
    bad.state.coffeeLog = ['soon'];
    expect(deserialize(JSON.stringify(bad))).toBeNull();
    delete bad.state.coffeeLog;
    expect(deserialize(JSON.stringify(bad))).toBeNull();
  });

  it('migrates a version 2 save through the localStorage adapter too', () => {
    const store = memoryStore();
    store.setItem(SAVE_KEY, V2_SAVE);
    const opened = openSave(store);
    expect(opened.kind === 'loaded' && opened.state.stats.art).toBe(0);
  });

  it('localStorage adapter saves and loads under a fixed key', () => {
    const store = memoryStore();
    const s = newborn();
    const text = saveGame(store, s);
    expect(text).not.toBeNull();
    expect(store.getItem(SAVE_KEY)).toBe(text);
    expect(openSave(store)).toEqual({ kind: 'loaded', state: s, text });
  });
});

describe('A save that cannot be loaded is never written over (3.1)', () => {
  it('readSave says why a save cannot be loaded', () => {
    const s = newborn();
    expect(readSave(serialize(s))).toEqual({ ok: true, state: s });
    expect(readSave(JSON.stringify({ version: SAVE_VERSION + 1, state: s }))).toEqual({ ok: false, reason: 'newer' });
    // Even when it names a game this build has never heard of: the reason a new board game bumps the version.
    const file = { version: SAVE_VERSION + 1, state: { ...s, wantedBoardGame: 'chess' } };
    expect(readSave(JSON.stringify(file))).toEqual({ ok: false, reason: 'newer' });
    expect(readSave('{')).toEqual({ ok: false, reason: 'unreadable' });
    expect(readSave(JSON.stringify({ version: 1, state: s }))).toEqual({ ok: false, reason: 'unreadable' });
  });

  it('an empty store opens no save and writes nothing', () => {
    const store = recordingStore();
    expect(openSave(store)).toEqual({ kind: 'none' });
    expect(store.writes).toEqual([]);
  });

  it('a save from a newer version is left byte-identical, with no backup', () => {
    const store = memoryStore();
    const text = JSON.stringify({ version: SAVE_VERSION + 1, state: { anything: 'new' } });
    store.setItem(SAVE_KEY, text);
    expect(openSave(store)).toEqual({ kind: 'newer' });
    expect(store.getItem(SAVE_KEY)).toBe(text);
    expect(store.getItem(BACKUP_KEY)).toBeNull();
  });

  it('an unreadable save is copied to the backup key', () => {
    const store = memoryStore();
    store.setItem(SAVE_KEY, 'not json');
    store.setItem(BACKUP_KEY, 'an older backup');
    expect(openSave(store)).toEqual({ kind: 'backedUp' });
    expect(store.getItem(BACKUP_KEY)).toBe('not json');
  });

  it('a store that refuses writes still opens a new game over an unreadable save', () => {
    const store: KeyValueStore = {
      getItem: (k) => (k === SAVE_KEY ? 'not json' : null),
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
    };
    expect(openSave(store)).toEqual({ kind: 'backedUp' });
  });

  it('a store that refuses reads opens no save', () => {
    const store: KeyValueStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {},
      removeItem: () => {},
    };
    expect(openSave(store)).toEqual({ kind: 'none' });
  });
});

function recordingStore(): KeyValueStore & { writes: string[] } {
  const inner = memoryStore();
  const writes: string[] = [];
  return {
    writes,
    getItem: (k) => inner.getItem(k),
    setItem: (k, v) => {
      writes.push(k);
      inner.setItem(k, v);
    },
    removeItem: (k) => {
      writes.push(k);
      inner.removeItem(k);
    },
  };
}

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

/**
 * A save written by milestone 5 (save version 6): a fit 45-year-old pet, so its happiness decay
 * timer is off (null), with a haircut and the mustache.
 */
const V6_SAVE = JSON.stringify({
  version: 6,
  state: {
    rng: 135792468,
    generation: 4,
    petType: 'nerd',
    hair: 'sidePart',
    mustache: true,
    phase: 'alive',
    eggStartedAt: T0,
    bornAt: born,
    endedAt: null,
    lastTickAt: born + 5400 * MINUTE_MS,
    lastSeenAt: born + 5400 * MINUTE_MS + 20_000,
    minutesAlive: 5400,
    stats: {
      health: 5,
      hunger: 5,
      happiness: 4,
      hygiene: 5,
      energy: 5,
      fitness: 4.5,
      intelligence: 3,
      art: 1,
      money: 12,
    },
    inBed: false,
    timers: {
      hungerDecay: 7200,
      hygieneDecay: 3600,
      fitnessDecay: 10800,
      energyDecay: 1440,
      happinessDecay: null,
      starving: null,
      starvingEnergy: null,
      filthy: null,
      energyRegen: null,
      healthRegen: null,
      randomSleep: null,
    },
    pendingCollapse: false,
    autoWakeAtMinute: null,
    fitnessBonusActive: false,
    naturalDeathAtMinute: null,
    hatchAnimationPending: false,
    action: null,
    cooldownUntil: { workout: born + 5500 * MINUTE_MS },
    cakeBonusAt: born + 5000 * MINUTE_MS,
    saladBonusAt: null,
    coffeeLog: [],
  },
});

/** What the migrations after version 6 do to the timers of an older save. */
function fromV6Timers(timers: Record<string, number | null> | null): Record<string, number | null> | null {
  if (timers === null) return null;
  // v7 → v8 added starvingSad and filthySad; v10 → v11 removes them with starvingEnergy.
  const { starvingEnergy: _, ...kept } = timers;
  return v14TimersToV15({
    ...kept,
    happinessDecay: timers.happinessDecay ?? 0, // v6 → v7: unconditional
    miserable: null, // v10 → v11: H6
    happinessRegen: null, // v15 → v16: the Happiness sleep regen
    lowEnergy: null, // v23 → v24: the low-Energy Health loss (H7)
    intelligenceDecay: null, // v24 → v25: the old pet's Intelligence loss
    illnessCount: null, // v29 → v30: the illness
    illnessLoss: null,
    fameDecay: null, // v30 → v31: fame's decay
  });
}

/** What the v14 → v15 migration does to the timers: progress × 7 (TIMER_UNITS 21600 → 151200). */
function v14TimersToV15(timers: Record<string, number | null>): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const [k, v] of Object.entries(timers)) out[k] = v === null ? null : v * 7;
  return out;
}

/**
 * A save written by balance update 4 (save version 10): a starving, filthy, miserable pet, awake and
 * idle, with progress on the three timers balance update 5 removes.
 */
const V10_SAVE = JSON.stringify({
  version: 10,
  state: {
    rng: 192837465,
    generation: 5,
    petType: 'regular',
    hair: 'bob',
    mustache: false,
    phase: 'alive',
    eggStartedAt: T0,
    bornAt: born,
    endedAt: null,
    lastTickAt: born + 2000 * MINUTE_MS,
    lastSeenAt: born + 2000 * MINUTE_MS + 15_000,
    minutesAlive: 2000,
    stats: {
      health: 5,
      hunger: 0,
      happiness: 0,
      hygiene: 0,
      energy: 4,
      fitness: 1,
      intelligence: 2,
      art: 1.5,
      money: 9,
    },
    inBed: false,
    timers: {
      hungerDecay: 3600,
      hygieneDecay: 3600,
      fitnessDecay: 3600,
      happinessDecay: 10800,
      energyDecay: 7200,
      starving: 5400,
      starvingEnergy: 3600,
      filthy: 10800,
      starvingSad: 7200,
      filthySad: 1800,
      energyRegen: null,
      healthRegen: null,
      randomSleep: 0,
    },
    pendingCollapse: false,
    autoWakeAtMinute: null,
    fitnessBonusActive: false,
    naturalDeathAtMinute: null,
    hatchAnimationPending: false,
    action: null,
    cooldownUntil: { walk: born + 2100 * MINUTE_MS },
    cakeBonusAt: null,
    saladBonusAt: null,
    coffeeLog: [born + 1990 * MINUTE_MS],
    cakeLog: [],
    unpairedBuskAt: born + 1900 * MINUTE_MS,
  },
});

/** What the migrations after version 6 add to an older save. */
function fromV6<
  T extends { timers: Record<string, number | null> | null; minutesAlive: number; stats?: object | null },
>(
  state: T,
): T & {
  cakeLog: number[];
  unpairedBuskAt: null;
  coffeeRushUntil: null;
  away: false;
  mealHygieneDue: number[];
  unpairedOvereatAt: null;
  birthdaysCelebrated: number;
  walkConsolationAt: null;
  workoutCutStored: false;
  workoutCutCooldownEnd: null;
  queue: never[];
  protectedUntil: null;
  ill: null;
  immuneUntil: null;
  sneezing: null;
  minigame: null;
  wantedBoardGame: null;
  craving: null;
  perfumedUntil: null;
  pettingReadyAt: null;
} {
  return {
    ...state,
    ...(state.stats ? { stats: { ...state.stats, fame: 0 } } : {}), // v30 → v31: no fame yet
    timers: fromV6Timers(state.timers),
    cakeLog: [], // v8 → v9: empty cake log
    unpairedBuskAt: null, // v9 → v10: no busk waiting for its pair
    coffeeRushUntil: null, // v11 → v12: none of these saves has 4 coffees in its log
    away: false, // v16 → v17: the player is present
    mealHygieneDue: [], // v17 → v18: no meal's delayed Hygiene loss waiting
    unpairedOvereatAt: null, // v18 → v19: no overeat waiting for its pair
    birthdaysCelebrated: v19StepsAt(state.minutesAlive), // v19 → v20: the steps reached
    walkConsolationAt: null, // v21 → v22: no failed walk has given its Happiness yet
    workoutCutStored: false, // v22 → v23: no burger's cut waiting
    workoutCutCooldownEnd: null, // v22 → v23: no workout cooldown cut yet
    queue: [], // v25 → v26: nothing waiting
    protectedUntil: null, // v26 → v27: no vitamins taken yet
    ill: null, // v29 → v30: healthy
    immuneUntil: null, // v29 → v30: never cured
    sneezing: null, // v29 → v30: not catching anything
    minigame: null, // v31 → v32: no game running
    wantedBoardGame: null, // v31 → v32: none wanted
    craving: null, // v34 → v35: none yet
    perfumedUntil: null, // v35 → v36: no perfume used yet
    pettingReadyAt: null, // v35 → v36: never petted
  };
}

/**
 * v29 → v30: the count toward an illness, already running in the current pet, starts over; v30 → v31:
 * so does fame's (beforeFame).
 */
function beforeIllness(s: GameState): GameState {
  return beforeFame({ ...s, timers: { ...s.timers, illnessCount: null } });
}

/** v30 → v31: fame's count, already running in an adult, starts over at the first simulated minute. */
function beforeFame(s: GameState): GameState {
  return { ...s, timers: { ...s.timers, fameDecay: null } };
}

/** What the v20 → v21 migration does to a running action: workoutGivesFitness is gone. */
function v20ActionToV21(action: Record<string, unknown>): Record<string, unknown> {
  const { workoutGivesFitness: _, ...kept } = action;
  return kept;
}

/** What the v5 → v6 migration gives a pet from an older save. */
const V6_LOOK = { hair: 'crew', mustache: false };

/** A save written by milestone 5b (save version 5): a 40-year-old pet, from before the haircuts. */
const V5_SAVE = JSON.stringify({
  version: 5,
  state: {
    rng: 246813579,
    generation: 3,
    petType: 'artistic',
    phase: 'alive',
    eggStartedAt: T0,
    bornAt: born,
    endedAt: null,
    lastTickAt: born + 4800 * MINUTE_MS,
    lastSeenAt: born + 4800 * MINUTE_MS + 12_000,
    minutesAlive: 4800,
    stats: {
      health: 4,
      hunger: 3,
      happiness: 4,
      hygiene: 3,
      energy: 3.5,
      fitness: 2,
      intelligence: 2,
      art: 3,
      money: 25,
    },
    inBed: false,
    timers: {
      hungerDecay: 10800,
      hygieneDecay: 3600,
      fitnessDecay: 7200,
      energyDecay: 1440,
      happinessDecay: 3600,
      starving: null,
      starvingEnergy: null,
      filthy: null,
      energyRegen: null,
      healthRegen: 5400,
      randomSleep: null,
    },
    pendingCollapse: false,
    autoWakeAtMinute: null,
    fitnessBonusActive: false,
    naturalDeathAtMinute: null,
    hatchAnimationPending: false,
    action: null,
    cooldownUntil: { arts: born + 4850 * MINUTE_MS },
    cakeBonusAt: null,
    saladBonusAt: null,
    coffeeLog: [born + 4700 * MINUTE_MS],
  },
});

/**
 * A save written by balance update 2 (save version 4): a pet reading (8 min under the old rules),
 * with a workout cooldown from the old 3 h rule. No coffee log.
 */
const V4_SAVE = JSON.stringify({
  version: 4,
  state: {
    rng: 987654321,
    generation: 4,
    petType: 'regular',
    phase: 'alive',
    eggStartedAt: T0,
    bornAt: born,
    endedAt: null,
    lastTickAt: born + 300 * MINUTE_MS,
    lastSeenAt: born + 300 * MINUTE_MS + 20_000,
    minutesAlive: 300,
    stats: {
      health: 4,
      hunger: 4,
      happiness: 3,
      hygiene: 3,
      energy: 3,
      fitness: 1.5,
      intelligence: 2,
      art: 1,
      money: 40,
    },
    inBed: false,
    timers: {
      hungerDecay: 3600,
      hygieneDecay: 7200,
      fitnessDecay: 9000,
      energyDecay: 2880,
      happinessDecay: 9000,
      starving: null,
      starvingEnergy: null,
      filthy: null,
      energyRegen: null,
      healthRegen: 10800,
      randomSleep: null,
    },
    pendingCollapse: false,
    autoWakeAtMinute: null,
    fitnessBonusActive: false,
    naturalDeathAtMinute: null,
    hatchAnimationPending: false,
    action: {
      id: 'reading',
      startedAt: born + 300 * MINUTE_MS + 10_000,
      endsAt: born + 308 * MINUTE_MS + 10_000,
      bathSteps: 0,
      workoutGivesFitness: false,
      laborPayMalus: 0,
    },
    cooldownUntil: { workout: born + 400 * MINUTE_MS },
    cakeBonusAt: null,
    saladBonusAt: born + 200 * MINUTE_MS,
  },
});

/** What the v3 → v4 migration does to the timers: progress × 3 (TIMER_UNITS 7200 → 21600), new drain timer. */
function v3TimersToV4(timers: Record<string, number | null>): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const [k, v] of Object.entries(timers)) out[k] = v === null ? null : v * 3;
  return { ...out, starvingEnergy: null };
}

/**
 * A save written by balance update 1 (save version 3): a starving, filthy pet, awake and idle.
 * Timer progress is in 7200ths. H3 is 1 h into 3 h, H4 2 h into 4 h.
 */
const V3_SAVE = JSON.stringify({
  version: 3,
  state: {
    rng: 123456789,
    generation: 2,
    petType: 'regular',
    phase: 'alive',
    eggStartedAt: T0,
    bornAt: born,
    endedAt: null,
    lastTickAt: born + 900 * MINUTE_MS,
    lastSeenAt: born + 900 * MINUTE_MS + 5_000,
    minutesAlive: 900,
    stats: {
      health: 4,
      hunger: 0,
      happiness: 2,
      hygiene: 0,
      energy: 4,
      fitness: 1,
      intelligence: 1,
      art: 0.5,
      money: 7,
    },
    inBed: false,
    timers: {
      hungerDecay: 1200,
      hygieneDecay: 2400,
      fitnessDecay: 3000,
      energyDecay: 960,
      happinessDecay: 1500,
      starving: 2400,
      filthy: 3600,
      energyRegen: null,
      healthRegen: null,
      randomSleep: null,
    },
    pendingCollapse: false,
    autoWakeAtMinute: null,
    fitnessBonusActive: false,
    naturalDeathAtMinute: null,
    hatchAnimationPending: false,
    action: null,
    cooldownUntil: { reading: born + 1000 * MINUTE_MS },
    cakeBonusAt: null,
    saladBonusAt: null,
  },
});

/** A save written by milestone 2 (save version 2): a pet doing manual labor, with two cooldowns. */
const V2_SAVE = JSON.stringify({
  version: 2,
  state: {
    rng: 2654435769,
    generation: 3,
    petType: 'nerd',
    phase: 'alive',
    eggStartedAt: T0,
    bornAt: born,
    endedAt: null,
    lastTickAt: born + 600 * MINUTE_MS,
    lastSeenAt: born + 600 * MINUTE_MS + 12_000,
    minutesAlive: 600,
    stats: {
      health: 3.5,
      hunger: 3,
      happiness: 2.5,
      hygiene: 1.5,
      energy: 3,
      fitness: 2.5,
      intelligence: 1,
      money: 11,
    },
    inBed: false,
    timers: {
      hungerDecay: 3600,
      hygieneDecay: 0,
      fitnessDecay: 2500,
      energyDecay: 960,
      happinessDecay: 6000,
      starving: null,
      filthy: null,
      energyRegen: null,
      healthRegen: 1200,
      randomSleep: null,
    },
    pendingCollapse: false,
    autoWakeAtMinute: null,
    fitnessBonusActive: false,
    naturalDeathAtMinute: null,
    hatchAnimationPending: false,
    action: {
      id: 'manualLabor',
      startedAt: born + 600 * MINUTE_MS + 10_000,
      endsAt: born + 615 * MINUTE_MS + 10_000,
      bathSteps: 0,
      workoutGivesFitness: false,
    },
    cooldownUntil: { arts: born + 700 * MINUTE_MS, deskJob: born + 800 * MINUTE_MS },
    cakeBonusAt: born + 100 * MINUTE_MS,
    saladBonusAt: null,
  },
});

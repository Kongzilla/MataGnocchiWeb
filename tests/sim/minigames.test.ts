import { describe, expect, it } from 'vitest';
import {
  ACTION_IDS,
  BOARD_GAME,
  BOARD_GAMES,
  MINUTE_MS,
  actionStatus,
  advanceTo,
  bedStatus,
  busyInfo,
  cancelAction,
  debugWantBoardGame,
  endMinigame,
  goToBed,
  isBusy,
  setAway,
  startAction,
  unqueueAction,
} from '../../src/sim';
import type { GameState, MinigameResult, SimEvent } from '../../src/sim';
import { adult, at, begin, drawsBetween, pet, rigNextRoll, runTo, setStats } from '../helpers';

// Minigames in the simulation (spec 5.1): busy, but never a timed action. The board games stand for all of them.

const WELL = { hunger: 4, happiness: 3, hygiene: 5, energy: 3, health: 4, money: 20 } as const;

/** Start a board game at the current time (must be accepted). */
function play(s: GameState, now = s.lastSeenAt): SimEvent[] {
  const r = startAction(s, now, 'boardGames');
  if (!r.ok) throw new Error(`boardGames refused: ${r.reason}`);
  return r.events;
}

/** End the running game with this result (must be accepted). */
function end(s: GameState, result: MinigameResult, now = s.lastSeenAt): SimEvent[] {
  const r = endMinigame(s, now, s.minigame!.startedAt, result);
  if (!r.ok) throw new Error(`end refused: ${r.reason}`);
  return r.events;
}

const types = (events: SimEvent[]) => events.map((e) => e.type);

describe('starting a minigame', () => {
  it('starting draws the wanted game, then a seed, each time', () => {
    const s = pet('regular', WELL);
    const now = at(s, 1) + 700;
    advanceTo(s, now);
    const rng = s.rng;
    const events = play(s, now);
    expect(drawsBetween(rng, s.rng)).toBe(2); // the game, then the seed
    const game = s.wantedBoardGame!;
    expect(BOARD_GAMES).toContain(game);
    expect(s.minigame).toEqual({
      id: 'boardGames',
      game,
      seed: expect.any(Number),
      startedAt: now,
    });
    const seed = s.minigame!.seed;
    expect(events).toEqual([{ type: 'minigameStarted', at: now, minigame: 'boardGames', game, seed }]);
    end(s, 'cancelled');
    const again = s.rng;
    play(s);
    expect(drawsBetween(again, s.rng)).toBe(1); // the game it wants is known: only a new seed
    expect(s.minigame!.seed).not.toBe(seed);
    expect(s.minigame!.game).toBe(game);
  });

  it('a pet that wants no game draws one of the four, equally likely', () => {
    const seeds = 4000;
    const counts = Object.fromEntries(BOARD_GAMES.map((g) => [g, 0]));
    const start = pet('regular', WELL);
    for (let seed = 0; seed < seeds; seed++) {
      const s = structuredClone(start);
      s.rng = seed;
      play(s);
      counts[s.minigame!.game!]!++;
    }
    expect(Object.keys(counts)).toEqual(['rockPaperScissors', 'ticTacToe', 'numberGuessing', 'mentalMath']);
    for (const n of Object.values(counts)) {
      expect(n / seeds).toBeGreaterThan(0.22);
      expect(n / seeds).toBeLessThan(0.28);
    }
  });

  it.each(BOARD_GAMES)('a cancelled game is wanted again, a finished one gives way to a new draw (%s)', (game) => {
    const s = pet('regular', WELL);
    s.wantedBoardGame = game;
    for (let i = 0; i < 3; i++) {
      play(s);
      expect(s.minigame!.game).toBe(game);
      end(s, 'cancelled');
      expect(s.wantedBoardGame).toBe(game);
    }
    play(s);
    end(s, 'failure');
    expect(s.wantedBoardGame).toBeNull();
    const next = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      const again = structuredClone(s);
      again.cooldownUntil = {};
      again.rng = seed;
      play(again);
      next.add(again.minigame!.game!);
    }
    expect(next.size).toBe(BOARD_GAMES.length);
  });
});

describe('while a minigame runs', () => {
  it.each([
    ['young', () => pet('regular', WELL)],
    ['adult', () => adult('regular', WELL)],
  ] as const)('a game is busy, but never the running action (%s)', (_name, make) => {
    const s = make();
    play(s);
    expect(s.action).toBeNull();
    expect(isBusy(s)).toBe(true);
    expect(busyInfo(s, s.lastSeenAt)).toBeNull();
    const busy = { kind: 'unavailable', reason: 'busy' };
    for (const id of [...ACTION_IDS, 'boardGames'] as const) {
      const status = actionStatus(s, s.lastSeenAt, id);
      if (status.kind === 'unavailable' && status.reason === 'too-young') continue; // not in the menu at all
      expect(status, id).toEqual(busy);
      expect(startAction(s, s.lastSeenAt, id), id).toMatchObject({ ok: false, reason: 'busy', headShake: false });
    }
    expect(bedStatus(s)).toEqual(busy);
    expect(goToBed(s, s.lastSeenAt)).toMatchObject({ ok: false, reason: 'busy' });
    expect(cancelAction(s, s.lastSeenAt)).toMatchObject({ ok: false, reason: 'not-busy' });
    expect(s.queue).toEqual([]);
    expect(s.minigame).not.toBeNull();
  });

  it('board games never join the queue', () => {
    const reading = adult('regular', WELL);
    begin(reading, reading.lastSeenAt, 'reading');
    const status = (s: GameState) => actionStatus(s, s.lastSeenAt, 'boardGames');
    expect(status(reading)).toEqual({ kind: 'unavailable', reason: 'busy' });
    expect(startAction(reading, reading.lastSeenAt, 'boardGames')).toMatchObject({ ok: false, reason: 'busy' });
    expect(reading.queue).toEqual([]);

    const inBed = adult('regular', { ...WELL, energy: 2 });
    goToBed(inBed, inBed.lastSeenAt);
    expect(status(inBed)).toEqual({ kind: 'unavailable', reason: 'asleep' });

    // Free, but an action held by a waiting cake (8.5) comes first.
    const held = adult('regular', WELL);
    held.queue = ['walk'];
    expect(status(held)).toEqual({ kind: 'unavailable', reason: 'busy' });
    expect(unqueueAction(held, held.lastSeenAt, 0, null).ok).toBe(true);
    expect(status(held)).toEqual({ kind: 'available' });
  });

  it('time passes during a game', () => {
    const playing = pet('regular', WELL);
    const idle = structuredClone(playing);
    play(playing);
    runTo(playing, 90);
    runTo(idle, 90);
    expect(playing.stats).toEqual(idle.stats);
    expect(playing.timers).toEqual(idle.timers);
    expect(playing.stats.hunger).toBeLessThan(WELL.hunger);
    expect(playing.minigame).not.toBeNull(); // no end of its own
  });

  it('a collapse waits for the end of the game', () => {
    for (const result of ['success', 'cancelled'] as const) {
      const s = pet('regular', { ...WELL, energy: 0.5 });
      play(s);
      expect(types(runTo(s, 95))).not.toContain('collapsed'); // Energy 0 since minute 90
      expect(s.stats.energy).toBe(0);
      expect(s.inBed).toBe(false);
      const events = end(s, result, at(s, 96) + 300);
      expect(events, result).toContainEqual({ type: 'collapsed', at: at(s, 96) + 300 });
      expect(s.inBed).toBe(true);
      expect(s.minigame).toBeNull();
    }
  });

  it('random sleep skips a minute during a game', () => {
    const s = pet('regular', { ...WELL, happiness: 0.5 });
    runTo(s, 50);
    play(s);
    rigNextRoll(s, 0); // it would fall asleep
    const rng = s.rng;
    const events = runTo(s, 61); // the roll of minute 60
    expect(s.rng).toBe(rng);
    expect(types(events)).not.toContain('fellAsleep');
  });

  it('a sickness strike strikes, and the game goes on', () => {
    const s = adult('regular', WELL);
    s.sneezing = { strikesAt: s.lastSeenAt + 5 * MINUTE_MS, seen: true };
    play(s);
    const game = structuredClone(s.minigame);
    expect(game).not.toBeNull();
    const events = advanceTo(s, s.lastSeenAt + 10 * MINUTE_MS);
    expect(types(events)).toContain('fellIll');
    expect(s.minigame).toEqual(game);
  });
});

describe('ending a minigame', () => {
  it.each(['success', 'failure'] as const)('%s: completed, a 1.5 h cooldown, and nothing wanted any more', (result) => {
    const s = pet('regular', WELL);
    s.wantedBoardGame = 'rockPaperScissors';
    play(s);
    const now = at(s, 1) + 250;
    const events = end(s, result, now);
    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'minigameCompleted',
        at: now,
        minigame: 'boardGames',
        game: 'rockPaperScissors',
        success: result === 'success',
      }),
    );
    expect(s.minigame).toBeNull();
    expect(isBusy(s)).toBe(false);
    expect(s.wantedBoardGame).toBeNull();
    expect(BOARD_GAME.cooldownMs).toBe(90 * MINUTE_MS);
    const readyAt = now + 90 * MINUTE_MS;
    expect(s.cooldownUntil).toEqual({ boardGames: readyAt });
    expect(actionStatus(s, readyAt - 1, 'boardGames')).toEqual({ kind: 'cooldown', readyAt });
    advanceTo(s, readyAt);
    expect(actionStatus(s, readyAt, 'boardGames')).toEqual({ kind: 'available' });
  });

  it('cancelled: nothing happened, and the pet still wants the same game', () => {
    const s = pet('regular', WELL);
    s.wantedBoardGame = 'rockPaperScissors';
    play(s);
    const { minigame: _game, ...before } = structuredClone(s);
    const events = end(s, 'cancelled');
    expect(events).toEqual([
      { type: 'minigameCancelled', at: s.lastSeenAt, minigame: 'boardGames', game: 'rockPaperScissors' },
    ]);
    const { minigame, ...after } = s;
    expect(minigame).toBeNull();
    expect(after).toEqual(before);
    expect(after.wantedBoardGame).toBe('rockPaperScissors');
    expect(actionStatus(s, s.lastSeenAt, 'boardGames')).toEqual({ kind: 'available' }); // a free retry
  });

  it('a stale end is refused', () => {
    const s = pet('regular', WELL);
    const refused = { ok: false, reason: 'not-playing', headShake: false };
    expect(endMinigame(s, s.lastSeenAt, s.lastSeenAt, 'success')).toMatchObject(refused);
    play(s);
    expect(endMinigame(s, s.lastSeenAt, s.lastSeenAt - 1, 'success')).toMatchObject(refused);
    expect(s.minigame).not.toBeNull();
    expect(s.cooldownUntil).toEqual({});
  });

  it('leaving cancels nothing: a tired pet goes to bed once the game is cancelled', () => {
    const s = pet('regular', { ...WELL, energy: 0.5 });
    s.wantedBoardGame = 'rockPaperScissors';
    play(s);
    expect(setAway(s, s.lastSeenAt + 400, true).events).toEqual([]);
    expect(s.minigame).not.toBeNull();
    const now = s.lastSeenAt + 1000;
    const { events } = endMinigame(s, now, s.minigame!.startedAt, 'cancelled');
    expect(events).toEqual([
      { type: 'minigameCancelled', at: now, minigame: 'boardGames', game: 'rockPaperScissors' },
      { type: 'fellAsleep', at: now, cause: 'away' },
    ]);
    expect(s.cooldownUntil).toEqual({});
  });

  it('coming back cancels nothing', () => {
    const s = pet('regular', WELL);
    play(s);
    expect(setAway(s, s.lastSeenAt, false).events).toEqual([]);
    expect(s.minigame).not.toBeNull();
  });

  it('a death interrupts it: nothing happened', () => {
    const s = pet('regular', WELL);
    play(s);
    setStats(s, { health: 0 });
    const died = runTo(s, 2);
    expect(died).toContainEqual(expect.objectContaining({ type: 'minigameInterrupted', cause: 'diedOfHealth' }));
    expect(s).toMatchObject({ phase: 'dead', minigame: null, cooldownUntil: {} });
    expect(endMinigame(s, s.lastSeenAt, at(s, 0), 'success')).toMatchObject({ ok: false, reason: 'not-alive' });

    const old = pet('regular', { ...WELL, age: 99 });
    runTo(old, 1); // schedules the natural death
    play(old);
    old.naturalDeathAtMinute = old.minutesAlive + 2;
    const left = runTo(old, 5);
    expect(left).toContainEqual(expect.objectContaining({ type: 'minigameInterrupted', cause: 'departed' }));
    expect(old).toMatchObject({ phase: 'departed', minigame: null, cooldownUntil: {} });
  });

  it('live and offline give the same result', () => {
    const run = (stepMs: number | null) => {
      const s = adult('regular', { ...WELL, energy: 0.5 });
      const t0 = s.lastSeenAt;
      const go = (to: number) => {
        if (stepMs) for (let t = s.lastSeenAt + stepMs; t < to; t += stepMs) advanceTo(s, t);
        advanceTo(s, to);
      };
      go(t0 + 20 * MINUTE_MS + 123);
      play(s);
      go(t0 + 200 * MINUTE_MS + 456); // through Energy 0
      expect(types(end(s, 'success'))).toContain('collapsed');
      go(t0 + 400 * MINUTE_MS);
      return s;
    };
    expect(run(7_000)).toEqual(run(null));
  });
});

describe('the debug panel', () => {
  it('chooses the next game, for one finished game, and leaves a running one alone', () => {
    const s = pet('regular', WELL);
    debugWantBoardGame(s, s.lastSeenAt, 'mentalMath');
    play(s);
    expect(s.minigame!.game).toBe('mentalMath');
    const running = structuredClone(s.minigame);
    debugWantBoardGame(s, s.lastSeenAt, 'ticTacToe');
    expect(s.minigame).toEqual(running);
    end(s, 'cancelled');
    play(s);
    expect(s.minigame!.game).toBe('ticTacToe');
    end(s, 'success');
    expect(s.wantedBoardGame).toBeNull();
    // Null: back to a random draw.
    debugWantBoardGame(s, s.lastSeenAt, 'numberGuessing');
    debugWantBoardGame(s, s.lastSeenAt, null);
    expect(s.wantedBoardGame).toBeNull();
  });
});

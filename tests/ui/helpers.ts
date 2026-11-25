import { createGame } from '../../src/sim';
import type { GameState } from '../../src/sim';
import { GameController } from '../../src/ui/controller';
import { T0, pet, runTo, setStats, surviveTo } from '../helpers';

/** A controller with a fake game clock, a fake real clock and a recorded save. */
export function harness(state: GameState = createGame(1, T0)) {
  const clock = {
    t: state.lastSeenAt,
    now() {
      return this.t;
    },
  };
  const real = { t: 1_000_000 };
  /** The wall clock only moves when a test says so (`suspend`), so moving game time alone is a debug skip. */
  const wall = { t: 5_000_000 };
  const saves: GameState[] = [];
  const controller = new GameController(state, {
    clock,
    realNow: () => real.t,
    wallNow: () => wall.t,
    save: (s) => saves.push(structuredClone(s)),
  });
  return {
    controller,
    saves,
    /** Move game time and real time forward together. */
    advance(ms: number, realMs = ms) {
      clock.t += ms;
      real.t += realMs;
    },
    /** The computer sleeps for `ms`: game time and the wall clock move on, no update runs. */
    suspend(ms: number) {
      clock.t += ms;
      wall.t += ms;
    },
    wall,
    clock,
    real,
  };
}

/** A pet that died of health (8.3). */
export function deadPet(): GameState {
  const s = pet();
  setStats(s, { health: 0 });
  runTo(s, 1);
  if (s.phase !== 'dead') throw new Error(`expected dead, got ${s.phase}`);
  return s;
}

/** A pet whose natural death happened (8.2), waiting for the farewell. */
export function departedPet(): GameState {
  const s = pet();
  setStats(s, { age: 200 });
  surviveTo(s, 1500);
  if (s.phase !== 'departed') throw new Error(`expected departed, got ${s.phase}`);
  return s;
}

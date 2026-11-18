import { createGame } from '../../src/sim';
import type { GameState } from '../../src/sim';
import { GameController } from '../../src/ui/controller';
import { T0 } from '../helpers';

/** A controller with a fake game clock, a fake real clock and a recorded save. */
export function harness(state: GameState = createGame(1, T0)) {
  const clock = { t: state.lastSeenAt, now() { return this.t; } };
  const real = { t: 1_000_000 };
  const saves: GameState[] = [];
  const controller = new GameController(state, {
    clock,
    realNow: () => real.t,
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
    clock,
    real,
  };
}

import { describe, expect, it } from 'vitest';
import { MINUTE_MS, startAction } from '../../src/sim';
import type { SimEvent } from '../../src/sim';
import { pet } from '../helpers';
import { harness } from './helpers';

// A board game whose page is hidden (spec 5.1): the 3 min without input go on, nothing else cancels it.
// The kitchen's side of it is in `cooking-game.test.ts`.

describe('a board game with the page hidden (5.1)', () => {
  const layout = { orientation: 'upright', width: 120, height: 208, scale: 3 } as const;
  /** Rock paper scissors running; `play` picks a card whenever it can, until `stop`. */
  function playing() {
    const s = pet('regular', { happiness: 1, energy: 3, hygiene: 5 });
    s.hatchAnimationPending = false;
    s.wantedBoardGame = 'rockPaperScissors';
    startAction(s, s.lastSeenAt, 'boardGames');
    const h = harness(s);
    const events: SimEvent[] = [];
    h.controller.subscribe((n) => events.push(...n.events));
    h.controller.update();
    const names = () => (h.controller.stageCommands(layout) ?? []).map((c) => c.sprite.name).join(' ');
    const play = (stop: RegExp) => {
      for (let i = 0; i < 1000 && !stop.test(names()); i++) {
        h.controller.stageInput({ kind: 'key', key: '1' }, layout);
        h.advance(100);
        h.controller.update();
      }
      expect(names()).toMatch(stop);
    };
    const hide = (ms: number) => {
      h.controller.setAway(true);
      h.suspend(ms);
      h.controller.setAway(false);
      h.controller.update();
    };
    return { h, events, play, hide };
  }

  it('goes on when the player is back within 3 min', () => {
    const { h, play, hide } = playing();
    play(/./);
    hide(2 * MINUTE_MS);
    expect(h.controller.view().playing).toBe(true);
    hide(2 * MINUTE_MS);
    expect(h.controller.view().playing).toBe(true);
  });

  it('is cancelled at the end of the 3 min when they are back later', () => {
    const { h, events, hide } = playing();
    const at = h.clock.t + 3 * MINUTE_MS;
    hide(10 * MINUTE_MS);
    expect(events).toContainEqual({ type: 'minigameCancelled', at, minigame: 'boardGames', game: 'rockPaperScissors' });
    expect(h.controller.state).toMatchObject({ minigame: null, cooldownUntil: {} });
  });

  it('counts once every round was played, however late they are back', () => {
    for (const ms of [MINUTE_MS, 10 * MINUTE_MS]) {
      const { h, events, play, hide } = playing();
      play(/boardGames\.word\.(yay|aww)/);
      const left = h.clock.t;
      expect(h.controller.minigameGoesOn()).toBe(true);
      hide(ms);
      h.advance(10_000); // the last word, when they are back in time
      h.controller.update();
      const done = events.find((e) => e.type === 'minigameCompleted');
      expect(done).toBeDefined();
      if (ms > 3 * MINUTE_MS) expect(done).toMatchObject({ at: left });
      expect(h.controller.state.cooldownUntil.boardGames).toBeDefined();
    }
  });
});

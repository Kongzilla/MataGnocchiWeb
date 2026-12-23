import { afterActionEnds, statChanges } from './actions';
import { BOARD_GAME } from './constants';
import { nextUint32, randomInt } from './rng';
import { syncConditionalTimers } from './timers';
import { BOARD_GAMES } from './types';
import type { GameState, MinigameId, MinigameResult, SimEvent } from './types';

// Minigames (5.1): the pet is busy for as long as the player plays. The simulation only knows that one is
// running and its seed: the game itself is in the UI, which ends it with its result (`endMinigame`).

/**
 * Start a minigame at `at`: the board game the pet wants (drawn if it wants none), then one new seed. The
 * caller has checked `actionStatus` is available.
 */
export function beginMinigame(s: GameState, id: MinigameId, at: number, events: SimEvent[]): void {
  const game = s.wantedBoardGame ?? BOARD_GAMES[randomInt(s, 0, BOARD_GAMES.length - 1)]!;
  s.wantedBoardGame = game;
  const seed = nextUint32(s);
  s.minigame = { id, game, seed, startedAt: at };
  events.push({ type: 'minigameStarted', at, minigame: id, game, seed });
  syncConditionalTimers(s);
}

/**
 * The running minigame ends at `at` (nothing when none runs), then what follows the end of an action.
 * Cancelled: nothing happened, and the pet still wants the same game.
 */
export function finishMinigame(s: GameState, at: number, result: MinigameResult, events: SimEvent[]): void {
  if (!s.minigame) return;
  const { id: minigame, game } = s.minigame;
  s.minigame = null;
  if (result === 'cancelled') events.push({ type: 'minigameCancelled', at, minigame, game });
  else {
    const before = { ...s.stats };
    s.cooldownUntil[minigame] = at + BOARD_GAME.cooldownMs;
    s.wantedBoardGame = null;
    const changes = statChanges(before, s.stats);
    events.push({ type: 'minigameCompleted', at, minigame, game, success: result === 'success', changes });
  }
  afterActionEnds(s, at, events);
}

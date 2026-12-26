import { activityTypeRoll, afterActionEnds, gainHappiness, restartIntelligenceDecay, statChanges } from './actions';
import { BOARD_GAME } from './constants';
import { nextUint32, randomInt } from './rng';
import { syncConditionalTimers } from './timers';
import { BOARD_GAMES } from './types';
import type { BoardGame, GameState, MinigameId, MinigameResult, SimEvent } from './types';

// Minigames (5.1): the pet is busy for as long as the player plays. The simulation only knows that one is
// running and its seed: the game itself is in the UI, which ends it with its result (`endMinigame`).

/**
 * Start a minigame at `at`: the board game the pet wants (drawn if it wants none; the kitchen has none), then one
 * new seed. The caller has checked `actionStatus` is available.
 */
export function beginMinigame(s: GameState, id: MinigameId, at: number, events: SimEvent[]): void {
  const game = id === 'cooking' ? null : drawBoardGame(s);
  const seed = nextUint32(s);
  s.minigame = { id, game, seed, startedAt: at };
  events.push({ type: 'minigameStarted', at, minigame: id, game, seed });
  syncConditionalTimers(s);
}

/** The board game the pet wants from now on, until it is completed. */
function drawBoardGame(s: GameState): BoardGame {
  s.wantedBoardGame ??= BOARD_GAMES[randomInt(s, 0, BOARD_GAMES.length - 1)]!;
  return s.wantedBoardGame;
}

/**
 * What a finished board game gives (5.6): Happiness, more on a success, as one gain (so the types' caps
 * stop the whole of it), then the type's extra activity roll. It keeps an old pet's mind busy (4.7).
 */
function finishBoardGame(s: GameState, success: boolean): void {
  gainHappiness(s, BOARD_GAME.happiness + (success ? BOARD_GAME.successHappiness : 0), 'boardGames');
  activityTypeRoll(s);
  restartIntelligenceDecay(s);
}

/**
 * The running minigame ends at `at` (nothing when none runs), then what follows the end of an action.
 * Cancelled: nothing happened, and the pet still wants the same game.
 * The kitchen only ends here cancelled: `eatCooked` serves its dish.
 */
export function finishMinigame(s: GameState, at: number, result: MinigameResult, events: SimEvent[]): void {
  if (!s.minigame) return;
  const { id: minigame, game } = s.minigame;
  s.minigame = null;
  if (result === 'cancelled' || game === null) events.push({ type: 'minigameCancelled', at, minigame, game });
  else {
    const before = { ...s.stats };
    finishBoardGame(s, result === 'success');
    s.cooldownUntil[minigame] = at + BOARD_GAME.cooldownMs;
    s.wantedBoardGame = null;
    const changes = statChanges(before, s.stats);
    events.push({ type: 'minigameCompleted', at, minigame, game, success: result === 'success', changes });
  }
  afterActionEnds(s, at, events);
}

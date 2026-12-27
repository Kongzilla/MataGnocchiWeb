import { plateOffers } from '../../sim';
import type { BoardGame, GameState, RunningMinigame } from '../../sim';
import { startCooking } from './cooking';
import { gameStarter, stageGame } from './game';
import type { GameStarter, StageGame } from './game';
import { GUESS_RULES } from './guessScene';
import { COOKING_RULES } from './kitchenScene';
import { MATH_RULES } from './mathScene';
import { RPS_RULES } from './rpsScene';
import { TTT_RULES } from './tttScene';

// Which rules each minigame has. Nothing else in the UI tells one from another.

const STARTERS: Readonly<Record<BoardGame, GameStarter>> = {
  rockPaperScissors: gameStarter(RPS_RULES),
  ticTacToe: gameStarter(TTT_RULES),
  numberGuessing: gameStarter(GUESS_RULES),
  mentalMath: gameStarter(MATH_RULES),
};

export function startGame(game: BoardGame, seed: number, realNow: number): StageGame {
  return STARTERS[game](seed, realNow);
}

/** The minigame the pet is in: its board game, or the kitchen, whose plates depend on the pet's age and money (5.3). */
export function startRunning(s: GameState, { game, seed }: RunningMinigame, realNow: number): StageGame {
  if (game !== null) return startGame(game, seed, realNow);
  return stageGame(COOKING_RULES, startCooking(seed, realNow, plateOffers(s), 'spaghetti'));
}

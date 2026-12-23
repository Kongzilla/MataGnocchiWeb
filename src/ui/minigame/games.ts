import type { BoardGame } from '../../sim';
import { gameStarter } from './game';
import type { GameStarter, StageGame } from './game';
import { GUESS_RULES } from './guessScene';
import { MATH_RULES } from './mathScene';
import { RPS_RULES } from './rpsScene';
import { TTT_RULES } from './tttScene';

// Which rules each board game has. Nothing else in the UI tells one game from another.

const STARTERS: Readonly<Record<BoardGame, GameStarter>> = {
  rockPaperScissors: gameStarter(RPS_RULES),
  ticTacToe: gameStarter(TTT_RULES),
  numberGuessing: gameStarter(GUESS_RULES),
  mentalMath: gameStarter(MATH_RULES),
};

export function startGame(game: BoardGame, seed: number, realNow: number): StageGame {
  return STARTERS[game](seed, realNow);
}

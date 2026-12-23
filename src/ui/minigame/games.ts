import type { BoardGame } from '../../sim';
import { gameStarter } from './game';
import type { GameStarter, StageGame } from './game';
import { RPS_RULES } from './rpsScene';

// Which rules each board game has. Nothing else in the UI tells one game from another.

const STARTERS: Readonly<Record<BoardGame, GameStarter>> = {
  rockPaperScissors: gameStarter(RPS_RULES),
};

export function startGame(game: BoardGame, seed: number, realNow: number): StageGame {
  return STARTERS[game](seed, realNow);
}

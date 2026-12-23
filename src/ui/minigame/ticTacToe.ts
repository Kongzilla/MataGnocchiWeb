import { randomInt } from '../../sim';
import type { RngHolder } from '../../sim';
import { STAGE_BLINK_MS, STAGE_TIMES, TTT } from '../constants';
import type { GameResult } from './game';
import { backKey, isEnter } from './keyboard';
import type { KeyboardPlace } from './keyboard';
import type { Pip, StageFrame } from './stageScene';

// Tic tac toe (milestone 11, part 2): the pet starts every round and plays at random, even when it could
// win. The player must lose 2 rounds of 3, and all three are always played. Everything follows
// from the seed and the taps: the view plays the game again from its start, on the real clock (`realNow`).

export type Mark = 'pet' | 'player' | null;
/** Three squares in a row, as indexes into the board. */
export type Line = readonly [number, number, number];

/** The board has 9 squares, 3 a row, row by row. */
export const SIDE = 3;
const CELLS = SIDE * SIDE;
export const LINES: readonly Line[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

/** `cursor` is a square. */
export interface TttPlay extends KeyboardPlace {
  seed: number;
  /** Real ms the game started: the word "LOSE!" shows first. */
  startedAt: number;
  /** The player's marks, in every round, with the real ms of the tap. */
  taps: readonly { cell: number; at: number }[];
}

export type TttStep = 'word' | 'pet' | 'player' | 'roundEnd' | 'reaction' | 'end' | 'done';

export interface TttView extends StageFrame {
  step: TttStep;
  /** The round being played, from 0. */
  round: number;
  board: readonly Mark[];
  /** The free squares blink while they wait for the player: lit on every other frame. */
  lit: boolean;
  /** The winning squares, from the round's end to the end of the reaction. */
  line: Line | null;
  /** The keyboard's square, on the player's turn, when it is free and the keyboard isn't on the Back button. */
  cursor: number | null;
  /** Once the game is over, from its end word on. */
  result: GameResult | null;
}

export function startTtt(seed: number, realNow: number): TttPlay {
  return { seed, startedAt: realNow, taps: [] };
}

const lineOf = (board: readonly Mark[], mark: Mark): Line | null =>
  LINES.find((line) => line.every((cell) => board[cell] === mark)) ?? null;

/** The result of these rounds (lose 2 of 3), or null before the last one. A draw isn't a loss. */
function resultOf(rounds: readonly Pip[]): GameResult | null {
  if (rounds.length < TTT.rounds) return null;
  return rounds.filter((p) => p === 'good').length >= TTT.lossesToSucceed ? 'success' : 'failure';
}

/** What to show at `realNow`. */
export function tttView(play: TttPlay, realNow: number): TttView {
  const h: RngHolder = { rng: play.seed >>> 0 };
  const rounds: Pip[] = [];
  let board: Mark[] = new Array<Mark>(CELLS).fill(null);
  let taken = 0;
  const show = (step: TttStep, more: Partial<TttView> = {}): TttView => ({
    step,
    round: rounds.length,
    face: 'neutral',
    reaction: null,
    reactionMs: 0,
    waitMs: null,
    pips: Array.from({ length: TTT.rounds }, (_, i) => rounds[i] ?? 'pending'),
    word: null,
    backFocused: play.onBack === true,
    board,
    lit: false,
    line: null,
    cursor: null,
    result: null,
    ...more,
  });

  let t = play.startedAt + STAGE_TIMES.wordMs;
  if (realNow < t) return show('word', { word: 'lose' });
  // Three rounds of at most nine marks end the game, so the loop always returns.
  for (;;) {
    // One round: the pet's mark, then the player's, until a line or a full board.
    let line: Line | null = null;
    for (;;) {
      if (realNow < t + TTT.petPauseMs) return show('pet');
      const free = board.flatMap((mark, cell) => (mark === null ? [cell] : []));
      board[free[randomInt(h, 0, free.length - 1)]!] = 'pet';
      t += TTT.petPauseMs + TTT.petShownMs;
      if (realNow < t) return show('pet');
      line = lineOf(board, 'pet');
      if (line || free.length === 1) break;

      const tap = play.taps[taken];
      if (!tap || realNow < tap.at) {
        const cursor = !play.onBack && play.cursor !== undefined && board[play.cursor] === null ? play.cursor : null;
        const waitMs = realNow - t;
        return show('player', { waitMs, lit: Math.floor(waitMs / STAGE_BLINK_MS) % 2 === 1, cursor });
      }
      taken++;
      board[tap.cell] = 'player';
      t = tap.at;
      line = lineOf(board, 'player');
      if (line) break;
    }

    // The round's disc shows at once; `round` stays on it until the next one starts.
    const lost = line !== null && board[line[0]] === 'pet';
    rounds.push(lost ? 'good' : 'bad');
    const over = { round: rounds.length - 1, line };
    if (realNow < t + TTT.lineMs) return show('roundEnd', over);
    t += TTT.lineMs;
    if (realNow < t + STAGE_TIMES.reactionMs) {
      return show('reaction', { ...over, reaction: lost ? 'happy' : 'sad', reactionMs: realNow - t });
    }
    t += STAGE_TIMES.reactionMs;
    const result = resultOf(rounds);
    if (result) {
      const ending = realNow < t + STAGE_TIMES.endWordMs;
      const word = ending ? (result === 'success' ? 'yay' : 'aww') : null;
      return show(ending ? 'end' : 'done', { round: over.round, word, result });
    }
    board = new Array<Mark>(CELLS).fill(null);
  }
}

/** The player's mark: only on their turn and on a free square, else the same play. */
export function tttTap(play: TttPlay, cell: number, realNow: number): TttPlay {
  const { step, board } = tttView(play, realNow);
  if (step !== 'player' || board[cell] !== null) return play;
  return { ...play, onBack: false, taps: [...play.taps, { cell, at: realNow }] };
}

/** The keyboard's square after an arrow: one square over, stopping at the edges. */
function moved(cell: number, key: string): number {
  const column = cell % SIDE;
  if (key === 'ArrowLeft') return column > 0 ? cell - 1 : cell;
  if (key === 'ArrowRight') return column < SIDE - 1 ? cell + 1 : cell;
  if (key === 'ArrowUp') return cell >= SIDE ? cell - SIDE : cell;
  if (key === 'ArrowDown') return cell < CELLS - SIDE ? cell + SIDE : cell;
  return cell;
}

/**
 * A key. On the player's turn: 1 to 9 play a square in reading order (from the Back button too); a first arrow
 * shows the keyboard on the middle square, the next ones move it, and Enter or Space plays there. Up goes to
 * the Back button from the top row or before any other arrow, in the words and the reaction; in the
 * pet's second and once a round ends only a keyboard already on Back answers, so an early arrow can't end up cancelling the game.
 * Any other key gives the same play.
 */
export function tttKey(play: TttPlay, key: string, realNow: number): TttPlay | 'cancel' {
  const { step } = tttView(play, realNow);
  if ((step === 'pet' || step === 'roundEnd') && !play.onBack) return play;
  const turn = step === 'player';
  const middle = Math.floor(CELLS / 2);
  if (key !== 'ArrowUp' || !turn || play.onBack || (play.cursor ?? 0) < SIDE) {
    const back = backKey(play, key, turn ? middle : null);
    if (back !== null) return back;
  }
  if (!turn) return play;
  const number = '123456789'.indexOf(key);
  if (key.length === 1 && number >= 0) return tttTap(play, number, realNow);
  if (play.onBack) return play;
  if (isEnter(key)) return play.cursor === undefined ? play : tttTap(play, play.cursor, realNow);
  if (!key.startsWith('Arrow')) return play;
  const cursor = play.cursor === undefined ? middle : moved(play.cursor, key);
  return cursor === play.cursor ? play : { ...play, cursor };
}

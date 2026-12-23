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
  /**
   * The keyboard's square, on the player's turn, when the keyboard isn't on the Back button. Always a free one: the
   * nearest when its own is taken.
   */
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
      const free = freeSquares(board);
      board[free[randomInt(h, 0, free.length - 1)]!] = 'pet';
      t += TTT.petPauseMs + TTT.petShownMs;
      if (realNow < t) return show('pet');
      line = lineOf(board, 'pet');
      if (line || free.length === 1) break;

      const tap = play.taps[taken];
      if (!tap || realNow < tap.at) {
        const cursor =
          play.onBack || play.cursor === undefined ? null : (nearest(freeSquares(board), play.cursor) ?? null);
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

const rowOf = (cell: number) => Math.floor(cell / SIDE);
const columnOf = (cell: number) => cell % SIDE;
/** How far apart two squares are, squared. */
const gap = (a: number, b: number) => (columnOf(a) - columnOf(b)) ** 2 + (rowOf(a) - rowOf(b)) ** 2;

/** The nearest of these squares to `cell`, the first one on a tie; undefined when there are none. */
const nearest = (cells: readonly number[], cell: number): number | undefined =>
  cells.length === 0 ? undefined : cells.reduce((best, c) => (gap(c, cell) < gap(best, cell) ? c : best));

const freeSquares = (board: readonly Mark[]) => board.flatMap((mark, cell) => (mark === null ? [cell] : []));

/**
 * The free square an arrow leads to from `cell`: the next one in the same row or column, else the nearest one that
 * way. Without any, up gives `'back'` and the others stay. On the player's turn (an odd number of marks) every free
 * square can be reached.
 */
export function moved(board: readonly Mark[], cell: number, key: string): number | 'back' {
  const forward = key === 'ArrowRight' || key === 'ArrowDown';
  const [along, across] = key === 'ArrowLeft' || key === 'ArrowRight' ? [columnOf, rowOf] : [rowOf, columnOf];
  const thatWay = freeSquares(board).filter((c) => (forward ? along(c) > along(cell) : along(c) < along(cell)));
  const inLine = thatWay.filter((c) => across(c) === across(cell));
  return nearest(inLine, cell) ?? nearest(thatWay, cell) ?? (key === 'ArrowUp' ? 'back' : cell);
}

/**
 * A key. On the player's turn: 1 to 9 play a square in reading order (from the Back button too); a first arrow
 * shows the keyboard on the middle square (or the nearest free one), the next ones move it over the free squares, and
 * Enter or Space plays there. Up goes to the Back button when no square above is free or before any other arrow, and
 * in the words and the reaction; in the pet's second and once a round ends only a keyboard already on Back answers,
 * so an early arrow can't end up cancelling the game. Any other key gives the same play.
 */
export function tttKey(play: TttPlay, key: string, realNow: number): TttPlay | 'cancel' {
  const { step, board, cursor } = tttView(play, realNow);
  if ((step === 'pet' || step === 'roundEnd') && !play.onBack) return play;
  const turn = step === 'player';
  const middle = Math.floor(CELLS / 2);
  const to = cursor !== null && key.startsWith('Arrow') ? moved(board, cursor, key) : null;
  if (typeof to === 'number') return to === play.cursor ? play : { ...play, cursor: to };
  const back = backKey(play, key, turn ? middle : null);
  if (back !== null) return back;
  if (!turn) return play;
  const number = '123456789'.indexOf(key);
  if (key.length === 1 && number >= 0) return tttTap(play, number, realNow);
  if (play.onBack) return play;
  // The keyboard stays where it played: the next turn looks for a free square from there.
  if (isEnter(key)) return cursor === null ? play : tttTap({ ...play, cursor }, cursor, realNow);
  return key.startsWith('Arrow') ? { ...play, cursor: middle } : play;
}

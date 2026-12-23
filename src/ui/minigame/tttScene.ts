import type { Recolor } from '../../render/palette';
import { TTT_LAYOUT } from '../constants';
import type { ScreenCommand } from '../scene';
import type { GameRules, StageDraw } from './game';
import { hitsBack, inBox, placer, stageBack, stageFront, stageSprite } from './stageScene';
import type { StageLayout } from './stage';
import { SIDE, startTtt, tttKey, tttTap, tttView } from './ticTacToe';
import type { Line, TttPlay, TttView } from './ticTacToe';

// The tic tac toe stage (milestone 11, part 2): the board, between the room and the discs every game shares.

export interface TttSceneInput extends StageDraw {
  view: TttView;
}

/** The keyboard's O, where the player would play: pale blue. */
const PALE: Recolor = { u: 'c' };

/** The board's sprite hangs out of its first square on every side. */
const BOARD_MARGIN = 4;

/** The words have the stage to themselves. */
const isBoardShown = ({ step }: TttView) => step !== 'word' && step !== 'end' && step !== 'done';

/** Everything on the stage, back to front: the room and the pet, the board and what is on it, then the front. */
export function tttSceneCommands({ view, ...draw }: TttSceneInput): ScreenCommand[] {
  const { board, step, square } = TTT_LAYOUT[draw.layout.orientation];
  const at = placer(draw.assets);
  const out = stageBack(view, draw);
  const corner = (cell: number) =>
    [board[0] + (cell % SIDE) * step, board[1] + Math.floor(cell / SIDE) * step] as const;
  /** In the middle of a square. */
  const mark = (id: string, cell: number, recolor: Recolor | null = null) => {
    const [x, y] = corner(cell);
    const margin = (square - stageSprite(id, draw.assets).width) / 2;
    return at(id, x + margin, y + margin, recolor);
  };

  // The words have the stage to themselves, like in rock paper scissors.
  if (isBoardShown(view)) {
    out.push(at('ticTacToe.board', board[0] - BOARD_MARGIN, board[1] - BOARD_MARGIN));
    view.board.forEach((m, cell) => {
      if (m) out.push(mark(m === 'pet' ? 'ticTacToe.x' : 'ticTacToe.o', cell));
      else if (view.lit) out.push(at('ticTacToe.free', ...corner(cell)));
    });
    if (view.cursor !== null) out.push(mark('ticTacToe.o', view.cursor, PALE));
    if (view.line) out.push(winningLine(view.line));
  }

  out.push(...stageFront(view, draw));
  return out;

  /** A line crosses the board from one edge to the other, through the middles of its squares. */
  function winningLine([first, second]: Line): ScreenCommand {
    const [x, y] = corner(first);
    const by = second - first;
    if (by === SIDE + 1) return at('ticTacToe.line.down', ...board);
    if (by === SIDE - 1) return at('ticTacToe.line.up', ...board);
    const id = by === 1 ? 'ticTacToe.line.row' : 'ticTacToe.line.column';
    const { width, height } = stageSprite(id, draw.assets);
    return by === 1 ? at(id, x, y + (square - height) / 2) : at(id, x + (square - width) / 2, y);
  }
}

/**
 * What a tap at stage pixel (x, y) hits: a free square on the player's turn, the Back button, or nothing. In a tiny
 * window the Back button's target reaches the board: a tap on the board never cancels.
 */
export function tttHit(view: TttView, layout: StageLayout, x: number, y: number): number | 'cancel' | null {
  const { board, step, square } = TTT_LAYOUT[layout.orientation];
  if (view.step === 'player') {
    const cell = view.board.findIndex(
      (m, i) =>
        m === null &&
        inBox(x, y, [board[0] + (i % SIDE) * step, board[1] + Math.floor(i / SIDE) * step], square, square),
    );
    if (cell >= 0) return cell;
  }
  const size = BOARD_MARGIN * 2 + step * (SIDE - 1) + square;
  const corner = [board[0] - BOARD_MARGIN, board[1] - BOARD_MARGIN] as const;
  if (isBoardShown(view) && inBox(x, y, corner, size, size)) return null;
  return hitsBack(layout, x, y) ? 'cancel' : null;
}

export const TTT_RULES: GameRules<TttPlay> = {
  start: startTtt,
  over: (play, realNow) => {
    const { step, result } = tttView(play, realNow);
    return step === 'done' ? result : null;
  },
  key: tttKey,
  tap: (play, layout, x, y, realNow) => {
    const hit = tttHit(tttView(play, realNow), layout, x, y);
    return typeof hit === 'number' ? tttTap(play, hit, realNow) : (hit ?? play);
  },
  isTarget: (play, layout, x, y, realNow) => tttHit(tttView(play, realNow), layout, x, y) !== null,
  commands: (play, draw) => tttSceneCommands({ ...draw, view: tttView(play, draw.realNow) }),
  solution: () => 'none: the pet plays at random',
};

import { describe, expect, it } from 'vitest';
import { STAGE_TIMES, TTT, TTT_LAYOUT } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import { LINES, startTtt, tttKey, tttTap, tttView } from '../../src/ui/minigame/ticTacToe';
import type { TttPlay, TttView } from '../../src/ui/minigame/ticTacToe';
import { TTT_RULES, tttHit, tttSceneCommands } from '../../src/ui/minigame/tttScene';
import {
  ORIENTATIONS,
  WIDEST_PET,
  backAt,
  idleFrames,
  layoutOf,
  misplaced,
  named,
  painted,
  standsStill,
} from './stage';

// Tic tac toe on the stage: what is drawn where, and what a tap hits.

const play = startTtt(1, 0);
const TURN = STAGE_TIMES.wordMs + TTT.petPauseMs + TTT.petShownMs;
const turn = tttView(play, TURN);
const free = turn.board.flatMap((m, i) => (m === null ? [i] : []));
const draw = (view: TttView, o: Orientation, realNow = 0) =>
  tttSceneCommands({ view, layout: layoutOf(o), pet: WIDEST_PET, realNow });
const corner = (o: Orientation, cell: number): [number, number] => {
  const { board, step } = TTT_LAYOUT[o];
  return [board[0] + (cell % 3) * step, board[1] + Math.floor(cell / 3) * step];
};
const own = named('ticTacToe.');

describe('what a tap hits', () => {
  it("every square answers over all of its 24×24, and the lines between them don't, in both orientations", () => {
    for (const o of ORIENTATIONS) {
      const layout = layoutOf(o);
      const hits = new Map<string, number>();
      for (let y = 0; y < layout.height; y++)
        for (let x = 0; x < layout.width; x++) {
          const hit = tttHit(turn, layout, x, y);
          if (typeof hit === 'number') hits.set(`${x},${y}`, hit);
        }
      expect(hits.size).toBe(free.length * 24 * 24);
      for (const cell of free) {
        const [x, y] = corner(o, cell);
        for (const [dx, dy] of [
          [0, 0],
          [23, 0],
          [0, 23],
          [23, 23],
        ] as const)
          expect(hits.get(`${x + dx},${y + dy}`)).toBe(cell);
      }
    }
  });

  it("a square answers only on the player's turn; the Back button at any step", () => {
    const [x, y] = corner('upright', free[0]!);
    const layout = layoutOf('upright');
    for (const t of [0, STAGE_TIMES.wordMs, TURN - 1]) {
      expect(tttHit(tttView(play, t), layout, x, y)).toBeNull();
      expect(tttHit(tttView(play, t), layout, ...backAt('upright'))).toBe('cancel');
    }
    expect(tttHit(turn, layout, ...backAt('upright'))).toBe('cancel');
  });

  it('in a tiny window, where the target of the Back button reaches the board, no tap on the board cancels', () => {
    const [x, y] = TTT_LAYOUT.sideways.board;
    const taken = tttView(tttTap(play, free[0]!, TURN), TURN);
    for (const scale of [1, 4 / 3, 1.5]) {
      const layout = layoutOf('sideways', scale);
      for (const view of [turn, taken])
        for (let dx = -4; dx < 80; dx++)
          for (let dy = -4; dy < 80; dy++) expect(tttHit(view, layout, x + dx, y + dy)).not.toBe('cancel');
      expect(tttHit(taken, layout, ...backAt('sideways'))).toBe('cancel');
    }
    // No board during the words: all of the target answers.
    expect(tttHit(tttView(play, 0), layoutOf('sideways', 1), 165, 40)).toBe('cancel');
  });

  it('a phone turned between two taps: the same game goes on, taps follow the new layout', () => {
    const first = TTT_RULES.tap(play, layoutOf('upright'), ...corner('upright', free[0]!), TURN) as TttPlay;
    const next = TURN + TTT.petPauseMs + TTT.petShownMs;
    const left = tttView(first, next).board.flatMap((m, i) => (m === null ? [i] : []));
    const second = TTT_RULES.tap(first, layoutOf('sideways'), ...corner('sideways', left[0]!), next) as TttPlay;
    expect(second.taps.map((t) => t.cell)).toEqual([free[0], left[0]]);
  });
});

describe('the board', () => {
  const lit = tttView(play, TURN + 500);
  it("the free squares are lit only on the player's turn, all of them", () => {
    for (const o of ORIENTATIONS) {
      const squares = (view: TttView) =>
        draw(view, o)
          .filter(named('ticTacToe.free'))
          .map((c) => [c.x, c.y]);
      expect(squares(lit)).toEqual(free.map((cell) => corner(o, cell)));
      expect(squares(turn)).toEqual([]);
      expect(squares(tttView(play, TURN - 100))).toEqual([]);
    }
  });

  it("the pale O shows only on a free square, on the player's turn", () => {
    const pale = (view: TttView) => draw(view, 'upright').filter((c) => own(c) && c.recolor !== null);
    const on = (cell: number, t: number) => tttView({ ...play, cursor: cell }, t);
    const taken = turn.board.indexOf('pet');
    expect(pale(on(free[0]!, TURN))).toMatchObject([{ sprite: { name: 'ticTacToe.o' }, recolor: { u: 'c' } }]);
    const [o] = pale(on(taken, TURN));
    expect(free.map((cell) => corner('upright', cell))).toContainEqual([o!.x - 4, o!.y - 4]);
    expect(pale(on(free[0]!, TURN - 1))).toEqual([]);
    expect(pale(tttView({ ...play, cursor: free[0]!, onBack: true }, TURN))).toEqual([]);
  });

  it('its lines are grey, on white', () => {
    const [board] = draw(turn, 'upright').filter(named('ticTacToe.board'));
    expect(board!.recolor).toBeNull();
    expect(new Set(board!.sprite.rows.join(''))).toEqual(new Set(['.', 'k', 'w', 'g']));
  });

  it('each mark sits in the middle of its square', () => {
    const marked = tttView(tttTap(play, free[0]!, TURN), TURN);
    for (const o of ORIENTATIONS) {
      for (const [name, cell] of [
        ['ticTacToe.x', turn.board.indexOf('pet')],
        ['ticTacToe.o', free[0]!],
      ] as const) {
        const [mark] = draw(marked, o).filter(named(name));
        const [x, y] = corner(o, cell);
        expect([mark!.x - x, mark!.y - y]).toEqual([(24 - mark!.sprite.width) / 2, (24 - mark!.sprite.height) / 2]);
      }
    }
  });

  it('each of the 8 lines crosses its three squares, through their middles, and no other', () => {
    for (const o of ORIENTATIONS) {
      for (const line of LINES) {
        const px = painted(draw({ ...turn, line }, o).filter(named('ticTacToe.line.')));
        for (let cell = 0; cell < 9; cell++) {
          const [x, y] = corner(o, cell);
          const middle = [11, 12].every((d) => px.has(`${x + d},${y + d}`));
          expect(middle, `${line} at ${cell}`).toBe(line.includes(cell));
        }
      }
    }
  });

  it('nothing covers the pet, the discs or the Back button, and all of it is on the stage', () => {
    const cursor = tttView(tttKey(play, 'ArrowRight', TURN) as TttPlay, TURN);
    const views = [lit, cursor, ...LINES.map((line) => ({ ...lit, line })), { ...turn, reaction: 'happy' as const }];
    for (const o of ORIENTATIONS) {
      expect(draw(lit, o).filter(own).length).toBeGreaterThan(9);
      for (const view of views) expect(misplaced(draw(view, o), o, own)).toEqual([]);
    }
  });

  it('the board waits for the words: only the word shows at the start and at the end', () => {
    expect(draw(tttView(play, 0), 'sideways').filter(own)).toEqual([]);
    expect(draw({ ...turn, step: 'end', word: 'yay' }, 'sideways').filter(own)).toEqual([]);
  });
});

it('the debug panel hears there is nothing to know', () => {
  expect(TTT_RULES.solution(play, TURN)).toBe('none: the pet plays at random');
});

it("the pet idles while the squares wait for the player, and stands still in its own turn and at the round's end", () => {
  const tapped = tttTap(play, free[0]!, TURN + 700);
  for (const o of ORIENTATIONS) {
    const shot = (p: TttPlay) => (t: number) => draw(tttView(p, t), o, t);
    expect(idleFrames(shot(play), o, TURN)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(misplaced(shot(play)(TURN + 500), o, own)).toEqual([]);
    for (const t of [500, TURN - 900, TURN - 400]) expect(standsStill(shot(play)(t), o)).toBe(true);
    for (const t of [TURN + 700, TURN + 1300]) expect(standsStill(shot(tapped)(t), o)).toBe(true);
    // The next turn starts from standing, whatever the last one was cut at.
    expect(idleFrames(shot(tapped), o, TURN + 1700)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  }
});

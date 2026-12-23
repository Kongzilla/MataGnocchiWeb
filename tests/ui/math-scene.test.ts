import { describe, expect, it } from 'vitest';
import { MATH, MATH_LAYOUT, STAGE_TIMES } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import { MATH_RULES, mathHit, mathSceneCommands } from '../../src/ui/minigame/mathScene';
import { mathPick, mathView, startMath } from '../../src/ui/minigame/mentalMath';
import type { MathPlay, MathView, Sum } from '../../src/ui/minigame/mentalMath';
import type { ScreenCommand } from '../../src/ui/scene';
import {
  ORIENTATIONS,
  WIDEST_PET,
  backAt,
  idleFrames,
  isPet,
  isShared,
  layoutOf,
  misplaced,
  named,
  painted,
  standsStill,
} from './stage';

// Mental math on the stage: what is drawn where, and what a tap hits.

const PICK = STAGE_TIMES.wordMs + MATH.sumMs;
const play = startMath(1, 0);
const pick = mathView(play, PICK);
const right = pick.sum!.cards.indexOf(pick.sum!.answer);
const wrong = (right + 1) % 3;
const missed = mathView(mathPick(play, wrong, PICK), PICK);
const draw = (view: MathView, o: Orientation, realNow = 0) =>
  mathSceneCommands({ view, layout: layoutOf(o), pet: WIDEST_PET, realNow });
const own = named('mentalMath.', 'digits.', 'boardGames.cursor');
const cardsOf = (cs: readonly ScreenCommand[]) => cs.filter(named('mentalMath.card'));
const points = (cs: readonly ScreenCommand[]) =>
  [...painted(cs)].map((p) => p.split(',').map(Number) as [number, number]);

describe('what a tap hits', () => {
  it('every card answers over all of it, in both orientations', () => {
    for (const o of ORIENTATIONS) {
      const layout = layoutOf(o);
      const hits = [0, 0, 0];
      for (let y = 0; y < layout.height; y++)
        for (let x = 0; x < layout.width; x++) {
          const hit = mathHit(pick, layout, x, y);
          if (typeof hit === 'number') hits[hit]!++;
        }
      expect(hits).toEqual([36 * 34, 36 * 34, 36 * 34]);
      MATH_LAYOUT[o].cards.forEach(([x, y], i) => {
        expect([mathHit(pick, layout, x, y), mathHit(pick, layout, x + 35, y + 33)]).toEqual([i, i]);
      });
    }
  });

  it('a card answers only while they wait; the Back button at any step', () => {
    for (const o of ORIENTATIONS) {
      const [x, y] = MATH_LAYOUT[o].cards[0];
      for (const view of [mathView(play, 0), mathView(play, PICK - 1), missed]) {
        expect(mathHit(view, layoutOf(o), x + 5, y + 10)).toBeNull();
        expect(mathHit(view, layoutOf(o), ...backAt(o))).toBe('cancel');
      }
      expect(mathHit(pick, layoutOf(o), ...backAt(o))).toBe('cancel');
    }
  });

  it('the mouse is a hand over a card only while the cards wait', () => {
    const over = (t: number) => MATH_RULES.isTarget(play, layoutOf('upright'), ...MATH_LAYOUT.upright.cards[1], t);
    expect([over(PICK - 1), over(PICK)]).toEqual([false, true]);
  });

  it('a phone turned between two sums: the same game goes on, taps follow the new layout', () => {
    const next = PICK + MATH.answerMs + STAGE_TIMES.reactionMs + MATH.sumMs;
    const one = MATH_RULES.tap(play, layoutOf('upright'), ...MATH_LAYOUT.upright.cards[2], PICK) as MathPlay;
    const two = MATH_RULES.tap(one, layoutOf('sideways'), ...MATH_LAYOUT.sideways.cards[0], next) as MathPlay;
    expect(two.picks.map((p) => p.card)).toEqual([2, 0]);
  });
});

describe('the blackboard and the cards', () => {
  const longest: Sum = { a: 20, b: 20, op: '+', answer: 40, cards: [-29, 100, 110] };

  it('the longest sum ("20 + 20 =") and the longest cards ("-29", "100") fit inside their outlines', () => {
    for (const o of ORIENTATIONS) {
      const { board, cards } = MATH_LAYOUT[o];
      for (const op of ['+', '-', '×'] as const) {
        const view: MathView = { ...pick, sum: { ...longest, op }, marks: ['wrong', 'right', null] };
        const text = points(draw(view, o).filter(named('digits.')));
        const boxes = [
          { x: board[0] + 5, y: board[1] + 5, w: 104 - 10, h: 30 - 10 },
          ...cards.map(([x, y]) => ({ x: x + 3, y: y + 3, w: 36 - 6, h: 34 - 6 })),
        ];
        const inside = boxes.map(
          (b) => text.filter(([x, y]) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h).length,
        );
        expect(inside.every((n) => n > 0)).toBe(true);
        expect(inside.reduce((a, b) => a + b, 0)).toBe(text.length);
      }
    }
  });

  it('the blackboard touches neither the shelf, the discs nor the Back button', () => {
    for (const o of ORIENTATIONS) {
      const cmds = draw(pick, o);
      const board = painted(cmds.filter(named('mentalMath.board')));
      const others = cmds.filter(
        (c) => isShared(c) || isPet(c) || named('boardGames.room.shelf', 'mentalMath.card')(c),
      );
      expect(board.size).toBeGreaterThan(3000);
      expect([...painted(others)].filter((p) => board.has(p))).toEqual([]);
    }
  });

  it('the sum is white on the board, alone at first', () => {
    const digits = draw(mathView(play, PICK - 1), 'upright').filter(own);
    expect(digits.some(named('mentalMath.board'))).toBe(true);
    expect(digits.some(named('mentalMath.card'))).toBe(false);
    const ink = digits.filter(named('digits.'));
    expect(ink.length).toBeGreaterThan(3);
    expect(ink.every((c) => c.recolor?.k === 'w')).toBe(true);
    expect(ink.at(-1)!.sprite.name).toBe('digits.equals');
  });

  it('waiting, the cards blink gold; the keyboard points above its card', () => {
    for (const o of ORIENTATIONS) {
      expect(cardsOf(draw(pick, o)).map((c) => c.recolor)).toEqual([null, null, null]);
      expect(cardsOf(draw({ ...pick, lit: true }, o)).map((c) => c.recolor)).toEqual([
        { k: 't' },
        { k: 't' },
        { k: 't' },
      ]);
      expect(draw(pick, o).filter(named('boardGames.cursor'))).toEqual([]);
      const [cursor] = draw({ ...pick, cursor: 2 }, o).filter(named('boardGames.cursor'));
      const [x, y] = MATH_LAYOUT[o].cards[2];
      expect(Math.abs(cursor!.x + cursor!.sprite.width / 2 - (x + 18))).toBeLessThanOrEqual(0.5);
      expect(cursor!.y + cursor!.sprite.height).toBeLessThanOrEqual(y);
    }
  });

  it('answered: the chosen card rises, red when wrong, and the right one turns green in its place', () => {
    for (const o of ORIENTATIONS) {
      const cards = cardsOf(draw(missed, o));
      const { cards: places, raise } = MATH_LAYOUT[o];
      expect(cards[wrong]).toMatchObject({ y: places[wrong]![1] - raise, recolor: { k: 'r' } });
      expect(cards[right]).toMatchObject({ y: places[right]![1], recolor: { k: 'l' } });
      expect(cards[3 - right - wrong]!.recolor).toBeNull();
      const good = cardsOf(draw(mathView(mathPick(play, right, PICK), PICK), o));
      expect(good[right]).toMatchObject({ y: places[right]![1] - raise, recolor: { k: 'l' } });
      expect(good.filter((c) => c.recolor !== null)).toHaveLength(1);
    }
  });

  it('nothing covers the pet, the discs or the Back button, and all of it is on the stage', () => {
    const views = [pick, { ...pick, cursor: 0 }, missed, { ...missed, reaction: 'happy' as const }];
    for (const o of ORIENTATIONS) for (const view of views) expect(misplaced(draw(view, o), o, own)).toEqual([]);
  });

  it('the words have the stage to themselves', () => {
    const start = draw(mathView(play, 0), 'sideways');
    expect(start.filter(own)).toEqual([]);
    expect(start.some(named('boardGames.word.solve'))).toBe(true);
  });
});

it('the debug panel hears the right answer while a sum shows', () => {
  const { a, b, op, answer } = pick.sum!;
  expect(MATH_RULES.solution(play, PICK)).toBe(`${a} ${op} ${b} = ${answer}`);
  expect(MATH_RULES.solution(play, 0)).toBe('');
});

it('the pet idles while the cards wait for an answer, and stands still while the sum or the answer shows', () => {
  const answered = mathPick(play, wrong, PICK);
  for (const o of ORIENTATIONS) {
    const shot = (p: MathPlay) => (t: number) => draw(mathView(p, t), o, t);
    expect(idleFrames(shot(play), o, PICK)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(misplaced(shot(play)(PICK + 500), o, own)).toEqual([]);
    for (const t of [500, PICK - 1]) expect(standsStill(shot(play)(t), o)).toBe(true);
    for (const t of [PICK, PICK + 500]) expect(standsStill(shot(answered)(t), o)).toBe(true);
  }
});

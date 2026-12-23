import { describe, expect, it } from 'vitest';
import { GUESS, GUESS_LAYOUT, STAGE_TIMES } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import { textCommands } from '../../src/ui/minigame/digits';
import { GUESS_RULES, guessHit, guessSceneCommands } from '../../src/ui/minigame/guessScene';
import { guessNumber, guessView, startGuess } from '../../src/ui/minigame/numberGuessing';
import type { GuessPlay, GuessView } from '../../src/ui/minigame/numberGuessing';
import type { ScreenCommand } from '../../src/ui/scene';
import {
  ORIENTATIONS,
  WIDEST_PET,
  backAt,
  idleFrames,
  isPet,
  layoutOf,
  misplaced,
  named,
  painted,
  standsStill,
} from './stage';

// Number guessing on the stage: what is drawn where, and what a tap hits.

const PICK = STAGE_TIMES.wordMs + GUESS.thinkMs;
const NEXT = PICK + GUESS.answerMs;
const play = startGuess(1, 0);
const first = guessNumber(play, 5, PICK);
const pick = guessView(play, PICK);
const ALL = pick.numbers;
const draw = (view: GuessView, o: Orientation, realNow = 0) =>
  guessSceneCommands({ view, layout: layoutOf(o), pet: WIDEST_PET, realNow });
const corner = (o: Orientation, n: number): [number, number] => {
  const { tiles, step, rowStep } = GUESS_LAYOUT[o];
  return [tiles[0] + ((n - 1) % 5) * step, tiles[1] + Math.floor((n - 1) / 5) * rowStep];
};
const own = named('numberGuessing.', 'digits.');
const tilesOf = (cs: readonly ScreenCommand[]) => cs.filter(named('numberGuessing.tile'));
const at = (cs: readonly ScreenCommand[], [x, y]: readonly [number, number]) => cs.find((c) => c.x === x && c.y === y);

describe('what a tap hits', () => {
  it("every tile answers over all of it, in both orientations, and a gone one doesn't", () => {
    const later = guessView(first, NEXT);
    for (const o of ORIENTATIONS) {
      const layout = layoutOf(o);
      for (const view of [pick, later]) {
        const hits = new Map<number, number>();
        for (let y = 0; y < layout.height; y++)
          for (let x = 0; x < layout.width; x++) {
            const hit = guessHit(view, layout, x, y);
            if (typeof hit === 'number') hits.set(hit, (hits.get(hit) ?? 0) + 1);
          }
        expect([...hits.keys()].sort((a, b) => a - b)).toEqual(view.numbers);
        expect([...hits.values()].every((n) => n === 20 * 30)).toBe(true);
      }
      for (const n of ALL) {
        const [x, y] = corner(o, n);
        expect([guessHit(pick, layout, x, y), guessHit(pick, layout, x + 19, y + 29)]).toEqual([n, n]);
        if (!later.numbers.includes(n)) expect(guessHit(later, layout, x + 10, y + 15)).toBeNull();
      }
    }
  });

  it('a tile answers only while the numbers wait; the Back button at any step', () => {
    const layout = layoutOf('sideways');
    for (const [p, t] of [
      [play, 0],
      [play, PICK - 1],
      [first, PICK + 10],
    ] as const) {
      expect(guessHit(guessView(p, t), layout, ...corner('sideways', 7))).toBeNull();
      expect(guessHit(guessView(p, t), layout, ...backAt('sideways'))).toBe('cancel');
    }
    expect(guessHit(pick, layout, ...backAt('sideways'))).toBe('cancel');
  });

  it('in a tiny window, where the target of the Back button reaches the tiles, no tap on a tile cancels, gone or not', () => {
    const gone = guessNumber(play, 9, PICK);
    for (const scale of [1, 4 / 3, 1.5]) {
      const layout = layoutOf('sideways', scale);
      for (const view of [guessView(play, PICK - 1), pick, guessView(first, PICK + 10), guessView(gone, NEXT)]) {
        for (const n of ALL) {
          const [x, y] = corner('sideways', n);
          for (let dx = 0; dx < 20; dx++)
            for (let dy = 0; dy < 30; dy++) expect(guessHit(view, layout, x + dx, y + dy)).not.toBe('cancel');
        }
        expect(guessHit(view, layout, ...backAt('sideways'))).toBe('cancel');
      }
    }
    expect(guessHit(guessView(play, 0), layoutOf('sideways', 1), ...corner('sideways', 5))).toBe('cancel');
  });

  it('the mouse is a hand over a tile only while the numbers wait', () => {
    const over = (t: number) => GUESS_RULES.isTarget(play, layoutOf('upright'), ...corner('upright', 7), t);
    expect([over(PICK - 1), over(PICK)]).toEqual([false, true]);
  });

  it('a phone turned between two guesses: the same game goes on, taps follow the new layout', () => {
    const one = GUESS_RULES.tap(play, layoutOf('upright'), ...corner('upright', 5), PICK) as GuessPlay;
    const n = guessView(one, NEXT).numbers[1]!;
    const two = GUESS_RULES.tap(one, layoutOf('sideways'), ...corner('sideways', n), NEXT) as GuessPlay;
    expect(two.guesses.map((g) => g.n)).toEqual([5, n]);
  });
});

describe('the tiles', () => {
  it("each number fits inside its tile's outline, in the middle", () => {
    for (const o of ORIENTATIONS) {
      const cmds = draw(pick, o);
      expect(tilesOf(cmds)).toHaveLength(10);
      const digits = [...painted(cmds.filter(named('digits.')))].map((p) => p.split(',').map(Number));
      let inside = 0;
      for (const n of ALL) {
        const [x, y] = corner(o, n);
        const mine = digits.filter(([dx, dy]) => dx! >= x + 2 && dx! < x + 18 && dy! >= y + 2 && dy! < y + 28);
        inside += mine.length;
        const xs = mine.map(([dx]) => dx! - x);
        const [left, right] = [Math.min(...xs), 19 - Math.max(...xs)];
        expect(Math.abs(left - right), `${n}`).toBeLessThanOrEqual(1);
      }
      // The only other digit is the thought's "?".
      const thought = painted(cmds.filter(named('digits.question')));
      expect(inside + thought.size).toBe(digits.length);
    }
  });

  it("the tapped number and the keyboard's are yellow, the found one green; the waiting ones get a gold outline together", () => {
    for (const o of ORIENTATIONS) {
      const recolors = (view: GuessView) => {
        const cmds = tilesOf(draw(view, o));
        return new Map(view.numbers.map((n) => [n, at(cmds, corner(o, n))!.recolor]));
      };
      const tapped = recolors(guessView(first, PICK));
      expect(tapped.get(5)).toEqual({ w: 'y' });
      expect([...tapped.values()].filter((r) => r !== null)).toHaveLength(1);
      const found = recolors({ ...pick, step: 'found', thought: 5, tapped: 5 });
      expect(found.get(5)).toEqual({ w: 'l' });
      expect([...found.values()].filter((r) => r !== null)).toHaveLength(1);
      const cursor = recolors({ ...pick, cursor: 8 });
      expect(cursor.get(8)).toEqual({ w: 'y' });
      expect(cursor.get(7)).toBeNull();
      const lit = recolors({ ...pick, cursor: 8, lit: true });
      expect(lit.get(8)).toEqual({ w: 'y', k: 't' });
      expect(lit.get(7)).toEqual({ k: 't' });
    }
  });
});

describe("the pet's thought", () => {
  const names = (view: GuessView) =>
    draw(view, 'upright')
      .filter(own)
      .map((c) => c.sprite.name);

  it('shows "?", "...", the arrows and the number', () => {
    expect(names({ ...pick, thought: '...' })).toContain('numberGuessing.thinking');
    expect(names(pick)).toContain('digits.question');
    expect(names({ ...pick, thought: 'up' })).toContain('numberGuessing.up');
    expect(names({ ...pick, thought: 'down' })).toContain('numberGuessing.down');
    const found = names({ ...pick, step: 'found', numbers: [], thought: 7, tapped: 7 });
    expect(found).toContain('digits.7');
    expect(names({ ...pick, numbers: [], thought: 10 })).toEqual(expect.arrayContaining(['digits.1', 'digits.0']));
  });

  it('has three dots under it, grey once used, red when they blink', () => {
    for (let left = 0; left <= 3; left++) {
      const dots = draw({ ...pick, left }, 'upright').filter(named('numberGuessing.dot'));
      expect(dots.map((d) => d.recolor)).toEqual([0, 1, 2].map((i) => (i < left ? null : { y: 'g' })));
    }
    const red = draw({ ...pick, left: 0, dotsRed: true }, 'upright').filter(named('numberGuessing.dot'));
    expect(red.map((d) => d.recolor)).toEqual([{ y: 'r' }, { y: 'r' }, { y: 'r' }]);
  });

  it("never touches the tiles, the pet or the shelf's boxes, and its picture stays inside it", () => {
    for (const o of ORIENTATIONS) {
      for (const thought of ['?', '...', 'up', 'down', 1, 8, 10] as const) {
        const cmds = draw({ ...pick, thought }, o);
        const bubble = cmds.filter(named('numberGuessing.thought', 'numberGuessing.dot'));
        const px = painted(bubble);
        const others = painted(
          cmds.filter((c) => isPet(c) || named('numberGuessing.tile', 'boardGames.room.shelf')(c)),
        );
        expect([...px].filter((p) => others.has(p))).toEqual([]);
        const [x, y] = GUESS_LAYOUT[o].thought;
        const inside = painted(
          cmds.filter(
            (c) =>
              named('digits.', 'numberGuessing.up', 'numberGuessing.down', 'numberGuessing.thinking')(c) &&
              c.y < y + 24 &&
              c.y >= y &&
              c.x >= x &&
              c.x < x + 28,
          ),
        );
        expect(inside.size).toBeGreaterThan(0);
        for (const p of inside) {
          const [px, py] = p.split(',').map(Number) as [number, number];
          expect(px >= x + 2 && px < x + 26 && py >= y + 2 && py < y + 22, `${o} ${thought} ${p}`).toBe(true);
        }
      }
    }
  });

  it('nothing covers the pet, the discs or the Back button, and all of it is on the stage', () => {
    for (const o of ORIENTATIONS)
      for (const view of [
        pick,
        guessView(first, PICK),
        { ...pick, step: 'reaction' as const, reaction: 'happy' as const },
      ])
        expect(misplaced(draw(view, o), o, own)).toEqual([]);
  });

  it('the words have the stage to themselves', () => {
    expect(draw(guessView(play, 0), 'sideways').filter(own)).toEqual([]);
    expect(draw(guessView(play, 0), 'sideways').some(named('boardGames.word.guess'))).toBe(true);
    expect(draw({ ...pick, step: 'end', word: 'yay' }, 'sideways').filter(own)).toEqual([]);
  });
});

describe('numbers as sprites', () => {
  it('centres a text and refuses a character it has no picture for', () => {
    const [one] = textCommands('1', 10, 0, 'k');
    expect(one).toMatchObject({ x: 7, y: 0, recolor: null, sprite: { name: 'digits.1', width: 6, height: 14 } });
    const red = textCommands('-5', 20, 3, 'r');
    expect(red.map((c) => [c.sprite.name, c.x, c.recolor])).toEqual([
      ['digits.minus', 11, { k: 'r' }],
      ['digits.5', 19, { k: 'r' }],
    ]);
    expect(() => textCommands('a', 0, 0, 'k')).toThrow('a');
  });
});

it("the debug panel hears the pet's number, once it is drawn", () => {
  expect(GUESS_RULES.solution(play, PICK)).toBe('drawn at the first guess');
  const told = Number(GUESS_RULES.solution(first, NEXT));
  expect(guessView(first, NEXT).numbers).toContain(told);
  expect(guessView(guessNumber(first, told, NEXT), NEXT).step).toBe('found');
});

it('the pet idles while the numbers wait for a guess, and stands still while it thinks and once it is found', () => {
  const found = guessNumber(first, Number(GUESS_RULES.solution(first, NEXT)), NEXT);
  for (const o of ORIENTATIONS) {
    const shot = (p: GuessPlay) => (t: number) => draw(guessView(p, t), o, t);
    expect(idleFrames(shot(play), o, PICK)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(idleFrames(shot(first), o, NEXT)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(misplaced(shot(play)(PICK + 500), o, own)).toEqual([]);
    for (const t of [500, PICK - 500, PICK - 1]) expect(standsStill(shot(play)(t), o)).toBe(true);
    for (const t of [PICK, PICK + 500]) expect(standsStill(shot(first)(t), o)).toBe(true);
    for (const t of [NEXT, NEXT + 500]) expect(standsStill(shot(found)(t), o)).toBe(true);
  }
});

import { describe, expect, it } from 'vitest';
import { STAGE_TIMES, TTT } from '../../src/ui/constants';
import { LINES, moved, startTtt, tttKey, tttTap, tttView } from '../../src/ui/minigame/ticTacToe';
import type { Mark, TttPlay, TttView } from '../../src/ui/minigame/ticTacToe';

// Tic tac toe (milestone 11, part 2): the pet starts and plays at random, the player must lose 2 rounds of 3.

const count = (view: TttView, mark: Mark) => view.board.filter((m) => m === mark).length;
const key = (play: TttPlay, k: string, t: number): TttPlay => {
  const next = tttKey(play, k, t);
  if (next === 'cancel') throw new Error('cancelled');
  return next;
};
const free = (view: TttView) => view.board.flatMap((m, i) => (m === null ? [i] : []));
const completes = (view: TttView, mark: Mark, cell: number) =>
  LINES.some((line) => line.includes(cell) && line.every((c) => c === cell || view.board[c] === mark));

type Choose = (view: TttView) => number;
/** Avoids winning, and avoids blocking the pet when it can. */
const careful: Choose = (view) => {
  const cells = free(view);
  const safe = cells.filter((c) => !completes(view, 'player', c));
  return safe.find((c) => !completes(view, 'pet', c)) ?? safe[0] ?? cells[0]!;
};
/** Wins as soon as it can, blocks the pet, else takes the first free square. */
const winner: Choose = (view) => {
  const cells = free(view);
  return cells.find((c) => completes(view, 'player', c)) ?? cells.find((c) => completes(view, 'pet', c)) ?? cells[0]!;
};

/** Plays until `stop`, moving 100 ms after each turn starts; every step seen, and when it started. */
function run(seed: number, choose: Choose, stop: (view: TttView, steps: Seen[]) => boolean) {
  let play = startTtt(seed, 0);
  const steps: Seen[] = [];
  for (let t = 0; t < 200_000; t += 100) {
    if (steps.at(-1)?.view.step === 'player') play = tttTap(play, choose(tttView(play, t)), t);
    const view = tttView(play, t);
    const last = steps.at(-1);
    if (last?.view.step !== view.step || last.view.round !== view.round) steps.push({ t, view });
    if (stop(view, steps)) return { play, steps, view, t };
  }
  throw new Error('never stopped');
}
interface Seen {
  t: number;
  view: TttView;
}
const whole = (seed: number, choose: Choose) => run(seed, choose, (v) => v.step === 'done');

/** The first round's end and what follows, for the first seed where it ends like this. */
function roundEnding(winnerMark: Mark, choose: Choose) {
  for (let seed = 1; seed < 500; seed++) {
    const { steps } = run(seed, choose, (v, s) => s.length > 2 && (v.round === 1 || v.step === 'end'));
    const i = steps.findIndex((s) => s.view.step === 'roundEnd');
    const { view } = steps[i]!;
    const owner = view.line === null ? null : view.board[view.line[0]]!;
    if (owner === winnerMark) return { end: steps[i]!, reaction: steps[i + 1]!, next: steps[i + 2]! };
  }
  throw new Error('no such round');
}

describe('a round of tic tac toe', () => {
  it("the word, then the pet's mark after 500 ms, then the player's turn 500 ms later", () => {
    const play = startTtt(1, 0);
    const at = (t: number) => {
      const view = tttView(play, t);
      return [view.step, count(view, 'pet')];
    };
    expect([0, 1999, 2000, 2499, 2500, 2999, 3000].map(at)).toEqual([
      ['word', 0],
      ['word', 0],
      ['pet', 0],
      ['pet', 0],
      ['pet', 1],
      ['pet', 1],
      ['player', 1],
    ]);
    expect(tttView(play, 0).word).toBe('lose');
    expect(tttView(play, 2000).word).toBeNull();
  });

  it('the pet plays free squares only, at random', () => {
    const seeds = 3000;
    const first = new Array<number>(9).fill(0);
    for (let seed = 0; seed < seeds; seed++) first[tttView(startTtt(seed, 0), 3000).board.indexOf('pet')]!++;
    for (const n of first) {
      expect(n / seeds).toBeGreaterThan(0.09);
      expect(n / seeds).toBeLessThan(0.13);
    }
    // Marks are only ever added, one at a time, until the round is over.
    for (let seed = 1; seed <= 40; seed++) {
      let before: TttView | null = null;
      run(seed, careful, (view) => {
        if (before?.round === view.round) {
          const old = before.board;
          expect(old.every((m, i) => m === null || view.board[i] === m)).toBe(true);
          expect(free(before).length - free(view).length).toBeLessThanOrEqual(1);
        }
        before = view;
        return view.step === 'done';
      });
    }
  });

  it('three in a row for the pet: the line for 1 s, happy for 2 s, a good disc', () => {
    const { end, reaction, next } = roundEnding('pet', careful);
    expect(end.view.line!.every((c) => end.view.board[c] === 'pet')).toBe(true);
    expect(end.view.pips[0]).toBe('good');
    expect(reaction.t - end.t).toBe(1000);
    expect(reaction.view).toMatchObject({ step: 'reaction', reaction: 'happy' });
    expect(reaction.view.line).toEqual(end.view.line);
    expect(next.t - reaction.t).toBe(STAGE_TIMES.reactionMs);
    expect(next.view).toMatchObject({ step: 'pet', round: 1, reaction: null, line: null });
    expect(free(next.view)).toHaveLength(9);
  });

  it('three in a row for the player: the line, sad, a bad disc', () => {
    const { end, reaction } = roundEnding('player', winner);
    expect(end.view.line!.every((c) => end.view.board[c] === 'player')).toBe(true);
    expect(end.view.pips[0]).toBe('bad');
    expect(reaction.t - end.t).toBe(1000);
    expect(reaction.view.reaction).toBe('sad');
  });

  it('a draw: no line, sad, a bad disc', () => {
    const { end, reaction } = roundEnding(null, winner);
    expect(free(end.view)).toEqual([]);
    expect(end.view.line).toBeNull();
    expect(end.view.pips[0]).toBe('bad');
    expect(reaction.t - end.t).toBe(1000);
    expect(reaction.view.reaction).toBe('sad');
  });

  it('the free squares are lit every other half second of the turn', () => {
    const play = startTtt(1, 0);
    expect([3000, 3499, 3500, 3999, 4000].map((t) => tttView(play, t).lit)).toEqual([false, false, true, true, false]);
    expect(tttView(play, 2700).lit).toBe(false);
  });
});

describe('the whole game', () => {
  it('always plays its three rounds, and succeeds with two losses or more', () => {
    const seen = new Set<string>();
    const lastReactions = new Set<string | null>();
    for (let seed = 1; seed <= 150; seed++) {
      for (const choose of [careful, winner]) {
        const { view, steps } = whole(seed, choose);
        const good = view.pips.filter((p) => p === 'good').length;
        expect(view.pips).not.toContain('pending');
        expect(view.round).toBe(TTT.rounds - 1);
        expect(steps.filter((s) => s.view.step === 'reaction')).toHaveLength(TTT.rounds);
        expect(view.result).toBe(good >= 2 ? 'success' : 'failure');
        const end = steps.at(-2)!;
        expect(end.view).toMatchObject({ step: 'end', word: good >= 2 ? 'yay' : 'aww', reactionMs: 0 });
        // Won: the pet hops, even if the last round has just made it cry.
        expect(end.view.reaction).toBe(good >= 2 ? 'happy' : null);
        if (good >= 2) lastReactions.add(steps.at(-3)!.view.reaction);
        expect(steps.at(-1)!.t - end.t).toBe(STAGE_TIMES.endWordMs);
        seen.add(`${good} lost`);
      }
    }
    expect([...lastReactions].sort()).toEqual(['happy', 'sad']);
    expect([...seen].sort()).toEqual(['0 lost', '1 lost', '2 lost', '3 lost']);
  });

  it("a tap on a taken square, or out of the player's turn, gives the same play", () => {
    const { play, steps, t } = whole(3, careful);
    const seen = new Set<string>();
    for (const s of steps) {
      const view = tttView(play, s.t);
      seen.add(view.step);
      for (let cell = 0; cell < 9; cell++) if (view.step !== 'player') expect(tttTap(play, cell, s.t)).toBe(play);
    }
    expect([...seen].sort()).toEqual(['done', 'end', 'pet', 'player', 'reaction', 'roundEnd', 'word']);
    expect(tttTap(play, 0, t)).toBe(play);
    const turn = startTtt(1, 0);
    const taken = tttView(turn, 3000).board.indexOf('pet');
    expect(tttTap(turn, taken, 3000)).toBe(turn);
    // A second tap right after the first.
    const once = tttTap(turn, (taken + 1) % 9, 3000);
    expect(once.taps).toHaveLength(1);
    expect(tttTap(once, (taken + 2) % 9, 3000)).toBe(once);
  });

  it('drawn once at the end or every 100 ms, the picture is the same', () => {
    const { play, t } = whole(5, winner);
    const again = structuredClone(play);
    const late = tttView(again, t);
    for (let at = 0; at <= t; at += 100) tttView(play, at);
    expect(tttView(play, t)).toEqual(late);
    // And looking back at an earlier moment shows what it was then.
    expect(tttView(play, 2500)).toEqual(tttView(startTtt(5, 0), 2500));
  });

  it('a player who never blocks nor wins succeeds in more than 85% of 1000 games', () => {
    let won = 0;
    for (let seed = 0; seed < 1000; seed++) {
      let play = startTtt(seed, 0);
      for (let t = STAGE_TIMES.wordMs; t < 200_000; t += 500) {
        const view = tttView(play, t);
        if (view.step === 'player') play = tttTap(play, careful(view), t);
        if (view.result) {
          if (view.result === 'success') won++;
          break;
        }
      }
    }
    expect(won / 1000).toBeGreaterThan(0.85);
  });
});

describe('the keys', () => {
  const T = 3000;
  /** How far apart two squares are, squared. */
  const gap = (a: number, b: number) => ((a % 3) - (b % 3)) ** 2 + (Math.floor(a / 3) - Math.floor(b / 3)) ** 2;
  /** A seed where the pet starts there. */
  const petStartsAt = (cell: number) => {
    for (let seed = 1; seed < 500; seed++)
      if (tttView(startTtt(seed, 0), T).board[cell] === 'pet') return startTtt(seed, 0);
    throw new Error('no such game');
  };

  it('1 to 9 play the squares in reading order; 0 does nothing', () => {
    for (let cell = 0; cell < 9; cell++) {
      const play = petStartsAt((cell + 1) % 9);
      expect(key(play, String(cell + 1), T).taps).toEqual([{ cell, at: T }]);
      const taken = petStartsAt(cell);
      expect(tttKey(taken, String(cell + 1), T)).toBe(taken);
      expect(tttKey(play, String(cell + 1), T - 1)).toBe(play);
    }
    const play = petStartsAt(0);
    expect(tttKey(play, '0', T)).toBe(play);
    // From the Back button too.
    expect(key(key(play, 'ArrowUp', T), '9', T)).toMatchObject({ onBack: false, taps: [{ cell: 8, at: T }] });
  });

  it('the arrows move and stop at the edges; up from the top row goes to Back, down comes back to the same square', () => {
    let play = petStartsAt(0);
    const cursor = () => tttView(play, T).cursor;
    const press = (...keys: string[]) => {
      for (const k of keys) play = key(play, k, T);
      return cursor();
    };
    expect(cursor()).toBeNull();
    expect(press('ArrowRight')).toBe(4);
    expect(press('ArrowRight')).toBe(5);
    expect(press('ArrowRight')).toBe(5);
    expect(press('ArrowDown')).toBe(8);
    expect(press('ArrowDown')).toBe(8);
    expect(press('ArrowLeft', 'ArrowLeft', 'ArrowLeft')).toBe(6);
    // Above 3 is the pet's mark: the nearest free square of that row.
    expect(press('ArrowUp', 'ArrowUp')).toBe(1);
    expect(press('ArrowUp')).toBeNull();
    expect(tttView(play, T).backFocused).toBe(true);
    expect(press('ArrowRight')).toBeNull();
    expect(press('ArrowDown')).toBe(1);
    expect(tttView(play, T).backFocused).toBe(false);
    expect(key(play, 'Enter', T).taps).toEqual([{ cell: 1, at: T }]);
    press('ArrowUp');
    expect(tttKey(play, 'Enter', T)).toBe('cancel');
    expect(tttKey(play, ' ', T)).toBe('cancel');
  });

  it('a first Up goes to Back, as from the top row', () => {
    const play = key(startTtt(1, 0), 'ArrowUp', T);
    expect(tttView(play, T)).toMatchObject({ backFocused: true, cursor: null });
    expect(tttView(key(play, 'ArrowDown', T), T).cursor).toBe(4);
  });

  it("in the pet's second, the arrows do nothing: an early Up doesn't put Enter on Back", () => {
    const shown = key(startTtt(1, 0), 'ArrowRight', T);
    const cell = free(tttView(shown, T))[0]!;
    const play = tttTap(shown, cell, T);
    expect(tttView(play, T + 100).step).toBe('pet');
    for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'Enter']) expect(tttKey(play, k, T + 100)).toBe(play);
    // During a word or a reaction, up goes to Back like in rock paper scissors.
    expect(tttKey(startTtt(1, 0), 'ArrowUp', 100)).toMatchObject({ onBack: true });
  });

  it('the keyboard is always on a free square: the nearest one when its own is taken', () => {
    // The first arrow, when the pet opened in the middle.
    const first = key(petStartsAt(4), 'ArrowRight', T);
    expect(tttView(first, T).cursor).toBe(1);
    expect(key(first, 'Enter', T).taps).toEqual([{ cell: 1, at: T }]);
    // At every turn of many games played with Enter alone.
    let turns = 0;
    for (let seed = 1; seed <= 100; seed++) {
      let play = key(startTtt(seed, 0), 'ArrowRight', T);
      for (let t = T; t < 200_000; t += 500) {
        const view = tttView(play, t);
        if (view.step === 'done') break;
        if (view.step !== 'player') continue;
        turns++;
        const left = free(view);
        expect(left).toContain(view.cursor);
        const before = play.cursor!;
        expect(gap(view.cursor!, before)).toBe(Math.min(...left.map((cell) => gap(cell, before))));
        play = key(play, 'Enter', t);
        expect(play.taps.at(-1)).toEqual({ cell: view.cursor, at: t });
      }
    }
    expect(turns).toBeGreaterThan(600);
  });

  it('the arrows skip the taken squares: along the row or the column first, else the nearest that way', () => {
    const board = (rows: string): Mark[] => [...rows].map((c) => (c === '.' ? null : c === 'x' ? 'pet' : 'player'));
    expect(moved(board('....x....'), 3, 'ArrowRight')).toBe(5);
    expect(moved(board('....x....'), 7, 'ArrowUp')).toBe(1);
    expect(moved(board('....xo...'), 3, 'ArrowRight')).toBe(1);
    expect(moved(board('x..o.....'), 6, 'ArrowUp')).toBe(4);
    // Nothing free that way: it stays, and Up goes to Back, as from the top row.
    expect(moved(board('..x..o..x'), 4, 'ArrowRight')).toBe(4);
    expect(moved(board('xox......'), 4, 'ArrowUp')).toBe('back');
    expect(moved(board('......xox'), 4, 'ArrowDown')).toBe(4);
  });

  it('whatever is taken, the arrows reach every free square', () => {
    for (let taken = 0; taken < 512; taken++) {
      const board = Array.from({ length: 9 }, (_, cell): Mark => (taken & (1 << cell) ? 'pet' : null));
      const all = board.flatMap((mark, cell) => (mark === null ? [cell] : []));
      // The pet starts, so an odd number of squares are taken on the player's turn.
      if (all.length % 2 === 1) continue;
      for (const start of all) {
        const seen = new Set([start]);
        for (const cell of seen)
          for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
            const to = moved(board, cell, k);
            if (to === 'back') continue;
            expect(board[to]).toBeNull();
            seen.add(to);
          }
        expect(seen.size).toBe(all.length);
      }
    }
  });

  it("right after a mark that ends the round, Up doesn't go to Back: an early Up then Enter can't cancel", () => {
    for (let seed = 1; seed < 500; seed++) {
      let play = startTtt(seed, 0);
      for (let t = STAGE_TIMES.wordMs; t < 30_000; t += 500) {
        const view = tttView(play, t);
        if (view.step === 'player') play = tttTap(play, view.board.indexOf(null), t);
        else if (view.step === 'reaction') break;
        if (tttView(play, t).step !== 'roundEnd') continue;
        expect(tttKey(play, 'ArrowUp', t)).toBe(play);
        // Already there, it still answers.
        expect(tttKey({ ...play, onBack: true }, 'Enter', t)).toBe('cancel');
        return;
      }
    }
    throw new Error('no such round');
  });
});

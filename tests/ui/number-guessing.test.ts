import { describe, expect, it } from 'vitest';
import { GUESS, STAGE_TIMES } from '../../src/ui/constants';
import { guessKey, guessNumber, guessView, startGuess } from '../../src/ui/minigame/numberGuessing';
import type { GuessPlay, GuessView } from '../../src/ui/minigame/numberGuessing';

// Number guessing (milestone 11, part 2): the pet thinks of a number from 1 to 10, the player finds it in 3
// guesses or fewer, in 3 rounds of 5.

type Choose = (view: GuessView) => number;
const halve: Choose = ({ numbers }) => numbers[Math.floor((numbers.length - 1) / 2)]!;
const lowest: Choose = ({ numbers }) => numbers[0]!;

interface Seen {
  t: number;
  view: GuessView;
}
/** Plays until `stop`, one tick of 100 ms after each wait starts; every step seen, and when it started. */
function run(seed: number, choose: Choose, stop: (view: GuessView) => boolean = (v) => v.step === 'done') {
  let play = startGuess(seed, 0);
  const steps: Seen[] = [];
  for (let t = 0; t < 300_000; t += 100) {
    if (steps.at(-1)?.view.step === 'pick') play = guessNumber(play, choose(guessView(play, t)), t);
    const view = guessView(play, t);
    const last = steps.at(-1);
    if (last?.view.step !== view.step || last.view.round !== view.round) steps.push({ t, view });
    if (stop(view)) return { play, steps, view, t };
  }
  throw new Error('never stopped');
}
const key = (play: GuessPlay, k: string, t: number): GuessPlay => {
  const next = guessKey(play, k, t);
  if (next === 'cancel') throw new Error('cancelled');
  return next;
};
/** The first wait of a game. */
const PICK = STAGE_TIMES.wordMs + GUESS.thinkMs;

describe('a round of number guessing', () => {
  it('the first guess is never right, and the nine others are equally likely', () => {
    const seeds = 9000;
    for (const first of [1, 5, 10]) {
      const counts = new Map<number, number>();
      for (let seed = 0; seed < seeds; seed++) {
        // The number shows in the thought once found: guess them all in turn.
        let play = guessNumber(startGuess(seed, 0), first, PICK);
        let view = guessView(play, PICK);
        expect(view.step).toBe('answer');
        for (let t = PICK + GUESS.answerMs; t < 60_000; t += GUESS.answerMs) {
          play = guessNumber(play, guessView(play, t).numbers[0]!, t);
          view = guessView(play, t);
          if (view.step === 'found') break;
        }
        counts.set(view.thought as number, (counts.get(view.thought as number) ?? 0) + 1);
      }
      expect([...counts.keys()].sort((a, b) => a - b)).toEqual(
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => n !== first),
      );
      for (const n of counts.values()) {
        expect(n / seeds).toBeGreaterThan(0.09);
        expect(n / seeds).toBeLessThan(0.13);
      }
    }
  });

  it('higher keeps the numbers above, lower the ones below, 1 s after the guess', () => {
    const seen = new Set<unknown>();
    for (let seed = 1; seed <= 20; seed++) {
      const play = guessNumber(startGuess(seed, 0), 5, PICK);
      const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      expect(guessView(play, PICK)).toMatchObject({ step: 'answer', tapped: 5, numbers: all });
      expect(guessView(play, PICK + 999)).toMatchObject({ step: 'answer', tapped: 5, numbers: all });
      const after = guessView(play, PICK + 1000);
      expect(after).toMatchObject({ step: 'pick', tapped: null });
      expect(after.numbers).toEqual(after.thought === 'up' ? [6, 7, 8, 9, 10] : [1, 2, 3, 4]);
      seen.add(after.thought);
    }
    expect(seen).toEqual(new Set(['up', 'down']));
  });

  it('the thought: "?" until the first guess, "..." for 1 s after a wrong one, then its arrow until the next', () => {
    const play = startGuess(3, 0);
    expect(guessView(play, 0)).toMatchObject({ step: 'word', thought: null, word: 'guess' });
    expect(guessView(play, STAGE_TIMES.wordMs)).toMatchObject({ step: 'think', thought: '?' });
    expect(guessView(play, PICK - 1)).toMatchObject({ step: 'think', thought: '?' });
    expect(guessView(play, PICK)).toMatchObject({ step: 'pick', thought: '?' });
    const first = guessNumber(play, 5, PICK);
    expect(guessView(first, PICK)).toMatchObject({ step: 'answer', thought: '...' });
    expect(guessView(first, PICK + 999)).toMatchObject({ step: 'answer', thought: '...' });
    const arrow = guessView(first, PICK + 1000).thought;
    expect(['up', 'down']).toContain(arrow);
    expect(guessView(first, PICK + 60_000)).toMatchObject({ step: 'pick', thought: arrow });
    const { steps } = run(3, lowest);
    for (let round = 0; round < 3; round++) {
      const think = steps.findIndex((s) => s.view.step === 'think' && s.view.round === round);
      expect(steps[think]!.view.thought).toBe('?');
      expect(steps[think + 1]!.t - steps[think]!.t).toBe(1000);
    }
  });

  it('3 guesses or fewer is a good disc, 4 a bad one, shown once the number is found', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      let play = startGuess(seed, 0);
      for (let guesses = 1, t = PICK; guesses <= 10; guesses++, t += GUESS.answerMs) {
        const wait = guessView(play, t);
        expect(wait.pips).toEqual(['pending', 'pending', 'pending', 'pending', 'pending']);
        const guess = lowest(wait);
        play = guessNumber(play, guess, t);
        // The right number is found at once: only a wrong one is thought over.
        const at = t;
        const view = guessView(play, at);
        if (view.step !== 'found') {
          expect(view).toMatchObject({ step: 'answer', thought: '...', tapped: guess, pips: wait.pips });
          continue;
        }
        const good = guesses <= 3;
        expect(view.pips[0]).toBe(good ? 'good' : 'bad');
        expect([view.thought, view.tapped]).toEqual([guess, guess]);
        expect(guessView(play, at + 999).step).toBe('found');
        expect(guessView(play, at + 1000)).toMatchObject({ step: 'reaction', reaction: good ? 'happy' : 'sad' });
        expect(guessView(play, at + 1000 + STAGE_TIMES.reactionMs)).toMatchObject({ step: 'think', round: 1 });
        seen.add(`${good}`);
        break;
      }
    }
    expect(seen.size).toBe(2);
  });

  /** A first round found in this many guesses, and when its number was found. */
  const foundIn = (guesses: number) => {
    for (let seed = 1; seed < 500; seed++) {
      let play = startGuess(seed, 0);
      for (let made = 1, t = PICK; made <= guesses; made++, t += GUESS.answerMs) {
        play = guessNumber(play, lowest(guessView(play, t)), t);
        if (guessView(play, t).step !== 'found') continue;
        if (made === guesses) return { play, at: t };
        break;
      }
    }
    throw new Error('no such round');
  };

  it('each guess greys one dot, never below 0', () => {
    const { play } = foundIn(5);
    expect(guessView(play, PICK - 1).left).toBe(3);
    for (let made = 1; made <= 5; made++) {
      expect(guessView(play, PICK + (made - 1) * GUESS.answerMs).left).toBe(Math.max(0, 3 - made));
    }
  });

  it('the dots stay as they are until the next round waits for a guess', () => {
    const { play, at } = foundIn(2);
    const next = at + GUESS.foundMs + STAGE_TIMES.reactionMs;
    for (const t of [at, next - 1, next, next + GUESS.thinkMs - 1]) expect(guessView(play, t).left).toBe(1);
    expect(guessView(play, next)).toMatchObject({ step: 'think', round: 1 });
    expect(guessView(play, next + GUESS.thinkMs)).toMatchObject({ step: 'pick', round: 1, left: 3 });
  });

  it('out of guesses: the three dots blink red while the pet cries, and only then', () => {
    const { play, at } = foundIn(4);
    const cries = at + GUESS.foundMs;
    const red = (t: number) => guessView(play, t).dotsRed;
    expect(guessView(play, cries)).toMatchObject({ reaction: 'sad', left: 0 });
    expect([cries, cries + 499, cries + 500, cries + 1000, cries + 1500].map(red)).toEqual([
      true,
      true,
      false,
      true,
      false,
    ]);
    expect([PICK, at, cries - 1, cries + STAGE_TIMES.reactionMs].map(red)).toEqual([false, false, false, false]);
    // Found with the third and last guess: a good round, nothing blinks.
    const good = foundIn(3);
    const cheers = good.at + GUESS.foundMs;
    expect(guessView(good.play, cheers)).toMatchObject({ reaction: 'happy', left: 0, dotsRed: false });
  });
});

describe('the whole game', () => {
  it('always plays its five rounds, and succeeds with three good ones or more', () => {
    const seen = new Set<string>();
    const lastReactions = new Set<string | null>();
    for (let seed = 1; seed <= 200; seed++) {
      for (const choose of [halve, lowest]) {
        const { view, steps } = run(seed, choose);
        const good = view.pips.filter((p) => p === 'good').length;
        expect(view.pips).not.toContain('pending');
        expect(view.round).toBe(GUESS.rounds - 1);
        expect(view.result).toBe(good >= 3 ? 'success' : 'failure');
        const [reaction, end, done] = steps.slice(-3);
        expect(reaction!.view.step).toBe('reaction');
        expect(end!.t - reaction!.t).toBe(STAGE_TIMES.reactionMs);
        expect(end!.view).toMatchObject({ step: 'end', word: good >= 3 ? 'yay' : 'aww', thought: null });
        // Won: the pet hops, even if the last round has just made it cry.
        expect(end!.view).toMatchObject({ reaction: good >= 3 ? 'happy' : null, reactionMs: 0 });
        if (good >= 3) lastReactions.add(reaction!.view.reaction);
        expect(done!.t - end!.t).toBe(STAGE_TIMES.endWordMs);
        seen.add(`${good} good`);
      }
    }
    expect([...lastReactions].sort()).toEqual(['happy', 'sad']);
    expect([...seen].sort()).toEqual(['0 good', '1 good', '2 good', '3 good', '4 good', '5 good']);
  });

  it('halving wins 74 to 84% of 2000 games', () => {
    let won = 0;
    for (let seed = 0; seed < 2000; seed++) {
      let play = startGuess(seed, 0);
      for (let t = PICK; t < 200_000; ) {
        const view = guessView(play, t);
        if (view.result) {
          if (view.result === 'success') won++;
          break;
        }
        if (view.step === 'pick') play = guessNumber(play, halve(view), t);
        else t += 500;
      }
    }
    expect(won / 2000).toBeGreaterThan(0.74);
    expect(won / 2000).toBeLessThan(0.84);
  });

  it('a guess during "?", "...", the hold or the reaction, or of a number gone, gives the same play', () => {
    const { play, steps } = run(4, lowest);
    const seen = new Set<string>();
    for (const s of steps) {
      const view = guessView(play, s.t);
      if (view.step === 'pick') continue;
      seen.add(view.step);
      for (let n = 1; n <= 10; n++) expect(guessNumber(play, n, s.t)).toBe(play);
    }
    expect([...seen].sort()).toEqual(['answer', 'done', 'end', 'found', 'reaction', 'think', 'word']);
    const first = guessNumber(startGuess(4, 0), 5, PICK);
    const left = guessView(first, PICK + 1000).numbers;
    for (let n = 0; n <= 11; n++) {
      const next = guessNumber(first, n, PICK + 1000);
      if (left.includes(n)) expect(next.guesses).toHaveLength(2);
      else expect(next).toBe(first);
    }
  });

  it('drawn once or every 100 ms, the same picture', () => {
    const { play, t } = run(5, halve);
    const late = guessView(structuredClone(play), t);
    for (let at = 0; at <= t; at += 100) guessView(play, at);
    expect(guessView(play, t)).toEqual(late);
    expect(guessView(play, PICK)).toEqual(guessView(startGuess(5, 0), PICK));
  });
});

describe('the keys', () => {
  const NEXT = PICK + GUESS.answerMs;
  /** A game where the first guess leaves the numbers above it, or below it. */
  const leaving = (guess: number, arrow: 'up' | 'down') => {
    for (let seed = 1; seed < 500; seed++) {
      const play = guessNumber(startGuess(seed, 0), guess, PICK);
      if (guessView(play, NEXT).thought === arrow) return play;
    }
    throw new Error('no such game');
  };

  it('1 to 9, and 0 for 10', () => {
    const play = startGuess(1, 0);
    for (let n = 1; n <= 10; n++) expect(key(play, String(n % 10), PICK).guesses).toEqual([{ n, at: PICK }]);
    expect(guessKey(play, '5', PICK - 1)).toBe(play);
    const high = leaving(5, 'up');
    expect(guessKey(high, '3', NEXT)).toBe(high);
    // From the Back button too.
    expect(key(key(play, 'ArrowUp', PICK), '0', PICK)).toMatchObject({ onBack: false, guesses: [{ n: 10, at: PICK }] });
  });

  it('the arrows skip what is gone, and the cursor moves to the nearest number left', () => {
    let play = leaving(3, 'up'); // 4 to 10 are left
    const press = (...keys: string[]) => {
      for (const k of keys) play = key(play, k, NEXT);
      return guessView(play, NEXT).cursor;
    };
    expect(guessView(play, NEXT).cursor).toBeNull();
    expect(press('ArrowRight')).toBe(4);
    expect(press('ArrowLeft')).toBe(4);
    expect(press('ArrowRight', 'ArrowRight')).toBe(6);
    expect(press('ArrowDown')).toBe(6);
    // Above 6 is 1, gone: the nearest of that row.
    expect(press('ArrowUp')).toBe(4);
    expect(press('ArrowDown')).toBe(9);
    expect(press('ArrowRight', 'ArrowRight')).toBe(10);
    // Its number goes: the nearest one left takes over, both ways.
    for (const [cursor, guess, arrow, nearest] of [
      [2, 6, 'up', 7],
      [9, 6, 'down', 5],
      [6, 6, 'up', 7],
    ] as const) {
      const moved = { ...leaving(guess, arrow), cursor };
      expect(guessView(moved, NEXT).cursor).toBe(nearest);
      expect(key(moved, 'Enter', NEXT).guesses[1]).toEqual({ n: nearest, at: NEXT });
    }
  });

  it('up from the top row left goes to Back, down comes back', () => {
    let play = leaving(5, 'up'); // 6 to 10: only the second row is left
    play = key(key(play, 'ArrowRight', NEXT), 'ArrowRight', NEXT);
    expect(guessView(play, NEXT).cursor).toBe(7);
    play = key(play, 'ArrowUp', NEXT);
    expect(guessView(play, NEXT)).toMatchObject({ backFocused: true, cursor: null });
    expect(guessKey(play, ' ', NEXT)).toBe('cancel');
    expect(guessView(key(play, 'ArrowDown', NEXT), NEXT)).toMatchObject({ backFocused: false, cursor: 7 });
    // A first Up too, and with both rows only from the first one.
    expect(guessKey(startGuess(1, 0), 'ArrowUp', PICK)).toMatchObject({ onBack: true });
    expect(guessKey({ ...startGuess(1, 0), cursor: 8 }, 'ArrowUp', PICK)).toMatchObject({ cursor: 3 });
    expect(guessKey({ ...startGuess(1, 0), cursor: 3 }, 'ArrowUp', PICK)).toMatchObject({ onBack: true });
  });

  it('while the pet thinks or answers, the keys do nothing', () => {
    const answering = { ...leaving(5, 'up'), cursor: 5 };
    for (const k of ['ArrowUp', 'ArrowRight', 'Enter', '7']) {
      expect(guessKey(answering, k, PICK + 500)).toBe(answering);
      const thinking = startGuess(1, 0);
      expect(guessKey(thinking, k, PICK - 500)).toBe(thinking);
    }
    expect(guessView(answering, PICK + 500).cursor).toBeNull();
    expect(guessKey(startGuess(1, 0), 'ArrowUp', 100)).toMatchObject({ onBack: true });
  });

  it("once the number is found, Up doesn't go to Back: an early Up then Enter can't cancel", () => {
    const first = leaving(5, 'up');
    const found = guessNumber(first, guessView(first, NEXT).secret!, NEXT);
    expect(guessView(found, NEXT + 500).step).toBe('found');
    expect(guessKey(found, 'ArrowUp', NEXT + 500)).toBe(found);
    expect(guessKey({ ...found, onBack: true }, 'Enter', NEXT + 500)).toBe('cancel');
    // The reaction lets it through, like the words.
    expect(guessKey(found, 'ArrowUp', NEXT + 1500)).toMatchObject({ onBack: true });
  });
});

import { describe, expect, it } from 'vitest';
import { MATH, STAGE_TIMES } from '../../src/ui/constants';
import { dealMath, mathKey, mathPick, mathView, startMath } from '../../src/ui/minigame/mentalMath';
import type { MathPlay, MathView, Sum } from '../../src/ui/minigame/mentalMath';

// Mental math (milestone 11, part 2): six sums, three cards each, four right answers to succeed.

const right = (sum: Sum) => sum.cards.indexOf(sum.answer);
const wrong = (sum: Sum) => (right(sum) + 1) % 3;
/** The first wait of a game. */
const PICK = STAGE_TIMES.wordMs + MATH.sumMs;
const ROUND = MATH.answerMs + STAGE_TIMES.reactionMs + MATH.sumMs;
/** A game played with these answers, each as soon as its cards show. */
const answered = (seed: number, answers: readonly boolean[]): MathPlay =>
  answers.reduce(
    (play, good, i) => {
      const sum = play.deal[i]!;
      return mathPick(play, good ? right(sum) : wrong(sum), PICK + i * ROUND);
    },
    startMath(seed, 0),
  );
const key = (play: MathPlay, k: string, t: number): MathPlay => {
  const next = mathKey(play, k, t);
  if (next === 'cancel') throw new Error('cancelled');
  return next;
};
const apply = ({ a, b, op }: Sum) => (op === '+' ? a + b : op === '-' ? a - b : a * b);

describe('the deal', () => {
  it('two additions, two subtractions, two multiplications, in random order, within 1-20 and 1-10', () => {
    const seen = { small: new Set<number>(), big: new Set<number>() };
    const orders = new Set<string>();
    const first = { '+': 0, '-': 0, '×': 0 };
    for (let seed = 0; seed < 1000; seed++) {
      const deal = dealMath(seed);
      const ops = deal.map((s) => s.op);
      expect([...ops].sort()).toEqual(['+', '+', '-', '-', '×', '×']);
      orders.add(ops.join(''));
      first[ops[0]!]++;
      for (const sum of deal) {
        expect(sum.answer).toBe(apply(sum));
        for (const n of [sum.a, sum.b]) (sum.op === '×' ? seen.small : seen.big).add(n);
      }
    }
    // 6! / (2! 2! 2!) orders, and any operation can come first.
    expect(orders.size).toBe(90);
    for (const n of Object.values(first)) expect(n / 1000).toBeGreaterThan(0.28);
    const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
    expect([...seen.small].sort((a, b) => a - b)).toEqual(upTo(10));
    expect([...seen.big].sort((a, b) => a - b)).toEqual(upTo(20));
    expect(dealMath(7)).toEqual(dealMath(7));
  });

  it('three different cards: the answer, one off by 1 to 3, one off by 5 to 10, on both sides and in every place', () => {
    const near = new Set<number>();
    const far = new Set<number>();
    const places = [0, 0, 0];
    for (let seed = 0; seed < 1000; seed++) {
      for (const sum of dealMath(seed)) {
        expect(new Set(sum.cards).size).toBe(3);
        places[right(sum)]!++;
        const off = sum.cards.map((c) => c - sum.answer).filter((d) => d !== 0);
        const [close, away] = off.sort((x, y) => Math.abs(x) - Math.abs(y));
        near.add(close!);
        far.add(away!);
      }
    }
    expect([...near].sort((a, b) => a - b)).toEqual([-3, -2, -1, 1, 2, 3]);
    expect([...far].sort((a, b) => a - b)).toEqual([-10, -9, -8, -7, -6, -5, 5, 6, 7, 8, 9, 10]);
    for (const n of places) {
      expect(n / 6000).toBeGreaterThan(0.31);
      expect(n / 6000).toBeLessThan(0.36);
    }
  });
});

describe('a round of mental math', () => {
  const play = startMath(1, 0);
  const [sum] = play.deal;

  it('the sum shows for 0.5 s before the cards', () => {
    expect(mathView(play, 0)).toMatchObject({ step: 'word', word: 'solve', sum: null, cardsShown: false });
    expect(mathView(play, 1999).step).toBe('word');
    expect(mathView(play, 2000)).toMatchObject({ step: 'sum', word: null, sum, cardsShown: false });
    expect(mathView(play, 2499).cardsShown).toBe(false);
    expect(mathView(play, 2500)).toMatchObject({ step: 'pick', sum, cardsShown: true, chosen: null });
    expect([2500, 2999, 3000, 3499, 3500].map((t) => mathView(play, t).lit)).toEqual([false, false, true, true, false]);
  });

  it('the chosen card and the right one are marked for 1 s, then the reaction', () => {
    const good = answered(1, [true]);
    const bad = answered(1, [false]);
    const marks = (chosen: number) =>
      sum!.cards.map((c, i) => (c === sum!.answer ? 'right' : i === chosen ? 'wrong' : null));
    expect(mathView(good, PICK)).toMatchObject({ step: 'answer', chosen: right(sum!), marks: marks(right(sum!)) });
    expect(mathView(bad, PICK)).toMatchObject({ step: 'answer', chosen: wrong(sum!), marks: marks(wrong(sum!)) });
    expect(mathView(good, PICK).marks.filter((m) => m !== null)).toEqual(['right']);
    expect([mathView(good, PICK).pips[0], mathView(bad, PICK).pips[0]]).toEqual(['good', 'bad']);
    expect(mathView(good, PICK + 999).step).toBe('answer');
    expect(mathView(good, PICK + 1000)).toMatchObject({ step: 'reaction', reaction: 'happy', reactionMs: 0 });
    expect(mathView(bad, PICK + 1000)).toMatchObject({ step: 'reaction', reaction: 'sad', chosen: wrong(sum!) });
    expect(mathView(bad, PICK + 3000)).toMatchObject({ step: 'sum', round: 1, sum: play.deal[1], chosen: null });
  });

  it('a pick at another step, or a second one, gives the same play', () => {
    const game = answered(1, [true, false, true, true, true, true]);
    const seen = new Set<string>();
    for (let t = 0; t <= PICK + 7 * ROUND; t += 250) {
      const { step } = mathView(game, t);
      seen.add(step);
      if (step !== 'pick') for (let card = 0; card < 3; card++) expect(mathPick(game, card, t)).toBe(game);
    }
    expect([...seen].sort()).toEqual(['answer', 'done', 'end', 'reaction', 'sum', 'word']);
    const once = mathPick(play, 0, PICK);
    expect(once.picks).toHaveLength(1);
    expect(mathPick(once, 1, PICK)).toBe(once);
    for (const card of [-1, 3]) expect(mathPick(play, card, PICK)).toBe(play);
  });
});

describe('the whole game', () => {
  const T = true;
  const F = false;
  const END = PICK + 5 * ROUND + MATH.answerMs + STAGE_TIMES.reactionMs;

  it('all 6 rounds are always played, even after 4 right or 3 wrong', () => {
    for (const answers of [
      [T, T, T, T, F, F],
      [F, F, F, T, T, T],
    ]) {
      for (let n = 3; n < 6; n++) {
        const play = answered(2, answers.slice(0, n));
        expect(mathView(play, PICK + n * ROUND)).toMatchObject({ step: 'pick', round: n, result: null });
      }
    }
  });

  it('won although the last answer was wrong: the pet has just cried, and hops from the first frame (5.6)', () => {
    const won = answered(3, [T, T, T, T, T, F]);
    expect(mathView(won, END - 1)).toMatchObject({ reaction: 'sad' });
    expect(mathView(won, END)).toMatchObject({ word: 'yay', reaction: 'happy', reactionMs: 0 });
    expect(mathView(won, END + 700)).toMatchObject({ word: 'yay', reaction: 'happy', reactionMs: 700 });
    expect(mathView(answered(3, [F, F, F, F, F, T]), END)).toMatchObject({ word: 'aww', reaction: null });
  });

  it('4 right answers succeed, 3 fail', () => {
    for (const [answers, result, word] of [
      [[T, F, T, F, T, T], 'success', 'yay'],
      [[T, F, T, F, T, F], 'failure', 'aww'],
      [[F, F, F, F, F, F], 'failure', 'aww'],
      [[T, T, T, T, T, T], 'success', 'yay'],
    ] as const) {
      const play = answered(3, answers);
      expect(mathView(play, END - 1)).toMatchObject({ step: 'reaction', result: null });
      expect(mathView(play, END)).toMatchObject({ step: 'end', result, word, sum: null, cardsShown: false });
      expect(mathView(play, END + STAGE_TIMES.endWordMs)).toMatchObject({ step: 'done', result, word: null });
      expect(mathView(play, END).pips).toEqual(answers.map((a) => (a ? 'good' : 'bad')));
    }
  });

  it('drawn once or every 100 ms, the same picture', () => {
    const play = answered(4, [T, F, T]);
    const t = PICK + 2 * ROUND + 1500;
    const late = mathView(structuredClone(play), t);
    for (let at = 0; at <= t; at += 100) mathView(play, at);
    expect(mathView(play, t)).toEqual(late);
    expect(mathView(play, PICK - 1)).toEqual(mathView(startMath(4, 0), PICK - 1));
  });
});

describe('the keys', () => {
  const play = startMath(1, 0);
  const cursor = (p: MathPlay): MathView['cursor'] => mathView(p, PICK).cursor;

  it('1, 2 and 3 do nothing; the arrows and Enter pick', () => {
    for (const k of ['0', '1', '2', '3', '9', 'a']) expect(mathKey(play, k, PICK)).toBe(play);
    expect(mathKey(play, 'Enter', PICK)).toBe(play);
    const middle = key(play, 'ArrowLeft', PICK);
    expect(cursor(middle)).toBe(1);
    const first = key(middle, 'ArrowLeft', PICK);
    expect(cursor(first)).toBe(0);
    expect(cursor(key(first, 'ArrowLeft', PICK))).toBe(2);
    expect(key(first, 'Enter', PICK).picks).toEqual([{ card: 0, at: PICK }]);
    expect(key(middle, ' ', PICK).picks).toEqual([{ card: 1, at: PICK }]);
    expect(mathKey(first, 'Enter', PICK - 1)).toBe(first);
    expect(mathView(first, PICK - 1).cursor).toBeNull();
  });

  it('up goes to Back at any step, down comes back to the card, Enter on Back cancels', () => {
    const back = key(key(play, 'ArrowRight', PICK), 'ArrowUp', PICK);
    expect(mathView(back, PICK)).toMatchObject({ backFocused: true, cursor: null });
    expect(mathKey(back, 'Enter', PICK)).toBe('cancel');
    expect(cursor(key(back, 'ArrowDown', PICK))).toBe(1);
    expect(mathView(key(play, 'ArrowUp', 100), 100).backFocused).toBe(true);
  });

  it('a tapped card takes the keyboard off the Back button', () => {
    const back = mathKey(startMath(1, 0), 'ArrowUp', PICK) as MathPlay;
    expect(mathPick(back, 0, PICK)).toMatchObject({ onBack: false, picks: [{ card: 0 }] });
  });
});

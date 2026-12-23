import { randomInt } from '../../sim';
import type { RngHolder } from '../../sim';
import { MATH, STAGE_BLINK_MS, STAGE_TIMES } from '../constants';
import type { GameResult } from './game';
import { cardRowKey } from './keyboard';
import type { KeyboardPlace } from './keyboard';
import type { Pip, StageFrame } from './stageScene';

// Mental math (milestone 11, part 2): six sums, each with three answers on cards. Four right answers succeed,
// and all six rounds are always played. Everything follows from the seed and the picks, on the real clock (`realNow`).

export type Op = (typeof MATH.ops)[number];

export interface Sum {
  a: number;
  b: number;
  op: Op;
  answer: number;
  /** The answer, one off by 1 to 3 and one off by 5 to 10, in random order. */
  cards: readonly [number, number, number];
}

const APPLY: Readonly<Record<Op, (a: number, b: number) => number>> = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '×': (a, b) => a * b,
};

/** These items in random order (another array). */
function shuffled<T>(h: RngHolder, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(h, 0, i);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** The game's six sums from its seed: two of each operation, in random order. Answers and cards may be negative. */
export function dealMath(seed: number): readonly Sum[] {
  const h: RngHolder = { rng: seed >>> 0 };
  /** A gap of this size, above or below. */
  const gap = ([min, max]: readonly [number, number]) => randomInt(h, min, max) * (randomInt(h, 0, 1) === 0 ? -1 : 1);
  return shuffled(h, MATH.ops).map((op) => {
    const max = op === '×' ? MATH.maxTimes : MATH.max;
    const a = randomInt(h, 1, max);
    const b = randomInt(h, 1, max);
    const answer = APPLY[op](a, b);
    const [left, middle, right] = shuffled(h, [answer, answer + gap(MATH.near), answer + gap(MATH.far)]);
    return { a, b, op, answer, cards: [left!, middle!, right!] };
  });
}

/** `cursor` is a card, from the left. */
export interface MathPlay extends KeyboardPlace {
  deal: readonly Sum[];
  /** Real ms the game started: the word "SOLVE!" shows first. */
  startedAt: number;
  /** The player's answers, one per round played, with the real ms of the tap. */
  picks: readonly { card: number; at: number }[];
}

export type MathStep = 'word' | 'sum' | 'pick' | 'answer' | 'reaction' | 'end' | 'done';

export interface MathView extends StageFrame {
  step: MathStep;
  /** The round being played, from 0. */
  round: number;
  /** The sum on the blackboard. */
  sum: Sum | null;
  cardsShown: boolean;
  /** The cards blink while they wait for a pick: lit on every other frame. */
  lit: boolean;
  chosen: number | null;
  /** After an answer: the right card, and the chosen one when it is wrong. */
  marks: readonly ('right' | 'wrong' | null)[];
  /** The keyboard's card, while they wait for a pick and the keyboard isn't on the Back button. */
  cursor: number | null;
  /** Once the game is over, from its end word on. */
  result: GameResult | null;
}

export function startMath(seed: number, realNow: number): MathPlay {
  return { deal: dealMath(seed), startedAt: realNow, picks: [] };
}

const isRight = (sum: Sum, card: number) => sum.cards[card] === sum.answer;

/** What to show at `realNow`. */
export function mathView(play: MathPlay, realNow: number): MathView {
  // An answer's disc shows at once.
  const pips = play.deal.map((sum, i): Pip => {
    const pick = play.picks[i];
    if (!pick || realNow < pick.at) return 'pending';
    return isRight(sum, pick.card) ? 'good' : 'bad';
  });
  const base: MathView = {
    step: 'word',
    round: 0,
    face: 'neutral',
    reaction: null,
    reactionMs: 0,
    waitMs: null,
    pips,
    word: null,
    backFocused: play.onBack === true,
    sum: null,
    cardsShown: false,
    lit: false,
    chosen: null,
    marks: [null, null, null],
    cursor: null,
    result: null,
  };
  let t = play.startedAt + STAGE_TIMES.wordMs;
  if (realNow < t) return { ...base, word: 'solve' };
  for (const [round, sum] of play.deal.entries()) {
    const shown: MathView = { ...base, round, sum };
    t += MATH.sumMs;
    if (realNow < t) return { ...shown, step: 'sum' };
    const pick = play.picks[round];
    if (!pick || realNow < pick.at) {
      const cursor = play.onBack ? null : (play.cursor ?? null);
      const waitMs = realNow - t;
      const lit = Math.floor(waitMs / STAGE_BLINK_MS) % 2 === 1;
      return { ...shown, step: 'pick', waitMs, cardsShown: true, lit, cursor };
    }
    const good = isRight(sum, pick.card);
    const marks = sum.cards.map((_, card) => (isRight(sum, card) ? 'right' : card === pick.card ? 'wrong' : null));
    const after: MathView = { ...shown, cardsShown: true, chosen: pick.card, marks };
    t = pick.at + MATH.answerMs;
    if (realNow < t) return { ...after, step: 'answer' };
    if (realNow < t + STAGE_TIMES.reactionMs) {
      return { ...after, step: 'reaction', reaction: good ? 'happy' : 'sad', reactionMs: realNow - t };
    }
    t += STAGE_TIMES.reactionMs;
  }
  const result = pips.filter((p) => p === 'good').length >= MATH.rightToSucceed ? 'success' : 'failure';
  const ending = realNow < t + STAGE_TIMES.endWordMs;
  const word = ending ? (result === 'success' ? 'yay' : 'aww') : null;
  return { ...base, step: ending ? 'end' : 'done', round: play.deal.length - 1, word, result };
}

/** An answer: only while the cards wait for one, else the same play. */
export function mathPick(play: MathPlay, card: number, realNow: number): MathPlay {
  const { step, sum } = mathView(play, realNow);
  if (step !== 'pick' || sum?.cards[card] === undefined) return play;
  return { ...play, onBack: false, picks: [...play.picks, { card, at: realNow }] };
}

/**
 * A key: the arrows and Enter or Space, as on the cards of rock paper scissors. The number keys do nothing: with
 * the cards 3, 12 and 7, pressing 3 for the answer "3" would pick 7.
 */
export function mathKey(play: MathPlay, key: string, realNow: number): MathPlay | 'cancel' {
  const next = cardRowKey(play, key, 3, mathView(play, realNow).step === 'pick');
  return next !== 'cancel' && 'pick' in next ? mathPick(play, next.pick, realNow) : next;
}

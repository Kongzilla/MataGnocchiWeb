import { randomInt } from '../../sim';
import type { RngHolder } from '../../sim';
import { GUESS, STAGE_BLINK_MS, STAGE_TIMES } from '../constants';
import type { GameResult } from './game';
import { backKey, isEnter } from './keyboard';
import type { KeyboardPlace } from './keyboard';
import type { Pip, StageFrame } from './stageScene';

// Number guessing (milestone 11, part 2): the pet thinks of a number from 1 to 10 and says higher or lower
// until the player finds it. A round succeeds in 3 guesses or fewer, the game in 3 rounds of 5, and
// all five are always played. Everything follows from the seed and the guesses: the view plays the game again
// from its start, on the real clock (`realNow`).

/** `cursor` is a number; when that one is gone, the nearest one left stands in for it. */
export interface GuessPlay extends KeyboardPlace {
  seed: number;
  /** Real ms the game started: the word "GUESS!" shows first. */
  startedAt: number;
  /** Every guess, in every round, with the real ms of the tap. */
  guesses: readonly { n: number; at: number }[];
}

export type GuessStep = 'word' | 'think' | 'pick' | 'answer' | 'found' | 'reaction' | 'end' | 'done';

export interface GuessView extends StageFrame {
  step: GuessStep;
  /** The round being played, from 0. */
  round: number;
  /** The numbers still on screen, in order. */
  numbers: readonly number[];
  /** What the pet's thought shows: "?" until the round's first guess, "..." while it thinks a wrong one over, then its answer, or the number once found. */
  thought: '?' | '...' | 'up' | 'down' | number | null;
  /** The pet's number, once drawn: for the debug panel, never on the stage before it is found. */
  secret: number | null;
  /** The number just guessed. */
  tapped: number | null;
  /** Guesses left to succeed in this round: 3 to 0. The last round's stay until the next one waits for a guess. */
  left: number;
  /** The used-up guesses blink red while the pet cries over a round that took too many: on every other frame. */
  dotsRed: boolean;
  /** The numbers blink while they wait for the player: lit on every other frame. */
  lit: boolean;
  /** The keyboard's number, while they wait and the keyboard isn't on the Back button. */
  cursor: number | null;
  /** Once the game is over, from its end word on. */
  result: GameResult | null;
}

export function startGuess(seed: number, realNow: number): GuessPlay {
  return { seed, startedAt: realNow, guesses: [] };
}

/** The result of these rounds (3 good of 5), or null before the last one. */
function resultOf(rounds: readonly Pip[]): GameResult | null {
  if (rounds.length < GUESS.rounds) return null;
  return rounds.filter((p) => p === 'good').length >= GUESS.roundsToSucceed ? 'success' : 'failure';
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** What to show at `realNow`. */
export function guessView(play: GuessPlay, realNow: number): GuessView {
  const h: RngHolder = { rng: play.seed >>> 0 };
  const rounds: Pip[] = [];
  let made = 0;
  // The numbers left are always in a row: each answer cuts one end off.
  let low = 1;
  let high: number = GUESS.numbers;
  let tries = 0;
  const show = (step: GuessStep, more: Partial<GuessView> = {}): GuessView => ({
    step,
    round: rounds.length,
    face: 'neutral',
    reaction: null,
    reactionMs: 0,
    waitMs: null,
    pips: Array.from({ length: GUESS.rounds }, (_, i) => rounds[i] ?? 'pending'),
    word: null,
    backFocused: play.onBack === true,
    numbers: Array.from({ length: high - low + 1 }, (_, i) => low + i),
    thought: null,
    secret: null,
    tapped: null,
    left: Math.max(0, GUESS.guesses - tries),
    dotsRed: false,
    lit: false,
    cursor: null,
    result: null,
    ...more,
  });

  let t = play.startedAt + STAGE_TIMES.wordMs;
  if (realNow < t) return show('word', { word: 'guess' });
  // The fifth round ends the game, and each guess rules a number out, so the loops always return.
  for (;;) {
    low = 1;
    high = GUESS.numbers;
    let secret: number | null = null;
    let thought: GuessView['thought'] = '?';
    if (realNow < t + GUESS.thinkMs) return show('think', { thought });
    t += GUESS.thinkMs;
    tries = 0;

    for (;;) {
      const guess = play.guesses[made];
      if (!guess || realNow < guess.at) {
        const cursor = play.onBack || play.cursor === undefined ? null : clamp(play.cursor, low, high);
        const waitMs = realNow - t;
        const lit = Math.floor(waitMs / STAGE_BLINK_MS) % 2 === 1;
        return show('pick', { waitMs, thought, secret, cursor, lit });
      }
      made++;
      tries++;
      t = guess.at;
      if (secret === null) {
        // Drawn now, among the nine other numbers: the first guess is never right.
        const drawn = randomInt(h, 1, GUESS.numbers - 1);
        secret = drawn >= guess.n ? drawn + 1 : drawn;
      }
      // The right number is found at once; the pet thinks a wrong one over.
      if (guess.n === secret) break;
      if (realNow < t + GUESS.answerMs) return show('answer', { thought: '...', secret, tapped: guess.n });
      t += GUESS.answerMs;
      thought = secret > guess.n ? 'up' : 'down';
      if (thought === 'up') low = guess.n + 1;
      else high = guess.n - 1;
    }

    // Found. The round's disc shows at once; `round` stays on it until the next one starts.
    const good = tries <= GUESS.guesses;
    rounds.push(good ? 'good' : 'bad');
    const found = { round: rounds.length - 1, thought: secret, secret, tapped: secret };
    if (realNow < t + GUESS.foundMs) return show('found', found);
    t += GUESS.foundMs;
    if (realNow < t + STAGE_TIMES.reactionMs) {
      const reactionMs = realNow - t;
      const dotsRed = !good && Math.floor(reactionMs / STAGE_BLINK_MS) % 2 === 0;
      return show('reaction', { ...found, dotsRed, reaction: good ? 'happy' : 'sad', reactionMs });
    }
    t += STAGE_TIMES.reactionMs;
    const result = resultOf(rounds);
    if (result) {
      const ending = realNow < t + STAGE_TIMES.endWordMs;
      const word = ending ? (result === 'success' ? 'yay' : 'aww') : null;
      return show(ending ? 'end' : 'done', { round: found.round, word, result });
    }
  }
}

/** A guess: only while the numbers wait for one, and among those left, else the same play. */
export function guessNumber(play: GuessPlay, n: number, realNow: number): GuessPlay {
  const { step, numbers } = guessView(play, realNow);
  if (step !== 'pick' || !numbers.includes(n)) return play;
  return { ...play, onBack: false, guesses: [...play.guesses, { n, at: realNow }] };
}

/** The numbers are in rows of five. */
export const ROW = GUESS.numbers / 2;
const rowOf = (n: number) => Math.floor((n - 1) / ROW);

/** The number an arrow leads to from `n`, among those left; up from the top row left gives `'back'`. */
function moved(n: number, key: string, numbers: readonly number[]): number | 'back' {
  const [low, high] = [numbers[0]!, numbers.at(-1)!];
  if (key === 'ArrowLeft') return clamp(n - 1, low, high);
  if (key === 'ArrowRight') return clamp(n + 1, low, high);
  // One row over, on the nearest number left there.
  const over = clamp(key === 'ArrowUp' ? n - ROW : n + ROW, low, high);
  if (rowOf(over) !== rowOf(n)) return over;
  return key === 'ArrowUp' ? 'back' : n;
}

/**
 * A key. While the numbers wait for a guess: 1 to 9, and 0 for 10, guess that number (from the Back button too);
 * a first arrow shows the keyboard on the lowest number left, the next ones move it over the numbers left, and
 * Enter or Space guesses the one under it. Up goes to the Back button from the top row left or before any other
 * arrow, and in the words and the reaction; while the pet thinks or answers, or its number shows, only a keyboard
 * already on Back answers, so an early arrow can't end up cancelling the game. Any other key gives the same play.
 */
export function guessKey(play: GuessPlay, key: string, realNow: number): GuessPlay | 'cancel' {
  const { step, numbers, cursor } = guessView(play, realNow);
  if ((step === 'think' || step === 'answer' || step === 'found') && !play.onBack) return play;
  const waiting = step === 'pick';
  const to = waiting && cursor !== null && key.startsWith('Arrow') ? moved(cursor, key, numbers) : null;
  if (typeof to === 'number') return to === play.cursor ? play : { ...play, cursor: to };
  const back = backKey(play, key, waiting ? numbers[0]! : null);
  if (back !== null) return back;
  if (!waiting) return play;
  const digit = key.length === 1 ? '1234567890'.indexOf(key) : -1;
  if (digit >= 0) return guessNumber(play, digit + 1, realNow);
  if (play.onBack) return play;
  if (isEnter(key)) return cursor === null ? play : guessNumber(play, cursor, realNow);
  return key.startsWith('Arrow') ? { ...play, cursor: numbers[0]! } : play;
}

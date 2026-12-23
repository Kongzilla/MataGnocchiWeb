import { randomInt } from '../../sim';
import type { RngHolder } from '../../sim';
import { RPS, STAGE_BLINK_MS, STAGE_TIMES } from '../constants';
import type { GameResult } from './game';
import { cardRowKey } from './keyboard';
import type { KeyboardPlace } from './keyboard';
import type { Pip, StageFrame } from './stageScene';

// Rock paper scissors (milestone 11): the board game of part 1. Three of the four faces are dealt to
// rock, paper and scissors, with no hint of which is which; before each round the pet shows the face
// of the sign it will play, twice. The player must lose 3 rounds of 6, and the game stops as soon as
// that is settled. Everything follows from the seed and the picks: the timeline is read from the real
// clock (`realNow`), like the other animations.

export const SIGNS = ['rock', 'paper', 'scissors'] as const;
export type Sign = (typeof SIGNS)[number];
export const RPS_FACES = ['depressed', 'happy', 'tired', 'wired'] as const;
export type RpsFace = (typeof RPS_FACES)[number];

export interface RpsDeal {
  /** The face the pet shows before playing each sign. */
  faces: Readonly<Record<Sign, RpsFace>>;
  /** The pet's sign in each round, each equally likely (decision 16). */
  petSigns: readonly Sign[];
}

/** The game's deal from its seed: the four faces shuffled (the first three go to rock, paper, scissors), then six signs. */
export function dealRps(seed: number): RpsDeal {
  const h: RngHolder = { rng: seed >>> 0 };
  const faces: RpsFace[] = [...RPS_FACES];
  for (let i = faces.length - 1; i > 0; i--) {
    const j = randomInt(h, 0, i);
    [faces[i], faces[j]] = [faces[j]!, faces[i]!];
  }
  const petSigns = Array.from({ length: RPS.rounds }, () => SIGNS[randomInt(h, 0, SIGNS.length - 1)]!);
  return { faces: { rock: faces[0]!, paper: faces[1]!, scissors: faces[2]! }, petSigns };
}

const BEATEN_BY: Readonly<Record<Sign, Sign>> = { rock: 'scissors', scissors: 'paper', paper: 'rock' };

/** True when `a` beats `b`: rock > scissors > paper > rock. */
export function beats(a: Sign, b: Sign): boolean {
  return BEATEN_BY[a] === b;
}

/** `cursor` is a card: 0 rock, 1 paper, 2 scissors. */
export interface RpsPlay extends KeyboardPlace {
  deal: RpsDeal;
  /** Real ms the game started: the word "LOSE!" shows first. */
  startedAt: number;
  /** The player's picks, one per round played, with the real ms of the tap. */
  picks: readonly { sign: Sign; at: number }[];
}

export function startRps(seed: number, realNow: number): RpsPlay {
  return { deal: dealRps(seed), startedAt: realNow, picks: [] };
}

export type RpsStep = 'word' | 'hint' | 'pick' | 'reveal' | 'reaction' | 'end' | 'done';

export interface RpsView extends StageFrame {
  step: RpsStep;
  /** The round being played, from 0. */
  round: number;
  face: RpsFace | 'neutral';
  cardsShown: boolean;
  /** The cards blink while they wait for a pick: lit on every other frame. */
  cardsLit: boolean;
  chosen: Sign | null;
  petCard: 'none' | 'back' | 'flip' | Sign;
  /** The keyboard cursor's card, while the cards wait for a pick and the keyboard isn't on the Back button. */
  cursor: number | null;
  /** Once the game is settled, from its end word on. */
  result: GameResult | null;
}

/** Settled after these picks (lose 3 of 6, stop as soon as it is settled), or null. A tie uses a round. */
export function rpsResult(deal: RpsDeal, picks: readonly { sign: Sign }[]): GameResult | null {
  const losses = picks.filter((p, i) => beats(deal.petSigns[i]!, p.sign)).length;
  if (losses >= RPS.lossesToSucceed) return 'success';
  if (losses + RPS.rounds - picks.length < RPS.lossesToSucceed) return 'failure';
  return null;
}

/** The neutral second, then the face twice, each followed by as long neutral. */
const HINT_MS = RPS.neutralMs + 2 * RPS.blinks * RPS.faceMs;
/** From the tap to the next round: the flip, the hold, the reaction. */
const AFTER_PICK_MS = RPS.flipMs + RPS.holdMs + STAGE_TIMES.reactionMs;

/** A round's pip shows once the pet's card has turned over. */
function pips(play: RpsPlay, realNow: number): Pip[] {
  return Array.from({ length: RPS.rounds }, (_, i) => {
    const pick = play.picks[i];
    if (!pick || realNow < pick.at + RPS.flipMs) return 'pending';
    return beats(play.deal.petSigns[i]!, pick.sign) ? 'good' : 'bad';
  });
}

/** What to show at `realNow`. */
export function rpsView(play: RpsPlay, realNow: number): RpsView {
  const base: RpsView = {
    step: 'word',
    round: 0,
    face: 'neutral',
    cardsShown: false,
    cardsLit: false,
    chosen: null,
    petCard: 'none',
    reaction: null,
    reactionMs: 0,
    pips: pips(play, realNow),
    cursor: null,
    backFocused: play.onBack === true,
    word: null,
    result: null,
  };
  let start = play.startedAt + STAGE_TIMES.wordMs;
  if (realNow < start) return { ...base, word: 'lose' };
  // Six rounds always settle the game, so the loop always returns.
  for (let round = 0; ; round++) {
    const pet = play.deal.petSigns[round]!;
    const pick = play.picks[round];
    if (!pick || realNow < pick.at) {
      const into = realNow - start;
      if (into < HINT_MS) {
        const slot = Math.floor((into - RPS.neutralMs) / RPS.faceMs);
        const face = into >= RPS.neutralMs && slot % 2 === 0 ? play.deal.faces[pet] : 'neutral';
        return { ...base, step: 'hint', round, face };
      }
      const lit = Math.floor((into - HINT_MS) / STAGE_BLINK_MS) % 2 === 1;
      const cursor = play.onBack ? null : (play.cursor ?? null);
      return { ...base, step: 'pick', round, cardsShown: true, cardsLit: lit, petCard: 'back', cursor };
    }
    const since = realNow - pick.at;
    const shown: RpsView = { ...base, round, cardsShown: true, chosen: pick.sign };
    if (since < RPS.flipMs) return { ...shown, step: 'reveal', petCard: 'flip' };
    if (since < RPS.flipMs + RPS.holdMs) return { ...shown, step: 'reveal', petCard: pet };
    if (since < AFTER_PICK_MS) {
      const reaction = beats(pet, pick.sign) ? 'happy' : 'sad';
      return { ...shown, step: 'reaction', petCard: pet, reaction, reactionMs: since - RPS.flipMs - RPS.holdMs };
    }
    const result = rpsResult(play.deal, play.picks.slice(0, round + 1));
    if (result) {
      const ending = since < AFTER_PICK_MS + STAGE_TIMES.endWordMs;
      const word = ending ? (result === 'success' ? 'yay' : 'aww') : null;
      return { ...base, round, step: ending ? 'end' : 'done', word, result };
    }
    start = pick.at + AFTER_PICK_MS;
  }
}

/** A pick: only during the pick step, else the same play. */
export function rpsPick(play: RpsPlay, sign: Sign, realNow: number): RpsPlay {
  if (rpsView(play, realNow).step !== 'pick') return play;
  return { ...play, picks: [...play.picks, { sign, at: realNow }] };
}

/**
 * A key (decision 14 and the reviews of 2026-12-23). Up puts the keyboard on the Back button and down brings it back
 * to the cards, at any step, like the button itself; Enter or Space on the Back button gives `'cancel'`. While the
 * cards wait for a pick: 1, 2 or 3 picks rock, paper or scissors (from the Back button too); left or right shows the
 * cursor on the middle card, then moves it; Enter or Space picks the card under it. Any other key, or a key at another
 * step, gives the same play.
 */
export function rpsKey(play: RpsPlay, key: string, realNow: number): RpsPlay | 'cancel' {
  const picking = rpsView(play, realNow).step === 'pick';
  const number = ['1', '2', '3'].indexOf(key);
  if (picking && number >= 0) return rpsPick({ ...play, onBack: false }, SIGNS[number]!, realNow);
  const next = cardRowKey(play, key, SIGNS.length, picking);
  return next !== 'cancel' && 'pick' in next ? rpsPick(play, SIGNS[next.pick]!, realNow) : next;
}

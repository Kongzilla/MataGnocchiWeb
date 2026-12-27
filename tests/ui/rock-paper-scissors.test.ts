import { describe, expect, it } from 'vitest';
import { RPS, STAGE_TIMES } from '../../src/ui/constants';
import {
  RPS_FACES,
  SIGNS,
  beats,
  dealRps,
  rpsKey,
  rpsPick,
  rpsResult,
  rpsView,
  startRps,
} from '../../src/ui/minigame/rockPaperScissors';
import type { RpsDeal, RpsPlay, RpsView, Sign } from '../../src/ui/minigame/rockPaperScissors';

// Rock paper scissors (milestone 11): the pet's face before each round tells its sign; the player
// must lose 3 rounds of 6.

/** The sign this one beats: picking it loses to `sign`. */
const loserTo = (sign: Sign): Sign => SIGNS.find((s) => beats(sign, s))!;
/** The sign that beats this one: picking it wins against `sign`. */
const winnerOver = (sign: Sign): Sign => SIGNS.find((s) => beats(s, sign))!;

const rocks: RpsDeal = {
  faces: { rock: 'happy', paper: 'tired', scissors: 'wired' },
  petSigns: ['rock', 'rock', 'rock', 'rock', 'rock', 'rock'],
};
const picks = (...signs: Sign[]) => signs.map((sign) => ({ sign }));

/** Plays a whole game on the timeline, picking as soon as the cards show; returns every view where the step changed. */
function playThrough(seed: number, choose: (view: RpsView, deal: RpsDeal, round: number) => Sign): [number, RpsView][] {
  let play = startRps(seed, 0);
  const changes: [number, RpsView][] = [];
  for (let t = 0; t < 120_000; t += 100) {
    const view = rpsView(play, t);
    if (changes.at(-1)?.[1].step !== view.step) changes.push([t, view]);
    if (view.step === 'done') break;
    if (view.step === 'pick') play = rpsPick(play, choose(view, play.deal, view.round), t);
  }
  return changes;
}

describe('the deal', () => {
  it('is the same for the same seed: three different faces and six signs', () => {
    expect(dealRps(42)).toEqual(dealRps(42));
    const deal = dealRps(42);
    expect(new Set(Object.values(deal.faces)).size).toBe(3);
    expect(deal.petSigns.length).toBe(6);
  });

  it('has no bias: every face for every sign, every sign in every round', () => {
    const facesBySign = new Map(SIGNS.map((s) => [s, new Set<string>()]));
    const signsByRound = Array.from({ length: 6 }, () => new Set<Sign>());
    for (let seed = 1; seed <= 3000; seed++) {
      const deal = dealRps(seed);
      for (const s of SIGNS) facesBySign.get(s)!.add(deal.faces[s]);
      deal.petSigns.forEach((s, i) => {
        signsByRound[i]!.add(s);
      });
    }
    for (const s of SIGNS) expect([...facesBySign.get(s)!].sort()).toEqual([...RPS_FACES].sort());
    for (const round of signsByRound) expect(round.size).toBe(3);
  });

  it('beats: rock beats scissors, scissors beat paper, paper beats rock', () => {
    const wins = SIGNS.flatMap((a) => SIGNS.filter((b) => beats(a, b)).map((b) => `${a}>${b}`));
    expect(wins.sort()).toEqual(['paper>rock', 'rock>scissors', 'scissors>paper']);
  });
});

describe('the timeline (decisions 4, 6a-6c)', () => {
  it('the word, then the neutral face, the face twice, then the blinking cards', () => {
    const play = startRps(7, 0);
    const face = play.deal.faces[play.deal.petSigns[0]!];
    const at = (t: number) => rpsView(play, t);
    expect(at(0)).toMatchObject({ step: 'word', word: 'lose', cardsShown: false });
    expect(at(2000)).toMatchObject({ step: 'hint', face: 'neutral', word: null, round: 0, cardsShown: false });
    expect(at(3000).face).toBe(face);
    expect(at(3500).face).toBe('neutral');
    expect(at(4000).face).toBe(face);
    expect(at(4500).face).toBe('neutral');
    expect(at(5000)).toMatchObject({ step: 'pick', cardsShown: true, petCard: 'back', face: 'neutral', chosen: null });
    expect([5000, 5500, 6000, 60_500].map((t) => at(t).cardsLit)).toEqual([false, true, false, true]);
  });

  it('a pick: only once the cards show, once a round; the flip, the hold, the reaction, the next round', () => {
    const play = startRps(7, 0);
    const pet = play.deal.petSigns[0]!;
    expect(rpsPick(play, 'rock', 4999)).toBe(play);
    const picked = rpsPick(play, 'rock', 5000);
    expect(picked.picks).toEqual([{ sign: 'rock', at: 5000 }]);
    expect(rpsPick(picked, 'paper', 5100)).toBe(picked);
    const at = (t: number) => rpsView(picked, t);
    expect(at(5000)).toMatchObject({ step: 'reveal', chosen: 'rock', petCard: 'flip', cardsLit: false });
    expect(at(5499).petCard).toBe('flip');
    expect(at(5500).petCard).toBe(pet);
    expect(at(6499)).toMatchObject({ step: 'reveal', reaction: null });
    expect(at(6500)).toMatchObject({ step: 'reaction', petCard: pet, reactionMs: 0 });
    expect(at(6500).reaction).toBe(beats(pet, 'rock') ? 'happy' : 'sad');
    expect(at(8499).reactionMs).toBe(1999);
    expect(at(8500)).toMatchObject({ step: 'hint', round: 1, chosen: null, petCard: 'none', reaction: null });
  });

  it('a tie is sad', () => {
    const play: RpsPlay = { deal: rocks, startedAt: 0, picks: [{ sign: 'rock', at: 5000 }] };
    expect(rpsView(play, 6500).reaction).toBe('sad');
  });

  it('the pips: green for a round lost, red for one won or tied, grey for the rest', () => {
    const play: RpsPlay = {
      deal: rocks,
      startedAt: 0,
      picks: [
        { sign: 'scissors', at: 5000 },
        { sign: 'paper', at: 11_500 },
      ],
    };
    expect(rpsView(play, 12_000).pips).toEqual(['good', 'bad', 'pending', 'pending', 'pending', 'pending']);
    expect(rpsView(play, 0).pips).toEqual(['pending', 'pending', 'pending', 'pending', 'pending', 'pending']);
  });
});

describe('the result: lose 3 of 6, all six rounds always played', () => {
  it('nothing is decided before the sixth round, even once three losses are made or out of reach', () => {
    expect(rpsResult(rocks, picks('scissors', 'scissors', 'scissors'))).toBeNull();
    expect(rpsResult(rocks, picks('scissors', 'scissors', 'scissors', 'scissors', 'scissors'))).toBeNull();
    expect(rpsResult(rocks, picks('paper', 'paper', 'paper', 'paper', 'paper'))).toBeNull();
  });

  it('three rounds lost or more succeed, two fail', () => {
    expect(rpsResult(rocks, picks('scissors', 'paper', 'scissors', 'paper', 'paper', 'scissors'))).toBe('success');
    expect(rpsResult(rocks, picks('scissors', 'scissors', 'scissors', 'scissors', 'scissors', 'scissors'))).toBe(
      'success',
    );
    expect(rpsResult(rocks, picks('scissors', 'paper', 'paper', 'paper', 'paper', 'scissors'))).toBe('failure');
  });

  it('a tie uses a round and is not a loss', () => {
    expect(rpsResult(rocks, picks('rock', 'rock', 'rock', 'rock', 'scissors', 'scissors'))).toBe('failure');
  });

  it('an attentive player always succeeds', () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const deal = dealRps(seed);
      const known = new Map<string, Sign>();
      const made: { sign: Sign }[] = [];
      let result = null;
      for (let i = 0; i < RPS.rounds && result === null; i++) {
        const pet = deal.petSigns[i]!;
        const seen = known.get(deal.faces[pet]);
        made.push({ sign: seen ? loserTo(seen) : 'rock' });
        known.set(deal.faces[pet], pet);
        result = rpsResult(deal, made);
      }
      expect(result, `seed ${seed}`).toBe('success');
    }
  });

  it('the end: six rounds, the word for 2 s after the last reaction, then done', () => {
    const lose = playThrough(3, (_v, deal, round) => loserTo(deal.petSigns[round]!));
    const win = playThrough(3, (_v, deal, round) => winnerOver(deal.petSigns[round]!));
    for (const [game, word, result] of [
      [lose, 'yay', 'success'],
      [win, 'aww', 'failure'],
    ] as const) {
      const steps = game.map(([, v]) => v.step);
      expect(steps.filter((s) => s === 'pick')).toHaveLength(6);
      expect(steps.slice(-3)).toEqual(['reaction', 'end', 'done']);
      const [endAt, end] = game.at(-2)!;
      expect(end).toMatchObject({ word, result, round: 5 });
      expect(game.at(-1)![0] - endAt).toBe(STAGE_TIMES.endWordMs);
      expect(game.at(-1)![1].result).toBe(result);
    }
  });
});

describe('the last word (5.6)', () => {
  it('won although the last round was not lost: the pet has just cried, and hops from the first frame', () => {
    const game = playThrough(3, (_v, deal, round) => (round < 5 ? loserTo : winnerOver)(deal.petSigns[round]!));
    const [reaction, end] = game.slice(-3).map(([, v]) => v);
    expect(reaction).toMatchObject({ step: 'reaction', reaction: 'sad' });
    expect(end).toMatchObject({ step: 'end', word: 'yay', reaction: 'happy', reactionMs: 0 });
  });

  it('a lost game: the pet stands still under AWW', () => {
    const game = playThrough(3, (_v, deal, round) => winnerOver(deal.petSigns[round]!));
    expect(game.at(-2)![1]).toMatchObject({ step: 'end', word: 'aww', reaction: null });
  });
});

describe('the keyboard (decision 14, the reviews of 2026-12-23)', () => {
  const play = startRps(7, 0);
  /** A key that doesn't cancel. */
  const press = (p: RpsPlay, key: string, realNow: number): RpsPlay => {
    const next = rpsKey(p, key, realNow);
    if (next === 'cancel') throw new Error(`${key} cancelled`);
    return next;
  };
  const pressed = (keys: string[], realNow = 5000) => keys.reduce((p, k) => press(p, k, realNow), play);

  it('1, 2 and 3 pick rock, paper and scissors', () => {
    SIGNS.forEach((sign, i) => {
      expect(press(play, String(i + 1), 5000).picks).toEqual([{ sign, at: 5000 }]);
    });
  });

  it('left and right show the cursor on the middle card, then move it, round the ends', () => {
    expect(rpsView(play, 5000).cursor).toBeNull();
    expect(rpsView(pressed(['ArrowLeft']), 5000).cursor).toBe(1);
    const at = (keys: string[]) => rpsView(pressed(keys), 5000).cursor;
    expect(at(['ArrowRight', 'ArrowRight'])).toBe(2);
    expect(at(['ArrowRight', 'ArrowRight', 'ArrowRight'])).toBe(0);
    expect(at(['ArrowLeft', 'ArrowLeft'])).toBe(0);
    expect(at(['ArrowLeft', 'ArrowLeft', 'ArrowLeft'])).toBe(2);
  });

  it('Enter and Space pick the card under the cursor, nothing without it', () => {
    expect(rpsKey(play, 'Enter', 5000)).toBe(play);
    const moved = pressed(['ArrowRight', 'ArrowRight']);
    expect(press(moved, 'Enter', 5100).picks).toEqual([{ sign: 'scissors', at: 5100 }]);
    expect(press(moved, ' ', 5100).picks).toEqual([{ sign: 'scissors', at: 5100 }]);
  });

  it('keys do nothing until the cards show; the cursor stays for the next round, hidden in between', () => {
    expect(rpsKey(play, 'ArrowRight', 4999)).toBe(play);
    expect(rpsKey(play, '1', 4999)).toBe(play);
    const picked = pressed(['ArrowRight', 'Enter']);
    expect(rpsView(picked, 6000).cursor).toBeNull();
    expect(rpsView(picked, 5000 + 3500 + 3000).cursor).toBe(1);
    expect(rpsKey(picked, 'x', 11_500)).toBe(picked);
  });

  it('up goes to the Back button and hides the card cursor; down comes back to the card it left', () => {
    expect(rpsView(play, 5000).backFocused).toBe(false);
    const up = pressed(['ArrowRight', 'ArrowRight', 'ArrowUp']);
    expect(rpsView(up, 5000)).toMatchObject({ backFocused: true, cursor: null });
    expect(rpsView(press(up, 'ArrowDown', 5000), 5000)).toMatchObject({ backFocused: false, cursor: 2 });
    // Never on a card yet: down shows the middle one.
    expect(rpsView(pressed(['ArrowUp', 'ArrowDown']), 5000)).toMatchObject({ backFocused: false, cursor: 1 });
  });

  it('left and right do nothing on the Back button', () => {
    const up = pressed(['ArrowUp']);
    expect(rpsKey(up, 'ArrowLeft', 5000)).toBe(up);
    expect(rpsKey(up, 'ArrowRight', 5000)).toBe(up);
  });

  it('Enter or Space on the Back button cancel, at any step, like the button itself', () => {
    expect(rpsKey(pressed(['ArrowUp']), 'Enter', 5000)).toBe('cancel');
    const early = press(play, 'ArrowUp', 1000);
    expect(rpsView(early, 1000).backFocused).toBe(true);
    expect(rpsView(early, 3000).backFocused).toBe(true);
    expect(rpsKey(early, ' ', 1000)).toBe('cancel');
    expect(rpsView(press(early, 'ArrowDown', 1000), 1000).backFocused).toBe(false);
  });

  it('1, 2 and 3 still pick from the Back button, and leave it', () => {
    const picked = press(pressed(['ArrowUp']), '2', 5000);
    expect(picked.picks).toEqual([{ sign: 'paper', at: 5000 }]);
    expect(rpsView(picked, 6000).backFocused).toBe(false);
  });

  it('a tapped card takes the keyboard off the Back button', () => {
    const back = rpsKey(startRps(1, 0), 'ArrowUp', 5000) as RpsPlay;
    expect(rpsPick(back, 'rock', 5000)).toMatchObject({ onBack: false, picks: [{ sign: 'rock' }] });
  });
});

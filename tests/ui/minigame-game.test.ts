import { describe, expect, it } from 'vitest';
import { BOARD_GAMES } from '../../src/sim';
import { STAGE_LAYOUT, STAGE_SIZE, STAGE_TIMES } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import { gameStarter, lastWord } from '../../src/ui/minigame/game';
import type { GameRules, StageGame } from '../../src/ui/minigame/game';
import { startGame } from '../../src/ui/minigame/games';
import { dealRps } from '../../src/ui/minigame/rockPaperScissors';
import type { StageLayout } from '../../src/ui/minigame/stage';
import { stageBack, stageFront } from '../../src/ui/minigame/stageScene';
import { WIDEST_PET, isPet, painted } from './stage';

// The interface every board game has (milestone 11, part 2): what the session and the controller rely on,
// whichever game runs.

const ORIENTATIONS: readonly Orientation[] = ['upright', 'sideways'];
const layoutOf = (orientation: Orientation): StageLayout => {
  const [width, height] = STAGE_SIZE[orientation];
  return { orientation, width, height, scale: 3 };
};
/** During the first word, then at the start of the first round, then well into it. */
const MOMENTS = [0, STAGE_TIMES.wordMs, 60_000];

describe('the last word (5.6)', () => {
  it('the pet is happy under YAY! and stands still under AWW; nothing is left after 2 s', () => {
    const over = { word: null, reaction: null, reactionMs: 0 };
    expect(lastWord('success', 0)).toEqual({ word: 'yay', reaction: 'happy', reactionMs: 0 });
    expect(lastWord('success', 1999)).toEqual({ word: 'yay', reaction: 'happy', reactionMs: 1999 });
    expect(lastWord('failure', 500)).toEqual({ word: 'aww', reaction: null, reactionMs: 0 });
    expect(lastWord('success', STAGE_TIMES.endWordMs)).toEqual(over);
    expect(lastWord('failure', STAGE_TIMES.endWordMs)).toEqual(over);
  });

  it('the hopping pet and its sparkles stay clear of the word, the Back button and the discs', () => {
    const pips = ['good', 'good', 'good', 'bad', 'bad', 'bad'] as const;
    for (const o of ORIENTATIONS)
      for (let ms = 0; ms < STAGE_TIMES.endWordMs; ms += 500) {
        const frame = { face: 'neutral', waitMs: null, pips, backFocused: false, ...lastWord('success', ms) } as const;
        const scene = { layout: layoutOf(o), pet: WIDEST_PET, realNow: ms };
        const pet = painted(stageBack(frame, scene).filter(isPet));
        const front = painted(stageFront(frame, scene));
        expect(pet.size).toBeGreaterThan(200);
        expect([...front].filter((at) => pet.has(at))).toEqual([]);
      }
  });
});

describe.each(BOARD_GAMES)('%s, as the controller sees it', (id) => {
  it('an input that does nothing gives the same game', () => {
    const game = startGame(id, 1, 0);
    for (const o of ORIENTATIONS)
      for (const t of MOMENTS) {
        expect(game.key('q', t)).toBe(game);
        expect(game.tap(layoutOf(o), 0, 60, t)).toBe(game);
        expect(game.isTarget(layoutOf(o), 0, 60, t)).toBe(false);
      }
  });

  it('a tap on the Back button cancels, at any step, in both orientations', () => {
    const game = startGame(id, 1, 0);
    for (const o of ORIENTATIONS) {
      const [x, y] = STAGE_LAYOUT[o].back;
      for (const t of MOMENTS) {
        expect(game.tap(layoutOf(o), x, y, t)).toBe('cancel');
        expect(game.isTarget(layoutOf(o), x, y, t)).toBe(true);
      }
    }
  });

  it('ignores a held pointer: a board game is played by taps', () => {
    const game = startGame(id, 1, 0);
    for (const o of ORIENTATIONS)
      for (const t of MOMENTS) {
        expect(game.hold(layoutOf(o), { kind: 'move', x: 60, y: 100 }, t)).toBe(game);
        expect(game.hold(layoutOf(o), { kind: 'up', x: -5, y: 250 }, t)).toBe(game);
        expect(game.hold(layoutOf(o), { kind: 'cancel' }, t)).toBe(game);
      }
  });

  it('is not over before its first round is played', () => {
    const game = startGame(id, 1, 0);
    for (const t of MOMENTS) expect(game.over(t)).toBeNull();
  });
});

it('each game has its own rules: what shows once it waits for the player', () => {
  const layout = layoutOf('upright');
  const own = { rockPaperScissors: 'card.back', ticTacToe: 'board', numberGuessing: 'tile', mentalMath: 'board' };
  for (const id of BOARD_GAMES) {
    const shown = startGame(id, 1, 0).commands({ layout, pet: WIDEST_PET, realNow: 10_000 });
    const names = new Set(shown.map((c) => c.sprite.name));
    expect(names).toContain(`${id === 'rockPaperScissors' ? 'boardGames' : id}.${own[id]}`);
  }
});

it('a game with rules for it follows a held pointer', () => {
  const rules: GameRules<string> = {
    start: () => '',
    over: () => null,
    key: (play) => play,
    tap: (play, _layout, x, y) => `${play} down ${x},${y}`,
    hold: (play, _layout, e) => (e.kind === 'cancel' ? `${play} cancel` : `${play} ${e.kind} ${e.x},${e.y}`),
    isTarget: () => false,
    commands: () => [],
    solution: (play) => play,
  };
  const layout = layoutOf('upright');
  const down = gameStarter(rules)(1, 0).tap(layout, 1, 2, 0) as StageGame;
  const held = down.hold(layout, { kind: 'move', x: 3, y: 4 }, 10).hold(layout, { kind: 'up', x: -5, y: 250 }, 20);
  expect(held.solution(30)).toBe(' down 1,2 move 3,4 up -5,250');
  expect(down.hold(layout, { kind: 'cancel' }, 10).solution(30)).toBe(' down 1,2 cancel');
});

describe('the solution, for the debug panel', () => {
  it("rock paper scissors names each sign's face", () => {
    const { faces } = dealRps(7);
    expect(startGame('rockPaperScissors', 7, 0).solution(0)).toBe(
      `rock: ${faces.rock}, paper: ${faces.paper}, scissors: ${faces.scissors}`,
    );
  });
});

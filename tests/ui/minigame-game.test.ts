import { describe, expect, it } from 'vitest';
import { BOARD_GAMES } from '../../src/sim';
import { STAGE_LAYOUT, STAGE_SIZE, STAGE_TIMES } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import { startGame } from '../../src/ui/minigame/games';
import { dealRps } from '../../src/ui/minigame/rockPaperScissors';
import type { StageLayout } from '../../src/ui/minigame/stage';
import { WIDEST_PET } from './stage';

// The interface every board game has (milestone 11, part 2): what the session and the controller rely on,
// whichever game runs.

const ORIENTATIONS: readonly Orientation[] = ['upright', 'sideways'];
const layoutOf = (orientation: Orientation): StageLayout => {
  const [width, height] = STAGE_SIZE[orientation];
  return { orientation, width, height, scale: 3 };
};
/** During the first word, then at the start of the first round, then well into it. */
const MOMENTS = [0, STAGE_TIMES.wordMs, 60_000];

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

describe('the solution, for the debug panel', () => {
  it("rock paper scissors names each sign's face", () => {
    const { faces } = dealRps(7);
    expect(startGame('rockPaperScissors', 7, 0).solution(0)).toBe(
      `rock: ${faces.rock}, paper: ${faces.paper}, scissors: ${faces.scissors}`,
    );
  });
});

import type { Recolor } from '../../render/palette';
import { GUESS, GUESS_LAYOUT } from '../constants';
import type { ScreenCommand } from '../scene';
import { TEXT_HEIGHT, textCommands } from './digits';
import type { GameRules, StageDraw } from './game';
import { ROW, guessKey, guessNumber, guessView, startGuess } from './numberGuessing';
import type { GuessPlay, GuessView } from './numberGuessing';
import { LIT, hitsBack, inBox, placer, stageBack, stageFront, stageSprite } from './stageScene';
import type { StageLayout } from './stage';

// The number guessing stage (milestone 11, part 2): the pet's thought and the number tiles, between the room
// and the discs every game shares.

export interface GuessSceneInput extends StageDraw {
  view: GuessView;
}

const TILE = { width: 20, height: 30 } as const;
const ALL = Array.from({ length: GUESS.numbers }, (_, i) => i + 1);
/** The tapped tile and the keyboard's, then the pet's number once found. */
const CHOSEN: Recolor = { w: 'y' };
const FOUND: Recolor = { w: 'l' };
/** The bubble (28×24 at the layout's `thought`); its sprite starts 4 px further left, with the small bubble. */
const THOUGHT = { width: 28, height: 24, tail: 4 } as const;
/** The dots of the guesses left, from the bubble's corner. */
const DOTS = { x: 3, y: 27, step: 8 } as const;
const USED: Recolor = { y: 'g' };
const USED_UP: Recolor = { y: 'r' };

/** The thoughts that are pictures; the others are written. */
const PICTURES: Readonly<Record<string | number, string | undefined>> = { '...': 'thinking', up: 'up', down: 'down' };

/** The top left of a number's tile. The numbers that go leave their place empty. */
function tileAt(layout: StageLayout, n: number): readonly [number, number] {
  const { tiles, step, rowStep } = GUESS_LAYOUT[layout.orientation];
  return [tiles[0] + ((n - 1) % ROW) * step, tiles[1] + Math.floor((n - 1) / ROW) * rowStep];
}

/** Everything on the stage, back to front: the room and the pet, its thought, the tiles, then the front. */
export function guessSceneCommands({ view, ...draw }: GuessSceneInput): ScreenCommand[] {
  const { layout, assets } = draw;
  const at = placer(assets);
  const out = stageBack(view, draw);

  // The words have the stage to themselves, like in rock paper scissors.
  if (areTilesShown(view)) {
    const [x, y] = GUESS_LAYOUT[layout.orientation].thought;
    out.push(at('numberGuessing.thought', x - THOUGHT.tail, y));
    const picture = view.thought === null ? undefined : PICTURES[view.thought];
    if (picture) {
      const id = `numberGuessing.${picture}`;
      const { width, height } = stageSprite(id, assets);
      out.push(at(id, x + (THOUGHT.width - width) / 2, y + (THOUGHT.height - height) / 2));
    } else if (view.thought !== null) {
      const top = y + (THOUGHT.height - TEXT_HEIGHT) / 2;
      out.push(...textCommands(String(view.thought), x + THOUGHT.width / 2, top, 'k', assets));
    }
    for (let i = 0; i < GUESS.guesses; i++) {
      out.push(
        at(
          'numberGuessing.dot',
          x + DOTS.x + i * DOTS.step,
          y + DOTS.y,
          i < view.left ? null : view.dotsRed ? USED_UP : USED,
        ),
      );
    }

    for (const n of view.numbers) {
      const [tx, ty] = tileAt(layout, n);
      const face = view.thought === n ? FOUND : view.tapped === n || view.cursor === n ? CHOSEN : null;
      out.push(at('numberGuessing.tile', tx, ty, face || view.lit ? { ...face, ...(view.lit ? LIT : {}) } : null));
      // "10" with its narrow 0, to fit.
      const label = n < 10 ? String(n) : String(n).replaceAll('0', 'o');
      out.push(...textCommands(label, tx + TILE.width / 2, ty + (TILE.height - TEXT_HEIGHT) / 2, 'k', assets));
    }
  }

  out.push(...stageFront(view, draw));
  return out;
}

/** The words have the stage to themselves. */
const areTilesShown = ({ step }: GuessView) => step !== 'word' && step !== 'end' && step !== 'done';

/**
 * What a tap at stage pixel (x, y) hits: a number while they wait for a guess, the Back button, or nothing. In a tiny
 * window the Back button's target reaches the tiles: a tap on one never cancels, nor on the place of one that is gone.
 */
export function guessHit(view: GuessView, layout: StageLayout, x: number, y: number): number | 'cancel' | null {
  if (areTilesShown(view)) {
    const n = ALL.find((n) => inBox(x, y, tileAt(layout, n), TILE.width, TILE.height));
    if (n !== undefined) return view.step === 'pick' && view.numbers.includes(n) ? n : null;
  }
  return hitsBack(layout, x, y) ? 'cancel' : null;
}

export const GUESS_RULES: GameRules<GuessPlay> = {
  start: startGuess,
  over: (play, realNow) => {
    const { step, result } = guessView(play, realNow);
    return step === 'done' ? result : null;
  },
  key: guessKey,
  tap: (play, layout, x, y, realNow) => {
    const hit = guessHit(guessView(play, realNow), layout, x, y);
    return typeof hit === 'number' ? guessNumber(play, hit, realNow) : (hit ?? play);
  },
  isTarget: (play, layout, x, y, realNow) => guessHit(guessView(play, realNow), layout, x, y) !== null,
  commands: (play, draw) => guessSceneCommands({ ...draw, view: guessView(play, draw.realNow) }),
  solution: (play, realNow) => {
    const { secret } = guessView(play, realNow);
    return secret === null ? 'drawn at the first guess' : String(secret);
  },
};

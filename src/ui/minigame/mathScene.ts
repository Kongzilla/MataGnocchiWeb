import type { PaletteKey } from '../../render/palette';
import { MATH_LAYOUT } from '../constants';
import type { ScreenCommand } from '../scene';
import { TEXT_HEIGHT, textCommands } from './digits';
import type { GameRules, StageDraw } from './game';
import { mathKey, mathPick, mathView, startMath } from './mentalMath';
import type { MathPlay, MathView, Sum } from './mentalMath';
import { LIT, hitsBack, inBox, placer, stageBack, stageFront, stageSprite } from './stageScene';
import type { StageLayout } from './stage';

// The mental math stage (milestone 11, part 2): the blackboard and the three answers, between the room and the
// discs every game shares.

export interface MathSceneInput extends StageDraw {
  view: MathView;
}

const BOARD = { width: 104, height: 30 } as const;
const CARD = { width: 36, height: 34 } as const;
/** An answered card's outline and number. */
const MARK_INK: Readonly<Record<'right' | 'wrong', PaletteKey>> = { right: 'l', wrong: 'r' };
/** Between the keyboard cursor and its card. */
const CURSOR_GAP = 1;

const written = ({ a, b, op }: Sum) => `${a} ${op} ${b} =`;

/** Everything on the stage, back to front: the room and the pet, the blackboard, the cards, then the front. */
export function mathSceneCommands({ view, ...draw }: MathSceneInput): ScreenCommand[] {
  const { assets } = draw;
  const { board, cards, raise } = MATH_LAYOUT[draw.layout.orientation];
  const at = placer(assets);
  const out = stageBack(view, draw);
  /** A text in the middle of a box. */
  const centred = (text: string, x: number, y: number, box: { width: number; height: number }, ink: PaletteKey) =>
    textCommands(text, x + box.width / 2, y + (box.height - TEXT_HEIGHT) / 2, ink, assets);

  if (view.sum) {
    out.push(at('mentalMath.board', ...board), ...centred(written(view.sum), ...board, BOARD, 'w'));
    if (view.cardsShown) {
      for (const [i, n] of view.sum.cards.entries()) {
        const [x, top] = cards[i]!;
        const y = view.chosen === i ? top - raise : top;
        const mark = view.marks[i];
        const ink = mark ? MARK_INK[mark] : 'k';
        out.push(
          mark ? at('mentalMath.card.marked', x, y, { k: ink }) : at('mentalMath.card', x, y, view.lit ? LIT : null),
        );
        out.push(...centred(String(n), x, y, CARD, ink));
      }
    }
  }
  if (view.cursor !== null) {
    const [x, y] = cards[view.cursor]!;
    const cursor = stageSprite('boardGames.cursor', assets);
    out.push(at(cursor.name, x + Math.floor((CARD.width - cursor.width) / 2), y - cursor.height - CURSOR_GAP));
  }

  out.push(...stageFront(view, draw));
  return out;
}

/** What a tap at stage pixel (x, y) hits: a card while they wait for a pick, the Back button, or nothing. */
export function mathHit(view: MathView, layout: StageLayout, x: number, y: number): number | 'cancel' | null {
  if (view.step === 'pick') {
    const card = MATH_LAYOUT[layout.orientation].cards.findIndex((at) => inBox(x, y, at, CARD.width, CARD.height));
    if (card >= 0) return card;
  }
  return hitsBack(layout, x, y) ? 'cancel' : null;
}

export const MATH_RULES: GameRules<MathPlay> = {
  start: startMath,
  over: (play, realNow) => {
    const { step, result } = mathView(play, realNow);
    return step === 'done' ? result : null;
  },
  key: mathKey,
  tap: (play, layout, x, y, realNow) => {
    const hit = mathHit(mathView(play, realNow), layout, x, y);
    return typeof hit === 'number' ? mathPick(play, hit, realNow) : (hit ?? play);
  },
  isTarget: (play, layout, x, y, realNow) => mathHit(mathView(play, realNow), layout, x, y) !== null,
  commands: (play, draw) => mathSceneCommands({ ...draw, view: mathView(play, draw.realNow) }),
  solution: (play, realNow) => {
    const { sum } = mathView(play, realNow);
    return sum ? `${written(sum)} ${sum.answer}` : '';
  },
};

import { RPS_LAYOUT } from '../constants';
import type { ScreenCommand } from '../scene';
import type { GameRules, StageDraw } from './game';
import { SIGNS, rpsKey, rpsPick, rpsView, startRps } from './rockPaperScissors';
import type { RpsPlay, RpsView, Sign } from './rockPaperScissors';
import { LIT, hitsBack, inBox, placer, stageBack, stageFront, stageSprite } from './stageScene';
import type { StageLayout } from './stage';

// The rock paper scissors stage (milestone 11, decisions 1b-10): the cards, between the room and the discs
// that every game shares.

export interface RpsSceneInput extends StageDraw {
  view: RpsView;
}

const CARD = { width: 30, height: 40 } as const;
/** Between the keyboard cursor and its card. */
const CURSOR_GAP = 1;

/** Everything on the stage, back to front: the room and the pet, the cards, the pet's card, then the front. */
export function rpsSceneCommands({ view, ...draw }: RpsSceneInput): ScreenCommand[] {
  const place = RPS_LAYOUT[draw.layout.orientation];
  const at = placer(draw.assets);
  const out = stageBack(view, draw);

  // The three cards, the chosen one raised, then the pet's.
  if (view.cardsShown) {
    SIGNS.forEach((sign, i) => {
      const [x, y] = place.cards[i]!;
      const raised = view.chosen === sign ? place.raise : 0;
      out.push(at(`boardGames.card.${sign}`, x, y - raised, view.cardsLit ? LIT : null));
    });
  }
  // The keyboard cursor, centred above its card.
  if (view.cursor !== null) {
    const [x, y] = place.cards[view.cursor]!;
    const cursor = stageSprite('boardGames.cursor', draw.assets);
    out.push(at(cursor.name, x + (CARD.width - cursor.width) / 2, y - cursor.height - CURSOR_GAP));
  }
  if (view.petCard !== 'none') out.push(at(`boardGames.card.${view.petCard}`, place.petCard[0], place.petCard[1]));

  out.push(...stageFront(view, draw));
  return out;
}

/** What a tap at stage pixel (x, y) hits: the Back button, a card while they wait for a pick, or nothing. */
export function rpsHit(view: RpsView, layout: StageLayout, x: number, y: number): Sign | 'cancel' | null {
  if (hitsBack(layout, x, y)) return 'cancel';
  if (view.step !== 'pick') return null;
  const i = RPS_LAYOUT[layout.orientation].cards.findIndex((card) => inBox(x, y, card, CARD.width, CARD.height));
  return i < 0 ? null : SIGNS[i]!;
}

export const RPS_RULES: GameRules<RpsPlay> = {
  start: startRps,
  over: (play, realNow) => {
    const { step, result } = rpsView(play, realNow);
    return step === 'done' ? result : null;
  },
  key: rpsKey,
  tap: (play, layout, x, y, realNow) => {
    const hit = rpsHit(rpsView(play, realNow), layout, x, y);
    return hit === null || hit === 'cancel' ? (hit ?? play) : rpsPick(play, hit, realNow);
  },
  isTarget: (play, layout, x, y, realNow) => rpsHit(rpsView(play, realNow), layout, x, y) !== null,
  commands: (play, draw) => rpsSceneCommands({ ...draw, view: rpsView(play, draw.realNow) }),
  solution: ({ deal }) => SIGNS.map((sign) => `${sign}: ${deal.faces[sign]}`).join(', '),
};

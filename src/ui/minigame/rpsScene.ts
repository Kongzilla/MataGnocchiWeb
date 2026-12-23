import { poseFrameAt } from '../../render/animation';
import { gameFaceAppearance } from '../../render/appearance';
import type { Appearance } from '../../render/appearance';
import { composeAppearance } from '../../render/compose';
import { STAGE_SCENE } from '../../render/constants';
import type { Recolor } from '../../render/palette';
import type { Sprite } from '../../render/sprite';
import { RPS_LAYOUT, STAGE_CANCEL_TARGET_CSS, STAGE_FLOOR_ABOVE_FEET } from '../constants';
import { GAME_ASSETS } from '../scene';
import type { SceneAssets, ScreenCommand } from '../scene';
import { SIGNS } from './rockPaperScissors';
import type { RpsView, Sign } from './rockPaperScissors';
import { NOTHING_AROUND } from './stage';
import type { Sides, StageLayout } from './stage';

// The rock paper scissors stage (milestone 11, decisions 1b-10), as a list of sprites to draw in stage
// pixels, back to front. Pure: the DOM draws the list, the tests read it.

export interface RpsSceneInput {
  view: RpsView;
  layout: StageLayout;
  /** How far the wall and the floor go on around the stage, in stage pixels (none by default). */
  around?: Sides;
  /** The pet as it looks outside the game: the stage shows only the game's face on it. */
  pet: Appearance;
  /** Real elapsed time: the pet's poses. */
  realNow: number;
  assets?: SceneAssets;
}

/** The lit cards' outline turns gold (decision 6b). */
const LIT: Recolor = { k: 't' };
/** The Back button under the keyboard turns yellow, like the keyboard cursor. */
const FOCUSED: Recolor = { w: 'y', g: 't' };
const CARD = { width: 30, height: 40 } as const;
/** Between the keyboard cursor and its card. */
const CURSOR_GAP = 1;
/** The Back button's sprite (`boardGames.button.back`). */
const BACK = { width: 45, height: 13 } as const;

/** Everything on the stage, back to front: wall, floor, room props, pet (its face or reaction pose), cards, pet's card, pips, word, Back button. */
export function rpsSceneCommands(input: RpsSceneInput): ScreenCommand[] {
  const { view, layout, around = NOTHING_AROUND, pet, realNow, assets = GAME_ASSETS } = input;
  const sprite = (id: string): Sprite => {
    const s = assets.library.get(id);
    if (!s) throw new Error(`Missing sprite ${id}`);
    return s;
  };
  const at = (id: string, x: number, y: number, recolor: Recolor | null = null): ScreenCommand => ({
    sprite: sprite(id),
    x,
    y,
    recolor,
  });
  const place = RPS_LAYOUT[layout.orientation];
  const { tile, floor, edge, props } = STAGE_SCENE;
  const out: ScreenCommand[] = [];

  // The wall and the floor, tiled from the stage's top left, whatever goes on around it; the canvas clips
  // what hangs off.
  const tiles = (id: string, top: number, once = false) => {
    const s = sprite(id);
    const left = 0 - Math.ceil(around.left / s.width) * s.width;
    for (let y = top; y < layout.height + around.bottom; y += s.height) {
      for (let x = left; x < layout.width + around.right; x += s.width) out.push(at(id, x, y));
      if (once) break;
    }
  };
  const floorTop = place.pet[1] - STAGE_FLOOR_ABOVE_FEET;
  const wallTile = sprite(tile).height;
  tiles(tile, 0 - Math.ceil(around.top / wallTile) * wallTile);
  tiles(floor, floorTop);
  tiles(edge, floorTop, true);
  for (const prop of props) {
    const s = sprite(prop.id);
    out.push(at(prop.id, place.pet[0] + prop.at[0] - s.origin[0], place.pet[1] + prop.at[1] - s.origin[1]));
  }

  // The pet: the round's face on its standing pose, or its reaction, which has its own face.
  const reacting = view.step === 'reaction' && view.reaction !== null;
  const anim = assets.animations.get(reacting ? `pose.boardGames.${view.reaction}` : 'pose.boardGames.stand');
  if (!anim) throw new Error('Missing board games pose');
  const frame = poseFrameAt(anim, realNow - view.reactionMs, realNow);
  const look = gameFaceAppearance(pet, reacting ? null : view.face);
  for (const { layer, ...c } of composeAppearance(look, frame, assets.library, place.pet)) out.push(c);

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
    const cursor = sprite('boardGames.cursor');
    out.push(at(cursor.name, x + (CARD.width - cursor.width) / 2, y - cursor.height - CURSOR_GAP));
  }
  if (view.petCard !== 'none') out.push(at(`boardGames.card.${view.petCard}`, place.petCard[0], place.petCard[1]));

  view.pips.forEach((pip, i) => {
    out.push(at(`boardGames.pip.${pip}`, place.pips[0] + i * place.pipStep, place.pips[1]));
  });
  if (view.word) {
    const id = `boardGames.word.${view.word}`;
    out.push(at(id, place.word[0] - Math.floor(sprite(id).width / 2), place.word[1]));
  }
  out.push(at('boardGames.button.back', place.back[0], place.back[1], view.backFocused ? FOCUSED : null));
  return out;
}

/**
 * What a tap at stage pixel (x, y) hits: the Back button (all of it, out to the top-right corner, and at least
 * a 48 css px box there), a card while they wait for a pick, or nothing.
 */
export function rpsHit(view: RpsView, layout: StageLayout, x: number, y: number): Sign | 'cancel' | null {
  const place = RPS_LAYOUT[layout.orientation];
  const target = Math.ceil(STAGE_CANCEL_TARGET_CSS / layout.scale - 1e-9);
  const onButton = x >= place.back[0] && y < place.back[1] + BACK.height;
  if (onButton || (x >= layout.width - target && y < target)) return 'cancel';
  if (view.step !== 'pick') return null;
  const i = place.cards.findIndex(([cx, cy]) => x >= cx && x < cx + CARD.width && y >= cy && y < cy + CARD.height);
  return i < 0 ? null : SIGNS[i]!;
}

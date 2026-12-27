import { poseFrameAt } from '../../render/animation';
import { gameFaceAppearance } from '../../render/appearance';
import type { GameFace } from '../../render/appearance';
import { composeAppearance } from '../../render/compose';
import { STAGE_SCENE } from '../../render/constants';
import type { Recolor } from '../../render/palette';
import type { Sprite } from '../../render/sprite';
import { STAGE_CANCEL_TARGET_CSS, STAGE_FLOOR_ABOVE_FEET, STAGE_LAYOUT } from '../constants';
import { GAME_ASSETS } from '../scene';
import type { SceneAssets, ScreenCommand } from '../scene';
import type { StageDraw } from './game';
import { NOTHING_AROUND } from './stage';
import type { StageLayout } from './stage';

// What the stage of every board game shares (milestone 11), as lists of sprites in stage pixels, back to
// front: the room and the pet behind, the discs, the word and the Back button in front. A game draws its own
// things between the two. Pure: the DOM draws the list, the tests read it.

/** A round's disc: not played, a success for the player, or not. */
export type Pip = 'pending' | 'good' | 'bad';
export type StageWord = 'lose' | 'guess' | 'solve' | 'yay' | 'aww';

/** What every game's view tells the shared stage. */
export interface StageFrame {
  face: GameFace;
  /** The pet's reaction to the round, or to the game it lost for the player ("YAY!"), with its own face, or null. */
  reaction: 'happy' | 'sad' | null;
  /** ms since the reaction started, for its pose. */
  reactionMs: number;
  /** ms since the game started waiting for the player's choice: the pet idles meanwhile. Null when it isn't waiting. */
  waitMs: number | null;
  pips: readonly Pip[];
  word: StageWord | null;
  /** The keyboard is on the Back button, at any step. */
  backFocused: boolean;
}

/** What waits for the player blinks: its outline turns gold (decision 6b). */
export const LIT: Recolor = { k: 't' };
/** The Back button under the keyboard turns yellow, like the keyboard cursor. */
export const FOCUSED: Recolor = { w: 'y', g: 't' };
/** The Back button's sprite (`boardGames.button.back`). */
const BACK = { width: 45, height: 13 } as const;

export function stageSprite(id: string, assets: SceneAssets = GAME_ASSETS): Sprite {
  const s = assets.library.get(id);
  if (!s) throw new Error(`Missing sprite ${id}`);
  return s;
}

/** Puts a sprite's top left corner at a stage pixel. */
export function placer(assets?: SceneAssets) {
  return (id: string, x: number, y: number, recolor: Recolor | null = null): ScreenCommand => ({
    sprite: stageSprite(id, assets),
    x,
    y,
    recolor,
  });
}

/**
 * One sprite tiled across the stage and the room that goes on around it, from `top` down to the bottom (or
 * `once`: a single row). From the stage's left edge, so the pattern stays put; the canvas clips what hangs off.
 */
function tiled(id: string, top: number, draw: StageDraw, once = false): ScreenCommand[] {
  const { layout, around = NOTHING_AROUND, assets } = draw;
  const at = placer(assets);
  const { width, height } = stageSprite(id, assets);
  const out: ScreenCommand[] = [];
  const left = 0 - Math.ceil(around.left / width) * width;
  for (let y = top; y < layout.height + around.bottom; y += height) {
    for (let x = left; x < layout.width + around.right; x += width) out.push(at(id, x, y));
    if (once) break;
  }
  return out;
}

/** The top of a wall tiled with this sprite, above the stage: whole tiles, one of them at the stage's top. */
function wallTop(id: string, { around = NOTHING_AROUND, assets }: StageDraw): number {
  const { height } = stageSprite(id, assets);
  return 0 - Math.ceil(around.top / height) * height;
}

/** Behind the game: wall, floor, room props, then the pet with its face or its reaction pose. */
export function stageBack(frame: StageFrame, draw: StageDraw): ScreenCommand[] {
  const { layout, pet, realNow, assets = GAME_ASSETS } = draw;
  const at = placer(assets);
  const place = STAGE_LAYOUT[layout.orientation];
  const { tile, floor, edge, props } = STAGE_SCENE;
  const floorTop = place.pet[1] - STAGE_FLOOR_ABOVE_FEET;
  const out = [
    ...tiled(tile, wallTop(tile, draw), draw),
    ...tiled(floor, floorTop, draw),
    ...tiled(edge, floorTop, draw, true),
  ];
  for (const prop of props) {
    const s = stageSprite(prop.id, assets);
    out.push(at(prop.id, place.pet[0] + prop.at[0] - s.origin[0], place.pet[1] + prop.at[1] - s.origin[1]));
  }

  // The pet: its reaction, which has its own face, or the game's face: idling like at home (7.1) while the
  // player chooses, else standing still, so that what it does or shows stands out.
  const { reaction, waitMs } = frame;
  const idles = reaction === null && waitMs !== null;
  const anim = assets.animations.get(idles ? 'pose.idle' : `pose.boardGames.${reaction ?? 'stand'}`);
  if (!anim) throw new Error('Missing board games pose');
  const look = gameFaceAppearance(pet, reaction ? null : frame.face);
  const pose = poseFrameAt(anim, realNow - (idles ? waitMs : frame.reactionMs), realNow);
  for (const { layer, ...c } of composeAppearance(look, pose, assets.library, place.pet)) out.push(c);
  return out;
}

/** In front of the game: the discs, the word, the Back button. */
export function stageFront(frame: StageFrame, draw: StageDraw): ScreenCommand[] {
  const { layout, assets } = draw;
  const at = placer(assets);
  const place = STAGE_LAYOUT[layout.orientation];
  const out = frame.pips.map((pip, i) => at(`boardGames.pip.${pip}`, place.pips[0] + i * place.pipStep, place.pips[1]));
  if (frame.word) {
    const id = `boardGames.word.${frame.word}`;
    out.push(at(id, place.word[0] - Math.floor(stageSprite(id, assets).width / 2), place.word[1]));
  }
  out.push(at('boardGames.button.back', place.back[0], place.back[1], frame.backFocused ? FOCUSED : null));
  return out;
}

/** The Back button is under stage pixel (x, y): all of it, out to the top-right corner, and at least a 48 css px box there. */
export function hitsBack(layout: StageLayout, x: number, y: number): boolean {
  const { back } = STAGE_LAYOUT[layout.orientation];
  const target = Math.ceil(STAGE_CANCEL_TARGET_CSS / layout.scale - 1e-9);
  const onButton = x >= back[0] && y < back[1] + BACK.height;
  return onButton || (x >= layout.width - target && y < target);
}

/** Stage pixel (x, y) is in the box of this size at (left, top). */
export function inBox(x: number, y: number, [left, top]: readonly [number, number], width: number, height: number) {
  return x >= left && x < left + width && y >= top && y < top + height;
}

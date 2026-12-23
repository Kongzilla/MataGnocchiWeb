import type { PaletteKey } from '../../render/palette';
import type { SceneAssets, ScreenCommand } from '../scene';
import { placer, stageSprite } from './stageScene';

// Numbers and sums on the stage, from the sprites of render/sprites/digits.ts.

const SIGNS: Readonly<Record<string, string>> = {
  '+': 'plus',
  '-': 'minus',
  '×': 'times',
  '=': 'equals',
  '?': 'question',
  /** Narrow, for "10" on a tile. */
  o: '0.narrow',
};
/** Between two characters, and the width of a space. */
const GAP = 2;
const SPACE = 4;

/** The height of a text, in stage pixels. */
export const TEXT_HEIGHT = 14;

const spriteId = (char: string) => `digits.${/^\d$/.test(char) ? char : (SIGNS[char] ?? char)}`;

/** `text` (digits, + - × = ? and spaces, `o` for a narrow 0) with its top middle at (centreX, y). */
export function textCommands(
  text: string,
  centreX: number,
  y: number,
  ink: PaletteKey,
  assets?: SceneAssets,
): ScreenCommand[] {
  const at = placer(assets);
  const chars = [...text];
  const widths = chars.map((char) => (char === ' ' ? SPACE : stageSprite(spriteId(char), assets).width));
  const total = widths.reduce((sum, w) => sum + w, 0) + GAP * (chars.length - 1);
  let x = centreX - Math.floor(total / 2);
  return chars.flatMap((char, i) => {
    const left = x;
    x += widths[i]! + GAP;
    return char === ' ' ? [] : [at(spriteId(char), left, y, ink === 'k' ? null : { k: ink })];
  });
}

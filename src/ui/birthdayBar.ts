import { TRANSPARENT } from '../render/constants';
import type { Recolor } from '../render/palette';
import { defineSprite } from '../render/sprite';
import type { Sprite } from '../render/sprite';
import { BIRTHDAY_BAR } from './constants';

// The birthday bar (9.2): under the Age number on the stats screen, a thin grey line as wide as the
// stat bars, a small upright tick at its right end, and a small square dot on the line showing how far the
// pet has come toward its next birthday cake (8.5). No outlines (the user's choice). The tick and the
// dot are near black on the light page and bright white on the dark one (`BIRTHDAY_BAR_DARK`); the
// grey line reads on both. One sprite per dot position, built on first use.

const LINE = 'g';
const MARK = 'k';

/** On the dark page, the tick and the dot are bright white. */
export const BIRTHDAY_BAR_DARK: Recolor = { [MARK]: 'w' };

/** The dot: a small square, centered on its column and on the line. */
const DOT_ROWS = ['kkk', 'kkk', 'kkk'] as const;

const cache = new Map<number, Sprite>();

/**
 * The dot's center column on the line, from 0 to `lineWidth − 1` (the tick), for a progress from 0
 * to 1: rounded down, so it moves one pixel at a time and reaches the tick only when the cake is
 * waiting (1).
 */
export function birthdayDotColumn(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return Math.floor(p * (BIRTHDAY_BAR.lineWidth - 1));
}

/** The line and the tick, without the dot: column x (line coordinates), row y. */
function track(x: number, y: number): string {
  const { lineWidth, height } = BIRTHDAY_BAR;
  if (x === lineWidth - 1) return MARK;
  if (x >= 0 && x < lineWidth && y === (height - 1) / 2) return LINE;
  return TRANSPARENT;
}

function buildBar(column: number): Sprite {
  const { lineWidth, height, margin } = BIRTHDAY_BAR;
  const top = (height - DOT_ROWS.length) / 2;
  const left = column - (DOT_ROWS[0].length - 1) / 2;
  const rows: string[] = [];
  for (let y = 0; y < height; y++) {
    let row = '';
    for (let sx = 0; sx < lineWidth + 2 * margin; sx++) {
      const x = sx - margin;
      const dot = DOT_ROWS[y - top]?.[x - left];
      row += dot !== undefined && dot !== TRANSPARENT ? dot : track(x, y);
    }
    rows.push(row);
  }
  return defineSprite({ name: `ui.birthday.${column}`, rows, origin: [0, 0] });
}

/** The birthday bar's sprite for a progress from 0 (just after a step, or birth) to 1 (a cake waiting). */
export function birthdayBarSprite(progress: number): Sprite {
  const column = birthdayDotColumn(progress);
  let sprite = cache.get(column);
  if (!sprite) {
    sprite = buildBar(column);
    cache.set(column, sprite);
  }
  return sprite;
}

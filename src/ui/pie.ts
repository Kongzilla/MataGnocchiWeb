import { TRANSPARENT } from '../render/constants';
import { defineSprite } from '../render/sprite';
import type { Sprite } from '../render/sprite';
import { PIE_SIZE, PIE_STEPS } from './constants';

// The busy clock (9.4): a pie that starts full and empties in a clockwise sweep from 12 o'clock,
// in proportion to the remaining time. Built from the shared palette: outline 'k', remaining
// time 'u', elapsed time 'w'. One sprite per step, built on first use.

const OUTLINE = 'k';
const REMAINING = 'u';
const ELAPSED = 'w';

const cache = new Map<number, Sprite>();

/** The step shown for a remaining fraction: rounded up, so anything left shows at least one step. */
export function pieStep(fractionRemaining: number): number {
  const f = Math.min(1, Math.max(0, fractionRemaining));
  return Math.ceil(f * PIE_STEPS);
}

/** Clockwise angle from 12 o'clock, as a fraction of a turn in [0, 1). */
function turnFraction(dx: number, dy: number): number {
  const a = Math.atan2(dx, -dy) / (2 * Math.PI);
  return a < 0 ? a + 1 : a;
}

function buildPie(step: number): Sprite {
  const r = (PIE_SIZE - 1) / 2;
  const remaining = step / PIE_STEPS;
  const rows: string[] = [];
  for (let y = 0; y < PIE_SIZE; y++) {
    let row = '';
    for (let x = 0; x < PIE_SIZE; x++) {
      const dx = x - r;
      const dy = y - r;
      const d2 = dx * dx + dy * dy;
      if (d2 > (r + 0.5) ** 2) row += TRANSPARENT;
      else if (d2 > (r - 0.7) ** 2) row += OUTLINE;
      else if (dx === 0 && dy === 0) row += remaining > 0 ? REMAINING : ELAPSED;
      else row += turnFraction(dx, dy) >= 1 - remaining ? REMAINING : ELAPSED;
    }
    rows.push(row);
  }
  return defineSprite({ name: `ui.pie.${step}`, rows, origin: [0, 0] });
}

/** The pie sprite for a remaining fraction (1 at the start, 0 at the end). */
export function pieSprite(fractionRemaining: number): Sprite {
  const step = pieStep(fractionRemaining);
  let sprite = cache.get(step);
  if (!sprite) {
    sprite = buildPie(step);
    cache.set(step, sprite);
  }
  return sprite;
}

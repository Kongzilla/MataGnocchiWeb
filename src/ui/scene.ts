import { frameAt } from '../render/animation';
import type { PoseFrame } from '../render/animation';
import { appearanceFromState } from '../render/appearance';
import { composeAppearance, pickAnimation } from '../render/compose';
import { PET_SCREEN_ORIGIN, TRANSPARENT } from '../render/constants';
import type { Recolor } from '../render/palette';
import type { Point, Sprite } from '../render/sprite';
import { ANIMATIONS, LIBRARY } from '../render/sprites';
import { busyInfo } from '../sim';
import type { BarStat, GameState } from '../sim';
import { SEGMENT_SPRITES, barRecolor, barSegments } from './bars';
import {
  BAR_OFFSET,
  BAR_SEGMENT_STEP,
  GHOST_HIT_MARGIN,
  HATCH_JUMP_PX,
  MAIN_BARS,
  MOON_POSITION,
  PIE_POSITION,
} from './constants';
import { departureOffset, eggWobbleOffset, hatchPopFrame, headShakeOffset } from './effects';
import type { Effects } from './effects';
import { pieSprite } from './pie';

// The game screen (9.1): everything drawn in the 160×144 canvas, as a list of sprites to draw.
// Pure: canvas.ts draws the list, the tests read it.

export interface ScreenCommand {
  sprite: Sprite;
  /** Top-left corner, in screen pixels. */
  x: number;
  y: number;
  recolor: Recolor | null;
}

export interface SceneInput {
  state: GameState;
  /** Game time (the debug clock): the sim, countdowns and the busy clock. */
  gameNow: number;
  /** Real elapsed time: cosmetic animations (idle, head shake, egg wobble, pop, departure). */
  realNow: number;
  effects: Effects;
}

/** A sprite of the library. The tests check every id the UI uses exists. */
export function uiSprite(id: string): Sprite {
  const sprite = LIBRARY.get(id);
  if (!sprite) throw new Error(`Missing sprite ${id}`);
  return sprite;
}

function topLeft(id: string, x: number, y: number, recolor: Recolor | null = null): ScreenCommand {
  return { sprite: uiSprite(id), x, y, recolor };
}

/** A sprite whose origin sits on `point` (the egg, the pop). Skipped if it isn't drawn yet. */
function atOrigin(id: string, [x, y]: Point): ScreenCommand[] {
  const sprite = LIBRARY.get(id);
  return sprite ? [{ sprite, x: x - sprite.origin[0], y: y - sprite.origin[1], recolor: null }] : [];
}

/** A stat bar: its icon, then 5 segments. */
export function barCommands(stat: BarStat, value: number, x: number, y: number): ScreenCommand[] {
  const recolor = barRecolor(stat);
  const out = [topLeft(statIcon(stat), x, y)];
  barSegments(value).forEach((seg, i) => {
    out.push(topLeft(SEGMENT_SPRITES[seg], x + BAR_OFFSET[0] + i * BAR_SEGMENT_STEP, y + BAR_OFFSET[1], recolor));
  });
  return out;
}

function statIcon(stat: BarStat): string {
  return `icon.${stat}`;
}

/**
 * The pet's frame. Action poses (milestone 5) are timed from the action's start in game time;
 * idle and sleeping loop on real time, so they stay watchable at any debug speed.
 */
function petFrame(input: SceneInput): PoseFrame {
  const a = appearanceFromState(input.state);
  const { animation, startedAt } = pickAnimation(a, ANIMATIONS);
  if (a.action && animation.name !== 'pose.idle') return frameAt(animation, startedAt, input.gameNow);
  return frameAt(animation, 0, input.realNow);
}

/** Everything to draw on the game screen, back to front. */
export function sceneCommands(input: SceneInput): ScreenCommand[] {
  const { state: s, realNow, effects } = input;
  const a = appearanceFromState(s);
  const [ox, oy] = PET_SCREEN_ORIGIN;
  const pet = (origin: Point, frame: PoseFrame): ScreenCommand[] => composeAppearance(a, frame, LIBRARY, origin);
  const frame = petFrame(input);

  // Egg (8.1): the wobbling bag. No bars, no information.
  if (s.phase === 'egg') return pet([ox + eggWobbleOffset(realNow), oy], frame);

  // Health death (8.3): grave and ghost.
  if (s.phase === 'dead') return pet([ox, oy], frame);

  // Hatching (8.1): the bag jumps, then pops. The pet appears once it's done.
  const pop = s.phase === 'alive' ? hatchPopFrame(effects.popStartedAt, realNow) : null;
  if (pop !== null) return pop === 0 ? atOrigin('egg', [ox, oy - HATCH_JUMP_PX]) : atOrigin('fx.pop', [ox, oy]);

  const shake = headShakeOffset(effects.headShakeAt, realNow);
  // Natural death (8.2): the pet leaves to the right.
  const leave = s.phase === 'departed' ? departureOffset(effects.departureStartedAt, realNow) : 0;
  const out = pet([ox + shake + leave, oy], frame);
  if (s.phase !== 'alive') return out;

  for (const bar of MAIN_BARS) out.push(...barCommands(bar.stat, s.stats[bar.stat], bar.x, bar.y));
  // Sleeping in bed (5.4): the moon. Busy (9.4): the pie clock, for every timed action
  // (power nap and bath included). Sleeping in bed is not an action, so never both.
  if (s.inBed) out.push(topLeft('icon.moon', ...MOON_POSITION));
  const busy = busyInfo(s, input.gameNow);
  if (busy) out.push({ sprite: pieSprite(busy.fractionRemaining), x: PIE_POSITION[0], y: PIE_POSITION[1], recolor: null });
  return out;
}

/** True when (x, y) (screen pixels) is on the ghost, or close to its drawn pixels. */
export function hitGhost(commands: readonly ScreenCommand[], x: number, y: number): boolean {
  const ghost = commands.find((c) => c.sprite.name === 'ghost');
  if (!ghost) return false;
  const m = GHOST_HIT_MARGIN;
  for (let dy = -m; dy <= m; dy++) {
    for (let dx = -m; dx <= m; dx++) {
      const px = x + dx - ghost.x;
      const py = y + dy - ghost.y;
      const row = ghost.sprite.rows[py];
      const c = row?.[px];
      if (c !== undefined && c !== TRANSPARENT) return true;
    }
  }
  return false;
}

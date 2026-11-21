import { frameAt } from '../render/animation';
import type { Animation, PoseFrame } from '../render/animation';
import { appearanceFromState } from '../render/appearance';
import type { Appearance } from '../render/appearance';
import { composeAppearance, pickAnimation } from '../render/compose';
import { PET_SCREEN_ORIGIN, TRANSPARENT } from '../render/constants';
import type { Recolor } from '../render/palette';
import { sceneryCommands } from '../render/scenery';
import type { Scenery } from '../render/scenery';
import type { Point, Sprite, SpriteLibrary } from '../render/sprite';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../render/sprites';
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
  NIGHT_BG,
  NIGHT_FILTER,
  PIE_POSITION,
  SCREEN_BG,
} from './constants';
import { actionClock, departureOffset, eggWobbleOffset, hatchPopFrame, headShakeOffset } from './effects';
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
  /** Real elapsed time: cosmetic animations (every pose and its scenery, head shake, egg wobble, pop, departure). */
  realNow: number;
  effects: Effects;
  /** The art to draw with. Defaults to the game's; tests pass their own. */
  assets?: SceneAssets;
}

/** Sprites, pet animations and sceneries the scene draws with. */
export interface SceneAssets {
  library: SpriteLibrary;
  animations: ReadonlyMap<string, Animation>;
  sceneries: ReadonlyMap<string, Scenery>;
}

export const GAME_ASSETS: SceneAssets = { library: LIBRARY, animations: ANIMATIONS, sceneries: SCENERIES };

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
function atOrigin(library: SpriteLibrary, id: string, [x, y]: Point): ScreenCommand[] {
  const sprite = library.get(id);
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

/** The pet's animation right now: its frame, and how long it has been playing. */
interface PetMoment {
  animation: Animation;
  frame: PoseFrame;
  elapsedMs: number;
}

/**
 * Every pose plays on real time, so it stays watchable at any debug speed (9.5). Idle and sleeping
 * loop; an action pose is timed from the action's start, through its `actionClock`. A pose's
 * scenery follows the same clock.
 */
function petMoment(a: Appearance, input: SceneInput, animations: ReadonlyMap<string, Animation>): PetMoment {
  const { animation, startedAt } = pickAnimation(a, animations);
  const actionPose = a.action !== null && animation.name !== 'pose.idle';
  const clock = actionPose ? actionClock(input.effects.actionClock, startedAt, input.gameNow, input.realNow) : null;
  const start = clock?.realStartedAt ?? 0;
  return { animation, frame: frameAt(animation, start, input.realNow), elapsedMs: input.realNow - start };
}

/** The game screen in drawing order: background, world, night filter, overlay. */
export interface Scene {
  /** The screen's background color: night blue while sleeping in bed (5.4), else the day color. */
  background: string;
  /** The scenery behind the pet, the pet with its props, the scenery in front of it. */
  world: ScreenCommand[];
  /** At night, the background and the world are multiplied by this color; null by day. */
  filter: string | null;
  /** Drawn last and never filtered: the bars, the moon, the busy clock. */
  overlay: ScreenCommand[];
}

/** Night (5.4): only while sleeping in bed. A power nap is a daytime nap and stays lit. */
export function isNight(s: GameState): boolean {
  return s.phase === 'alive' && s.inBed;
}

/**
 * Everything to draw on the game screen, back to front: the background, the scenery behind the
 * pet, the pet with its props, the scenery in front of it, the night filter, then the bars, moon
 * and busy clock on top.
 */
export function sceneLayers(input: SceneInput): Scene {
  const night = isNight(input.state);
  return {
    background: night ? NIGHT_BG : SCREEN_BG,
    filter: night ? NIGHT_FILTER : null,
    ...worldAndOverlay(input),
  };
}

/** The scene's sprites as one list, back to front (the world, then the overlay). */
export function sceneCommands(input: SceneInput): ScreenCommand[] {
  const { world, overlay } = sceneLayers(input);
  return [...world, ...overlay];
}

function worldAndOverlay(input: SceneInput): Pick<Scene, 'world' | 'overlay'> {
  const { state: s, realNow, effects } = input;
  const { library, animations, sceneries } = input.assets ?? GAME_ASSETS;
  const a = appearanceFromState(s);
  const [ox, oy] = PET_SCREEN_ORIGIN;
  const { animation, frame, elapsedMs } = petMoment(a, input, animations);
  const pet = (origin: Point, shift: Point = [0, 0]): ScreenCommand[] =>
    composeAppearance(a, frame, library, origin, { shift });

  // Egg (8.1): the wobbling bag. No bars, no information.
  if (s.phase === 'egg') return { world: pet([ox + eggWobbleOffset(realNow), oy]), overlay: [] };

  // Health death (8.3): grave and ghost.
  if (s.phase === 'dead') return { world: pet([ox, oy]), overlay: [] };

  // Hatching (8.1): the bag jumps, then pops. The pet appears once it's done.
  const pop = s.phase === 'alive' ? hatchPopFrame(effects.popStartedAt, realNow) : null;
  if (pop !== null)
    return {
      world: pop === 0 ? atOrigin(library, 'egg', [ox, oy - HATCH_JUMP_PX]) : atOrigin(library, 'fx.pop', [ox, oy]),
      overlay: [],
    };

  // The head shake moves the pet and what it holds, not the furniture or the scenery (9.3).
  const shake = headShakeOffset(effects.headShakeAt, realNow);
  // Natural death (8.2): the pet leaves to the right.
  const leave = s.phase === 'departed' ? departureOffset(effects.departureStartedAt, realNow) : 0;
  const scenery = animation.scenery ? sceneries.get(animation.scenery) : undefined;
  const world: ScreenCommand[] = [
    ...(scenery ? sceneryCommands(scenery, 'back', elapsedMs, library) : []),
    ...pet([ox + leave, oy], [shake, 0]),
    ...(scenery ? sceneryCommands(scenery, 'front', elapsedMs, library) : []),
  ];
  if (s.phase !== 'alive') return { world, overlay: [] };

  const overlay: ScreenCommand[] = [];
  for (const bar of MAIN_BARS) overlay.push(...barCommands(bar.stat, s.stats[bar.stat], bar.x, bar.y));
  // Sleeping in bed (5.4): the moon. Busy (9.4): the pie clock, for every timed action
  // (power nap and bath included). Sleeping in bed is not an action, so never both.
  if (s.inBed) overlay.push(topLeft('icon.moon', ...MOON_POSITION));
  const busy = busyInfo(s, input.gameNow);
  if (busy)
    overlay.push({ sprite: pieSprite(busy.fractionRemaining), x: PIE_POSITION[0], y: PIE_POSITION[1], recolor: null });
  return { world, overlay };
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

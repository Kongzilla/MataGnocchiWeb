import { poseFrameAt, sceneryOf } from '../render/animation';
import type { Animation, PoseFrame, PropPart } from '../render/animation';
import { birthdayAppearance, appearanceFromState } from '../render/appearance';
import type { Appearance } from '../render/appearance';
import { composeAppearance, pickAnimation } from '../render/compose';
import type { DrawCommand } from '../render/compose';
import { PET_SCREEN_ORIGIN, SCREEN_LIGHTS, TRANSPARENT } from '../render/constants';
import type { ScreenLightName } from '../render/constants';
import { litEdges } from '../render/light';
import type { Recolor } from '../render/palette';
import { sceneryCommands } from '../render/scenery';
import type { Scenery } from '../render/scenery';
import type { Point, Sprite, SpriteLibrary } from '../render/sprite';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../render/sprites';
import { idleTripFrame } from '../render/sprites/idleTrip';
import { petted, pettedInBed, standing, withHeart } from '../render/sprites/petting';
import { busyInfo, isBusy } from '../sim';
import type { BarStat, GameState } from '../sim';
import { SEGMENT_SPRITES, barCaps, barRecolor, barSegments } from './bars';
import type { BarCaps } from './bars';
import {
  BAR_OFFSET,
  BAR_SEGMENT_STEP,
  EGG_TAPS,
  GHOST_HIT_MARGIN,
  FONT_SPACING,
  MAIN_BARS,
  MINUTES_RIGHT,
  MINUTES_Y,
  MOON_POSITION,
  NIGHT_BG,
  NIGHT_FILTER,
  PET_TAPS,
  PIE_POSITION,
  SCREEN_BG,
} from './constants';
import {
  actionClock,
  backHomeSprite,
  birthdayFrame,
  ghostRiseOffset,
  hatchPopFrame,
  headShakeOffset,
  heartRise,
  idleClock,
  isEggSquashed,
  isHeadShaking,
  isPetHeld,
  isPetReacting,
  tripElapsed,
} from './effects';
import type { Effects } from './effects';
import { minutesLeft } from './format';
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
  /** Real elapsed time: cosmetic animations (every pose and its scenery, head shake, hatching, birthday, ghost rise). */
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

/** A stat bar: its icon, then 5 segments, with its caps (9.1): none drawn above a hard cap. */
export function barCommands(stat: BarStat, value: number, x: number, y: number, caps: BarCaps = {}): ScreenCommand[] {
  const recolor = barRecolor(stat);
  const out = [topLeft(statIcon(stat), x, y)];
  barSegments(value, caps).forEach((seg, i) => {
    if (seg === 'none') return;
    out.push(topLeft(SEGMENT_SPRITES[seg], x + BAR_OFFSET[0] + i * BAR_SEGMENT_STEP, y + BAR_OFFSET[1], recolor));
  });
  return out;
}

/** A line of the pixel font (`font.<char>`), right-aligned: `right` is the first column after it. */
export function textCommands(text: string, right: number, y: number, recolor: Recolor | null = null): ScreenCommand[] {
  const glyphs = [...text].map((c) => uiSprite(`font.${c}`));
  const width = glyphs.reduce((w, g) => w + g.width, 0) + FONT_SPACING * (glyphs.length - 1);
  let x = right - width;
  return glyphs.map((sprite) => {
    const cmd = { sprite, x, y, recolor };
    x += sprite.width + FONT_SPACING;
    return cmd;
  });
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
 * Every pose plays on real time, so it stays watchable at any debug speed (9.5). Idle, sleeping,
 * the egg and the ghost loop; idle with side trips plays from its `idleClock`, one cycle
 * at a time; the sneezing from its `sneezeClock`; an action pose is timed from the action's start, through its `actionClock`; the
 * farewell from the moment the pet left. A pose's scenery follows the same clock.
 */
function petMoment(a: Appearance, input: SceneInput, animations: ReadonlyMap<string, Animation>): PetMoment {
  const { animation, startedAt } = pickAnimation(a, animations);
  const { effects, realNow } = input;
  if (isIdleTrip(animation)) {
    const start = idleClock(effects.idleClock, true, realNow)!;
    const elapsedMs = tripElapsed(start, effects.tripHold, realNow);
    const frame = idleTripFrame(start, elapsedMs, a.sneezing);
    // Petted (4.3), it waits where it is, facing the player.
    return { animation, frame: isPetHeld(effects.petTappedAt, realNow) ? standing(frame) : frame, elapsedMs };
  }
  if (isSneezing(animation)) {
    const start = idleClock(effects.sneezeClock, true, realNow)!;
    return { animation, frame: poseFrameAt(animation, start, realNow), elapsedMs: realNow - start };
  }
  const actionPose = a.action !== null && animation.name !== 'pose.idle';
  const clock = actionPose ? actionClock(effects.actionClock, startedAt, input.gameNow, realNow) : null;
  const start = a.phase === 'departed' ? (effects.departureStartedAt ?? realNow) : (clock?.realStartedAt ?? 0);
  const frame = poseFrameAt(animation, start, realNow, actionPose ? a.actionLengthMs : undefined);
  return { animation, frame, elapsedMs: realNow - start };
}

/** The idle pose with side trips (7.1), which plays on its own clock. */
export function isIdleTrip(animation: Animation): boolean {
  return animation.name === 'pose.idle.trip';
}

/** The idle or sleeping pose of a sneezing pet (7.1), which plays on its own clock too. */
export function isSneezing(animation: Animation): boolean {
  return animation.name.endsWith('.sneeze');
}

/** The game screen in drawing order: background, world, filter, glow, overlay. */
export interface Scene {
  /** The screen's background color: night blue while sleeping in bed (5.4), else the day color. */
  background: string;
  /** The scenery behind the pet, the pet with its props, the scenery in front of it. */
  world: ScreenCommand[];
  /** At night or in a dark room (7.1), the background and the world are multiplied by this color; else null. */
  filter: string | null;
  /** Drawn after the filter, so it stays bright: the edges lit by a cinema screen (7.1). Empty in every other pose. */
  glow: ScreenCommand[];
  /** Drawn last and never filtered: the Health bar, the moon, the busy clock. */
  overlay: ScreenCommand[];
}

/** Night (5.4): only while sleeping in bed. A power nap is a daytime nap and stays lit. */
export function isNight(s: GameState): boolean {
  return s.phase === 'alive' && s.inBed;
}

/**
 * Everything to draw on the game screen, back to front: the background, the scenery behind the
 * pet, the pet with its props, the scenery in front of it, the filter (the night, a dark room), the
 * edges lit by a cinema screen, then the Health bar, moon and busy clock on top.
 */
export function sceneLayers(input: SceneInput): Scene {
  const night = isNight(input.state);
  const { world, overlay, light, glow = [] } = drawnLayers(input);
  return {
    background: night ? NIGHT_BG : SCREEN_BG,
    world,
    filter: night ? NIGHT_FILTER : light ? SCREEN_LIGHTS[light].filter : null,
    glow,
    overlay,
  };
}

/** A scene's sprites as one list, back to front (the world, the glow, then the overlay). */
export function layersInOrder({ world, glow, overlay }: Scene): ScreenCommand[] {
  return [...world, ...glow, ...overlay];
}

/** The same, for the scene of this input. */
export function sceneCommands(input: SceneInput): ScreenCommand[] {
  return layersInOrder(sceneLayers(input));
}

/**
 * The birthday cake (8.5), while its clock runs: `pose.birthday` from that clock (played once), or
 * null when no cake plays.
 */
function birthdayMoment(input: SceneInput, animations: ReadonlyMap<string, Animation>): PetMoment | null {
  const { state: s, effects, realNow } = input;
  const cake = animations.get('pose.birthday');
  const i = s.phase === 'alive' ? birthdayFrame(effects.birthdayStartedAt, realNow) : null;
  if (i === null || !cake) return null;
  return { animation: cake, frame: cake.frames[i]!, elapsedMs: realNow - effects.birthdayStartedAt! };
}

/** The sprites of each layer, and the light of the screen in a dark room. */
interface DrawnLayers extends Pick<Scene, 'world' | 'overlay'>, Partial<Pick<Scene, 'glow'>> {
  light?: ScreenLightName;
}

function drawnLayers(input: SceneInput): DrawnLayers {
  const { state: s, realNow, effects } = input;
  const { library, animations, sceneries } = input.assets ?? GAME_ASSETS;
  const birthday = birthdayMoment(input, animations);
  // Shaking its head (5.2), the pet also shuts its eyes, frowns and shows a red cross. Blowing out
  // its candles (8.5), it only smiles and blushes, and never shakes its head.
  const a: Appearance = birthday
    ? birthdayAppearance(appearanceFromState(s))
    : { ...appearanceFromState(s), shaking: isHeadShaking(effects.headShakeAt, realNow) };
  const [ox, oy] = PET_SCREEN_ORIGIN;
  const { animation, frame, elapsedMs } = birthday ?? petMoment(a, input, animations);
  const origin: Point = [ox, oy];
  const draw = (f: PoseFrame, shift: Point = [0, 0]): DrawCommand[] =>
    composeAppearance(a, f, library, origin, { shift });

  // Egg (8.1): the wobbling bag, squashed for a frame by each tap (9.1). No bars, no information.
  if (s.phase === 'egg') {
    const squashed = isEggSquashed(effects.eggTaps, realNow) ? squashFrame(animation) : undefined;
    return { world: draw(squashed ?? frame), overlay: [] };
  }

  // Health death (8.3): the ghost bobs over the grave; once clicked, it rises off the screen (it
  // stops bobbing). The rise moves the pet origin, so the grave, on the ground, stays.
  if (s.phase === 'dead') {
    const rise = ghostRiseOffset(effects.ghostRiseAt, realNow);
    return { world: rise === null ? draw(frame) : draw(animation.frames[0]!, [0, rise]), overlay: [] };
  }

  // Hatching (8.1): the bag jumps, then pops (`pose.hatch`, played once). The pet appears after it.
  const pop = s.phase === 'alive' ? hatchPopFrame(effects.popStartedAt, realNow) : null;
  const hatch = animations.get('pose.hatch');
  if (pop !== null && hatch) return { world: draw(hatch.frames[pop]!), overlay: [] };

  // The head shake moves the pet and what it holds, not the furniture or the scenery (9.3).
  const shake = birthday ? 0 : headShakeOffset(effects.headShakeAt, realNow);
  // The scenery of this frame (the farewell changes place from frame to frame).
  const sceneryName = sceneryOf(animation, frame);
  const scenery = sceneryName ? sceneries.get(sceneryName) : undefined;
  // Just back home (5.9), free and not shaking its head, the pet shows how it went: stars or a swirl.
  const free = s.phase === 'alive' && !isBusy(s) && !s.inBed && !birthday && !a.shaking;
  const around = free ? backHomeSprite(effects.backHome, realNow) : null;
  const petFrame = birthday || a.shaking ? frame : pettingFrame(frame, input);
  const drawnPet = draw(around === null ? petFrame : withAround(petFrame, around), [shake, 0]);
  const world: ScreenCommand[] = [
    ...(scenery ? sceneryCommands(scenery, 'back', elapsedMs, library) : []),
    ...drawnPet,
    ...(scenery ? sceneryCommands(scenery, 'front', elapsedMs, library) : []),
  ];
  // Natural death (8.2): the farewell, with no bars. The birthday cake keeps the Health bar (8.5).
  if (s.phase !== 'alive') return { world, overlay: [] };

  // In a dark room (7.1), the edges lit by the screen, after the filter.
  const { light } = frame;
  const glow: ScreenCommand[] = light
    ? [{ sprite: litEdges(drawnPet, library.get(scenery?.lit ?? '') ?? null, light), x: 0, y: 0, recolor: null }]
    : [];

  const overlay: ScreenCommand[] = [];
  for (const bar of MAIN_BARS) {
    overlay.push(...barCommands(bar.stat, s.stats[bar.stat], bar.x, bar.y, barCaps(s, bar.stat)));
  }
  // Sleeping in bed (5.4): the moon. Busy (9.4): the pie clock, for every timed action
  // (power nap and bath included), and the whole minutes left beside it. Sleeping in bed is not
  // an action, so never both.
  if (s.inBed) overlay.push(topLeft('icon.moon', ...MOON_POSITION));
  const busy = busyInfo(s, input.gameNow);
  if (busy) {
    const minutes = minutesLeft(busy.remainingMs);
    // White in a dark room or on a night sky, where black wouldn't show.
    if (minutes)
      overlay.push(...textCommands(minutes, MINUTES_RIGHT, MINUTES_Y, light || scenery?.dark ? { k: 'w' } : null));
    overlay.push({ sprite: pieSprite(busy.fractionRemaining), x: PIE_POSITION[0], y: PIE_POSITION[1], recolor: null });
  }
  return { world, light, glow, overlay };
}

/**
 * The frame of a pet being petted (4.3, 7.1): its reaction to the last tap, and the heart of the third. Only free or
 * asleep in bed: the controller drops the petting's effects as soon as another pose starts.
 */
function pettingFrame(frame: PoseFrame, { state: s, effects, realNow }: SceneInput): PoseFrame {
  if (s.phase !== 'alive' || isBusy(s)) return frame;
  const reacting = isPetReacting(effects.petTappedAt, realNow);
  const shown = !reacting ? frame : s.inBed ? pettedInBed(frame, s.ill !== null) : petted(frame);
  const rise = heartRise(effects.heartAt, realNow);
  return rise === null ? shown : withHeart(shown, s.inBed, rise);
}

/** The frame with a sprite around the head of the pet just back home (5.9). */
function withAround(frame: PoseFrame, id: string): PoseFrame {
  const around: PropPart = { layer: 'propFront', id, anchor: 'headTop', offset: [0, -7] };
  return { ...frame, props: [...(frame.props ?? []), around] };
}

/** The egg's frame with the squashed bag (`egg.squash`), shown for a frame after a tap (9.1). */
function squashFrame(egg: Animation): PoseFrame | undefined {
  return egg.frames.find((f) => f.props?.some((p) => p.id === 'egg.squash'));
}

/** True when (x, y) (screen pixels) is on the ghost, or close to its drawn pixels. */
export function hitGhost(commands: readonly ScreenCommand[], x: number, y: number): boolean {
  return hitSprite(commands, (name) => name === 'ghost', x, y, GHOST_HIT_MARGIN);
}

/** True when (x, y) (screen pixels) is on the waiting bag (8.1), in any of its shapes, or close to it. */
export function hitEgg(commands: readonly ScreenCommand[], x: number, y: number): boolean {
  return hitSprite(commands, (name) => name === 'egg' || name.startsWith('egg.'), x, y, EGG_TAPS.hitMargin);
}

/** True when (x, y) (screen pixels) is on the pet, its body or what it wears, or close to it. */
export function hitPet(commands: readonly ScreenCommand[], x: number, y: number): boolean {
  const isPet = (name: string) => name.startsWith('gnocchi.') || name.startsWith('trait.');
  return hitSprite(commands, isPet, x, y, PET_TAPS.hitMargin);
}

/** True when (x, y) is within `margin` pixels of a drawn pixel of a sprite `isTarget` picks. */
function hitSprite(
  commands: readonly ScreenCommand[],
  isTarget: (name: string) => boolean,
  x: number,
  y: number,
  margin: number,
): boolean {
  return commands.some((c) => {
    if (!isTarget(c.sprite.name)) return false;
    for (let dy = -margin; dy <= margin; dy++) {
      for (let dx = -margin; dx <= margin; dx++) {
        const pixel = c.sprite.rows[y + dy - c.y]?.[x + dx - c.x];
        if (pixel !== undefined && pixel !== TRANSPARENT) return true;
      }
    }
    return false;
  });
}

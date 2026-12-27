import type { PetType } from '../sim/types';
import type { Appearance } from './appearance';
import { FRAME_MS } from './constants';
import type { ScreenLightName } from './constants';
import type { AnchorName, Point, Turn } from './sprite';

/** One body part of a pose frame, attached to the pet origin. */
export interface BodyPart {
  /** Sprite id. When the pet is fit, `<id>.fit` is drawn instead if it exists (7.2). */
  id: string;
  offset?: Point;
  /**
   * Drawn on the `front` layer, over the face, the haircut and the type traits but under the
   * statuses: arms raised in front of the head. It still provides its anchors.
   */
  front?: boolean;
  /**
   * A prop drawn among the body parts, in this order: between the trunk and the arms that hold
   * it (the guitar under the strumming hand). Never palette-swapped, no fit variant, provides no
   * anchors, and stays upright when the pet lies down. Attached to the pet origin, plus the offset.
   */
  prop?: boolean;
}

/**
 * What a prop attaches to:
 * - a body anchor (held props, the Zzz): moves with the pet, head shake included
 * - `origin`: the pet origin, moved by the frame offset and the head shake
 * - `ground`: the pet's place on the screen, never moved (furniture: bed, chair, pot, desk)
 */
export type PropAnchor = AnchorName | 'origin' | 'ground';

/** A prop of one pose frame (bed, book, page, steam...). Props are never palette-swapped. */
export interface PropPart {
  /**
   * `propBack` behind the pet, `propFront` in front of everything, `front` worn on the pet: over
   * the face, haircut and type traits, under the statuses (the bath towel).
   */
  layer: 'propBack' | 'front' | 'propFront';
  id: string;
  anchor: PropAnchor;
  offset?: Point;
  /** Pet types that don't get this prop (the nerd keeps its own glasses instead of reading glasses). */
  skipFor?: readonly PetType[];
}

/**
 * The non-body parts a pose can hide, one by one (finer than layers: the glasses and the
 * headband share the type-trait layer). For example the cane while both hands are busy.
 */
export const SLOTS = [
  'eyes',
  'mouth',
  'cheeks',
  'hair',
  'mustache',
  'cane',
  'glasses',
  'headband',
  'beret',
  'eyebrowRing',
  'sulk',
  'shakeCross',
  'dust',
  'darkCircles',
] as const;
export type Slot = (typeof SLOTS)[number];

/**
 * One frame of a pet animation (a "pose"). The body parts are drawn in order and provide
 * the anchors every other layer attaches to, so the face and traits follow the body.
 */
export interface PoseFrame {
  body: readonly BodyPart[];
  /** Asleep, open eyes are drawn closed. `squint`: screwed shut (`eyes.squint`, a grimace or a sneeze). */
  eyes: 'open' | 'closed' | 'squint';
  /**
   * Overrides the mouth (`mouth.open` while biting or sipping, `mouth.blow` blowing out the
   * birthday candles, `mouth.smile` petted in bed). Without it, the pet's own mouth: the smile when happy, else
   * neutral.
   */
  mouth?: 'open' | 'blow' | 'smile';
  /** `sad`: the sad eyebrows, whatever the statuses (the board games' sad reaction), without the sulk lines. */
  brows?: 'sad';
  /** Moves the whole pet (for example walking across the screen). Furniture stays. */
  offset?: Point;
  /** Seen from the side (the walk): face, trait and status layers use their `.side` sprites. */
  view?: 'front' | 'side';
  /**
   * Lying down (sleeping in bed): the whole pet, face, traits and statuses included, turned a
   * quarter around its origin. Props attached to the pet follow its turned anchors but stay upright
   * (the Zzz still rises); `ground` props don't move. The frame offset moves the turned pet.
   */
  turn?: Turn;
  /**
   * Mirrored left to right (a side view facing left): everything attached to the pet, props
   * included, is mirrored across its origin's column; `ground` props don't move. The frame offset
   * moves the mirrored pet in screen directions. Never combined with `turn`.
   */
  flip?: boolean;
  /**
   * Lying down: where the sulk lines go, from the turned head top. They stay upright (vertical, in
   * the upper corner on the head's side) while the sad eyebrows turn with the face.
   */
  sulkLines?: Point;
  /** Moves the ill pet's skull (7.2) from its usual place, where something it shouldn't hide is there. */
  skull?: Point;
  /** This frame's props, so they can change from frame to frame (a page turning, steam). */
  props?: readonly PropPart[];
  /** Other gnocchis in the picture (the friends, 5.9), drawn after the pet and its props. */
  companions?: readonly Companion[];
  /** Parts this frame doesn't draw. */
  hides?: readonly Slot[];
  /**
   * This frame's scenery (a name in SCENERIES), instead of the animation's: a pose that changes
   * place (the farewell: the street, the supermarket, then home with none). Same clock as the pose.
   */
  scenery?: string;
  /**
   * In a dark room, lit by a cinema screen (7.1): the whole scene is dimmed and tinted, like the night
   * but with no moon, and the edges that face the screen shine (`litEdges`).
   */
  light?: ScreenLightName;
}

/**
 * Another gnocchi in the pet's picture: a real one, with a look and a frame of its own. Its frame's `ground`
 * is `at`, its place on the screen. It never moves in the pet's head shake.
 */
export interface Companion {
  look: Appearance;
  at: Point;
  frame: PoseFrame;
}

export interface Animation {
  name: string;
  frames: readonly PoseFrame[];
  /** The scenery drawn under and over the pet while this animation plays (a name in SCENERIES). */
  scenery?: string;
  /**
   * The pose lasts exactly as long as its action normally does (the meals, the drinks, ketchup, washing
   * hands). When the action runs shorter, it plays faster to fit, by skipping frames (`fittedFrameIndex`).
   */
  timedToAction?: true;
}

/** The scenery drawn with this frame of the animation: the frame's own, else the animation's. */
export function sceneryOf(anim: Animation, frame: PoseFrame): string | undefined {
  return frame.scenery ?? anim.scenery;
}

/** Index of the frame showing `elapsedMs` after the animation started. Before the start: frame 0. */
export function frameIndex(frameCount: number, elapsedMs: number): number {
  if (frameCount <= 0) throw new Error('An animation needs at least one frame');
  if (!(elapsedMs > 0)) return 0;
  return Math.floor(elapsedMs / FRAME_MS) % frameCount;
}

/**
 * Index of the frame showing `elapsedMs` into a pose timed to its action (`timedToAction`), for an
 * action lasting `actionMs`. Frames still change every FRAME_MS (7.1), but each one shows the pose at
 * the same point of the action: slot k shows frame floor(k × pose length / action length). An action
 * as long as the pose shows every frame (same as `frameIndex`); half as long, every other frame, so it
 * still plays through to its last frames.
 */
export function fittedFrameIndex(frameCount: number, elapsedMs: number, actionMs: number): number {
  if (frameCount <= 0) throw new Error('An animation needs at least one frame');
  if (!(actionMs > 0)) throw new Error(`An action lasts some time, not ${actionMs} ms`);
  const slot = elapsedMs > 0 ? Math.floor(elapsedMs / FRAME_MS) : 0;
  return Math.floor((slot * frameCount * FRAME_MS) / actionMs) % frameCount;
}

/**
 * The frame of a pose at wall-clock `now`, started at `startedAt`: fitted to the action's length
 * `actionMs` when the pose is timed to its action, else played at its own pace (`frameAt`).
 */
export function poseFrameAt<T>(
  anim: { frames: readonly T[]; timedToAction?: true },
  startedAt: number,
  now: number,
  actionMs?: number,
): T {
  if (!anim.timedToAction || actionMs === undefined) return frameAt(anim, startedAt, now);
  return anim.frames[fittedFrameIndex(anim.frames.length, now - startedAt, actionMs)]!;
}

/**
 * The frame to show at wall-clock `now` for an animation started at `startedAt`.
 * Computed from elapsed time, never by counting callbacks, so a throttled tab stays in step.
 */
export function frameAt<T>(anim: { frames: readonly T[] }, startedAt: number, now: number): T {
  return anim.frames[frameIndex(anim.frames.length, now - startedAt)]!;
}

/** One part of a looping sub-sequence: its own short loop, played for `ms`. */
export interface Segment<T> {
  frames: readonly T[];
  /** How long the segment lasts, a whole number of frames (a multiple of FRAME_MS). */
  ms: number;
}

/**
 * Chain sub-sequences (workout: pull-ups, bench press, treadmill) into one loop of frames.
 * Each segment repeats its own frames until its time is up (cutting the last repeat short if
 * needed). The result loops like any animation, so the current segment comes from elapsed time.
 */
export function sequence<T>(segments: readonly Segment<T>[]): T[] {
  if (segments.length === 0) throw new Error('A sequence needs at least one segment');
  const out: T[] = [];
  for (const seg of segments) {
    const count = seg.ms / FRAME_MS;
    if (!Number.isInteger(count) || count <= 0)
      throw new Error(`A segment lasts a positive multiple of ${FRAME_MS} ms, not ${seg.ms}`);
    if (seg.frames.length === 0) throw new Error('A segment needs at least one frame');
    for (let i = 0; i < count; i++) out.push(seg.frames[i % seg.frames.length]!);
  }
  return out;
}

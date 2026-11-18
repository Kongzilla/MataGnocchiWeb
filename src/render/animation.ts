import { FRAME_MS } from './constants';
import type { Point } from './sprite';

/** One body part of a pose frame, attached to the pet origin. */
export interface BodyPart {
  /** Sprite id. When the pet is fit, `<id>.fit` is drawn instead if it exists (7.2). */
  id: string;
  offset?: Point;
}

/**
 * One frame of a pet animation (a "pose"). The body parts are drawn in order and provide
 * the anchors every other layer attaches to, so the face and traits follow the body.
 */
export interface PoseFrame {
  body: readonly BodyPart[];
  eyes: 'open' | 'closed';
  /** Moves the whole pet (for example walking across the screen). */
  offset?: Point;
}

export interface Animation {
  name: string;
  frames: readonly PoseFrame[];
}

/** Index of the frame showing `elapsedMs` after the animation started. Before the start: frame 0. */
export function frameIndex(frameCount: number, elapsedMs: number): number {
  if (frameCount <= 0) throw new Error('An animation needs at least one frame');
  if (!(elapsedMs > 0)) return 0;
  return Math.floor(elapsedMs / FRAME_MS) % frameCount;
}

/**
 * The frame to show at wall-clock `now` for an animation started at `startedAt`.
 * Computed from elapsed time, never by counting callbacks, so a throttled tab stays in step.
 */
export function frameAt<T>(anim: { frames: readonly T[] }, startedAt: number, now: number): T {
  return anim.frames[frameIndex(anim.frames.length, now - startedAt)]!;
}

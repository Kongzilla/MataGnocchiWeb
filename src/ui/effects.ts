import { FRAME_MS } from '../render/constants';
import {
  DEPARTURE_MS,
  DEPARTURE_STEP_PX,
  EGG_WOBBLE_OFFSETS,
  HATCH_POP_FRAMES,
  HEAD_SHAKE_MS,
  HEAD_SHAKE_OFFSETS,
} from './constants';

// Cosmetic animations of the UI. They run on real elapsed time (not game time), so they stay
// watchable at any debug speed. Every value comes from a `realNow` argument.

/** When each running effect started (real-time ms), or null. */
export interface Effects {
  /** The "no" head shake (5.2). */
  headShakeAt: number | null;
  /** The hatching placeholder (8.1), played before `ackHatchAnimation`. */
  popStartedAt: number | null;
  /** The natural-death placeholder (8.2), played before `finishDeparture`. */
  departureStartedAt: number | null;
}

export function noEffects(): Effects {
  return { headShakeAt: null, popStartedAt: null, departureStartedAt: null };
}

/** Frame index `elapsed` ms into an effect, or null outside [0, durationMs). */
function effectFrame(startedAt: number | null, realNow: number, durationMs: number): number | null {
  if (startedAt === null) return null;
  const elapsed = realNow - startedAt;
  if (elapsed < 0 || elapsed >= durationMs) return null;
  return Math.floor(elapsed / FRAME_MS);
}

/** x offset of the whole pet during the head shake, 0 when not shaking. */
export function headShakeOffset(startedAt: number | null, realNow: number): number {
  const i = effectFrame(startedAt, realNow, HEAD_SHAKE_MS);
  return i === null ? 0 : HEAD_SHAKE_OFFSETS[i]!;
}

/** x offset of the egg's wobble (a loop of 500 ms frames). */
export function eggWobbleOffset(realNow: number): number {
  const n = EGG_WOBBLE_OFFSETS.length;
  const i = ((Math.floor(realNow / FRAME_MS) % n) + n) % n;
  return EGG_WOBBLE_OFFSETS[i]!;
}

/** Frame of the hatching pop (0: the bag jumps, 1: it pops), or null when not playing. */
export function hatchPopFrame(startedAt: number | null, realNow: number): number | null {
  return effectFrame(startedAt, realNow, HATCH_POP_FRAMES * FRAME_MS);
}

/** x offset of the departing pet: one step right per frame, off screen at the end. */
export function departureOffset(startedAt: number | null, realNow: number): number {
  if (startedAt === null) return 0;
  const elapsed = Math.min(Math.max(0, realNow - startedAt), DEPARTURE_MS);
  return Math.floor(elapsed / FRAME_MS) * DEPARTURE_STEP_PX;
}

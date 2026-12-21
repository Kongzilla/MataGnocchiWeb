import { FRAME_MS } from '../render/constants';
import {
  BACK_HOME,
  BIRTHDAY_MS,
  EGG_TAPS,
  GHOST_RISE_OFFSETS,
  HATCH_POP_MS,
  HEAD_SHAKE_MS,
  HEAD_SHAKE_OFFSETS,
} from './constants';

// Cosmetic animations of the UI, action poses included. They run on real elapsed time (not game
// time), so they stay watchable at any debug speed. Every value comes from a `realNow` argument.

/** When each running effect started (real-time ms), or null. */
export interface Effects {
  /** The "no" head shake (5.2). */
  headShakeAt: number | null;
  /** Hatching (8.1), played before `ackHatchAnimation`. */
  popStartedAt: number | null;
  /** The farewell (8.2), played before `finishDeparture`. */
  departureStartedAt: number | null;
  /** The ghost floating up (8.3), played before `sendGhostToHeaven`. */
  ghostRiseAt: number | null;
  /** The birthday cake (8.5), played before `celebrateBirthday`. */
  birthdayStartedAt: number | null;
  /** The end of an outing that shows on the pet for a moment (5.9): stars or a swirl. */
  backHome: BackHome | null;
  /** The recent taps on the waiting bag (8.1), oldest first: the last one squashes it for a frame. */
  eggTaps: number[];
  /** When the running action's pose started, in real time (9.5). */
  actionClock: ActionClock | null;
  /** When the idle pose with side trips started, in real time (7.1, 9.5). */
  idleClock: number | null;
  /** When the sneezing pose started, in real time (4.10, 7.1): each time it begins, and when the player returns. */
  sneezeClock: number | null;
}

export function noEffects(): Effects {
  return {
    headShakeAt: null,
    popStartedAt: null,
    departureStartedAt: null,
    ghostRiseAt: null,
    birthdayStartedAt: null,
    backHome: null,
    eggTaps: [],
    actionClock: null,
    idleClock: null,
    sneezeClock: null,
  };
}

/** What shows around the head of the pet just back home (5.9), and since when, in real time. */
export interface BackHome {
  look: keyof typeof BACK_HOME;
  at: number;
}

/** The real-time start of an action's pose, for the action that started at `actionStartedAt`. */
export interface ActionClock {
  /** The action's start in game time: tells which action this clock belongs to. */
  actionStartedAt: number;
  /** Its pose plays from here, in real time. */
  realStartedAt: number;
}

/**
 * The clock of the running action's pose (9.5): kept while the same action runs, so the pose plays
 * on real time at any debug speed. A new action starts its clock as far back as the action has
 * already run in game time (zero right after the command; a reload resumes mid-pose).
 */
export function actionClock(
  current: ActionClock | null,
  actionStartedAt: number | null,
  gameNow: number,
  realNow: number,
): ActionClock | null {
  if (actionStartedAt === null) return null;
  if (current?.actionStartedAt === actionStartedAt) return current;
  return { actionStartedAt, realStartedAt: realNow - Math.max(0, gameNow - actionStartedAt) };
}

/**
 * The clock of the idle pose with side trips (7.1): started when that pose begins, so the pet always
 * starts in the middle, kept while it plays, dropped (null) while another pose plays. The sneezing
 * pose's clock works the same way, so its loop starts with a sneeze.
 */
export function idleClock(current: number | null, playing: boolean, realNow: number): number | null {
  if (!playing) return null;
  return current ?? realNow;
}

/** Frame index `elapsed` ms into an effect, or null outside [0, durationMs). */
function effectFrame(startedAt: number | null, realNow: number, durationMs: number): number | null {
  if (startedAt === null) return null;
  const elapsed = realNow - startedAt;
  if (elapsed < 0 || elapsed >= durationMs) return null;
  return Math.floor(elapsed / FRAME_MS);
}

/** True while the head shake plays (the pet shuts its eyes and frowns, 5.2). */
export function isHeadShaking(startedAt: number | null, realNow: number): boolean {
  return effectFrame(startedAt, realNow, HEAD_SHAKE_MS) !== null;
}

/** x offset of the whole pet during the head shake, 0 when not shaking. */
export function headShakeOffset(startedAt: number | null, realNow: number): number {
  const i = effectFrame(startedAt, realNow, HEAD_SHAKE_MS);
  return i === null ? 0 : HEAD_SHAKE_OFFSETS[i]!;
}

/** Frame of the hatching pose (0: the bag jumps, 1: it pops), or null when not playing. */
export function hatchPopFrame(startedAt: number | null, realNow: number): number | null {
  return effectFrame(startedAt, realNow, HATCH_POP_MS);
}

/** The sprite around the head of a pet just back home (5.9), or null when nothing plays. */
export function backHomeSprite(backHome: BackHome | null, realNow: number): string | null {
  if (!backHome) return null;
  const sprites = BACK_HOME[backHome.look];
  const i = effectFrame(backHome.at, realNow, sprites.length * FRAME_MS);
  return i === null ? null : sprites[i]!;
}

/**
 * Frame of the birthday cake (`pose.birthday`), or null when it isn't playing. Past the end it stays
 * on the last frame until the controller sends `celebrateBirthday`.
 */
export function birthdayFrame(startedAt: number | null, realNow: number): number | null {
  if (startedAt === null) return null;
  const last = BIRTHDAY_MS / FRAME_MS - 1;
  return Math.min(Math.floor(Math.max(0, realNow - startedAt) / FRAME_MS), last);
}

/**
 * y offset of the rising ghost, or null when it isn't rising. Past the end it stays at the last
 * offset (off the screen) until the controller sends it to heaven.
 */
export function ghostRiseOffset(startedAt: number | null, realNow: number): number | null {
  if (startedAt === null) return null;
  const last = GHOST_RISE_OFFSETS.length - 1;
  const i = Math.min(Math.floor(Math.max(0, realNow - startedAt) / FRAME_MS), last);
  return GHOST_RISE_OFFSETS[i]!;
}

/**
 * A tap on the waiting bag at `realNow` (8.1, 9.1): the taps kept (those less than `EGG_TAPS.windowMs`
 * old, this one included), and whether they make `EGG_TAPS.count`, which hatches the egg (the count
 * then starts over).
 */
export function tapEgg(taps: readonly number[], realNow: number): { taps: number[]; hatch: boolean } {
  const kept = [...taps.filter((t) => realNow - t < EGG_TAPS.windowMs), realNow];
  const hatch = kept.length >= EGG_TAPS.count;
  return { taps: hatch ? [] : kept, hatch };
}

/** True while the last tap on the bag squashes it (`EGG_TAPS.squashMs`, one frame). */
export function isEggSquashed(taps: readonly number[], realNow: number): boolean {
  const last = taps[taps.length - 1];
  if (last === undefined) return false;
  const elapsed = realNow - last;
  return elapsed >= 0 && elapsed < EGG_TAPS.squashMs;
}

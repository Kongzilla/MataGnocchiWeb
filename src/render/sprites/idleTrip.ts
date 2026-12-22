import { FRAME_MS, IDLE_TRIP } from '../constants';
import type { Animation, PoseFrame } from '../animation';
import { hash2, pick } from '../hash';
import { IDLE } from './gnocchi';
import { BREATH, SNEEZE } from './sneeze';
import { walkStep } from './walk';

// The idle side trip (spec 7.1): the idle pet keeps wandering. Each cycle, it idles in the middle
// of the screen for 2 to 8 s, walks to one side (side view, flipped to face left), stays there 2 to
// 8 s in front view (the idle bob and blink), walks back to the middle, and the next cycle starts.
// Each cycle comes from a hash of the idle clock's start and the cycle number: no Math.random,
// nothing in the save. A depressed or ill pet plays plain `pose.idle` instead (`pickAnimation`).
// A sneezing pet (4.10) sneezes once at each stop, facing the player, right after it stops.

/** One cycle: the wait in the middle, where to, how far, and the stay there. */
export interface TripCycle {
  /** Frames idling in the middle before setting off. */
  waitFrames: number;
  side: 'left' | 'right';
  /** Steps of `pxPerFrame` out (and as many back). */
  steps: number;
  /** Frames idling at the far end. */
  stayFrames: number;
}

/**
 * Cycle `loop` of an idle clock started at `startedAt`: each wait and stay a whole number of frames
 * in 2 to 8 s, either side, any number of steps up to the farthest that stays clear of the edges.
 */
export function tripCycle(startedAt: number, loop: number): TripCycle {
  const h = hash2(startedAt, loop);
  return {
    waitFrames: pick(h, 0, IDLE_TRIP.waitFrames),
    side: pick(h, 1, [0, 1]) === 0 ? 'left' : 'right',
    steps: pick(h, 2, IDLE_TRIP.steps),
    stayFrames: pick(h, 3, IDLE_TRIP.waitFrames),
  };
}

/** How many frames a cycle lasts. */
export function cycleLength(c: TripCycle): number {
  return c.waitFrames + 2 * c.steps + c.stayFrames;
}

const idleFrame = (i: number): PoseFrame => IDLE.frames[i % IDLE.frames.length]!;

/** A frame moved `x` px sideways, facing left when `flip`. */
function at(frame: PoseFrame, x: number, flip = false): PoseFrame {
  const moved: PoseFrame = { ...frame, offset: [x, 0] };
  return flip ? { ...moved, flip } : moved;
}

/** Frame `i` of a stop (the wait or the stay): the idle loop, with a sneeze on frames 1 and 2 when sneezing. */
const stopFrame = (i: number, sneezing: boolean): PoseFrame =>
  sneezing && i === 1 ? BREATH : sneezing && i === 2 ? SNEEZE : idleFrame(i);

/** Frame `i` of a cycle: idle in the middle, out, idle over there, back. */
export function cycleFrame(c: TripCycle, i: number, sneezing = false): PoseFrame {
  const { pxPerFrame } = IDLE_TRIP;
  const dir = c.side === 'right' ? 1 : -1;
  const far = dir * pxPerFrame * c.steps;
  if (i < c.waitFrames) return stopFrame(i, sneezing);
  let k = i - c.waitFrames;
  // Out: 4 px a frame, facing the way it goes.
  if (k < c.steps) return at(walkStep(k % 4), dir * pxPerFrame * (k + 1), dir < 0);
  k -= c.steps;
  // There: the idle bob and blink, in front view.
  if (k < c.stayFrames) return at(stopFrame(k, sneezing), far);
  k -= c.stayFrames;
  // Back to the middle, facing it.
  return at(walkStep(k % 4), far - dir * pxPerFrame * (k + 1), dir > 0);
}

/** Every frame of a cycle. */
export function cycleFrames(c: TripCycle, sneezing = false): PoseFrame[] {
  return Array.from({ length: cycleLength(c) }, (_, i) => cycleFrame(c, i, sneezing));
}

/**
 * Where an idle clock is: the cycle and the frame in it. Cycles have different lengths, so this
 * walks them from the start; the last answer is kept, so the next frame continues from there.
 */
let last = { startedAt: Number.NaN, loop: 0, firstFrame: 0 };

function cycleAt(startedAt: number, frame: number): { cycle: TripCycle; i: number } {
  let { loop, firstFrame } = last.startedAt === startedAt && last.firstFrame <= frame ? last : { loop: 0, firstFrame: 0 };
  let cycle = tripCycle(startedAt, loop);
  while (frame >= firstFrame + cycleLength(cycle)) {
    firstFrame += cycleLength(cycle);
    loop++;
    cycle = tripCycle(startedAt, loop);
  }
  last = { startedAt, loop, firstFrame };
  return { cycle, i: frame - firstFrame };
}

/** The frame of the idle trip (a sneezing pet's, 4.10) `elapsedMs` into an idle clock started at `startedAt`. */
export function idleTripFrame(startedAt: number, elapsedMs: number, sneezing = false): PoseFrame {
  const { cycle, i } = cycleAt(startedAt, Math.max(0, Math.floor(elapsedMs / FRAME_MS)));
  return cycleFrame(cycle, i, sneezing);
}

/**
 * True while the idle trip has the pet idling in the middle of the screen, in front view: the wait
 * at the start of each cycle (the birthday cake waits for it, 8.5). Not on the way out or back, nor
 * at the far end.
 */
export function idleTripInMiddle(startedAt: number, elapsedMs: number): boolean {
  const { cycle, i } = cycleAt(startedAt, Math.max(0, Math.floor(elapsedMs / FRAME_MS)));
  return i < cycle.waitFrames;
}

/**
 * The game generates the cycles (`idleTripFrame`). This animation is what it plays from an idle
 * clock started at 0, its first cycles: the gallery plays it, the tests read its frames.
 */
export const IDLE_TRIP_POSE: Animation = {
  name: 'pose.idle.trip',
  frames: Array.from({ length: IDLE_TRIP.sampleCycles }, (_, loop) => cycleFrames(tripCycle(0, loop))).flat(),
};

export const IDLE_TRIP_ANIMATIONS: Animation[] = [IDLE_TRIP_POSE];

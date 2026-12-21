import { FIT_THRESHOLD } from '../sim/constants';
import type { IllnessStat } from '../sim/types';
import type { PaletteKey, Recolor } from './palette';

// Every visual number from docs/spec/7-visuals.md (and the screen layout agreed for milestone 3).

/** Every animation runs at 1 frame per 500 ms (7.1). */
export const FRAME_MS = 500;

/** Logical resolution of the game screen, in pixels. Drawn at an integer scale. */
export const SCREEN_WIDTH = 160;
export const SCREEN_HEIGHT = 144;

/** Every pet layer is drawn in a cell of this size, sharing its origin. */
export const PET_CELL = 32;
/** The pet's origin: the ground point under its feet, in pet-cell coordinates. */
export const PET_ORIGIN = [16, 31] as const;
/** Where the pet's origin sits on the game screen. */
export const PET_SCREEN_ORIGIN = [80, 120] as const;

/**
 * Props (bed, pot, desk...) may be bigger than the pet cell, up to this size [width, height].
 * Scenery may fill the whole screen.
 */
export const PROP_MAX = [64, 48] as const;

/** The transparent pixel in sprite rows. */
export const TRANSPARENT = '.';

/** The light of a cinema screen (7.1), which changes with the film. */
export interface ScreenLight {
  /** The dark room is multiplied by this color, like the night (5.4). */
  filter: string;
  /** The edges of the pet that face the screen. */
  edge: PaletteKey;
  /** The room's own lit edges (`Scenery.lit`): the first row of seats `w`, the second `g`, the last `G`. */
  room: Recolor;
}
export const SCREEN_LIGHTS = {
  cold: { filter: '#bcc0e6', edge: 'c', room: { w: 'c', g: 'C', G: 'x' } },
  white: { filter: '#c4ccea', edge: 'w', room: { w: 'w', g: 'C', G: 'x' } },
  blue: { filter: '#a9b4ee', edge: 'u', room: { w: 'u', g: 'x', G: 'x' } },
  warm: { filter: '#dcd0d2', edge: 'y', room: { w: 'y', g: 'n', G: 'N' } },
} as const satisfies Record<string, ScreenLight>;
export type ScreenLightName = keyof typeof SCREEN_LIGHTS;

/** Visual statuses (7.2). */
export const VISUAL_STATUS = {
  /** Depressed: Happiness below this. */
  depressedBelowHappiness: 2,
  /** Happy: Happiness at or above this. */
  happyFromHappiness: 4,
  /** Blushing: Happiness at or above this. */
  blushFromHappiness: 3,
  /** Fit: Fitness at or above this (same threshold as the fit rules of 4.6). */
  fitFromFitness: FIT_THRESHOLD,
  /** Dirty: Hygiene below this. */
  dirtyBelowHygiene: 2,
  /** Tired: Energy below this. */
  tiredBelowEnergy: 2,
} as const;

/**
 * The idle side trip (7.1): cycles of a wait in the middle, a walk to one side, a stay there and
 * the walk back. A depressed pet stays put (plain idle).
 */
export const IDLE_TRIP = {
  /** The wait in the middle and the stay at the far end: 2 to 8 s, in whole frames. */
  waitFrames: [4, 16],
  /** Walking speed, px per frame (one step). */
  pxPerFrame: 4,
  /**
   * Steps out (and back): from 2 up to the farthest the widest look (the side sweep, the cane, the
   * head shake's cross, shaking 1 px) stays clear of both screen edges: 14 steps, 56 px (tested).
   */
  steps: [2, 14],
  /** Cycles in the sample animation the gallery plays (`pose.idle.trip`). */
  sampleCycles: 12,
} as const;

/**
 * The head shake's cross (5.2) on a lying pet: upright, beside the sulk lines on the head-end side
 * (over the pillow in bed), 2 px from them, its bottom 2 px above theirs. The face side is taken by the Zzz in
 * bed and by the thought bubble in therapy. Offset of the cross from the frame's `sulkLines`.
 */
export const SHAKE_CROSS_BESIDE_SULK_LINES = {
  /** Turned clockwise (in bed, therapy): the head end is on the right. */
  cw: [-12, -1],
  /** Turned counterclockwise (the bench press): the head end is on the left. */
  ccw: [-32, -1],
} as const;

/** How an ill pet looks (7.2), by the stat the illness struck (4.10): green, or flushed with fever. */
export type IllLook = 'green' | 'fever';
export const ILL_LOOKS: Readonly<Record<IllnessStat, IllLook>> = {
  hunger: 'green',
  hygiene: 'green',
  energy: 'fever',
  happiness: 'fever',
};

/**
 * The ill pet's skull (7.2) at the upper left of the head, from its usual place at the upper right,
 * in the poses where something else is already there (the Zzz of the nap, a thought, notes, a board).
 */
export const SKULL_ON_THE_LEFT = [-31, 0] as const;

/**
 * Poses that change with the pet's Art (5.6, 5.8): `pose.<action>.art<n>` from Art n, the highest
 * level first; below them, the plain pose. Pink and gold notes from Art 3, butterflies too at Art 5.
 */
export const ART_POSES = {
  actions: ['arts', 'busking'],
  fromArt: [5, 3],
} as const;

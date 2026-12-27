import type { PoseFrame, PropPart } from '../animation';
import { defineSprite } from '../sprite';
import type { Point } from '../sprite';
import { IDLE } from './gnocchi';
import { SLEEP } from './sleep';

// Petting (spec 4.3, 7.1; the user's choice): each tap on the pet makes it screw its eyes shut and bend its
// knees, and the third one sends a small red heart up from its head. In bed it sleeps on, sinks 1 px and
// smiles. The scene builds these frames from the one the pet's own pose shows (`src/ui/scene.ts`).

/** Origin: its tip. */
export const HEART = defineSprite({
  name: 'prop.heart',
  origin: [3, 6],
  rows: [
    '.kk.kk.', // 0
    'krrkrrk',
    'krwrrrk',
    'krrrrRk',
    '.krrRk.',
    '..kRk..', // 5
    '...k...',
  ],
});

/** Where the heart starts, from the head top: clear of the haircuts, and in bed left of the Zzz. */
const HEART_AWAKE: Point = [0, -7];
const HEART_IN_BED: Point = [-12, -15];

const [UP, DOWN] = IDLE.frames as [PoseFrame, PoseFrame];
const [LYING_X, LYING_Y] = SLEEP.frames[0]!.offset!;

/** The pet standing still, facing the player, where `frame` has it. */
export function standing(frame: PoseFrame): PoseFrame {
  return { ...UP, offset: [frame.offset?.[0] ?? 0, 0] };
}

/** Awake, the reaction to a tap, facing the player where `frame` has it. */
export function petted(frame: PoseFrame): PoseFrame {
  // No dark circles under screwed-shut eyes.
  return { ...DOWN, offset: [frame.offset?.[0] ?? 0, 0], eyes: 'squint', hides: ['darkCircles'] };
}

/** In bed, the reaction to a tap: `frame`'s blanket and Zzz go on, whatever its face was doing. An ill pet doesn't smile (7.2). */
export function pettedInBed(frame: PoseFrame, ill: boolean): PoseFrame {
  const { mouth: _, ...rest } = frame;
  const lying: PoseFrame = { ...rest, eyes: 'closed', offset: [LYING_X, LYING_Y + 1] };
  return ill ? lying : { ...lying, mouth: 'smile' };
}

/** `frame` with the heart, `rise` px up from where it starts. */
export function withHeart(frame: PoseFrame, inBed: boolean, rise: number): PoseFrame {
  const [x, y] = inBed ? HEART_IN_BED : HEART_AWAKE;
  const heart: PropPart = { layer: 'propFront', id: HEART.name, anchor: 'headTop', offset: [x, y - rise] };
  return { ...frame, props: [...(frame.props ?? []), heart] };
}

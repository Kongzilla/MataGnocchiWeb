import { sequence } from '../animation';
import type { Animation, PoseFrame } from '../animation';
import { FRAME_MS } from '../constants';
import { defineSprite } from '../sprite';
import { ARMS, IDLE, LEGS, TRUNK } from './gnocchi';
import { SLEEP } from './sleep';

// The sneeze (spec 7.1, drawing A of the three the user saw): a pet about to fall ill (4.10) sneezes
// about every 10 s, quick and discreet on purpose: the player has to pay attention. A breath with the
// mouth open, then the sneeze, 1 s in all. On its idle trips, it sneezes at each stop (`idleTrip.ts`);
// depressed, it stays put and sneezes every 10 s; in bed, the same.

/** Four tiny drops under the mouth. Origin: the mouth anchor, 1 px above them. */
export const SNEEZE_DROPS = defineSprite({
  name: 'prop.sneeze.drops',
  origin: [4, 0],
  rows: [
    '........', // 18: the mouth
    'c......c',
    '........',
    '.c....c.', // 21
  ],
});

const [UP, DOWN] = IDLE.frames as [PoseFrame, PoseFrame];
export const BREATH: PoseFrame = { ...UP, eyes: 'closed', mouth: 'open' };
/** The head goes down 2 px, the arms 1 (so the cane stays on the ground). */
export const SNEEZE: PoseFrame = {
  body: [{ id: LEGS.name }, { id: TRUNK.name, offset: [0, 2] }, { id: ARMS.name, offset: [0, 1] }],
  eyes: 'squint',
  mouth: 'blow',
  // No dark circles under screwed-shut eyes.
  hides: ['darkCircles'],
  props: [{ layer: 'propFront', id: SNEEZE_DROPS.name, anchor: 'mouth' }],
};

/** What follows the sneeze: 8 s of the usual pose. */
const REST_MS = 16 * FRAME_MS;

/** 20 frames (10 s), looped: a second of idling, the sneeze, then two idle loops. A depressed pet's, which stays put. */
export const SNEEZE_POSE: Animation = {
  name: 'pose.idle.sneeze',
  frames: [UP, DOWN, BREATH, SNEEZE, ...sequence([{ frames: IDLE.frames, ms: REST_MS }])],
};

/** The bed's frames with the blanket down, then up, and no Zzz: it waits for the sneeze to be over. */
const quiet = (f: PoseFrame): PoseFrame => ({ ...f, props: f.props?.filter((p) => !p.id.startsWith('prop.zzz')) });
const BREATHED_OUT = quiet(SLEEP.frames[0]!);
const BREATHED_IN = quiet(SLEEP.frames[2]!);
const [LYING_X, LYING_Y] = BREATHED_OUT.offset!;

/** The same in bed: the mouth opens, then the eyes screw shut and the pet sinks 1 px. */
export const SNEEZE_BED_POSE: Animation = {
  name: 'pose.sleep.sneeze',
  frames: [
    BREATHED_OUT,
    BREATHED_OUT,
    { ...BREATHED_IN, mouth: 'open' },
    {
      ...BREATHED_OUT,
      eyes: 'squint',
      offset: [LYING_X, LYING_Y + 1],
      hides: [...(BREATHED_OUT.hides ?? []), 'darkCircles'],
    },
    ...sequence([{ frames: SLEEP.frames, ms: REST_MS }]),
  ],
};

export const SNEEZE_ANIMATIONS: Animation[] = [SNEEZE_POSE, SNEEZE_BED_POSE];

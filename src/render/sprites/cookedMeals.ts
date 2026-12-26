import { COOKING } from '../../sim/constants';
import type { Animation } from '../animation';
import type { PaletteKey } from '../palette';
import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';
import { ARMS_FORK, ARMS_HOLD, BOWL_OFFSET, FORK, FORK_OFFSET, FORK_RAISED_OFFSET, meal } from './food';

// Eating what the pet has cooked (spec 5.3): one pose per plate, with the salad's arms, the plate in the left hand
// and the fork in the right. In the style of the other meals, not of the kitchen: the shared palette, one shade and
// one highlight. The pasta has an orange edge, since its yellow is close to the pet's own.

/** The food on the plate, whole then bite after bite, for each plate: pasta, with its sauce, with the cheese and the basil. */
const SPAGHETTI: readonly (readonly (readonly string[])[])[] = [
  [
    ['...oooo...', '.ooywyyoo.', 'oywyoyyoyo', 'oyyoyyoyyo'],
    ['..........', '...oooo...', '.ooywyyoo.', 'oyyoyyoyyo'],
    ['..........', '..........', '..oooo....', '.oywyoyoo.'],
    ['..........', '..........', '..........', '...oyyo...'],
  ],
  [
    ['...rrrr...', '.rrrrrrRR.', 'orRrrRrrRo', 'oyyoryyoyo'],
    ['..........', '...rrrr...', '.orrrRrRo.', 'oyyoryyoyo'],
    ['..........', '..........', '..rrRo....', '.oyryoyoo.'],
    ['..........', '..........', '..........', '...orro...'],
  ],
  [
    ['...rLlr...', '.rwrrlrwR.', 'orRwrRrwRo', 'oyyorwyoyo'],
    ['..........', '...rLlr...', '.owrrRwRo.', 'oyyorwyoyo'],
    ['..........', '..........', '..rwLo....', '.oyryoywo.'],
    ['..........', '..........', '..........', '...owro...'],
  ],
];
const PLATE = ['kkkkkkkkkk', 'kwwwwwwwgk', '.kkkkkkkk.'];
/** What is on the fork over the pasta, and what falls at the end. */
const BITS: readonly PaletteKey[] = ['y', 'r', 'r'];
const TWIRLS: readonly (readonly [string, string])[] = [
  ['.o..', 'oyyo'],
  ['.r..', 'oyro'],
  ['.w..', 'oyro'],
];

const origin = [0, 0] as const;

const DISHES = SPAGHETTI.map((stages, i) => {
  const name = `prop.spaghetti.${i + 1}`;
  const bit = BITS[i]!;
  const food = stages.map((rows, n) =>
    defineSprite({ name: `${name}.${n === 0 ? 'full' : `eaten.${n}`}`, origin, rows: [...rows, ...PLATE] }),
  );
  const crumbs: [Sprite, Sprite] = [
    defineSprite({ name: `${name}.crumbs.1`, origin: [1, 0], rows: [`${bit}..`, '...', `..${bit}`] }),
    defineSprite({ name: `${name}.crumbs.2`, origin: [1, 0], rows: ['....', `.${bit}..`, '....', `${bit}..${bit}`] }),
  ];
  const fork = defineSprite({
    name: `${name}.forkRaised`,
    origin: [3, 5],
    rows: [...TWIRLS[i]!, 'GoG.', '.G..', '..G.', '...G'],
  });
  const pose: Animation = {
    name: `pose.cookedMeal.spaghetti.${i + 1}`,
    timedToAction: true,
    frames: meal({
      food,
      durationMs: COOKING.plates[i]!.durationMs,
      crumbs,
      props: (plate, raised) => [
        { layer: 'propFront', id: plate.name, anchor: 'handL', offset: BOWL_OFFSET },
        raised
          ? { layer: 'propFront', id: fork.name, anchor: 'handR', offset: FORK_RAISED_OFFSET }
          : { layer: 'propFront', id: FORK.name, anchor: 'handR', offset: FORK_OFFSET },
      ],
      arms: (raised) => (raised ? ARMS_FORK : ARMS_HOLD),
    }),
  };
  return { sprites: [...food, ...crumbs, fork], pose };
});

export const COOKED_MEAL_SPRITES: Sprite[] = DISHES.flatMap((d) => d.sprites);
export const COOKED_MEAL_ANIMATIONS: Animation[] = DISHES.map((d) => d.pose);

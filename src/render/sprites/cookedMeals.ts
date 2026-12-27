import type { Recipe } from '../../sim';
import { COOKING } from '../../sim/constants';
import type { Animation, PropPart } from '../animation';
import type { PaletteKey } from '../palette';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import {
  ARMS_FORK,
  ARMS_HOLD,
  BOWL_OFFSET,
  FORK,
  FORK_OFFSET,
  FORK_RAISED_OFFSET,
  held,
  meal,
  twoHands,
} from './food';

// Eating what the pet has cooked (spec 5.3): one pose per plate. The spaghetti and the fried rice with the salad's
// arms, the plate or the bowl in the left hand, the fork or the chopsticks in the right; the burger in both hands, like
// the bought one. In the style of the other meals, not of the kitchen: the shared palette, one shade and one highlight.
// The pasta has an orange edge, since its yellow is close to the pet's own.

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

/** The rice in its bowl: plain, with the egg, then golden with its vegetables and the scallions. */
const FRIED_RICE: readonly (readonly (readonly string[])[])[] = [
  [
    ['...wwew...', '.wwewwwwe.', 'wwwwewweww'],
    ['..........', '..wwwew...', '.wewwwwew.'],
    ['..........', '..........', '..wwewww..'],
    ['..........', '..........', '...wew....'],
  ],
  [
    ['...wywe...', '.ywwewyow.', 'wwyowwewyw'],
    ['..........', '..wwywe...', '.wyowweyw.'],
    ['..........', '..........', '..ywwoyw..'],
    ['..........', '..........', '...wye....'],
  ],
  [
    ['...lLlL...', '.eylLloye.', 'eoyeylyoey'],
    ['..........', '..eylLoy..', '.eoyeyloe.'],
    ['..........', '..........', '..eyloye..'],
    ['..........', '..........', '...eoy....'],
  ],
];
const BOWL = ['kkkkkkkkkk', 'kwuwuuwuwk', '.kuwuuwuk.', '..kkkkkk..'];
const GRAINS: readonly PaletteKey[] = ['w', 'y', 'l'];
/** What the chopsticks hold at the mouth. */
const PINCHES = [
  ['wewR...', 'wR..R..'],
  ['wywR...', 'yR..R..'],
  ['lyoR...', 'yR..R..'],
];
const CHOPSTICKS = defineSprite({
  name: 'prop.friedRice.chopsticks',
  origin: [4, 3],
  rows: ['R..R...', '.R..R..', '..R..R.', '...R..R'],
});

/** The burger: its steak, then the tomato and the cheese, then the lettuce and the mustard. */
const BURGER: readonly (readonly (readonly string[])[])[] = [
  [
    ['.kkkkkk.', 'kwooowok', 'kooooonk', 'knNnnNnk', 'kNnnNnNk', 'kooooonk', '.kkkkkk.'],
    ['.kkk....', 'kwok....', 'koook...', 'knNnnk..', 'kNnnNnkk', 'kooooonk', '.kkkkkk.'],
    ['........', '........', 'kkk.....', 'knNkk...', 'kNnnNkk.', 'kooooonk', '.kkkkkk.'],
    ['........', '........', '........', 'kkk.....', 'knNkk...', 'kooookkk', '.kkkkkk.'],
  ],
  [
    ['.kkkkkk.', 'kwooowok', 'kooooonk', 'krRrrrRk', 'kyyyyyyk', 'knNyynNk', 'kooooonk', '.kkkkkk.'],
    ['.kkk....', 'kwok....', 'koook...', 'krRrrk..', 'kyyyyykk', 'knNyynNk', 'kooooonk', '.kkkkkk.'],
    ['........', '........', 'kkk.....', 'krRkk...', 'kyyyykk.', 'knNyynNk', 'kooooonk', '.kkkkkk.'],
    ['........', '........', '........', 'kkk.....', 'kyyk....', 'knNykk..', 'kooookkk', '.kkkkkk.'],
  ],
  [
    ['.kkkkkk.', 'kwooowok', 'kooooonk', 'lLlylLlL', 'krRrrrRk', 'knyyyNnk', 'kooooonk', '.kkkkkk.'],
    ['.kkk....', 'kwok....', 'koook...', 'lLlylk..', 'krRrrrkk', 'knyyyNnk', 'kooooonk', '.kkkkkk.'],
    ['........', '........', 'kkk.....', 'lLlkk...', 'krRrrkk.', 'knyyyNnk', 'kooooonk', '.kkkkkk.'],
    ['........', '........', '........', 'kkk.....', 'lLlk....', 'knyykk..', 'kooookkk', '.kkkkkk.'],
  ],
];
const BUN_BITS: readonly PaletteKey[] = ['o', 'o', 'o'];

const origin = [0, 0] as const;

/** How one dish is eaten: its pictures stage by stage at each plate, over its plate or its bowl, its crumbs, its props. */
interface Eaten {
  recipe: Recipe;
  /** Of its sprites: the bought burger has its own. */
  id: string;
  plates: readonly (readonly (readonly string[])[])[];
  dish?: readonly string[];
  crumbs: readonly PaletteKey[];
  /** The fork or the chopsticks raised with a mouthful, for each plate; and at rest. None: in both hands. */
  tool?: { raised: readonly (readonly string[])[]; origin: Point; atRest: Sprite };
}

const eaten = ({ recipe, id, plates, dish = [], crumbs: bits, tool }: Eaten): { sprites: Sprite[]; poses: Animation[] } => {
  const sprites: Sprite[] = [];
  const poses = plates.map((stages, i): Animation => {
    const name = `prop.${id}.${i + 1}`;
    const bit = bits[i]!;
    const food = stages.map((rows, n) =>
      defineSprite({ name: `${name}.${n === 0 ? 'full' : `eaten.${n}`}`, origin, rows: [...rows, ...dish] }),
    );
    const crumbs: [Sprite, Sprite] = [
      defineSprite({ name: `${name}.crumbs.1`, origin: [1, 0], rows: [`${bit}..`, '...', `..${bit}`] }),
      defineSprite({ name: `${name}.crumbs.2`, origin: [1, 0], rows: ['....', `.${bit}..`, '....', `${bit}..${bit}`] }),
    ];
    const raisedTool =
      tool && defineSprite({ name: `${name}.toolRaised`, origin: tool.origin, rows: [...tool.raised[i]!] });
    sprites.push(...food, ...crumbs, ...(raisedTool ? [raisedTool] : []));
    const inOneHand = (plate: Sprite, raised: boolean): PropPart[] => [
      { layer: 'propFront', id: plate.name, anchor: 'handL', offset: BOWL_OFFSET },
      raised
        ? { layer: 'propFront', id: raisedTool!.name, anchor: 'handR', offset: FORK_RAISED_OFFSET }
        : { layer: 'propFront', id: tool!.atRest.name, anchor: 'handR', offset: FORK_OFFSET },
    ];
    return {
      name: `pose.cookedMeal.${recipe}.${i + 1}`,
      timedToAction: true,
      frames: meal({
        food,
        durationMs: COOKING.plates[i]!.durationMs,
        crumbs,
        props: tool ? inOneHand : held,
        arms: tool ? (raised) => (raised ? ARMS_FORK : ARMS_HOLD) : twoHands,
      }),
    };
  });
  return { sprites, poses };
};

const DISHES = [
  eaten({
    recipe: 'spaghetti',
    id: 'spaghetti',
    plates: SPAGHETTI,
    dish: PLATE,
    crumbs: BITS,
    tool: { raised: TWIRLS.map((twirl) => [...twirl, 'GoG.', '.G..', '..G.', '...G']), origin: [3, 5], atRest: FORK },
  }),
  eaten({ recipe: 'burger', id: 'cookedBurger', plates: BURGER, crumbs: BUN_BITS }),
  eaten({
    recipe: 'friedRice',
    id: 'friedRice',
    plates: FRIED_RICE,
    dish: BOWL,
    crumbs: GRAINS,
    tool: {
      raised: PINCHES.map((pinch) => [...pinch, '..R..R.', '...R..R']),
      origin: [5, 3],
      atRest: CHOPSTICKS,
    },
  }),
];

export const COOKED_MEAL_SPRITES: Sprite[] = [CHOPSTICKS, ...DISHES.flatMap((d) => d.sprites)];
export const COOKED_MEAL_ANIMATIONS: Animation[] = DISHES.flatMap((d) => d.poses);

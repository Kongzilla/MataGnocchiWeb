import type { Animation, PoseFrame, PropPart } from '../animation';
import type { Scenery } from '../scenery';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { ARMS, LEGS, TRUNK } from './gnocchi';

// Gardening (spec 5.6, agreed with the user: a garden full of plants, on the ground and in pots).
// The pet wears a straw hat and works at six places in turn, 4 s each, jumping straight from one to
// the next: it waters the basil pot, the flower pot and the tomatoes, and digs with a trowel in the
// three beds. An orange butterfly (the arts' one) flutters above.
// - The scenery `garden` stands still: a white fence, the lawn, the beds and what grows there.
// - The two big pots are props in front of the pet, so the water falls over their leaves.
// - The can and the trowel are body props under the arms: the hand closes over their handles.
// The can has a right-handed and a left-handed version, like the arms. Nothing covers the eyes or the
// mouth. The cane, the béret and the headband are put aside for the hat.
//
// Keys: k outline, w white, g/G grey (light, dark), l/L green, n/N wood and soil (brown, dark
// brown), e beige (straw), o orange, y yellow, r/R red (terracotta, tomatoes), u blue, c light blue,
// m purple, p pink.

/** A straw hat with a red ribbon. Origin: on the head top. */
export const STRAW_HAT = defineSprite({
  name: 'prop.gardening.hat',
  origin: [14, 7],
  rows: [
    '..........kkkkkkkk..........', // 0
    '........kkeeeeeeeekk........',
    '.......keweeeeeeeeeek.......',
    '.......kweeeeeeeeeeok.......',
    '......keeeeeeeeeeeeeek......',
    '......krrrrrrrrrrrrrrk......', // 5
    '..kkkkkRRRRRRRRRRRRRRkkkkk..',
    '.keeeeeeeeeeeeeeeeeeeeeeeek.',
    'koeoeoeoeoeoeoeoeoeoeoeoeook',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkk.',
  ],
});

/** The right hand held out high, for the watering can. */
export const ARMS_WATER_R = defineSprite({
  name: 'gnocchi.arms.water.r',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 11] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '.............................kk.', // 10
    '............................kwwk',
    '............................kwwk',
    '.............................kk.',
    '............................k...',
    '...........................k....', // 15
    '...........................k....',
    '................................',
    '....k...........................',
    '...k............................',
    '.kk.............................', // 20
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The same, fit. */
export const ARMS_WATER_R_FIT = defineSprite({
  name: 'gnocchi.arms.water.r.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 11] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '.............................kk.', // 10
    '............................kwwk',
    '............................kwwk',
    '............................kkk.',
    '...........................kk...',
    '...........................kk...', // 15
    '...........................kk...',
    '....k......................k....',
    '...kk...........................',
    '..kk............................',
    '.kk.............................', // 20
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** With the left hand. */
export const ARMS_WATER_L = defineSprite({
  name: 'gnocchi.arms.water.l',
  origin: [16, 31],
  anchors: { handL: [1, 11], handR: [30, 21] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '.kk.............................', // 10
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
    '...k............................',
    '....k...........................', // 15
    '....k...........................',
    '................................',
    '...........................k....',
    '............................k...',
    '.............................kk.', // 20
    '............................kwwk',
    '............................kwwk',
    '.............................kk.',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The same, fit. */
export const ARMS_WATER_L_FIT = defineSprite({
  name: 'gnocchi.arms.water.l.fit',
  origin: [16, 31],
  anchors: { handL: [1, 11], handR: [30, 21] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '.kk.............................', // 10
    'kwwk............................',
    'kwwk............................',
    '.kkk............................',
    '...kk...........................',
    '...kk...........................', // 15
    '...kk...........................',
    '....k......................k....',
    '...........................kk...',
    '............................kk..',
    '.............................kk.', // 20
    '............................kwwk',
    '............................kwwk',
    '.............................kk.',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The right hand lifting the trowel out of the soil. */
export const ARMS_DIG_R = defineSprite({
  name: 'gnocchi.arms.dig.r',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 16] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 10
    '................................',
    '................................',
    '................................',
    '................................',
    '.............................kk.', // 15
    '............................kwwk',
    '............................kwwk',
    '....k......................k.kk.',
    '...k............................',
    '.kk.............................', // 20
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The same, fit. */
export const ARMS_DIG_R_FIT = defineSprite({
  name: 'gnocchi.arms.dig.r.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 16] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 10
    '................................',
    '................................',
    '................................',
    '................................',
    '.............................kk.', // 15
    '...........................kkwwk',
    '....k......................kkwwk',
    '...kk......................kkkk.',
    '..kk............................',
    '.kk.............................', // 20
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** With the left hand. */
export const ARMS_DIG_L = defineSprite({
  name: 'gnocchi.arms.dig.l',
  origin: [16, 31],
  anchors: { handL: [1, 16], handR: [30, 21] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 10
    '................................',
    '................................',
    '................................',
    '................................',
    '.kk.............................', // 15
    'kwwk............................',
    'kwwk............................',
    '.kk.k......................k....',
    '............................k...',
    '.............................kk.', // 20
    '............................kwwk',
    '............................kwwk',
    '.............................kk.',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The same, fit. */
export const ARMS_DIG_L_FIT = defineSprite({
  name: 'gnocchi.arms.dig.l.fit',
  origin: [16, 31],
  anchors: { handL: [1, 16], handR: [30, 21] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 10
    '................................',
    '................................',
    '................................',
    '................................',
    '.kk.............................', // 15
    'kwwkk...........................',
    'kwwkk......................k....',
    '.kkkk......................kk...',
    '............................kk..',
    '.............................kk.', // 20
    '............................kwwk',
    '............................kwwk',
    '.............................kk.',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** A blue watering can with a grey handle, held level. */
export const CAN_R = defineSprite({
  name: 'prop.gardening.can.r',
  origin: [0, 0],
  rows: [
    '....kkkk.........', // 0
    '...kGGGGk........',
    '..kGkkkkGk.......',
    '..kGk..kGk.......',
    '.kkGkkkkGk....kk.',
    'kcuuuuuuukk..kuuk', // 5
    'kcuuuuuuuuk.kuuuk',
    'kcuuuuuuuuukuukk.',
    'kuuuuuuuuuuuuk...',
    'kuuuuuuuuuukk....',
    'kuuuuuuuuuk......', // 10
    '.kkkkkkkkk.......',
  ],
});

/** The same, in the left hand. */
export const CAN_L = defineSprite({
  name: 'prop.gardening.can.l',
  origin: [0, 0],
  rows: [
    '.........kkkk....', // 0
    '........kGGGGk...',
    '.......kGkkkkGk..',
    '.......kGk..kGk..',
    '.kk....kGkkkkGkk.',
    'kuuk..kkuuuuuuuck', // 5
    'kuuuk.kuuuuuuuuck',
    '.kkuukuuuuuuuuuck',
    '...kuuuuuuuuuuuuk',
    '....kkuuuuuuuuuuk',
    '......kuuuuuuuuuk', // 10
    '.......kkkkkkkkk.',
  ],
});

/** Tilted, pouring. */
export const CAN_POUR_R = defineSprite({
  name: 'prop.gardening.can.pour.r',
  origin: [0, 0],
  rows: [
    '....kkk...........', // 0
    '...kGGGkk.........',
    '..kGk.kGGk........',
    '..kGk..kkGk.......',
    '.kkGkkk..kGk......',
    'kcuuuuukkkGk......', // 5
    'kcuuuuuuuukk......',
    '.kcuuuuuuuuuk.....',
    '.kuuuuuuuuuukk....',
    '..kuuuuuukkuuuk...',
    '...kuuuukk.kkuuk..', // 10
    '....kkkk....kkuuk.',
    '..............kuuk',
    '..............kkkk',
  ],
});

/** The same, in the left hand. */
export const CAN_POUR_L = defineSprite({
  name: 'prop.gardening.can.pour.l',
  origin: [0, 0],
  rows: [
    '...........kkk....', // 0
    '.........kkGGGk...',
    '........kGGk.kGk..',
    '.......kGkk..kGk..',
    '......kGk..kkkGkk.',
    '......kGkkkuuuuuck', // 5
    '......kkuuuuuuuuck',
    '.....kuuuuuuuuuck.',
    '....kkuuuuuuuuuuk.',
    '...kuuukkuuuuuuk..',
    '..kuukk.kkuuuuk...', // 10
    '.kuukk....kkkk....',
    'kuuk..............',
    'kkkk..............',
  ],
});

/** Water falling from the spout. */
export const DROPS_1 = defineSprite({
  name: 'prop.gardening.drops.1',
  origin: [0, 0],
  rows: [
    '..c.......', // 0
    '..u.....c.',
    '.....c..u.',
    '.....u....',
    '..........',
    '.c........', // 5
    '.u....c...',
    '......u...',
    '........c.',
    '....c...u.',
    '....u.....', // 10
    '..c.......',
    '..u.......',
    '..........',
  ],
});

/** Further down. */
export const DROPS_2 = defineSprite({
  name: 'prop.gardening.drops.2',
  origin: [0, 0],
  rows: [
    '..........', // 0
    '........c.',
    '....c...u.',
    '....u.....',
    '..c.......',
    '..u.......', // 5
    '..c.......',
    '..u.....c.',
    '.....c..u.',
    '.....u....',
    '..........', // 10
    '.c........',
    '.u....c...',
    '......u...',
  ],
});

/** A trowel, its blade down: the hand goes over the middle of its red handle. */
export const TROWEL = defineSprite({
  name: 'prop.gardening.trowel',
  origin: [0, 0],
  rows: [
    '..kk..', // 0
    '.krrk.',
    '.krRk.',
    '.krRk.',
    '.krRk.',
    '.krRk.', // 5
    '.krRk.',
    '.krRk.',
    '..kk..',
    '..GG..',
    '.kkkk.', // 10
    'kwgggk',
    'kwgggk',
    'kwgggk',
    '.kwgk.',
    '..kk..', // 15
  ],
});

/** The soil around the blade. */
export const SOIL_MOUND = defineSprite({
  name: 'prop.gardening.soil',
  origin: [0, 0],
  rows: [
    '...NN.NN..', // 0
    '.NNnNnnNN.',
    'NnnNnnnNnN',
  ],
});

/** Clods flying as the trowel comes out. */
export const SOIL_CLODS = defineSprite({
  name: 'prop.gardening.soil.clods',
  origin: [0, 0],
  rows: [
    '..N......n...', // 0
    '.........N...',
    'n......n....N',
    '....N........',
    '.....NN.NN...',
    '...NNnNnnNN..', // 5
    '..NnnNnnnNnN.',
  ],
});

/** Sparkles on a plant that has just had its water. */
export const GLINTS = defineSprite({
  name: 'prop.gardening.glints',
  origin: [0, 0],
  rows: [
    '.....................', // 0
    '.....................',
    '...y.............y...',
    '...y............ywy..',
    '.yywyy...........y...',
    '...y.................', // 5
    '...y.................',
    '.....................',
    '.....................',
    '...........y......y..',
    '..........ywy.....y..', // 10
    '...........y....yywyy',
    '..................y..',
    '..................y..',
    '.....................',
  ],
});

/** A bushy basil in a terracotta pot. Origin: the middle of its bottom row. */
export const BASIL_POT = defineSprite({
  name: 'prop.gardening.pot.basil',
  origin: [12, 24],
  rows: [
    '...........kkk...........', // 0
    '..........kllLk..........',
    '.........klLLLLk.........',
    '........kklLLLLkkk.......',
    '.......klkLLLLLklLk......',
    '......klLLkLLLkLLLLk.....', // 5
    '......klLLLkkklLLLLk.....',
    '......kLLLLLkkLLLLLk.....',
    '.....kkkLLLkkkkLLLkk.....',
    '....kllLkkkllLkkkklLk....',
    '...klLLLLklLLLLklLLLLk...', // 10
    '...kkkLLLklLLLLklLLkkk...',
    '..klLLkLLkLLLLLkLLklLLk..',
    '..kLLLkLk.kLLLk.kLkLLLk..',
    '..kLLLkk...kkk...kkLLLk..',
    '...kkkkkkkkkkkkkkkkkkk...', // 15
    '...koooooooooooooorrRk...',
    '...krrrrrrrrrrrrrrrRRk...',
    '....kkkkkkkkkkkkkkkkk....',
    '....korrrrrrrrrrrrrRk....',
    '....korrrrrrrrrrrrRRk....', // 20
    '.....korrrrrrrrrrrRk.....',
    '.....korrrrrrrrrrRRk.....',
    '......krrrrrrrrrRRk......',
    '......kkkkkkkkkkkkk......',
  ],
});

/** Tulips in a blue pot. Origin: the middle of its bottom row. */
export const FLOWER_POT = defineSprite({
  name: 'prop.gardening.pot.flowers',
  origin: [12, 26],
  rows: [
    '..........k.k.k..........', // 0
    '..........krkrk..........',
    '..........krrRk..........',
    '..........krrRk..........',
    '.....k.k.k.kkk...........',
    '.....kykyk..L...k.k.k....', // 5
    '.....kyyok..L...kpkpk....',
    '.....kyyok..L...kppmk....',
    '......kkk...L...kppmk....',
    '......lL....L....kkk.....',
    '....L.lL....L.....L.L....', // 10
    '.....L.L....L....lLL.....',
    '.....L.L.l..L..l.lLL.....',
    '......LLll..L..ll.L......',
    '.......Lll..L..llLL......',
    '.......L.l..L..l.LL......', // 15
    '.......LLl..L..lL.L......',
    '...kkkkkkkkkkkkkkkkkkk...',
    '...kccccccccccccccuumk...',
    '...kuuuuuuuuuuuuuuummk...',
    '....kkkkkkkkkkkkkkkkk....', // 20
    '....kcuuuuuuuuuuuuumk....',
    '....kcuuuuuuuuuuuummk....',
    '.....kcuuuuuuuuuuumk.....',
    '.....kcuuuuuuuuuummk.....',
    '......kuuuuuuuuummk......', // 25
    '......kkkkkkkkkkkkk......',
  ],
});

/** The lawn, with grass tufts. */
export const GARDEN_LAWN = defineSprite({
  name: 'scenery.garden.lawn',
  origin: [0, 0],
  rows: [
    'LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', // 0
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLlLlllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'lllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 5
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllLlLlllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'lllllLllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 10
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLlLlll',
    'llllllllllllllllllllllllllllLlLllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLllll',
    'lllllllllllllllllllllllllllllLllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLlLlllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'lllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 15
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLlLlllllllllllllllllllllllllllllll',
    'lllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllLlLlllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'lllllllllllllllllllllllllllllllllllllllllllllllllllllllllLllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 20
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'lllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLlLllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLlllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 25
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 30
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllLlLlllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llLlLllllllllllllllllllllllllllllllLllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 35
    'lllLllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLlLlllllllllllllllllllllLlLlllllll',
    'lllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLlllllllllllllllllllllllLllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  ],
});

/** A white picket fence. */
export const GARDEN_FENCE = defineSprite({
  name: 'scenery.garden.fence',
  origin: [0, 0],
  rows: [
    '.....k...........k...........k...........k...........k...........k...........k...........k...........k...........k...........k...........k...........k..........', // 0
    '....kwk.........kwk.........kwk.........kwk.........kwk.........kwk.........kwk.........kwk.........kwk.........kwk.........kwk.........kwk.........kwk.........',
    '...kwwwk.......kwwwk.......kwwwk.......kwwwk.......kwwwk.......kwwwk.......kwwwk.......kwwwk.......kwwwk.......kwwwk.......kwwwk.......kwwwk.......kwwwk.......k',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw', // 5
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    'wwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkw',
    'wwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkw', // 10
    'ggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw', // 15
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    'wwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkw',
    'wwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkwwwwgkwwwwwkw',
    'ggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkwwwwgkgggggkw', // 20
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw',
    '..kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kwwwwgk.....kw', // 25
  ],
});

/** A small bed of soil. */
export const GARDEN_BED = defineSprite({
  name: 'scenery.garden.bed',
  origin: [0, 0],
  rows: [
    '..NNNNNNNNNNNNNNNNNNNNNNNNNNNNNN..', // 0
    '.NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN.',
    'NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN',
    'NnnnnnnNNNNnnnnNNNNnnnnNNNNnnnnnnN',
    'NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN',
    'NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN', // 5
    'NNnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNNN',
    '.NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN.',
    '..NNNNNNNNNNNNNNNNNNNNNNNNNNNNNN..',
  ],
});

/** The wide one in front. */
export const GARDEN_BED_WIDE = defineSprite({
  name: 'scenery.garden.bed.wide',
  origin: [0, 0],
  rows: [
    '..NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN..', // 0
    '.NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN.',
    'NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN',
    'NnnnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnnnN',
    'NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN',
    'NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN', // 5
    'NnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnN',
    'NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN',
    'NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN',
    'NnnnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnNNNNnnnnnnN',
    'NnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnN', // 10
    'NNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNN',
    '.NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN.',
    '..NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN..',
  ],
});

/** A lettuce. */
export const GARDEN_LETTUCE = defineSprite({
  name: 'scenery.garden.lettuce',
  origin: [0, 0],
  rows: [
    '...kkkkkkk...', // 0
    '.kkllLllLlkk.',
    'kllLlllllLllk',
    'klLllLlLllLlk',
    'kllLllLllLllk',
    '.kLllLLLllLk.', // 5
    '..kkLLLLLkk..',
    '....kkkkk....',
  ],
});

/** A carrot coming out of the soil. */
export const GARDEN_CARROT = defineSprite({
  name: 'scenery.garden.carrot',
  origin: [0, 0],
  rows: [
    '.l..l..l.', // 0
    'lLl.L.lLl',
    '.lLlLlLl.',
    '..lLLLl..',
    '..kkkkk..',
    '.koyoork.', // 5
    '.koooork.',
    '..koork..',
  ],
});

/** A strawberry plant. */
export const GARDEN_STRAWBERRY = defineSprite({
  name: 'scenery.garden.strawberry',
  origin: [0, 0],
  rows: [
    '...kkkkkk...', // 0
    '.kkLlLLlLkk.',
    'kLlLLlLLLlLk',
    'krrLlLLLrrLk',
    'krRkrrLkrRLk',
    '.kkkrRLkkkk.', // 5
    '...kkkkkk...',
  ],
});

/** A clump of flowers. */
export const GARDEN_DAISIES = defineSprite({
  name: 'scenery.garden.daisies',
  origin: [0, 0],
  rows: [
    '..pp....ww..', // 0
    '.pyyp..wyyw.',
    '.pyyp..wyyw.',
    '..pp.mm.ww..',
    '..L.myym.L..',
    '..L.myym.L..', // 5
    '..lLLmmlLl..',
    '...lLLLLl...',
    '....LLLL....',
  ],
});

/** A sunflower taller than the fence. Its foot is its bottom row. */
export const GARDEN_SUNFLOWER = defineSprite({
  name: 'scenery.garden.sunflower',
  origin: [0, 0],
  rows: [
    '.................', // 0
    '.....kkk.kkk.....',
    '....kyyykyyyk....',
    '....kyyykyyyk....',
    '..kk.koooook.kk..',
    '.kyykooNNNookyyk.', // 5
    '.kyyooNnnNNooyyk.',
    '.kyyoNnnnnNNoyyk.',
    '..kkoNnnnnNNokk..',
    '.kyyoNNnnNNNoyyk.',
    '.kyyooNNNNNooyyk.', // 10
    '.kyykooNNNookyyk.',
    '..kk.koooook.kk..',
    '....kyyykyyyk....',
    '....kyyykyyyk....',
    '.....kkklkkk.....', // 15
    '........lL.......',
    '........lL.......',
    '........lL.......',
    '........lL.......',
    '........lL.......', // 20
    '........lL.......',
    '........lL.......',
    '........lL.......',
    '........lL.......',
    '..kkkk..lL.......', // 25
    '.klLLLk.lL.......',
    '..kLLLLklL.......',
    '...kkkk.lL.......',
    '........lL.......',
    '........lL.......', // 30
    '........lL..kkkk.',
    '........lL.kLLLlk',
    '........lLkLLLLk.',
    '........lL.kkkk..',
    '........lL.......', // 35
    '........lL.......',
    '........lL.......',
    '........lL.......',
    '........lL.......',
    '........lL.......', // 40
    '........lL.......',
    '........lL.......',
    '........lL.......',
    '........lL.......',
    '........lL.......', // 45
  ],
});

/** Tomatoes on a stake, in a mound of soil. Its foot is its bottom row. */
export const GARDEN_TOMATOES = defineSprite({
  name: 'scenery.garden.tomatoes',
  origin: [0, 0],
  rows: [
    '...............nN..............', // 0
    '...............nN..............',
    '...............nN..............',
    '...............nN..............',
    '...............nN..............',
    '...............nN..............', // 5
    '...............nN..............',
    '...............nN..............',
    '...............nN..............',
    '.............kkkN..............',
    '............kllLk..............', // 10
    '...........klLLLLk.............',
    '...........klLLLLk.............',
    '...........kLLLLLk.............',
    '............kLLLk..kkkk........',
    '.............kkkN.kLrLrk.......', // 15
    '..............LnN.kwrrRk.......',
    '..........kkkkLnN.krrRRk.......',
    '.........kLrLrknN..kkkkkk......',
    '.........kwrrRknN....kllLk.....',
    '.......kkkrrRRknN...klLLLLk....', // 20
    '......kllLkkkkLnN...klLLLLk....',
    '.....klLLLLk..LnN...kLLLLLk....',
    '.....klLLLLk..LnNkkk.kLLLk.....',
    '.....kLLLLLk..LnkllLk.kkk......',
    '......kLLLk...LklLLLLkkkk......', // 25
    '.......kkk....LklLLLkLoLok.....',
    '...kkkk....kkkLkLLLLkwoork.....',
    '..kLrLrk..kllLknkLLLkoorrk.....',
    '..kwrrRk.klLLLLkNkkk.kkkk......',
    '..krrRRk.klLLLLkN....kkk.......', // 30
    '...kkkk..kLLLLLkN...kllLk......',
    '.......kkkkLLLknN..klLLLLk.....',
    '......kllLkkkkLnN..klLLLLk.....',
    '.....klLLLLk..LnN..kLLLLLk.....',
    '.....klLLLLk..LnN...kLLLk......', // 35
    '.....kLLLLLk..LnN...kkkk.......',
    '......kkkkk...LnN..kLlLlk......',
    '.....kLrLrk...LnN..kwllLk......',
    '.....kwrrRk...LnN..kllLLk......',
    '.....krrRRk...LnN...kkkk.......', // 40
    '.....NkkkkNNNNLnNNNNNNNNNN.....',
    '..NNnnnnnnnnnnLnNnnnnnnnnnnNN..',
    '.NnnnnnnnnnnnnnnnnnnnnnnnnnnnN.',
    '.NNNnnnnnnnnnnnnnnnnnnnnnnnNNN.',
    '..NNNNNNNNNNNNNnNNNNNNNNNNNNN..', // 45
    '.....NNNNNNNNNNNNNNNNNNNNN.....',
  ],
});

/** A little pot of flowers hung on the fence. */
export const GARDEN_HANGING_POT = defineSprite({
  name: 'scenery.garden.hangingPot',
  origin: [0, 0],
  rows: [
    '..rr...yy..', // 0
    '.ryyr.yooy.',
    'l.rrl.lyyl.',
    '.lLlLlLlLl.',
    'lLLlLLLlLLl',
    'kkkkkkkkkkk', // 5
    'kooooooorrk',
    '.krrrrrrRk.',
    '.krrrrrrRk.',
    '..kkkkkkk..',
  ],
});

export const GARDENING_SPRITES = [
  STRAW_HAT,
  ARMS_WATER_R,
  ARMS_WATER_R_FIT,
  ARMS_WATER_L,
  ARMS_WATER_L_FIT,
  ARMS_DIG_R,
  ARMS_DIG_R_FIT,
  ARMS_DIG_L,
  ARMS_DIG_L_FIT,
  CAN_R,
  CAN_L,
  CAN_POUR_R,
  CAN_POUR_L,
  DROPS_1,
  DROPS_2,
  TROWEL,
  SOIL_MOUND,
  SOIL_CLODS,
  GLINTS,
  BASIL_POT,
  FLOWER_POT,
  GARDEN_LAWN,
  GARDEN_FENCE,
  GARDEN_BED,
  GARDEN_BED_WIDE,
  GARDEN_LETTUCE,
  GARDEN_CARROT,
  GARDEN_STRAWBERRY,
  GARDEN_DAISIES,
  GARDEN_SUNFLOWER,
  GARDEN_TOMATOES,
  GARDEN_HANGING_POT,
];

// ---------- the garden ----------

/** A plant whose bottom row stands on screen row `foot`, centered on column `x`. */
const planted = (sprite: Sprite, x: number, foot: number) => ({
  id: sprite.name,
  x: x - (sprite.width >> 1),
  y: foot - sprite.height + 1,
});

export const GARDEN: Scenery = {
  name: 'garden',
  layers: [
    {
      depth: 'back',
      items: [
        { id: GARDEN_FENCE.name, x: 0, y: 80 },
        planted(GARDEN_HANGING_POT, 41, 99),
        planted(GARDEN_HANGING_POT, 113, 99),
        { id: GARDEN_LAWN.name, x: 0, y: 104 },
        planted(GARDEN_SUNFLOWER, 10, 108),
        planted(GARDEN_SUNFLOWER, 150, 108),
        { id: GARDEN_BED.name, x: 35, y: 107 },
        planted(GARDEN_STRAWBERRY, 56, 112),
        { id: GARDEN_BED.name, x: 91, y: 107 },
        planted(GARDEN_DAISIES, 103, 112),
        planted(GARDEN_TOMATOES, 80, 121),
        { id: GARDEN_BED_WIDE.name, x: 35, y: 126 },
        planted(GARDEN_LETTUCE, 46, 136),
        planted(GARDEN_CARROT, 60, 136),
        planted(GARDEN_CARROT, 94, 136),
        planted(GARDEN_LETTUCE, 109, 136),
      ],
    },
  ],
};

// ---------- the pose ----------

/** The two big pots at the sides, in front of the pet. */
const POTS: readonly PropPart[] = [
  { layer: 'propFront', id: BASIL_POT.name, anchor: 'ground', offset: [-59, 13] },
  { layer: 'propFront', id: FLOWER_POT.name, anchor: 'ground', offset: [59, 13] },
];

/** A place in the garden: where the pet stands, from its usual spot, and the hand it works with. */
interface Place {
  stands: Point;
  hand: 'l' | 'r';
}
const TOOLS = {
  r: { water: ARMS_WATER_R, can: CAN_R, pour: CAN_POUR_R, dig: ARMS_DIG_R },
  l: { water: ARMS_WATER_L, can: CAN_L, pour: CAN_POUR_L, dig: ARMS_DIG_L },
} as const;
/** The left edge of something `width` wide, starting `x` px from the pet's middle on the hand's side. */
const beside = (hand: Place['hand'], x: number, width: number): number => (hand === 'r' ? x : -x - width);

const working = (
  { stands }: Place,
  arms: Sprite,
  sink: number,
  tool: { sprite: Sprite; offset: Point },
  props: readonly PropPart[],
  blink: boolean,
): PoseFrame => ({
  body: [
    { id: LEGS.name },
    { id: TRUNK.name, offset: [0, sink] },
    { id: tool.sprite.name, offset: tool.offset, prop: true },
    { id: arms.name, offset: [0, sink] },
  ],
  eyes: blink ? 'closed' : 'open',
  offset: stands,
  hides: ['cane', 'beret', 'headband'],
  skull: [2, -1], // clear of the straw hat's brim
  props: [{ layer: 'front', id: STRAW_HAT.name, anchor: 'headTop' }, ...POTS, ...props],
});

/** 8 frames (4 s): the can held level, 3 s of water, then the plant glints. */
const watering = (place: Place, glints: Point): PoseFrame[] =>
  Array.from({ length: 8 }, (_, i) => {
    const pours = i > 0 && i < 7;
    const { water, can, pour } = TOOLS[place.hand];
    const sprite = pours ? pour : can;
    const drops: PropPart = {
      layer: 'propFront',
      id: (i % 2 ? DROPS_1 : DROPS_2).name,
      anchor: 'origin',
      offset: [beside(place.hand, 23, DROPS_1.width), -8],
    };
    const shine: PropPart = { layer: 'propFront', id: GLINTS.name, anchor: 'ground', offset: glints };
    return working(
      place,
      water,
      0,
      { sprite, offset: [beside(place.hand, 11, sprite.width), -22] },
      pours ? [drops] : i === 7 ? [shine] : [],
      i === 4,
    );
  });

/** 8 frames (4 s): the trowel goes into the soil and comes out, clods flying. */
const digging = (place: Place): PoseFrame[] =>
  Array.from({ length: 8 }, (_, i) => {
    const down = i % 2 === 1;
    const soil: PropPart = {
      layer: 'propFront',
      id: (down ? SOIL_MOUND : SOIL_CLODS).name,
      anchor: 'origin',
      offset: down ? [beside(place.hand, 9, SOIL_MOUND.width), 0] : [beside(place.hand, 7, SOIL_CLODS.width), -4],
    };
    return working(
      place,
      down ? ARMS : TOOLS[place.hand].dig,
      down ? 1 : 0,
      { sprite: TROWEL, offset: [beside(place.hand, 11, TROWEL.width), down ? -13 : -19] },
      i === 0 ? [] : [soil],
      i === 6,
    );
  });

/** The butterfly's loop above the garden, from the ground point: 16 frames, a beat every other one. */
const FLIGHT: readonly Point[] = [
  [20, -58],
  [26, -62],
  [33, -60],
  [38, -55],
  [36, -50],
  [29, -52],
  [22, -56],
  [14, -60],
  [6, -63],
  [-3, -62],
  [-10, -57],
  [-13, -51],
  [-8, -48],
  [0, -50],
  [8, -53],
  [14, -55],
];
const butterfly = (i: number): PropPart => ({
  layer: 'propFront',
  id: `prop.arts.butterfly.orange${i % 2 ? '.beat' : ''}`,
  anchor: 'ground',
  offset: FLIGHT[i % FLIGHT.length]!,
});

/** 48 frames (24 s): the six places in turn. */
export const GARDENING_POSE: Animation = {
  name: 'pose.gardening',
  scenery: GARDEN.name,
  frames: [
    ...watering({ stands: [-31, -2], hand: 'l' }, [-70, -10]), // the basil pot
    ...digging({ stands: [-14, 7], hand: 'r' }), // the wide bed
    ...watering({ stands: [31, -2], hand: 'r' }, [49, -14]), // the flower pot
    ...digging({ stands: [-50, -8], hand: 'r' }), // the strawberries
    ...watering({ stands: [31, -4], hand: 'l' }, [-10, -34]), // the tomatoes
    ...digging({ stands: [50, -8], hand: 'l' }), // the flower bed
  ].map((f, i) => ({ ...f, props: [...f.props!, butterfly(i)] })),
};

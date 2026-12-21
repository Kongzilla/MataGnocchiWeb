import type { Animation, PoseFrame, PropPart } from '../animation';
import { PET_SCREEN_ORIGIN } from '../constants';
import type { Scenery } from '../scenery';
import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';
import { LEGS, TRUNK } from './gnocchi';
import { ARMS_SIT } from './healing';
import { SPARKLES_1, SPARKLES_2 } from './vitamins';

// Barber (spec 5.9, agreed with the user): the pet sits in a red barber chair, facing us. Behind it, the
// hairdresser: a square ravioli with a slick side parting, a curled mustache, a white coat and a bow
// tie. It cuts, bits of hair flying, then dries the hair, the pet's eyes screwed shut.
// - The scenery `barbershop` stands still: the floor, the sink, the shampoos on their shelf, and the
//   mirror. The mirror is away from the pet and only shows plain stripes of light, never the pet.
// - The hairdresser and the chair are props on the ground, so they don't move in the head shake. Its
//   coat and its feet show around the chair; its arms come round the chair's back.
// - The pet keeps its own haircut to the end: the new one shows when the action ends (5.9).
// Nothing covers the eyes or the mouth. The cane, the béret and the headband are put aside.
//
// Keys: k outline, w white, g/G grey (metal), n/N brown (hair, wood), e beige (pasta, tiles),
// r/R/o chair (red, dark red, orange highlight), c light blue (glass, air), m purple, l green, p pink.

/** A checkered floor. */
export const SHOP_FLOOR = defineSprite({
  name: 'scenery.barbershop.floor',
  origin: [0, 0],
  rows: [
    'gggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg', // 0
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww', // 5
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee', // 10
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee',
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee',
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee',
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee',
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee', // 15
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee',
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee',
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee',
    'wwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww', // 20
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww', // 25
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
    'eeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwwweeeeeeeeeeeeeeeewwwwwwwwwwwwwwww',
  ],
});

/** A sink with its tap. */
export const SHOP_SINK = defineSprite({
  name: 'scenery.barbershop.sink',
  origin: [0, 0],
  rows: [
    '...........Ggggggg........', // 0
    '...........GgggggGG.......',
    '...........Gg....GG.......',
    '...........Gg....GG.......',
    '...........kk.............',
    '...........ww.............', // 5
    '...........ww.............',
    '...........ww.............',
    '...........ww.............',
    'kkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kkkkggggggggggggggggggkkkk',
    '..kwwwwwwwwwwwwwwwwwwwwk..',
    '..kwwwwwwwwwwwwwwwwwwwwk..',
    '...kwwwwwwwwwwwwwwwwwwk...', // 15
    '...kwwwwwwwwwwwwwwwwwwk...',
    '....kwwwwwwwwwwwwwwwwk....',
    '.....kwwwwwwwwwwwwwwk.....',
    '......kkwwwwwwwwwwkk......',
    '........kkkkkkkkkk........', // 20
    '..........................',
    '..........................',
    '..........................',
  ],
});

/** A wooden shelf. */
export const SHOP_SHELF = defineSprite({
  name: 'scenery.barbershop.shelf',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** A purple shampoo. */
export const SHOP_BOTTLE_1 = defineSprite({
  name: 'scenery.barbershop.bottle.1',
  origin: [0, 0],
  rows: [
    '..kkk..', // 0
    '..kkk..',
    '..kkk..',
    'kkkkkkk',
    'kmmmmmk',
    'kmmmmmk', // 5
    'kmwwwmk',
    'kmwwwmk',
    'kmwwwmk',
    'kmmmmmk',
    'kmmmmmk', // 10
    'kkkkkkk',
  ],
});

/** A small light-blue one. */
export const SHOP_BOTTLE_2 = defineSprite({
  name: 'scenery.barbershop.bottle.2',
  origin: [0, 0],
  rows: [
    '..GGG..', // 0
    '..GGG..',
    '..GGG..',
    'kkkkkkk',
    'kccccck',
    'kccccck', // 5
    'kcwwwck',
    'kcwwwck',
    'kcwwwck',
    'kkkkkkk',
  ],
});

/** A tall pink one. */
export const SHOP_BOTTLE_3 = defineSprite({
  name: 'scenery.barbershop.bottle.3',
  origin: [0, 0],
  rows: [
    '..kkk..', // 0
    '..kkk..',
    '..kkk..',
    'kkkkkkk',
    'kpppppk',
    'kpppppk', // 5
    'kpwwwpk',
    'kpwwwpk',
    'kpwwwpk',
    'kpppppk',
    'kpppppk', // 10
    'kpppppk',
    'kkkkkkk',
  ],
});

/** An oval mirror in a wooden frame: plain glass with stripes of light. */
export const SHOP_MIRROR = defineSprite({
  name: 'scenery.barbershop.mirror',
  origin: [0, 0],
  rows: [
    '............kkkkkk............', // 0
    '..........kknnnnnnkk..........',
    '........kknnnnnnnnnnkk........',
    '.......kknnnccccccnnnkk.......',
    '......knnnccccccccccnnnk......',
    '.....kknnccccccccccccnnkk.....', // 5
    '.....knnccccccccccccccnnk.....',
    '....knnccccccccccccccccnnk....',
    '...knnncccccccccccccccwnnnk...',
    '...knncccccccccccccccwwwnnk...',
    '..knnnccccccccccccccwwwwnnnk..', // 10
    '..knnccccccccccccccwwwwwwnnk..',
    '..knncccccccccccccwwwwwwwnnk..',
    '.knncccccccccccccwwwwwwwwcnnk.',
    '.knnccccccccccccwwwwwwwwccnnk.',
    '.knncccccccccccwwwwwwwwcccnnk.', // 15
    '.knnccccccccccwwwwwwwwccccnnk.',
    'knnccccccccccwwwwwwwwcccccwnnk',
    'knncccccccccwwwwwwwwcccccwwnnk',
    'knnccccccccwwwwwwwwcccccwwwnnk',
    'knncccccccwwwwwwwwcccccwwwcnnk', // 20
    'knnccccccwwwwwwwwcccccwwwccnnk',
    'knncccccwwwwwwwwcccccwwwcccnnk',
    'knnccccwwwwwwwwcccccwwwccccnnk',
    'knncccwwwwwwwwcccccwwwcccccnnk',
    'knnccwwwwwwwwcccccwwwccccccnnk', // 25
    'knncwwwwwwwwcccccwwwcccccccnnk',
    'knnwwwwwwwwcccccwwwccccccccnnk',
    'knnwwwwwwwcccccwwwcccccccccnnk',
    '.knnwwwwwcccccwwwcccccccccnnk.',
    '.knnwwwwcccccwwwccccccccccnnk.', // 30
    '.knnwwwcccccwwwcccccccccccnnk.',
    '.knnwwcccccwwwccccccccccccnnk.',
    '..knncccccwwwccccccccccccnnk..',
    '..knnccccwwwcccccccccccccnnk..',
    '..knnnccwwwcccccccccccccnnnk..', // 35
    '...knncwwwccccccccccccccnnk...',
    '...knnnwwccccccccccccccnnnk...',
    '....knnwcccccccccccccccnnk....',
    '.....knnccccccccccccccnnk.....',
    '.....kknnccccccccccccnnkk.....', // 40
    '......knnnccccccccccnnnk......',
    '.......kknnnccccccnnnkk.......',
    '........kknnnnnnnnnnkk........',
    '..........kknnnnnnkk..........',
    '............kkkkkk............', // 45
  ],
});

/** The hairdresser: a square ravioli, side parting and curled mustache. */
export const BARBER_HEAD = defineSprite({
  name: 'prop.barber.head',
  origin: [0, 0],
  rows: [
    '.......kkkkkkkkkkkk.......', // 0
    '.....kkNNNNNNNNNNNNkkk....',
    '....kNNnnnNNNNNNNNNNNNk...',
    '..kkNNnNNNNNNNkNNNNNNNNk..',
    '.kekNNNNNNNNkkekkNNNNNNkk.',
    'keekNNNkkkkkeeeeekkkNNNkek', // 5
    'keekNNkeeeeeeeeeeeeekNNkek',
    '.kekNkeeeeeeeeeeeeeeekNkk.',
    '.kekkeeeeeeeeeeeeeeeeekkk.',
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    'keeeeeeeeeeeeeeeeeeeeeeeek', // 10
    '.keeeeeeeeeeeeeeeeeeeeeek.',
    '.keeeeeeeeeeeeeeeeeeeeeek.',
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    '.keeeeeekeeeeeeeekeeeeeek.', // 15
    '.keeeeeekeeeeeeeekeeeeeek.',
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    'keeeeppeeeeeeeeeeeeppeeeek',
    '.keeeNeeeeeeeeeeeeeeNeeek.',
    '.keeeNNeeNNNeeNNNeeNNeeek.', // 20
    'keeeeeNNNNNNNNNNNNNNeeeeek',
    'keeeeeeeNNNNeeNNNNeeeeeeek',
    '.keeeeeeeeeekkeeeeeeeeeek.',
    '.keeeeeeeeeeeeeeeeeeeeeek.',
    'keeeeeeeeeeeeeeeeeeeeeeeek', // 25
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    '.kkeekkeekkeekkeekkeekkeek',
    '...kk..kk..kk..kk..kk..kk.',
  ],
});

/** The same, blinking. */
export const BARBER_HEAD_BLINK = defineSprite({
  name: 'prop.barber.head.blink',
  origin: [0, 0],
  rows: [
    '.......kkkkkkkkkkkk.......', // 0
    '.....kkNNNNNNNNNNNNkkk....',
    '....kNNnnnNNNNNNNNNNNNk...',
    '..kkNNnNNNNNNNkNNNNNNNNk..',
    '.kekNNNNNNNNkkekkNNNNNNkk.',
    'keekNNNkkkkkeeeeekkkNNNkek', // 5
    'keekNNkeeeeeeeeeeeeekNNkek',
    '.kekNkeeeeeeeeeeeeeeekNkk.',
    '.kekkeeeeeeeeeeeeeeeeekkk.',
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    'keeeeeeeeeeeeeeeeeeeeeeeek', // 10
    '.keeeeeeeeeeeeeeeeeeeeeek.',
    '.keeeeeeeeeeeeeeeeeeeeeek.',
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    '.keeeeeeeeeeeeeeeeeeeeeek.', // 15
    '.keeeeekkkeeeeeekkkeeeeek.',
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    'keeeeppeeeeeeeeeeeeppeeeek',
    '.keeeNeeeeeeeeeeeeeeNeeek.',
    '.keeeNNeeNNNeeNNNeeNNeeek.', // 20
    'keeeeeNNNNNNNNNNNNNNeeeeek',
    'keeeeeeeNNNNeeNNNNeeeeeeek',
    '.keeeeeeeeeekkeeeeeeeeeek.',
    '.keeeeeeeeeeeeeeeeeeeeeek.',
    'keeeeeeeeeeeeeeeeeeeeeeeek', // 25
    'keeeeeeeeeeeeeeeeeeeeeeeek',
    '.kkeekkeekkeekkeekkeekkeek',
    '...kk..kk..kk..kk..kk..kk.',
  ],
});

/** Its white coat and its bow tie. */
export const BARBER_COAT = defineSprite({
  name: 'prop.barber.coat',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kwwwwwwwwwrrwwrrwwwwwwwwwwwk',
    'kwwwwwwwwwrrRRrrwwwwwwwwwwwk',
    'kwwwwwwwwwrrwwrrwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 5
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 15
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 20
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** Its feet, seen under the chair. */
export const BARBER_FEET = defineSprite({
  name: 'prop.barber.feet',
  origin: [0, 0],
  rows: [
    '...k...............k....', // 0
    '...k...............k....',
    '...k...............k....',
    '...k...............k....',
    '...k...............k....',
    '...k...............k....', // 5
    '...k...............k....',
    '...k...............k....',
    '...k...............k....',
    '.kkkkkk..........kkkkkk.',
    'kkwwwwkk........kkwwwwkk', // 10
    'kwwwwwwk........kwwwwwwk',
    'kkwwwwkk........kkwwwwkk',
    '.kkkkkk..........kkkkkk.',
  ],
});

/** The barber chair: red leather with an orange highlight, like the power nap's armchair, metal armrests and foot. */
export const BARBER_CHAIR = defineSprite({
  name: 'prop.barber.chair',
  origin: [0, 0],
  rows: [
    '.......kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.......', // 0
    '......kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk......',
    '......kroooooooooooooooooooooooooooork......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......', // 5
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......', // 10
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......', // 15
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk......',
    'kkkkkkkrrrrrrrrrrrrrrrrrrrrrrrrrrrrRRkkkkkkk',
    'kwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrRRkwwwwwk',
    'kgggggkrrrrrrrrrrrrrrrrrrrrrrrrrrrrRRkgggggk', // 20
    'kkkkkkkrrrrrrrrrrrrrrrrrrrrrrrrrrrrRRkkkkkkk',
    '..GG..krrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk.GG...',
    '..GG..krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.GG...',
    '..GG..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.GG...',
    '..GG..kroooooooooooooooooooooooooooork.GG...', // 25
    '..GG..krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.GG...',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk......',
    '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk......',
    '......kRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRk......',
    '......kRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRk......', // 30
    '......kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk......',
    '...................kwkkkk...................',
    '...................kwgggk...................',
    '.............GGGGGGGGGGGGGGGGGG.............',
    '.............GGGGGGGGGGGGGGGGGG.............', // 35
    '...................kwgggk...................',
    '...................kwgggk...................',
    '...................kwgggk...................',
    '...................kwgggk...................',
    '...................kkkkkk...................', // 40
    '............kkkkkkkkkkkkkkkkkkkk............',
    '............kwwwwwwwwwwwwwwwwwwk............',
    '............kggggggggggggggggggk............',
    '............kggggggggggggggggggk............',
    '............kkkkkkkkkkkkkkkkkkkk............', // 45
  ],
});

/** Its arm on the left, coming round the back of the chair. */
export const BARBER_ARM_L = defineSprite({
  name: 'prop.barber.arm.l',
  origin: [0, 0],
  rows: [
    '..........kk.', // 0
    '......kkkkwwk',
    '....kkwwwwwwk',
    '...kwwwwwwwwk',
    '..kwwwwwwwkk.',
    '..kwwwkkkk...', // 5
    '.kwwkk.......',
    '.kwwk........',
    '.kwwk........',
    'kwwk.........',
    'kwwk.........', // 10
    '.kkk.........',
    'kwwwk........',
    'kwwwk........',
    'kwwwk........',
    '.kkk.........', // 15
  ],
});

/** Its arm on the right. */
export const BARBER_ARM_R = defineSprite({
  name: 'prop.barber.arm.r',
  origin: [0, 0],
  rows: [
    '.kk..........', // 0
    'kwwkkkk......',
    'kwwwwwwkk....',
    'kwwwwwwwwk...',
    '.kkwwwwwwwk..',
    '...kkkkwwwk..', // 5
    '.......kkwwk.',
    '........kwwk.',
    '........kwwk.',
    '.........kwwk',
    '.........kwwk', // 10
    '.........kkk.',
    '........kwwwk',
    '........kwwwk',
    '........kwwwk',
    '.........kkk.', // 15
  ],
});

/** The same, 1 px lower: the scissors closing. */
export const BARBER_ARM_R_DOWN = defineSprite({
  name: 'prop.barber.arm.r.down',
  origin: [0, 0],
  rows: [
    '.kk..........', // 0
    'kwwkk........',
    'kwwwwkk......',
    'kwwwwwwkkk...',
    '.kkwwwwwwwk..',
    '...kkwwwwwk..', // 5
    '.....kkwwwwk.',
    '.......kkwwk.',
    '........kwwk.',
    '........kwwk.',
    '.........kwwk', // 10
    '.........kwwk',
    '.........kkk.',
    '........kwwwk',
    '........kwwwk',
    '........kwwwk', // 15
    '.........kkk.',
  ],
});

/** A comb. */
export const BARBER_COMB = defineSprite({
  name: 'prop.barber.comb',
  origin: [0, 0],
  rows: [
    'kkkkkkkkk', // 0
    'kmmmmmmmk',
    'kmkmkmkmk',
    '.k.k.k.k.',
  ],
});

/** Scissors, open. */
export const SCISSORS = defineSprite({
  name: 'prop.barber.scissors',
  origin: [0, 0],
  rows: [
    'k....k.', // 0
    'gk..kg.',
    '.gkkg..',
    '..gg...',
    '.kGGk..',
    'kGkkGk.', // 5
    'kGkkGk.',
    '.k..k..',
  ],
});

/** Scissors, shut. */
export const SCISSORS_SHUT = defineSprite({
  name: 'prop.barber.scissors.shut',
  origin: [0, 0],
  rows: [
    '..kk...', // 0
    '..gg...',
    '..gg...',
    '..gg...',
    '.kGGk..',
    'kGkkGk.', // 5
    'kGkkGk.',
    '.k..k..',
  ],
});

/** A lock of hair falling. */
export const HAIR_BIT_1 = defineSprite({
  name: 'prop.barber.hair.1',
  origin: [0, 0],
  rows: [
    'NNN.', // 0
    'NnNN',
    '.NN.',
  ],
});

/** A curved one. */
export const HAIR_BIT_2 = defineSprite({
  name: 'prop.barber.hair.2',
  origin: [0, 0],
  rows: [
    '.NN', // 0
    'Nn.',
    'N..',
  ],
});

/** A small one. */
export const HAIR_BIT_3 = defineSprite({
  name: 'prop.barber.hair.3',
  origin: [0, 0],
  rows: [
    'N..', // 0
    'NnN',
  ],
});

/** A red hair dryer. */
export const DRYER = defineSprite({
  name: 'prop.barber.dryer',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkk..', // 0
    'kGkrrrrrrrk.',
    'kGkrooorrrrk',
    'kGkrrrrrrrrk',
    'kGkrrrrrrrk.',
    'kkkkkkrrkk..', // 5
    '.....krrk...',
    '.....kRRk...',
    '.....kRRk...',
    '......kk....',
  ],
});

/** Its warm air, blowing over the hair. */
export const DRYER_AIR_1 = defineSprite({
  name: 'prop.barber.air.1',
  origin: [0, 0],
  rows: [
    '............', // 0
    'c..c..c..c..',
    '.cc....cc...',
    '....cc....c.',
    '...c..c..c..',
    '............', // 5
    '.....c......',
    '......c.....',
    '.cc....cc...',
  ],
});

/** The same, next frame. */
export const DRYER_AIR_2 = defineSprite({
  name: 'prop.barber.air.2',
  origin: [0, 0],
  rows: [
    '....c.....c.', // 0
    '.....c......',
    '......cc....',
    '...cc....cc.',
    '..c.....c...',
    '.c.....c....', // 5
    '...cc....cc.',
    '.....c......',
    '......c.....',
  ],
});

/** The stars of the vitamins, the right-hand ones 2 px further out, clear of the side ponytail. */
const wider = (name: string, stars: Sprite): Sprite =>
  defineSprite({ name, origin: stars.origin, rows: stars.rows.map((r) => `${r.slice(0, 30)}..${r.slice(30)}`) });
/** Around the new haircut, once the barber is done. */
export const HAIRCUT_SPARKLES_1 = wider('prop.barber.sparkles.1', SPARKLES_2);
export const HAIRCUT_SPARKLES_2 = wider('prop.barber.sparkles.2', SPARKLES_1);

export const BARBER_SPRITES = [
  HAIRCUT_SPARKLES_1,
  HAIRCUT_SPARKLES_2,
  SHOP_FLOOR,
  SHOP_SINK,
  SHOP_SHELF,
  SHOP_BOTTLE_1,
  SHOP_BOTTLE_2,
  SHOP_BOTTLE_3,
  SHOP_MIRROR,
  BARBER_HEAD,
  BARBER_HEAD_BLINK,
  BARBER_COAT,
  BARBER_FEET,
  BARBER_CHAIR,
  BARBER_ARM_L,
  BARBER_ARM_R,
  BARBER_ARM_R_DOWN,
  BARBER_COMB,
  SCISSORS,
  SCISSORS_SHUT,
  HAIR_BIT_1,
  HAIR_BIT_2,
  HAIR_BIT_3,
  DRYER,
  DRYER_AIR_1,
  DRYER_AIR_2,
];

export const BARBERSHOP: Scenery = {
  name: 'barbershop',
  layers: [
    {
      depth: 'back',
      items: [
        { id: SHOP_FLOOR.name, x: 0, y: 114 },
        { id: SHOP_SHELF.name, x: 2, y: 60 },
        { id: SHOP_BOTTLE_1.name, x: 5, y: 48 },
        { id: SHOP_BOTTLE_2.name, x: 15, y: 50 },
        { id: SHOP_BOTTLE_3.name, x: 25, y: 47 },
        { id: SHOP_SINK.name, x: 8, y: 76 },
        { id: SHOP_MIRROR.name, x: 122, y: 42 },
      ],
    },
  ],
};

// ---------- the pose ----------

/** A prop standing in the shop, its top-left corner at (x, y) on the screen. */
const inShop = (layer: PropPart['layer'], sprite: Sprite, x: number, y: number): PropPart => ({
  layer,
  id: sprite.name,
  anchor: 'ground',
  offset: [x - PET_SCREEN_ORIGIN[0], y - PET_SCREEN_ORIGIN[1]],
});

/** The hairdresser behind the chair, and the arms that come round it. */
const hairdresser = (blink: boolean, closing: boolean): PropPart[] => [
  inShop('propBack', blink ? BARBER_HEAD_BLINK : BARBER_HEAD, 67, 41),
  inShop('propBack', BARBER_COAT, 66, 70),
  inShop('propBack', BARBER_FEET, 68, 108),
  inShop('propBack', BARBER_CHAIR, 58, 80),
  inShop('propFront', BARBER_ARM_L, 56, 72),
  inShop('propFront', closing ? BARBER_ARM_R_DOWN : BARBER_ARM_R, 91, 72),
  inShop('propFront', BARBER_COMB, 57, 81),
];

/** Where each bit of hair starts, at the sides of the pet, never over its face. */
const HAIR_BITS = [
  [HAIR_BIT_1, 55, 0],
  [HAIR_BIT_2, 99, 6],
  [HAIR_BIT_3, 53, 10],
  [HAIR_BIT_1, 103, 17],
  [HAIR_BIT_2, 57, 22],
  [HAIR_BIT_3, 98, 29],
  [HAIR_BIT_1, 51, 33],
] as const;
/** They fall 8 px per frame, from the top of the chair to the floor, and start again. */
const HAIR_FALL = { top: 82, px: 8, height: 42 } as const;
const flyingHair = (i: number): PropPart[] =>
  HAIR_BITS.map(([sprite, x, y], n) =>
    inShop(
      'propFront',
      sprite,
      x + ((i + n) % 2),
      HAIR_FALL.top + ((y + i * HAIR_FALL.px) % HAIR_FALL.height),
    ),
  );

const inChair = (eyes: PoseFrame['eyes'], props: readonly PropPart[]): PoseFrame => ({
  body: [{ id: LEGS.name }, { id: TRUNK.name }, { id: ARMS_SIT.name }],
  eyes,
  offset: [0, -14],
  skull: [15, 5], // right of the hand with the scissors, then the dryer; the flying hair goes behind it
  // No dark circles under screwed-shut eyes.
  hides: ['cane', 'beret', 'headband', ...(eyes === 'squint' ? (['darkCircles'] as const) : [])],
  props,
});

/** 12 frames (6 s): the scissors open and close, the hair flies. */
const CUTTING: readonly PoseFrame[] = Array.from({ length: 12 }, (_, i) => {
  const closing = i % 2 === 1;
  return inChair(i === 5 ? 'closed' : 'open', [
    ...hairdresser(i === 8, closing),
    inShop('propFront', closing ? SCISSORS_SHUT : SCISSORS, 97, closing ? 77 : 76),
    ...flyingHair(i),
  ]);
});

/** 8 frames (4 s): the hair dryer, above the face. */
const DRYING: readonly PoseFrame[] = Array.from({ length: 8 }, (_, i) =>
  inChair('squint', [
    ...hairdresser(i === 4, false),
    inShop('propFront', DRYER, 94, 75),
    inShop('propFront', i % 2 ? DRYER_AIR_2 : DRYER_AIR_1, 83, 73),
  ]),
);

/** 20 frames (10 s): the cut, then the hair dryer. */
export const BARBER_POSE: Animation = {
  name: 'pose.barber',
  scenery: BARBERSHOP.name,
  frames: [...CUTTING, ...DRYING],
};

import type { Animation, BodyPart, PoseFrame, PropPart } from '../animation';
import { sequence } from '../animation';
import { SKULL_ON_THE_LEFT } from '../constants';
import type { Scenery } from '../scenery';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { ARMS_GUITAR, ARMS_GUITAR_STRUM, GUITAR, butterflies, musicNote } from './activities';
import type { ArtLevel } from './activities';
import { ARMS_SIP, MUG, MUG_RAISED, STEAM_1 } from './food';
import { ARMS, LEGS, TRUNK } from './gnocchi';
import { SIDE_LEGS, SIDE_TRUNK } from './side';

// Work (spec 5.8, agreed with the user for 5f).
// - Desk job (12 s loop, 4 s each): typing on a laptop at a desk; drawing on a whiteboard full of
//   a brainstorm; a coffee from a bean-to-cup machine on a counter. No glasses (the nerd keeps its
//   own).
// - Manual labor (12 s loop, 6 s each): a yellow hard hat over the hair (the béret and the
//   headband are put aside). Mining in side view: three swings of a pickaxe at a rocky cliff, a
//   mine cart behind; then a jackhammer in front view, on a sidewalk beside a road.
// - Busking (24 s loop): the arts guitar, eyes closed, singing into a mic on a stand, notes on
//   both sides, an open guitar case where a coin lands every 6 s; one passer-by at a time walks
//   across the bottom of the screen. A still Paris square behind (the busking scenery).
// Furniture, the ground tiles and the passers-by stand on the ground: they don't move in the head
// shake. Held props follow the pet; the jackhammer and the guitar are drawn among the body parts,
// so the hands go over them. Nothing covers the eyes or the mouth. The cane is put aside, except
// at the coffee machine and after drawing on the whiteboard, where the right hand is free. Props
// and scenery are never palette-swapped and never use the body keys: the passers-by are other
// pastas, never gnocchis.
//
// Keys: k outline, w white, g/G grey (light, dark), u blue, c light blue (glass, display),
// r/R red, o orange, y yellow, e beige (light wood, paving), n/N wood and dirt (brown, dark brown),
// l/L green, p pink, m purple.

/** Legs, trunk, then the arms. */
const front = (arms: Sprite): BodyPart[] => [{ id: LEGS.name }, { id: TRUNK.name }, { id: arms.name }];
/** A prop standing on the ground, at an offset from the pet's place. */
const onGround = (layer: PropPart['layer'], sprite: Sprite, offset?: Point): PropPart => ({
  layer,
  id: sprite.name,
  anchor: 'ground',
  ...(offset ? { offset } : {}),
});

// =====================================================================================
// Desk job
// =====================================================================================

/** A wooden desk seen a little from above, a drawer on the right. In front of the seated pet. Origin: the ground point. */
export const DESK = defineSprite({
  name: 'prop.deskJob.desk',
  origin: [27, 12],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', // 0
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeek',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeek',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    '.kNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNk.',
    '.knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnkkkkkkkkkkkkknnk.', // 5
    '.knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnknnnnnnnnnnnknnk.',
    '.knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnknnnnkkknnnnknnk.',
    '.knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnknnnnnnnnnnnknnk.',
    '.knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnkkkkkkkkkkkkknnk.',
    '.knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk.', // 10
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '.kkk..............................................kkk.',
  ],
});

/** A potted plant on the desk, its pot's bottom row 1 px into the desk top. */
export const PLANT = defineSprite({
  name: 'prop.deskJob.plant',
  origin: [0, 0],
  rows: [
    '..L.L...',
    '.lLlL.l.',
    'L.lLllL.',
    '.LlllL..',
    '..lLl...',
    '..kkkk..',
    '.koooook',
    '.koooook',
    '..kook..',
  ],
});

/** A mouse on the desk at the left, its cable running to the laptop. */
export const MOUSE = defineSprite({
  name: 'prop.deskJob.mouse',
  origin: [0, 0],
  rows: [
    '.kkk.....',
    'kgGgkkkkk',
    '.kkk.....',
  ],
});

/** The laptop lid seen from the back, under the mouth, a little logo. */
export const LAPTOP = defineSprite({
  name: 'prop.deskJob.laptop',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkk',
    'kggggggggggggk',
    'kgggggwwgggggk',
    'kggggggggggggk',
    'kGGGGGGGGGGGGk',
    'kkkkkkkkkkkkkk',
  ],
});

/** Typing: the hands at the sides of the lid, the left one down. */
export const ARMS_TYPE = defineSprite({
  name: 'gnocchi.arms.type',
  origin: [16, 31],
  anchors: { handL: [8, 23], handR: [23, 22] },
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
    '................................', // 15
    '................................',
    '................................',
    '................................',
    '....k......................k....',
    '.....k....................k.....', // 20
    '......k...............kk.k......',
    '.......kkk...........kwwk.......',
    '.......kwwk..........kwwk.......',
    '.......kwwk...........kk........',
    '........kk......................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Typing: the hands at the sides of the lid, the left one down, fit. */
export const ARMS_TYPE_FIT = defineSprite({
  name: 'gnocchi.arms.type.fit',
  origin: [16, 31],
  anchors: { handL: [8, 23], handR: [23, 22] },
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
    '................................', // 15
    '................................',
    '................................',
    '................................',
    '...kkk....................kkk...',
    '...k.k....................k.k...', // 20
    '....k.k...............kk.k.k....',
    '.......kkk...........kwwk.......',
    '.......kwwk..........kwwk.......',
    '.......kwwk...........kk........',
    '........kk......................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Typing: the right one down. */
export const ARMS_TYPE_2 = defineSprite({
  name: 'gnocchi.arms.type.2',
  origin: [16, 31],
  anchors: { handL: [8, 22], handR: [23, 23] },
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
    '................................', // 15
    '................................',
    '................................',
    '................................',
    '....k......................k....',
    '.....k....................k.....', // 20
    '......k.kk...............k......',
    '.......kwwk...........kkk.......',
    '.......kwwk..........kwwk.......',
    '........kk...........kwwk.......',
    '......................kk........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Typing: the right one down, fit. */
export const ARMS_TYPE_2_FIT = defineSprite({
  name: 'gnocchi.arms.type.2.fit',
  origin: [16, 31],
  anchors: { handL: [8, 22], handR: [23, 23] },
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
    '................................', // 15
    '................................',
    '................................',
    '................................',
    '...kkk....................kkk...',
    '...k.k....................k.k...', // 20
    '....k.k.kk...............k.k....',
    '.......kwwk...........kkk.......',
    '.......kwwk..........kwwk.......',
    '........kk...........kwwk.......',
    '......................kk........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** A whiteboard on a stand at the right, turned toward the pet (its right edge nearer and taller), covered in a brainstorm. The new green circle drawn a quarter at a time, then an arrow from it. */
export const WHITEBOARD_1 = defineSprite({
  name: 'prop.deskJob.whiteboard.1',
  origin: [0, 0],
  rows: [
    '....................................kkk', // 0
    '...............................kkkkkggk',
    '...........................kkkkgggggwgk',
    '......................kkkkkggggwwwwwwgk',
    '.................kkkkkgggggwwwwwwwwwwgk',
    '............kkkkkgggggwwwwwwwwwwwwwwwgk', // 5
    '........kkkkgggggwwwwwwwwwwwwwwyyyyywgk',
    '...kkkkkggggwwwwwwwwwwkkwwwwwwwynnnywgk',
    'kkkgggggwwwwwwwwwkkkkkwwkkwwwwwyyyyywgk',
    'kggwwwwwwwwwwwwwwwwwwwwwwwwwwwwyyyyywgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpyyyywgk', // 10
    'kgwwwwwwggwwwwwwwwwwwwwwwwwpppppwwwwwgk',
    'kgwwggggwwwwwwwwwwwwwwuuwwwpRRRpwwwwwgk',
    'kgwwgwwwwwwwwwwwwwuuuuwwuwwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwuuwwwwwuuwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwupppppwwwwwgk', // 15
    'kgwwwwwwwwwwwwwwuwwwwwwwwwwuuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwwwwwGGwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwGGGGwwwwwwugggggwwwgk',
    'kgwwwwwwwwwwwwuwwwwwwwGwwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuwwwwGGGwwwwwuugggwwwwwgk', // 20
    'kgwwwwwwwwwwwwuuwwwwwwwwwwwuuggwwwwwwgk',
    'kgwwwwwwwwwwwwwuwwwwwwwwwwwuwwwwwwwwwgk',
    'kgwwwwwwwwwwwwwwuwwwwwwwwwuwwwwwwwwwwgk',
    'kgwwwwwwwwwwwwwwwuuwwwuuuuwwkwwwkwwwwgk',
    'kgllwwwwwwwwwwwwwwuuuuwwuwwwwkkkklwwwgk', // 25
    'kglllwwwwwwwwwwwwwwwwwwwwwwwwllkkllllgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwwwwlwwwwwwlgk',
    'kgwwwwwwwwrwrwwwwwwwwwwwwwwwwlwggggwlgk',
    'kgwwwwwwwrwwwrwwwwwwwwwwwwwwwlwwwwgwlgk',
    'kgwwwwwwrwwwwwrwwwwwwwwwwwwwwlwwwwwwlgk', // 30
    'kgwwwwwrrrrrrrrgggggggwwwwwwwlllllwwlgk',
    'kgwwwwwwwwwwwwwrwwwwwwwwwwwwwwwwwwlllgk',
    'kggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgk',
    'kkkkkggggggggggwwwwwwwwwwwwwwwwwwwwwwgk',
    '..gggkkkkkkkkkkgggggggggwwwwwwwwwwwwwgk', // 35
    '...G.ggggggggggkkkkkkkkkggggggggggwwwgk',
    '..kGk..........gggggggggkkkkkkkkkkggggk',
    '........................ggggggggggkkkkk',
    '..................................ggg..',
    '...................................G...', // 40
    '..................................kGk..',
  ],
});

export const WHITEBOARD_2 = defineSprite({
  name: 'prop.deskJob.whiteboard.2',
  origin: [0, 0],
  rows: [
    '....................................kkk', // 0
    '...............................kkkkkggk',
    '...........................kkkkgggggwgk',
    '......................kkkkkggggwwwwwwgk',
    '.................kkkkkgggggwwwwwwwwwwgk',
    '............kkkkkgggggwwwwwwwwwwwwwwwgk', // 5
    '........kkkkgggggwwwwwwwwwwwwwwyyyyywgk',
    '...kkkkkggggwwwwwwwwwwkkwwwwwwwynnnywgk',
    'kkkgggggwwwwwwwwwkkkkkwwkkwwwwwyyyyywgk',
    'kggwwwwwwwwwwwwwwwwwwwwwwwwwwwwyyyyywgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpyyyywgk', // 10
    'kgwwwwwwggwwwwwwwwwwwwwwwwwpppppwwwwwgk',
    'kgwwggggwwwwwwwwwwwwwwuuwwwpRRRpwwwwwgk',
    'kgwwgwwwwwwwwwwwwwuuuuwwuwwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwuuwwwwwuuwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwupppppwwwwwgk', // 15
    'kgwwwwwwwwwwwwwwuwwwwwwwwwwuuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwwwwwGGwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwGGGGwwwwwwugggggwwwgk',
    'kgwwwwwwwwwwwwuwwwwwwwGwwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuwwwwGGGwwwwwuugggwwwwwgk', // 20
    'kgwllwwwwwwwwwuuwwwwwwwwwwwuuggwwwwwwgk',
    'kgwlwwwwwwwwwwwuwwwwwwwwwwwuwwwwwwwwwgk',
    'kglwwwwwwwwwwwwwuwwwwwwwwwuwwwwwwwwwwgk',
    'kglwwwwwwwwwwwwwwuuwwwuuuuwwkwwwkwwwwgk',
    'kgllwwwwwwwwwwwwwwuuuuwwuwwwwkkkklwwwgk', // 25
    'kglllwwwwwwwwwwwwwwwwwwwwwwwwllkkllllgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwwwwlwwwwwwlgk',
    'kgwwwwwwwwrwrwwwwwwwwwwwwwwwwlwggggwlgk',
    'kgwwwwwwwrwwwrwwwwwwwwwwwwwwwlwwwwgwlgk',
    'kgwwwwwwrwwwwwrwwwwwwwwwwwwwwlwwwwwwlgk', // 30
    'kgwwwwwrrrrrrrrgggggggwwwwwwwlllllwwlgk',
    'kgwwwwwwwwwwwwwrwwwwwwwwwwwwwwwwwwlllgk',
    'kggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgk',
    'kkkkkggggggggggwwwwwwwwwwwwwwwwwwwwwwgk',
    '..gggkkkkkkkkkkgggggggggwwwwwwwwwwwwwgk', // 35
    '...G.ggggggggggkkkkkkkkkggggggggggwwwgk',
    '..kGk..........gggggggggkkkkkkkkkkggggk',
    '........................ggggggggggkkkkk',
    '..................................ggg..',
    '...................................G...', // 40
    '..................................kGk..',
  ],
});

export const WHITEBOARD_3 = defineSprite({
  name: 'prop.deskJob.whiteboard.3',
  origin: [0, 0],
  rows: [
    '....................................kkk', // 0
    '...............................kkkkkggk',
    '...........................kkkkgggggwgk',
    '......................kkkkkggggwwwwwwgk',
    '.................kkkkkgggggwwwwwwwwwwgk',
    '............kkkkkgggggwwwwwwwwwwwwwwwgk', // 5
    '........kkkkgggggwwwwwwwwwwwwwwyyyyywgk',
    '...kkkkkggggwwwwwwwwwwkkwwwwwwwynnnywgk',
    'kkkgggggwwwwwwwwwkkkkkwwkkwwwwwyyyyywgk',
    'kggwwwwwwwwwwwwwwwwwwwwwwwwwwwwyyyyywgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpyyyywgk', // 10
    'kgwwwwwwggwwwwwwwwwwwwwwwwwpppppwwwwwgk',
    'kgwwggggwwwwwwwwwwwwwwuuwwwpRRRpwwwwwgk',
    'kgwwgwwwwwwwwwwwwwuuuuwwuwwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwuuwwwwwuuwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwupppppwwwwwgk', // 15
    'kgwwwwwwwwwwwwwwuwwwwwwwwwwuuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwwwwwGGwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwGGGGwwwwwwugggggwwwgk',
    'kgwwwwwwwwwwwwuwwwwwwwGwwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuwwwwGGGwwwwwuugggwwwwwgk', // 20
    'kgwllwwwwwwwwwuuwwwwwwwwwwwuuggwwwwwwgk',
    'kgwlwlwwwwwwwwwuwwwwwwwwwwwuwwwwwwwwwgk',
    'kglwwllwwwwwwwwwuwwwwwwwwwuwwwwwwwwwwgk',
    'kglwwwwwwwwwwwwwwuuwwwuuuuwwkwwwkwwwwgk',
    'kgllwwwwwwwwwwwwwwuuuuwwuwwwwkkkklwwwgk', // 25
    'kglllwwwwwwwwwwwwwwwwwwwwwwwwllkkllllgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwwwwlwwwwwwlgk',
    'kgwwwwwwwwrwrwwwwwwwwwwwwwwwwlwggggwlgk',
    'kgwwwwwwwrwwwrwwwwwwwwwwwwwwwlwwwwgwlgk',
    'kgwwwwwwrwwwwwrwwwwwwwwwwwwwwlwwwwwwlgk', // 30
    'kgwwwwwrrrrrrrrgggggggwwwwwwwlllllwwlgk',
    'kgwwwwwwwwwwwwwrwwwwwwwwwwwwwwwwwwlllgk',
    'kggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgk',
    'kkkkkggggggggggwwwwwwwwwwwwwwwwwwwwwwgk',
    '..gggkkkkkkkkkkgggggggggwwwwwwwwwwwwwgk', // 35
    '...G.ggggggggggkkkkkkkkkggggggggggwwwgk',
    '..kGk..........gggggggggkkkkkkkkkkggggk',
    '........................ggggggggggkkkkk',
    '..................................ggg..',
    '...................................G...', // 40
    '..................................kGk..',
  ],
});

export const WHITEBOARD_4 = defineSprite({
  name: 'prop.deskJob.whiteboard.4',
  origin: [0, 0],
  rows: [
    '....................................kkk', // 0
    '...............................kkkkkggk',
    '...........................kkkkgggggwgk',
    '......................kkkkkggggwwwwwwgk',
    '.................kkkkkgggggwwwwwwwwwwgk',
    '............kkkkkgggggwwwwwwwwwwwwwwwgk', // 5
    '........kkkkgggggwwwwwwwwwwwwwwyyyyywgk',
    '...kkkkkggggwwwwwwwwwwkkwwwwwwwynnnywgk',
    'kkkgggggwwwwwwwwwkkkkkwwkkwwwwwyyyyywgk',
    'kggwwwwwwwwwwwwwwwwwwwwwwwwwwwwyyyyywgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpyyyywgk', // 10
    'kgwwwwwwggwwwwwwwwwwwwwwwwwpppppwwwwwgk',
    'kgwwggggwwwwwwwwwwwwwwuuwwwpRRRpwwwwwgk',
    'kgwwgwwwwwwwwwwwwwuuuuwwuwwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwuuwwwwwuuwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwupppppwwwwwgk', // 15
    'kgwwwwwwwwwwwwwwuwwwwwwwwwwuuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwwwwwGGwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwGGGGwwwwwwugggggwwwgk',
    'kgwwwwwwwwwwwwuwwwwwwwGwwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuwwwwGGGwwwwwuugggwwwwwgk', // 20
    'kgwllwwwwwwwwwuuwwwwwwwwwwwuuggwwwwwwgk',
    'kgwlwlwwwwwwwwwuwwwwwwwwwwwuwwwwwwwwwgk',
    'kglwwllwwwwwwwwwuwwwwwwwwwuwwwwwwwwwwgk',
    'kglwwwwlwwwwwwwwwuuwwwuuuuwwkwwwkwwwwgk',
    'kgllwwlwwwwwwwwwwwuuuuwwuwwwwkkkklwwwgk', // 25
    'kglllllwwwwwwwwwwwwwwwwwwwwwwllkkllllgk',
    'kgwwwlwwwwwwwwwwwwwwwwwwwwwwwlwwwwwwlgk',
    'kgwwwwwwwwrwrwwwwwwwwwwwwwwwwlwggggwlgk',
    'kgwwwwwwwrwwwrwwwwwwwwwwwwwwwlwwwwgwlgk',
    'kgwwwwwwrwwwwwrwwwwwwwwwwwwwwlwwwwwwlgk', // 30
    'kgwwwwwrrrrrrrrgggggggwwwwwwwlllllwwlgk',
    'kgwwwwwwwwwwwwwrwwwwwwwwwwwwwwwwwwlllgk',
    'kggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgk',
    'kkkkkggggggggggwwwwwwwwwwwwwwwwwwwwwwgk',
    '..gggkkkkkkkkkkgggggggggwwwwwwwwwwwwwgk', // 35
    '...G.ggggggggggkkkkkkkkkggggggggggwwwgk',
    '..kGk..........gggggggggkkkkkkkkkkggggk',
    '........................ggggggggggkkkkk',
    '..................................ggg..',
    '...................................G...', // 40
    '..................................kGk..',
  ],
});

export const WHITEBOARD_5 = defineSprite({
  name: 'prop.deskJob.whiteboard.5',
  origin: [0, 0],
  rows: [
    '....................................kkk', // 0
    '...............................kkkkkggk',
    '...........................kkkkgggggwgk',
    '......................kkkkkggggwwwwwwgk',
    '.................kkkkkgggggwwwwwwwwwwgk',
    '............kkkkkgggggwwwwwwwwwwwwwwwgk', // 5
    '........kkkkgggggwwwwwwwwwwwwwwyyyyywgk',
    '...kkkkkggggwwwwwwwwwwkkwwwwwwwynnnywgk',
    'kkkgggggwwwwwwwwwkkkkkwwkkwwwwwyyyyywgk',
    'kggwwwwwwwwwwwwwwwwwwwwwwwwwwwwyyyyywgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpyyyywgk', // 10
    'kgwwwwwwggwwwwwwwwwwwwwwwwwpppppwwwwwgk',
    'kgwwggggwwwwwwwwwwwwwwuuwwwpRRRpwwwwwgk',
    'kgwwgwwwwwwwwwwwwwuuuuwwuwwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwuuwwwwwuuwpppppwwwwwgk',
    'kgwwwwwwwwwwwwwwwwwwwwwwwwupppppwwwwwgk', // 15
    'kgwwwwwwwwwwwwwwuwwwwwwwwwwuuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwwwwwGGwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwwwuuwwGGGGwwwwwwugggggwwwgk',
    'kgwwwwwwwwwwkkuwwwwwwwGwwwwwuwwwwwwwwgk',
    'kgwwwwwwwwwwkkuwwwwGGGwwwwwuugggwwwwwgk', // 20
    'kgwllwwwwwkkwwuuwwwwwwwwwwwuuggwwwwwwgk',
    'kgwlwlwwkkwwwwwuwwwwwwwwwwwuwwwwwwwwwgk',
    'kglwwllwwwwwwwwwuwwwwwwwwwuwwwwwwwwwwgk',
    'kglwwwwlwwwwwwwwwuuwwwuuuuwwkwwwkwwwwgk',
    'kgllwwlwwwwwwwwwwwuuuuwwuwwwwkkkklwwwgk', // 25
    'kglllllwwwwwwwwwwwwwwwwwwwwwwllkkllllgk',
    'kgwwwlwwwwwwwwwwwwwwwwwwwwwwwlwwwwwwlgk',
    'kgwwwwwwwwrwrwwwwwwwwwwwwwwwwlwggggwlgk',
    'kgwwwwwwwrwwwrwwwwwwwwwwwwwwwlwwwwgwlgk',
    'kgwwwwwwrwwwwwrwwwwwwwwwwwwwwlwwwwwwlgk', // 30
    'kgwwwwwrrrrrrrrgggggggwwwwwwwlllllwwlgk',
    'kgwwwwwwwwwwwwwrwwwwwwwwwwwwwwwwwwlllgk',
    'kggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgk',
    'kkkkkggggggggggwwwwwwwwwwwwwwwwwwwwwwgk',
    '..gggkkkkkkkkkkgggggggggwwwwwwwwwwwwwgk', // 35
    '...G.ggggggggggkkkkkkkkkggggggggggwwwgk',
    '..kGk..........gggggggggkkkkkkkkkkggggk',
    '........................ggggggggggkkkkk',
    '..................................ggg..',
    '...................................G...', // 40
    '..................................kGk..',
  ],
});

/** Drawing on the whiteboard: the right hand on the marker, from the bottom of the circle. */
export const ARMS_DRAW_1 = defineSprite({
  name: 'gnocchi.arms.draw',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [28, 19] },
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
    '................................', // 15
    '................................',
    '................................',
    '....k......................kk...',
    '...k......................kwwk..',
    '.kk.......................kwwk..', // 20
    'kwwk.......................kk...',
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

/** Drawing on the whiteboard: the right hand on the marker, from the bottom of the circle, fit. */
export const ARMS_DRAW_1_FIT = defineSprite({
  name: 'gnocchi.arms.draw.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [28, 19] },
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
    '................................', // 15
    '................................',
    '....k......................k....',
    '...kk.....................kkk...',
    '..kk......................kwwk..',
    '.kk.......................kwwk..', // 20
    'kwwk.......................kk...',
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

/** The next point of the circle (then the arrow). */
export const ARMS_DRAW_2 = defineSprite({
  name: 'gnocchi.arms.draw.2',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [25, 17] },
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
    '................................', // 15
    '........................kk......',
    '.......................kwwk.....',
    '....k..................kwwkk....',
    '...k....................kk......',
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

/** The next point of the circle (then the arrow), fit. */
export const ARMS_DRAW_2_FIT = defineSprite({
  name: 'gnocchi.arms.draw.2.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [25, 17] },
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
    '................................', // 15
    '........................kk......',
    '....k..................kwwkk....',
    '...kk..................kwwkk....',
    '..kk....................kk......',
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

/** The next point of the circle (then the arrow). */
export const ARMS_DRAW_3 = defineSprite({
  name: 'gnocchi.arms.draw.3',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [28, 14] },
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
    '...........................kk...',
    '..........................kwwk..',
    '..........................kwwk..', // 15
    '...........................kk...',
    '...........................k....',
    '....k......................k....',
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

/** The next point of the circle (then the arrow), fit. */
export const ARMS_DRAW_3_FIT = defineSprite({
  name: 'gnocchi.arms.draw.3.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [28, 14] },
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
    '...........................kk...',
    '..........................kwwk..',
    '..........................kwwk..', // 15
    '...........................kk...',
    '....k......................k....',
    '...kk......................k....',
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

/** The next point of the circle (then the arrow). */
export const ARMS_DRAW_4 = defineSprite({
  name: 'gnocchi.arms.draw.4',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 17] },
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
    '................................', // 15
    '.............................kk.',
    '............................kwwk',
    '....k......................kkwwk',
    '...k.........................kk.',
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

/** The next point of the circle (then the arrow), fit. */
export const ARMS_DRAW_4_FIT = defineSprite({
  name: 'gnocchi.arms.draw.4.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 17] },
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
    '................................', // 15
    '.............................kk.',
    '....k......................kkwwk',
    '...kk......................kkwwk',
    '..kk.........................kk.',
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

/** The next point of the circle (then the arrow). */
export const ARMS_DRAW_5 = defineSprite({
  name: 'gnocchi.arms.draw.5',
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

/** The next point of the circle (then the arrow), fit. */
export const ARMS_DRAW_5_FIT = defineSprite({
  name: 'gnocchi.arms.draw.5.fit',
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
    '....k......................kkwwk',
    '...kk......................k.kk.',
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

/** The end of the arrow. */
export const ARMS_DRAW_6 = defineSprite({
  name: 'gnocchi.arms.draw.6',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 13] },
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
    '.............................kk.',
    '............................kwwk',
    '............................kwwk',
    '.............................kk.', // 15
    '............................k...',
    '............................k...',
    '....k......................k....',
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

/** The end of the arrow, fit. */
export const ARMS_DRAW_6_FIT = defineSprite({
  name: 'gnocchi.arms.draw.6.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 13] },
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
    '.............................kk.',
    '............................kwwk',
    '............................kwwk',
    '............................kkk.', // 15
    '...........................kk...',
    '....k......................kk...',
    '...kk......................k....',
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

/** The marker in the right hand, its blue tip on the board. */
export const MARKER = defineSprite({
  name: 'prop.deskJob.marker',
  origin: [0, 3],
  rows: [
    '..ku',
    '.kGk',
    'kGk.',
    'kk..',
  ],
});

/** A wooden counter at the left, two doors. */
export const COUNTER = defineSprite({
  name: 'prop.deskJob.counter',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'eeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeee',
    'kkkkkkkkkkkkkkkkkkkkkkkkkk',
    '.knnnnnnnnnnknnnnnnnnnnnk.',
    '.knnnnnnnnnnknnnnnnnnnnnk.', // 5
    '.knnnnnnnnnnknnnnnnnnnnnk.',
    '.knnnnnnnnnnknnnnnnnnnnnk.',
    '.knnnnnnnnnnknnnnnnnnnnnk.',
    '.knnnnnnnnenknennnnnnnnnk.',
    '.knnnnnnnnenknennnnnnnnnk.', // 10
    '.knnnnnnnnenknennnnnnnnnk.',
    '.knnnnnnnnnnknnnnnnnnnnnk.',
    '.knnnnnnnnnnknnnnnnnnnnnk.',
    '.knnnnnnnnnnknnnnnnnnnnnk.',
    '.knnnnnnnnnnknnnnnnnnnnnk.', // 15
    '.knnnnnnnnnnknnnnnnnnnnnk.',
    '.knnnnnnnnnnknnnnnnnnnnnk.',
    '.kkkkkkkkkkkkkkkkkkkkkkkk.',
    '..kkkkkkkkkkkkkkkkkkkkkk..',
  ],
});

/** A sleek bean-to-cup machine on the counter: a clear hopper with beans, a black body, a silver front with a display, a dual spout, a red start button on its side. */
export const COFFEE_MACHINE = defineSprite({
  name: 'prop.deskJob.espressoMachine',
  origin: [0, 0],
  rows: [
    '....kkkkkkkkkkk....', // 0
    '....kccccccccck....',
    '....kwcccccccck....',
    '....kwccNccNcck....',
    '....kwNcccccNck....',
    '....kwcccNcccck....', // 5
    '....kNcNccNccNk....',
    '....kkkkkkkkkkk....',
    'kkkkkkkkkkkkkkkkkkk',
    'kGGGGGGGGGGGGGGGGGk',
    'kGkkkkkkkkkkkkkkkGk', // 10
    'kkkkkkkkggggggggkkk',
    'kkkkccckggwgwgwgkkk',
    'kkkkkkkkggggggggkkk',
    'kkkkkkkkkkkkkkkkkkk',
    'kkGGGGGGggggGGGGGkk', // 15
    'kkGGGGGGggggGGGGGkk',
    'kkGGGGGGgGGgGGGGGkk',
    'kkGGGGGGGGGGGGGGGkk',
    'kkGGGGGGGGGGGGGGGkk',
    'kkGGGGGGGGGGGGGGGkk', // 20
    'kkGGGGGGGGGGGGGGGkk',
    'kkGGGGGGGGGGGGGGGkk',
    'kkGGGGGGGGGGGGGGGkr',
    'kkGGGGGGGGGGGGGGGkr',
    'kkGGGGGGGGGGGGGGGkk', // 25
    'kkGgggggggggggggGkk',
    'kkkkkkkkkkkkkkkkkkk',
  ],
});

/** The left hand up on the machine's button. */
export const ARMS_REACH_UP = defineSprite({
  name: 'gnocchi.arms.reachUp',
  origin: [16, 31],
  anchors: { handL: [1, 12], handR: [30, 21] },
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
    '.kk.............................',
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
    '..k.............................', // 15
    '..k.............................',
    '...k............................',
    '....k......................k....',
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

/** The left hand up on the machine's button, fit. */
export const ARMS_REACH_UP_FIT = defineSprite({
  name: 'gnocchi.arms.reachUp.fit',
  origin: [16, 31],
  anchors: { handL: [1, 12], handR: [30, 21] },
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
    '.kk.............................',
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
    '..k.............................', // 15
    '..kk............................',
    '...kk......................k....',
    '....kk.....................kk...',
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

/** The coffee pouring from the dual spout into the mug, two frames. */
export const DUAL_STREAM_1 = defineSprite({
  name: 'prop.deskJob.dualStream.1',
  origin: [0, 0],
  rows: [
    'N..N',
    '....',
  ],
});

export const DUAL_STREAM_2 = defineSprite({
  name: 'prop.deskJob.dualStream.2',
  origin: [0, 0],
  rows: [
    'N..N',
    'N..N',
  ],
});

// --- Typing: seated behind the desk, the laptop lid seen from the back under the mouth, the
// hands at its sides tapping in turn.

/** Seated behind the desk: the pet 6 px up, the trunk's bottom on the desk's back edge. */
const SEATED: Point = [0, -6];
/** Top-left corners, from the pet's place. */
const PLANT_OFFSET: Point = [18, -19];
const MOUSE_OFFSET: Point = [-17, -12];
const LAPTOP_OFFSET: Point = [-7, -16];

const typing = (i: number): PoseFrame => ({
  body: front(i % 2 ? ARMS_TYPE_2 : ARMS_TYPE),
  eyes: i === 6 ? 'closed' : 'open',
  offset: SEATED,
  hides: ['cane'],
  props: [
    onGround('propFront', DESK),
    onGround('propFront', PLANT, PLANT_OFFSET),
    onGround('propFront', MOUSE, MOUSE_OFFSET),
    onGround('propFront', LAPTOP, LAPTOP_OFFSET),
  ],
});
/** 8 frames (4 s): the hands tapping in turn, a blink on frame 6. */
export const TYPING: PoseFrame[] = Array.from({ length: 8 }, (_, i) => typing(i));

// --- Whiteboard: standing, the marker in the right hand, drawing a new circle at the board's
// edge a quarter per frame, then an arrow from it; then a blink and a look at it.

const WHITEBOARD_OFFSET: Point = [12, -42];
/** The board at each drawing stage: the circle a quarter at a time, then the arrow. */
const BOARDS = [WHITEBOARD_1, WHITEBOARD_2, WHITEBOARD_3, WHITEBOARD_4, WHITEBOARD_5] as const;
/** The right hand following the marker's tip: around the circle, then along the arrow. */
const DRAWING_ARMS = [ARMS_DRAW_1, ARMS_DRAW_2, ARMS_DRAW_3, ARMS_DRAW_4, ARMS_DRAW_5, ARMS_DRAW_6] as const;
/** The marker, from the right hand. */
const MARKER_OFFSET: Point = [1, -1];

const whiteboard = (i: number): PoseFrame => {
  const drawing = i < DRAWING_ARMS.length;
  const board = BOARDS[Math.min(i, BOARDS.length - 1)]!;
  return {
    body: front(drawing ? DRAWING_ARMS[i]! : ARMS),
    eyes: i === 6 ? 'closed' : 'open',
    hides: drawing ? ['cane'] : [],
    skull: SKULL_ON_THE_LEFT, // the board is on the right
    props: [
      onGround('propBack', board, WHITEBOARD_OFFSET),
      ...(drawing ? [{ layer: 'propFront', id: MARKER.name, anchor: 'handR', offset: MARKER_OFFSET } as PropPart] : []),
    ],
  };
};
/** 8 frames (4 s): 4 quarters of the circle, the arrow in 2 frames, a blink, a look. */
export const WHITEBOARD: PoseFrame[] = Array.from({ length: 8 }, (_, i) => whiteboard(i));

// --- Coffee: standing at the machine on the counter at the left. The left hand presses the
// start button, two streams fill the coffee's own mug, it steams, then two sips with the coffee's
// sip arms. The right hand stays free, so the cane shows.

const COUNTER_OFFSET: Point = [-38, -20];
const MACHINE_OFFSET: Point = [-35, -47];
const STREAM_OFFSET: Point = [-27, -29];
/** The mug under the spout, its steam, and raised in the left hand. */
const MUG_UNDER_SPOUT: Point = [-20, -25];
const STEAM_OFFSET: Point = [-25, -29];
const MUG_RAISED_OFFSET: Point = [2, 1];

const MACHINE: PropPart[] = [
  onGround('propBack', COUNTER, COUNTER_OFFSET),
  onGround('propBack', COFFEE_MACHINE, MACHINE_OFFSET),
];
const MUG_IN_MACHINE = onGround('propBack', MUG, MUG_UNDER_SPOUT);
const MUG_IN_HAND: PropPart = { layer: 'propFront', id: MUG_RAISED.name, anchor: 'handL', offset: MUG_RAISED_OFFSET };

const atTheMachine = (arms: Sprite, props: PropPart[], o: Partial<PoseFrame> = {}): PoseFrame => ({
  body: front(arms),
  eyes: 'open',
  props: [...MACHINE, ...props],
  ...o,
});
/**
 * 8 frames (4 s): the button, the coffee pouring (two frames, eyes closed on the second), the
 * steam, then two sips (mouth open, then eyes closed).
 */
export const COFFEE: PoseFrame[] = [
  atTheMachine(ARMS_REACH_UP, [MUG_IN_MACHINE]),
  atTheMachine(ARMS, [MUG_IN_MACHINE, onGround('propBack', DUAL_STREAM_1, STREAM_OFFSET)]),
  atTheMachine(ARMS, [MUG_IN_MACHINE, onGround('propBack', DUAL_STREAM_2, STREAM_OFFSET)], { eyes: 'closed' }),
  atTheMachine(ARMS, [MUG_IN_MACHINE, onGround('propBack', STEAM_1, STEAM_OFFSET)]),
  atTheMachine(ARMS_SIP, [MUG_IN_HAND], { mouth: 'open' }),
  atTheMachine(ARMS_SIP, [MUG_IN_HAND], { eyes: 'closed' }),
  atTheMachine(ARMS_SIP, [MUG_IN_HAND], { mouth: 'open' }),
  atTheMachine(ARMS_SIP, [MUG_IN_HAND], { eyes: 'closed' }),
];

/** How long each part of the desk job lasts in the loop. */
export const DESK_JOB_PART_MS = 4000;

/** 24 frames (12 s), looped: 4 s of typing, 4 s at the whiteboard, 4 s at the coffee machine. */
export const DESK_JOB_POSE: Animation = {
  name: 'pose.deskJob',
  frames: sequence([
    { frames: TYPING, ms: DESK_JOB_PART_MS },
    { frames: WHITEBOARD, ms: DESK_JOB_PART_MS },
    { frames: COFFEE, ms: DESK_JOB_PART_MS },
  ]),
};

// =====================================================================================
// Manual labor
// =====================================================================================

/** A yellow hard hat on the head top, over the hair: a dome with a ridge, a brim. Front layer. */
export const HARD_HAT = defineSprite({
  name: 'prop.manualLabor.hardHat',
  origin: [12, 5],
  rows: [
    '.......kkkkkkkkkk.......',
    '.....kkyyyyooyyyykk.....',
    '....kywyyyyooyyyyyyk....',
    '...kywyyyyyooyyyyyyyk...',
    '...kyyyyyyyooyyyyyyyk...',
    '..kyyyyyyyyooyyyyyyyyk..',
    '.kkooooooooooooooooookk.',
    'kyyyyyyyyyyyyyyyyyyyyyyk',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** The hard hat from the side: the dome fuller toward the front, flowing into the visor. */
export const HARD_HAT_SIDE = defineSprite({
  name: 'prop.manualLabor.hardHat.side',
  origin: [10, 6],
  rows: [
    '.........k..............', // 0
    '.....kkkkokkkkk.........',
    '....kyyyooyyyyykk.......',
    '..kkwyyyooyyyyyyyk......',
    '..kwyyyyooyyyyyyyyk.....',
    '.kyyyyyyooyyyyyyyyyk....', // 5
    '.kyyyyyyooyyyyyyyyyk....',
    '.koooooooooooooooookkkk.',
    'kyyyyyyyyyyyyyyyyyyyyyyk',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** Mining, winding up: the near arm across the back of the trunk, the hand just behind the head. */
export const SIDE_ARMS_PICK_UP = defineSprite({
  name: 'gnocchi.side.arms.pickUp',
  origin: [16, 31],
  anchors: { handR: [4, 13], handL: [14, 21] },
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
    '....kk..........................',
    '...kwwk.........................',
    '...kwwkk........................',
    '....kk..kkk.....................', // 15
    '...........kkk..................',
    '..............kk................',
    '................................',
    '................................',
    '................................', // 20
    '................................',
    '................................',
    '................................',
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

/** Mining, winding up: the near arm across the back of the trunk, the hand just behind the head, fit. */
export const SIDE_ARMS_PICK_UP_FIT = defineSprite({
  name: 'gnocchi.side.arms.pickUp.fit',
  origin: [16, 31],
  anchors: { handR: [4, 13], handL: [14, 21] },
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
    '....kk..........................',
    '...kwwk.........................',
    '...kwwkk........................',
    '....kk.kkkk.....................', // 15
    '.........kkkkk..................',
    '............kkkk................',
    '..............kk................',
    '................................',
    '................................', // 20
    '................................',
    '................................',
    '................................',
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

/** Mining, over the head: the hand above the back of the head. */
export const SIDE_ARMS_PICK_MID = defineSprite({
  name: 'gnocchi.side.arms.pickMid',
  origin: [16, 31],
  anchors: { handR: [5, 9], handL: [14, 21] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '.....kk.........................',
    '....kwwk........................',
    '....kwwk........................', // 10
    '.....kkk........................',
    '........kk......................',
    '..........k.....................',
    '...........k....................',
    '............kk..................', // 15
    '..............k.................',
    '...............k................',
    '................................',
    '................................',
    '................................', // 20
    '................................',
    '................................',
    '................................',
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

/** Mining, over the head: the hand above the back of the head, fit. */
export const SIDE_ARMS_PICK_MID_FIT = defineSprite({
  name: 'gnocchi.side.arms.pickMid.fit',
  origin: [16, 31],
  anchors: { handR: [5, 9], handL: [14, 21] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '.....kk.........................',
    '....kwwk........................',
    '....kwwk........................', // 10
    '.....kkk........................',
    '........kk......................',
    '.........kk.....................',
    '..........kk....................',
    '...........kkk..................', // 15
    '.............kk.................',
    '..............kk................',
    '...............k................',
    '................................',
    '................................', // 20
    '................................',
    '................................',
    '................................',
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

/** Mining, the strike: the near arm low along the belly, forward. */
export const SIDE_ARMS_PICK_STRIKE = defineSprite({
  name: 'gnocchi.side.arms.pickStrike',
  origin: [16, 31],
  anchors: { handR: [24, 22], handL: [14, 21] },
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
    '................................', // 15
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 20
    '...................k....kk......',
    '....................kkkkwwk.....',
    '.......................kwwk.....',
    '........................kk......',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Mining, the strike: the near arm low along the belly, forward, fit. */
export const SIDE_ARMS_PICK_STRIKE_FIT = defineSprite({
  name: 'gnocchi.side.arms.pickStrike.fit',
  origin: [16, 31],
  anchors: { handR: [24, 22], handL: [14, 21] },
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
    '................................', // 15
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 20
    '...................k....kk......',
    '...................kkkkkwwk.....',
    '....................kk.kwwk.....',
    '........................kk......',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The pickaxe in the near hand: a brown handle, a grey head with its tips bent back. Behind the head. */
export const PICKAXE_UP = defineSprite({
  name: 'prop.manualLabor.pickaxe.up',
  origin: [10, 7],
  rows: [
    '...ggGG....', // 0
    '..ggG......',
    '.ggG.......',
    '.gGN.......',
    'ggG.NN.....',
    'gG....NN...', // 5
    'gG......NN.',
    '.GG.......N',
    '.gG........',
    '..G........',
  ],
});

/** Above the hat. */
export const PICKAXE_MID = defineSprite({
  name: 'prop.manualLabor.pickaxe.mid',
  origin: [2, 12],
  rows: [
    '...ggg.....', // 0
    '.ggGGggg...',
    'GGG..GGGg..',
    '......NGgg.',
    '.....N..Gg.',
    '.....N...G.', // 5
    '....N.....G',
    '....N......',
    '....N......',
    '...N.......',
    '...N.......', // 10
    '..N........',
    '..N........',
  ],
});

/** The front spike on the cliff face. */
export const PICKAXE_STRIKE = defineSprite({
  name: 'prop.manualLabor.pickaxe.strike',
  origin: [0, 10],
  rows: [
    '..gggg....', // 0
    'GGGGGGgg..',
    '.....GGgg.',
    '.....N.Gg.',
    '.....N.Ggg',
    '....N...Gg', // 5
    '...N....G.',
    '..N.....G.',
    '..N.......',
    '.N........',
    'N.........', // 10
  ],
});

/** A rocky cliff at the right: faceted grey stone, a dirt cap, dirt pockets, big lumps of coal, gold specks. */
export const CLIFF = defineSprite({
  name: 'prop.manualLabor.cliff',
  origin: [0, 0],
  rows: [
    '........................................kkkkkk.kkkkkkkkkkkkkkk', // 0
    '........................................knnnnnknnnnnNNnnnnnnnk',
    '......................................kknnnnnnnnnnnnnNnnnnnnnk',
    '.....................................knnnnnnnnnnnnnnnNnnnnnnnk',
    '...................................kknnnggggggnggggggGgggggggk',
    '..................................kNNnnngggggggggggggGgggggggk', // 5
    '.................................knnNNGGgggggggggggggGgggggggk',
    '..........................kkkkkkknnnnggGGGgggggGGGGGGGGGgggggk',
    '.........................knnNnnnnnnggggggGGGGGGggggggggGGGgggk',
    '........................knnnNnnnnnggggggggGggggggggggggggGGGgk',
    '......................kknnnnNnnnngggggggggGggggggggggggggggGGk', // 10
    '..............kkkkk..knnnnggGgggggggggggggGggggggggggggggggggk',
    '.............knnnnnkknnnngggGgggggggggggggGggggggggggggggggggk',
    '............knnnnnnnnnnnggggGgggggggggggggGgggggggggkkkggggggk',
    '..........kkNNnnnnnnnnggggggGGGGGGGGGGGGGGGggggggggkkGkkkggggk',
    '.........knnnNGgggyyngggggggGgGGGGggggggggGgggggggkkGkkGkggggk', // 15
    '.......kknnnngGGggyogggggggGgggggGGGGgggggGgggggggkGkkkkkggggk',
    '.......knnnngggGGGggggggggGgggggggggGGGGggGggggggggkkkGkgGGGGk',
    '..kkkkknnngggggggGGggggggGgggggggggggggGGGGGGgggggggkkkGGggggk',
    'kknnnnnnngggggggggGGGGGGGGggggkkkgggGGGgggGgGGGGgGGGGggggggggk',
    'knnnnnnggggggggggggGgggggGGGgkkGkkkGgggggGgggggGGggggggggggggk', // 20
    'knnnnnngggggggggggGggggggggGkkGkkGkgggggGggggggGgggggggggggggk',
    'kngggggggggggggggGggggggggggkGkkkkkggggGgggggggGgggggggggggggk',
    'kGgggggyygggggggGggggggggggggkkkGkggggGggggggggGgggggggggggggk',
    'kGGGGGgyogggggggGggggggggggggGkkkgggggGgggggGGGGgggggggggggggk',
    'kgGggGGGGGGGgggGggggggggggggggGGgggggGgggGGGgggGgggggggggggggk', // 25
    'kgGGgggggggGGGGggggggggggggggggGggggGgGGGggggggGGggggggggggggk',
    '.kgGggggggggkkkGgggggggggggggggGGggGGGggggggggggGggggggggggggk',
    '.kgGgggggggkkGkkkgggggggggggggggGGGgggggggggggggGGgggggggggggk',
    '.kgGGgggggkkGkkGkgggggggggggggggGgyyggggggggggggGGGGGGGGGggggk',
    '.kggGgggggkGkkkkkgggggggggggggggGGyoGGGGGGGGGGGGggggggggGGGGGk', // 30
    '..kgGGgggggkkkGkGGggggggggggggggGggggggggggggggGggggggggggGggk',
    '..kggGggggggkkkGGGGGGGGggggggggGgggggggggggggggGgggggggggGgggk',
    'kkgggGgggggggGGgggggggGGGGGgggGgggggggggggkkkggGggggggggGggggk',
    'kGGGGGGGGgggGgggggggggggggGGGGgggggggggggkkGkkkGgggggggGgggggk',
    'kknnnnnnNGGGgggggggggggggggggGggggggggggkkGkkGkGggggGGGggggggk', // 35
    '..knnnnnnNgGGggggggggggggggggGGGggggggggkGkkkkkGgGGGggGggggggk',
    '..knnnnnNgggGggggggggggggggggGgGGGgggggggkkkGkgGGgggggGGgggggk',
    '..knnnnNggggGGggggggggkkkgggGggggGGGggggggkkkgGggggggggGgggggk',
    '.knnnnNggggggGGggggggkkGkkkGgggggggGGGgggggggGGGyyGGGGGGGggggk',
    '.knnnNggggggggGgggggkkGkkGkggggggggggGGGggggGnnnyonnnnnnNGGggk', // 40
    '.kNNNgggggggggGGggggkGkkkkkggggggggggggGGGGGnnnnnnnnnnnnnnNGGk',
    '.kggGGgggggggggGgggggkkkGkgggggggggggggggGNnnnnnnnnnnnnnnnnnnk',
    'kggggGGGgggggggGGgggggkkkgggggggggggggggggGnnnnnnnnnnnnnnnnnnk',
    'kggggggGGgggggggGGgggggGggggggggggggggggggGnnnnnnnnnnnnnnnnnnk',
    'kgggggggGGgggggggGggggGgggggggggggggggggggGNnnnnnnnnnnnnnnnnnk', // 45
    'kggggggggGGggggggGGggGgggggggggggggggggggggGnnnnnnnnnnnnnnnnnk',
  ],
});

/** The cracks spreading from where the spike lands, one more after each strike. */
export const CRACK_1 = defineSprite({
  name: 'prop.manualLabor.crack.1',
  origin: [0, 0],
  rows: [
    '.............', // 0
    '.............',
    '.............',
    '.............',
    '.............',
    '.............', // 5
    '.....k.......',
    '....k........',
    '..kk.........',
    'kk...........',
    '.............', // 10
    '.............',
    '.............',
    '.............',
    '.............',
  ],
});

export const CRACK_2 = defineSprite({
  name: 'prop.manualLabor.crack.2',
  origin: [0, 0],
  rows: [
    '.............', // 0
    '.............',
    '......k......',
    '......k......',
    '......k......',
    '.....k.......', // 5
    '.....k.......',
    '....k........',
    '..kk.........',
    'kk..kk..kk...',
    '......kk.....', // 10
    '.............',
    '.............',
    '.............',
    '.............',
  ],
});

export const CRACK_3 = defineSprite({
  name: 'prop.manualLabor.crack.3',
  origin: [0, 0],
  rows: [
    '.........k...', // 0
    '.......kk....',
    '......k......',
    '......k......',
    '......k......',
    '.....k.......', // 5
    '.....k.......',
    '....k........',
    '..kk.........',
    'kk..kk..kk...',
    '......kk..k..', // 10
    '......k....k.',
    '.......k....k',
    '.......k.....',
    '.......k.....',
  ],
});

/** Chips flying back from the spike. */
export const CHIPS = defineSprite({
  name: 'prop.manualLabor.chips',
  origin: [0, 0],
  rows: [
    '....gG..',
    '........',
    'gG......',
    '......gG',
    '........',
    '..gG....',
  ],
});

/** A pebble falling from the cliff face. */
export const FALLING_PEBBLE = defineSprite({
  name: 'prop.manualLabor.falling',
  origin: [0, 0],
  rows: [
    '.kk.',
    'kgGk',
    '.kk.',
  ],
});

/** The pile of pebbles at the foot of the cliff, growing after each strike. */
export const PILE_1 = defineSprite({
  name: 'prop.manualLabor.pile.1',
  origin: [0, 0],
  rows: [
    '..............',
    '..............',
    '.kk...........',
    'kgGk.kk.......',
    '....kgGk......',
  ],
});

export const PILE_2 = defineSprite({
  name: 'prop.manualLabor.pile.2',
  origin: [0, 0],
  rows: [
    '...kk.........',
    '..kgGk........',
    '.kk.....kk....',
    'kgGk.kkkgGk...',
    '....kgGk......',
  ],
});

export const PILE_3 = defineSprite({
  name: 'prop.manualLabor.pile.3',
  origin: [0, 0],
  rows: [
    '...kk.........',
    '..kgGkkk......',
    '.kk..kgGkk....',
    'kgGk.kkkgGkkk.',
    '....kgGk..kgGk',
  ],
});

/** A mine cart on a short track at the left, heaped with coal and a few gold nuggets. */
export const MINE_CART = defineSprite({
  name: 'prop.manualLabor.cart',
  origin: [0, 0],
  rows: [
    '...............kkk......................', // 0
    '.............kkGkkkk..kk................',
    '............kkkkkGkkkkGkk...............',
    '...........kkGkyykkkGkkkkk..............',
    '..........kkkkkyokkkkkkyykk.............',
    '.........kkkkkkkkkkkkkkkkkkk............', // 5
    '.........ggggggggggggggggggg............',
    '.........kGGGGGGGGGGGGGGGGGk............',
    '.........kGGgGGGGGgGGGGGgGGk............',
    '.........kGGGGGGGGGGGGGGGGGk............',
    '..........kkkkkkkkkkkkkkkkk.............', // 10
    '..........kGGGGGGGGGGGGGGGk.............',
    '..........kGGkkkGGGGGGkkkGk.............',
    '...........kkgGgkkkkkkgGgk..............',
    '............kGkGk....kGkGk..............',
    '.............kkk......kkk...............', // 15
    'gggggggggggggggggggggggggggggggggggggggg',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    '.NNN..NNN..NNN..NNN..NNN..NNN..NNN..NNN.',
  ],
});

/** Dirt ground, a 64×24 tile repeated across the screen. Origin: its top-left corner. */
export const DIRT = defineSprite({
  name: 'prop.manualLabor.dirt',
  origin: [0, 0],
  rows: [
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN', // 0
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnNnnnnnnNnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnennnnnnnnnnnnnnnnnnnnnnnnnnnkknnnnnn', // 5
    'nnnnnnnnnnnnnnenennnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnennennkggknnnnn',
    'nnnnnnnnnnnennnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnennkknennnn',
    'nnnnnnnnnnnkknnnNnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnn',
    'nnnnnnnnnnkggknnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnennnnnnnnnnnnnn',
    'NnnnnnnnnnnkknnnnnnnnnnnnnnnnnNNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 10
    'nnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnennnnnnennnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnennnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnennnnnnNnnnnnnnnnnnnnNnnkknnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnkggknnnnnnnnnnnnnnnnnnnn', // 15
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNkknnnnnnnnnnnnnNnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnNnnnnnnkknnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnennn',
    'nnnnnnnNnnnnnnnnnnnnnnnnkggknnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnkknnnnnnnnnnNnnnnnnnnnnnnnnnnnnnNnnnnnn', // 20
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
  ],
});

/** The jackhammer: a T handle with red grips, a yellow body, the bit in the slab. Drawn among the body parts, between the trunk and the arms. Origin: the pet origin. */
export const JACKHAMMER = defineSprite({
  name: 'prop.manualLabor.jackhammer',
  origin: [8, 10],
  rows: [
    'kkkkkkkkkkkkkkkk', // 0
    'krrrGGGGGGGGrrrk',
    'kkkkkkkkkkkkkkkk',
    '....kkkkkkkk....',
    '....kyyyyyyok...',
    '....kyGGGGyok...', // 5
    '....kyyyyyyok...',
    '....kyyyyyyok...',
    '....kkkkkkkk....',
    '......kggk......',
    '......kggk......', // 10
    '......kggk......',
    '.......kk.......',
  ],
});

/** Both hands on the jackhammer's grips. */
export const ARMS_JACKHAMMER = defineSprite({
  name: 'gnocchi.arms.jackhammer',
  origin: [16, 31],
  anchors: { handL: [8, 22], handR: [23, 22] },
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
    '................................', // 15
    '................................',
    '................................',
    '................................',
    '....k......................k....',
    '.....k....................k.....', // 20
    '......k.kk............kk.k......',
    '.......kwwk..........kwwk.......',
    '.......kwwk..........kwwk.......',
    '........kk............kk........',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Both hands on the jackhammer's grips, fit. */
export const ARMS_JACKHAMMER_FIT = defineSprite({
  name: 'gnocchi.arms.jackhammer.fit',
  origin: [16, 31],
  anchors: { handL: [8, 22], handR: [23, 22] },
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
    '................................', // 15
    '................................',
    '................................',
    '....k......................k....',
    '...kkk....................kkk...',
    '.....kk..................kk.....', // 20
    '......k.kk............kk.k......',
    '.......kwwk..........kwwk.......',
    '.......kwwk..........kwwk.......',
    '........kk............kk........',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** A concrete sidewalk (the pet stands on it), the curb, then the road with its lane markings; a 64×24 tile. Origin: its top-left corner. */
export const ROAD = defineSprite({
  name: 'prop.manualLabor.road',
  origin: [0, 0],
  rows: [
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 0
    'gggggggggggggggGgggggggggggggggggggggggggggggggGgggggggggggggggg',
    'gggggggggggggggGgggggggggggggggggggggggggggggggGgggggggggggggggg',
    'gggggggggggggggGgggggggggggggggggggggggggggggggGgggggggggggggggg',
    'gggggggggggggggGgggggggggggggggggggggggggggggggGgggggggggggggggg',
    'gggggggggggggggGgggggggggggggggggggggggggggggggGgggggggggggggggg', // 5
    'gggggggggggggggGgggggggggggggggggggggggggggggggGgggggggggggggggg',
    'gggggggggggggggGgggggggggggggggggggggggggggggggGgggggggggggggggg',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkGGGGGGGGGGGGGGGGGGGGGGGGGG', // 10
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkkGGGGGGGGGGkGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkGGGGGGkGGGGGGGGGGGGGGG',
    'GGGGGGkGGGGkGGGGGGGGGGkGGGGGGGGGGGGkGGGGGGGGGGGGGGGGGGGGGGkGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkGGGGGGGGGGGGGGkGGGGkGGGGGG',
    'kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // 15
    'GGGGGGGGwwwwwwwwwwwwwwwwGGGGGGGGGGGGGGGkwwwwwwwwwwwwwwwwGkGGGGGG',
    'GGGGGGGGwwwwwwwwwwwwwwwwGGGGGGGGGGGGGGGGwwwwwwwwwwwwwwwwGGGGGGGG',
    'GGGGkGGGGGkkGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGkGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGkGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkGGGGGGGGGGGGGGGGGGGGGGGGG', // 20
    'GGGGGGGkGGGGGGGGGGGGGGGGGGGkGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGkGGGGGGkGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
  ],
});

/** A traffic cone on the sidewalk at the left. */
export const CONE = defineSprite({
  name: 'prop.manualLabor.cone',
  origin: [0, 0],
  rows: [
    '....k....', // 0
    '...kok...',
    '...kok...',
    '..kwwwk..',
    '..kwwwk..',
    '..koook..', // 5
    '.koooook.',
    '.kwwwwwk.',
    '.kwwwwwk.',
    'koooooook',
    'kkkkkkkkk', // 10
  ],
});

/** Three cinder blocks, their two holes facing us. */
export const CINDER_BLOCKS = defineSprite({
  name: 'prop.manualLabor.blocks',
  origin: [0, 0],
  rows: [
    '..........kkkkkkkkkkkk.....', // 0
    '.........kwwwwwwwwwwGk.....',
    '........kwwwwwwwwwwGGk.....',
    '.......kgggggggggggGGk.....',
    '.......kgkkkggkkkggGGk.....',
    '.......kgkkkggkkkggGGk.....', // 5
    '...kkkkkgGGGggGGGggGkkkkkkk',
    '..kwwwwkgggggggggggkwwwwwGk',
    '.kwwwwwkkkkkkkkkkkkwwwwwGGk',
    'kgggggggggggkgggggggggggGGk',
    'kgkkkggkkkggkgkkkggkkkggGGk', // 10
    'kgkkkggkkkggkgkkkggkkkggGGk',
    'kgGGGggGGGggkgGGGggGGGggGk.',
    'kgggggggggggkgggggggggggk..',
    'kkkkkkkkkkkkkkkkkkkkkkkk...',
  ],
});

/** A messy heap of bricks (orange tops, red fronts, dark red sides), one lying crooked across the others. */
export const BRICKS = defineSprite({
  name: 'prop.manualLabor.bricks',
  origin: [0, 0],
  rows: [
    '............kk..........', // 0
    '...........kookkk.......',
    '..........kooooookkk....',
    '.......kkkkoooooooookk..',
    '......koookrrroooooook..',
    '.....kooookrrrrrroooRk..', // 5
    '....krrrrrkrrrrrrrrRRk..',
    '...kkrrrrrrkkkrrrrrRRkkk',
    '..kokrrrrrrrkokkkrrRkoRk',
    '.kookkkkkkkkooooRkkkoRRk',
    'krrrrrrrkrrrrrrrkrrrrRRk', // 10
    'krrrrrrrkrrrrrrrkrrrrRk.',
    'krrrrrrrkrrrrrrrkrrrrk..',
    'kkkkkkkkkkkkkkkkkkkkk...',
  ],
});

/** The cracks spreading in the slab under the bit. Origin: the ground point. */
export const SLAB_CRACK_1 = defineSprite({
  name: 'prop.manualLabor.slabCrack.1',
  origin: [6, 0],
  rows: [
    '.......',
    '....k..',
    '...k...',
    '.k.....',
    'k......',
  ],
});

export const SLAB_CRACK_2 = defineSprite({
  name: 'prop.manualLabor.slabCrack.2',
  origin: [6, 0],
  rows: [
    '.............',
    '....k..k.....',
    '...k.....kk..',
    '.k..........k',
    'k............',
  ],
});

export const SLAB_CRACK_3 = defineSprite({
  name: 'prop.manualLabor.slabCrack.3',
  origin: [8, 0],
  rows: [
    '.................',
    '......k..k.......',
    '.....k.....kk....',
    '...k...k......k..',
    '.kk.....k......k.',
    'k.......k.......k',
  ],
});

/** Dust puffs at the bit, two frames. Origin: the ground point. */
export const DUST_1 = defineSprite({
  name: 'prop.manualLabor.dust.1',
  origin: [8, 2],
  rows: [
    '.ww........ww.',
    'wggw......wggw',
    '.ww........ww.',
  ],
});

export const DUST_2 = defineSprite({
  name: 'prop.manualLabor.dust.2',
  origin: [9, 3],
  rows: [
    '.ww..........ww.',
    'wggw........wggw',
    '.ww..........ww.',
    '................',
  ],
});

/** The hard hat sits over the hair, where the béret and the headband would be: they are put aside. */
const HARD_HAT_HIDES = ['cane', 'beret', 'headband'] as const;
/** A ground tile (dirt, the sidewalk and road), 64 px wide, repeated across the screen. */
const TILE_OFFSETS = [-80, -16, 48] as const;
const tiles = (tile: Sprite): PropPart[] => TILE_OFFSETS.map((x) => onGround('propBack', tile, [x, 0]));

// --- Mining (side view, facing right): three 2 s swings. Winding up and swinging over, the near
// arm is on the front layer, crossing the back of the trunk (over the hair, under the hat, never
// the face), the hand just behind the head. On the strike the trunk and the arm lean 1 px
// forward, the eye closes, the pickaxe's spike hits the cliff face and chips fly. After each strike
// a crack spreads and a pebble lands on the pile at the cliff's foot.

const CLIFF_OFFSET: Point = [18, -47];
const CRACK_OFFSET: Point = [18, -22];
const PILE_OFFSET: Point = [4, -5];
const CHIPS_OFFSET: Point = [9, -20];
const FALLING_OFFSET: Point = [13, -9];
const CART_OFFSET: Point = [-72, -18];
const CRACKS = [CRACK_1, CRACK_2, CRACK_3] as const;
const PILES = [PILE_1, PILE_2, PILE_3] as const;
const SWING = {
  up: { arms: SIDE_ARMS_PICK_UP, pickaxe: PICKAXE_UP },
  mid: { arms: SIDE_ARMS_PICK_MID, pickaxe: PICKAXE_MID },
  strike: { arms: SIDE_ARMS_PICK_STRIKE, pickaxe: PICKAXE_STRIKE },
} as const;
const SWING_STEPS = ['up', 'mid', 'strike', 'strike'] as const;

const mining = (f: number): PoseFrame => {
  const swing = Math.floor(f / SWING_STEPS.length);
  const step = f % SWING_STEPS.length;
  const { arms, pickaxe } = SWING[SWING_STEPS[step]!];
  const striking = SWING_STEPS[step] === 'strike';
  const hit = step === 2;
  // A crack spreads on each strike; its pebble lands on the pile on the next frame.
  const cracks = swing + (step >= 2 ? 1 : 0);
  const pile = swing + (step === 3 ? 1 : 0);
  return {
    view: 'side',
    body: striking
      ? [{ id: SIDE_LEGS.name }, { id: SIDE_TRUNK.name, offset: [1, 0] }, { id: arms.name, offset: [1, 0] }]
      : [{ id: SIDE_LEGS.name }, { id: SIDE_TRUNK.name }, { id: arms.name, front: true }],
    eyes: hit ? 'closed' : 'open',
    hides: HARD_HAT_HIDES,
    skull: [0, -7], // over the hard hat's peak and clear of the cliff
    props: [
      ...tiles(DIRT),
      onGround('propBack', MINE_CART, CART_OFFSET),
      onGround('propBack', CLIFF, CLIFF_OFFSET),
      ...(cracks > 0 ? [onGround('propBack', CRACKS[cracks - 1]!, CRACK_OFFSET)] : []),
      ...(pile > 0 ? [onGround('propBack', PILES[pile - 1]!, PILE_OFFSET)] : []),
      { layer: striking ? 'propFront' : 'propBack', id: pickaxe.name, anchor: 'handR' },
      { layer: 'front', id: HARD_HAT_SIDE.name, anchor: 'headTop' },
      ...(hit ? [onGround('propFront', CHIPS, CHIPS_OFFSET), onGround('propFront', FALLING_PEBBLE, FALLING_OFFSET)] : []),
    ],
  };
};
/** 12 frames (6 s): three swings (wind-up, overhead, strike, follow-through). */
export const MINING: PoseFrame[] = Array.from({ length: 12 }, (_, f) => mining(f));

// --- Jackhammer (front view): on the sidewalk, the jackhammer between the trunk and the arms. The
// trunk, the arms and the jackhammer shake, the legs stay; dust puffs at the bit and cracks spread
// in the slab.

const CONE_OFFSET: Point = [-44, -11];
const BLOCKS_OFFSET: Point = [22, -15];
const BRICKS_OFFSET: Point = [54, -14];
/** The shake of the trunk and the arms; the jackhammer only moves down with them. */
const SHAKE: readonly Point[] = [
  [0, 0],
  [1, 1],
  [0, 0],
  [-1, 1],
];
const SLAB_CRACKS = [SLAB_CRACK_1, SLAB_CRACK_2, SLAB_CRACK_3] as const;

const jackhammer = (i: number): PoseFrame => {
  const d = SHAKE[i % SHAKE.length]!;
  return {
    body: [
      { id: LEGS.name },
      { id: TRUNK.name, offset: d },
      { id: JACKHAMMER.name, prop: true, offset: [0, d[1]] },
      { id: ARMS_JACKHAMMER.name, offset: d },
    ],
    eyes: i % 6 === 5 ? 'closed' : 'open',
    hides: HARD_HAT_HIDES,
    props: [
      ...tiles(ROAD),
      onGround('propBack', CONE, CONE_OFFSET),
      onGround('propBack', CINDER_BLOCKS, BLOCKS_OFFSET),
      onGround('propBack', BRICKS, BRICKS_OFFSET),
      // A new crack every 2 s.
      onGround('propBack', SLAB_CRACKS[Math.min(SLAB_CRACKS.length - 1, Math.floor(i / 4))]!),
      { layer: 'front', id: HARD_HAT.name, anchor: 'headTop' },
      onGround('propFront', i % 2 ? DUST_2 : DUST_1),
    ],
  };
};
/** 12 frames (6 s): the shake every 2 frames, a blink every 3 s, the slab cracking every 2 s. */
export const JACKHAMMERING: PoseFrame[] = Array.from({ length: 12 }, (_, i) => jackhammer(i));

/** How long mining and the jackhammer last in the loop. */
export const MANUAL_LABOR_PART_MS = 6000;

/** 24 frames (12 s), looped: 6 s of mining, 6 s with the jackhammer. */
export const MANUAL_LABOR_POSE: Animation = {
  name: 'pose.manualLabor',
  frames: sequence([
    { frames: MINING, ms: MANUAL_LABOR_PART_MS },
    { frames: JACKHAMMERING, ms: MANUAL_LABOR_PART_MS },
  ]),
};

// =====================================================================================
// Busking
// =====================================================================================

/** A black mic stand at the left: a tripod base, a pole, a short boom, the mic just beside the face at mouth height. */
export const MIC_STAND = defineSprite({
  name: 'prop.busking.micStand',
  origin: [0, 0],
  rows: [
    '........kkk.', // 0
    '.......kgGgk',
    '.......kGgGk',
    '.....kk.kkk.',
    '....k.......',
    '....k.......', // 5
    '....k.......',
    '....k.......',
    '....k.......',
    '....k.......',
    '....k.......', // 10
    '....k.......',
    '....k.......',
    '....k.......',
    '....k.......',
    '..kkkkk.....', // 15
    'kk..k..kk...',
  ],
});

/** The open guitar case at the right, lying on the ground: a black shell, a red lining, coins in it. */
export const GUITAR_CASE = defineSprite({
  name: 'prop.busking.case',
  origin: [0, 0],
  rows: [
    '.................kkkkkk....',
    '.........kkkkk.kkkkkkkkkk..',
    'kkkkkkkkkkrrrkkkrrrryorrkk.',
    'kkrrrrrryorrrrrrrrrrrrrrrk.',
    'kkrrrrrrrrrrrrrryorrrrrrrkk',
    'kkRRRRRRRRrrrRRRrrrrrryoRk.',
    'kkkkkkkkkkrrrkkkrrrrrrrrkk.',
    '.........kkkkk.kkkkkkkkkk..',
    '.................kkkkkk....',
  ],
});

/** A coin flying into the case. */
export const COIN = defineSprite({
  name: 'prop.busking.coin',
  origin: [0, 0],
  rows: [
    '.kk.',
    'kyok',
    'kyok',
    '.kk.',
  ],
});

/** A sparkle where the coin lands. */
export const SPARKLE = defineSprite({
  name: 'prop.busking.sparkle',
  origin: [0, 0],
  rows: [
    '..w..',
    '.w.w.',
    'w.y.w',
    '.w.w.',
    '..w..',
  ],
});

/** The passers-by, seen from behind, cut by the bottom of the screen: other pastas, never gnocchis (a normal-yellow one beside a depressive pet would give its paler tint away). A ravioli. */
export const PASSERBY_RAVIOLI = defineSprite({
  name: 'prop.busking.passerby.ravioli',
  origin: [0, 0],
  rows: [
    '..kk.kk.kk.kk.kk..', // 0
    '.keekeekeekeekeek.',
    'kenenenenenenenenk',
    'keeeeeeeeeeeeeeeek',
    '.keeeeeeeeeeeeeek.',
    'keeeeeeeeeeeeeeeek', // 5
    'keeeeeeeeeeeeeeeek',
    '.keeeeeeeeeeeeeek.',
    'keeeeeeeeeeeeeeeek',
    'keeeeeeeeeeeeeeeek',
    '.keeeeeeeeeeeeeek.', // 10
    'keeeeeeeeeeeeeeeek',
    'keeeeeeeeeeeeeeeek',
    '.keeeeeeeeeeeeeek.',
  ],
});

/** A penne with a red cap. */
export const PASSERBY_PENNE = defineSprite({
  name: 'prop.busking.passerby.penne',
  origin: [0, 0],
  rows: [
    '...kkkkk...', // 0
    '..krrrrrk..',
    '..kRRRRRkkk',
    '.kkkkkkkkk.',
    '.kyoyoyoyk.',
    '.kyoyoyoyk.', // 5
    '.kyoyoyoyk.',
    '.kyoyoyoyk.',
    '.kyoyoyoyk.',
    '.kyoyoyoyk.',
    '.kyoyoyoyk.', // 10
    '.kyoyoyoyk.',
    '.kyoyoyoyk.',
    '.kyoyoyoyk.',
    '.kyoyoyoyk.',
    '.kyoyoyoyk.', // 15
  ],
});

/** A farfalle. */
export const PASSERBY_FARFALLE = defineSprite({
  name: 'prop.busking.passerby.farfalle',
  origin: [0, 0],
  rows: [
    '.kkk..........kkk..', // 0
    'kyyyk........kyyyyk',
    'kyoyyk......kyyoyyk',
    'kyyoyyk....kyyoyyyk',
    'kyyyoyykkkkyyoyyyyk',
    'kyyyyoykyykyoyyyyyk', // 5
    'kyyyyyykyykyyyyyyyk',
    'kyyyyoykyykyoyyyyyk',
    'kyyyoyykkkkyyoyyyyk',
    'kyyoyyk....kyyoyyyk',
    'kyoyyk......kyyoyyk', // 10
    'kyyyk........kyyyyk',
    'kyyk..........kyyk.',
  ],
});

/** A pasta shell with a béret. */
export const PASSERBY_SHELL = defineSprite({
  name: 'prop.busking.passerby.shell',
  origin: [0, 0],
  rows: [
    '.................', // 0
    '........k........',
    '....kkkkkkkkk....',
    '...kGGGGGGGGGk...',
    '....kkkkkkkkk....',
    '.....kkkkkkkk....', // 5
    '....koyooyooyk...',
    '...kyoyooyooyyk..',
    '..kyoyoyoyoyoyyk.',
    '..kyoyoyoyoyoyyk.',
    '.kyoyyoyoyyoyoyyk', // 10
    '.kyoyyoyoyyoyoyyk',
    '.kyoyoyyoyyoyoyyk',
    '.koyyoyyoyyoyyoyk',
    '.koyyoyyoyyoyyoyk',
  ],
});

/** The penne filming it: a phone held up at its right, seen from the back (its lens). */
export const PASSERBY_PENNE_PHONE = defineSprite({
  name: 'prop.busking.passerby.penne.phone',
  origin: [0, 0],
  rows: [
    '.........kkk.', // 0
    '.........kwk.',
    '.........kGk.',
    '.........kGk.',
    '.........kkk.',
    '...kkkkk....k', // 5
    '..krrrrrk...k',
    '..kRRRRRkkkk.',
    '.kkkkkkkkk...',
    '.kyoyoyoyk...',
    '.kyoyoyoyk...', // 10
    '.kyoyoyoyk...',
    '.kyoyoyoyk...',
    '.kyoyoyoyk...',
    '.kyoyoyoyk...',
    '.kyoyoyoyk...', // 15
    '.kyoyoyoyk...',
    '.kyoyoyoyk...',
    '.kyoyoyoyk...',
    '.kyoyoyoyk...',
    '.kyoyoyoyk...', // 20
  ],
});

/** The shell filming it, its phone up at its right. */
export const PASSERBY_SHELL_PHONE = defineSprite({
  name: 'prop.busking.passerby.shell.phone',
  origin: [0, 0],
  rows: [
    '..............kkk.', // 0
    '..............kwk.',
    '..............kGk.',
    '..............kGk.',
    '..............kkk.',
    '...............k..', // 5
    '........k......k..',
    '....kkkkkkkkk..k..',
    '...kGGGGGGGGGk.k..',
    '....kkkkkkkkk..k..',
    '.....kkkkkkkk..k..', // 10
    '....koyooyooyk.k..',
    '...kyoyooyooyyk...',
    '..kyoyoyoyoyoyyk..',
    '..kyoyoyoyoyoyyk..',
    '.kyoyyoyoyyoyoyyk.', // 15
    '.kyoyyoyoyyoyoyyk.',
    '.kyoyoyyoyyoyoyyk.',
    '.koyyoyyoyyoyyoyk.',
    '.koyyoyyoyyoyyoyk.',
  ],
});

/** A small lattice tower far away, behind the row of trees (drawn first: the trees cover its base). */
export const BUSKING_TOWER = defineSprite({
  name: 'scenery.busking.tower',
  origin: [0, 0],
  rows: [
    '........G........', // 0
    '........G........',
    '........N........',
    '.......NNN.......',
    '.......NnN.......',
    '.......N.N.......', // 5
    '.......NnN.......',
    '.......N.N.......',
    '.......NnN.......',
    '.......N.N.......',
    '.......NnN.......', // 10
    '.......N.N.......',
    '......NNNNN......',
    '.......N.N.......',
    '.......NnN.......',
    '......Nn.nN......', // 15
    '......N.n.N......',
    '......Nn.nN......',
    '......N.n.N......',
    '.....N.n.n.N.....',
    '.....Nn.n.nN.....', // 20
    '....NNNNNNNNN....',
    '....N.n.n.n.N....',
    '....Nn.n.n.nN....',
    '....N.NNNNN.N....',
    '...N.N.....N.N...', // 25
    '...NnN.....NnN...',
    '..NnN.......NnN..',
    '..NN.........NN..',
    '.NN...........NN.',
    '.NN...........NN.', // 30
    'NN.............NN',
  ],
});

/** A distant row of round trees, no black outline (they are far). */
export const BUSKING_TREES = defineSprite({
  name: 'scenery.busking.trees',
  origin: [0, 0],
  rows: [
    '................................................................................................................................................................', // 0
    '................................................................................................................................................................',
    '..................................LLLLL...................................................................LLLLL.................................................',
    '..........LLLLL.................LLlllllLL.........LLLLL...........................LLLLL.................LLlllllLL.................LLLLL...................LLLLL.',
    '........LLlllllLL.........LLLLLLlllllllllL......LLlllllLL.........LLLLL.........LLlllllLL.LLLLL........LlllllllllL........LLLLL.LLlllllLL...............LLlllllL',
    '..LLLLLLlllllllllL......LLllllllllllllllllLLLLLLlllllllllL......LLlllllLL.LLLLLLlllllllllLlllllLL......lllllllllllLLLLL.LLlllllLlllllllllLLLLLL........Lllllllll', // 5
    'LLllllllllllllllllLLLLLLllllllllllllllllllllllllllllllllllLLLLLLlllllllllLlllllllllllllllllllllllLLLLLLllllllllllllllllLlllllllllllllllllllllllLL.LLLLLlllllllll',
    'lllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllLllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 10
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', // 15
  ],
});

/** A plane tree: one round crown, outlined only around it, shaded at the bottom right. */
export const BUSKING_TREE = defineSprite({
  name: 'scenery.busking.tree',
  origin: [0, 0],
  rows: [
    '........................', // 0
    '.........kkkkkkk........',
    '.......kklllllllkk......',
    '.....kklwlllllllllkk....',
    '....kllwllllllllllllk...',
    '...klllllllllllllllllk..', // 5
    '...klllllllllllllllllk..',
    '..kllllllllllllllllllLk.',
    '..klllllllllllllllllLLk.',
    '..kllllllllllllllllLLLk.',
    '..kllllllllllllllLLLLLk.', // 10
    '..klllllllllllllLLLLLLk.',
    '.klllllllllllllLLLLLLLk.',
    '.kllllllllllllLLLLLLLLLk',
    '.kllllllllllLLLLLLLLLLk.',
    '..kllllllllLLLLLLLLLLLk.', // 15
    '..kkllllllLLLLLLLLLLLk..',
    '....kkkkkkkkkkkkkkkkk...',
    '..........kkkk..........',
    '..........kNnk..........',
    '..........kNnk..........', // 20
    '..........kNnk..........',
    '..........kNnk..........',
    '..........kNnk..........',
    '..........kNnk..........',
    '..........kNnk..........', // 25
    '..........kNnk..........',
    '..........kNnk..........',
    '..........kNnk..........',
    '..........kNnk..........',
    '..........kNnk..........', // 30
    '..........kNnk..........',
    '..........kNnk..........',
    '..........kkkk..........',
  ],
});

/** The square: pale paving with a dotted joint pattern, a kerb at the back. */
export const BUSKING_PAVING = defineSprite({
  name: 'scenery.busking.paving',
  origin: [0, 0],
  rows: [
    'gggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg', // 0
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeen',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 5
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeen', // 10
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 15
    'eeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeen',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 20
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeen',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 25
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeen',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 30
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeeneeeeen',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 35
  ],
});

/** A green bench: wooden slats, black iron legs. */
export const BUSKING_BENCH = defineSprite({
  name: 'scenery.busking.bench',
  origin: [0, 0],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkk.', // 0
    '.LLLLLLLLLLLLLLLLLLLLLLLL.',
    '.kkkkkkkkkkkkkkkkkkkkkkkk.',
    '.LLLLLLLLLLLLLLLLLLLLLLLL.',
    '.kkkkkkkkkkkkkkkkkkkkkkkk.',
    '..kk..................kk..', // 5
    '..kk..................kk..',
    'kkkkkkkkkkkkkkkkkkkkkkkkkk',
    'LLkkLLLLLLLLLLLLLLLLLLkkLL',
    'kkkkkkkkkkkkkkkkkkkkkkkkkk',
    '..kk..................kk..', // 10
    '..kk..................kk..',
    '..kk..................kk..',
  ],
});

/** A bush. */
export const BUSKING_BUSH = defineSprite({
  name: 'scenery.busking.bush',
  origin: [0, 0],
  rows: [
    '......................', // 0
    '......................',
    '.......kkkkkklkk......',
    '....kkllllllllllkkk...',
    '...klllllllllllllllk..',
    '..klllllllllllllllllk.', // 5
    '.klllllllllllllllllllk',
    '.klllllllllllllllllLLk',
    '.klllllllllllllllLLLLk',
    '..kllllllllllllLLLLLk.',
    '...klllllllllLLLLLLk..', // 10
    '....kkkllllLLLLLkkk...',
  ],
});

// --- The busking spot: a still Paris square (no scrolling). The tower is drawn first: the row of
// far trees covers its base.

const HORIZON = 96;

/** Busking: the square behind the pet, still. */
export const BUSKING: Scenery = {
  name: 'busking',
  layers: [
    {
      depth: 'back',
      items: [
        { id: BUSKING_TOWER.name, x: 128, y: HORIZON - 22 },
        { id: BUSKING_TREES.name, x: 0, y: HORIZON - 4 },
        { id: BUSKING_TREE.name, x: 8, y: HORIZON - 22 },
        { id: BUSKING_TREE.name, x: 98, y: HORIZON - 22 },
        { id: BUSKING_PAVING.name, x: 0, y: HORIZON + 12 },
        { id: BUSKING_BENCH.name, x: 14, y: HORIZON + 6 },
        { id: BUSKING_BUSH.name, x: 120, y: HORIZON + 7 },
      ],
    },
  ],
};

// --- Busking: the arts guitar and strumming arms (among the body parts, on the front layer),
// eyes closed, singing on the first two frames of every four. Notes rise on both sides of the
// head. The mic stand at the left, the case at the right; a coin flies in every 6 s and lands
// with a sparkle. One passer-by at a time walks across the bottom of the screen.

const MIC_OFFSET: Point = [-22, -16];
const CASE_OFFSET: Point = [15, -9];
const SPARKLE_OFFSET: Point = [22, -9];
/** The coin's flight into the case, from the pet's place. */
const COIN_PATH: readonly Point[] = [
  [44, -34],
  [36, -24],
  [28, -14],
];
/** A note's place on its way up, from the head top: on the right (as in arts), on the left. */
const NOTE_RIGHT: readonly Point[] = [
  [13, 2],
  [15, -2],
  [14, -6],
];
const NOTE_LEFT: readonly Point[] = [
  [-19, 0],
  [-21, -4],
  [-20, -8],
];
/** The pink and gold notes (from Art 3) are 2 px wider: on the left, they start further out. */
const NOTE_LEFT_BIG: readonly Point[] = NOTE_LEFT.map(([x, y]) => [x - 2, y]);
/** The coin and the music loop every 12 frames (6 s). */
const BUSKING_LOOP = 12;

/** The passers-by, in turn, and how far below the pet's place each one walks (cut by the screen). */
const PASSERS_BY = [
  { sprite: PASSERBY_RAVIOLI, y: 11 },
  { sprite: PASSERBY_PENNE, y: 8 },
  { sprite: PASSERBY_FARFALLE, y: 12 },
  { sprite: PASSERBY_SHELL, y: 9 },
] as const;
/**
 * The same passers-by around a famous busker (fame 3, milestone 10): the penne and the shell film it
 * as they cross, their phone held up above them (the sprite is that much taller: `y` keeps their feet
 * where they were); the ravioli and the farfalle pass as usual.
 */
const FAMOUS_PASSERS_BY = [
  PASSERS_BY[0],
  { sprite: PASSERBY_PENNE_PHONE, y: 3 },
  PASSERS_BY[2],
  { sprite: PASSERBY_SHELL_PHONE, y: 4 },
] as const;
/** Each passer-by takes 6 s to cross the screen, 16 px a frame, bobbing 1 px. */
const PASSING_FRAMES = 12;
const PASSING_STEP = 16;
/** Where they start: from the left (walking right) or the right (walking left), in turn. */
const FROM_THE_LEFT = -100;
const FROM_THE_RIGHT = 80;

const passerBy = (i: number, famous: boolean): PropPart => {
  const n = Math.floor(i / PASSING_FRAMES);
  const j = i % PASSING_FRAMES;
  const { sprite, y } = (famous ? FAMOUS_PASSERS_BY : PASSERS_BY)[n % PASSERS_BY.length]!;
  const x = n % 2 === 0 ? FROM_THE_LEFT + PASSING_STEP * j : FROM_THE_RIGHT - PASSING_STEP * j;
  return onGround('propFront', sprite, [x, y + (j % 2)]);
};

const busking = (i: number, art: ArtLevel, famous: boolean): PoseFrame => {
  // Each note rises for 3 frames, then rests for 3; the four are out of step.
  // From Art 3, the first note of each side is colored (`musicNote`).
  const notes = [
    { note: musicNote(art, 'right', 0, Math.floor(i / 6)), path: NOTE_RIGHT, step: i % 6 },
    { note: musicNote(art, 'right', 1, Math.floor((i + 3) / 6)), path: NOTE_RIGHT, step: (i + 3) % 6 },
    { note: musicNote(art, 'left', 0, Math.floor((i + 1) / 6)), path: art === 0 ? NOTE_LEFT : NOTE_LEFT_BIG, step: (i + 1) % 6 },
    { note: musicNote(art, 'left', 1, Math.floor((i + 4) / 6)), path: NOTE_LEFT, step: (i + 4) % 6 },
  ].filter(({ step }) => step < 3);
  const c = i % BUSKING_LOOP;
  return {
    body: [
      { id: LEGS.name },
      { id: TRUNK.name },
      { id: GUITAR.name, prop: true, front: true },
      { id: (i % 2 ? ARMS_GUITAR_STRUM : ARMS_GUITAR).name, front: true },
    ],
    eyes: 'closed',
    ...(i % 4 < 2 ? { mouth: 'open' as const } : {}),
    hides: ['cane'],
    props: [
      onGround('propBack', MIC_STAND, MIC_OFFSET),
      onGround('propBack', GUITAR_CASE, CASE_OFFSET),
      // The coin flies in on frames 8-10, the sparkle on 11.
      ...(c >= 8 && c < 11 ? [onGround('propFront', COIN, COIN_PATH[c - 8])] : []),
      ...(c === 11 ? [onGround('propFront', SPARKLE, SPARKLE_OFFSET)] : []),
      ...notes.map(
        ({ note, path, step }): PropPart => ({ layer: 'propFront', id: note.name, anchor: 'headTop', offset: path[step] }),
      ),
      ...(art === 5 ? butterflies(i) : []),
      passerBy(i, famous),
    ],
  };
};

const buskingPose = (name: string, art: ArtLevel, famous = false): Animation => ({
  name,
  frames: Array.from({ length: PASSING_FRAMES * PASSERS_BY.length }, (_, i) => busking(i, art, famous)),
  scenery: BUSKING.name,
});

/** 48 frames (24 s), looped: the music and the coin every 6 s, a new passer-by every 6 s. */
export const BUSKING_POSE: Animation = buskingPose('pose.busking', 0);
/** From Art 3: pink and gold notes. At Art 5: butterflies too (5.8). */
export const BUSKING_ART3_POSE: Animation = buskingPose('pose.busking.art3', 3);
export const BUSKING_ART5_POSE: Animation = buskingPose('pose.busking.art5', 5);
/** A famous busker (fame 3, milestone 10): the same, part of the crowd filming it. */
export const BUSKING_FAME3_POSE: Animation = buskingPose('pose.busking.fame3', 0, true);
export const BUSKING_ART3_FAME3_POSE: Animation = buskingPose('pose.busking.art3.fame3', 3, true);
export const BUSKING_ART5_FAME3_POSE: Animation = buskingPose('pose.busking.art5.fame3', 5, true);

export const WORK_ANIMATIONS: Animation[] = [
  DESK_JOB_POSE,
  MANUAL_LABOR_POSE,
  BUSKING_POSE,
  BUSKING_ART3_POSE,
  BUSKING_ART5_POSE,
  BUSKING_FAME3_POSE,
  BUSKING_ART3_FAME3_POSE,
  BUSKING_ART5_FAME3_POSE,
];

export const WORK_SPRITES = [
  DESK,
  PLANT,
  MOUSE,
  LAPTOP,
  ARMS_TYPE,
  ARMS_TYPE_FIT,
  ARMS_TYPE_2,
  ARMS_TYPE_2_FIT,
  WHITEBOARD_1,
  WHITEBOARD_2,
  WHITEBOARD_3,
  WHITEBOARD_4,
  WHITEBOARD_5,
  ARMS_DRAW_1,
  ARMS_DRAW_1_FIT,
  ARMS_DRAW_2,
  ARMS_DRAW_2_FIT,
  ARMS_DRAW_3,
  ARMS_DRAW_3_FIT,
  ARMS_DRAW_4,
  ARMS_DRAW_4_FIT,
  ARMS_DRAW_5,
  ARMS_DRAW_5_FIT,
  ARMS_DRAW_6,
  ARMS_DRAW_6_FIT,
  MARKER,
  COUNTER,
  COFFEE_MACHINE,
  ARMS_REACH_UP,
  ARMS_REACH_UP_FIT,
  DUAL_STREAM_1,
  DUAL_STREAM_2,
  HARD_HAT,
  HARD_HAT_SIDE,
  SIDE_ARMS_PICK_UP,
  SIDE_ARMS_PICK_UP_FIT,
  SIDE_ARMS_PICK_MID,
  SIDE_ARMS_PICK_MID_FIT,
  SIDE_ARMS_PICK_STRIKE,
  SIDE_ARMS_PICK_STRIKE_FIT,
  PICKAXE_UP,
  PICKAXE_MID,
  PICKAXE_STRIKE,
  CLIFF,
  CRACK_1,
  CRACK_2,
  CRACK_3,
  CHIPS,
  FALLING_PEBBLE,
  PILE_1,
  PILE_2,
  PILE_3,
  MINE_CART,
  DIRT,
  JACKHAMMER,
  ARMS_JACKHAMMER,
  ARMS_JACKHAMMER_FIT,
  ROAD,
  CONE,
  CINDER_BLOCKS,
  BRICKS,
  SLAB_CRACK_1,
  SLAB_CRACK_2,
  SLAB_CRACK_3,
  DUST_1,
  DUST_2,
  MIC_STAND,
  GUITAR_CASE,
  COIN,
  SPARKLE,
  PASSERBY_RAVIOLI,
  PASSERBY_PENNE,
  PASSERBY_FARFALLE,
  PASSERBY_SHELL,
  PASSERBY_PENNE_PHONE,
  PASSERBY_SHELL_PHONE,
  BUSKING_TOWER,
  BUSKING_TREES,
  BUSKING_TREE,
  BUSKING_PAVING,
  BUSKING_BENCH,
  BUSKING_BUSH,
];

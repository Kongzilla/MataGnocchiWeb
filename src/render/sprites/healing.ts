import type { Animation, PoseFrame } from '../animation';
import { sequence } from '../animation';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { ARMS, LEGS, TRUNK } from './gnocchi';

// Healing (spec 5.7, agreed with the user for 5f).
// - Doctor (8 s loop, 4 s each): a check-up on a blue exam table, an eye chart on the wall. The
//   doctor is a ravioli in a white coat with a head mirror and light-blue gloves, on a step stool
//   at the right end of the table: the stethoscope on the belly (the pet breathes in and out),
//   then the reflex hammer under the right knee, twice (the leg kicks).
// - Therapy (8 s loop): lying on a green chaise longue (the quarter turn, head on the rolled end
//   at the right), hands on the belly, talking; a thought bubble above: a rain cloud, then the
//   sun. The therapist sits in a wingback armchair at the left, seen from behind, writing on a
//   clipboard.
// Furniture and the other characters (the ravioli, the therapist) stand on the ground: they don't
// move in the head shake. The doctor is drawn whole for each frame, in front of the pet (its glove
// reaches onto the belly). Nothing covers the eyes or the mouth. The cane is put aside. Props are
// never palette-swapped and never use the body keys: the ravioli is beige pasta, not gnocchi.
//
// Keys: k outline, w white, g/G grey (light, dark), u blue, c light blue (gloves, display),
// r/R red, o orange, y yellow, e beige (pasta, paper), n/N wood and leather (brown, dark brown),
// l/L green, m purple, p pink (blush).

// =====================================================================================
// Doctor
// =====================================================================================

/** Sitting on the table: the hands resting on it at the sides. */
export const ARMS_SIT = defineSprite({
  name: 'gnocchi.arms.sit',
  origin: [16, 31],
  anchors: { handL: [2, 24], handR: [29, 24] },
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
    '....k......................k....', // 20
    '...k........................k...',
    '...k........................k...',
    '..kk........................kk..',
    '.kwwk......................kwwk.',
    '.kwwk......................kwwk.', // 25
    '..kk........................kk..',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Sitting on the table: the hands resting on it at the sides, fit. */
export const ARMS_SIT_FIT = defineSprite({
  name: 'gnocchi.arms.sit.fit',
  origin: [16, 31],
  anchors: { handL: [2, 24], handR: [29, 24] },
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
    '...kk......................kk...', // 20
    '..kk........................kk..',
    '...k........................k...',
    '..kk........................kk..',
    '.kwwk......................kwwk.',
    '.kwwk......................kwwk.', // 25
    '..kk........................kk..',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The reflex: the right foot kicks out to the side. */
export const LEGS_KICK = defineSprite({
  name: 'gnocchi.legs.kick',
  origin: [16, 31],
  anchors: { footL: [10, 29], footR: [27, 27] },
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
    '................................',
    '................................',
    '................................',
    '................................',
    '...........k........k...........', // 25
    '...........k.........kk.kkkk....',
    '...........k...........kwwwwk...',
    '.........kkkk...........kkkk....',
    '........kwwwwk..................',
    '.........kkkk...................', // 30
    '................................',
  ],
});

/** A blue exam table seen a little from above, a paper sheet on top (under the pet), grey legs. Origin: the ground point. */
export const EXAM_TABLE = defineSprite({
  name: 'prop.doctor.table',
  origin: [30, 19],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', // 0
    'kuuuuuuuuuuuwwwwwwwwwwwwwwwwwwwwwwwwuuuuuuuk',
    'kuuuuuuuuuuuwwwwwwwwwwwwwwwwwwwwwwwwuuuuuuuk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 5
    '..kkkk................................kkkk..',
    '..kwgk................................kwgk..',
    '..kwgk................................kwgk..',
    '..kwgk................................kwgk..',
    '..kwgk................................kwgk..', // 10
    '..kwgk................................kwgk..',
    '..kwgk................................kwgk..',
    '..kwgkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwgk..',
    '..kwgkggggggggggggggggggggggggggggggggkwgk..',
    '..kwgkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwgk..', // 15
    '..kwgk................................kwgk..',
    '..kwgk................................kwgk..',
    '..kkkk................................kkkk..',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
  ],
});

/** An eye chart on the wall at the left. */
export const EYE_CHART = defineSprite({
  name: 'prop.doctor.chart',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkk', // 0
    'kwwwwwwwwwwwwwk',
    'kwwwwkkkkkwwwwk',
    'kwwwwkwwwwwwwwk',
    'kwwwwkkkkwwwwwk',
    'kwwwwkwwwwwwwwk', // 5
    'kwwwwkkkkkwwwwk',
    'kwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwk',
    'kwwkkkwkwkwwwwk',
    'kwwkwwwkkkwwwwk', // 10
    'kwwkkwwkwkwwwwk',
    'kwwwwwwwwwwwwwk',
    'kwwkwkwkwkwwwwk',
    'kwwkkwkwkkwwwwk',
    'kwwwwwwwwwwwwwk', // 15
    'kwwrrrrrrrrrwwk',
    'kwwwwwwwwwwwwwk',
    'kwwkwkwkwkwkwwk',
    'kwwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkk', // 20
  ],
});

/** The doctor: a ravioli (a square of pasta with a crimped edge) in a white coat, a head mirror on a grey band, light-blue gloves, on a wooden step stool at the right end of the table. Drawn whole for each frame. The stethoscope's chest piece on the belly, its tube back to the neck. Origin: the ground point. */
export const DOCTOR_STETHO_1 = defineSprite({
  name: 'prop.doctor.ravioli.stetho.1',
  origin: [2, 31],
  rows: [
    '.....................kkkkk......', // 0
    '....................kgggggk.....',
    '....................kgwwwgk.....',
    '............kk.kk.kkkgwwwgk.....',
    '...........keekeekeekgggggk.....',
    '..........kenenenenenkkkkknk....', // 5
    '..........kGGGGGGGGGGGGGGGGk....',
    '...........keweeeeeeeeeeeek.....',
    '..........kewweeeeeeeeeeeeek....',
    '..........keweeeeeeeeeeeeeek....',
    '.kkk.......keeeekeeeekeeeek.....', // 10
    'kgggkkk...keeeeekeeeekeeeeek....',
    'kgwgkcck..keeppeeeeeeeeppeek....',
    'kgggkcckk..keeeeekeekeeeeek.....',
    '.kkk.kk.k.keeeeeeekkeeeeeeek....',
    '...GG....kkkkkkkkkkkkkkkkkkk....', // 15
    '.....GG..kGGwwwwwkwwkwwwwwwk....',
    '.......GGGkwwwwwwwkkwwwwuwwk....',
    '..........kwwwwwwwwgwwwgggwkk...',
    '..........kwwwwwwwwgwwwgggwk.kk.',
    '..........kwwwwwwwwgwwwwwwwkkcck', // 20
    '..........kkkkkkkkkkkkkkkkkkkcck',
    '................k....k.......kk.',
    '.............kkkk....kkkk.......',
    '............kwwwwk..kwwwwk......',
    '.............kkkk....kkkk.......', // 25
    '...........nnnnnnnnnnnnnnnn.....',
    '...........eeeeeeeeeeeeeeee.....',
    '............NN..........NN......',
    '............NN..........NN......',
    '............NN..........NN......', // 30
    '............NN..........NN......',
    '............NN..........NN......',
  ],
});

/** The same, blinking. */
export const DOCTOR_STETHO_1_BLINK = defineSprite({
  name: 'prop.doctor.ravioli.stetho.1.blink',
  origin: [2, 31],
  rows: [
    '.....................kkkkk......', // 0
    '....................kgggggk.....',
    '....................kgwwwgk.....',
    '............kk.kk.kkkgwwwgk.....',
    '...........keekeekeekgggggk.....',
    '..........kenenenenenkkkkknk....', // 5
    '..........kGGGGGGGGGGGGGGGGk....',
    '...........keweeeeeeeeeeeek.....',
    '..........kewweeeeeeeeeeeeek....',
    '..........keweeeeeeeeeeeeeek....',
    '.kkk.......keeeeeeeeeeeeeek.....', // 10
    'kgggkkk...keeeekkeeekkeeeeek....',
    'kgwgkcck..keeppeeeeeeeeppeek....',
    'kgggkcckk..keeeeekeekeeeeek.....',
    '.kkk.kk.k.keeeeeeekkeeeeeeek....',
    '...GG....kkkkkkkkkkkkkkkkkkk....', // 15
    '.....GG..kGGwwwwwkwwkwwwwwwk....',
    '.......GGGkwwwwwwwkkwwwwuwwk....',
    '..........kwwwwwwwwgwwwgggwkk...',
    '..........kwwwwwwwwgwwwgggwk.kk.',
    '..........kwwwwwwwwgwwwwwwwkkcck', // 20
    '..........kkkkkkkkkkkkkkkkkkkcck',
    '................k....k.......kk.',
    '.............kkkk....kkkk.......',
    '............kwwwwk..kwwwwk......',
    '.............kkkk....kkkk.......', // 25
    '...........nnnnnnnnnnnnnnnn.....',
    '...........eeeeeeeeeeeeeeee.....',
    '............NN..........NN......',
    '............NN..........NN......',
    '............NN..........NN......', // 30
    '............NN..........NN......',
    '............NN..........NN......',
  ],
});

/** The chest piece at the second spot. */
export const DOCTOR_STETHO_2 = defineSprite({
  name: 'prop.doctor.ravioli.stetho.2',
  origin: [6, 31],
  rows: [
    '.........................kkkkk......', // 0
    '........................kgggggk.....',
    '........................kgwwwgk.....',
    '................kk.kk.kkkgwwwgk.....',
    '...............keekeekeekgggggk.....',
    '..............kenenenenenkkkkknk....', // 5
    '..............kGGGGGGGGGGGGGGGGk....',
    '...............keweeeeeeeeeeeek.....',
    '..............kewweeeeeeeeeeeeek....',
    '..............keweeeeeeeeeeeeeek....',
    '...............keeeekeeeekeeeek.....', // 10
    '.kkk..........keeeeekeeeekeeeeek....',
    'kgggkkk.......keeppeeeeeeeeppeek....',
    'kgwgkcck.......keeeeekeekeeeeek.....',
    'kgggkcckkk....keeeeeeekkeeeeeeek....',
    '.kkk.kk...kk..kkkkkkkkkkkkkkkkkk....', // 15
    '...GG.......kkGGwwwwwkwwkwwwwwwk....',
    '.....GG...GGGGkwwwwwwwkkwwwwuwwk....',
    '.......GGG....kwwwwwwwwgwwwgggwkk...',
    '..............kwwwwwwwwgwwwgggwk.kk.',
    '..............kwwwwwwwwgwwwwwwwkkcck', // 20
    '..............kkkkkkkkkkkkkkkkkkkcck',
    '....................k....k.......kk.',
    '.................kkkk....kkkk.......',
    '................kwwwwk..kwwwwk......',
    '.................kkkk....kkkk.......', // 25
    '...............nnnnnnnnnnnnnnnn.....',
    '...............eeeeeeeeeeeeeeee.....',
    '................NN..........NN......',
    '................NN..........NN......',
    '................NN..........NN......', // 30
    '................NN..........NN......',
    '................NN..........NN......',
  ],
});

/** The reflex hammer raised: a grey handle, a red rubber head. */
export const DOCTOR_HAMMER_UP = defineSprite({
  name: 'prop.doctor.ravioli.hammerUp',
  origin: [0, 31],
  rows: [
    '...................kkkkk......', // 0
    '..................kgggggk.....',
    '..................kgwwwgk.....',
    '..........kk.kk.kkkgwwwgk.....',
    '.........keekeekeekgggggk.....',
    '......kkkenenenenenkkkkknk....', // 5
    '.....krrRkGGGGGGGGGGGGGGGk....',
    '......kkkkeweeeeeeeeeeeek.....',
    '.......Gkewweeeeeeeeeeeeek....',
    '.......Gkeweeeeeeeeeeeeeek....',
    '.......Gkkeeeekeeeekeeeek.....', // 10
    '......kcckeeeekeeeekeeeeek....',
    '......kcckeppeeeeeeeeppeek....',
    '.......kkkeeeeekeekeeeeek.....',
    '........kkeeeeeekkeeeeeeek....',
    '........kkkkkkkkkkkkkkkkkk....', // 15
    '........kwwwwwwkwwkwwwwwwk....',
    '........kwwwwwwwkkwwwwuwwk....',
    '........kwwwwwwwwgwwwgggwkk...',
    '........kwwwwwwwwgwwwgggwk.kk.',
    '........kwwwwwwwwgwwwwwwwkkcck', // 20
    '........kkkkkkkkkkkkkkkkkkkcck',
    '..............k....k.......kk.',
    '...........kkkk....kkkk.......',
    '..........kwwwwk..kwwwwk......',
    '...........kkkk....kkkk.......', // 25
    '.........nnnnnnnnnnnnnnnn.....',
    '.........eeeeeeeeeeeeeeee.....',
    '..........NN..........NN......',
    '..........NN..........NN......',
    '..........NN..........NN......', // 30
    '..........NN..........NN......',
    '..........NN..........NN......',
  ],
});

/** The hammer tapping just below the right knee. */
export const DOCTOR_HAMMER_TAP = defineSprite({
  name: 'prop.doctor.ravioli.hammerTap',
  origin: [1, 31],
  rows: [
    '....................kkkkk......', // 0
    '...................kgggggk.....',
    '...................kgwwwgk.....',
    '...........kk.kk.kkkgwwwgk.....',
    '..........keekeekeekgggggk.....',
    '.........kenenenenenkkkkknk....', // 5
    '.........kGGGGGGGGGGGGGGGGk....',
    '..........keweeeeeeeeeeeek.....',
    '.........kewweeeeeeeeeeeeek....',
    '.........keweeeeeeeeeeeeeek....',
    '..........keeeekeeeekeeeek.....', // 10
    '.........keeeeekeeeekeeeeek....',
    '.........keeppeeeeeeeeppeek....',
    '.kk.......keeeeekeekeeeeek.....',
    'krrk..kk.keeeeeeekkeeeeeeek....',
    'krRkGGGckkkkkkkkkkkkkkkkkkk....', // 15
    'krRk.kcckkwwwwwwkwwkwwwwwwk....',
    '.kk...kk.kwwwwwwwkkwwwwuwwk....',
    '.........kwwwwwwwwgwwwgggwkk...',
    '.........kwwwwwwwwgwwwgggwk.kk.',
    '.........kwwwwwwwwgwwwwwwwkkcck', // 20
    '.........kkkkkkkkkkkkkkkkkkkcck',
    '...............k....k.......kk.',
    '............kkkk....kkkk.......',
    '...........kwwwwk..kwwwwk......',
    '............kkkk....kkkk.......', // 25
    '..........nnnnnnnnnnnnnnnn.....',
    '..........eeeeeeeeeeeeeeee.....',
    '...........NN..........NN......',
    '...........NN..........NN......',
    '...........NN..........NN......', // 30
    '...........NN..........NN......',
    '...........NN..........NN......',
  ],
});

/** Sitting on the edge of the table: the trunk's bottom in the middle of the paper sheet. */
const ON_THE_TABLE: Point = [-6, -11];
/** The eye chart's top-left corner, from the pet's place. */
const CHART_OFFSET: Point = [-62, -60];

interface DoctorFrame {
  /** The doctor, whole, for this frame. */
  doctor: Sprite;
  /** Breathing in: the trunk and arms 1 px up. */
  breathIn?: boolean;
  eyes?: PoseFrame['eyes'];
  mouthOpen?: boolean;
  /** The reflex: the leg kicks out, the hands come up off the table (startled). */
  kick?: boolean;
}

const doctorFrame = (f: DoctorFrame): PoseFrame => {
  const d = f.breathIn ? -1 : 0;
  return {
    body: [
      { id: (f.kick ? LEGS_KICK : LEGS).name },
      { id: TRUNK.name, offset: [0, d] },
      { id: (f.kick ? ARMS : ARMS_SIT).name, offset: [0, d] },
    ],
    eyes: f.eyes ?? 'open',
    ...(f.mouthOpen ? { mouth: 'open' as const } : {}),
    offset: ON_THE_TABLE,
    hides: ['cane'],
    props: [
      { layer: 'propBack', id: EYE_CHART.name, anchor: 'ground', offset: CHART_OFFSET },
      { layer: 'propBack', id: EXAM_TABLE.name, anchor: 'ground' },
      { layer: 'propFront', id: f.doctor.name, anchor: 'ground' },
    ],
  };
};

/**
 * 8 frames (4 s): the chest piece at one spot, breathe in (eyes closed, the doctor blinks), hold,
 * breathe out (mouth open); then the same at the second spot.
 */
export const STETHOSCOPE: PoseFrame[] = [
  doctorFrame({ doctor: DOCTOR_STETHO_1 }),
  doctorFrame({ doctor: DOCTOR_STETHO_1, breathIn: true, eyes: 'closed' }),
  doctorFrame({ doctor: DOCTOR_STETHO_1_BLINK, breathIn: true, eyes: 'closed' }),
  doctorFrame({ doctor: DOCTOR_STETHO_1, mouthOpen: true }),
  doctorFrame({ doctor: DOCTOR_STETHO_2 }),
  doctorFrame({ doctor: DOCTOR_STETHO_2, breathIn: true, eyes: 'closed' }),
  doctorFrame({ doctor: DOCTOR_STETHO_2, breathIn: true, eyes: 'closed' }),
  doctorFrame({ doctor: DOCTOR_STETHO_2, mouthOpen: true }),
];

/** 4 frames (2 s): the hammer raised, the tap, the kick (mouth open in surprise), back. */
export const REFLEX: PoseFrame[] = [
  doctorFrame({ doctor: DOCTOR_HAMMER_UP }),
  doctorFrame({ doctor: DOCTOR_HAMMER_TAP }),
  doctorFrame({ doctor: DOCTOR_HAMMER_UP, kick: true, mouthOpen: true }),
  doctorFrame({ doctor: DOCTOR_HAMMER_UP }),
];

/** How long the stethoscope and the reflex hammer last in the loop. */
export const DOCTOR_PART_MS = 4000;

/** 16 frames (8 s), looped: 4 s of stethoscope, then the reflex hammer twice. */
export const DOCTOR_POSE: Animation = {
  name: 'pose.doctor',
  frames: sequence([
    { frames: STETHOSCOPE, ms: DOCTOR_PART_MS },
    { frames: REFLEX, ms: DOCTOR_PART_MS },
  ]),
};

// =====================================================================================
// Therapy
// =====================================================================================

/** Lying (drawn standing, then turned): both hands resting on the belly. */
export const ARMS_REST = defineSprite({
  name: 'gnocchi.arms.rest',
  origin: [16, 31],
  anchors: { handL: [9, 23], handR: [22, 23] },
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
    '.....k....................k.....',
    '......k..................k......', // 20
    '.......k................k.......',
    '.........kk..........kk.........',
    '........kwwk........kwwk........',
    '........kwwk........kwwk........',
    '.........kk..........kk.........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Lying (drawn standing, then turned): both hands resting on the belly, fit. */
export const ARMS_REST_FIT = defineSprite({
  name: 'gnocchi.arms.rest.fit',
  origin: [16, 31],
  anchors: { handL: [9, 23], handR: [22, 23] },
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
    '.....k....................k.....',
    '....kkk..................kkk....',
    '......kk................kk......', // 20
    '.......k................k.......',
    '.........kk..........kk.........',
    '........kwwk........kwwk........',
    '........kwwk........kwwk........',
    '.........kk..........kk.........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Talking: the upper hand (the left one, standing) comes up in a little gesture. */
export const ARMS_TALK = defineSprite({
  name: 'gnocchi.arms.talk',
  origin: [16, 31],
  anchors: { handL: [1, 14], handR: [22, 23] },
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
    '.kk.............................',
    'kwwk............................',
    'kwwk............................', // 15
    '.kk.............................',
    '...k............................',
    '....k...........................',
    '..........................k.....',
    '.........................k......', // 20
    '........................k.......',
    '.....................kk.........',
    '....................kwwk........',
    '....................kwwk........',
    '.....................kk.........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Talking: the upper hand (the left one, standing) comes up in a little gesture, fit. */
export const ARMS_TALK_FIT = defineSprite({
  name: 'gnocchi.arms.talk.fit',
  origin: [16, 31],
  anchors: { handL: [1, 14], handR: [22, 23] },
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
    '.kk.............................',
    'kwwk............................',
    'kwwk............................', // 15
    '.kkk............................',
    '...kk...........................',
    '....kk....................k.....',
    '.........................kkk....',
    '........................kk......', // 20
    '........................k.......',
    '.....................kk.........',
    '....................kwwk........',
    '....................kwwk........',
    '.....................kk.........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** A green chaise longue seen a little from above: three thick seat pads, a tufted back sloping up to the rolled head end at the right, bun feet. Origin: the ground point. */
export const COUCH = defineSprite({
  name: 'prop.therapy.couch',
  origin: [16, 38],
  rows: [
    '..............................................kkkkkkk..', // 0
    '.............................................klllllllk.',
    '............................................kllkkkkLllk',
    '............................................klkLLLLkLlk',
    '............................................klkLkkLkLlk',
    '..........................................kkklLkLLkkLlk', // 5
    '........................................kkllkllLkkLLllk',
    '.....................................kkkllLLLkllLLLlllk',
    '...................................kklllLLLLLkllllllllk',
    '.................................kkllLLLLLkLLkllllllLk.',
    '...............................kkllLLLLLLLlLLkllllllLk.', // 10
    '.............................kkllLLLLLLLLLLLLkllllllLk.',
    '....kkkkkkkkkkkk..kkkkkkkkkkkklLkkkkkkkkkkkkkkllllllLk.',
    '...kllllllllllllkkllllllllllllkklllllllllllllkllllllLk.',
    '...kllllllllllllkkllllllllllllkklllllllllllllkllllllLk.',
    '...kllllllllllllkkllllllllllllkklllllllllllllkllllllLk.', // 15
    '...kllllllllllllkkllllllllllllkklllllllllllllkllllllLk.',
    '...kLLLLLLLLLLLLkkLLLLLLLLLLLLkkLLLLLLLLLLLLLkllllllLk.',
    '...kLLLLLLLLLLLLkkLLLLLLLLLLLLkkLLLLLLLLLLLLLkllllllLk.',
    '...kkkkkkkkkkkkkllkkkkkkkkkkkkllkkkkkkkkkkkkkkllllllLk.',
    '..kllllllllllllllllllllllllllllllllllllllllllkllllllLk.', // 20
    '.klllllllllllllllllllllllllllllllllllllllllllkllllllLk.',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkLLLLLLLk.',
    'kLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLkLLLLLLLk.',
    'kLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLkLLLLLLLk.',
    'kLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLkLLLLLLLk.', // 25
    'kLLLLLLLkLLLLLLLLLkLLLLLLLLLkLLLLLLLLLkLLLLLLkLLLLLLLk.',
    'kLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLkLLLLLLLk.',
    'kLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLkLLLLLLLk.',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '...knnk.......................................knnk.....', // 30
    '...kNNk.......................................kNNk.....',
    '....kk.........................................kk......',
    '...kNNk.......................................kNNk.....',
    '....kk.........................................kk......',
    '.......................................................', // 35
    '.......................................................',
    '.......................................................',
    '.......................................................',
  ],
});

/** The clipboard on the therapist's lap, half hidden behind the armrest, filling with lines. */
export const CLIPBOARD_1 = defineSprite({
  name: 'prop.therapy.clipboard.1',
  origin: [0, 0],
  rows: [
    '...kkkk....', // 0
    'kkkkggkkkkk',
    'kkkkkkkkkkk',
    'kkwwwwwwwkk',
    'kkwwwwwwwkk',
    'kkwgggggwkk', // 5
    'kkwwwwwwwkk',
    'kkwwwwwwwkk',
    'kkwwwwwwwkk',
    'kkwwwwwwwkk',
    'kkwwwwwwwkk', // 10
    'kkkkkkkkkkk',
    'kkkkkkkkkkk',
  ],
});

export const CLIPBOARD_2 = defineSprite({
  name: 'prop.therapy.clipboard.2',
  origin: [0, 0],
  rows: [
    '...kkkk....', // 0
    'kkkkggkkkkk',
    'kkkkkkkkkkk',
    'kkwwwwwwwkk',
    'kkwwwwwwwkk',
    'kkwgggggwkk', // 5
    'kkwwwwwwwkk',
    'kkwggggwwkk',
    'kkwwwwwwwkk',
    'kkwwwwwwwkk',
    'kkwwwwwwwkk', // 10
    'kkkkkkkkkkk',
    'kkkkkkkkkkk',
  ],
});

export const CLIPBOARD_3 = defineSprite({
  name: 'prop.therapy.clipboard.3',
  origin: [0, 0],
  rows: [
    '...kkkk....', // 0
    'kkkkggkkkkk',
    'kkkkkkkkkkk',
    'kkwwwwwwwkk',
    'kkwwwwwwwkk',
    'kkwgggggwkk', // 5
    'kkwwwwwwwkk',
    'kkwggggwwkk',
    'kkwwwwwwwkk',
    'kkwgggggwkk',
    'kkwwwwwwwkk', // 10
    'kkkkkkkkkkk',
    'kkkkkkkkkkk',
  ],
});

/** The therapist's forearm in a purple sleeve, coming out from behind the armchair, the hand and pen moving along the line. */
export const FOREARM_1 = defineSprite({
  name: 'prop.therapy.forearm.1',
  origin: [0, 0],
  rows: [
    '...........k....',
    '.........kG.....',
    'kkkkkkkkkeek....',
    'mmmmmmmkkeek....',
    'mmmmmmmk.kk.....',
    'kkkkkkkk........',
  ],
});

export const FOREARM_2 = defineSprite({
  name: 'prop.therapy.forearm.2',
  origin: [0, 0],
  rows: [
    '.............k..',
    '...........kG...',
    'kkkkkkkk..keek..',
    'mmmmmmmk..keek..',
    'mmmmmmmk...kk...',
    'kkkkkkkk........',
  ],
});

export const FOREARM_3 = defineSprite({
  name: 'prop.therapy.forearm.3',
  origin: [0, 0],
  rows: [
    '...............k',
    '.............kG.',
    'kkkkkkkk....keek',
    'mmmmmmmk....keek',
    'mmmmmmmk.....kk.',
    'kkkkkkkk........',
  ],
});

/** The therapist's brown wingback armchair, seen from behind: a grey head with a bun peeks out of the dip in its top; a puffy rolled armrest toward the couch. */
export const WINGBACK = defineSprite({
  name: 'prop.therapy.armchair',
  origin: [0, 0],
  rows: [
    '............kkk...................', // 0
    '...........kgggk..................',
    '...........kgggk..................',
    '...........kgggk..................',
    '.........kwgkkkgkk................',
    '........kwggggggggk...............', // 5
    '.......kgggggggggggk..............',
    '.......kgggggggggggk..............',
    '....kk.kgggggggggggk.kkkk.........',
    '..kknnkkkgggggggggkkknnnnk........',
    '.knnnnnnnkkkkkkkkknnnnnnnk........', // 10
    '.knnnnnnnnnnnnnnnnnnnnnnnnk.......',
    'kNnnnnnnnnnnnnnnnnnnnnnnnnk.......',
    'kNnnnnnnnnnnnnnnnnnnnnnnnnk.......',
    'kNnnnnnnnnnnnnnnnnnnnnnnnnk.......',
    'kNnnnnnnnnnnnnnnnnnnnnnnnnk.......', // 15
    'kNnnnnnnNnnnnnnnnnNnnnnnnnk.......',
    'kNnnnnnnnnnnnnnnnnnnnnnnnnk.......',
    'kNnnnnnnnnnnnnnnnnnnnnnnnkkkkkkk..',
    'kNnnnnnnnnnnnnnnnnnnnnnnknneeennk.',
    'kNnnnnnnnnnnnnnnnnnnnnnknnnnnnnnNk', // 20
    'kNnnnnnnnnnnnnnnnnnnnnnknnNkkkNnNk',
    'kNnnnnnnnnnnnNnnnnnnnnnknNkNNNkNNk',
    'kNnnnnnnnnnnnnnnnnnnnnnknNkNkkNNNk',
    'kNnnnnnnnnnnnnnnnnnnnnnknnNkkNNnNk',
    'kNnnnnnnnnnnnnnnnnnnnnnnknnNNNnNk.', // 25
    'kNnnnnnnnnnnnnnnnnnnnnnnknnnnnnNk.',
    'kNnnnnnnnnnnnnnnnnnnnnnnknnnnnnNk.',
    'kNnnnnnnNnnnnnnnnnNnnnnnknnnnnnNk.',
    'kNnnnnnnnnnnnnnnnnnnnnnnknnnnnnNk.',
    'kNnnnnnnnnnnnnnnnnnnnnnnknnnnnnNk.', // 30
    'kNnnnnnnnnnnnnnnnnnnnnnnknnnnnnNk.',
    'kNnnnnnnnnnnnnnnnnnnnnnnknnnnnnNk.',
    'kNnnnnnnnnnnnnnnnnnnnnnnknnnnnnNk.',
    'kNnnnnnnnnnnnnnnnnnnnnnnknnnnnnNk.',
    'kNnnnnnnnnnnnnnnnnnnnnnnknnnnnnNk.', // 35
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '..kNk...................kNk...kNk.',
    '..kNk...................kNk...kNk.',
    '..kNk...................kNk...kNk.',
    '..kNk...................kNk...kNk.', // 40
    '..kNk...................kNk...kNk.',
    '..kNk...................kNk...kNk.',
    '..kNk...................kNk...kNk.',
    '..kNk...................kNk...kNk.',
    '...k.....................k.....k..', // 45
  ],
});

/** The thought bubble: a rain cloud, its drops falling (two frames). */
export const THOUGHT_RAIN_1 = defineSprite({
  name: 'prop.therapy.thought.rain.1',
  origin: [0, 0],
  rows: [
    '............kkkkkkkk............', // 0
    '.........kkkwwwwwwwwkkk.........',
    '.......kkwwwwwwwwwwwwwwkk.......',
    '.....kkwwwwwwkkkwwwwwwwwwkk.....',
    '...kkwwwwwwwkgggkkkwwwwwwwwkk...',
    '..kwwwwwwwwkgggggggkwwwwwwwwwk..', // 5
    '.kwwwwwwwwwkggggggggkwwwwwwwwwk.',
    'kwwwwwwwwwwwkkkkkkkkwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwuwwwwwuwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwuwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwk..',
    '...kkkkkkkkkwwwwwwwwkkkkkkkkk...',
    '............kkkkkkkk............', // 15
    '................................',
    '.........kk.....................',
    '........kwwk....................',
    '........kwwk....................',
    '.........kk.....................', // 20
    '......kk........................',
    '......kk........................',
    '................................',
    '.....k..........................',
  ],
});

export const THOUGHT_RAIN_2 = defineSprite({
  name: 'prop.therapy.thought.rain.2',
  origin: [0, 0],
  rows: [
    '............kkkkkkkk............', // 0
    '.........kkkwwwwwwwwkkk.........',
    '.......kkwwwwwwwwwwwwwwkk.......',
    '.....kkwwwwwwkkkwwwwwwwwwkk.....',
    '...kkwwwwwwwkgggkkkwwwwwwwwkk...',
    '..kwwwwwwwwkgggggggkwwwwwwwwwk..', // 5
    '.kwwwwwwwwwkggggggggkwwwwwwwwwk.',
    'kwwwwwwwwwwwkkkkkkkkwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwuwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwuwwwwwuwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwk..',
    '...kkkkkkkkkwwwwwwwwkkkkkkkkk...',
    '............kkkkkkkk............', // 15
    '................................',
    '.........kk.....................',
    '........kwwk....................',
    '........kwwk....................',
    '.........kk.....................', // 20
    '......kk........................',
    '......kk........................',
    '................................',
    '.....k..........................',
  ],
});

/** The sun peeking out from behind the cloud. */
export const THOUGHT_PEEK = defineSprite({
  name: 'prop.therapy.thought.peek',
  origin: [0, 0],
  rows: [
    '............kkkkkkkk............', // 0
    '.........kkkwwwwwwwwkkk.........',
    '.......kkwwwwwwwwwwwwwwkk.......',
    '.....kkwwwwwwwwwwkkkwwwwwkk.....',
    '...kkwwwwwwwwwwwkyyykwwwwwwkk...',
    '..kwwwwwwwwwwwwwkyyykwwwwwwwwk..', // 5
    '.kwwwwwwwwwkkkwwkyyykwwwwwwwwwk.',
    'kwwwwwwwwwkwwwkkkkkkwwwwwwwwwwwk',
    'kwwwwwwwwkwwwwwwwkwwwwwwwwwwwwwk',
    'kwwwwwwwwkwwwwwwwwkwwwwwwwwwwwwk',
    'kwwwwwwwwwkkkkkkkkwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwk..',
    '...kkkkkkkkkwwwwwwwwkkkkkkkkk...',
    '............kkkkkkkk............', // 15
    '................................',
    '.........kk.....................',
    '........kwwk....................',
    '........kwwk....................',
    '.........kk.....................', // 20
    '......kk........................',
    '......kk........................',
    '................................',
    '.....k..........................',
  ],
});

/** The sun shining, with and without its rays. */
export const THOUGHT_SUN_1 = defineSprite({
  name: 'prop.therapy.thought.sun.1',
  origin: [0, 0],
  rows: [
    '............kkkkkkkk............', // 0
    '.........kkkwwwwwwwwkkk.........',
    '.......kkwwwwwwwwwwwwwwkk.......',
    '.....kkwwwwwwwwwwwwwwwwwwkk.....',
    '...kkwwwwwwwwwwwwwwwwwwwwwwkk...',
    '..kwwwwwwwwwwwwkkkwwwwwwwwwwwk..', // 5
    '.kwwwwwwwwwwwwkyyykwwwwwwwwwwwk.',
    'kwwwwwwwwwwwwwkyyykwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwkyyykwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwkkkwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwk..',
    '...kkkkkkkkkwwwwwwwwkkkkkkkkk...',
    '............kkkkkkkk............', // 15
    '................................',
    '.........kk.....................',
    '........kwwk....................',
    '........kwwk....................',
    '.........kk.....................', // 20
    '......kk........................',
    '......kk........................',
    '................................',
    '.....k..........................',
  ],
});

export const THOUGHT_SUN_2 = defineSprite({
  name: 'prop.therapy.thought.sun.2',
  origin: [0, 0],
  rows: [
    '............kkkkkkkk............', // 0
    '.........kkkwwwwwwwwkkk.........',
    '.......kkwwwwwwwwwwwwwwkk.......',
    '.....kkwwwwwwwwwowwwwwwwwkk.....',
    '...kkwwwwwwwwowwwwwowwwwwwwkk...',
    '..kwwwwwwwwwwwwkkkwwwwwwwwwwwk..', // 5
    '.kwwwwwwwwwwwwkyyykwwwwwwwwwwwk.',
    'kwwwwwwwwwwwowkyyykwowwwwwwwwwwk',
    'kwwwwwwwwwwwwwkyyykwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwkkkwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwowwwwwowwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwowwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwk..',
    '...kkkkkkkkkwwwwwwwwkkkkkkkkk...',
    '............kkkkkkkk............', // 15
    '................................',
    '.........kk.....................',
    '........kwwk....................',
    '........kwwk....................',
    '.........kk.....................', // 20
    '......kk........................',
    '......kk........................',
    '................................',
    '.....k..........................',
  ],
});

/** Turned clockwise, the pet lies along the couch, its back on the seat, head on the rolled end. */
const ON_THE_COUCH: Point = [4, -35];
/** The sulk lines, from the turned head top: over the top of the head, as in bed. */
const COUCH_SULK_LINES: Point = [10, -11];
/** The thought bubble's top-left corner, from the turned head top: its last circle above the forehead. */
const BUBBLE_OFFSET: Point = [-13, -36];
/** The therapist's armchair, clipboard and forearm: their top-left corners, from the pet's place. */
const ARMCHAIR_OFFSET: Point = [-74, -46];
const CLIPBOARD_OFFSET: Point = [-45, -34];
const FOREARM_OFFSET: Point = [-52, -34];
const CLIPBOARDS = [CLIPBOARD_1, CLIPBOARD_2, CLIPBOARD_3] as const;
const FOREARMS = [FOREARM_1, FOREARM_2, FOREARM_3] as const;

/** Talking about the rain for 3 s (two frames of drops), the sun peeks out, then shines. */
const thoughtAt = (i: number): Sprite => {
  if (i < 6) return i % 2 ? THOUGHT_RAIN_2 : THOUGHT_RAIN_1;
  if (i < 9) return THOUGHT_PEEK;
  return i % 2 ? THOUGHT_SUN_2 : THOUGHT_SUN_1;
};

const therapy = (i: number): PoseFrame => {
  // Talking on the even frames of the first 4 s, a hand gesture on every other one.
  const talking = i < 8 && i % 2 === 0;
  const lines = Math.min(CLIPBOARDS.length, 1 + Math.floor(i / 6));
  return {
    turn: 'cw',
    offset: ON_THE_COUCH,
    sulkLines: COUCH_SULK_LINES,
    body: [{ id: LEGS.name }, { id: TRUNK.name }, { id: (talking && i % 4 === 0 ? ARMS_TALK : ARMS_REST).name }],
    eyes: i === 5 || i === 13 ? 'closed' : 'open',
    ...(talking ? { mouth: 'open' as const } : {}),
    hides: ['cane'],
    props: [
      { layer: 'propBack', id: COUCH.name, anchor: 'ground' },
      // The clipboard, the writing forearm, then the armchair over both.
      { layer: 'propBack', id: CLIPBOARDS[lines - 1]!.name, anchor: 'ground', offset: CLIPBOARD_OFFSET },
      { layer: 'propBack', id: FOREARMS[i % FOREARMS.length]!.name, anchor: 'ground', offset: FOREARM_OFFSET },
      { layer: 'propBack', id: WINGBACK.name, anchor: 'ground', offset: ARMCHAIR_OFFSET },
      { layer: 'propFront', id: thoughtAt(i).name, anchor: 'headTop', offset: BUBBLE_OFFSET },
    ],
  };
};

/**
 * 16 frames (8 s), looped: talking during the first 4 s, blinks on frames 5 and 13, the clipboard
 * filling with a line every 3 s, the forearm writing along it.
 */
export const THERAPY_POSE: Animation = {
  name: 'pose.therapy',
  frames: Array.from({ length: 16 }, (_, i) => therapy(i)),
};

export const HEALING_ANIMATIONS: Animation[] = [DOCTOR_POSE, THERAPY_POSE];

/**
 * Cured (4.10, agreed with the user): small plain green crosses around the head, like the barber's stars
 * (`BACK_HOME`), a big one and two small ones changing places. Origin: 7 px above the head top.
 */
export const CURE_CROSSES_1 = defineSprite({
  name: 'prop.healing.crosses.1',
  origin: [27, 6],
  rows: [
    '...............................................l.....', // 0
    '..............................................lll....',
    '...............................................l.....',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 5
    '.....ll..............................................',
    '.....ll..............................................',
    '...llllll............................................',
    '...llllll............................................',
    '.....ll..............................................', // 10
    '.....ll..............................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 15
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 20
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.l...................................................',
    'lll..................................................', // 25
    '.l...................................................',
  ],
});

/** Then the big one on the other side. */
export const CURE_CROSSES_2 = defineSprite({
  name: 'prop.healing.crosses.2',
  origin: [27, 6],
  rows: [
    '.......l.............................................', // 0
    '......lll............................................',
    '.......l.............................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 5
    '.....................................................',
    '................................................ll...',
    '................................................ll...',
    '..............................................llllll.',
    '..............................................llllll.', // 10
    '................................................ll...',
    '................................................ll...',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 15
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 20
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '...................................................l.',
    '..................................................lll', // 25
    '...................................................l.',
  ],
});

export const HEALING_SPRITES = [
  CURE_CROSSES_1,
  CURE_CROSSES_2,
  ARMS_SIT,
  ARMS_SIT_FIT,
  LEGS_KICK,
  EXAM_TABLE,
  EYE_CHART,
  DOCTOR_STETHO_1,
  DOCTOR_STETHO_1_BLINK,
  DOCTOR_STETHO_2,
  DOCTOR_HAMMER_UP,
  DOCTOR_HAMMER_TAP,
  ARMS_REST,
  ARMS_REST_FIT,
  ARMS_TALK,
  ARMS_TALK_FIT,
  COUCH,
  CLIPBOARD_1,
  CLIPBOARD_2,
  CLIPBOARD_3,
  FOREARM_1,
  FOREARM_2,
  FOREARM_3,
  WINGBACK,
  THOUGHT_RAIN_1,
  THOUGHT_RAIN_2,
  THOUGHT_PEEK,
  THOUGHT_SUN_1,
  THOUGHT_SUN_2,
];

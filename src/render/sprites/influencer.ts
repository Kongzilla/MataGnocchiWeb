import type { Animation, BodyPart, PoseFrame, PropPart } from '../animation';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { SCREEN_HEIGHT, SCREEN_WIDTH, SKULL_ON_THE_LEFT } from '../constants';
import type { Scenery } from '../scenery';
import { CHAIR } from './activities';
import { LEGS, TRUNK } from './gnocchi';
import { ARMS_TYPE, ARMS_TYPE_2 } from './work';

// Influencer (spec 5.8, the fame of milestone 10): one desk scene, the pet seated behind a gaming
// desk facing the player, the racing chair's headrest behind it. A keyboard and a mouse low on the
// desk, under the mouth (drawn among the body parts, so the hands go over them); a monitor on the
// desk at the right, turned toward the pet so it never covers the face; a ring light with a camera
// in its middle at the left (a webcam on the monitor below fame 2); a podcast microphone on a desk
// stand beside the face; LED panels from fame 2, the studio from fame 4. Two parts of 8 s:
// typing and the mouse while talking, then a video game on the computer while talking (leaning in,
// the left hand on the keys, a cheer at the end). The cane is put aside; the béret and the headband
// stay. Nothing covers the eyes or the mouth. Props are never palette-swapped and never use the body
// keys.
//
// Keys: k outline, w white, g/G grey (light, dark), u blue, c light blue (the screen), r red,
// l/L green, y yellow, o orange, m purple (the desk's light strip).

/** Legs, trunk, then what the hands hold and the arms. */
const seated = (arms: Sprite, held: BodyPart[]): BodyPart[] => [
  { id: LEGS.name },
  { id: TRUNK.name },
  ...held,
  { id: arms.name },
];
/** A prop standing on the ground, at an offset from the pet's place. */
const onGround = (layer: PropPart['layer'], sprite: Sprite, offset?: Point): PropPart => ({
  layer,
  id: sprite.name,
  anchor: 'ground',
  ...(offset ? { offset } : {}),
});

// ---------- the pet's arms ----------

/** The left hand on the keys, down; the right one out on the mouse. */
export const ARMS_MOUSE = defineSprite({
  name: 'gnocchi.arms.mouse',
  origin: [16, 31],
  anchors: { handL: [8, 23], handR: [27, 24] },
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
    '.....k......................k...', // 20
    '......k......................k..',
    '........kk.................kk...',
    '.......kwwk...............kwwk..',
    '.......kwwk...............kwwk..',
    '........kk.................kk...', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The left hand on the keys, down; the right one out on the mouse, fit. */
export const ARMS_MOUSE_FIT = defineSprite({
  name: 'gnocchi.arms.mouse.fit',
  origin: [16, 31],
  anchors: { handL: [8, 23], handR: [27, 24] },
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
    '......k......................k..',
    '........kk.................kk...',
    '.......kwwk...............kwwk..',
    '.......kwwk...............kwwk..',
    '........kk.................kk...', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The left hand on the keys, up; the right one on the mouse. */
export const ARMS_MOUSE_2 = defineSprite({
  name: 'gnocchi.arms.mouse.2',
  origin: [16, 31],
  anchors: { handL: [8, 22], handR: [27, 24] },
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
    '.....k......................k...', // 20
    '......k.kk...................k..',
    '.......kwwk................kk...',
    '.......kwwk...............kwwk..',
    '........kk................kwwk..',
    '...........................kk...', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The left hand on the keys, up; the right one on the mouse, fit. */
export const ARMS_MOUSE_2_FIT = defineSprite({
  name: 'gnocchi.arms.mouse.2.fit',
  origin: [16, 31],
  anchors: { handL: [8, 22], handR: [27, 24] },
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
    '......k.kk...................k..',
    '.......kwwk................kk...',
    '.......kwwk...............kwwk..',
    '........kk................kwwk..',
    '...........................kk...', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Both arms up beside the head, a cheer: clear of the face. */
export const ARMS_CHEER = defineSprite({
  name: 'gnocchi.arms.cheer',
  origin: [16, 31],
  anchors: { handL: [2, 10], handR: [29, 10] },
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
    '..kk........................kk..',
    '.kwwk......................kwwk.', // 10
    '.kwwk......................kwwk.',
    '..kk........................kk..',
    '..k..........................k..',
    '..k..........................k..',
    '..k..........................k..', // 15
    '...k........................k...',
    '...k........................k...',
    '....k......................k....',
    '....k......................k....',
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

/** Both arms up beside the head, fit. */
export const ARMS_CHEER_FIT = defineSprite({
  name: 'gnocchi.arms.cheer.fit',
  origin: [16, 31],
  anchors: { handL: [2, 10], handR: [29, 10] },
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
    '..kk........................kk..',
    '.kwwk......................kwwk.', // 10
    '.kwwk......................kwwk.',
    '..kk........................kk..',
    '..k..........................k..',
    '..k..........................k..',
    '..k.k......................k.k..', // 15
    '...kk......................kk...',
    '...k.k....................k.k...',
    '....kk....................kk....',
    '....k......................k....',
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

// ---------- the desk and what is on it ----------

/** A black gaming desk seen a little from above, a purple light strip under its top. In front of the seated pet. Origin: the ground point. */
export const DESK = defineSprite({
  name: 'prop.influencer.desk',
  origin: [27, 12],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', // 0
    'kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk',
    'kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    '.kmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk.', // 5
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk.', // 10
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '.kkk..............................................kkk.',
  ],
});

/** The keyboard low on the desk, under the mouth: two rows of keys, the space bar in the middle. */
export const KEYBOARD = defineSprite({
  name: 'prop.influencer.keyboard',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkk',
    'kgGgGgGgGgGgGgGgGgGk',
    'kGgGgGggggggggGgGgGk',
    'kkkkkkkkkkkkkkkkkkkk',
  ],
});

/** The mouse, at the right of the keyboard, under the right hand. */
export const MOUSE = defineSprite({
  name: 'prop.influencer.mouse',
  origin: [0, 0],
  rows: [
    '.kkk.',
    'kgGgk',
    '.kkk.',
  ],
});

/** A podcast microphone (a big dynamic mic, its foam windscreen toward the mouth) in its yoke on a short desk stand, beside the face at mouth height. */
export const MIC = defineSprite({
  name: 'prop.influencer.mic',
  origin: [0, 0],
  rows: [
    '......kkkkk.', // 0
    '.kkkkkkGxGxk',
    'kgggggkxGxGk',
    'kGGGGGkGxGxk',
    '.kkkkkkxGxGk',
    '...kgkkkkkk.', // 5
    '....k.......',
    '....k.......',
    '....k.......',
    '..kkkkk.....',
    '.kGGGGGk....', // 10
  ],
});

/** The small webcam clipped on top of the monitor before the ring light (fame below 2), its lens toward the pet; `.rec`: its red recording dot lit. */
export const WEBCAM = defineSprite({
  name: 'prop.influencer.webcam',
  origin: [0, 0],
  rows: [
    '.kkkk.',
    'kGkGGk',
    '.kkkk.',
  ],
});
export const WEBCAM_REC = defineSprite({
  name: 'prop.influencer.webcam.rec',
  origin: [0, 0],
  rows: [
    '.kkkk.',
    'kGkGrk',
    '.kkkk.',
  ],
});

/** The monitor, turned toward the pet (its right edge nearer and taller), on its stand: a window with lines of chat and the red dot of the live stream; the facecam (a small yellow dome on grey, no outline) in its bottom right corner, on every screen. */
export const MONITOR_WORK = defineSprite({
  name: 'prop.influencer.monitor.work',
  origin: [0, 0],
  rows: [
    '..........kkk', // 0
    '......kkkkukG',
    '..kkkkuuuuwkG',
    'kkuuuuwwwwwkG',
    'kurwwwwwwwwkG',
    'krwwwwgggwwkG', // 5
    'kwggwwwwwwwkG',
    'kgwwwwwwwwwkG',
    'kwggggwwwwwkG',
    'kgwwwwgwwwwkG',
    'kwggggwwwwwkG', // 10
    'kgwwwwgggwwkG',
    'kwggwwwwwwwkG',
    'kgwwwwGGGGGkG',
    'kwggggGGyGGkG',
    'kgwwwwGyyyGkG', // 15
    'kkggggGyyyGkG',
    '..kkkkGGGGGkG',
    '......kkkkwkG',
    '......kkk.kkk',
    '......kGk....', // 20
    '......kGk....',
    '......kGk....',
    '..kkkkkkkkk..',
    '.kGGGGGGGGGk.',
    '..kkkkkkkkk..', // 25
  ],
});

/** The monitor: a space shooter, the little ship firing at two invaders among the stars. */
export const MONITOR_GAME_1 = defineSprite({
  name: 'prop.influencer.monitor.game.1',
  origin: [0, 0],
  rows: [
    '..........kkk', // 0
    '......kkkkzkG',
    '..kkkkzzzzzkG',
    'kkzzzzzwzzzkG',
    'kzrzrzzzzzzkG',
    'kzrrrzmzmzzkG', // 5
    'kzzzzzmmmzzkG',
    'kzzzzzwzzzzkG',
    'kzzzzzzzzwzkG',
    'kzzzzzzzzzzkG',
    'kzwzzzzzzzzkG', // 10
    'kzzyzzzzzzzkG',
    'kzzyzzwzzzzkG',
    'kzzzzzGGGGGkG',
    'kzzwzzGGyGGkG',
    'kzcwczGyyyGkG', // 15
    'kkczczGyyyGkG',
    '..kkkkGGGGGkG',
    '......kkkkzkG',
    '......kkk.kkk',
    '......kGk....', // 20
    '......kGk....',
    '......kGk....',
    '..kkkkkkkkk..',
    '.kGGGGGGGGGk.',
    '..kkkkkkkkk..', // 25
  ],
});

/** The monitor: the stars scroll by, the ship moves and fires twice. */
export const MONITOR_GAME_2 = defineSprite({
  name: 'prop.influencer.monitor.game.2',
  origin: [0, 0],
  rows: [
    '..........kkk', // 0
    '......kkkkzkG',
    '..kkkkzzzzzkG',
    'kkzzzzzzzzzkG',
    'kzzrwrzzzzzkG',
    'kzzrrrzmzmzkG', // 5
    'kzzzzzzmmmzkG',
    'kzzwzzzzzzzkG',
    'kzzzyzzzzzzkG',
    'kzzzyzwzzzzkG',
    'kzzzzzzzzwzkG', // 10
    'kzzzzzzzzzzkG',
    'kzwzyzzzzzzkG',
    'kzzzyzGGGGGkG',
    'kzzzwzGGyGGkG',
    'kzzcwcGyyyGkG', // 15
    'kkzczcGyyyGkG',
    '..kkkkGGGGGkG',
    '......kkkkzkG',
    '......kkk.kkk',
    '......kGk....', // 20
    '......kGk....',
    '......kGk....',
    '..kkkkkkkkk..',
    '.kGGGGGGGGGk.',
    '..kkkkkkkkk..', // 25
  ],
});

/** The monitor: an invader hit, bursting. */
export const MONITOR_GAME_3 = defineSprite({
  name: 'prop.influencer.monitor.game.3',
  origin: [0, 0],
  rows: [
    '..........kkk', // 0
    '......kkkkzkG',
    '..kkkkzzzzzkG',
    'kkzzzzzzzzzkG',
    'kzzzwzzzyzzkG',
    'kzrzrzzozzzkG', // 5
    'kzrrrzyzozzkG',
    'kzzzzzzwzzzkG',
    'kzzzzzzzzzzkG',
    'kzzyzzzzzzzkG',
    'kzzyzzzzzzzkG', // 10
    'kzzzzzwzzzzkG',
    'kzzzzzzzzwzkG',
    'kzzzzzGGGGGkG',
    'kzwwzzGGyGGkG',
    'kzcwczGyyyGkG', // 15
    'kkczczGyyyGkG',
    '..kkkkGGGGGkG',
    '......kkkkzkG',
    '......kkk.kkk',
    '......kGk....', // 20
    '......kGk....',
    '......kGk....',
    '..kkkkkkkkk..',
    '.kGGGGGGGGGk.',
    '..kkkkkkkkk..', // 25
  ],
});

/** The monitor: the boss blown up, the level is won. */
export const MONITOR_GAME_4 = defineSprite({
  name: 'prop.influencer.monitor.game.4',
  origin: [0, 0],
  rows: [
    '..........kkk', // 0
    '......kkkkzkG',
    '..kkkkzzzzzkG',
    'kkzzzrwzzzzkG',
    'kzzzrzrzzzzkG',
    'kzzrzozrzzzkG', // 5
    'kzrzoyozrzzkG',
    'krzoywyozrzkG',
    'kzoywwwyozrkG',
    'krzoywyozrzkG',
    'kzrzoyozrzzkG', // 10
    'kzzrzozrzzzkG',
    'kzzzrzrzzzzkG',
    'kzzzzrGGGGGkG',
    'kzzwzzGGyGGkG',
    'kzcwczGyyyGkG', // 15
    'kkczczGyyyGkG',
    '..kkkkGGGGGkG',
    '......kkkkzkG',
    '......kkk.kkk',
    '......kGk....', // 20
    '......kGk....',
    '......kGk....',
    '..kkkkkkkkk..',
    '.kGGGGGGGGGk.',
    '..kkkkkkkkk..', // 25
  ],
});

/** A ring light on a stand with a tripod foot, a camera in its middle, its lens toward the pet. In front of the desk's left end (scenery). */
export const RING_LIGHT = defineSprite({
  name: 'scenery.influencer.ringLight',
  origin: [0, 0],
  rows: [
    '.....kkkkk.....', // 0
    '...kkwwwwwkk...',
    '..kkwwwwwwwkk..',
    '.kkwwkkkkkwwkk.',
    '.kwwk.....kwwk.',
    'kwwk.kkk...kwwk', // 5
    'kwwkkGGGk..kwwk',
    'kwwkkGgGkk.kwwk',
    'kwwkkGGGkckkwwk',
    'kwwkkkkkkk.kwwk',
    '.kwwk.....kwwk.', // 10
    '.kkwwkkkkkwwkk.',
    '..kkwwwwwwwkk..',
    '...kkwwwwwkk...',
    '.....kkkkk.....',
    '......kGk......', // 15
    '......kGk......',
    '......kGk......',
    '......kGk......',
    '......kGk......',
    '......kGk......', // 20
    '......kGk......',
    '......kGk......',
    '......kGk......',
    '......kGk......',
    '......kGk......', // 25
    '......kGk......',
    '......kGk......',
    '......kGk......',
    '......kGk......',
    '......kGk......', // 30
    '......kGk......',
    '......kGk......',
    '......kGk......',
    '......kGk......',
    '......kGk......', // 35
    '......kGk......',
    '......kGk......',
    '......kGk......',
    '....kk...kk....',
    '..kk..kkk..kk..', // 40
    'kk.....k.....kk',
  ],
});

/** The racing chair of the video games (5.6), down to its back: its headrest shows above the pet (scenery, so the LED panels can light its rim). */
export const CHAIR_BACK = defineSprite({
  name: 'scenery.influencer.chair',
  origin: [0, 0],
  rows: CHAIR.rows.slice(0, 23),
});


// ---------- the stream's results, back home ----------

/** A stream that climbed (5.8): a flat blue thumb up (no outline, a light blue cuff) and two small blue "subscriber +" icons (a minimal person with a plus) around the head, like the cure's crosses. Origin: 7 px above the head top. */
export const FAME_CLIMB_1 = defineSprite({
  name: 'fx.fame.climb.1',
  origin: [27, 6],
  rows: [
    '.....................................................', // 0
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '...........................................uu...u....',
    '...........................................uu..uuu...', // 5
    '................................................u....',
    '..........................................uuuu.......',
    '..........................................uuuu.......',
    '.....................................................',
    '.....................................................', // 10
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '........uu...........................................',
    '........uu...........................................', // 15
    '.......uuu...........................................',
    '....cc.uuuuu.................................uu...u..',
    '....cc.uuuuu.................................uu..uuu.',
    '....cc.uuuuu......................................u..',
    '....cc.uuuuu................................uuuu.....', // 20
    '....cc..uuu.................................uuuu.....',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 25
    '.....................................................',
  ],
});

/** Then the thumb 1 px up, the subscribers changing places. */
export const FAME_CLIMB_2 = defineSprite({
  name: 'fx.fame.climb.2',
  origin: [27, 6],
  rows: [
    '.....................................................', // 0
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.............................................uu...u..', // 5
    '.............................................uu..uuu.',
    '..................................................u..',
    '............................................uuuu.....',
    '............................................uuuu.....',
    '.....................................................', // 10
    '.....................................................',
    '.....................................................',
    '........uu...........................................',
    '........uu...........................................',
    '.......uuu...........................................', // 15
    '....cc.uuuuu...............................uu...u....',
    '....cc.uuuuu...............................uu..uuu...',
    '....cc.uuuuu....................................u....',
    '....cc.uuuuu..............................uuuu.......',
    '....cc..uuu...............................uuuu.......', // 20
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 25
    '.....................................................',
  ],
});

/** A stream gone viral: yellow stars and four blue "subscriber +" all around the head. */
export const FAME_VIRAL_1 = defineSprite({
  name: 'fx.fame.viral.1',
  origin: [27, 6],
  rows: [
    '.........................uu...u......................', // 0
    '.........y...............uu..uuu............y........',
    '.........y....................u............yyy.......',
    '.......yyyyy............uuuu................y........',
    '.........y..............uuuu.........................',
    '.........y...........................................', // 5
    '.....................................................',
    '..........................................uu...u.....',
    '..........................................uu..uuu....',
    '...............................................u.....',
    '.......uu...u............................uuuu........', // 10
    '.......uu..uuu...........................uuuu........',
    '............u........................................',
    '......uuuu...........................................',
    '......uuuu...........................................',
    '.....................................................', // 15
    '.....................................................',
    '.............................................uu...u..',
    '.............................................uu..uuu.',
    '...y..............................................u..',
    '..yyy.......................................uuuu.....', // 20
    '...y........................................uuuu.....',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 25
    '.....................................................',
  ],
});

/** Then the stars and the subscribers in other places. */
export const FAME_VIRAL_2 = defineSprite({
  name: 'fx.fame.viral.2',
  origin: [27, 6],
  rows: [
    '..............................uu...u........y........', // 0
    '......y.......................uu..uuu.......y........',
    '.....yyy...........................u......yyyyy......',
    '......y......................uuuu...........y........',
    '.............................uuuu...........y........',
    '.....................................................', // 5
    '.....................................................',
    '........uu...u.......................................',
    '........uu..uuu............................uu...u....',
    '.............u.............................uu..uuu...',
    '.......uuuu.....................................u....', // 10
    '.......uuuu...............................uuuu.......',
    '..........................................uuuu.......',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 15
    '.....................................................',
    '......uu...u.........................................',
    '......uu..uuu........................................',
    '...........u.........................................',
    '.....uuuu............................................', // 20
    '.....uuuu............................................',
    '.....................................................',
    '................................................y....',
    '...............................................yyy...',
    '................................................y....', // 25
    '.....................................................',
  ],
});

/** A bad buzz: the flat thumb flipped down in red (a dark red cuff) and two red "subscriber −" icons around the head. */
export const FAME_BAD_BUZZ_1 = defineSprite({
  name: 'fx.fame.badBuzz.1',
  origin: [27, 6],
  rows: [
    '.....................................................', // 0
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '...........................................rr........',
    '...........................................rr..rrr...', // 5
    '.....................................................',
    '..........................................rrrr.......',
    '..........................................rrrr.......',
    '.....................................................',
    '.....................................................', // 10
    '....RR..rrr..........................................',
    '....RR.rrrrr.........................................',
    '....RR.rrrrr.........................................',
    '....RR.rrrrr.........................................',
    '....RR.rrrrr.........................................', // 15
    '.......rrr...........................................',
    '........rr...................................rr......',
    '........rr...................................rr..rrr.',
    '.....................................................',
    '............................................rrrr.....', // 20
    '............................................rrrr.....',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 25
    '.....................................................',
  ],
});

/** Then the thumb 1 px down, the subscribers drifting away. */
export const FAME_BAD_BUZZ_2 = defineSprite({
  name: 'fx.fame.badBuzz.2',
  origin: [27, 6],
  rows: [
    '.....................................................', // 0
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '............................................rr.......', // 5
    '............................................rr..rrr..',
    '.....................................................',
    '...........................................rrrr......',
    '...........................................rrrr......',
    '.....................................................', // 10
    '.....................................................',
    '....RR..rrr..........................................',
    '....RR.rrrrr.........................................',
    '....RR.rrrrr.........................................',
    '....RR.rrrrr.........................................', // 15
    '....RR.rrrrr.........................................',
    '.......rrr...........................................',
    '........rr....................................rr.....',
    '........rr....................................rr..rrr',
    '.....................................................', // 20
    '.............................................rrrr....',
    '.............................................rrrr....',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 25
    '.....................................................',
  ],
});

// ---------- the room: the studio, the LED panels, the ring light ----------

/** Where the room's things are on the screen (top-left corners): the chair behind the pet, the ring light at the left, the monitor. */
const CHAIR_AT: Point = [66, 77];
const RING_LIGHT_AT: Point = [42, 79];
const MONITOR_AT: Point = [96, 83];
/** The ring light's recording dot (2 px), on the camera's back (in the sprite). */
const RECORDING_DOT: Point = [5, 6];

/** The wall meets the floor behind the desk. */
const FLOOR_Y = 113;
/** Acoustic foam on the wall, in 8 px tiles, their wedges turning a quarter from tile to tile: two matching squares, one in each upper corner (top-left corners and tiles across × down). */
const FOAM = [
  { at: [6, 24], tiles: [3, 3] },
  { at: [130, 24], tiles: [3, 3] },
] as const;
const FOAM_TILE = 8;

/** The studio in the day: a grey wall, dark acoustic foam, a wooden floor. */
export const INFLUENCER_ROOM = defineSprite({
  name: 'scenery.influencer.room',
  origin: [0, 0],
  rows: (() => {
    const foam = (x: number, y: number) =>
      FOAM.some(
        ({ at: [fx, fy], tiles: [tw, th] }) => x >= fx && x < fx + tw * FOAM_TILE && y >= fy && y < fy + th * FOAM_TILE,
      );
    return Array.from({ length: SCREEN_HEIGHT }, (_, y) =>
      Array.from({ length: SCREEN_WIDTH }, (_, x) => {
        if (y >= FLOOR_Y) return y === FLOOR_Y ? 'k' : (y - FLOOR_Y) % 6 === 0 ? 'N' : 'n';
        if (!foam(x, y)) return 'g';
        if (!foam(x - 1, y) || !foam(x + 1, y) || !foam(x, y - 1) || !foam(x, y + 1)) return 'k';
        const across = (Math.floor(x / FOAM_TILE) + Math.floor(y / FOAM_TILE)) % 2 === 0;
        return (across ? y : x) % 3 === 2 ? 'x' : 'G';
      }).join(''),
    );
  })(),
});

/** A hexagonal LED panel, pointy-top, 9 by 10 px (`#`: lit). */
const HEX = [
  '....#....',
  '..#####..',
  '#########',
  '#########',
  '#########',
  '#########',
  '#########',
  '#########',
  '..#####..',
  '....#....',
] as const;
/** The panels on the wall, in a honeycomb (q: across, r: down), right above the pet: a wave rising from above the ring light to the right, its crests up and down. */
const HONEYCOMB = { x: 26, y: 37, dq: 10, dr: [5, 9] } as const;
const PANELS: readonly (readonly [number, number])[] = [
  [1, 3], [2, 2], [3, 2], [4, 1], [5, 1], [5, 2], [6, 2], [7, 1],
];
/** Their pastel colors, in turn: light blue, violet, pink, mint. Two neighbours share one; it moves on along the chain every 2 s. */
const PASTELS = ['c', 'v', 'p', 'M'] as const;
/** The room's lit states: one per second, the panels changing every two, the recording dot on every other. */
export const INFLUENCER_LIGHT_STATES = 16;

const panelAt = ([q, r]: readonly [number, number]): Point => [
  HONEYCOMB.x + HONEYCOMB.dq * q + HONEYCOMB.dr[0] * r,
  HONEYCOMB.y + HONEYCOMB.dr[1] * r,
];
/** Panel `k`'s color in lit state `n`. */
const panelColor = (k: number, n: number) => PASTELS[(Math.floor(k / 2) + Math.floor(n / 2)) % PASTELS.length]!;
/** The panel nearest to a screen point (its center). */
const nearestPanel = (x: number, y: number) => {
  const d = (k: number) => {
    const [px, py] = panelAt(PANELS[k]!);
    return (px + 4 - x) ** 2 + (py + 5 - y) ** 2;
  };
  return PANELS.reduce((best, _, k) => (d(k) < d(best) ? k : best), 0);
};

/** The outline pixels of a sprite where it meets the wall on its top and sides (`left` only: the top and the left), in `key`. */
function rim(sprite: Sprite, key: string, sides: 'all' | 'left'): string[] {
  return sprite.rows.map((row, y) =>
    [...row]
      .map((ch, x) => {
        const outside = (dx: number, dy: number) => (sprite.rows[y + dy]?.[x + dx] ?? '.') === '.';
        const facing = outside(0, -1) || outside(-1, 0) || (sides === 'all' && outside(1, 0));
        return ch === 'k' && facing ? key : '.';
      })
      .join(''),
  );
}

/** Only near a corner: the rim pixels within `[w, h]` of the top-left (the rest of the outline stays black). */
const nearTopLeft = (rows: string[], [w, h]: Point, top = 0) =>
  rows.map((row, y) => (y < top || y > top + h ? '.'.repeat(row.length) : row.slice(0, w + 1) + '.'.repeat(Math.max(0, row.length - w - 1))));
/** The part of the monitor's outline the panels catch: its top-left corner (the top edge rises from it). */
const MONITOR_CORNER: Point = [8, 12];
/** The part of the chair's outline they catch: the top of the headrest and of its sides. */
const CHAIR_RIM_ROWS = 10;

/** The monitor's rim in each panel color, drawn over it: its top-left corner catches the nearest panel. */
const MONITOR_RIMS = PASTELS.map((key) =>
  defineSprite({
    name: `prop.influencer.monitor.rim.${key}`,
    origin: [0, 0],
    rows: nearTopLeft(rim(MONITOR_WORK, key, 'left'), MONITOR_CORNER),
  }),
);
const MONITOR_PANEL = nearestPanel(MONITOR_AT[0], MONITOR_AT[1]);
const monitorRim = (n: number) => MONITOR_RIMS[PASTELS.indexOf(panelColor(MONITOR_PANEL, n) as (typeof PASTELS)[number])]!;

type Grid = string[][];
const opaque = (sprite: Sprite, [x0, y0]: Point, grid: boolean[][]) =>
  sprite.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.' && grid[y0 + y]) grid[y0 + y]![x0 + x] = true;
  });

/**
 * The room's lit layer in state `n` (drawn after the ring light's filter, which keeps the day, where
 * the pet and its props don't hide it): the panels in their colors, a light seam around each, then a
 * dithered glow on the wall, the rim of the chair in the color of the nearest panel, the ring itself,
 * the recording dot.
 */
function litRoom(n: number): Sprite {
  const grid: Grid = Array.from({ length: SCREEN_HEIGHT }, () => Array<string>(SCREEN_WIDTH).fill('.'));
  const covered = grid.map((row) => row.map(() => false));
  opaque(CHAIR_BACK, CHAIR_AT, covered);
  opaque(RING_LIGHT, RING_LIGHT_AT, covered);
  const color: (string | null)[][] = grid.map((row) => row.map(() => null));
  PANELS.forEach((cell, k) => {
    const [x0, y0] = panelAt(cell);
    HEX.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '#') color[y0 + y]![x0 + x] = panelColor(k, n);
    });
  });
  const panelWithin = (x: number, y: number, d: number) => {
    for (let dy = -d; dy <= d; dy++)
      for (let dx = -d; dx <= d; dx++) if (color[y + dy]?.[x + dx]) return color[y + dy]![x + dx]!;
    return null;
  };
  for (let y = 0; y < SCREEN_HEIGHT; y++) {
    for (let x = 0; x < SCREEN_WIDTH; x++) {
      if (covered[y]![x]) continue;
      const own = color[y]![x];
      if (own) grid[y]![x] = own;
      else if (panelWithin(x, y, 1)) continue; // a seam around each panel
      else if (panelWithin(x, y, 2) && (x + y) % 2 === 0) grid[y]![x] = panelWithin(x, y, 2)!;
      else if (panelWithin(x, y, 3) && x % 2 === 0 && y % 2 === 0) grid[y]![x] = panelWithin(x, y, 3)!;
    }
  }
  // The chair's rim: its outline where it meets the wall, on the top and the top of the sides.
  const chairTop = CHAIR_BACK.rows.findIndex((row) => row.includes('k'));
  rim(CHAIR_BACK, '#', 'all').forEach((row, y) => {
    if (y > chairTop + CHAIR_RIM_ROWS) return;
    for (let x = 0; x < row.length; x++) {
      const [sx, sy] = [CHAIR_AT[0] + x, CHAIR_AT[1] + y];
      if (row[x] === '#') grid[sy]![sx] = panelColor(nearestPanel(sx, sy), n);
    }
  });
  // The ring, bright, and the camera recording.
  RING_LIGHT.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === 'w') grid[RING_LIGHT_AT[1] + y]![RING_LIGHT_AT[0] + x] = 'w';
  });
  if (n % 2 === 0) {
    const [dx, dy] = [RING_LIGHT_AT[0] + RECORDING_DOT[0], RING_LIGHT_AT[1] + RECORDING_DOT[1]];
    grid[dy]![dx] = 'r';
    grid[dy]![dx + 1] = 'r';
  }
  return defineSprite({ name: `scenery.influencer.lit.${n}`, origin: [0, 0], rows: grid.map((row) => row.join('')) });
}

const LIT_ROOMS = Array.from({ length: INFLUENCER_LIGHT_STATES }, (_, n) => litRoom(n));

/** How the pet streams, by its fame (`FAME_LOOKS`): at home with a webcam, then with the ring light and the panels, then in the studio. */
type Setup = 'home' | 'panels' | 'studio';

const CHAIR_ITEM = { id: CHAIR_BACK.name, x: CHAIR_AT[0], y: CHAIR_AT[1] };
const RING_LIGHT_ITEM = { id: RING_LIGHT.name, x: RING_LIGHT_AT[0], y: RING_LIGHT_AT[1] };

/**
 * Where the pet streams: at home, only the chair (`influencer.home`); with the ring light and the panels, one per lit state
 * (`influencer.panels.<n>`: the chair behind, the ring light in front, what shines); in the studio, the same on the studio's
 * wall and floor (`influencer.studio.<n>`).
 */
export const INFLUENCER_SCENERIES: Scenery[] = [
  { name: 'influencer.home', layers: [{ depth: 'back', items: [CHAIR_ITEM] }] },
  ...(['panels', 'studio'] as const).flatMap((setup) =>
    LIT_ROOMS.map((lit, n) => ({
      name: `influencer.${setup}.${n}`,
      layers: [
        {
          depth: 'back' as const,
          items: setup === 'studio' ? [{ id: INFLUENCER_ROOM.name, x: 0, y: 0 }, CHAIR_ITEM] : [CHAIR_ITEM],
        },
        { depth: 'front' as const, items: [RING_LIGHT_ITEM] },
      ],
      lit: lit.name,
    })),
  ),
];

// ---------- the pose ----------

/** Seated behind the desk, like the desk job: the pet 6 px up. */
const SEATED: Point = [0, -6];
/** From the pet's origin (body props). */
const KEYBOARD_OFFSET: Point = [-10, -9];
const MOUSE_OFFSET: Point = [10, -8];
/** Top-left corners from the pet's place. */
const MONITOR_OFFSET: Point = [16, -37];
const MIC_OFFSET: Point = [-26, -21];
/** The webcam on top of the monitor, sitting on its top edge. */
const WEBCAM_OFFSET: Point = [MONITOR_OFFSET[0] + 5, MONITOR_OFFSET[1] - 2];

const MONITOR_GAME = [MONITOR_GAME_1, MONITOR_GAME_2, MONITOR_GAME_3, MONITOR_GAME_1] as const;

/** The desk, the monitor and the mic; at home the webcam on the monitor (its dot on every other second), else the monitor's rim. */
const scene = (monitor: Sprite, i: number, setup: Setup): PropPart[] => [
  onGround('propFront', DESK),
  onGround('propFront', monitor, MONITOR_OFFSET),
  setup === 'home'
    ? onGround('propFront', lightState(i) % 2 === 0 ? WEBCAM_REC : WEBCAM, WEBCAM_OFFSET)
    : onGround('propFront', monitorRim(lightState(i)), MONITOR_OFFSET),
  onGround('propFront', MIC, MIC_OFFSET),
];
const KEYS: BodyPart = { id: KEYBOARD.name, prop: true, offset: KEYBOARD_OFFSET };
const ON_THE_MOUSE: BodyPart = { id: MOUSE.name, prop: true, offset: MOUSE_OFFSET };

/** How long each part of the stream lasts in the loop: 16 frames (8 s). */
export const INFLUENCER_PART_FRAMES = 16;

/** The room's lit state on frame `i`: one per second. */
const lightState = (i: number) => Math.floor(i / 2) % INFLUENCER_LIGHT_STATES;
/** The room's look on frame `i`: at home, no light; else under the ring light. */
const room = (i: number, setup: Setup): Pick<PoseFrame, 'light' | 'scenery' | 'hides' | 'skull'> => ({
  ...(setup === 'home' ? { scenery: 'influencer.home' } : { light: 'ring', scenery: `influencer.${setup}.${lightState(i)}` }),
  hides: ['cane'],
  skull: SKULL_ON_THE_LEFT, // the monitor is on the right
});

/** The arms of the working part, frame by frame: typing, the mouse, typing. */
const WORK_ARMS = [
  ...[ARMS_TYPE, ARMS_TYPE_2, ARMS_TYPE, ARMS_TYPE_2],
  ...[ARMS_MOUSE, ARMS_MOUSE, ARMS_MOUSE, ARMS_MOUSE],
  ...[ARMS_TYPE, ARMS_TYPE_2, ARMS_TYPE, ARMS_TYPE_2],
  ...[ARMS_TYPE, ARMS_TYPE_2, ARMS_MOUSE, ARMS_MOUSE],
] as const;

const working = (i: number, setup: Setup): PoseFrame => ({
  body: seated(WORK_ARMS[i]!, [KEYS, ON_THE_MOUSE]),
  eyes: i === 6 || i === 13 ? 'closed' : 'open',
  ...(i % 2 === 0 ? { mouth: 'open' as const } : {}),
  offset: SEATED,
  ...room(i, setup),
  props: scene(MONITOR_WORK, i, setup),
});

const gaming = (i: number, setup: Setup): PoseFrame => {
  const cheer = i >= INFLUENCER_PART_FRAMES - 2;
  const lean = i >= 6 && i < 10 ? 1 : 0;
  const frame = INFLUENCER_PART_FRAMES + i;
  return {
    body: seated(cheer ? ARMS_CHEER : i % 2 ? ARMS_MOUSE_2 : ARMS_MOUSE, [KEYS, ON_THE_MOUSE]),
    eyes: 'open',
    ...(i % 2 === 0 || cheer ? { mouth: 'open' as const } : {}),
    offset: [SEATED[0] + lean, SEATED[1]],
    ...room(frame, setup),
    props: scene(cheer ? MONITOR_GAME_4 : MONITOR_GAME[Math.floor(i / 3) % MONITOR_GAME.length]!, frame, setup),
  };
};

const influencerPose = (name: string, setup: Setup): Animation => ({
  name,
  frames: [
    ...Array.from({ length: INFLUENCER_PART_FRAMES }, (_, i) => working(i, setup)),
    ...Array.from({ length: INFLUENCER_PART_FRAMES }, (_, i) => gaming(i, setup)),
  ],
});

/**
 * 32 frames (16 s), looped: 8 s of typing and the mouse while talking (blinks on frames 6 and 13),
 * then 8 s of a video game while talking, leaning in 1 px toward the monitor on frames 22-25, and a
 * cheer on the last two. Three setups by fame (`FAME_LOOKS`): below 2, at home with a webcam on the
 * monitor, no light; from 2 (`.fame2`), the ring light (`SCREEN_LIGHTS.ring`, in the day) and the LED
 * panels shifting color; from 4 (`.fame4`), the same in the studio.
 */
export const INFLUENCER_POSE: Animation = influencerPose('pose.influencer', 'home');
export const INFLUENCER_PANELS_POSE: Animation = influencerPose('pose.influencer.fame2', 'panels');
export const INFLUENCER_STUDIO_POSE: Animation = influencerPose('pose.influencer.fame4', 'studio');

export const INFLUENCER_ANIMATIONS: Animation[] = [INFLUENCER_POSE, INFLUENCER_PANELS_POSE, INFLUENCER_STUDIO_POSE];

export const INFLUENCER_SPRITES: Sprite[] = [
  ARMS_MOUSE,
  ARMS_MOUSE_FIT,
  ARMS_MOUSE_2,
  ARMS_MOUSE_2_FIT,
  ARMS_CHEER,
  ARMS_CHEER_FIT,
  DESK,
  KEYBOARD,
  MOUSE,
  MIC,
  WEBCAM,
  WEBCAM_REC,
  MONITOR_WORK,
  MONITOR_GAME_1,
  MONITOR_GAME_2,
  MONITOR_GAME_3,
  MONITOR_GAME_4,
  RING_LIGHT,
  CHAIR_BACK,
  INFLUENCER_ROOM,
  ...MONITOR_RIMS,
  ...LIT_ROOMS,
  FAME_CLIMB_1,
  FAME_CLIMB_2,
  FAME_VIRAL_1,
  FAME_VIRAL_2,
  FAME_BAD_BUZZ_1,
  FAME_BAD_BUZZ_2,
];

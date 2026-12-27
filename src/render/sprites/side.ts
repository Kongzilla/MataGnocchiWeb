import { defineSprite } from '../sprite';

// The side view (spec 7.1, agreed with the user for 5e): the walk, the treadmill and the bench
// press. The pet faces right; nothing is mirrored. The ridges are only on the back (left), with
// one eye, the mouth right beside the front edge (the smile's end joins it) and one cheek. Only the near arm
// shows, a short line with the hand on the belly: it is `handR` (the pet's left, the same hand
// as on the right of the screen in front view). The far hand, `handL`, is hidden behind the trunk.
//
// Every face part, trait and status has a side version (a frame in side view asks for `<id>.side`
// only). The sulk lines are the same sprite in every view; only the eyebrow has a side version.
// Side anchors on the trunk: headTop [16, 8], eyes [22, 15], mouth [24, 18], cheeks [21, 18].
// The body parts are 32×32 cells with the pet origin [16, 31], like the front ones.
//
// Keys: as the front view (k outline, w white, b/s/h body, p blush), N/n hair, G/g béret and
// eyebrow ring, u headband.

// ---------- body ----------

/** The trunk from the side, facing right: the ridges only on the back (left), one eye, the mouth beside the front edge. */
export const SIDE_TRUNK = defineSprite({
  name: 'gnocchi.side.trunk',
  origin: [16, 31],
  anchors: { headTop: [16, 8], eyes: [22, 15], mouth: [24, 18], cheeks: [21, 18] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '..........kkkkkkkkkkkk..........',
    '........kkbbbbbbbbbbbbkk........',
    '.......kbhbbbbbbbbbbbbbbk.......', // 10
    '......kbhbbbbbbbbbbbbbbbbk......',
    '.....kbbbbbbbbbbbbbbbbbbbbk.....',
    '......ksssbbbbbbbbbbbbbbbbk.....',
    '.....khhhbbbbbbbbbbbbbbbbbk.....',
    '.....kbbbbbbbbbbbbbbbbbbbbk.....', // 15
    '.....kbbbbbbbbbbbbbbbbbbbbk.....',
    '......ksssbbbbbbbbbbbbbbbbk.....',
    '.....khhhbbbbbbbbbbbbbbbbbk.....',
    '.....kbbbbbbbbbbbbbbbbbbbbk.....',
    '.....kbbbbbbbbbbbbbbbbbbbbk.....', // 20
    '......ksssbbbbbbbbbbbbbbbbk.....',
    '.....khhhbbbbbbbbbbbbbbbbbk.....',
    '......kbbbbbbbbbbbbbbbbbbk......',
    '.......kksssssssssssssskk.......',
    '.........kkkkkkkkkkkkkk.........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Standing: the near leg a little ahead of the far one, toes forward. */
export const SIDE_LEGS = defineSprite({
  name: 'gnocchi.side.legs',
  origin: [16, 31],
  anchors: { footL: [14, 29], footR: [19, 29] },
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
    '.............k....k.............', // 25
    '.............k....k.............',
    '.............k....k.............',
    '.............kkkk.kkkk..........',
    '............kwwwwkwwwwk.........',
    '.............kkkk.kkkk..........', // 30
    '................................',
  ],
});

/** Walking: near leg forward, far leg back. */
export const SIDE_LEGS_WALK_1 = defineSprite({
  name: 'gnocchi.side.legs.walk.1',
  origin: [16, 31],
  anchors: { footL: [12, 29], footR: [21, 29] },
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
    '.............k....k.............', // 25
    '............k......k............',
    '...........k........k...........',
    '...........kkkk.....kkkk........',
    '..........kwwwwk...kwwwwk.......',
    '...........kkkk.....kkkk........', // 30
    '................................',
  ],
});

/** Walking: the legs passing each other. */
export const SIDE_LEGS_WALK_2 = defineSprite({
  name: 'gnocchi.side.legs.walk.2',
  origin: [16, 31],
  anchors: { footL: [16, 29], footR: [18, 29] },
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
    '...............k.k..............', // 25
    '...............k.k..............',
    '...............k.k..............',
    '...............kkkkkk...........',
    '..............kwkwwwwk..........',
    '...............kkkkkk...........', // 30
    '................................',
  ],
});

/** Walking: near leg back, far leg forward. */
export const SIDE_LEGS_WALK_3 = defineSprite({
  name: 'gnocchi.side.legs.walk.3',
  origin: [16, 31],
  anchors: { footL: [18, 29], footR: [15, 29] },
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
    '...............kk...............', // 25
    '...............kk...............',
    '..............k..k..............',
    '..............kkkkkkk...........',
    '.............kwwwwkwwk..........',
    '..............kkkkkkk...........', // 30
    '................................',
  ],
});

/** Walking: the legs passing each other again. */
export const SIDE_LEGS_WALK_4 = defineSprite({
  name: 'gnocchi.side.legs.walk.4',
  origin: [16, 31],
  anchors: { footL: [17, 29], footR: [16, 29] },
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
    '...............kk...............', // 25
    '...............kk...............',
    '...............kk...............',
    '...............kkkkk............',
    '..............kwwwwkk...........',
    '...............kkkkk............', // 30
    '................................',
  ],
});

/** Walking: the near arm swung back (the far hand, behind the trunk, forward). */
export const SIDE_ARMS_WALK_1 = defineSprite({
  name: 'gnocchi.side.arms.walk.1',
  origin: [16, 31],
  anchors: { handR: [12, 21], handL: [17, 20] },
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
    '...............k................',
    '..............k.................',
    '.............k..................',
    '............kk..................', // 20
    '...........kwwk.................',
    '...........kwwk.................',
    '............kk..................',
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

/** Walking: the near arm swung back (the far hand, behind the trunk, forward), fit. */
export const SIDE_ARMS_WALK_1_FIT = defineSprite({
  name: 'gnocchi.side.arms.walk.1.fit',
  origin: [16, 31],
  anchors: { handR: [12, 21], handL: [17, 20] },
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
    '...............kk...............',
    '..............kkk...............',
    '.............kk.................',
    '............kk..................', // 20
    '...........kwwk.................',
    '...........kwwk.................',
    '............kk..................',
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

/** Walking: the near arm down, the hand on the belly. */
export const SIDE_ARMS_WALK_2 = defineSprite({
  name: 'gnocchi.side.arms.walk.2',
  origin: [16, 31],
  anchors: { handR: [16, 21], handL: [14, 21] },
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
    '...............k................',
    '...............k................',
    '................k...............',
    '................kk..............', // 20
    '...............kwwk.............',
    '...............kwwk.............',
    '................kk..............',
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

/** Walking: the near arm down, the hand on the belly, fit. */
export const SIDE_ARMS_WALK_2_FIT = defineSprite({
  name: 'gnocchi.side.arms.walk.2.fit',
  origin: [16, 31],
  anchors: { handR: [16, 21], handL: [14, 21] },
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
    '..............kk................',
    '..............kkk...............',
    '...............kk...............',
    '................kk..............', // 20
    '...............kwwk.............',
    '...............kwwk.............',
    '................kk..............',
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

/** Walking: the near arm swung forward. */
export const SIDE_ARMS_WALK_3 = defineSprite({
  name: 'gnocchi.side.arms.walk.3',
  origin: [16, 31],
  anchors: { handR: [18, 20], handL: [12, 21] },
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
    '...............k................',
    '................k...............',
    '.................kkk............',
    '.................kwwk...........', // 20
    '.................kwwk...........',
    '..................kk............',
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

/** Walking: the near arm swung forward, fit. */
export const SIDE_ARMS_WALK_3_FIT = defineSprite({
  name: 'gnocchi.side.arms.walk.3.fit',
  origin: [16, 31],
  anchors: { handR: [18, 20], handL: [12, 21] },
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
    '...............kk...............',
    '...............kk...............',
    '................kkkk............',
    '.................kwwk...........', // 20
    '.................kwwk...........',
    '..................kk............',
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

/** Walking: the near arm down again. */
export const SIDE_ARMS_WALK_4 = defineSprite({
  name: 'gnocchi.side.arms.walk.4',
  origin: [16, 31],
  anchors: { handR: [16, 21], handL: [14, 21] },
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
    '...............k................',
    '...............k................',
    '................k...............',
    '................kk..............', // 20
    '...............kwwk.............',
    '...............kwwk.............',
    '................kk..............',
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

/** Walking: the near arm down again, fit. */
export const SIDE_ARMS_WALK_4_FIT = defineSprite({
  name: 'gnocchi.side.arms.walk.4.fit',
  origin: [16, 31],
  anchors: { handR: [16, 21], handL: [14, 21] },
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
    '..............kk................',
    '..............kkk...............',
    '...............kk...............',
    '................kk..............', // 20
    '...............kwwk.............',
    '...............kwwk.............',
    '................kk..............',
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

// ---------- face ----------

/** One eye, near the front. */
export const EYES_OPEN_SIDE = defineSprite({
  name: 'eyes.open.side',
  origin: [0, 0],
  rows: [
    'k',
    'k',
  ],
});

/** Wired (the coffee rush): the eye 1 px taller, the extra pixel above, as from the front. */
export const EYES_OPEN_WIDE_SIDE = defineSprite({
  name: 'eyes.open.wide.side',
  origin: [0, 1],
  rows: [
    'k',
    'k',
    'k',
  ],
});

export const EYES_CLOSED_SIDE = defineSprite({
  name: 'eyes.closed.side',
  origin: [1, 0],
  rows: [
    '...',
    'kkk',
  ],
});

/** The normal mouth, whole, right beside the front edge. */
export const MOUTH_NEUTRAL_SIDE = defineSprite({
  name: 'mouth.neutral.side',
  origin: [0, 0],
  rows: [
    'kk',
  ],
});

/** The smile's end joins the front edge. */
export const MOUTH_SMILE_SIDE = defineSprite({
  name: 'mouth.smile.side',
  origin: [1, 0],
  rows: [
    'k..k',
    '.kk.',
  ],
});

/** One cheek. */
export const CHEEKS_BLUSH_SIDE = defineSprite({
  name: 'cheeks.blush.side',
  origin: [2, 0],
  rows: [
    'pp.',
  ],
});

/** Ill with a fever: the flush reaches the front edge, with the slanted lines on the cheek. */
export const CHEEKS_FEVER_SIDE = defineSprite({
  name: 'cheeks.fever.side',
  origin: [3, 1],
  rows: [
    'ffFffFff',
    'fFffFf..',
    'FffFf...',
  ],
});

/** Hyperphagic: the blush and the puffed cheek, from the side. */
export const CHEEKS_ROUND_SIDE = defineSprite({
  name: 'cheeks.round.side',
  origin: [2, 1],
  rows: [
    '..k.',
    'pp.k',
    '...k',
    '..k.',
  ],
});

/** Hyperphagic, not blushing: the puffed cheek alone. */
export const CHEEKS_ROUND_PLAIN_SIDE = defineSprite({
  name: 'cheeks.round.plain.side',
  origin: [2, 1],
  rows: [
    '..k.',
    '...k',
    '...k',
    '..k.',
  ],
});

/** Anorexic: the crease under the cheekbone. */
export const CHEEKS_HOLLOW_SIDE = defineSprite({
  name: 'cheeks.hollow.side',
  origin: [2, 0],
  rows: [
    's..',
    's..',
    '.s.',
  ],
});

/** Anorexic, blushing: the pink just in front of the hollow, rows 18-19. */
export const CHEEKS_HOLLOW_BLUSH_SIDE = defineSprite({
  name: 'cheeks.hollow.blush.side',
  origin: [2, 0],
  rows: [
    'sp.',
    'sp.',
    '.s.',
  ],
});

// ---------- statuses (7.2) ----------

/** Depressed: the near sad eyebrow, its inner (front) end up. The lines are the same sprite in every view. */
export const SULK_BROWS_SIDE = defineSprite({
  name: 'status.sulk.brows.side',
  origin: [0, 0],
  rows: [
    '.......',
    '.......',
    '.......',
    '.......',
    '......k',
    '.....k.',
  ],
});

/** Dirty: grey specks. */
export const DUST_SIDE = defineSprite({
  name: 'status.dust.side',
  origin: [9, 5],
  rows: [
    '.....g....', // 0
    '..........',
    '..........',
    '..........',
    '..........',
    '..........', // 5
    '..........',
    '..........',
    'g.........',
    '....gg....',
  ],
});

/** Tired: shade under the eye. */
export const DARK_CIRCLES_SIDE = defineSprite({
  name: 'status.darkCircles.side',
  origin: [1, 0],
  rows: [
    '...',
    '...',
    'sss',
  ],
});

// ---------- type traits (6) ----------

/** Nerd: the lens (one row shorter than from the front, so it closes above the mouth) and the temple back to the ear. */
export const GLASSES_SIDE = defineSprite({
  name: 'trait.glasses.side',
  origin: [8, 1],
  rows: [
    '.......kkk.',
    'kkkkkkk...k',
    '......k...k',
    '.......kkk.',
  ],
});

/** Nerd, wired (the coffee rush): the lens moved up a row (rows 13-17), around the taller eye. */
export const GLASSES_WIDE_SIDE = defineSprite({
  name: 'trait.glasses.wide.side',
  origin: [8, 2],
  rows: [
    '.......kkk.',
    '......k...k',
    'kkkkkkk...k',
    '......k...k',
    '.......kkk.',
  ],
});

/** Active: the sweatband all around the head. */
export const HEADBAND_SIDE = defineSprite({
  name: 'trait.headband.side',
  origin: [11, 0],
  rows: [
    '......................',
    '......................',
    '..kwwwwwwwwwwwwwwwwk..',
    '.kuuuuuuuuuuuuuuuuuuk.',
    'kwwwwwwwwwwwwwwwwwwwwk',
  ],
});

/** Artistic: the béret, tilted toward the front. */
export const BERET_SIDE = defineSprite({
  name: 'trait.beret.side',
  origin: [5, 4],
  rows: [
    '......k.......',
    '....kkkk......',
    '..kkGgGGkkk...',
    'kkGGGGGGGGGkk.',
    '.kkGGGGGGGGGGk',
    '...kkkkGGGGGk.',
    '.........kk...',
  ],
});

/** Artistic: the eyebrow ring above the eye. */
export const EYEBROW_RING_SIDE = defineSprite({
  name: 'trait.eyebrowRing.side',
  origin: [0, 3],
  rows: [
    '.g.',
    'g.g',
    '.G.',
    '...',
  ],
});

// ---------- age traits (7.3): mustache, cane, haircuts ----------

/** The fake mustache, over the mouth, its tip curling up. */
export const MUSTACHE_SIDE = defineSprite({
  name: 'trait.mustache.side',
  origin: [3, 1],
  rows: [
    'N......N',
    'NN.NNNNN',
    '.NNNNNN.',
    '..NNN...',
  ],
});

/** The cane in the near hand: the handle peeks out in front of the hand and hooks down; the shaft goes down from under the hand. */
export const CANE_SIDE = defineSprite({
  name: 'trait.cane.side',
  origin: [0, 0],
  rows: [
    '..NN',
    '...N',
    '....',
    'N...',
    'N...',
    'N...',
    'N...',
    'N...',
    'k...',
  ],
});

/** Crew cut: the same cap as from the front, covering the whole head. */
export const HAIR_CREW_SIDE = defineSprite({
  name: 'trait.hair.crew.side',
  origin: [9, 0],
  rows: [
    '.................',
    '...NNNNNNNNNNNN..',
    '.NNNnnNNNNNNNNNNN',
    'N.N.N.N.N.N.N.N.N',
  ],
});

export const HAIR_SIDE_PART_SIDE = defineSprite({
  name: 'trait.hair.sidePart.side',
  origin: [11, 1],
  rows: [
    '.....kkkkkkkkkkk.......',
    '...kkNNNNnnNNNNNNkk....',
    '..kNNNNNNNNNNNNNNNNk...',
    '.kNNNNNNNNNNNNNNNNNNNk.',
    '.kNNNNN..........NNNNNk',
    'kNN................NNk.',
  ],
});

export const HAIR_SPIKES_SIDE = defineSprite({
  name: 'trait.hair.spikes.side',
  origin: [9, 3],
  rows: [
    '...k..k..k..k.....',
    '..kNkkNkkNkkNk....',
    '..kNNNNNNNNNNNNk..',
    '.kNNNnnNNNNNNNNNk.',
    'kNNNNNNNNNNNNNNNNk',
    'N.N.N.N.N.N.N.N.N.',
  ],
});

export const HAIR_CURLS_SIDE = defineSprite({
  name: 'trait.hair.curls.side',
  origin: [10, 2],
  rows: [
    '....kkk.kkk.kkk...',
    '...knnnknnnknnnk..',
    '..knNnnnNnnnNnnnk.',
    '.knnnNnnnNnnnNnnnk',
    'knNnnnNnnnnNnnnnNk',
    'knnNnnk...........',
    '.kkkk.............',
  ],
});

export const HAIR_SPRING_CURL_SIDE = defineSprite({
  name: 'trait.hair.springCurl.side',
  origin: [2, 5],
  rows: [
    '.NNN.',
    'N...N',
    'N.N.N',
    '.NN.N',
    '...N.',
    '.....',
  ],
});

export const HAIR_KISS_CURL_SIDE = defineSprite({
  name: 'trait.hair.kissCurl.side',
  origin: [0, 1],
  rows: [
    '.....NN..',
    '.......N.',
    '......N.N',
    '.....N..N',
    '......NN.',
  ],
});

export const HAIR_TUFT_SIDE = defineSprite({
  name: 'trait.hair.tuft.side',
  origin: [3, 5],
  rows: [
    'kk....',
    'kNk...',
    'kNNk..',
    '.knNk.',
    'kNNNNk',
    '.NNNN.',
  ],
});

export const HAIR_BOB_SIDE = defineSprite({
  name: 'trait.hair.bob.side',
  origin: [11, 2],
  rows: [
    '......kkkkkkkkkk.......', // 0
    '....kkNNNNNNNNNNkk.....',
    '...kNNNnnNNNNNNNNNk....',
    '..kNNNNNNNNNNNNNNNNk...',
    '.kNNNNNNNNNNNNNNNNNNk..',
    'kNNNNNNNNNNNNNNNNNNNNk.', // 5
    'kNNNNNNNN.N.N.N.N.N.NNk',
    'kNNNNNNk...............',
    'kNNNNNNk...............',
    '.kkkkkk................',
  ],
});

export const HAIR_TOP_BUN_SIDE = defineSprite({
  name: 'trait.hair.topBun.side',
  origin: [11, 5],
  rows: [
    '........kkkk.......',
    '.......kNNnNk......',
    '.......kNNNNk......',
    '........krrk.......',
    '.....kkkNNNNkkk....',
    '...kkNNNNNNNNNNNkk.',
    '..kNNNNNNNNNNNNNNNk',
    '.kNNNNNNNNNNNNNNNN.',
    'kNNNNNNNN..........',
  ],
});

export const HAIR_BUNS_SIDE = defineSprite({
  name: 'trait.hair.buns.side',
  origin: [11, 5],
  rows: [
    '....kkk............',
    '...kNNNkkkk........',
    '...kNNkNNnNk.......',
    '....kkkNNNNk.......',
    '.....kkkrrkkkk.....',
    '...kkNNNNNNNNNNNkk.',
    '..kNNNNNNNNNNNNNNNk',
    '.kNNNNNNNNNNNNNNNN.',
    'kNNNNNNNN..........',
  ],
});

/** Side part with a flower, clipped on top of the head. */
export const HAIR_SIDE_PART_FLOWER_SIDE = defineSprite({
  name: 'trait.hair.sidePartFlower.side',
  origin: [11, 2],
  rows: [
    '.......p...............',
    '.....kpppkkkkkkk.......',
    '...kpppyppnNNNNNNkk....',
    '..kNNpppNNNNNNNNNNNk...',
    '.kNNNNpNNNNNNNNNNNNNNk.',
    '.kNNNNN..........NNNNNk',
    'kNN................NNk.',
  ],
});

/** Side sweep: down the back of the head, over the ridges, to the shoulder. */
export const HAIR_SIDE_SWEEP_SIDE = defineSprite({
  name: 'trait.hair.sideSweep.side',
  origin: [13, 2],
  rows: [
    '.......kkkkkkkkkk.....', // 0
    '.....kkNNNNNNnnNNkk...',
    '...kkNNNNNNNNNNNNNNk..',
    '..kNNNNNnnNNNNNNNNNNNk',
    '.kNNNNNNNNNNNNNNNNNNNk',
    'kNNNNNNNNNNNN.N.N.N...', // 5
    'kNNnNNNNNNk...........',
    'kNNNNNNNNk............',
    'kNnNNNNNk.............',
    'kNNNNNNNk.............',
    'kNNnNNNk..............', // 10
    'kNNNNNNk..............',
    'kNnNNNk...............',
    'kNNNNNk...............',
    'kNNNNNNk..............',
    '.kkkkkk...............', // 15
  ],
});

/** Side ponytail: hanging behind the head, with a red tie. */
export const HAIR_SIDE_PONYTAIL_SIDE = defineSprite({
  name: 'trait.hair.sidePonytail.side',
  origin: [14, 1],
  rows: [
    '........kkkkkkkkkk...', // 0
    '......kkNNNNNNNNNNkk.',
    '.kkk.krNNNNNNNNNNNNNk',
    'kNNNkrrNNNNNNNNNNNNNN',
    'kNnNkkNNNN...........',
    'kNNNk................', // 5
    '.kNNk................',
    '.kNNNk...............',
    '..kNNk...............',
    '...kk................',
  ],
});

export const SIDE_SPRITES = [
  SIDE_TRUNK,
  SIDE_LEGS,
  SIDE_LEGS_WALK_1,
  SIDE_LEGS_WALK_2,
  SIDE_LEGS_WALK_3,
  SIDE_LEGS_WALK_4,
  SIDE_ARMS_WALK_1,
  SIDE_ARMS_WALK_1_FIT,
  SIDE_ARMS_WALK_2,
  SIDE_ARMS_WALK_2_FIT,
  SIDE_ARMS_WALK_3,
  SIDE_ARMS_WALK_3_FIT,
  SIDE_ARMS_WALK_4,
  SIDE_ARMS_WALK_4_FIT,
  EYES_OPEN_SIDE,
  EYES_OPEN_WIDE_SIDE,
  EYES_CLOSED_SIDE,
  MOUTH_NEUTRAL_SIDE,
  MOUTH_SMILE_SIDE,
  CHEEKS_BLUSH_SIDE,
  CHEEKS_FEVER_SIDE,
  CHEEKS_ROUND_SIDE,
  CHEEKS_ROUND_PLAIN_SIDE,
  CHEEKS_HOLLOW_SIDE,
  CHEEKS_HOLLOW_BLUSH_SIDE,
  SULK_BROWS_SIDE,
  DUST_SIDE,
  DARK_CIRCLES_SIDE,
  GLASSES_SIDE,
  GLASSES_WIDE_SIDE,
  HEADBAND_SIDE,
  BERET_SIDE,
  EYEBROW_RING_SIDE,
  MUSTACHE_SIDE,
  CANE_SIDE,
  HAIR_CREW_SIDE,
  HAIR_SIDE_PART_SIDE,
  HAIR_SPIKES_SIDE,
  HAIR_CURLS_SIDE,
  HAIR_SPRING_CURL_SIDE,
  HAIR_KISS_CURL_SIDE,
  HAIR_TUFT_SIDE,
  HAIR_BOB_SIDE,
  HAIR_TOP_BUN_SIDE,
  HAIR_BUNS_SIDE,
  HAIR_SIDE_PART_FLOWER_SIDE,
  HAIR_SIDE_SWEEP_SIDE,
  HAIR_SIDE_PONYTAIL_SIDE,
];

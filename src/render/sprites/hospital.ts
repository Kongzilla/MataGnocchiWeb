import type { Animation, PoseFrame, PropPart } from '../animation';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { TRUNK } from './gnocchi';

// Hospital (spec 5.7, draft A of two, the user's choice): the pet lies awake in a white bed on wheels,
// turned a quarter clockwise like in its own bed (sleep.ts), under a light-blue blanket.
// - The drip, a bag of tomato sauce on a pole, and the heartbeat monitor at the right. The tube and
//   the wire go down behind the pet: they are fixed on its back, so nothing crosses in front.
// - The nurse, a ravioli with a cap, fills in a clipboard at the foot of the bed. Another character,
//   never a gnocchi, like the doctor.
// Everything but the pet stands on the ground: it doesn't move in the head shake. The cane is put aside.
// The big pieces come in two (the poles), since a prop is at most 48 px tall (7.1).
//
// Keys: k outline, w white, g/G grey (light, dark), u blue, c light blue, r/R red, l/L green,
// y yellow, e beige (pasta), n brown (the clipboard), p pink.

/** A white bed on wheels, the headboard at the right, the mattress and pillow of the bed at home. Origin: the ground point. */
export const HOSPITAL_BED = defineSprite({
  name: 'prop.hospital.bed',
  origin: [30, 36],
  rows: [
    '............................................................', // 0
    '............................................................',
    '............................................................',
    '............................................................',
    '.....................................................kkkkkkk',
    '.....................................................kwwwwgk', // 5
    '.....................................................kwwwwgk',
    '.....................................................kwwwwgk',
    '.....................................................kwccwgk',
    '.....................................................kwccwgk',
    '.....................................................kwccwgk', // 10
    '.....................................................kwccwgk',
    '...................................kkkkkkkkkkkkkkk...kwccwgk',
    '.................................kkwwwwwwwwwwwwwwwkk.kwccwgk',
    '................................kwwwwwwwwwwwwwwwwwwwkkwccwgk',
    'kkkkkkk.........................kwwwwwwwwwwwwwwwwwwwkkwccwgk', // 15
    'kwwwwgk.........................kwwwwwwwwwwwwwwwwwwwkkwccwgk',
    'kwwwwgk.........................kwwwwwwwwwwwwwwwwwwgkkwccwgk',
    'kwccwgk.........................kgwwwwwwwwwwwwwwwwwgkkwccwgk',
    'kwccwgk.........................kggwwwwwwwwwwwwwwwggkkwccwgk',
    'kwccwgkkkkkkkkkkkkkkkkkkkkkkkkkkkkgggggggggggggggggkkkwccwgk', // 20
    'kwccwgkwwwwwwwwwwwwwwwwwwwwwwwwwwwkkkkkkkkkkkkkkkkkwwkwccwgk',
    'kwccwgkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkwccwgk',
    'kwccwgkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkwccwgk',
    'kwccwgkggggggggggggggggggggggggggggggggggggggggggggggkwwwwgk',
    'kwccwgkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwwwwgk', // 25
    'kwwwwgkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkwwwwgk',
    'kwwwwgkggggggggggggggggggggggggggggggggggggggggggggggkwwwwgk',
    'kwwwwgkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwwwwgk',
    'kkkkkkk.......GGGG........................GGGG.......kkkkkkk',
    '..GGG.............GGGGGGGG........GGGGGGGG.............GGG..', // 30
    '..GGG.....................GGGGGGGG.....................GGG..',
    '..kkk.............GGGGGGGG........GGGGGGGG.............kkk..',
    '.kgggk........GGGG........................GGGG........kgggk.',
    '.kgkgk................................................kgkgk.',
    '.kgggk................................................kgggk.', // 35
    '..kkk..................................................kkk..',
  ],
});

/** The blanket of the bed at home in light blue. Origin: its bottom row, above the ground point. */
export const HOSPITAL_BLANKET = defineSprite({
  name: 'prop.hospital.blanket',
  origin: [23, 26],
  rows: [
    '.......................k.', // 0
    '......................kkk',
    '.....................kkwk',
    '.....................kkwk',
    '................kkkkkckwk',
    '.............kkkwwwwwckwk', // 5
    '...........kkwwwcccccckwk',
    '.........kkwwccccccccckwk',
    '........kwwccccccccccckwk',
    '.......kwccccccccccccckwk',
    '......kwcccccccccccccckwk', // 10
    '.....kwccccccccccccccckwk',
    '.....kcccccccccccccccckwk',
    '....kccccccccccccccccckwk',
    '....kccccccccccccccccckwk',
    '...kcccccccccccccccccckwk', // 15
    '...kcccccccccccccccccckwk',
    '...kcccccccccccccccccckwk',
    '...kcccccccccccccccccckwk',
    '...kcccccccccccccccccckwk',
    'kkkccccccccccccccccccckwk', // 20
    'kwwccccccccccccccccccckwk',
    'kccccccccccccccccccccckwk',
    'kccccccccccccccccccccckwk',
    'kccccccccccccccccccccckwk',
    'kuuuuuuuuuuuuuuuuuuuuukwk', // 25
    'kkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** Breathing in: 1 px higher. */
export const HOSPITAL_BLANKET_UP = defineSprite({
  name: 'prop.hospital.blanket.up',
  origin: [23, 27],
  rows: [
    '.......................k.', // 0
    '......................kkk',
    '.....................kkwk',
    '.....................kkwk',
    '................kkkkkckwk',
    '.............kkkwwwwwckwk', // 5
    '...........kkwwwcccccckwk',
    '..........kwwccccccccckwk',
    '........kkwccccccccccckwk',
    '.......kwwcccccccccccckwk',
    '......kwcccccccccccccckwk', // 10
    '......kccccccccccccccckwk',
    '.....kcccccccccccccccckwk',
    '....kwcccccccccccccccckwk',
    '....kccccccccccccccccckwk',
    '...kcccccccccccccccccckwk', // 15
    '...kcccccccccccccccccckwk',
    '...kcccccccccccccccccckwk',
    '...kcccccccccccccccccckwk',
    '...kcccccccccccccccccckwk',
    '...kcccccccccccccccccckwk', // 20
    'kkkccccccccccccccccccckwk',
    'kwwccccccccccccccccccckwk',
    'kccccccccccccccccccccckwk',
    'kccccccccccccccccccccckwk',
    'kccccccccccccccccccccckwk', // 25
    'kuuuuuuuuuuuuuuuuuuuuukwk',
    'kkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** The drip’s pole: the hooks at the top. Origin: the hook the bag hangs from. */
export const DRIP_POLE = defineSprite({
  name: 'prop.hospital.pole',
  origin: [1, 3],
  rows: [
    '.......gg.......', // 0
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'G......gG......G',
    '.......gG.......',
    '.......gG.......', // 5
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......', // 10
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......', // 15
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......', // 20
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......', // 25
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......', // 30
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......', // 35
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......', // 40
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......',
    '.......gG.......', // 45
  ],
});

/** The pole’s lower half and its foot. */
export const DRIP_FOOT = defineSprite({
  name: 'prop.hospital.pole.foot',
  origin: [0, 0],
  rows: [
    '......gG......', // 0
    '......gG......',
    '......gG......',
    '......gG......',
    '......gG......',
    '......gG......', // 5
    '......gG......',
    '......gG......',
    '......gG......',
    '......gG......',
    '......gG......', // 10
    '......gG......',
    '......gG......',
    '......gG......',
    '......gG......',
    '......gG......', // 15
    '......gG......',
    '......gG......',
    '......gG......',
    '......gG......',
    '......gG......', // 20
    '......gG......',
    '......gG......',
    '......gG......',
    '.GGGGGGGGGGGG.',
    '.GGGGGGGGGGGG.', // 25
    '.kk........kk.',
    '.kk........kk.',
  ],
});

/** A bag of tomato sauce: a drop falling in the chamber, the tube going down behind the pet. Origin: its hook. */
export const DRIP_1 = defineSprite({
  name: 'prop.hospital.drip.1',
  origin: [5, 0],
  rows: [
    '.....GG.......', // 0
    'kkkkkkkkkkkk..',
    'kwwwwwwwwwwk..',
    'kwwwwwwwwwwk..',
    'kwwwwwwwwwwk..',
    'kwwwwwwwwwwk..', // 5
    'kRRRRRRRRRRk..',
    'krrrrrrrrrrk..',
    'krwwwwwwwwrk..',
    'krwwLLLwwwrk..',
    'krwrrLrrwwrk..', // 10
    'krwrrrrrrwrk..',
    'krwrrrrrrwrk..',
    'krwwrrrrwwrk..',
    'krwwwwwwwwrk..',
    'krwwwwwwwwrk..', // 15
    'krrrrrrrrrrk..',
    'kkkkkkkkkkkk..',
    '.....kk.......',
    '.....kk.......',
    '....GGGG......', // 20
    '....GrrG......',
    '....GwwG......',
    '....GwwG......',
    '....GGGG......',
    '......r.......', // 25
    '......r.......',
    '......r.......',
    '......r.......',
    '......r.......',
    '......r.......', // 30
    '......r.......',
    '.......r......',
    '.......r......',
    '.......r......',
    '.......r......', // 35
    '.......r......',
    '.......r......',
    '........r.....',
    '........r.....',
    '........r.....', // 40
    '........r.....',
    '........r.....',
    '........r.....',
    '........r.....',
    '........r.....', // 45
  ],
});

/** The drop landed. */
export const DRIP_2 = defineSprite({
  name: 'prop.hospital.drip.2',
  origin: [5, 0],
  rows: [
    '.....GG.......', // 0
    'kkkkkkkkkkkk..',
    'kwwwwwwwwwwk..',
    'kwwwwwwwwwwk..',
    'kwwwwwwwwwwk..',
    'kwwwwwwwwwwk..', // 5
    'kRRRRRRRRRRk..',
    'krrrrrrrrrrk..',
    'krwwwwwwwwrk..',
    'krwwLLLwwwrk..',
    'krwrrLrrwwrk..', // 10
    'krwrrrrrrwrk..',
    'krwrrrrrrwrk..',
    'krwwrrrrwwrk..',
    'krwwwwwwwwrk..',
    'krwwwwwwwwrk..', // 15
    'krrrrrrrrrrk..',
    'kkkkkkkkkkkk..',
    '.....kk.......',
    '.....kk.......',
    '....GGGG......', // 20
    '....GwwG......',
    '....GwwG......',
    '....GrrG......',
    '....GGGG......',
    '......r.......', // 25
    '......r.......',
    '......r.......',
    '......r.......',
    '......r.......',
    '......r.......', // 30
    '......r.......',
    '.......r......',
    '.......r......',
    '.......r......',
    '.......r......', // 35
    '.......r......',
    '.......r......',
    '........r.....',
    '........r.....',
    '........r.....', // 40
    '........r.....',
    '........r.....',
    '........r.....',
    '........r.....',
    '........r.....', // 45
  ],
});

/** The heartbeat monitor: the line starts. */
export const MONITOR_1 = defineSprite({
  name: 'prop.hospital.monitor.1',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkrkrkkkkwk', // 5
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkrrrkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkrkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk', // 10
    'kwkllllllllkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk', // 15
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 20
    'kwwlllwwrrrwwyyywwwwwwgggggggggggwwk',
    'kwwlllwwrrrwwyyywwwwwwgggggggggggwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** The beat going up. */
export const MONITOR_2 = defineSprite({
  name: 'prop.hospital.monitor.2',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkklkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkklkkkkkkkkrkrkkkkwk', // 5
    'kwkkkkkkkkkkkkkkkklkkkkkkkkrrrkkkkwk',
    'kwkkkkkkkkkkkkkkkklkkkkkkkkkrkkkkkwk',
    'kwkkkkkkkkkkkkkkkklkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkllkkklkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkllllkklkkkkkkkkkkkkkkkwk', // 10
    'kwkllllllllllkkllllkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkllkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk', // 15
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 20
    'kwwlllwwrrrwwyyywwwwwwgggggggggggwwk',
    'kwwlllwwrrrwwyyywwwwwwgggggggggggwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** The whole beat, the heart swelling. */
export const MONITOR_3 = defineSprite({
  name: 'prop.hospital.monitor.3',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkllkkkkkkrrkrrkkkwk',
    'kwkkkkkkkkkkkkkkkkllkkkkkkrrrrrkkkwk', // 5
    'kwkkkkkkkkkkkkkkkkllkkkkkkkrrrkkkkwk',
    'kwkkkkkkkkkkkkkkkkllkkkkkkkkrkkkkkwk',
    'kwkkkkkkkkkkkkkkkkllkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkllkkkllkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkllllkkllkkkkkkkkkkkkkkwk', // 10
    'kwkllllllllllkkllllllllllllkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkllllkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkllkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkllkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkllkkkkkkkkkkkkkwk', // 15
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 20
    'kwwlllwwrrrwwyyywwwwwwgggggggggggwwk',
    'kwwlllwwrrrwwyyywwwwwwgggggggggggwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** The line running on. */
export const MONITOR_4 = defineSprite({
  name: 'prop.hospital.monitor.4',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkllkkkkkkrrkrrkkkwk',
    'kwkkkkkkkkkkkkkkkkllkkkkkkrrrrrkkkwk', // 5
    'kwkkkkkkkkkkkkkkkkllkkkkkkkrrrkkkkwk',
    'kwkkkkkkkkkkkkkkkkllkkkkkkkkrkkkkkwk',
    'kwkkkkkkkkkkkkkkkkllkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkllkkkllkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkllllkkllkkkkkkkkkkkkkkwk', // 10
    'kwkllllllllllkkllllllllllllllllllkwk',
    'kwkkkkkkkkkkkkkkkllllkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkllkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkllkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkllkkkkkkkkkkkkkwk', // 15
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 20
    'kwwlllwwrrrwwyyywwwwwwgggggggggggwwk',
    'kwwlllwwrrrwwyyywwwwwwgggggggggggwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** Its stand on little wheels. */
export const MONITOR_STAND = defineSprite({
  name: 'prop.hospital.monitor.stand',
  origin: [0, 0],
  rows: [
    '.........wgg.........', // 0
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........', // 5
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........', // 10
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........', // 15
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........', // 20
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........', // 25
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........',
    '.........wgg.........', // 30
    'GGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGG',
    '..kk.............kk..',
    '..kk.............kk..', // 35
  ],
});

/** The monitor’s wire: out of its left side, hanging down, then behind the headboard and the pet. Origin: where it leaves the monitor. */
export const MONITOR_WIRE = defineSprite({
  name: 'prop.hospital.wire',
  origin: [26, 0],
  rows: [
    '........................uuu', // 0
    '.......................u...',
    '.......................u...',
    '.......................u...',
    '.......................u...',
    '.......................u...', // 5
    '.......................u...',
    '.......................u...',
    '.......................u...',
    '.......................u...',
    '.......................u...', // 10
    '.......................u...',
    '......................u....',
    '......................u....',
    '.....................u.....',
    '.....................u.....', // 15
    'u...................u......',
    '.uu...............uu.......',
    '...uuu..........uu.........',
    '......uuuuuuuuuu...........',
    '...........................', // 20
    '...........................',
  ],
});

/** The nurse: a ravioli with a red cross on its cap and its white coat, writing on a clipboard. */
export const NURSE_1 = defineSprite({
  name: 'prop.hospital.nurse.1',
  origin: [0, 0],
  rows: [
    '....kkkkkkkkkk....................', // 0
    '....kwwwrrwwwk....................',
    '....kwwrrrrwwk....................',
    '....kwwwrrwwwk....................',
    '.kkkkkkkkkkkkkkkk.................',
    '.keekeekeekeekeek.................', // 5
    '.keweeeeeeeeeeeek.................',
    'kewweeeeeeeeeeeeek................',
    'keweeeeeeeeeeeeeek................',
    '.keeeekeeeekeeeek.................',
    'keeeeekeeeekeeeeek................', // 10
    'keeppeeeeeeeeppeek................',
    '.keeeeekeekeeeeek.....ggggg.......',
    'keeeeeeekkeeeeeeek.kkkgggggkku....',
    'kkkkkkkkkkkkkkkkkk.knnnnnnnnuk....',
    'kccwwwwwwwwwwwwcck.knwwwwwwunk....', // 15
    'kccwwwwrrwwwwwwcck.knwwwwwuwnk....',
    'kccwwwrrrrwwwwwcck.knwGGGuGwnk....',
    'kccwwwwrrwwwwwwckkkkkwwwwkwwnk....',
    'kcccwwwwwwwwwwcckccckwGGGGwwnk....',
    'kkkkkkkkkkkkkkkkkccckwwwwwwwnk....', // 20
    '.....k......k...kkkkkwGGGGGwnk....',
    '..kkkk......kkkk...knwwwwwwwnk....',
    '.kwwwwk....kwwwwk..knwwwwwwwnk....',
    '..kkkk......kkkk...knnnnnnnnnk....',
    '...................kkkkkkkkkkk....', // 25
  ],
});

/** Writing further down. */
export const NURSE_2 = defineSprite({
  name: 'prop.hospital.nurse.2',
  origin: [0, 0],
  rows: [
    '....kkkkkkkkkk....................', // 0
    '....kwwwrrwwwk....................',
    '....kwwrrrrwwk....................',
    '....kwwwrrwwwk....................',
    '.kkkkkkkkkkkkkkkk.................',
    '.keekeekeekeekeek.................', // 5
    '.keweeeeeeeeeeeek.................',
    'kewweeeeeeeeeeeeek................',
    'keweeeeeeeeeeeeeek................',
    '.keeeekeeeekeeeek.................',
    'keeeeekeeeekeeeeek................', // 10
    'keeppeeeeeeeeppeek................',
    '.keeeeekeekeeeeek.....ggggg.......',
    'keeeeeeekkeeeeeeek.kkkgggggkkk....',
    'kkkkkkkkkkkkkkkkkk.knnnnnnnnnk....',
    'kccwwwwwwwwwwwwcck.knwwwwwwwnku...', // 15
    'kccwwwwrrwwwwwwcck.knwwwwwwwnu....',
    'kccwwwrrrrwwwwwcck.knwGGGGGwuk....',
    'kccwwwwrrwwwwwwckkkkkwwwwwwunk....',
    'kcccwwwwwwwwwwcckccckwGGGGuwnk....',
    'kkkkkkkkkkkkkkkkkccckwwwwwkwnk....', // 20
    '.....k......k...kkkkkwGGGGGwnk....',
    '..kkkk......kkkk...knwwwwwwwnk....',
    '.kwwwwk....kwwwwk..knwwwwwwwnk....',
    '..kkkk......kkkk...knnnnnnnnnk....',
    '...................kkkkkkkkkkk....', // 25
  ],
});

/** And further down. */
export const NURSE_3 = defineSprite({
  name: 'prop.hospital.nurse.3',
  origin: [0, 0],
  rows: [
    '....kkkkkkkkkk....................', // 0
    '....kwwwrrwwwk....................',
    '....kwwrrrrwwk....................',
    '....kwwwrrwwwk....................',
    '.kkkkkkkkkkkkkkkk.................',
    '.keekeekeekeekeek.................', // 5
    '.keweeeeeeeeeeeek.................',
    'kewweeeeeeeeeeeeek................',
    'keweeeeeeeeeeeeeek................',
    '.keeeekeeeekeeeek.................',
    'keeeeekeeeekeeeeek................', // 10
    'keeppeeeeeeeeppeek................',
    '.keeeeekeekeeeeek.....ggggg.......',
    'keeeeeeekkeeeeeeek.kkkgggggkkk....',
    'kkkkkkkkkkkkkkkkkk.knnnnnnnnnk....',
    'kccwwwwwwwwwwwwcck.knwwwwwwwnk....', // 15
    'kccwwwwrrwwwwwwcck.knwwwwwwwnk....',
    'kccwwwrrrrwwwwwcck.knwGGGGGwnk.u..',
    'kccwwwwrrwwwwwwckkkkkwwwwwwwnku...',
    'kcccwwwwwwwwwwcckccckwGGGGwwnu....',
    'kkkkkkkkkkkkkkkkkccckwwwwwwwuk....', // 20
    '.....k......k...kkkkkwGGGGGunk....',
    '..kkkk......kkkk...knwwwwwwknk....',
    '.kwwwwk....kwwwwk..knwwwwwwwnk....',
    '..kkkk......kkkk...knnnnnnnnnk....',
    '...................kkkkkkkkkkk....', // 25
  ],
});

/** Blinking. */
export const NURSE_BLINK = defineSprite({
  name: 'prop.hospital.nurse.blink',
  origin: [0, 0],
  rows: [
    '....kkkkkkkkkk....................', // 0
    '....kwwwrrwwwk....................',
    '....kwwrrrrwwk....................',
    '....kwwwrrwwwk....................',
    '.kkkkkkkkkkkkkkkk.................',
    '.keekeekeekeekeek.................', // 5
    '.keweeeeeeeeeeeek.................',
    'kewweeeeeeeeeeeeek................',
    'keweeeeeeeeeeeeeek................',
    '.keeeeeeeeeeeeeek.................',
    'keeekkeeeekkeeeeek................', // 10
    'keeppeeeeeeeeppeek................',
    '.keeeeekeekeeeeek.....ggggg.......',
    'keeeeeeekkeeeeeeek.kkkgggggkkk....',
    'kkkkkkkkkkkkkkkkkk.knnnnnnnnnk....',
    'kccwwwwwwwwwwwwcck.knwwwwwwwnku...', // 15
    'kccwwwwrrwwwwwwcck.knwwwwwwwnu....',
    'kccwwwrrrrwwwwwcck.knwGGGGGwuk....',
    'kccwwwwrrwwwwwwckkkkkwwwwwwunk....',
    'kcccwwwwwwwwwwcckccckwGGGGuwnk....',
    'kkkkkkkkkkkkkkkkkccckwwwwwkwnk....', // 20
    '.....k......k...kkkkkwGGGGGwnk....',
    '..kkkk......kkkk...knwwwwwwwnk....',
    '.kwwwwk....kwwwwk..knwwwwwwwnk....',
    '..kkkk......kkkk...knnnnnnnnnk....',
    '...................kkkkkkkkkkk....', // 25
  ],
});

export const HOSPITAL_SPRITES = [
  HOSPITAL_BED,
  HOSPITAL_BLANKET,
  HOSPITAL_BLANKET_UP,
  DRIP_POLE,
  DRIP_FOOT,
  DRIP_1,
  DRIP_2,
  MONITOR_1,
  MONITOR_2,
  MONITOR_3,
  MONITOR_4,
  MONITOR_STAND,
  MONITOR_WIRE,
  NURSE_1,
  NURSE_2,
  NURSE_3,
  NURSE_BLINK,
];

// ---------- the pose ----------

/** Lying like in bed (sleep.ts): the same place on the mattress, the same sulk lines. */
const LYING: Point = [-9, -27];
const SULK_LINES: Point = [10, -11];
/** Where the still things stand, from the ground point. */
const at = (sprite: Sprite, x: number, y: number, layer: PropPart['layer'] = 'propBack'): PropPart => ({
  layer,
  id: sprite.name,
  anchor: 'ground',
  offset: [x, y],
});
const MONITORS = [MONITOR_1, MONITOR_2, MONITOR_3, MONITOR_4] as const;
const NURSES = [NURSE_1, NURSE_2, NURSE_3] as const;
const DRIPS = [DRIP_1, DRIP_2] as const;

const inTheWard = (i: number): PoseFrame => {
  const breathIn = i % 4 >= 2;
  return {
    body: [{ id: TRUNK.name }],
    turn: 'cw',
    offset: LYING,
    sulkLines: SULK_LINES,
    hides: ['cane'],
    eyes: i === 6 || i === 13 ? 'closed' : 'open',
    props: [
      at(DRIP_FOOT, -31, -28),
      at(DRIP_POLE, -31, -71),
      at(MONITOR_STAND, 45, -36),
      at(MONITORS[i % 4]!, 38, -61),
      at(MONITOR_WIRE, 38, -45),
      at(DRIPS[i % 2]!, -17, -70),
      at(HOSPITAL_BED, 0, 0),
      at(breathIn ? HOSPITAL_BLANKET_UP : HOSPITAL_BLANKET, 0, -12, 'propFront'),
      at(i === 9 ? NURSE_BLINK : NURSES[i % 3]!, -72, -25),
    ],
  };
};

/** 16 frames (8 s): a heartbeat every 2 s, a breath every 2 s, two blinks, the nurse writing. */
export const HOSPITAL_POSE: Animation = {
  name: 'pose.hospital',
  frames: Array.from({ length: 16 }, (_, i) => inTheWard(i)),
};

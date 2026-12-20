import type { Animation, PoseFrame, PropPart } from '../animation';
import type { ScreenLightName } from '../constants';
import type { Scenery } from '../scenery';
import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';
import { ARMS_HOLD, ARMS_RAISE } from './food';
import { LEGS, TRUNK } from './gnocchi';

// Cinema (spec 5.9, agreed with the user): the pet alone in a dark room, three rows of empty red seats, the
// screen in front of it (we are the screen). Its light changes with the film (`SCREEN_LIGHTS`):
// action, then the sad part, then the funny one; it eats popcorn, then drinks a soda.
// - The scenery `cinema` stands still: the wall, the seats, each row darker than the one before it, and
//   the floor. Its lit edges are a second picture of the same size, drawn in the light's colors.
// - The popcorn box and the soda are body props under the arms, below the mouth.
// Nothing covers the eyes or the mouth. The cane is put aside.
//
// Keys: k outline, R/d red and its shadow, D the darkest red, x the dark wall, N wood, r/w the box's
// stripes, w/y popcorn, c/u the soda.

/** The wall, three rows of seats and the floor. */
export const CINEMA_ROOM = defineSprite({
  name: 'scenery.cinema.room',
  origin: [0, 0],
  rows: [
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx', // 0
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx', // 5
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx', // 10
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx', // 15
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx', // 20
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx', // 25
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx', // 30
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'xxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxxxxxxxxxkxxxxxxxx',
    'kkkkkkkkxxxxxxxxxxxxxxxkkkkkkkkkkxxxxxxkxxxxxxxxxkkkkkkkkkkxxxxxxxxxxxxkxxxkkkkkkkkkkxxkxxxxxxxxxxxxxkkkkkkkkkkxxxxxxxxkxxxxxxxkkkkkkkkkkxxxxxxxxxxxxxxkxkkkkkkk',
    'DDDDDDDkkxxxxxxxxxxxxkkDDDDDDDDDDkkxxxxkxxxxxxxkkDDDDDDDDDDkkxxxxxxxxxxkxkkDDDDDDDDDDkkkxxxxxxxxxxxkkDDDDDDDDDDkkxxxxxxkxxxxxkkDDDDDDDDDDkkxxxxxxxxxxxxkkDDDDDDD', // 35
    'DDDDDDDDkkxxxxxxxxxxkkDDDDDDDDDDDDkkxxxkxxxxxxkkDDDDDDDDDDDDkkxxxxxxxxxkkkDDDDDDDDDDDDkkxxxxxxxxxxkkDDDDDDDDDDDDkkxxxxxkxxxxkkDDDDDDDDDDDDkkxxxxxxxxxxkkDDDDDDDD',
    'DDDDDDDDDkkxxxxxxxxkkDDDDDDDDDDDDDDkkxxkxxxxxkkDDDDDDDDDDDDDDkkxxxxxxxxkkDDDDDDDDDDDDDDkkxxxxxxxxkkDDDDDDDDDDDDDDkkxxxxkxxxkkDDDDDDDDDDDDDDkkxxxxxxxxkkDDDDDDDDD',
    'DDDDDDDDDDkxxxxxxxxkDDDDDDDDDDDDDDDDkxxkxxxxxkDDDDDDDDDDDDDDDDkxxxxxxxxkDDDDDDDDDDDDDDDDkxxxxxxxxkDDDDDDDDDDDDDDDDkxxxxkxxxkDDDDDDDDDDDDDDDDkxxxxxxxxkDDDDDDDDDD',
    'DDDDDDDDDkkkkkkkkkkkkDDDDDDDDDDDDDDkkkkkkkkkkkkDDDDDDDDDDDDDDkkkkkkkkkkkkDDDDDDDDDDDDDDkkkkkkkkkkkkDDDDDDDDDDDDDDkkkkkkkkkkkkDDDDDDDDDDDDDDkkkkkkkkkkkkDDDDDDDDD',
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD', // 40
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD',
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD',
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD',
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD',
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD', // 45
    'kkkkkkkkkkxxxxkkxxxxkkkkkkkkkkkkkkkkxxxxkkxxxxkkkkkkkkkkkkkkkkxxxxkkxxxxkkkkkkkkkkkkkkkkxxxxkkxxxxkkkkkkkkkkkkkkkkxxxxkkxxxxkkkkkkkkkkkkkkkkxxxxkkxxxxkkkkkkkkkk',
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD',
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD',
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD',
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD', // 50
    'DDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDDDDDDDkxxxxkkxxxxkDDDDDDDDD',
    'kkkkDDDDDkxxxxkkxxxxkkkkkkkkkkkkkkkkkkxxkkxxxxkDDDDDDDkkkkkkkkkkkkkkkkkkkDDDDDDDDDDDDDDkkkkkkkkkkkkkkkkkkkDDDDDDDkxxxxkkxxkkkkkkkkkkkkkkkkkkxxxxkkxxxxkDDDDDkkkk',
    'ddddkkDDDkxxxxkkxxkkddddddddddddddddddkkkkxxxxkDDDDDkkddddddddddddddddddkkDDDDDDDDDDDDkkddddddddddddddddddkkDDDDDkxxxxkkkkddddddddddddddddddkkxxkkxxxxkDDDkkdddd',
    'dddddkkDDkxxxxkkxkkddddddddddddddddddddkkkxxxxkDDDDkkddddddddddddddddddddkkDDDDDDDDDDkkddddddddddddddddddddkkDDDDkxxxxkkkddddddddddddddddddddkkxkkxxxxkDDkkddddd',
    'ddddddkkkkxxxxkkkkddddddddddddddddddddddkkxxxxkkkkkkddddddddddddddddddddddkkkkkkkkkkkkddddddddddddddddddddddkkkkkkxxxxkkddddddddddddddddddddddkkkkxxxxkkkkdddddd', // 55
    'dddddddkxkxxxxkkkddddddddddddddddddddddddkxxxxkxxxkddddddddddddddddddddddddkxxxxxxxxkddddddddddddddddddddddddkxxxkxxxxkddddddddddddddddddddddddkkkxxxxkkkddddddd',
    'dddddddkxkkkkkkkkddddddddddddddddddddddddkkkkkkxxxkddddddddddddddddddddddddkxxxxxxxxkddddddddddddddddddddddddkxxxkkkkkkddddddddddddddddddddddddkkkkkkkkkkddddddd',
    'dddddddkxxxxxxxxkddddddddddddddddddddddddkxxxxxxxxkddddddddddddddddddddddddkxxxxxxxxkddddddddddddddddddddddddkxxxxxxxxkddddddddddddddddddddddddkxxxxxxxkkddddddd',
    'dddddddkxxxxxxxxkddddddddddddddddddddddddkxxxxxxxxkddddddddddddddddddddddddkxxxxxxxxkddddddddddddddddddddddddkxxxxxxxxkddddddddddddddddddddddddkxxxxxxxkkddddddd',
    'dddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkddddddd', // 60
    'dddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkddddddd',
    'dddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkddddddd',
    'dddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkddddddd',
    'dddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkdddddddddddDDdddddddddddkxxxxxxxxkddddddd',
    'ddddddkkkkkkkkkkkkddddddddddDDddddddddddkkkkkkkkkkkkddddddddddDDddddddddddkkkkkkkkkkkkddddddddddDDddddddddddkkkkkkkkkkkkddddddddddDDddddddddddkkkkkkkkkkkkdddddd', // 65
    'ddddddkxxxxkkxxxxkddddddddddDDddddddddddkxxxxkkxxxxkddddddddddDDddddddddddkxxxxkkxxxxkddddddddddDDddddddddddkxxxxkkxxxxkddddddddddDDddddddddddkxxxxkkxxxxkdddddd',
    'ddddddkxxxxkkxxxxkddddddddddDDddddddddddkxxxxkkxxxxkddddddddddDDddddddddddkxxxxkkxxxxkddddddddddDDddddddddddkxxxxkkxxxxkddddddddddDDddddddddddkxxxxkkxxxxkdddddd',
    'ddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkdddddd',
    'ddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkdddddd',
    'ddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkdddddd', // 70
    'ddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkdddddd',
    'kkkkkkkxxxxkkxxxxkkkkkkkkkkkkkkkkkkkkkkkkxxxxkkxxxxkkkkkkkkkkkkkkkkkkkkkkkkxxxxkkxxxxkkkkkkkkkkkkkkkkkkkkkkkkxxxxkkxxxxkkkkkkkkkkkkkkkkkkkkkkkkxxxxkkxxxxkkkkkkk',
    'ddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkdddddd',
    'ddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkdddddd',
    'ddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkdddddd', // 75
    'ddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkddddddddddddddddddddddkxxxxkkxxxxkdddddd',
    'kkkkkkkxxxxkkxxxxkddddkkkkkkkkkkkkkkkkkkkkkkkkkkkkxkddddddddddddddkkkkkkkkkkkkkkkkkkkkkkkkkkkkddddddddddddddkxkkkkkkkkkkkkkkkkkkkkkkkkkkkkddddkxxxxkkxxxxkkkkkkk',
    'RRRRRRkkxxxkkxxxxkddkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkddddddddddddkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkddddddddddddkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkddkxxxxkkxxxkkRRRRRR',
    'RRRRRRRkkxxkkxxxxkdkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkddddddddddkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkddddddddddkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkdkxxxxkkxxkkRRRRRRR',
    'RRRRRRRRkkxkkxxxxkkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkddddddddkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkddddddddkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkkxxxxkkxkkRRRRRRRR', // 80
    'RRRRRRRRRkxkkxxxxkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkkkkkkkkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkkkkkkkkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkxxxxkkxkRRRRRRRRR',
    'RRRRRRRRRkxkkxxxxkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkxxxxkkxkRRRRRRRRR',
    'RRRRRRRRRkkkkkkkkkkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkkkkkkkkkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR', // 85
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR', // 90
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR', // 95
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR', // 100
    'RRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRRkxxxxxxxxkRRRRRRRRR',
    'RRRRRRRRkkkkkkkkkkkkRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRkkkkkkkkkkkkRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRkkkkkkkkkkkkRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRkkkkkkkkkkkkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRddRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR', // 105
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'kkkkkkkkkNNNNkkNNNNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkNNNNkkNNNNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkNNNNkkNNNNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkNNNNkkNNNNkkkkkkkkk',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR', // 110
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR', // 115
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'RRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkNNNNkkNNNNkRRRRRRRR',
    'kkkkkkkkkNNNNkkNNNNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkNNNNkkNNNNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkNNNNkkNNNNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkNNNNkkNNNNkkkkkkkkk',
    'kkkkkkkkkNNNNkkNNNNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkNNNNkkNNNNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkNNNNkkNNNNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkNNNNkkNNNNkkkkkkkkk',
    'NNNNNNNNkkkkkkkkkkkkNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkkkkkkkkkkkkNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkkkkkkkkkkkkNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkkkkkkkkkkkkNNNNNNNN', // 120
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN', // 125
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN', // 130
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN', // 135
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN', // 140
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
  ],
});

/** The edges of the seats that face the screen: the front row (w), the second (g), the last (G). */
export const CINEMA_LIT = defineSprite({
  name: 'scenery.cinema.lit',
  origin: [0, 0],
  rows: [
    '................................................................................................................................................................', // 0
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 5
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 10
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 15
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 20
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 25
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 30
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    'GGGGGGG................GGGGGGGGGG................GGGGGGGGGG................GGGGGGGGGG................GGGGGGGGGG................GGGGGGGGGG................GGGGGGG', // 35
    '......GG..............GG........GG..............GG........GG..............GG........GG..............GG........GG..............GG........GG..............GG......',
    '........G............G............G............G............G............G............G............G............G............G............G............G........',
    '.........G..........G..............G..........G..............G..........G..............G..........G..............G..........G..............G..........G.........',
    '................................................................................................................................................................',
    '..........GGGG..GGGG................GGGG..GGGG................GGGG..GGGG................GGGG..GGGG................GGGG..GGGG................GGGG..GGGG..........', // 40
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 45
    '................................................................................................................................................................',
    'GGGGGGGG..............GGGGGGGGGGGG..............GGGGGGGGGGGG..............GGGGGGGGGGGG..............GGGGGGGGGGGG..............GGGGGGGGGGGG..............GGGGGGGG',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 50
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    'gggg................gggggggggggggggggg................gggggggggggggggggg................gggggggggggggggggg................gggggggggggggggggg................gggg',
    '...gg..............gg................gg..............gg................gg..............gg................gg..............gg................gg..............gg...',
    '.....g............g....................g............g....................g............g....................g............g....................g............g.....', // 55
    '......g..........g......................g..........g......................g..........g......................g..........g......................g..........g......',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 60
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 65
    '.......gggg..gggg........................gggg..gggg........................gggg..gggg........................gggg..gggg........................gggg..gggg.......',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 70
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    'ggggg..............gggggggggggggggggggg..............gggggggggggggggggggg..............gggggggggggggggggggg..............gggggggggggggggggggg..............ggggg',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 75
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    'wwwwww................wwwwwwwwwwwwwwwwwwwwwwwwwwww................wwwwwwwwwwwwwwwwwwwwwwwwwwww................wwwwwwwwwwwwwwwwwwwwwwwwwwww................wwwwww',
    '.....ww..............ww..........................ww..............ww..........................ww..............ww..........................ww..............ww.....',
    '.......w............w..............................w............w..............................w............w..............................w............w.......', // 80
    '........w..........w................................w..........w................................w..........w................................w..........w........',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 85
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 90
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 95
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 100
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '.........wwww..wwww..................................wwww..wwww..................................wwww..wwww..................................wwww..wwww.........',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 105
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    'wwwwwww..............wwwwwwwwwwwwwwwwwwwwwwwwwwwwww..............wwwwwwwwwwwwwwwwwwwwwwwwwwwwww..............wwwwwwwwwwwwwwwwwwwwwwwwwwwwww..............wwwwwww', // 110
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 115
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 120
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 125
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 130
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 135
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................', // 140
    '................................................................................................................................................................',
    '................................................................................................................................................................',
    '................................................................................................................................................................',
  ],
});

/** A theater box of popcorn, full. */
export const POPCORN = defineSprite({
  name: 'prop.cinema.popcorn',
  origin: [0, 0],
  rows: [
    '...kkk.kkk....', // 0
    '.kkwwwkwywkk..',
    'kwwywwwwwwywk.',
    'kywwwywwywwwk.',
    'kkkkkkkkkkkkk.',
    'krrwwrrwwrrwk.', // 5
    'krrwwrrwwrrwk.',
    '.krwwrrwwrrk..',
    '.krwwrrwwrrk..',
    '.krwwrrwwrrk..',
    '.krwwrrwwrrk..', // 10
    '..kwwrrwwrk...',
    '..kkkkkkkkk...',
  ],
});

/** The same, half eaten. */
export const POPCORN_LOW = defineSprite({
  name: 'prop.cinema.popcorn.low',
  origin: [0, 0],
  rows: [
    '..............', // 0
    '...kkkkkkk....',
    '.kkwywwywwkk..',
    'kwwwwywwwwywk.',
    'kkkkkkkkkkkkk.',
    'krrwwrrwwrrwk.', // 5
    'krrwwrrwwrrwk.',
    '.krwwrrwwrrk..',
    '.krwwrrwwrrk..',
    '.krwwrrwwrrk..',
    '.krwwrrwwrrk..', // 10
    '..kwwrrwwrk...',
    '..kkkkkkkkk...',
  ],
});

/** A soda with a red straw. */
export const SODA = defineSprite({
  name: 'prop.cinema.soda',
  origin: [0, 0],
  rows: [
    '....rr.', // 0
    '....r..',
    '...kr..',
    'kkkkkkk',
    'kwwwwwk',
    '.kkkkk.', // 5
    '.kcwck.',
    '.kcuck.',
    '.kcuck.',
    '.kccck.',
    '..kkk..', // 10
  ],
});

/** A tear, under an eye. */
export const TEAR = defineSprite({
  name: 'prop.cinema.tear',
  origin: [0, 0],
  rows: [
    'c', // 0
    'c',
  ],
});

export const CINEMA_SPRITES = [
  CINEMA_ROOM,
  CINEMA_LIT,
  POPCORN,
  POPCORN_LOW,
  SODA,
  TEAR,
];

/** The seats (the pet's is in the middle of the front row) and their lit edges. */
export const CINEMA: Scenery = {
  name: 'cinema',
  layers: [{ depth: 'back', items: [{ id: CINEMA_ROOM.name, x: 0, y: 0 }] }],
  lit: CINEMA_LIT.name,
};

// ---------- the pose ----------

/** Seated, 9 px up from the usual spot. */
const SEAT_Y = -9;
/** Where a held thing goes, from the pet's origin (its top-left corner). */
const IN_HANDS = { popcorn: [-6, -10], soda: [-4, -11], sodaUp: [-4, -12] } as const;

type Held = { sprite: Sprite; at: keyof typeof IN_HANDS };
const seated = (light: ScreenLightName, held: Held, arms: Sprite, rest: Partial<PoseFrame> = {}): PoseFrame => ({
  body: [
    { id: LEGS.name },
    { id: TRUNK.name },
    { id: held.sprite.name, offset: IN_HANDS[held.at], prop: true },
    { id: arms.name },
  ],
  eyes: 'open',
  offset: [0, SEAT_Y],
  hides: ['cane'],
  light,
  ...rest,
});
const FULL: Held = { sprite: POPCORN, at: 'popcorn' };
const LOW: Held = { sprite: POPCORN_LOW, at: 'popcorn' };
/** A handful of popcorn. */
const bite = (light: ScreenLightName): PoseFrame => seated(light, FULL, ARMS_RAISE, { mouth: 'open' });

/** 8 frames (4 s): an action film, popcorn. */
const ACTION: readonly PoseFrame[] = [
  seated('cold', FULL, ARMS_HOLD),
  seated('cold', FULL, ARMS_HOLD),
  bite('white'),
  seated('white', FULL, ARMS_HOLD),
  seated('cold', FULL, ARMS_HOLD),
  seated('cold', FULL, ARMS_HOLD, { eyes: 'closed' }),
  bite('white'),
  seated('white', FULL, ARMS_HOLD),
];

/** The sad eyebrows, whatever the pet's own mood. */
const EYEBROWS: PropPart = { layer: 'front', id: 'status.sulk.brows', anchor: 'headTop' };
const tear = (y: number): PropPart => ({ layer: 'front', id: TEAR.name, anchor: 'eyes', offset: [-5, y] });
const moved = (eyes: PoseFrame['eyes'], ...tears: PropPart[]): PoseFrame =>
  seated('blue', LOW, ARMS_HOLD, { eyes, props: [EYEBROWS, ...tears] });
/** 7 frames (3.5 s): the sad part, the eyes drooping, a tear rolling down. */
const SAD: readonly PoseFrame[] = [
  moved('open'),
  moved('open'),
  moved('closed'),
  moved('closed', tear(3)),
  moved('open', tear(4)),
  moved('open'),
  moved('closed'),
];

/** 5 frames (2.5 s): the funny part, laughing with the eyes screwed shut. */
const FUNNY: readonly PoseFrame[] = [0, 1, 0, 1, 0].map((up) =>
  seated('warm', LOW, ARMS_HOLD, {
    eyes: 'squint',
    mouth: 'open',
    offset: [0, SEAT_Y - up],
    hides: ['cane', 'darkCircles'],
  }),
);

/** 4 frames (2 s): a sip of soda. */
const SIP: readonly PoseFrame[] = [
  seated('cold', { sprite: SODA, at: 'soda' }, ARMS_HOLD),
  seated('cold', { sprite: SODA, at: 'sodaUp' }, ARMS_RAISE),
  seated('white', { sprite: SODA, at: 'sodaUp' }, ARMS_RAISE, { eyes: 'closed' }),
  seated('white', { sprite: SODA, at: 'soda' }, ARMS_HOLD),
];

/** 24 frames (12 s): popcorn during the film, then the soda. */
export const CINEMA_POSE: Animation = {
  name: 'pose.cinema',
  scenery: CINEMA.name,
  frames: [...ACTION, ...SAD, ...FUNNY, ...SIP],
};

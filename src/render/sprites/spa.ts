import type { Animation, PoseFrame, PropPart } from '../animation';
import { PET_SCREEN_ORIGIN } from '../constants';
import type { Scenery, SceneryItem } from '../scenery';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { TOWEL } from './bathing';
import { LEGS, TRUNK } from './gnocchi';
import { ARMS_SIT } from './healing';

// Spa (spec 5.9, agreed with the user): three places in turn, 4.5 s each, the pet's eyes closed all along.
// - Sauna: on a bench, a towel on its lap, beside a stove with hot stones that puffs steam.
// - Hot spring: in a steaming pool ringed with rocks, outdoors, in the snow.
// - Hot stones: lying on a massage table under a sheet, warm stones on its back, a ravioli masseur
//   (never a gnocchi) pressing beside them.
// Each place is a scenery that stands still. What moves (steam, fire, snow, the masseur's arm) is props on
// the ground: nothing but the pet moves in the head shake. Nothing covers the eyes or the mouth.
// The cane is put aside, and the béret and the headband under the bath's towel.
//
// Keys: k outline, w/c white and light blue (snow, steam, towels, water), u blue, n/N/e wood,
// g/G stone and iron, r/o/y fire, l/L green, p pink.

/** Wooden planks, wall and floor. */
export const SAUNA_WALL = defineSprite({
  name: 'scenery.sauna.wall',
  origin: [0, 0],
  rows: [
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 0
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN', // 5
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn', // 10
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn', // 15
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn', // 20
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn', // 25
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 30
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 35
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 40
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 45
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 50
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn', // 55
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn', // 60
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN', // 65
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn', // 70
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn', // 75
    'nnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnn',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 80
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 85
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 90
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 95
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn', // 100
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn', // 105
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnNnnnn', // 110
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN', // 115
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN', // 120
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN', // 125
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN', // 130
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN', // 135
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN', // 140
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
    'NNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNNNNNNNNNNNNkNNNNNNNNN',
  ],
});

/** A bench of light wood. */
export const SAUNA_BENCH = defineSprite({
  name: 'scenery.sauna.bench',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeek',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeek',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeek',
    'knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 5
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....', // 10
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....', // 15
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....', // 20
    '.....keenk....................keenk...................keenk.....',
    '.....keenk....................keenk...................keenk.....',
    '.....kkkkk....................kkkkk...................kkkkk.....',
  ],
});

/** A bucket of water and its ladle. */
export const SAUNA_BUCKET = defineSprite({
  name: 'scenery.sauna.bucket',
  origin: [0, 0],
  rows: [
    '..kk.........', // 0
    '..knk........',
    '...knk.......',
    '....knk......',
    'kkkkkknkkkkk.',
    'kccccccccccck', // 5
    'kneneneneneek',
    '.kGGGGGGGGGk.',
    '.kneneneneek.',
    '.kGGGGGGGGGk.',
    '..kneneneek..', // 10
    '..kkkkkkkkk..',
  ],
});

/** An iron stove under a pile of hot stones. */
export const STOVE_1 = defineSprite({
  name: 'prop.spa.stove.1',
  origin: [0, 0],
  rows: [
    '..............................', // 0
    '..............................',
    '..............................',
    '............kkk...............',
    '..........kkggGkk..kkk........',
    '.....kkk..kGGGGGkkkggGkk......', // 5
    '...kkggGkkGGGGGGGkGGGGGk......',
    '...kGGGGGkkGGGGGkGGGGGGGkkk...',
    '..kGGGGGGkkkGGGkkkkGGGkkggGkk.',
    '...kGGGkkggGkkkkggGkkGkGGGGGk.',
    '...kkGGkGGGGGkkGGGGGkkGGGGGGGk', // 10
    '.....kkGGGGGGkGGGGGGGkkGGGGGk.',
    '.......kGGGGGkkGGGGGk.kkGGGkk.',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '.kggggggggggggggggggggggggggk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.', // 15
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGkkkkkkkkkkkkkkkkGGGGGk.', // 20
    '.kGGGGGkkkkkkkkkkkkkkkkGGGGGk.',
    '.kGGGGGkkkkkkokkokkkkkkGGGGGk.',
    '.kGGGGGkkkoookooyokkkkkGGGGGk.',
    '.kGGGGGkkkooyoyoookkkkkGGGGGk.',
    '.kGGGGGkkoyyoyyyoyookkkGGGGGk.', // 25
    '.kGGGGGkroyyyyyyyorrkkkGGGGGk.',
    '.kGGGGGkrooyyyyyoorrkkkGGGGGk.',
    '.kGGGGGkrrrrrrrrrrrrkkkGGGGGk.',
    '.kGGGGGkrrrrrrrrrrrrkkkGGGGGk.',
    '.kGGGGGkkkkkkkkkkkkkkkkGGGGGk.', // 30
    '.kGGGGGkkkkkkkkkkkkkkkkGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.', // 35
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '...kkkk................kkkk...',
    '...kkkk................kkkk...', // 40
    '...kkkk................kkkk...',
  ],
});

/** The same, the fire flickering. */
export const STOVE_2 = defineSprite({
  name: 'prop.spa.stove.2',
  origin: [0, 0],
  rows: [
    '..............................', // 0
    '..............................',
    '..............................',
    '............kkk...............',
    '..........kkggGkk..kkk........',
    '.....kkk..kGGGGGkkkggGkk......', // 5
    '...kkggGkkGGGGGGGkGGGGGk......',
    '...kGGGGGkkGGGGGkGGGGGGGkkk...',
    '..kGGGGGGkkkGGGkkkkGGGkkggGkk.',
    '...kGGGkkggGkkkkggGkkGkGGGGGk.',
    '...kkGGkGGGGGkkGGGGGkkGGGGGGGk', // 10
    '.....kkGGGGGGkGGGGGGGkkGGGGGk.',
    '.......kGGGGGkkGGGGGk.kkGGGkk.',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '.kggggggggggggggggggggggggggk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.', // 15
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGkkkkkkkkkkkkkkkkGGGGGk.', // 20
    '.kGGGGGkkkkkkkkkkkkkkkkGGGGGk.',
    '.kGGGGGkkkkkokkkkokkkkkGGGGGk.',
    '.kGGGGGkkkkoyokoookkkkkGGGGGk.',
    '.kGGGGGkkkoyoooyoyokkkkGGGGGk.',
    '.kGGGGGkkoyyyoyyyoyokkkGGGGGk.', // 25
    '.kGGGGGkroyyyyyyyorrkkkGGGGGk.',
    '.kGGGGGkrooyyyyyoorrkkkGGGGGk.',
    '.kGGGGGkrrrrrrrrrrrrkkkGGGGGk.',
    '.kGGGGGkrrrrrrrrrrrrkkkGGGGGk.',
    '.kGGGGGkkkkkkkkkkkkkkkkGGGGGk.', // 30
    '.kGGGGGkkkkkkkkkkkkkkkkGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.', // 35
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '...kkkk................kkkk...',
    '...kkkk................kkkk...', // 40
    '...kkkk................kkkk...',
  ],
});

/** A towel over the lap. */
export const LAP_TOWEL = defineSprite({
  name: 'prop.spa.lap',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kwwwwwwwwwwwgwwwwwwwwwwwwk',
    'kwwwwwwwwwwwgwwwwwwwwwwwwk',
    'kwwwwwwwwwwwgwwwwwwwwwwwwk',
    'kwwwwwwwwwwwgwwwwwwwwwwwwk',
    'kwwwwwwwwwwwgwwwwwwwwwwwwk', // 5
    'kwccccccccccgcccccccccccwk',
    'kwwwwwwwwwwwgwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** A puff of steam leaving the stones. */
export const PUFF_1 = defineSprite({
  name: 'prop.spa.puff.1',
  origin: [0, 0],
  rows: [
    '..............w...........', // 0
    '...........wwwwwww........',
    '..........wwwwwwwww.......',
    '....w.....wwwwwwwww.......',
    '..wwwww..wwwwwwwwwww......',
    '.wwwwwww..wwwwwwwww...w...', // 5
    'wwwwwwwww.wwwwwwwww.wwwww.',
    '.wwwwwww...wwwwwww.wwwwwww',
    '..wwwww.......w.....wwwww.',
    '....w.................w...',
  ],
});

/** It rises and grows. */
export const PUFF_2 = defineSprite({
  name: 'prop.spa.puff.2',
  origin: [0, 0],
  rows: [
    '.............wwwww..........', // 0
    '...........wwwwwwwww........',
    '...wwwww..wwwwwwwwwww.......',
    '.wwwwwwwwwwwwwwwwwwww.......',
    '.wwwwwwwwwwwwwwwwwwwwwwwww..',
    'wwwwwwwwwwwwwwwwwwwwwwwwwww.', // 5
    '.wwwwwwwwwwwwwwwwwwwwwwwwwww',
    '.wwwwwwwww.wwwwwwwwwwwwwwww.',
    '...wwwww.....wwwww...wwwww..',
  ],
});

/** Higher. */
export const PUFF_3 = defineSprite({
  name: 'prop.spa.puff.3',
  origin: [0, 0],
  rows: [
    '...............www............', // 0
    '.....www....wwwwwwwww.........',
    '..wwwwwwwwwwwwwwwwwwww........',
    '.wwwwwwwwwwwwwwwwwwwwwwwww....',
    '.wwwwwwwwwwwwwwwwwwwwwwwwwww..',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwww.', // 5
    '.wwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    '.wwwwwwwwwwwwwwwwwwwwwwwwwwww.',
    '..wwwwwwwwwwwwwwwwwwwwwwwwww..',
    '.....www....wwwwwwwww..www....',
    '...............www............', // 10
  ],
});

/** Last, about to go. */
export const PUFF_4 = defineSprite({
  name: 'prop.spa.puff.4',
  origin: [0, 0],
  rows: [
    '....wwwwwww..wwwwwwwww..........', // 0
    '..wwwwwwwwwwwwwwwwwwwww.........',
    '.wwwwwwwwwwwwwwwwwwwwwwwwwwww...',
    '.wwwwwwwwwwwwwwwwwwwwwwwwwwwwww.',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwww.',
    '.wwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 5
    '.wwwwwwwwwwwwwwwwwwwwwwwwwwwwww.',
    '..wwwwwwwwwwwwwwwwwwwwwwwwwwwww.',
    '....wwwwwwwwwwwwwwwwwwwwwwwww...',
    '............wwwwwwwwwww.........',
    '.............wwwwwwwww..........', // 10
  ],
});

/** A curl of steam. */
export const STEAM_1 = defineSprite({
  name: 'prop.spa.steam.1',
  origin: [0, 0],
  rows: [
    '....wc....', // 0
    '.....wc...',
    '.....wc...',
    '......wc..',
    '......wc..',
    '......wc..', // 5
    '..........',
    '..........',
    '.....wc...',
    '....wc....',
    '....wc....', // 10
    '...wc.....',
    '..wc......',
    '..wc......',
    '..........',
    '..........', // 15
    '..wc......',
    '...wc.....',
    '...wc.....',
    '....wc....',
    '.....wc...', // 20
    '.....wc...',
  ],
});

/** The same, next frame. */
export const STEAM_2 = defineSprite({
  name: 'prop.spa.steam.2',
  origin: [0, 0],
  rows: [
    '......wc..', // 0
    '......wc..',
    '......wc..',
    '.....wc...',
    '..........',
    '..........', // 5
    '....wc....',
    '...wc.....',
    '..wc......',
    '..wc......',
    '..wc......', // 10
    '..wc......',
    '..........',
    '..........',
    '...wc.....',
    '....wc....', // 15
    '.....wc...',
    '.....wc...',
    '......wc..',
    '......wc..',
    '..........', // 20
    '..........',
  ],
});

/** The same, next frame. */
export const STEAM_3 = defineSprite({
  name: 'prop.spa.steam.3',
  origin: [0, 0],
  rows: [
    '.....wc...', // 0
    '....wc....',
    '..........',
    '..........',
    '..wc......',
    '..wc......', // 5
    '..wc......',
    '..wc......',
    '..wc......',
    '...wc.....',
    '..........', // 10
    '..........',
    '.....wc...',
    '.....wc...',
    '......wc..',
    '......wc..', // 15
    '......wc..',
    '......wc..',
    '..........',
    '..........',
    '....wc....', // 20
    '....wc....',
  ],
});

/** The same, next frame. */
export const STEAM_4 = defineSprite({
  name: 'prop.spa.steam.4',
  origin: [0, 0],
  rows: [
    '..........', // 0
    '..........',
    '..wc......',
    '..wc......',
    '..wc......',
    '...wc.....', // 5
    '...wc.....',
    '....wc....',
    '..........',
    '..........',
    '......wc..', // 10
    '......wc..',
    '......wc..',
    '......wc..',
    '.....wc...',
    '.....wc...', // 15
    '..........',
    '..........',
    '...wc.....',
    '..wc......',
    '..wc......', // 20
    '..wc......',
  ],
});

/** A winter sky over snowy hills, and the snow on the ground. */
export const SPRING_SKY = defineSprite({
  name: 'scenery.hotSpring.sky',
  origin: [0, 0],
  rows: [
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 0
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 5
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 10
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 15
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 20
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 25
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 30
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 35
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 40
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'ccccccccccccccccccccccccccccccccccwccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccwwwwwwwwwwwwwwwwwwwwwwwcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 45
    'cccccccccccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'ccccccccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'ccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'ccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // 50
    'cccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccccccccccccccccccccccccccccccccccccccccccccccccccccwccccccccccccccccccccccccccccccccccccccccc',
    'cccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccccccccccccccccccccccccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccccccccccccccccccccc',
    'ccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccccccccccccccccccccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccccccccccccccc',
    'cwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccccccccccccccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccccccccccccc', // 55
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccccccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccccccc',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccc',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccc',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccc',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwc', // 60
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 65
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 70
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 75
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 80
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 85
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 90
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 95
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 100
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 105
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 110
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 115
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 120
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 125
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 130
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 135
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 140
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  ],
});

/** A bamboo fence capped with snow. */
export const SPRING_FENCE = defineSprite({
  name: 'scenery.hotSpring.fence',
  origin: [0, 0],
  rows: [
    'wwwwww............wwwwww............wwwwww............wwwwww............wwwwww............wwwwww............wwwwww............wwwwww............wwwwww..........', // 0
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'keeeekwwwwwwwwwwwwkeeeekwwwwwwwwwwwwkeeeekwwwwwwwwwwwwkeeeekwwwwwwwwwwwwkeeeekwwwwwwwwwwwwkeeeekwwwwwwwwwwwwkeeeekwwwwwwwwwwwwkeeeekwwwwwwwwwwwwkeeeekwwwwwwwwww',
    'keeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeeeekkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee', // 5
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN', // 10
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee', // 15
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN', // 20
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'keeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeeenkkeee',
    'kkkkkkkeeeekkeeeekkkkkkkkeeeekkeeeekkkkkkkkeeeekkeeeekkkkkkkkeeeekkeeeekkkkkkkkeeeekkeeeekkkkkkkkeeeekkeeeekkkkkkkkeeeekkeeeekkkkkkkkeeeekkeeeekkkkkkkkeeeekkeee',
    '......kkkkkkkkkkkk......kkkkkkkkkkkk......kkkkkkkkkkkk......kkkkkkkkkkkk......kkkkkkkkkkkk......kkkkkkkkkkkk......kkkkkkkkkkkk......kkkkkkkkkkkk......kkkkkkkkkk', // 25
  ],
});

/** The pool. */
export const SPRING_POOL = defineSprite({
  name: 'scenery.hotSpring.pool',
  origin: [0, 0],
  rows: [
    '................................................................................................................................', // 0
    '..................................................uuuuuuuuuuuuuuuuuuuuuuuuuuuu..................................................',
    '.......................................uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu.......................................',
    '.................................uuuuuuuuuuuccccccccccccccccccccccccccccccccccccccccuuuuuuuuuuu.................................',
    '............................uuuuuuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuuuuuu............................',
    '.......................uuuuuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuuuuu.......................', // 5
    '....................uuuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuuu....................',
    '.................uuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuu.................',
    '..............uuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccwwwwwwwwwwccccccccccuuuu..............',
    '...........uuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuu...........',
    '.........uuuucccccccwwwwwwwwcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuu.........', // 10
    '........uuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuu........',
    '......uuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuu......',
    '.....uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu.....',
    '....uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu....',
    '...uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu...', // 15
    '..uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu..',
    '..uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu..',
    '.uucccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccwwwwwwwwcccccccccccccccccuu.',
    '.uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu.',
    '.uucccccccccccccccccccccccccccccccccccccwwwwwwwwwccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu.', // 20
    '.uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu.',
    '..uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu..',
    '..uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu..',
    '...uucccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccwwwwwwwwwwwwcccccccccccccccccccccccccccccccccccccccccccccuu...',
    '....uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu....', // 25
    '.....uuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuu.....',
    '......uuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuu......',
    '........uuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuu........',
    '.........uuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuu.........',
    '...........uuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuu...........', // 30
    '..............uuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuu..............',
    '.................uuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuu.................',
    '....................uuuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuuu....................',
    '.......................uuuuuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuuuuu.......................',
    '............................uuuuuuuuccccccccccccccccccccccccccccccccccccccccccccccccccccccccuuuuuuuu............................', // 35
    '.................................uuuuuuuuuuuccccccccccccccccccccccccccccccccccccccccuuuuuuuuuuu.................................',
    '.......................................uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu.......................................',
    '..................................................uuuuuuuuuuuuuuuuuuuuuuuuuuuu..................................................',
    '................................................................................................................................',
  ],
});

/** The water in front of the pet, up to its cheeks. */
export const SPRING_WATER = defineSprite({
  name: 'scenery.hotSpring.water',
  origin: [0, 0],
  rows: [
    'ccccccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwcccccc', // 0
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'ccccccccccwwwwwwwwcccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc', // 5
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'ccccccccccccccccccccccccccccwwwwwwwwwccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc', // 10
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'ccccccccccccccccwwwwwwwwwwcccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc', // 15
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
    'cccccccccccccccccccccccccccccccccccccccccccccccc',
  ],
});

/** A rock under the snow. */
export const SPRING_ROCK_1 = defineSprite({
  name: 'scenery.hotSpring.rock.1',
  origin: [0, 0],
  rows: [
    '........kkkkkkkk........', // 0
    '.....kkkwwwwwwwwkkk.....',
    '...kkwwwwwwwwwwwwwwkk...',
    '..kwwwwwwwwwwwwwwwwwwk..',
    '.kwwwwwwwwwwwwwwwwwwwwk.',
    'kggggggggggggggggggggggk', // 5
    'kggggggggggggggggggggggk',
    'kggggggggggggggggggggggk',
    'kGGGGGGGGGGGGGGGGGGGGGGk',
    '.kGGGGGGGGGGGGGGGGGGGGk.',
    '..kGGGGGGGGGGGGGGGGGGk..', // 10
    '...kkGGGGGGGGGGGGGGkk...',
    '.....kkkGGGGGGGGkkk.....',
    '........kkkkkkkk........',
  ],
});

/** A small one. */
export const SPRING_ROCK_2 = defineSprite({
  name: 'scenery.hotSpring.rock.2',
  origin: [0, 0],
  rows: [
    '......kkkkkk......', // 0
    '...kkkwwwwwwkkk...',
    '..kwwwwwwwwwwwwk..',
    '.kwwwwwwwwwwwwwwk.',
    'kggggggggggggggggk',
    'kggggggggggggggggk', // 5
    'kGGGGGGGGGGGGGGGGk',
    'kGGGGGGGGGGGGGGGGk',
    '.kGGGGGGGGGGGGGGk.',
    '..kGGGGGGGGGGGGk..',
    '...kkkGGGGGGkkk...', // 10
    '......kkkkkk......',
  ],
});

/** A big one. */
export const SPRING_ROCK_3 = defineSprite({
  name: 'scenery.hotSpring.rock.3',
  origin: [0, 0],
  rows: [
    '..........kkkkkkkkkk..........', // 0
    '......kkkkwwwwwwwwwwkkkk......',
    '....kkwwwwwwwwwwwwwwwwwwkk....',
    '...kwwwwwwwwwwwwwwwwwwwwwwk...',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwk..',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwk.', // 5
    'kggggggggggggggggggggggggggggk',
    'kggggggggggggggggggggggggggggk',
    'kGGGGGGGGGGGGGGGGGGGGGGGGGGGGk',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '..kGGGGGGGGGGGGGGGGGGGGGGGGk..', // 10
    '...kGGGGGGGGGGGGGGGGGGGGGGk...',
    '....kkGGGGGGGGGGGGGGGGGGkk....',
    '......kkkkGGGGGGGGGGkkkk......',
    '..........kkkkkkkkkk..........',
  ],
});

/** Snowflakes, repeated across the sky. */
export const SNOW = defineSprite({
  name: 'prop.spa.snow',
  origin: [0, 0],
  rows: [
    '......................................................', // 0
    '......................................................',
    '......................................................',
    '....w.................................................',
    '......................................................',
    '........................................w.............', // 5
    '......................................................',
    '......................................................',
    '......................................................',
    '.....................w................................',
    '......................................................', // 10
    '......................................................',
    '......................................................',
    '......................................................',
    '......................................................',
    '......................................................', // 15
    '......................................................',
    '..................................................w...',
    '......................................................',
    '......................................................',
    '............w.........................................', // 20
    '......................................................',
    '......................................................',
    '......................................................',
    '..............................w.......................',
    '......................................................', // 25
    '......................................................',
    '......................................................',
    '......................................................',
    '......................................................',
    '......................................................', // 30
    '.............................................w........',
    '......................................................',
    '......................................................',
    '......................................................',
    '.......w..............................................', // 35
    '......................................................',
    '......................................................',
    '......................................................',
    '......................................................',
    '........................w.............................', // 40
    '......................................................',
    '......................................................',
    '......................................................',
    '.....................................w................',
    '......................................................', // 45
    '......................................................',
    '......................................................',
  ],
});

/** A light floor. */
export const MASSAGE_FLOOR = defineSprite({
  name: 'scenery.massage.floor',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 5
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 10
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 15
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 20
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 25
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
  ],
});

/** Pink flowers in a white pot. */
export const MASSAGE_PLANT = defineSprite({
  name: 'scenery.massage.plant',
  origin: [0, 0],
  rows: [
    '...ppppp..........', // 0
    '...ppypp..........',
    '...ppppp..........',
    '.....L....ppppp...',
    '.....L....ppypp...',
    '......L...ppppp...', // 5
    '......L.....L.....',
    '......Lppppp......',
    'ppppp.Lppypp......',
    'ppypp.Lppppp......',
    'ppppp..L..L..ppppp', // 10
    '..L....L..L..ppypp',
    '...L...L..L..ppppp',
    '....L..L..L....L..',
    '.....L.L.L...LL...',
    '.....L.L.L..L.....', // 15
    '......L.LL.L......',
    '.......LLLL.......',
    '...kkkkkkkkkk.....',
    '..kwwwwwwwwwgk....',
    '...kwwwwwwwgk.....', // 20
    '...kwwwwwwwgk.....',
    '...kwwwwwwwgk.....',
    '....kwwwwwgk......',
    '....kkkkkkkk......',
  ],
});

/** The massage table. */
export const MASSAGE_TABLE = defineSprite({
  name: 'prop.spa.table',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccck',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 5
    '..knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk..',
    '..knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk..',
    '..kNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNk..',
    '..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
    '......knnNk..........................................knnNk......', // 10
    '......knnNk..........................................knnNk......',
    '......knnNk..........................................knnNk......',
    '......knnNk..........................................knnNk......',
    '......knnNk..........................................knnNk......',
    '......knnNk..........................................knnNk......', // 15
    '......knnNk..........................................knnNk......',
    '......knnNkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkknnNk......',
    '......knnNkNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNknnNk......',
    '......knnNk..........................................knnNk......',
    '......knnNk..........................................knnNk......', // 20
    '......knnNk..........................................knnNk......',
    '......knnNk..........................................knnNk......',
    '......kkkkk..........................................kkkkk......',
  ],
});

/** A rolled towel at its end. */
export const MASSAGE_PILLOW = defineSprite({
  name: 'prop.spa.roll',
  origin: [0, 0],
  rows: [
    '.kkkkkk.', // 0
    'kwwwwwwk',
    'kwccwwgk',
    'kwwwwwgk',
    '.kkkkkk.',
  ],
});

/** A white sheet over the back, its edge folded at the neck (as the blanket in bed). */
export const SHEET = defineSprite({
  name: 'prop.spa.sheet',
  origin: [23, 26],
  rows: [
    '.......................k.', // 0
    '......................kkk',
    '.....................kkck',
    '.....................kkck',
    '................kkkkkwkck',
    '.............kkkcccccwkck', // 5
    '...........kkcccwwwwwwkck',
    '.........kkccwwwwwwwwwkck',
    '........kccwwwwwwwwwwwkck',
    '.......kcwwwwwwwwwwwwwkck',
    '......kcwwwwwwwwwwwwwwkck', // 10
    '.....kcwwwwwwwwwwwwwwwkck',
    '.....kwwwwwwwwwwwwwwwwkck',
    '....kwwwwwwwwwwwwwwwwwkck',
    '....kwwwwwwwwwwwwwwwwwkck',
    '...kwwwwwwwwwwwwwwwwwwkck', // 15
    '...kwwwwwwwwwwwwwwwwwwkck',
    '...kwwwwwwwwwwwwwwwwwwkck',
    '...kwwwwwwwwwwwwwwwwwwkck',
    '...kwwwwwwwwwwwwwwwwwwkck',
    'kkkwwwwwwwwwwwwwwwwwwwkck', // 20
    'kccwwwwwwwwwwwwwwwwwwwkck',
    'kwwwwwwwwwwwwwwwwwwwwwkck',
    'kwwwwwwwwwwwwwwwwwwwwwkck',
    'kwwwwwwwwwwwwwwwwwwwwwkck',
    'kccccccccccccccccccccckck', // 25
    'kkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** A warm stone. */
export const STONE_BIG = defineSprite({
  name: 'prop.spa.stone.big',
  origin: [0, 0],
  rows: [
    '..kkkkkkk..', // 0
    '.kGgggGGGk.',
    'kGGGGGGGGGk',
    'kGGGGGGGGGk',
    '.kGGGGGGGk.',
    '..kkkkkkk..', // 5
  ],
});

/** A smaller one. */
export const STONE = defineSprite({
  name: 'prop.spa.stone',
  origin: [0, 0],
  rows: [
    '.kkkkkkk.', // 0
    'kGGgggGGk',
    'kGGGGGGGk',
    'kGGGGGGGk',
    '.kkkkkkk.',
  ],
});

/** A candle. */
export const CANDLE_1 = defineSprite({
  name: 'prop.spa.candle.1',
  origin: [0, 0],
  rows: [
    '...o.', // 0
    '.oyo.',
    '..o..',
    '..k..',
    '.kkk.',
    'kwwgk', // 5
    'kwwgk',
    'kwwgk',
    '.kkk.',
  ],
});

/** The same, the flame flickering. */
export const CANDLE_2 = defineSprite({
  name: 'prop.spa.candle.2',
  origin: [0, 0],
  rows: [
    '..o..', // 0
    '.oyo.',
    '..o..',
    '..k..',
    '.kkk.',
    'kwwgk', // 5
    'kwwgk',
    'kwwgk',
    '.kkk.',
  ],
});

/** The masseur: a square ravioli with a white headband on black hair. */
export const MASSEUR_HEAD = defineSprite({
  name: 'prop.spa.masseur.head',
  origin: [0, 0],
  rows: [
    '......kkkkkk.............', // 0
    '....kkkwwwwkkkkk.........',
    '...kkkkkkkkkkkkkk........',
    '.kkkkkkkkkkkkkkkkkkkkkk..',
    'kkekkkekkkekkkekkkekkkek.',
    'kkeeeeeeeeeeeeeeeeeeeekk.', // 5
    'keeeeeeeeeeeeeeeeeeeeeek.',
    'kkeewwweeeeeeeeeeeeeeekk.',
    'kkeeweeeeeeeeeeeeeeeeekk.',
    'kkeeweeeeeeeeeeeeeeeeekk.',
    'keeeweeeeeeeeeeeeeeeeeek.', // 10
    'kkeeeeeeeeeeeeeeeeeeeekk.',
    'kkeeeeeeeekeeeeeeekeeekk.',
    'kkeeeeeeeekeeeeeeekeeekk.',
    'keeeeeeeeeeeeeeeeeeeeeek.',
    'kkeeeeeeeeeeeeeeeeeeeekk.', // 15
    'kkeeeeppeeeeeeeeeeeeppkk.',
    'kkeeeeeeeeeeekkeeeeeeekk.',
    'keeeeeeeeeeeeeeeeeeeeeek.',
    'kkeeeeeeeeeeeeeeeeeeeekk.',
    'kkeeeeeeeeeeeeeeeeeeeekk.', // 20
    'kkeeeeeeeeeeeeeeeeeeeekk.',
    'keeeeeeeeeeeeeeeeeeeeeek.',
    'kkkekkkekkkekkkekkkekkkek',
  ],
});

/** The same, blinking. */
export const MASSEUR_HEAD_BLINK = defineSprite({
  name: 'prop.spa.masseur.head.blink',
  origin: [0, 0],
  rows: [
    '......kkkkkk.............', // 0
    '....kkkwwwwkkkkk.........',
    '...kkkkkkkkkkkkkk........',
    '.kkkkkkkkkkkkkkkkkkkkkk..',
    'kkekkkekkkekkkekkkekkkek.',
    'kkeeeeeeeeeeeeeeeeeeeekk.', // 5
    'keeeeeeeeeeeeeeeeeeeeeek.',
    'kkeewwweeeeeeeeeeeeeeekk.',
    'kkeeweeeeeeeeeeeeeeeeekk.',
    'kkeeweeeeeeeeeeeeeeeeekk.',
    'keeeweeeeeeeeeeeeeeeeeek.', // 10
    'kkeeeeeeeeeeeeeeeeeeeekk.',
    'kkeeeeeeeeeeeeeeeeeeeekk.',
    'kkeeeeeeeeeeeeeeeeeeeekk.',
    'keeeeeeeekkkeeeeekkkeeek.',
    'kkeeeeeeeeeeeeeeeeeeeekk.', // 15
    'kkeeeeppeeeeeeeeeeeeppkk.',
    'kkeeeeeeeeeeekkeeeeeeekk.',
    'keeeeeeeeeeeeeeeeeeeeeek.',
    'kkeeeeeeeeeeeeeeeeeeeekk.',
    'kkeeeeeeeeeeeeeeeeeeeekk.', // 20
    'kkeeeeeeeeeeeeeeeeeeeekk.',
    'keeeeeeeeeeeeeeeeeeeeeek.',
    'kkkekkkekkkekkkekkkekkkek',
  ],
});

/** Its green tunic, its legs. */
export const MASSEUR_BODY = defineSprite({
  name: 'prop.spa.masseur.body',
  origin: [0, 0],
  rows: [
    'kkkkkkkkeeeeeekkkkkkkkk', // 0
    '.klllllleeeeeellllllk..',
    '.klllllleeeeeellllllk..',
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..', // 5
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..', // 10
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..', // 15
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..',
    '.kllllllllLlllllllllk..',
    '.kkkkkkkkkkkkkkkkkkkk..',
    '.....k.........k.......', // 20
    '.....k.........k.......',
    '.....k.........k.......',
    '.....k.........k.......',
    '.....k.........k.......',
    '.....k.........k.......', // 25
    '.....k.........k.......',
    '....kkk.......kkk......',
    '..kkwwwkk...kkwwwkk....',
    '..kwwwwwk...kwwwwwk....',
    '..kkwwwkk...kkwwwkk....', // 30
    '....kkk.......kkk......',
  ],
});

/** Its arm, the hand on the sheet. */
export const MASSEUR_ARM_1 = defineSprite({
  name: 'prop.spa.masseur.arm.1',
  origin: [0, 0],
  rows: [
    '.kkkkkkkkkkk.................', // 0
    'klllllllllllkkkkkkkkkkk......',
    'kllllllllllllllllllllllkkkkk.',
    'kllllllllllllllllllllllkwwwk.',
    '.kkkkkkkkkkkllllllllllkwwwwwk',
    '............kkkkkkkkkkkkwwwk.', // 5
    '.......................kkkkk.',
  ],
});

/** The same, pressing 1 px lower. */
export const MASSEUR_ARM_2 = defineSprite({
  name: 'prop.spa.masseur.arm.2',
  origin: [0, 0],
  rows: [
    '.kkkkkk......................', // 0
    'kllllllkkkkkkkkkk............',
    'kllllllllllllllllkkkkkk......',
    'kllllllllllllllllllllllkkkkk.',
    '.kkkkkkllllllllllllllllkwwwk.',
    '.......kkkkkkkkkklllllkwwwwwk', // 5
    '.................kkkkkkkwwwk.',
    '.......................kkkkk.',
  ],
});

export const SPA_SPRITES = [
  SAUNA_WALL,
  SAUNA_BENCH,
  SAUNA_BUCKET,
  STOVE_1,
  STOVE_2,
  LAP_TOWEL,
  PUFF_1,
  PUFF_2,
  PUFF_3,
  PUFF_4,
  STEAM_1,
  STEAM_2,
  STEAM_3,
  STEAM_4,
  SPRING_SKY,
  SPRING_FENCE,
  SPRING_POOL,
  SPRING_WATER,
  SPRING_ROCK_1,
  SPRING_ROCK_2,
  SPRING_ROCK_3,
  SNOW,
  MASSAGE_FLOOR,
  MASSAGE_PLANT,
  MASSAGE_TABLE,
  MASSAGE_PILLOW,
  SHEET,
  STONE_BIG,
  STONE,
  CANDLE_1,
  CANDLE_2,
  MASSEUR_HEAD,
  MASSEUR_HEAD_BLINK,
  MASSEUR_BODY,
  MASSEUR_ARM_1,
  MASSEUR_ARM_2,
];

const still = (...items: SceneryItem[]): Scenery['layers'][number] => ({ depth: 'back', items });

export const SAUNA: Scenery = {
  name: 'sauna',
  layers: [
    still(
      { id: SAUNA_WALL.name, x: 0, y: 0 },
      { id: SAUNA_BENCH.name, x: 48, y: 103 },
      { id: SAUNA_BENCH.name, x: -16, y: 103 },
      { id: SAUNA_BUCKET.name, x: 12, y: 91 },
    ),
  ],
};

/** The rocks nearest to us are in front of the water, and the water in front of the pet. */
export const HOT_SPRING: Scenery = {
  name: 'hotSpring',
  layers: [
    still(
      { id: SPRING_SKY.name, x: 0, y: 0 },
      { id: SPRING_FENCE.name, x: 0, y: 60 },
      { id: SPRING_POOL.name, x: 16, y: 91 },
      { id: SPRING_ROCK_2.name, x: 6, y: 93 },
      { id: SPRING_ROCK_1.name, x: 0, y: 103 },
      { id: SPRING_ROCK_2.name, x: 132, y: 93 },
      { id: SPRING_ROCK_1.name, x: 138, y: 103 },
    ),
    {
      depth: 'front',
      items: [
        { id: SPRING_WATER.name, x: 56, y: 111 },
        { id: SPRING_ROCK_3.name, x: 6, y: 115 },
        { id: SPRING_ROCK_3.name, x: 126, y: 116 },
        { id: SPRING_ROCK_1.name, x: 28, y: 123 },
        { id: SPRING_ROCK_1.name, x: 104, y: 123 },
        { id: SPRING_ROCK_3.name, x: 50, y: 127 },
        { id: SPRING_ROCK_3.name, x: 78, y: 127 },
      ],
    },
  ],
};

export const MASSAGE_ROOM: Scenery = {
  name: 'massage',
  layers: [
    still(
      { id: MASSAGE_FLOOR.name, x: 0, y: 116 },
      { id: MASSAGE_PLANT.name, x: 137, y: 102 },
    ),
  ],
};
export const SPA_SCENERIES: readonly Scenery[] = [SAUNA, HOT_SPRING, MASSAGE_ROOM];

// ---------- the pose ----------

/** A prop of the place, its top-left corner at (x, y) on the screen. */
const at = (layer: PropPart['layer'], sprite: Sprite, x: number, y: number): PropPart => ({
  layer,
  id: sprite.name,
  anchor: 'ground',
  offset: [x - PET_SCREEN_ORIGIN[0], y - PET_SCREEN_ORIGIN[1]],
});
const STEAM = [STEAM_1, STEAM_2, STEAM_3, STEAM_4] as const;
const steam = (i: number, x: number, y: number): PropPart => at('propFront', STEAM[i % STEAM.length]!, x, y);
/** The bath's folded towel, on the head. */
const HEAD_TOWEL: PropPart = { layer: 'front', id: TOWEL.name, anchor: 'headTop' };
/** Slow breathing: 1 px down for 1 s out of 2. */
const breath = (i: number): Point => [0, i % 4 >= 2 ? 1 : 0];

/** Each place lasts 9 frames (4.5 s). */
const PLACE_FRAMES = 9;
const place = (frame: (i: number) => PoseFrame): PoseFrame[] => Array.from({ length: PLACE_FRAMES }, (_, i) => frame(i));

/** The puffs of steam over the stones, where each one goes. */
const PUFFS: readonly (readonly [Sprite, number, number])[] = [
  [PUFF_1, 125, 76],
  [PUFF_2, 124, 72],
  [PUFF_3, 123, 67],
  [PUFF_4, 122, 63],
];
const sauna = (i: number): PoseFrame => {
  const puff = PUFFS[i % 5];
  return {
    body: [
      { id: LEGS.name },
      { id: TRUNK.name, offset: breath(i) },
      { id: LAP_TOWEL.name, offset: [-13, -9], prop: true },
      { id: ARMS_SIT.name, offset: breath(i) },
    ],
    eyes: 'closed',
    offset: [0, -13],
    hides: ['cane', 'beret', 'headband'],
    scenery: SAUNA.name,
    props: [
      at('propBack', i % 2 ? STOVE_2 : STOVE_1, 124, 86),
      HEAD_TOWEL,
      ...(puff ? [at('propFront', ...puff)] : []),
      steam(i, 40, 64),
    ],
  };
};

/** Snow falls 4 px per frame behind the pet: the same flakes, three across and three down. */
const snowfall = (i: number): PropPart[] =>
  [0, 1, 2].flatMap((column) =>
    [0, 1, 2].map((row) =>
      at(
        'propBack',
        SNOW,
        column * SNOW.width + (i % 2),
        (row - 1) * SNOW.height + ((i * 4 + column * 16) % SNOW.height),
      ),
    ),
  );
const hotSpring = (i: number): PoseFrame => ({
  body: [{ id: TRUNK.name, offset: breath(i) }],
  eyes: 'closed',
  hides: ['cane', 'beret', 'headband'],
  scenery: HOT_SPRING.name,
  props: [...snowfall(i), HEAD_TOWEL, steam(i, 42, 84), steam(i + 2, 108, 80), steam(i + 1, 124, 88)],
});

const massage = (i: number): PoseFrame => ({
  body: [{ id: TRUNK.name }],
  eyes: 'closed',
  turn: 'cw',
  offset: [-9, -27],
  sulkLines: [10, -11],
  hides: ['cane'],
  scenery: MASSAGE_ROOM.name,
  props: [
    at('propBack', i === 3 ? MASSEUR_HEAD_BLINK : MASSEUR_HEAD, 27, 64),
    at('propBack', MASSEUR_BODY, 28, 88),
    at('propBack', MASSAGE_TABLE, 48, 103),
    at('propBack', MASSAGE_PILLOW, 97, 98),
    { layer: 'propFront', id: SHEET.name, anchor: 'ground', offset: [0, -13] },
    at('propFront', STONE, 64, 85),
    at('propFront', STONE_BIG, 71, 82),
    at('propFront', STONE, 72, 78),
    steam(i, 71, 55),
    i % 2 ? at('propFront', MASSEUR_ARM_2, 32, 89) : at('propFront', MASSEUR_ARM_1, 32, 89),
    at('propBack', i % 2 ? CANDLE_2 : CANDLE_1, 119, 117),
  ],
});

/** 27 frames (13.5 s): the sauna, the hot spring, the hot stones. */
export const SPA_POSE: Animation = {
  name: 'pose.spa',
  frames: [...place(sauna), ...place(hotSpring), ...place(massage)],
};

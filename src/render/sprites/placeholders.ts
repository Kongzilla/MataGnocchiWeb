import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';

// PLACEHOLDERS (milestone 4): crude stand-ins for the egg, grave and ghost art of milestone 5.
// They use the final ids that petParts asks for, so milestone 5 only has to redraw them.
// The bag's gnocchi use yellow and orange, not the body colors, so a palette swap (depressive)
// doesn't give the type away before hatching (6: the type shows only through its trait).

/** Egg phase (8.1): a plastic bag of gnocchi pasta. Origin: the ground point under it. */
export const EGG = defineSprite({
  name: 'egg',
  origin: [9, 19],
  rows: [
    '.......kkkk.......',
    '........kk........',
    '.......kkkk.......',
    '.....kkwwwwkk.....',
    '....kwwwwwwwwk....',
    '...kwwyywwyywwk...',
    '..kwwyyywyyywwwk..',
    '..kwyyowwyyowyyk..',
    '.kwwwwyywwwyywwwk.',
    '.kwyywyyywwwyyywk.',
    '.kwyyowoowyyowwwk.',
    '.kwwwyywwyyywyywk.',
    '.kwwyyywwyyowyywk.',
    '.kwwyyowwwwwyyowk.',
    '.kwwwwwyyywwwwwwk.',
    '.kwwwrrrrrrrrwwwk.',
    '.kwwwrwwwwwwrwwwk.',
    '.kwwwrrrrrrrrwwwk.',
    '..kwwwwwwwwwwwwk..',
    '...kkkkkkkkkkkk...',
  ],
});

/** Hatching (8.1): the bag pops. Origin: the ground point under the bag. */
export const POP = defineSprite({
  name: 'fx.pop',
  origin: [10, 19],
  rows: [
    '.........y..........',
    '..y......y......y...',
    '...y.....y.....y....',
    '....y....y....y.....',
    '.....y...o...y......',
    '......y.ooo.y.......',
    '.......ooooo........',
    '.yyyy.oooyooo.yyyy..',
    '.......ooooo........',
    '......y.ooo.y.......',
    '.....y...o...y......',
    '....y....y....y.....',
    '...y.....y.....y....',
    '..y......y......y...',
    '.........y..........',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
  ],
});

/** Health death (8.3): the grave, behind the ghost. Origin: the ground point under it. */
export const GRAVE = defineSprite({
  name: 'grave',
  origin: [10, 15],
  rows: [
    '......kkkkkkkk......',
    '.....kggggggggk.....',
    '....kggggggggggk....',
    '....kggggGGggggk....',
    '....kgggGGGGgggk....',
    '....kggggGGggggk....',
    '....kggggGGggggk....',
    '....kggggggggggk....',
    '....kggggggggggk....',
    '....kggggggggggk....',
    '....kggggggggggk....',
    '..LLkggggggggggkLL..',
    '.LlLkkkkkkkkkkkkLlL.',
    '.nnnnnnnnnnnnnnnnnn.',
    '..nnnnnnnnnnnnnnnn..',
    '....nnnnnnnnnnnn....',
  ],
});

/**
 * Health death (8.3): the ghost, with its halo, floating above the grave (no arms or legs).
 * It shares the pet origin with the grave, so its origin sits well below its drawn pixels.
 */
export const GHOST = defineSprite({
  name: 'ghost',
  origin: [8, 34],
  rows: [
    '.....yyyyyy.....',
    '....y......y....',
    '.....yyyyyy.....',
    '.....kkkkkk.....',
    '...kkwwwwwwkk...',
    '..kwwwwwwwwwwk..',
    '.kwwwwwwwwwwwwk.',
    '.kwwwkwwwwkwwwk.',
    '.kwwwkwwwwkwwwk.',
    '.kwwpwwwwwwpwwk.',
    '.kwwwwwkkwwwwwk.',
    '.kwwwwwwwwwwwwk.',
    '.kwwwwwwwwwwwwk.',
    '.kwwwwwwwwwwwwk.',
    '.kwwwwwwwwwwwwk.',
    '.kwkkwwkkwwkkwk.',
    '.kk..kk..kk..kk.',
    ...Array<string>(18).fill('................'),
  ],
});

export const PLACEHOLDER_SPRITES: readonly Sprite[] = [EGG, POP, GRAVE, GHOST];

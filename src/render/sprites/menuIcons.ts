import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';

// Actions menu icons (spec 9.3): 12×12, origin at the top left, drawn without a palette swap.
// Two items share a stat icon (icons.ts): the burger (Hunger) and the workout (the Fitness
// dumbbell). The Work category uses the coin.

function icon(name: string, rows: readonly string[]): Sprite {
  return defineSprite({ name, rows, origin: [0, 0] });
}

// ---------- categories ----------

/** Food: knife and fork. */
export const CATEGORY_FOOD = icon('icon.food', [
  '.G.G.G...G..',
  '.G.G.G...GG.',
  '.G.G.G...GG.',
  '.G.G.G...GG.',
  '.GGGGG...GG.',
  '..GGG....GG.',
  '...G.....GG.',
  '...G.....G..',
  '...G.....G..',
  '...G.....G..',
  '...G.....G..',
  '............',
]);

/** Sleeping: zZz. */
export const CATEGORY_SLEEPING = icon('icon.sleeping', [
  '......uuuuu.',
  '.........u..',
  '........u...',
  '.......u....',
  '......uuuuu.',
  '............',
  '.uuuu.......',
  '...u...uuu..',
  '..u.....u...',
  '.uuuu..uuu..',
  '............',
  '............',
]);

/** Bathing: sponge and foamy soap. */
export const CATEGORY_BATHING = icon('icon.bathing', [
  '....gg......',
  '.gg.gwg..gg.',
  'gwwgwwwggwwg',
  'gwwwwwwwwwwg',
  '.kkkkkkkkkk.',
  '.kyyoyyyyok.',
  '.kyyyyyoyyk.',
  '.koyyyyyyyk.',
  '.kyyyoyyyyk.',
  '.kyyyyyyoyk.',
  '.kkkkkkkkkk.',
  '............',
]);

/** Activities: tennis racket with its ball, and a gamepad. */
export const CATEGORY_ACTIVITIES = icon('icon.activities', [
  '..kkk.......',
  '.kwwwk...yy.',
  '.kwwwk...yy.',
  '.kwwwk......',
  '..kkk.......',
  '....n.......',
  '.kkkkkkkkkk.',
  'kggGgggggrgk',
  'kgGGGgggrgrk',
  'kggGgggggrgk',
  'kggkkkkkkggk',
  '.kk......kk.',
]);

/** Outings: the town at night, its windows lit. */
export const CATEGORY_OUTINGS = icon('icon.outings', [
  '............',
  '..kkkk......',
  '..kuuk.kkkk.',
  '..kuyk.kmmk.',
  'kkkuukkkymk.',
  'kGkuykGkmmk.',
  'kykuukykymk.',
  'kGkyukGkmyk.',
  'kykuukykmmk.',
  'kGkuykGkymk.',
  'kkkkkkkkkkk.',
  '............',
]);

/** Healing: green medkit. */
export const CATEGORY_HEALING = icon('icon.healing', [
  '............',
  '....kkkk....',
  '....k..k....',
  '.kkkkkkkkkk.',
  '.kllllllllk.',
  '.klllwwlllk.',
  '.kllwwwwllk.',
  '.kllwwwwllk.',
  '.klllwwlllk.',
  '.kllllllllk.',
  '.kkkkkkkkkk.',
  '............',
]);

// ---------- food (5.3) ----------

export const ITEM_CAKE = icon('icon.item.cake', [
  '............',
  '.....rr.....',
  '.....rr.....',
  '..kkkkkkkk..',
  '..kwwwwwwk..',
  '..kwpwwpwk..',
  '..kbbbbbbk..',
  '..kppppppk..',
  '..kbbbbbbk..',
  '..kbbbbbbk..',
  '..kkkkkkkk..',
  '............',
]);

export const ITEM_SALAD = icon('icon.item.salad', [
  '............',
  '............',
  '...l.L.l....',
  '..lLlrlLl...',
  '.lLlllLlrLl.',
  'kkkkkkkkkkkk',
  'kcccccccccck',
  '.kcccccccck.',
  '..kcccccck..',
  '...kkkkkk...',
  '............',
  '............',
]);

/** Cooking: the chef's hat the pet wears in the kitchen. */
export const ITEM_COOKING = icon('icon.item.cooking', [
  '....kkkk....',
  '..kkwwwwkk..',
  '.kwwwwwwwwk.',
  'kwwwwwwwwwgk',
  'kwwwwwwwwwgk',
  '.kwwwwwwwgk.',
  '..kwgwwggk..',
  '..kwgwwggk..',
  '..kkkkkkkk..',
  '..kwwwwwgk..',
  '..kwwwwwgk..',
  '..kkkkkkkk..',
]);

export const ITEM_POTATO = icon('icon.item.potato', [
  '............',
  '............',
  '...kkkkkk...',
  '..knnnnNnk..',
  '.knNnnnnnnk.',
  '.knnnnnNnnk.',
  '.knnNnnnnnk.',
  '.knnnnnnNnk.',
  '..knnnnnnk..',
  '...kkkkkk...',
  '............',
  '............',
]);

export const ITEM_KETCHUP = icon('icon.item.ketchup', [
  '....kkkk....',
  '....kwwk....',
  '....kkkk....',
  '...krrrrk...',
  '..krrrrrrk..',
  '..krwwwwrk..',
  '..krwlwwrk..',
  '..krwwwwrk..',
  '..krrrrrrk..',
  '..krrrrrrk..',
  '..kkkkkkkk..',
  '............',
]);

export const ITEM_COFFEE = icon('icon.item.coffee', [
  '...g..g.....',
  '....g..g....',
  '...g..g.....',
  '.kkkkkkkk...',
  '.knnnnnnkkk.',
  '.kwwwwwwk.k.',
  '.kwwwwwwk.k.',
  '.kwwwwwwkkk.',
  '..kwwwwk....',
  'kkkkkkkkkk..',
  '.kkkkkkkk...',
  '............',
]);

export const ITEM_WATER = icon('icon.item.water', [
  '............',
  '..k......k..',
  '..k......k..',
  '..k......k..',
  '..kcccccck..',
  '..kcwcccck..',
  '..kcwcccck..',
  '..kcccccck..',
  '...kcccck...',
  '...kkkkkk...',
  '............',
  '............',
]);

// ---------- sleeping (5.4) ----------

/** Sleep in bed. */
export const ITEM_BED = icon('icon.item.bed', [
  '............',
  '............',
  'nn..........',
  'nn..........',
  'nnww........',
  'nnwwuuuuuuuu',
  'nnuuuuuuuuuu',
  'nnnnnnnnnnnn',
  'nn........nn',
  'nn........nn',
  '............',
  '............',
]);

/** Wake up: the sun. */
export const ITEM_WAKE_UP = icon('icon.item.wakeUp', [
  '.....yy.....',
  '.y...yy...y.',
  '..y......y..',
  '....oooo....',
  '...oyyyyo...',
  'yy.oyyyyo.yy',
  'yy.oyyyyo.yy',
  '...oyyyyo...',
  '....oooo....',
  '..y......y..',
  '.y...yy...y.',
  '.....yy.....',
]);

/** Power nap: an alarm clock. */
export const ITEM_POWER_NAP = icon('icon.item.powerNap', [
  '.kk......kk.',
  'kk.kkkkkk.kk',
  '..kwwkwwwk..',
  '.kwwwkwwwwk.',
  '.kwwwkwwwwk.',
  '.kwwwkkkwwk.',
  '.kwwwwwwwwk.',
  '.kwwwwwwwwk.',
  '..kwwwwwwk..',
  '...kkkkkk...',
  '..k......k..',
  '............',
]);

// ---------- bathing (5.5) ----------

/** Bath: the boiling pot. */
export const ITEM_BATH = icon('icon.item.bath', [
  '..c..c..c...',
  '...c..c..c..',
  '............',
  '.kkkkkkkkkk.',
  'kkgccccccgkk',
  '.kggggggggk.',
  '.kggggggggk.',
  '.kgwggggggk.',
  '.kggggggggk.',
  '..kggggggk..',
  '...kkkkkk...',
  '............',
]);

/** Wash hands: a hand and water drops. */
/** The perfume's pink bottle, spraying (5.5). The neck is gold: a black one, as in the pose, vanishes on the dark tiles. */
export const ITEM_PERFUME = icon('icon.item.perfume', [
  '.........c.v',
  '.kk..kkk..c.',
  'kpRkktttkv.c',
  'kRRttttk....',
  '.kk.kttk..v.',
  '...kkttkkk..',
  '..kpwppppRk.',
  '..kpwpppRRk.',
  '..kppppRRRk.',
  '..kpppRRRRk.',
  '...kkkkkkk..',
  '............',
]);

export const ITEM_WASH_HANDS = icon('icon.item.washHands', [
  '..c.....c...',
  '.ccc...ccc..',
  '..c..c..c...',
  '....ccc.....',
  '.....c......',
  '..k.k.k.k...',
  '.kwkwkwkwk..',
  '.kwwwwwwwk..',
  '.kwwwwwwwk..',
  '..kwwwwwk...',
  '...kwwwk....',
  '...kwwwk....',
]);

// ---------- activities (5.6) ----------

/** Reading: an open book. */
export const ITEM_READING = icon('icon.item.reading', [
  '............',
  '............',
  '.kkkk..kkkk.',
  'kwwwwkkwwwwk',
  'kwggwkkwggwk',
  'kwwwwkkwwwwk',
  'kwggwkkwggwk',
  'kwwwwkkwwwwk',
  'kwgwwkkwggwk',
  'kkkkkkkkkkkk',
  '.uuuuuuuuuu.',
  '............',
]);

/** Video games: a gamepad. */
export const ITEM_VIDEO_GAMES = icon('icon.item.videoGames', [
  '............',
  '............',
  '............',
  '..kkkkkkkk..',
  '.kggggggggk.',
  'kgGggggggrgk',
  'kGGGggggrgrk',
  'kgGggggggrgk',
  'kgggkkkkgggk',
  '.kkk....kkk.',
  '............',
  '............',
]);

/** Board games: a white die leaning on a small checkerboard. */
export const ITEM_BOARD_GAMES = icon('icon.item.boardGames', [
  '............',
  '............',
  '......kkkkk.',
  '.....kwwwwwk',
  'nnnnnkwkwkgk',
  'nrrkkkwwwwgk',
  'nrrkkkwkwkgk',
  'nkkrrkgggggk',
  'nkkrrkkkkkk.',
  'nrrkkrrn....',
  'nrrkkrrn....',
  'nnnnnnnn....',
]);

/** Arts: a paintbrush. */
export const ITEM_ARTS = icon('icon.item.arts', [
  '.........kk.',
  '........knnk',
  '.......knnk.',
  '......knnk..',
  '.....knnk...',
  '....kggk....',
  '...kggk.....',
  '..kmmk......',
  '.kmmmk......',
  '.kmmk.......',
  '.kkk........',
  '............',
]);

/** Go for a walk: a tree in the park. */
export const ITEM_WALK = icon('icon.item.walk', [
  '...kkkkk....',
  '..klllllk...',
  '.kllLllllk..',
  '.klllllLlk..',
  '.klllLlllk..',
  '..klllllk...',
  '...kknkk....',
  '....knk.....',
  '....knk.....',
  '....knk.....',
  'LLLLLLLLLLLL',
  '............',
]);

/** Gardening: a sprout in a pot. */
export const ITEM_GARDENING = icon('icon.item.gardening', [
  '.kkk....kkk.',
  'klllk..klllk',
  'klLllkkllLlk',
  '.klLlkklLlk.',
  '..kkLkkLkk..',
  '....kLLk....',
  '.kkkkkkkkkk.',
  '.koooooorrk.',
  '.kkkkkkkkkk.',
  '..korrrrRk..',
  '..korrrrRk..',
  '...kkkkkk...',
]);

/** Meditation: three stacked stones with a leaf on top. */
export const ITEM_MEDITATION = icon('icon.item.meditation', [
  '....LL......',
  '...LllL.....',
  '....Lkkkk...',
  '....kwgggk..',
  '.....kkkk...',
  '...kkkkkkk..',
  '..kwggggGGk.',
  '...kkkkkkk..',
  '.kkkkkkkkkk.',
  'kwgggggggGGk',
  'kggggggGGGGk',
  '.kkkkkkkkkk.',
]);

// ---------- healing (5.7) ----------

/** Doctor: a stethoscope. */
export const ITEM_DOCTOR = icon('icon.item.doctor', [
  '.kk.....kk..',
  'kggk...kggk.',
  'kuk.....kuk.',
  'kuk.....kuk.',
  '.kuk...kuk..',
  '..kuukuuk...',
  '...kuuuk.kk.',
  '....kuk.kggk',
  '....kuk.kwgk',
  '....kuukkggk',
  '.....kuuukk.',
  '......kkk...',
]);

/** Therapy: a speech bubble with a heart. */
export const ITEM_THERAPY = icon('icon.item.therapy', [
  '............',
  '.kkkkkkkkkk.',
  'kwwwwwwwwwwk',
  'kwwuuwwuuwwk',
  'kwwuuuuuuwwk',
  'kwwwuuuuwwwk',
  'kwwwwuuwwwwk',
  'kwwwwwwwwwwk',
  '.kkkwkkkkkk.',
  '..kwk.......',
  '..kk........',
  '............',
]);

/** Vitamins: a pill. */
export const ITEM_VITAMINS = icon('icon.item.vitamins', [
  '............',
  '.......kkk..',
  '......krrrk.',
  '.....krrrrk.',
  '....kkrrrk..',
  '...kwwkrk...',
  '..kwwwwk....',
  '.kwwwwk.....',
  '.kwwwk......',
  '..kkk.......',
  '............',
  '............',
]);

/** Hospital: the building, a red cross on its top floor. */
export const ITEM_HOSPITAL = icon('icon.item.hospital', [
  '...kkkkkk...',
  '...kwrrwk...',
  '...krrrrk...',
  '...kwrrwk...',
  'kkkkwwwwkkkk',
  'kwwwwwwwwwgk',
  'kwuwwwwwwugk',
  'kwwwwwwwwwgk',
  'kwuwkkkkwugk',
  'kwwwkcckwwgk',
  'kwwwkcckwwgk',
  'kkkkkkkkkkkk',
]);

// ---------- work (5.8) ----------

/** Desk job: a laptop. */
export const ITEM_DESK_JOB = icon('icon.item.deskJob', [
  '............',
  '..kkkkkkkk..',
  '..kcccccck..',
  '..kcwwccck..',
  '..kcccccck..',
  '..kcccccck..',
  '..kkkkkkkk..',
  '.kggggggggk.',
  'kgGgGgGgGggk',
  'kkkkkkkkkkkk',
  '............',
  '............',
]);

/** Manual labor: a pickaxe. */
export const ITEM_MANUAL_LABOR = icon('icon.item.manualLabor', [
  '...kkkkkk...',
  '.kkGGGGGGkk.',
  'kGGkknnkkGGk',
  'kk...nn...kk',
  '.....nn.....',
  '.....nn.....',
  '.....nn.....',
  '.....nn.....',
  '.....nn.....',
  '.....nn.....',
  '.....nn.....',
  '............',
]);

/** Busking: music notes. */
export const ITEM_BUSKING = icon('icon.item.busking', [
  '....mmmmmmm.',
  '....mmmmmmm.',
  '....m.....m.',
  '....m.....m.',
  '....m.....m.',
  '....m.....m.',
  '..mmm...mmm.',
  '.mmmm..mmmm.',
  '.mmmm..mmmm.',
  '..mm....mm..',
  '............',
  '............',
]);

/** Influencer: a camera recording, its red dot lit. */
export const ITEM_INFLUENCER = icon('icon.item.influencer', [
  '............',
  '............',
  '...kkkk.....',
  '.kkkggkkkkk.',
  'kggggggggggk',
  'kgrrgkkggggk',
  'kgrrkcckgggk',
  'kgggkcukgggk',
  'kggggkkggggk',
  'kGGGGGGGGGGk',
  '.kkkkkkkkkk.',
  '............',
]);

/** Restaurant: a plate of pasta, a fork standing behind it. */
export const ITEM_RESTAURANT = icon('icon.item.restaurant', [
  '.......k.k.k',
  '...kk..kgkgk',
  '..krrk.kgggk',
  '.kkrrkk.kgk.',
  '.kyrryykkgk.',
  'kyoyyoyykgk.',
  'kyyoyyoyykk.',
  'kkkkkkkkkkkk',
  'kwwwwwwwwwwk',
  '.kwwwwwwwwk.',
  '..kkkkkkkk..',
  '............',
]);

/** Cinema: a clapperboard. */
export const ITEM_CINEMA = icon('icon.item.cinema', [
  '........kkk.',
  '.....kkkwwk.',
  '..kkkwwkkwk.',
  '.kwwkkwwkkk.',
  '.kkwwkkkk...',
  '.kkkkkkkkkkk',
  '.kwkkwwkkwwk',
  '.kkkkkkkkkkk',
  '.kGGGGGGGGGk',
  '.kGwwwGwwGGk',
  '.kGGGGGGGGGk',
  '.kkkkkkkkkkk',
]);

/** Drinks with friends: a pint of beer and a glass of wine clinking. */
export const ITEM_DRINKS = icon('icon.item.drinks', [
  '......y.y...',
  '.......y....',
  '..kkkkk.....',
  '..kwwwkkkkkk',
  'kkkwwwkkwwwk',
  'k.kyyykkrrrk',
  'k.kyyokkrrRk',
  'kkkyyok.kkk.',
  '..kyyok.kck.',
  '..kyyokkccck',
  '..kkkkkkkkkk',
  '............',
]);

/** Barber: open scissors with blue handles. */
export const ITEM_BARBER = icon('icon.item.barber', [
  '..kk....kk..',
  '..kwk..kwk..',
  '..kwwkkwwk..',
  '...kwwwwk...',
  '...kwggwk...',
  '....kGGk....',
  '....kggk....',
  '..kkukkukk..',
  '.kuuukkuuuk.',
  '.ku.ukku.uk.',
  '.kuuukkuuuk.',
  '..kkk..kkk..',
]);

/** Spa: hot stones on top of each other, steaming. */
export const ITEM_SPA = icon('icon.item.spa', [
  '...c..c.....',
  '....c..c....',
  '...c..c.....',
  '....kkkk....',
  '...kgggGk...',
  '...kkkkkk...',
  '..kgggGGGk..',
  '..kkkkkkkk..',
  '.kggggGGGGk.',
  '.kGGGGGGGGk.',
  '..kkkkkkkk..',
  '............',
]);

export const MENU_ICON_SPRITES: readonly Sprite[] = [
  CATEGORY_FOOD,
  CATEGORY_SLEEPING,
  CATEGORY_BATHING,
  CATEGORY_ACTIVITIES,
  CATEGORY_HEALING,
  CATEGORY_OUTINGS,
  ITEM_CAKE,
  ITEM_POTATO,
  ITEM_SALAD,
  ITEM_COOKING,
  ITEM_KETCHUP,
  ITEM_COFFEE,
  ITEM_WATER,
  ITEM_BED,
  ITEM_WAKE_UP,
  ITEM_POWER_NAP,
  ITEM_BATH,
  ITEM_WASH_HANDS,
  ITEM_PERFUME,
  ITEM_READING,
  ITEM_VIDEO_GAMES,
  ITEM_BOARD_GAMES,
  ITEM_ARTS,
  ITEM_WALK,
  ITEM_GARDENING,
  ITEM_MEDITATION,
  ITEM_DOCTOR,
  ITEM_THERAPY,
  ITEM_VITAMINS,
  ITEM_HOSPITAL,
  ITEM_DESK_JOB,
  ITEM_MANUAL_LABOR,
  ITEM_BUSKING,
  ITEM_INFLUENCER,
  ITEM_RESTAURANT,
  ITEM_CINEMA,
  ITEM_DRINKS,
  ITEM_BARBER,
  ITEM_SPA,
];

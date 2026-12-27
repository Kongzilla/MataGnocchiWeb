import type { Animation } from '../animation';
import type { Scenery } from '../scenery';
import { buildLibrary } from '../sprite';
import type { Sprite } from '../sprite';
import { ACTIVITY_ANIMATIONS, ACTIVITY_SPRITES } from './activities';
import { BARBERSHOP, BARBER_POSE, BARBER_SPRITES } from './barber';
import { BATHING_ANIMATIONS, BATHING_SPRITES } from './bathing';
import { BIRTHDAY_ANIMATIONS, BIRTHDAY_SPRITES } from './birthday';
import { BOARD_GAMES_ANIMATIONS, BOARD_GAMES_SPRITES } from './boardGames';
import { CINEMA, CINEMA_POSE, CINEMA_SPRITES } from './cinema';
import { COOKING_ANIMATIONS, COOKING_SPRITES } from './cooking';
import { DIGIT_SPRITES } from './digits';
import { DRINKS_POSE, DRINKS_SPRITES, TERRACE_SCENERIES } from './drinks';
import { FAREWELL_ANIMATIONS, FAREWELL_SCENERIES, FAREWELL_SPRITES } from './farewell';
import { FONT_SPRITES } from './font';
import { COOKED_MEAL_ANIMATIONS, COOKED_MEAL_SPRITES } from './cookedMeals';
import { FOOD_ANIMATIONS, FOOD_SPRITES } from './food';
import { GARDEN, GARDENING_POSE, GARDENING_SPRITES } from './gardening';
import { GNOCCHI_ANIMATIONS, GNOCCHI_SPRITES } from './gnocchi';
import { HEALING_ANIMATIONS, HEALING_SPRITES } from './healing';
import { HOSPITAL_POSE, HOSPITAL_SPRITES } from './hospital';
import { INFLUENCER_ANIMATIONS, INFLUENCER_SCENERIES, INFLUENCER_SPRITES } from './influencer';
import { ICON_SPRITES } from './icons';
import { IDLE_TRIP_ANIMATIONS } from './idleTrip';
import { LIFECYCLE_ANIMATIONS, LIFECYCLE_SPRITES } from './lifecycle';
import { MEDITATION_POSE, MEDITATION_SPRITES } from './meditation';
import { MENU_ICON_SPRITES } from './menuIcons';
import { RESTAURANT_ANIMATIONS, RESTAURANT_SCENERIES, RESTAURANT_SPRITES } from './restaurant';
import { SIDE_SPRITES } from './side';
import { SLEEP_ANIMATIONS, SLEEP_SPRITES } from './sleep';
import { PERFUME_POSE, PERFUME_SPRITES } from './perfume';
import { HEART } from './petting';
import { SNEEZE_ANIMATIONS, SNEEZE_DROPS } from './sneeze';
import { SPA_POSE, SPA_SCENERIES, SPA_SPRITES } from './spa';
import { MENTAL_MATH_SPRITES } from './mentalMath';
import { NUMBER_GUESSING_SPRITES } from './numberGuessing';
import { TIC_TAC_TOE_SPRITES } from './ticTacToe';
import { TRAIT_SPRITES } from './traits';
import { VITAMINS_POSE, VITAMINS_SPRITES } from './vitamins';
import { PARK, PARK_SPRITES, WALK_ANIMATIONS } from './walk';
import { BUSKING, WORK_ANIMATIONS, WORK_SPRITES } from './work';

// Every sprite, animation and scenery of the game. To add a sprite: define it with defineSprite
// in a module of this folder and add it to ALL_SPRITES (the gallery and the tests pick it up).

export const ALL_SPRITES: readonly Sprite[] = [
  ...GNOCCHI_SPRITES,
  ...TRAIT_SPRITES,
  ...ICON_SPRITES,
  ...MENU_ICON_SPRITES,
  ...FONT_SPRITES,
  ...LIFECYCLE_SPRITES,
  ...SLEEP_SPRITES,
  SNEEZE_DROPS,
  HEART,
  ...FOOD_SPRITES,
  ...COOKED_MEAL_SPRITES,
  ...BATHING_SPRITES,
  ...SIDE_SPRITES,
  ...PARK_SPRITES,
  ...ACTIVITY_SPRITES,
  ...HEALING_SPRITES,
  ...VITAMINS_SPRITES,
  ...PERFUME_SPRITES,
  ...HOSPITAL_SPRITES,
  ...GARDENING_SPRITES,
  ...MEDITATION_SPRITES,
  ...WORK_SPRITES,
  ...INFLUENCER_SPRITES,
  ...RESTAURANT_SPRITES,
  ...CINEMA_SPRITES,
  ...DRINKS_SPRITES,
  ...BARBER_SPRITES,
  ...SPA_SPRITES,
  ...FAREWELL_SPRITES,
  ...BIRTHDAY_SPRITES,
  ...BOARD_GAMES_SPRITES,
  ...TIC_TAC_TOE_SPRITES,
  ...DIGIT_SPRITES,
  ...NUMBER_GUESSING_SPRITES,
  ...MENTAL_MATH_SPRITES,
  ...COOKING_SPRITES,
];
export const LIBRARY = buildLibrary(ALL_SPRITES);

export const ALL_ANIMATIONS: readonly Animation[] = [
  ...GNOCCHI_ANIMATIONS,
  ...IDLE_TRIP_ANIMATIONS,
  ...SLEEP_ANIMATIONS,
  ...SNEEZE_ANIMATIONS,
  ...FOOD_ANIMATIONS,
  ...COOKED_MEAL_ANIMATIONS,
  ...BATHING_ANIMATIONS,
  ...WALK_ANIMATIONS,
  ...ACTIVITY_ANIMATIONS,
  ...HEALING_ANIMATIONS,
  VITAMINS_POSE,
  PERFUME_POSE,
  HOSPITAL_POSE,
  GARDENING_POSE,
  MEDITATION_POSE,
  ...WORK_ANIMATIONS,
  ...INFLUENCER_ANIMATIONS,
  ...RESTAURANT_ANIMATIONS,
  CINEMA_POSE,
  DRINKS_POSE,
  BARBER_POSE,
  SPA_POSE,
  ...LIFECYCLE_ANIMATIONS,
  ...FAREWELL_ANIMATIONS,
  ...BIRTHDAY_ANIMATIONS,
  ...BOARD_GAMES_ANIMATIONS,
  ...COOKING_ANIMATIONS,
];
export const ANIMATIONS: ReadonlyMap<string, Animation> = new Map(ALL_ANIMATIONS.map((a) => [a.name, a]));

/** Sceneries (park, garden, busking spot, the three restaurants, cinema, the three terraces, barbershop, the spa's three places, street, supermarket, the streamer's room), named by `Animation.scenery` or `PoseFrame.scenery`. */
export const ALL_SCENERIES: readonly Scenery[] = [PARK, GARDEN, BUSKING, ...RESTAURANT_SCENERIES, CINEMA, ...TERRACE_SCENERIES, BARBERSHOP, ...SPA_SCENERIES, ...FAREWELL_SCENERIES, ...INFLUENCER_SCENERIES];
export const SCENERIES: ReadonlyMap<string, Scenery> = new Map(ALL_SCENERIES.map((s) => [s.name, s]));

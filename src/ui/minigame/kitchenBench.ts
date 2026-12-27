import { FRAME_MS } from '../../render/constants';
import type { Recolor } from '../../render/palette';
import { haloOf } from '../../render/sprite';
import type { Point } from '../../render/sprite';
import { KITCHEN_LAYOUT, KNIFE } from '../constants';
import type { DishPlaces, Orientation } from '../constants';
import type { ScreenCommand } from '../scene';
import type { CookPlay, CookView } from './cooking';
import { isDone, taskNow } from './cooking';
import type { StageDraw } from './game';
import { slideAt } from './gestures';
import type { Hold } from './gestures';
import { inHandAt, itemAt, knifeAt } from './kitchenHands';
import type { KitchenItem } from './recipes';
import { placer, stageSprite } from './stageScene';

// What the pictures of the three recipes share (milestone 12): placing things on the worktop with their shadows, what
// blinks, what is in the hand or slides back, what pours, the stove. Pure, like the whole kitchen.

/** What waits for the player blinks, like in the board games: a yellow line around it, under it. */
export const halo = ({ sprite, x, y }: ScreenCommand): ScreenCommand => ({
  sprite: haloOf(sprite),
  x: x - 1,
  y: y - 1,
  recolor: null,
});
/** The shadow of each thing that leaves its place, from its corner, and how much further it falls once in the hand. */
const SHADOWS: Readonly<Partial<Record<KitchenItem, readonly [string, Point]>>> = {
  jug: ['standing', [2, 26]],
  pasta: ['pasta', [3, 3]],
  pot: ['pot', [7, 31]],
  pan: ['pot', [7, 18]],
  can: ['standing', [2, 32]],
  salt: ['small', [1, 23]],
  grater: ['standing', [1, 32]],
  parmesan: ['small', [5, 13]],
  oil: ['small', [1, 33]],
  riceOil: ['small', [1, 33]],
  soy: ['small', [1, 33]],
  steak: ['wide', [-2, 9]],
  patty: ['wide', [-2, 9]],
  ketchup: ['small', [1, 33]],
  tomato: ['wide', [2, 20]],
  slices: ['wide', [4, 13]],
  cheese: ['standing', [4, 15]],
  lettuce: ['wide', [2, 20]],
  cut: ['wide', [4, 13]],
  mustard: ['small', [1, 33]],
  topBun: ['pot', [4, 18]],
  cup: ['standing', [2, 22]],
  innerPot: ['pot', [2, 24]],
  wok: ['pot', [14, 26]],
  eggs: ['standing', [3, 16]],
  rice: ['wide', [1, 16]],
  lid: ['pot', [8, 19]],
  vegetables: ['wide', [1, 16]],
  scallions: ['small.board', [3, 3]],
};
/** Where each stream starts, from the corner of what is tipped. */
const STREAM_FROM: Readonly<Record<string, Point>> = {
  'stream.water': [-1, 14],
  'stream.sauce': [2, 18],
  'stream.pasta': [13, 44],
  'stream.salt.1': [1, 22],
  'stream.salt.2': [1, 22],
  'stream.oil': [1, 24],
  'stream.riceOil': [1, 24],
  'stream.soy': [1, 24],
  'stream.cloudy': [10, 36],
};
const IN_HAND: Point = [3, 5];
/** How far to the side the jug and the can stand while they pour. */
const ASIDE = 13;
/** What is on the stove, or in the rice cooker, has no shadow of its own there. */
const ON_STOVE: readonly string[] = ['pot', 'pan', 'patty', 'wok', 'innerPot'];
/** How far the spoon and the spatula move at each stroke from the keyboard, sideways. */
const KEY_STROKE = 6;

/** The worktop at one moment of one play. What it gives is back to front. */
export interface Bench {
  p: CookPlay;
  view: CookView;
  orientation: Orientation;
  place: (typeof KITCHEN_LAYOUT)[Orientation];
  /** Where this recipe's dish stands. */
  dishes: DishPlaces;
  frame: 1 | 2;
  realNow: number;
  /** The task `id` of the step is over. */
  done(id: string): boolean;
  /** The player is about to fill the dish: it shows where. */
  serves: boolean;
  /** What is in the hand, drawn over everything else: `item` fills it. */
  inHand: ScreenCommand[];
  put(id: string, at: Point, recolor?: Recolor | null): ScreenCommand;
  /** Something that can wait for the player: lit from behind when it blinks. */
  thing(item: CookView['waits'], ...commands: ScreenCommand[]): ScreenCommand[];
  /** An item where it is now: in the hand (over everything), sliding, or where it lies or rolls. */
  item(name: KitchenItem, id?: string, home?: Point): ScreenCommand[];
  /** Where an item is now, wherever that is. */
  whereIs(name: KitchenItem): Point;
  /**
   * The knife of a board, over what lies there: it follows the pointer, a little higher between two chops. Away from it,
   * it lies at `home`, and comes down on the food, its blade's tip at `cut`, for each chop. In the hand it is `<id>.held`,
   * seen from above, with its shadow.
   */
  knife(id: string, home: Point, cut: Point, chops: boolean): ScreenCommand[];
  /** The spoon or the spatula in what it stirs, as the picture `id`: from the keyboard, it goes from side to side. */
  stirs(tool: 'spoon' | 'spatula', id?: string): ScreenCommand[];
  /** Where an item is on its way back to its place; null once it is home, though the play still holds its slide. */
  slidTo(name: KitchenItem, home: Point): Point | null;
  /** Turned over a target, its middle on the target's far edge, or `aside` of it, or `above` it. */
  over(id: string, onto: Point, width: number, aside?: number, above?: number): ScreenCommand;
  /** Tipped on the right of a target, so what falls from its left end goes in the middle. */
  pours(id: string, stream: string, onto: Point, width: number, above?: number): ScreenCommand[];
  /** The stove, its burner and its knob. */
  hob(on: boolean): ScreenCommand[];
  /** The bubbles over what cooks, `over` from the corner of the pot or the pan: only while it stands on the stove. */
  bubbles(cooker: 'pot' | 'pan' | 'wok', id: string, over: Point): ScreenCommand[];
}

/** `hold`: what is in the hand, null when the phone has turned since. */
export function bench(p: CookPlay, view: CookView, draw: StageDraw, hold: Hold | null): Bench {
  const { layout, realNow, assets } = draw;
  const { orientation } = layout;
  const place = KITCHEN_LAYOUT[orientation];
  const at = placer(assets);
  const frame = Math.floor(realNow / FRAME_MS) % 2 === 0 ? 1 : 2;
  const inHand: ScreenCommand[] = [];

  const put: Bench['put'] = (id, [x, y], recolor = null) => at(`cooking.${id}`, x, y, recolor);
  const thing: Bench['thing'] = (item, ...commands) =>
    view.waits === item && view.lit ? [...commands.map(halo), ...commands] : commands;
  const shadowOf = (name: KitchenItem, [x, y]: Point, [dx, dy]: Point = [0, 0]): ScreenCommand[] => {
    const shadow = SHADOWS[name];
    if (!shadow) return [];
    const [id, [left, top]] = shadow;
    return [put(`shadow.${id}`, [x + left + dx, y + top + dy])];
  };
  const over: Bench['over'] = (id, [x, y], width, aside = 0, above) => {
    const s = stageSprite(`cooking.${id}`, assets);
    const left = x + Math.floor((width - s.width) / 2) + aside;
    return put(id, [left, above ? y - above : Math.max(place.top + 2, y - Math.floor(s.height / 2))]);
  };
  const slidTo: Bench['slidTo'] = (name, home) => (p.slide?.item === name ? slideAt(p.slide, home, realNow) : null);
  const whereIs: Bench['whereIs'] = (name) => {
    if (hold?.item === name) return inHandAt(hold);
    const home = itemAt(p, name, orientation, realNow);
    return slidTo(name, home) ?? home;
  };
  const item: Bench['item'] = (name, id = name, home = itemAt(p, name, orientation, realNow)) => {
    if (hold?.item === name) {
      const held = inHandAt(hold);
      inHand.push(...shadowOf(name, held, IN_HAND), put(id, held));
      return [];
    }
    const slid = slidTo(name, home);
    return [...(ON_STOVE.includes(name) ? [] : shadowOf(name, slid ?? home)), ...thing(name, put(id, slid ?? home))];
  };
  const waitsFor = p.phase === 'cook' ? taskNow(p) : null;

  return {
    p,
    view,
    orientation,
    place,
    dishes: place.dishes[p.recipe],
    frame,
    realNow,
    done: (id) => isDone(p, id),
    serves: view.result === null && waitsFor?.kind === 'drag' && waitsFor.onto === 'serve',
    inHand,
    put,
    thing,
    slidTo,
    over,
    item,
    whereIs,
    knife(id, home, [cutX, cutY], chops) {
      const middle = Math.floor(stageSprite(`cooking.${id}.held`, assets).width / 2);
      const inTheHand = ([x, y]: Point, up = 0) => [
        put(`shadow.${id}`, [x + 2, y + 2]),
        put(`${id}.held`, [x, Math.max(place.top + 2, y - up)]),
      ];
      // Nobody chops a tomato that rolls away.
      const held = view.surprise ? null : knifeAt(p, orientation);
      if (held) return inTheHand(held, chops ? 0 : KNIFE.upPx);
      if (chops) return inTheHand([cutX - middle, cutY]);
      const lying = Math.floor(stageSprite(`cooking.${id}`, assets).width / 2) - middle;
      const slid = p.knife.slide && slideAt(p.knife.slide, [home[0] + lying, home[1]], realNow);
      return slid ? inTheHand(slid) : [put(id, home)];
    },
    stirs(tool, id = tool) {
      if (hold?.item === tool || !p.lastRubKey) return item(tool, id);
      const [x, y] = itemAt(p, tool, orientation, realNow);
      return thing(tool, put(id, [x + (p.lastRubKey === 'ArrowLeft' ? -KEY_STROKE : KEY_STROKE), y]));
    },
    pours(id, stream, onto, width, above) {
      const tipped = over(id, onto, width, ASIDE, above);
      const [dx, dy] = STREAM_FROM[stream]!;
      return [put(stream, [tipped.x + dx, tipped.y + dy]), tipped];
    },
    hob: (on) => [
      put(`shadow.hob.${orientation}`, [place.hob[0] + 4, place.hob[1] + 4]),
      put(`hob.${orientation}`, place.hob),
      put(on ? `burner.on.${frame}` : 'burner.off', place.burner),
      // The knob turns as soon as it is tapped.
      ...thing('knob', put(on ? 'knob.on' : 'knob', place.items.knob)),
    ],
    bubbles(cooker, id, [dx, dy]) {
      const [x, y] = place.items[cooker];
      const onStove = view.result !== cooker && hold?.item !== cooker && !slidTo(cooker, [x, y]);
      return onStove && !view.surprise ? [put(`${id}.${frame}`, [x + dx, y + dy])] : [];
    },
  };
}

/** The picture of one recipe. */
export interface RecipeScene {
  /** What is on the worktop while a step is cooked, and while its last result shows. */
  cook(b: Bench): ScreenCommand[];
  /** The dish as far as it is cooked, at a plate and while the pet bites. */
  dish(b: Bench, at: Point): ScreenCommand[];
  /** The pose of the pet that takes a bite. */
  bite: 'bite' | 'munch';
  /** Its hands lie on the dish, not behind it. */
  grabs?: boolean;
  /** The recipe's own surprise, for the debug panel. */
  surprise: string;
}

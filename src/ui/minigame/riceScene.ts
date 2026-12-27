import type { Point } from '../../render/sprite';
import { KITCHEN_SIZES, RECIPE, TOSS } from '../constants';
import type { ScreenCommand } from '../scene';
import type { Bench, RecipeScene } from './kitchenBench';

// The picture of the fried rice (milestone 12): the rice cooker, the wok, then the bowl being filled.

const STROKES = RECIPE.strokes;
/** What pours is held this far above what it goes in, so its stream shows. */
const ABOVE = 26;
/** The chopped scallions reach this far above the bowl. */
const SCALLIONS_UP = 6;
/** The rice in the air, from the wok's corner: how high it starts, and how much higher it goes. */
const FLIES = { at: [15, -8], up: 14 } as const;
/** The stove's flames behind the wok, from the burner's corner. */
const FLAMES: Point = [-8, 1];
/** The flames of the surprise and the lid over the wok, from its corner. */
const FIRE: Point = [12, -12];
const LID_ON: Point = [6, -5];
/** The steam over the rice cooker, from its corner. */
const STEAM: Point = [18, -4];
/** The ripple of the hand that washes the rice, in the middle of the pot, from its corner; how far a key moves it. */
const RIPPLE: Point = [17, 8];
const KEY_WASH = 8;
/** How far above the sink's far edge the pot is tipped, so its water falls in the basin. */
const DRAINED_ABOVE = 18;
/** Where each chop cuts the scallions, from their board's corner; the tip of the blade is a little behind them. */
const CUTS = [34, 21, 12];
const BEHIND = 2;

/** The bowl, from its corner: empty, or as full as after this step. */
const bowl = ({ put }: Bench, food: 'empty' | 1 | 2 | 3, [x, y]: Point): ScreenCommand[] => [
  put('shadow.bowl', [x + 8, y + 40]),
  put(`bowl.${food}`, [x, y]),
];

/**
 * The cooker's dark pot with what is in it: in the cooker, only its mouth shows. The water turns milky while the rice is
 * washed, under a ripple that follows the hand.
 */
function pot(b: Bench): ScreenCommand[] {
  const { p, view, place, done, put } = b;
  if (view.result === 'innerPot') return [];
  const [x, y] = place.items.innerPot;
  const washed = done('wash') ? STROKES : view.now === 'wash' ? p.count : 0;
  const inside = done('water')
    ? 'rice'
    : done('drain')
      ? 'washed'
      : !done('rice')
        ? 'water'
        : (['rice', 'cloudy.1', 'cloudy.2'] as const)[Math.min(2, Math.floor((3 * washed) / STROKES))]!;
  if (view.waits === 'grains') {
    const hand = p.lastRubKey === null ? 0 : p.lastRubKey === 'ArrowLeft' ? -KEY_WASH : KEY_WASH;
    const [left, top] = b.whereIs('grains');
    const rubbed = p.hold?.item === 'grains' || hand !== 0;
    return [
      ...b.thing('grains', put(`innerPot.${inside}`, [x, y])),
      ...(rubbed ? [put(`ripple.${b.frame}`, [left + RIPPLE[0] + hand, top + RIPPLE[1]])] : []),
    ];
  }
  const away = p.hold?.item === 'innerPot' || b.slidTo('innerPot', [x, y]) !== null;
  return b.item('innerPot', away ? 'innerPot.held' : `innerPot.${inside}`);
}

function steam(b: Bench): ScreenCommand[] {
  const { view, place, done, item, put } = b;
  const [x, y] = place.cooker;
  const out = [put('shadow.pot', [x + 6, y + 44]), put(`cooker.${done('button') ? 'closed' : 'open'}`, place.cooker)];
  out.push(...item('button', done('button') ? 'button.on' : 'button'));
  // The sink goes once it has been used.
  if (!done('drain') || view.result === 'innerPot') out.push(put('sink', place.sink));
  if (!done('button')) out.push(...pot(b));
  if (done('button')) out.push(put(`steam.${b.frame}`, [x + STEAM[0], y + STEAM[1]]));
  if (!done('rice')) out.push(...item('cup'));
  if (!done('water')) out.push(...item('jug', 'jug', place.besideSink));
  if (view.result === 'innerPot') {
    out.push(...b.pours('innerPot.pour', 'stream.cloudy', place.sink, KITCHEN_SIZES.sink[0], DRAINED_ABOVE));
  }
  if (view.result === 'jug') {
    out.push(...b.pours('jug.pour', 'stream.water', place.cooker, KITCHEN_SIZES.cooker[0]));
  }
  return out;
}

/**
 * The wok on the stove, lit or not. While it stands there, the flames lick up its sides from behind, and the near ones
 * go over its bottom edge; once it is lifted, only the burner's own ring shows.
 */
function wok(b: Bench, food: string, on: boolean): ScreenCommand[] {
  const { p, place, frame, put } = b;
  const [x, y] = place.burner;
  const lit = on && p.hold?.item !== 'wok' && !b.slidTo('wok', place.items.wok);
  return [
    ...b.hob(on),
    ...(lit ? [put(`flames.back.${frame}`, [x + FLAMES[0], y + FLAMES[1]])] : []),
    ...b.item('wok', `wok.${food}`),
    ...(lit ? [put(`flames.front.${frame}`, [x, y])] : []),
  ];
}

/** What is in the wok, in the air over it, wherever it is, up then down. */
function tossed(b: Bench, food: 'rice' | 'golden'): ScreenCommand[] {
  const { p, realNow, whereIs, put } = b;
  const far = p.tossedAt === null ? 1 : (realNow - p.tossedAt) / TOSS.ms;
  if (far >= 1) return [];
  const [x, y] = whereIs('wok');
  const up = Math.round(FLIES.up * 4 * far * (1 - far));
  return [put(`toss.${food}.${b.frame}`, [x + FLIES.at[0], y + FLIES.at[1] - up])];
}

function fry(b: Bench): ScreenCommand[] {
  const { p, view, place, done, item, put } = b;
  const { result } = view;
  const [x, y] = place.items.wok;
  const inside = done('stirRice')
    ? 'fried'
    : done('addRice')
      ? 'rice'
      : done('stirEggs')
        ? 'omelette'
        : done('eggs')
          ? 'eggs'
          : done('oil')
            ? 'oil'
            : 'empty';
  const out = wok(b, inside, done('heat'));
  (p.hold?.item === 'wok' ? b.inHand : out).push(...tossed(b, 'rice'));
  if (view.surprise) out.push(put(`fire.${b.frame}`, [x + FIRE[0], y + FIRE[1]]));
  if (result === 'lid') out.push(put('lid', [x + LID_ON[0], y + LID_ON[1]]));
  if (!done('addRice')) out.push(...item('rice'));
  if (!done('eggs')) out.push(...item('eggs'));
  if (!done('oil')) out.push(...item('riceOil'));
  if (result === 'riceOil') {
    out.push(...b.pours('riceOil.pour', 'stream.riceOil', place.items.wok, KITCHEN_SIZES.wok[0], ABOVE));
  }
  if (view.now === 'fire' && result === null) out.push(...item('lid'));
  if (view.waits === 'spatula') out.push(...b.stirs('spatula'));
  return out;
}

function finish(b: Bench): ScreenCommand[] {
  const { p, view, place, dishes, done, item } = b;
  const { result } = view;
  // Served: the bowl takes the stove's place.
  if (done('serve') && result !== 'wok') {
    const out = dish(b, dishes.dish);
    if (!done('scallions')) out.push(...item('scallions', 'scallions.cut'));
    return out;
  }
  if (done('serve')) {
    return [...b.hob(false), ...bowl(b, 3, dishes.serve), b.over('wok.pour', dishes.serve, 74, 0, 20)];
  }
  // The first toss mixes the soy sauce in.
  const golden = done('tossAll') || (view.now === 'tossAll' && p.count > 0);
  const inside = golden
    ? 'golden'
    : done('soy')
      ? 'soy'
      : done('stirAll')
        ? 'mixed'
        : done('vegetables')
          ? 'vegetables'
          : 'fried';
  const out = wok(b, inside, true);
  if (view.now === 'serve' && result === null) out.push(...bowl(b, 'empty', dishes.serve));
  (p.hold?.item === 'wok' ? b.inHand : out).push(...tossed(b, 'golden'));
  if (!done('vegetables')) out.push(...item('vegetables'));
  if (!done('soy')) out.push(...item('soy'));
  if (result === 'soy') {
    out.push(...b.pours('soy.pour', 'stream.soy', place.items.wok, KITCHEN_SIZES.wok[0], ABOVE));
  }
  if (view.waits === 'spatula') out.push(...b.stirs('spatula'));
  if (done('tossAll') && (!done('chop') || result === 'scallions')) {
    const cuts = done('chop') ? '.cut' : p.count > 0 ? `.${p.count}` : '';
    out.push(...item('scallions', `scallions${cuts}`));
    const [x, y] = place.items.scallions;
    const chops = result === 'scallions';
    const cut: Point = [x + CUTS[(done('chop') ? CUTS.length : Math.max(1, p.count)) - 1]!, y - BEHIND];
    out.push(...b.knife('smallKnife', place.smallKnife, cut, chops));
  }
  return out;
}

/** The bowl of this step, with the scallions once they are on it. */
function dish(b: Bench, at: Point): ScreenCommand[] {
  const { step } = b.p;
  if (step < 3) return bowl(b, step, at);
  const [x, y] = at;
  return [...bowl(b, 3, at), ...(b.done('scallions') ? [b.put('bowl.scallions', [x, y - SCALLIONS_UP])] : [])];
}

export const RICE_SCENE: RecipeScene = {
  cook: (b) => [steam, fry, finish][b.p.step - 1]!(b),
  dish,
  bite: 'munch',
  grabs: true,
  surprise: 'the wok flames up',
};

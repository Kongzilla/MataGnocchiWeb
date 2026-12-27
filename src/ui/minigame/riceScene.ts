import type { Point } from '../../render/sprite';
import { DISH_SIZES, KITCHEN_SIZES, TOSS } from '../constants';
import type { ScreenCommand } from '../scene';
import type { Bench, RecipeScene } from './kitchenBench';

// The picture of the fried rice (milestone 12): the rice cooker, the wok, then the bowl being filled.

/** What pours is held this far above what it goes in, so its stream shows. */
const ABOVE = 30;
/** The rice in the air, from the wok's corner: how high it starts, and how much higher it goes. */
const FLIES = { at: [8, -8], up: 14 } as const;
/** The flames and the lid over the wok, from its corner. */
const FIRE: Point = [6, -20];
const LID_ON: Point = [0, -6];
/** The steam over the rice cooker, from its corner. */
const STEAM: Point = [18, -4];
/** Where each chop cuts the scallions, from their board's corner; the tip of the blade is a little behind them. */
const CUTS = [34, 21, 12];
const BEHIND = 2;

/** The bowl, from its corner: empty, as full as after this step, or full and golden with its soy sauce. */
const bowl = ({ put }: Bench, food: 'empty' | 1 | 2 | 3 | 'golden', [x, y]: Point): ScreenCommand[] => [
  put('shadow.bowl', [x + 8, y + 40]),
  put(`bowl.${food}`, [x, y]),
];

function steam(b: Bench): ScreenCommand[] {
  const { view, place, done, item, put } = b;
  const [x, y] = place.cooker;
  const inside = done('button') ? 'closed' : done('rice') ? 'rice' : done('water') ? 'water' : 'empty';
  const out = [put('shadow.pot', [x + 6, y + 44]), put(`cooker.${inside}`, place.cooker)];
  out.push(...item('button', done('button') ? 'button.on' : 'button'));
  if (done('button')) out.push(put(`steam.${b.frame}`, [x + STEAM[0], y + STEAM[1]]));
  if (!done('rice')) out.push(...item('cup'));
  if (!done('water')) out.push(...item('jug'));
  if (view.result === 'jug') {
    out.push(...b.pours('jug.pour', 'stream.water', place.cooker, KITCHEN_SIZES.cooker[0]));
  }
  return out;
}

/** What is in the wok, in the air over it, wherever it is, up then down. */
function tossed(b: Bench, food: 'rice' | 'mixed'): ScreenCommand[] {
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
  const out = [...b.hob(done('heat')), ...item('wok', `wok.${inside}`)];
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
    if (!done('soy')) out.push(...item('soy'));
    if (result === 'soy') out.push(...b.pours('soy.pour', 'stream.soy', dishes.dish, DISH_SIZES.friedRice[0]));
    return out;
  }
  const out = b.hob(!done('serve'));
  if (done('serve')) {
    return [...out, ...bowl(b, 3, dishes.serve), b.over('wok.pour', dishes.serve, 74, 0, 20)];
  }
  if (view.now === 'serve' && result === null) out.push(...bowl(b, 'empty', dishes.serve));
  out.push(...item('wok', `wok.${done('stirAll') ? 'mixed' : done('vegetables') ? 'vegetables' : 'fried'}`));
  (p.hold?.item === 'wok' ? b.inHand : out).push(...tossed(b, 'mixed'));
  if (!done('vegetables')) out.push(...item('vegetables'));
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

/** The bowl of this step, with the scallions and the soy sauce once they are on it. */
function dish(b: Bench, at: Point): ScreenCommand[] {
  const { step } = b.p;
  if (step < 3) return bowl(b, step, at);
  const golden = b.done('soy') && b.view.result !== 'soy';
  return [...bowl(b, golden ? 'golden' : 3, at), ...(b.done('scallions') ? [b.put('bowl.scallions', at)] : [])];
}

export const RICE_SCENE: RecipeScene = {
  cook: (b) => [steam, fry, finish][b.p.step - 1]!(b),
  dish,
  bite: 'munch',
  surprise: 'the wok flames up',
};

import type { Point } from '../../render/sprite';
import { FLIP, RECIPE, SAUCE } from '../constants';
import type { ScreenCommand } from '../scene';
import type { SauceLine } from './cooking';
import type { Bench, RecipeScene } from './kitchenBench';

// The picture of the burger (milestone 12): the steak in the pan, the board, then the burger being finished.

/** The open burger's sprites end at the bottom of the dish; they are not as tall. */
const OPEN_Y = 18;
/** The steak on the bottom bun, from the bun's corner. */
const PATTY_ON_BUN: Point = [6, -4];
/** The top bun, from the dish's corner: lower when there is less under it. */
const TOP_BUN: Readonly<Record<'patty' | 'tomato' | 'lettuce', Point>> = {
  patty: [19, 15],
  tomato: [19, 6],
  lettuce: [19, 0],
};
/** The knife over the food, from the food's corner, while a chop shows. */
const CHOPS: Point = [14, -20];

/** What is on top of the open burger. */
type Filling = 'patty' | 'cheese' | 'tomato' | 'lettuce';

/** The open burger on its plate, from the corner of the open one. */
const open = ({ put }: Bench, filling: Filling, [x, y]: Point): ScreenCommand[] => [
  put('shadow.plate', [x + 2, y + 12]),
  put(`burger.${filling}`, [x, y]),
];

function fry(b: Bench): ScreenCommand[] {
  const { view, place, done, item, put } = b;
  const { result } = view;
  const out = [...b.hob(done('heat')), put('pan.empty', place.items.pan)];
  if (done('steak') && !done('patty')) {
    if (result === 'patty') out.push(flipped(b));
    else out.push(...item('patty', done('flip') ? 'patty' : 'patty.raw'));
    if (!done('fryOver')) out.push(...b.bubbles('pan', 'sizzle', [8, 5]));
  }
  const [x, y] = place.bun;
  out.push(put('shadow.pot', [x + 2, y + 10]), put('bun', place.bun), ...line(b, 'bun', place.bun));
  if (done('patty')) out.push(put('patty', [x + PATTY_ON_BUN[0], y + PATTY_ON_BUN[1]]));
  if (!done('steak')) out.push(...item('steak'));
  if (!done('ketchup')) out.push(...bottle(b, 'ketchup'));
  return out;
}

/** The steak in the air: its raw side, its edge, then the side that has cooked. */
function flipped({ p, place, realNow, put }: Bench): ScreenCommand {
  const far = Math.max(0, Math.min(1, 1 - (p.since - realNow) / RECIPE.doneMs));
  const [x, y] = place.items.patty;
  const side = far < 0.3 ? 'patty.raw' : far < 0.65 ? 'patty.side' : 'patty';
  return put(side, [x, y - Math.round(FLIP.upPx * 4 * far * (1 - far))]);
}

/** A bottle of sauce: turned over in the hand, its tip under the finger. */
const bottle = ({ p, item }: Bench, sauce: 'ketchup' | 'mustard'): ScreenCommand[] =>
  item(sauce, p.hold?.item === sauce ? `${sauce}.pour` : sauce);

/** The board, and the knife: over the food while a chop shows, gone when the chopping is done. */
function board(b: Bench, food: 'tomato' | 'lettuce'): ScreenCommand[] {
  const { view, orientation, place, done, put } = b;
  const [x, y] = place.board;
  const out = [put(`shadow.board.${orientation}`, [x + 4, y + 4]), put(`board.${orientation}`, place.board)];
  const chopped = food === 'tomato' ? 'slices' : 'cut';
  const chops = view.result === food && (b.p.count > 0 || done('chop'));
  if (done('chop') && !done(chopped)) out.push(...b.item(chopped));
  else if (!done('chop'))
    out.push(...b.item(food, b.p.count > 0 && view.now === 'chop' ? `${food}.${b.p.count}` : food));
  const [foodX, foodY] = place.onBoard;
  const over: Point = [foodX + CHOPS[0], foodY + CHOPS[1]];
  if (chops || !done('chop')) out.push(b.knife(`knife.${orientation}`, place.knife, over, chops));
  return out;
}

function slice(b: Bench): ScreenCommand[] {
  const { view, dishes, done, item } = b;
  const out: ScreenCommand[] = [];
  // The tomato rolls to where the plate stands.
  if (!view.surprise)
    out.push(...open(b, done('slices') ? 'tomato' : done('cheese') ? 'cheese' : 'patty', dishes.serve));
  out.push(...board(b, 'tomato'));
  if (done('chop') && view.result !== 'tomato' && !done('cheese')) out.push(...item('cheese'));
  return out;
}

function finish(b: Bench): ScreenCommand[] {
  const { p, view, dishes, done, item } = b;
  if (!done('cut') || view.result === 'cut') {
    return [...open(b, done('cut') ? 'lettuce' : 'tomato', dishes.serve), ...board(b, 'lettuce')];
  }
  const out = dish(b, dishes.dish);
  if (p.phase !== 'cook') return out;
  if (!done('ketchup')) out.push(...bottle(b, 'ketchup'));
  if (!done('mustard')) out.push(...bottle(b, 'mustard'));
  out.push(...item('topBun'));
  return out;
}

/** A line of sauce: its points, joined when they are near enough. */
function line({ p, put }: Bench, which: SauceLine, [x, y]: Point): ScreenCommand[] {
  const points = p.sauces[which];
  const dot = which === 'mustard' ? 'mustard.dot' : 'ketchup.dot';
  return points.flatMap(([toX, toY], i) => {
    const [fromX, fromY] = points[i - 1] ?? [toX, toY];
    const far = Math.hypot(toX - fromX, toY - fromY);
    const dots = far > SAUCE.joinPx ? 1 : Math.max(1, Math.ceil(far));
    return Array.from({ length: dots }, (_, n) => {
      const left = n / dots;
      const at: Point = [Math.round(toX + (fromX - toX) * left), Math.round(toY + (fromY - toY) * left)];
      return put(dot, [x + at[0] - 1, y + at[1] - 1]);
    });
  });
}

/** The burger of this step on its plate: closed, but for the lines of sauce to draw. */
function dish(b: Bench, [x, y]: Point): ScreenCommand[] {
  const { p, put } = b;
  const filling = (['patty', 'tomato', 'lettuce'] as const)[p.step - 1]!;
  const [bunX, bunY] = TOP_BUN[filling];
  return [
    ...open(b, filling, [x, y + OPEN_Y]),
    ...(p.step === 3 ? [...line(b, 'ketchup', [x, y]), ...line(b, 'mustard', [x, y])] : []),
    ...(p.phase === 'cook' ? [] : [put('topBun', [x + bunX, y + bunY])]),
  ];
}

export const BURGER_SCENE: RecipeScene = {
  cook: (b) => [fry, slice, finish][b.p.step - 1]!(b),
  dish,
  bite: 'munch',
  surprise: 'the tomato rolls away',
};

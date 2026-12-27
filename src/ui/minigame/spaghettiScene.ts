import type { Point } from '../../render/sprite';
import { COOK, DISH_SIZES, KITCHEN_SIZES } from '../constants';
import type { ScreenCommand } from '../scene';
import { gratesFreely } from './cooking';
import type { Bench, RecipeScene } from './kitchenBench';
import { leafAt, leavesLeft } from './kitchenHands';

// The picture of the spaghetti al pomodoro (milestone 12): the pot, the pan, then the plate being finished.

/** The bottle of oil is held this far above the plate, so its thin stream shows. */
const OIL_ABOVE = 32;
/** Where each leaf of basil falls on the plate, from the plate's corner. */
const LEAVES_ON_PLATE: readonly Point[] = [
  [35, 6],
  [45, 7],
  [40, 2],
];
const FLAKES_A_STROKE = 2;
/** The parmesan, spread evenly over the food from the first strokes on (steps of the plastic ratio: no two flakes fall together). */
const FLAKES: readonly Point[] = Array.from({ length: COOK.flakesMax * FLAKES_A_STROKE }, (_, i) => {
  const far = Math.sqrt((0.5 + i * 0.7549) % 1);
  const angle = 2 * Math.PI * ((i * 0.5698) % 1);
  return [Math.round(44 + 21 * far * Math.cos(angle)), Math.round(13 + 9 * far * Math.sin(angle))];
});
/** How far a tool moves at each stroke from the keyboard. */
const KEY_STROKE = 6;
const PLATE_WIDTH = DISH_SIZES.spaghetti[0];

const plate = ({ put }: Bench, food: string, [x, y]: Point) => [
  put('shadow.plate', [x + 3, y + 12]),
  put(`plate.${food}`, [x, y]),
];
/** The keyboard's strokes move the spoon sideways, and the parmesan up and down the grater. */
const byKeys = ({ p }: Bench) => (p.lastRubKey === 'ArrowLeft' ? -KEY_STROKE : KEY_STROKE);

function pasta(b: Bench): ScreenCommand[] {
  const { view, place, dishes, done, item } = b;
  const { result } = view;
  const out = b.hob(done('heat'));
  const pot = view.surprise ? 'foam' : !done('water') ? 'empty' : !done('pasta') ? 'water' : 'pasta';
  if (b.serves) out.push(...plate(b, 'empty', dishes.serve));
  if (result === 'pot') out.push(...plate(b, 'pasta', dishes.serve), b.over('pot.pour', dishes.serve, PLATE_WIDTH));
  else out.push(...item('pot', `pot.${pot}`), ...(done('heat') ? b.bubbles('pot', 'boil', [8, 8]) : []));
  if (!done('water')) out.push(...item('jug'));
  if (!done('pasta')) out.push(...item('pasta'));
  if (result === 'jug') out.push(...b.pours('jug.pour', 'stream.water', place.items.pot, KITCHEN_SIZES.pot[0]));
  return out;
}

function sauce(b: Bench): ScreenCommand[] {
  const { p, view, place, dishes, done, item } = b;
  const { result } = view;
  const out = b.hob(done('heat'));
  if (b.serves) out.push(...plate(b, 'pasta', dishes.serve));
  if (result === 'pan') out.push(...plate(b, 'sauce', dishes.serve), b.over('pan.pour', dishes.serve, PLATE_WIDTH));
  else {
    out.push(...item('pan', `pan.${done('open') ? 'sauce' : 'empty'}`));
    if (done('heat')) out.push(...b.bubbles('pan', 'simmer', [8, 6]));
  }
  if (!done('open')) out.push(...item('can', 'can', done('can') ? place.overPan : place.items.can));
  if (result === 'can') out.push(...b.pours('can.pour', 'stream.sauce', place.items.pan, KITCHEN_SIZES.pan[0]));
  if (view.now === 'stir' && result === null) {
    const [x, y] = place.items.spoon;
    const inHand = p.hold?.item === 'spoon' || !p.lastRubKey;
    out.push(...(inHand ? item('spoon') : b.thing('spoon', b.put('spoon', [x + byKeys(b), y]))));
  }
  return out;
}

function finish(b: Bench): ScreenCommand[] {
  const { p, view, orientation, place, dishes, done, item, put } = b;
  const out = dish(b, dishes.dish);
  if (view.result === 'oil') out.push(...b.pours('oil.pour', 'stream.oil', dishes.dish, PLATE_WIDTH, OIL_ABOVE));
  if (p.phase !== 'cook') return out;
  if (!done('grater')) out.push(...item('grater'));
  else if (!done('parmesan') || gratesFreely(p)) {
    out.push(...item('grater', 'grater', place.overPlate));
    const [x, y] = place.overPlate;
    const inHand = p.hold?.item === 'parmesan' || !p.lastRubKey;
    out.push(...(inHand ? item('parmesan') : b.thing('parmesan', put('parmesan', [x - 1, y + 10 + byKeys(b)]))));
  }
  const [basilX, basilY] = place.items.basil;
  out.push(put('shadow.standing', [basilX + 5, basilY + 28]));
  // The next leaf to pick is the plant's too, until it is in the hand: one line goes around them all.
  const left = leavesLeft(p);
  const picked = left > 0 && (p.hold?.item === 'basil' || b.slidTo('basil', place.items.basil) !== null);
  const leaves = Array.from({ length: picked ? left - 1 : left }, (_, i) =>
    put(`leaf.${i + 1}`, leafAt(orientation, i)),
  );
  out.push(...b.thing('basil', put('basil', place.items.basil), ...leaves));
  if (picked) out.push(...item('basil', `leaf.${left}`, leafAt(orientation, left - 1)));
  out.push(...item('oil'));
  return out;
}

/** The plate of this step, with the parmesan and the basil the player has put on it, and the shine of the oil at the end. */
function dish(b: Bench, [x, y]: Point): ScreenCommand[] {
  const { p, put } = b;
  const out = plate(b, p.step === 1 ? 'pasta' : 'sauce', [x, y]);
  const oiled = p.step === 3 && p.phase !== 'cook';
  if (oiled) out.push(put('shine', [x, y]));
  FLAKES.slice(0, p.flakes * FLAKES_A_STROKE).forEach(([dx, dy], i) => {
    out.push(put(`flake.${(i % 2) + 1}`, [x + dx, y + dy]));
  });
  // The last leaf of the plant is picked first.
  const leaves = p.step === 3 ? LEAVES_ON_PLATE.length - leavesLeft(p) : 0;
  LEAVES_ON_PLATE.slice(0, leaves).forEach(([dx, dy], i) => {
    out.push(put(`leaf.${LEAVES_ON_PLATE.length - i}`, [x + dx, y + dy]));
  });
  if (oiled) out.push(put('shine.top', [x, y]));
  return out;
}

export const SPAGHETTI_SCENE: RecipeScene = {
  cook: (b) => [pasta, sauce, finish][b.p.step - 1]!(b),
  dish,
  bite: 'bite',
  surprise: 'the pot boils over',
};

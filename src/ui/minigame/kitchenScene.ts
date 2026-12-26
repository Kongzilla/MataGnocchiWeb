import { poseFrameAt } from '../../render/animation';
import type { Appearance } from '../../render/appearance';
import { composeAppearance } from '../../render/compose';
import type { Recolor } from '../../render/palette';
import type { Point } from '../../render/sprite';
import type { CookedStep } from '../../sim';
import { COOK, KITCHEN_LAYOUT, KITCHEN_SIZES, STAGE_LAYOUT } from '../constants';
import { GAME_ASSETS } from '../scene';
import type { ScreenCommand } from '../scene';
import { cookKey, cookView, gratesFreely, plateBar, settle, taskNow } from './cooking';
import type { CookPlay, CookView } from './cooking';
import type { GameRules, StageDraw } from './game';
import { slideAt } from './gestures';
import { kitchenHit, kitchenHold, kitchenTap, inHandAt, leafAt, leavesLeft } from './kitchenHands';
import { SPAGHETTI } from './recipes';
import type { KitchenItem } from './recipes';
import { FOCUSED, placer, stageSprite, tiled, wallTop } from './stageScene';

// The kitchen's stage (milestone 12), as a list of sprites in stage pixels, back to front: the wall, the pet, the
// worktop over its feet, what cooks, what to use, the word or the plate's bar, Back. Pure: the DOM draws the list.

/** What waits for the player blinks, like in the board games, but in a yellow that shows on the brown worktop. */
const LIT: Recolor = { k: 'y' };
/** Where each leaf of basil falls on the plate, from the plate's corner. */
const LEAVES_ON_PLATE: readonly Point[] = [
  [28, 7],
  [47, 11],
  [36, 16],
];
const FLAKES_A_STROKE = 2;
/** The parmesan, spread evenly over the food from the first strokes on (steps of the plastic ratio: no two flakes fall together). */
const FLAKES: readonly Point[] = Array.from({ length: COOK.flakesMax * FLAKES_A_STROKE }, (_, i) => {
  const far = Math.sqrt((0.5 + i * 0.7549) % 1);
  const angle = 2 * Math.PI * ((i * 0.5698) % 1);
  return [Math.round(42 + 26 * far * Math.cos(angle)), Math.round(15 + 7 * far * Math.sin(angle))];
});
/** How far a tool moves at each stroke from the keyboard. */
const KEY_STROKE = 6;
/** The bar: its icon, its first point, and from one point to the next. */
const BAR = { icon: [3, 2], points: [17, 3], step: 11, half: 5 } as const;

/** The pet as it looks outside, awake and free, in the pose of the moment. */
function petCommands(view: CookView, draw: StageDraw): ScreenCommand[] {
  const { layout, pet, realNow, assets = GAME_ASSETS } = draw;
  const look: Appearance = {
    ...pet,
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    actionLengthMs: undefined,
    shaking: false,
    sneezing: false,
  };
  const happy = view.plateMs !== null && view.plateMs < COOK.petReactMs;
  const name = view.boilingOver ? 'surprised' : view.waits === 'pet' ? 'bite' : happy ? 'happy' : 'watch';
  const anim = assets.animations.get(`pose.cooking.${name}`);
  if (!anim) throw new Error(`Missing pose.cooking.${name}`);
  const pose = poseFrameAt(anim, happy ? realNow - view.plateMs! : 0, realNow);
  const lit = view.waits === 'pet' && view.lit ? LIT : null;
  const place = KITCHEN_LAYOUT[layout.orientation];
  const origin = view.waits === 'pet' ? place.petEats : place.pet;
  return composeAppearance(look, pose, assets.library, origin).map(({ layer, ...c }) =>
    lit ? { ...c, recolor: { ...c.recolor, ...lit } } : c,
  );
}

/** The first item of the next step, in the hand at a plate, already shows that step: where it goes. */
function showsNext(p: CookPlay, held: boolean): CookPlay {
  return held && p.phase === 'plate' ? { ...p, phase: 'cook', step: (p.step + 1) as CookedStep, task: 0, count: 0 } : p;
}

/** What the pet that eats from the plate has over it: its arms, and what it is slurping. */
const overPlate = ({ sprite: { name } }: ScreenCommand) =>
  name.startsWith('gnocchi.arms') || name.startsWith('prop.cooking.strand');

/** Everything on the stage, back to front. */
export function kitchenCommands(play: CookPlay, draw: StageDraw): ScreenCommand[] {
  const { layout, realNow, assets } = draw;
  const { orientation } = layout;
  // An item turned with the phone is back home, whatever the last event said.
  const hold = play.hold?.orientation === orientation ? play.hold : null;
  const p = showsNext(settle(play, realNow), hold !== null);
  const view = cookView(p, realNow);
  const place = KITCHEN_LAYOUT[orientation];
  const at = placer(assets);
  const lit = (item: CookView['waits']): Recolor | null => (view.waits === item && view.lit ? LIT : null);
  const put = (id: string, [x, y]: Point, recolor: Recolor | null = null) => at(`cooking.${id}`, x, y, recolor);
  /** Tilted over a target, its middle on the target's far edge, while it pours. */
  const over = (id: string, [x, y]: Point, width: number): ScreenCommand => {
    const s = stageSprite(`cooking.${id}`, assets);
    return put(id, [x + Math.floor((width - s.width) / 2), Math.max(place.top + 2, y - Math.floor(s.height / 2))]);
  };

  const inHand: ScreenCommand[] = [];
  /** An item where it is now: in the hand (over everything), sliding back, or where it lies. */
  const item = (name: KitchenItem, id: string = name, home: Point = place.items[name]): ScreenCommand[] => {
    if (hold?.item === name) {
      inHand.push(put(id, inHandAt(hold)));
      return [];
    }
    const slid = p.slide?.item === name ? slideAt(p.slide, home, realNow) : null;
    return [put(id, slid ?? home, lit(name))];
  };
  /** The keyboard's strokes move the spoon sideways, and the parmesan up and down the grater. */
  const byKeys = p.lastRubKey === 'ArrowLeft' ? -KEY_STROKE : KEY_STROKE;
  const spoon = (): ScreenCommand[] => {
    if (hold?.item === 'spoon' || !p.lastRubKey) return item('spoon');
    const [x, y] = place.items.spoon;
    return [put('spoon', [x + byKeys, y], lit('spoon'))];
  };
  const parmesan = (): ScreenCommand[] => {
    if (hold?.item === 'parmesan' || !p.lastRubKey) return item('parmesan');
    const [x, y] = place.overPlate;
    return [put('parmesan', [x - 1, y + 10 + byKeys], lit('parmesan'))];
  };
  const { result } = view;
  /** The step's last result still shows: its scene stays until the plate comes. */
  const cooks = p.phase === 'cook' || result !== null;
  const task = p.phase === 'cook' ? p.task : Number.POSITIVE_INFINITY;
  const waitsFor = p.phase === 'cook' ? taskNow(p) : null;
  const serves = result === null && waitsFor?.kind === 'drag' && waitsFor.onto === 'plate';

  const pet = petCommands(view, draw);
  const eats = view.waits === 'pet';
  const out = tiled('cooking.wall', wallTop('cooking.wall', draw), draw);
  if (!eats) out.push(...pet);
  out.push(...tiled('cooking.worktop', place.top, draw), ...tiled('cooking.edge', place.top, draw, true));
  // Up on the worktop, behind the plate.
  if (eats) out.push(...pet.filter((c) => !overPlate(c)));

  if (cooks && p.step < 3) {
    out.push(
      put(`hob.${task >= (p.step === 1 ? 2 : 3) ? 'on' : 'off'}`, place.hob),
      put('knob', place.items.knob, lit('knob')),
    );
  }
  if (cooks && p.step === 1) {
    const pot = view.boilingOver ? 'foam' : task < 1 ? 'empty' : task < 3 ? 'water' : 'pasta';
    if (serves) out.push(put('plate.empty', place.serve));
    if (result === 'pot')
      out.push(put('plate.pasta', place.serve), over('pot.empty', place.serve, KITCHEN_SIZES.plate[0]));
    else out.push(...item('pot', `pot.${pot}`));
    if (task < 1) out.push(...item('jug'));
    if (task < 3) out.push(...item('pasta'));
    if (result === 'jug') out.push(over('jug.pour', place.items.pot, KITCHEN_SIZES.pot[0]));
  } else if (cooks && p.step === 2) {
    if (serves) out.push(put('plate.pasta', place.serve));
    if (result === 'pan')
      out.push(put('plate.sauce', place.serve), over('pan.empty', place.serve, KITCHEN_SIZES.plate[0]));
    else out.push(...item('pan', `pan.${task < 2 ? 'empty' : 'sauce'}`));
    if (task < 2) out.push(...item('can', 'can', task < 1 ? place.items.can : place.overPan));
    if (result === 'can') out.push(over('can.pour', place.items.pan, KITCHEN_SIZES.pan[0]));
    if (task === 3 && result === null) out.push(...spoon());
  } else {
    out.push(...plateFood(p, place.plate, put));
    if (eats) out.push(...pet.filter(overPlate));
    if (p.step === 3 && p.phase === 'cook') {
      if (task < 1) out.push(...item('grater'));
      else if (task < 2 || gratesFreely(p)) out.push(...item('grater', 'grater', place.overPlate), ...parmesan());
      out.push(put('basil', place.items.basil, lit('basil')));
      const left = leavesLeft(p);
      for (let i = 0; i < left - 1; i++) out.push(put('leaf', leafAt(orientation, i), lit('basil')));
      if (left > 0) out.push(...item('basil', 'leaf', leafAt(orientation, left - 1)));
    }
  }

  if (view.offer) {
    if (view.canGoOn) out.push(...item(p.step === 1 ? 'can' : 'grater'));
    out.push(...barCommands(p, view, draw));
    const eat = view.canGoOn ? place.eat : place.eatAlone;
    // Yellow under the keyboard; alone, it blinks. Its letters stay black.
    const yellow = view.waits === 'eat' ? view.lit : view.keyboard === 'eat';
    out.push(put(`eat.${view.offer.cost}`, eat, yellow ? FOCUSED : null));
  }
  if (view.word) {
    const id = `word.${view.word}`;
    out.push(put(id, [place.word[0] - Math.floor(stageSprite(`cooking.${id}`, assets).width / 2), place.word[1]]));
  }
  if (view.clock) out.push(put('clock', [place.word[0] - (KITCHEN_SIZES.clock[0] - 1) / 2, place.word[1]]));
  out.push(...inHand);
  const [backX, backY] = STAGE_LAYOUT[orientation].back;
  out.push(at('boardGames.button.back', backX, backY, view.keyboard === 'back' ? FOCUSED : null));
  return out;
}

/** The plate of this step, with the parmesan and the basil the player has put on it. */
function plateFood(p: CookPlay, [x, y]: Point, put: (id: string, at: Point) => ScreenCommand): ScreenCommand[] {
  const out = [put(p.step === 1 ? 'plate.pasta' : 'plate.sauce', [x, y])];
  for (const [dx, dy] of FLAKES.slice(0, p.flakes * FLAKES_A_STROKE)) out.push(put('flake', [x + dx, y + dy]));
  const leaves = p.step === 3 ? LEAVES_ON_PLATE.length - leavesLeft(p) : 0;
  for (const [dx, dy] of LEAVES_ON_PLATE.slice(0, leaves)) out.push(put('leaf', [x + dx, y + dy]));
  return out;
}

/** The Hunger bar under the plate: what the pet has, what this plate adds, and the star of the finished recipe. */
function barCommands(p: CookPlay, view: CookView, { layout, hunger, assets }: StageDraw): ScreenCommand[] {
  const at = placer(assets);
  const [x, y] = KITCHEN_LAYOUT[layout.orientation].bar;
  const bar = plateBar(hunger?.value ?? 0, hunger?.max ?? 5, p.offers, view.step as CookedStep);
  const [left, top] = [x + BAR.points[0], y + BAR.points[1]];
  const out = [at('cooking.bar', x, y), at('icon.hunger', x + BAR.icon[0], y + BAR.icon[1])];
  for (let i = 0; i < Math.ceil(bar.max); i++) {
    out.push(at('cooking.bar.point', left + i * BAR.step, top));
    for (const half of [0, 1]) {
      const to = i + (half + 1) / 2;
      const id = to <= bar.have ? 'have' : to <= bar.have + bar.gain ? 'gain' : null;
      if (id) out.push(at(`cooking.bar.${id}`, left + i * BAR.step + 1 + half * BAR.half, top + 1));
    }
  }
  // Empty until the recipe is finished, even when an earlier plate already fills the bar up to it.
  const star = stageSprite(view.step === 3 ? 'cooking.star' : 'cooking.star.empty', assets);
  out.push(at(star.name, left + Math.round(bar.star * BAR.step) - star.origin[0], top + 4 - star.origin[1]));
  return out;
}

/** The rules of a dish being cooked. Its play starts with what the plates give, so it has no `start` from a seed alone. */
export const COOKING_RULES: Omit<GameRules<CookPlay>, 'start'> = {
  over: ({ eaten }) => (eaten === null ? null : { recipe: SPAGHETTI.id, step: eaten }),
  key: cookKey,
  tap: kitchenTap,
  hold: kitchenHold,
  isTarget: (play, layout, x, y, realNow) => kitchenHit(play, layout, x, y, realNow) !== null,
  commands: kitchenCommands,
  solution: ({ surprises: { boilOver, bite } }) =>
    [boilOver && 'the pot boils over', bite && `a bite at plate ${bite}`].filter(Boolean).join(', ') || 'no surprise',
};

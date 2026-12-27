import { poseFrameAt } from '../../render/animation';
import type { Appearance } from '../../render/appearance';
import { composeAppearance } from '../../render/compose';
import { FRAME_MS } from '../../render/constants';
import { kitchenRoom } from '../../render/kitchen';
import type { Recolor } from '../../render/palette';
import { haloOf, shineOf } from '../../render/sprite';
import type { Point } from '../../render/sprite';
import type { CookedStep } from '../../sim';
import { COOK, KITCHEN_LAYOUT, KITCHEN_SIZES, STAGE_LAYOUT, STAR_SHINE } from '../constants';
import { GAME_ASSETS } from '../scene';
import type { ScreenCommand } from '../scene';
import { cookKey, cookView, gratesFreely, isDone, plateBar, settle, taskNow } from './cooking';
import type { CookPlay, CookView } from './cooking';
import type { GameRules, StageDraw } from './game';
import { slideAt } from './gestures';
import { kitchenHit, kitchenHold, kitchenTap, inHandAt, leafAt, leavesLeft } from './kitchenHands';
import { SPAGHETTI } from './recipes';
import type { KitchenItem } from './recipes';
import { NOTHING_AROUND } from './stage';
import { FOCUSED, placer, stageSprite } from './stageScene';

// The kitchen's stage (milestone 12), as a list of sprites in stage pixels, back to front: the wall, the pet, the
// worktop over its feet, what cooks, what to use, the word or the plate's bar, Back. Pure: the DOM draws the list.

/** What waits for the player blinks, like in the board games: a yellow line around it, under it. */
const halo = ({ sprite, x, y }: ScreenCommand): ScreenCommand => ({
  sprite: haloOf(sprite),
  x: x - 1,
  y: y - 1,
  recolor: null,
});
/** The shadow of each thing that leaves its place, from its corner, and how much further it falls once in the hand. */
const SHADOWS: Readonly<
  Record<'jug' | 'pasta' | 'pot' | 'pan' | 'can' | 'grater' | 'parmesan' | 'oil', [string, Point]>
> = {
  jug: ['standing', [2, 26]],
  pasta: ['pasta', [3, 3]],
  pot: ['pot', [7, 31]],
  pan: ['pot', [7, 18]],
  can: ['standing', [2, 32]],
  grater: ['standing', [1, 32]],
  parmesan: ['small', [5, 13]],
  oil: ['small', [1, 33]],
};
/** Where each stream starts, from the corner of what is tipped. */
const STREAM_FROM: Readonly<Record<string, Point>> = {
  'stream.water': [-1, 14],
  'stream.sauce': [2, 18],
  'stream.oil': [1, 24],
};
const IN_HAND: Point = [3, 5];
/** How far to the side the jug and the can stand while they pour. */
const ASIDE = 13;
/** The bottle of oil is held this far above the plate, so its thin stream shows. */
const OIL_ABOVE = 32;
/** What is on the stove stands on it, with no shadow of its own. */
const ON_STOVE: readonly string[] = ['pot', 'pan'];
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
  const name = view.surprise ? 'surprised' : view.waits === 'pet' ? 'bite' : happy ? 'happy' : 'watch';
  const anim = assets.animations.get(`pose.cooking.${name}`);
  if (!anim) throw new Error(`Missing pose.cooking.${name}`);
  const pose = poseFrameAt(anim, happy ? realNow - view.plateMs! : 0, realNow);
  const place = KITCHEN_LAYOUT[layout.orientation];
  const origin = view.waits === 'pet' ? place.petEats : place.pet;
  return composeAppearance(look, pose, assets.library, origin).map(({ layer, ...c }) => c);
}

/** The first item of the next step, in the hand at a plate, already shows that step: where it goes. */
function showsNext(p: CookPlay, held: boolean): CookPlay {
  return held && p.phase === 'plate' ? { ...p, phase: 'cook', step: (p.step + 1) as CookedStep, task: 0, count: 0 } : p;
}

/** What the pet that eats slurps, over the plate. */
const isStrand = ({ sprite: { name } }: ScreenCommand) => name.startsWith('prop.cooking.strand');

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
  const frame = (Math.floor(realNow / FRAME_MS) % 2) + 1;
  const put = (id: string, [x, y]: Point, recolor: Recolor | null = null) => at(`cooking.${id}`, x, y, recolor);
  /** Something that can wait for the player: lit from behind when it blinks. */
  const thing = (item: CookView['waits'], ...commands: ScreenCommand[]): ScreenCommand[] =>
    view.waits === item && view.lit ? [...commands.map(halo), ...commands] : commands;
  const shadowOf = (name: KitchenItem, [x, y]: Point, [dx, dy]: Point = [0, 0]): ScreenCommand[] => {
    const [id, [left, top]] = SHADOWS[name as keyof typeof SHADOWS] ?? [null, [0, 0]];
    return id ? [put(`shadow.${id}`, [x + left + dx, y + top + dy])] : [];
  };
  const plate = (food: string, [x, y]: Point) => [put('shadow.plate', [x + 3, y + 12]), put(`plate.${food}`, [x, y])];
  /** Turned over a target, its middle on the target's far edge, or `aside` of it. */
  const over = (id: string, [x, y]: Point, width: number, aside = 0, above?: number): ScreenCommand => {
    const s = stageSprite(`cooking.${id}`, assets);
    const left = x + Math.floor((width - s.width) / 2) + aside;
    return put(id, [left, above ? y - above : Math.max(place.top + 2, y - Math.floor(s.height / 2))]);
  };

  /** Tipped on the right of a target, so what falls from its left end goes in the middle. */
  const pours = (id: string, stream: string, onto: Point, width: number, above?: number): ScreenCommand[] => {
    const tipped = over(id, onto, width, ASIDE, above);
    const [dx, dy] = STREAM_FROM[stream]!;
    return [put(stream, [tipped.x + dx, tipped.y + dy]), tipped];
  };

  /** Where an item is on its way back to its place; null once it is home, though the play still holds its slide. */
  const slidTo = (name: KitchenItem, home: Point): Point | null =>
    p.slide?.item === name ? slideAt(p.slide, home, realNow) : null;
  const inHand: ScreenCommand[] = [];
  /** The bubbles, over what cooks. */
  const inPot: ScreenCommand[] = [];
  /** An item where it is now: in the hand (over everything), sliding back, or where it lies. */
  const item = (name: KitchenItem, id: string = name, home: Point = place.items[name]): ScreenCommand[] => {
    if (hold?.item === name) {
      const at = inHandAt(hold);
      inHand.push(...shadowOf(name, at, IN_HAND), put(id, at));
      return [];
    }
    const slid = slidTo(name, home);
    return [...(ON_STOVE.includes(name) ? [] : shadowOf(name, slid ?? home)), ...thing(name, put(id, slid ?? home))];
  };
  /** The keyboard's strokes move the spoon sideways, and the parmesan up and down the grater. */
  const byKeys = p.lastRubKey === 'ArrowLeft' ? -KEY_STROKE : KEY_STROKE;
  const spoon = (): ScreenCommand[] => {
    if (hold?.item === 'spoon' || !p.lastRubKey) return item('spoon');
    const [x, y] = place.items.spoon;
    return thing('spoon', put('spoon', [x + byKeys, y]));
  };
  const parmesan = (): ScreenCommand[] => {
    if (hold?.item === 'parmesan' || !p.lastRubKey) return item('parmesan');
    const [x, y] = place.overPlate;
    return thing('parmesan', put('parmesan', [x - 1, y + 10 + byKeys]));
  };
  const { result } = view;
  /** The step's last result still shows: its scene stays until the plate comes. */
  const cooks = p.phase === 'cook' || result !== null;
  const done = (id: string) => isDone(p, id);
  const waitsFor = p.phase === 'cook' ? taskNow(p) : null;
  const serves = result === null && waitsFor?.kind === 'drag' && waitsFor.onto === 'serve';

  const pet = petCommands(view, draw);
  const eats = view.waits === 'pet';
  const { wall, worktop } = kitchenRoom({ ...layout, top: place.top }, draw.around ?? NOTHING_AROUND);
  const room = (sprite: typeof wall, y: number): ScreenCommand => ({
    sprite,
    x: 0 - sprite.origin[0],
    y: y - sprite.origin[1],
    recolor: null,
  });
  const [oil, wine] = place.shelves;
  const out = [room(wall, 0), put('shelf.oil', oil), put('shelf.wine', wine)];
  if (!eats) out.push(...pet);
  out.push(room(worktop, place.top));
  const [petX, petY] = eats ? place.petEats : place.pet;
  out.push(put('shadow.pet', [petX - 15, eats ? petY - 3 : place.top + 1]));
  // Up on the worktop, behind the plate: its light first, so it stays around the whole pet.
  if (eats) {
    const body = pet.filter((c) => !isStrand(c));
    out.push(...(view.lit ? body.map(halo) : []), ...body);
  }

  if (cooks && p.step < 3) {
    const on = done('heat');
    out.push(
      put(`shadow.hob.${orientation}`, [place.hob[0] + 4, place.hob[1] + 4]),
      put(`hob.${orientation}`, place.hob),
      put(on ? `burner.on.${frame}` : 'burner.off', place.burner),
    );
    // The knob turns as soon as it is tapped.
    out.push(...thing('knob', put(on ? 'knob.on' : 'knob', place.items.knob)));
    const [cooker, over, bubbles]: [Point, Point, string] =
      p.step === 1 ? [place.items.pot, [8, 8], 'boil'] : [place.items.pan, [8, 6], 'simmer'];
    const name = p.step === 1 ? 'pot' : 'pan';
    const onStove = result !== name && hold?.item !== name && !slidTo(name, cooker);
    if (on && onStove && !view.surprise) {
      inPot.push(put(`${bubbles}.${frame}`, [cooker[0] + over[0], cooker[1] + over[1]]));
    }
  }
  if (cooks && p.step === 1) {
    const pot = view.surprise ? 'foam' : !done('water') ? 'empty' : !done('pasta') ? 'water' : 'pasta';
    if (serves) out.push(...plate('empty', place.serve));
    if (result === 'pot')
      out.push(...plate('pasta', place.serve), over('pot.pour', place.serve, KITCHEN_SIZES.plate[0]));
    else out.push(...item('pot', `pot.${pot}`), ...inPot);
    if (!done('water')) out.push(...item('jug'));
    if (!done('pasta')) out.push(...item('pasta'));
    if (result === 'jug') out.push(...pours('jug.pour', 'stream.water', place.items.pot, KITCHEN_SIZES.pot[0]));
  } else if (cooks && p.step === 2) {
    if (serves) out.push(...plate('pasta', place.serve));
    if (result === 'pan')
      out.push(...plate('sauce', place.serve), over('pan.pour', place.serve, KITCHEN_SIZES.plate[0]));
    else out.push(...item('pan', `pan.${done('open') ? 'sauce' : 'empty'}`), ...inPot);
    if (!done('open')) out.push(...item('can', 'can', done('can') ? place.overPan : place.items.can));
    if (result === 'can') out.push(...pours('can.pour', 'stream.sauce', place.items.pan, KITCHEN_SIZES.pan[0]));
    if (view.now === 'stir' && result === null) out.push(...spoon());
  } else {
    out.push(...plateFood(p, place.plate, put));
    if (eats) out.push(...pet.filter(isStrand));
    if (result === 'oil') {
      out.push(...pours('oil.pour', 'stream.oil', place.plate, KITCHEN_SIZES.plate[0], OIL_ABOVE));
    }
    if (p.step === 3 && p.phase === 'cook') {
      if (!done('grater')) out.push(...item('grater'));
      else if (!done('parmesan') || gratesFreely(p))
        out.push(...item('grater', 'grater', place.overPlate), ...parmesan());
      const [basilX, basilY] = place.items.basil;
      out.push(put('shadow.standing', [basilX + 5, basilY + 28]));
      // The next leaf to pick is the plant's too, until it is in the hand: one line goes around them all.
      const left = leavesLeft(p);
      const picked = left > 0 && (hold?.item === 'basil' || slidTo('basil', place.items.basil) !== null);
      const leaves = Array.from({ length: picked ? left - 1 : left }, (_, i) =>
        put(`leaf.${i + 1}`, leafAt(orientation, i)),
      );
      out.push(...thing('basil', put('basil', place.items.basil), ...leaves));
      if (picked) out.push(...item('basil', `leaf.${left}`, leafAt(orientation, left - 1)));
      out.push(...item('oil'));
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

/** The plate of this step, with the parmesan and the basil the player has put on it, and the shine of the oil at the end. */
function plateFood(p: CookPlay, [x, y]: Point, put: (id: string, at: Point) => ScreenCommand): ScreenCommand[] {
  const out = [put('shadow.plate', [x + 3, y + 12]), put(p.step === 1 ? 'plate.pasta' : 'plate.sauce', [x, y])];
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
  const lit = at(star.name, left + Math.round(bar.star * BAR.step) - star.origin[0], top + 4 - star.origin[1]);
  out.push(lit);
  if (view.step === 3) out.push(...starShine(lit, view.plateMs ?? 0));
  return out;
}

/** The star of the finished recipe: a thin white shine crosses it from left to right, again and again (9.8). */
function starShine(star: ScreenCommand, plateMs: number): ScreenCommand[] {
  const { afterMs, sweepMs, everyMs, width } = STAR_SHINE;
  const ms = (plateMs - afterMs) % everyMs;
  if (ms < 0 || ms >= sweepMs) return [];
  const { sprite } = star;
  // It leans, so it starts further left than the bottom row's edge.
  const from = -width - Math.floor(sprite.height / 2);
  const at = from + 1 + Math.floor((ms / sweepMs) * (sprite.width - from - 1));
  return [{ ...star, sprite: shineOf(sprite, at, width) }];
}

/** The rules of a dish being cooked. Its play starts with what the plates give, so it has no `start` from a seed alone. */
export const COOKING_RULES: Omit<GameRules<CookPlay>, 'start'> = {
  over: ({ eaten }) => (eaten === null ? null : { recipe: SPAGHETTI.id, step: eaten }),
  key: cookKey,
  tap: kitchenTap,
  hold: kitchenHold,
  isTarget: (play, layout, x, y, realNow) => kitchenHit(play, layout, x, y, realNow) !== null,
  commands: kitchenCommands,
  solution: ({ surprises: { own, bite } }) =>
    [own && 'the pot boils over', bite && `a bite at plate ${bite}`].filter(Boolean).join(', ') || 'no surprise',
};

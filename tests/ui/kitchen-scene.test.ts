import { describe, expect, it } from 'vitest';
import { gameFaceAppearance, petRecolor } from '../../src/render/appearance';
import type { Appearance } from '../../src/render/appearance';
import { spriteColor } from '../../src/render/sprite';
import { LIBRARY } from '../../src/render/sprites';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim';
import type { CookedDish, Recipe } from '../../src/sim';
import { DISH_SIZES, DRAG, KITCHEN_LAYOUT, KITCHEN_SIZES, STAGE_SIZE, STAR_SHINE } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import { cookView, settle, startCooking, tasksOf } from '../../src/ui/minigame/cooking';
import type { CookPlay } from '../../src/ui/minigame/cooking';
import { stageGame } from '../../src/ui/minigame/game';
import { kitchenHit, petEatsAt } from '../../src/ui/minigame/kitchenHands';
import { RECIPE_RULES } from '../../src/ui/minigame/kitchenScene';
import type { ScreenCommand } from '../../src/ui/scene';
import {
  CALM,
  COOKABLE,
  YOUNG,
  atPlate,
  cook,
  cookUntil,
  down,
  drag,
  gesture,
  grate,
  middle,
  move,
  ready,
  rub,
  seedWith,
  up,
  waiting,
} from './kitchen';
import { ORIENTATIONS, WIDEST_PET, backAt, isPet, layoutOf, named, painted } from './stage';

// The kitchen's stage (milestone 12): what is drawn where, and what a press hits.

const draw = (p: CookPlay, t: number, o: Orientation, pet: Appearance = WIDEST_PET) =>
  RECIPE_RULES.commands(p, { layout: layoutOf(o), pet, realNow: t, hunger: { value: 1, max: 5 } });
const names = (c: readonly ScreenCommand[]) => new Set(c.map((x) => x.sprite.name));
const isRoom = named('cooking.wall', 'cooking.worktop');
/** What must always be readable. */
const isFront = named(
  'cooking.word.',
  'cooking.eat.',
  'cooking.bar',
  'cooking.star',
  'icon.',
  'boardGames.button.',
  'cooking.clock',
);

const boxesMeet = (a: ScreenCommand, b: ScreenCommand) =>
  a.x < b.x + b.sprite.width &&
  b.x < a.x + a.sprite.width &&
  a.y < b.y + b.sprite.height &&
  b.y < a.y + a.sprite.height;

/** Every moment of a whole recipe: what waits, then the middle of each gesture's result. */
function moments(recipe: Recipe, seed: number, o: Orientation): [string, CookPlay, number][] {
  const out: [string, CookPlay, number][] = [];
  let p = cook(recipe, seed);
  let t = 0;
  while (p.eaten === null) {
    t = ready(p, t);
    const { step, phase, waits } = cookView(p, t);
    out.push([`${step} ${phase} ${waits}`, p, t]);
    p = gesture(p, t, layoutOf(o));
    // The wok is tossed twice before it is let go: its result comes later.
    out.push([`${step} ${phase} ${waits}, done`, p, Math.max(t, p.slide?.startedAt ?? 0) + 250]);
  }
  return out;
}
const ALL = COOKABLE.flatMap((recipe) =>
  ORIENTATIONS.flatMap((o) =>
    [seedWith(true, 1), seedWith(false, 2), seedWith(true, 3)].flatMap((seed) =>
      moments(recipe, seed, o).map(([name, p, t]) => ({ name: `${recipe} ${o} ${name}`, recipe, o, p, t })),
    ),
  ),
);

describe('the kitchen', () => {
  it('everything is on the stage', () => {
    for (const { name, o, p, t } of ALL) {
      const [w, h] = STAGE_SIZE[o];
      const off = draw(p, t, o).filter(
        (c) => !isRoom(c) && !isPet(c) && (c.x < 0 || c.y < 0 || c.x + c.sprite.width > w || c.y + c.sprite.height > h),
      );
      expect(names(off), name).toEqual(new Set());
    }
  });

  it('nothing covers the word, the bar, Eat or Back, nor do they cover each other', () => {
    for (const { name, o, p, t } of ALL) {
      const commands = draw(p, t, o);
      const fronts = commands.filter(isFront);
      const front = painted(fronts);
      // Only what comes near: listing every pixel of the big sprites is slow.
      const rest = commands.filter((c) => !isRoom(c) && !isFront(c) && fronts.some((f) => boxesMeet(c, f)));
      const over = rest.filter((c) => [...painted([c])].some((px) => front.has(px)));
      expect(names(over), name).toEqual(new Set());
      const alone = [
        named('cooking.word.'),
        named('cooking.eat.'),
        named('cooking.bar'),
        named('boardGames.button.'),
        named('cooking.clock'),
      ];
      const sizes = alone.map((is) => painted(commands.filter(is)).size);
      const together = painted(commands.filter((c) => alone.some((is) => is(c)))).size;
      expect(together, name).toBe(sizes.reduce((a, b) => a + b, 0));
    }
  });

  it('whatever starts a drag, and Eat, is at least 10 px from the sides', () => {
    for (const o of ORIENTATIONS) {
      const place = KITCHEN_LAYOUT[o];
      const drags = COOKABLE.flatMap((recipe) => ([1, 2, 3] as const).flatMap((s) => tasksOf(recipe, s))).flatMap(
        (t) => (t.kind === 'drag' ? [t.item] : []),
      );
      for (const x of [place.besideMustard[0], place.besideSink[0]]) expect(x).toBeGreaterThanOrEqual(10);
      expect(place.besideSink[0] + KITCHEN_SIZES.jug[0]).toBeLessThanOrEqual(STAGE_SIZE[o][0] - 10);
      for (const item of [...drags, 'parmesan'] as const) {
        const x = place.items[item][0];
        expect(x, `${o} ${item}`).toBeGreaterThanOrEqual(10);
        expect(x + KITCHEN_SIZES[item][0], `${o} ${item}`).toBeLessThanOrEqual(STAGE_SIZE[o][0] - 10);
      }
      for (const [x] of COOKABLE.flatMap((recipe) => [place.dishes[recipe].eat, place.dishes[recipe].eatAlone])) {
        expect(x).toBeGreaterThanOrEqual(10);
        expect(x + KITCHEN_SIZES.eat[0]).toBeLessThanOrEqual(STAGE_SIZE[o][0] - 10);
      }
    }
  });

  it('only what blinks answers, and Eat at a plate', () => {
    for (const { name, o, p, t } of ALL) {
      const { waits, canGoOn } = cookView(p, t);
      const allowed = new Set<string | null>([null, 'back', waits]);
      if (canGoOn) allowed.add('eat');
      const [w, h] = STAGE_SIZE[o];
      const hits = new Set<string | null>();
      for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) hits.add(kitchenHit(p, layoutOf(o), x, y, t));
      expect(
        [...hits].filter((hit) => !allowed.has(hit)),
        name,
      ).toEqual([]);
      if (waits) expect(hits, name).toContain(waits);
    }
  });

  it.each([2, 2.5, 3, 5])('what blinks answers over at least 48 css px, at scale %d', (scale) => {
    const need = DRAG.touchCss / scale;
    for (const { name, o, p, t } of ALL) {
      const { waits } = cookView(p, t);
      if (!waits || waits === 'pet' || waits === 'eat') continue;
      const [x, y] = waiting(p, t, layoutOf(o));
      const layout = { ...layoutOf(o), scale };
      const reach = (dx: number, dy: number) => {
        let n = 0;
        while (kitchenHit(p, layout, x + n * dx, y + n * dy, t) === waits) n++;
        return n;
      };
      expect(reach(1, 0) + reach(-1, 0) - 1, name).toBeGreaterThanOrEqual(need);
      expect(reach(0, 1) + reach(0, -1) - 1, name).toBeGreaterThanOrEqual(need);
    }
  });

  it('the Back button answers at every step', () => {
    for (const { name, o, p, t } of ALL) {
      const [x, y] = backAt(o);
      expect(RECIPE_RULES.tap(p, layoutOf(o), x, y, t), name).toBe('cancel');
      expect(names(draw(p, t, o)), name).toContain('boardGames.button.back');
    }
  });

  it.each(ORIENTATIONS)('the plate, the bar and Eat hide once the next item is used, %s', (o) => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(1), layoutOf(o));
    const shown = [...names(draw(p, t, o))];
    expect(shown).toEqual(
      expect.arrayContaining(['cooking.plate.pasta', 'cooking.eat.1', 'cooking.bar', 'cooking.can']),
    );
    const after = [...names(draw(gesture(p, t, layoutOf(o)), t + 100, o))];
    expect(after.filter((n) => /plate|eat|bar|star/.test(n))).toEqual([]);
  });
});

/** The first and the last row of the sauce on the plate to eat: what the two plates don't share. */
function sauceRows(o: Orientation): [number, number] {
  const plate = (step: 1 | 2) => {
    const at = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(step), layoutOf(o));
    return draw(at.p, at.t, o).find(named('cooking.plate.'))!;
  };
  const [bare, sauced] = [plate(1), plate(2)];
  const color = ({ sprite: { rows, colors } }: ScreenCommand, x: number, y: number) =>
    colors?.[rows[y]![x]!] ?? rows[y]![x]!;
  const rows = sauced.sprite.rows.flatMap((row, y) =>
    [...row].some((_, x) => color(sauced, x, y) !== color(bare, x, y)) ? [y] : [],
  );
  return [sauced.y + Math.min(...rows), sauced.y + Math.max(...rows)];
}

describe('what is put over the pan or the plate', () => {
  const place = KITCHEN_LAYOUT;
  const found = (p: CookPlay, t: number, o: Orientation, id: string) =>
    draw(p, t, o).find((c) => c.sprite.name === `cooking.${id}`)!;

  it.each(ORIENTATIONS)('stands in the middle of it, %s', (o) => {
    const centre = ([x]: readonly [number, number], [w]: readonly [number, number]) => x + w / 2;
    expect(centre(place[o].overPan, KITCHEN_SIZES.can)).toBe(centre(place[o].items.pan, KITCHEN_SIZES.pan));
    expect(centre(place[o].overPlate, KITCHEN_SIZES.grater)).toBe(
      centre(place[o].dishes.spaghetti.dish, DISH_SIZES.spaghetti),
    );
    for (const [waits, id, at] of [
      ['can', 'can', place[o].overPan],
      ['parmesan', 'grater', place[o].overPlate],
    ] as const) {
      const { p, t } = cookUntil(
        startCooking(CALM, 0, YOUNG, 'spaghetti'),
        (q, now) => cookView(q, now).phase === 'cook' && cookView(q, now).waits === waits,
        layoutOf(o),
      );
      // Once it has glided there from the finger.
      const { x, y } = found(p, t + DRAG.slideBackMs, o, id);
      expect([x, y]).toEqual([...at]);
      if (id === 'grater') {
        // Its base stands at the middle of the sauce.
        const [top, bottom] = sauceRows(o);
        expect(Math.abs(y + KITCHEN_SIZES.grater[1] - 1 - (top + bottom) / 2)).toBeLessThanOrEqual(2);
      }
    }
  });

  it.each(ORIENTATIONS)('the jug and the can stand aside while they pour, and what falls goes in, %s', (o) => {
    for (const [waits, tipped, stream, into] of [
      ['jug', 'jug.pour', 'stream.water', 'pot'],
      ['can', 'can.pour', 'stream.sauce', 'pan'],
    ] as const) {
      const { p, t } = cookUntil(
        startCooking(CALM, 0, YOUNG, 'spaghetti'),
        (q, now) => cookView(q, now).waits === waits && (waits === 'jug' || cookView(q, now).word === 'open'),
        layoutOf(o),
      );
      const poured = gesture(p, t, layoutOf(o));
      const middleOf = (id: string) => {
        const c = found(poured, t + 300, o, id);
        return c.x + c.sprite.width / 2;
      };
      const middle = place[o].items[into][0] + KITCHEN_SIZES[into][0] / 2;
      expect(middleOf(tipped) - middle, tipped).toBeGreaterThanOrEqual(6);
      expect(Math.abs(middleOf(stream) - middle), stream).toBeLessThanOrEqual(6);
    }
  });

  it.each([
    [1, 'can', 'cooking.pan.empty', 'cooking.word.add'],
    [2, 'grater', 'cooking.plate.sauce', 'cooking.word.grate'],
  ] as const)(
    'at plate %i, taking the %s shows where it goes, and letting it go brings the plate back',
    (step, item, onto, word) => {
      for (const o of ORIENTATIONS) {
        const l = layoutOf(o);
        const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(step), l);
        const [x, y] = middle(item, l);
        const held = move(down(p, [x, y], t, l), [x - 2, y - 2], t, l);
        const seen = [...names(draw(held, t, o))];
        expect(seen).toEqual(expect.arrayContaining([onto, word, `cooking.${item}`]));
        expect(seen.filter((n) => /eat|bar|star/.test(n))).toEqual([]);
        const back = [...names(draw(up(held, [x, y], t, l), t + 1000, o))];
        expect(back).toEqual(expect.arrayContaining([`cooking.eat.1`, 'cooking.bar']));
      }
    },
  );

  it('the grater and the parmesan go as soon as enough is grated and the parmesan is let go', () => {
    const { p, t } = cookUntil(
      startCooking(CALM, 0, YOUNG, 'spaghetti'),
      (q, at) => cookView(q, at).waits === 'parmesan',
    );
    const tools = (q: CookPlay) => [...names(draw(q, t, 'upright'))].filter((n) => /grater|parmesan/.test(n)).sort();
    const both = ['cooking.grater', 'cooking.parmesan'];
    expect(tools(grate(p, 5, t))).toEqual(both);
    const [x, y] = KITCHEN_LAYOUT.upright.overPlate;
    let q = down(p, middle('parmesan'), t);
    for (let i = 0; i < 9; i++) q = move(q, [x + 11, y + (i % 2 ? 10 : 24)], t);
    expect(cookView(q, t).waits).toBe('basil');
    expect(tools(q)).toEqual(both);
    const free = up(q, [x + 11, y + 24], t);
    expect(tools(free)).toEqual([]);
    // Nor do they come back with a leaf in the hand.
    const [leafX, leafY] = middle('basil');
    expect(tools(move(down(free, [leafX, leafY], t), [leafX, leafY - 30], t))).toEqual([]);
  });
});

it('a clock that stands still takes the place of the word, only during a wait', () => {
  for (const { name, o, p, t } of ALL) {
    const clocks = draw(p, t, o).filter(named('cooking.clock'));
    const { clock, word } = cookView(p, t);
    expect(clocks, name).toHaveLength(clock ? 1 : 0);
    if (clocks[0]) {
      expect(word, name).toBeNull();
      expect(clocks[0].x + 8, name).toBe(KITCHEN_LAYOUT[o].word[0]);
    }
  }
  expect(ALL.some(({ p, t }) => cookView(p, t).clock)).toBe(true);
});

it.each([1, 4])('the star is empty until the recipe is finished, with Hunger at %d', (hunger) => {
  const star = (step: 1 | 2 | 3) => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(step));
    const commands = RECIPE_RULES.commands(p, {
      layout: layoutOf('upright'),
      pet: WIDEST_PET,
      realNow: t,
      hunger: { value: hunger, max: 5 },
    });
    return commands.filter(named('cooking.star')).map((c) => c.sprite.name);
  };
  expect([star(1), star(2), star(3)]).toEqual([['cooking.star.empty'], ['cooking.star.empty'], ['cooking.star']]);
});

it('Eat keeps its black letters when it blinks', () => {
  const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(3));
  const eat = (at: number) => draw(p, at, 'upright').find((c) => c.sprite.name === 'cooking.eat.2')!.recolor;
  expect(eat(t)).toBeNull();
  expect(eat(t + 500)).toMatchObject({ w: 'y' });
  expect(eat(t + 500)).not.toHaveProperty('k');
});

it('the parmesan spreads over the food from the first strokes', () => {
  const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(3));
  const flakes = (n: number) =>
    draw({ ...p, flakes: n }, t, 'upright').filter((c) => c.sprite.name.startsWith('cooking.flake.'));
  const xs = flakes(4).map((c) => c.x);
  expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(20);
  expect(new Set(flakes(24).map((c) => `${c.x},${c.y}`)).size).toBeGreaterThan(40);
  // The flakes already there don't move.
  expect(flakes(9).slice(0, 8)).toEqual(flakes(4));
});

it.each(ORIENTATIONS)('the oil pours from the side onto the food, which shines from then on, %s', (o) => {
  const { p, t } = cookUntil(
    startCooking(CALM, 0, YOUNG, 'spaghetti'),
    (q, at) => cookView(q, at).waits === 'oil',
    layoutOf(o),
  );
  const seen = (q: CookPlay, at: number) => draw(q, at, o);
  const now = [...names(seen(p, t))];
  expect(now.filter((n) => /cooking\.(leaf|oil|shine)/.test(n)).sort()).toEqual([
    'cooking.leaf.1',
    'cooking.leaf.2',
    'cooking.leaf.3',
    'cooking.oil',
  ]);
  const poured = gesture(p, t, layoutOf(o));
  const commands = seen(poured, t + 300);
  const one = (id: string) => commands.find((c) => c.sprite.name === `cooking.${id}`)!;
  const [bottle, stream, plate, shine] = [one('oil.pour'), one('stream.oil'), one('plate.sauce'), one('shine')];
  const middle = plate.x + plate.sprite.width / 2;
  expect(bottle.x + bottle.sprite.width / 2 - middle).toBeGreaterThanOrEqual(6);
  expect(Math.abs(stream.x + stream.sprite.width / 2 - middle)).toBeLessThanOrEqual(8);
  // It falls in the food, and all the shine is on the dish.
  const dish = painted([plate, ...commands.filter(named('cooking.leaf.', 'cooking.flake.'))]);
  expect([...painted([stream])].some((px) => dish.has(px))).toBe(true);
  expect([...painted([shine, one('shine.top')])].filter((px) => !dish.has(px))).toEqual([]);
  expect(names(seen(poured, ready(poured, t)))).toContain('cooking.shine');
});

it('the parmesan and the basil reach the top of the sauce', () => {
  const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(3));
  const commands = draw({ ...p, flakes: 24 }, t, 'upright');
  const [top, bottom] = sauceRows('upright');
  const flakes = commands.filter(named('cooking.flake.')).map((c) => c.y);
  expect(Math.min(...flakes) - top).toBeLessThanOrEqual(3);
  expect(Math.max(...flakes)).toBeLessThanOrEqual(bottom);
  const leaves = commands.filter(named('cooking.leaf.')).map((c) => c.y + c.sprite.height / 2);
  expect(leaves).toHaveLength(3);
  for (const y of leaves) expect(y).toBeLessThan((top + bottom) / 2);
});

describe('the pet behind the worktop', () => {
  const looks: Appearance[] = PET_TYPES.flatMap((petType) =>
    [null, ...HAIR_STYLES].flatMap((hair) =>
      ([null, 'green', 'fever'] as const).map((ill) => ({
        ...gameFaceAppearance(WIDEST_PET, null),
        petType,
        hair,
        recolor: petRecolor(petType, ill),
        statuses: { ...WIDEST_PET.statuses, ill },
      })),
    ),
  );

  it.each(ORIENTATIONS)('its feet are hidden, never its eyes or its mouth, %s', (o) => {
    const { top } = KITCHEN_LAYOUT[o];
    const below = (c: ScreenCommand) => c.sprite.rows.some((row, j) => c.y + j >= top && /[^.]/.test(row));
    const states = ALL.filter(
      (s) => s.o === o && /plate|knob|jug$/.test(s.name) && cookView(s.p, s.t).phase !== 'bite',
    );
    for (const pet of looks) {
      for (const { p, t, name } of states) {
        const commands = draw(p, t, o, pet);
        expect(commands.filter(named('gnocchi.legs')).some(below), name).toBe(true);
        expect(names(commands.filter(named('eyes', 'mouth')).filter(below)), name).toEqual(new Set());
      }
    }
    expect(states.length).toBeGreaterThan(5);
  });

  it.each(ORIENTATIONS)('takes its bite behind the plate, its face clear above the food, %s', (o) => {
    const bites = ALL.filter((s) => s.o === o && cookView(s.p, s.t).waits === 'pet');
    expect(bites).toHaveLength(3 * COOKABLE.length);
    const isDish = named('cooking.plate', 'cooking.burger', 'cooking.topBun', 'cooking.bowl');
    for (const { p, t, name, recipe } of bites) {
      // Listed once: the plate is the same for every look, and it is big.
      const dish = draw(p, t, o).filter(isDish);
      const food = painted(dish);
      const held = painted(dish.filter(named('cooking.topBun', 'cooking.bowl')));
      const [middle] = petEatsAt(settle(p, t), o);
      for (const pet of looks) {
        for (const at of [t, t + 500]) {
          const commands = draw(p, at, o, pet);
          const index = (...of: string[]) => commands.findIndex(named(...of));
          const plate = commands.findIndex(isDish);
          expect(index('gnocchi.legs'), name).toBeGreaterThan(index('cooking.worktop'));
          for (const part of ['gnocchi.legs', 'gnocchi.trunk']) {
            expect(plate, `${name} ${part}`).toBeGreaterThan(index(part));
          }
          // Its hands are on the bun or the rice, behind the plate of spaghetti.
          if (recipe !== 'spaghetti') {
            expect(index('gnocchi.arms'), name).toBeGreaterThan(plate);
            const touching = [...painted(commands.filter(named('gnocchi.arms')))].filter((px) => held.has(px));
            const xs = touching.map((px) => Number(`${px}`.split(',')[0]));
            expect(xs.filter((x) => x < middle).length, name).toBeGreaterThan(5);
            expect(xs.filter((x) => x > middle).length, name).toBeGreaterThan(5);
          } else expect(plate, name).toBeGreaterThan(index('gnocchi.arms'));
          // It slurps the pasta: the strand, over the food, ends in it.
          const strand = [...painted(commands.filter(named('prop.cooking.strand')))];
          if (recipe === 'spaghetti') {
            expect(index('prop.cooking.strand'), name).toBeGreaterThan(plate);
            expect(strand.filter((px) => food.has(px)).length, name).toBeGreaterThan(3);
          } else expect(strand, name).toEqual([]);
          // Its face stays clear: only the strand crosses its mouth.
          const face = commands.filter(named('eyes', 'mouth'));
          expect(face.length, name).toBeGreaterThan(0);
          const over = commands
            .slice(plate)
            .filter((c) => !named('prop.cooking.strand')(c) && face.some((f) => boxesMeet(c, f)));
          const hides = (c: ScreenCommand, x: number, y: number) => (c.sprite.rows[y - c.y]?.[x - c.x] ?? '.') !== '.';
          const hidden = [...painted(face)].filter((px) => {
            const [x, y] = px.split(',').map(Number) as [number, number];
            return over.some((c) => hides(c, x, y));
          });
          expect(hidden, name).toEqual([]);
        }
      }
    }
  });

  it('wears the hat, not its béret, its headband or its cane, and keeps its other looks', () => {
    for (const petType of ['artistic', 'active'] as const) {
      const shown = names(
        draw(startCooking(CALM, 0, YOUNG, 'spaghetti'), 0, 'upright', {
          ...WIDEST_PET,
          petType,
          asleep: true,
          shaking: true,
        }),
      );
      expect([...shown]).toContain('prop.cooking.hat');
      expect([...shown].filter((n) => /beret|headband|cane|closed|cross/i.test(n))).toEqual([]);
      expect([...shown]).toContain('trait.hair.sidePonytail');
    }
  });
});

describe('what waits for the player', () => {
  it('blinks with a yellow line around it, and its own picture never changes', () => {
    for (const { name, o, p, t } of ALL) {
      const { waits } = cookView(p, t);
      if (waits === null || waits === 'eat') continue;
      const [off, on] = [draw(p, t, o), draw(p, t + 500, o)];
      const halos = (c: readonly ScreenCommand[]) => c.filter(named('halo.'));
      expect(halos(off), name).toEqual([]);
      expect(halos(on).length, name).toBeGreaterThan(0);
      for (const halo of halos(on)) {
        const around = halo.sprite.name.slice('halo.'.length);
        expect(on.some((c) => c.sprite.name === around && c.x === halo.x + 1 && c.y === halo.y + 1)).toBe(true);
      }
      expect(on.filter((c) => c.recolor && Object.values(c.recolor).includes('y')).map((c) => c.sprite.name)).toEqual(
        [],
      );
    }
  });

  it.each(ORIENTATIONS)('the line goes around the whole plant or the whole pet, never through it, %s', (o) => {
    for (const { name, p, t } of ALL.filter((s) => s.o === o)) {
      const { waits } = cookView(p, t);
      if (waits !== 'basil' && waits !== 'pet') continue;
      const commands = draw(p, t + 500, o);
      const body = waits === 'basil' ? named('cooking.basil', 'cooking.leaf.') : isPet;
      const lines = commands.flatMap((c, i) => (named('halo.')(c) ? [i] : []));
      const parts = commands.flatMap((c, i) =>
        body(c) && !named('gnocchi.arms', 'prop.cooking.strand')(c) ? [i] : [],
      );
      const own = lines.filter((i) => !commands[i]!.sprite.name.includes('gnocchi.arms'));
      expect(Math.max(...own), name).toBeLessThan(
        parts.find((i) => commands[i]!.sprite.name === commands[own[0]!]!.sprite.name.slice(5))!,
      );
    }
  });

  it.each(ORIENTATIONS)('a leaf dropped beside the plate is part of the plant again once it is back, %s', (o) => {
    const layout = layoutOf(o);
    const { p, t } = cookUntil(
      startCooking(CALM, 0, YOUNG, 'spaghetti'),
      (q, now) => cookView(q, now).waits === 'basil',
      layout,
    );
    const missed = drag(p, middle('basil', layout), [2, 2], t, layout);
    expect(missed.slide?.item).toBe('basil');
    const drawn = (q: CookPlay) => draw(q, t + 1500, o).map((c) => [c.sprite.name, c.x, c.y]);
    expect(drawn(missed)).toEqual(drawn(p));
  });
});

describe('the stove', () => {
  const heating = (o: Orientation, waits: string, step = 1) =>
    cookUntil(
      startCooking(CALM, 0, YOUNG, 'spaghetti'),
      (q, now) => cookView(q, now).waits === waits && cookView(q, now).step === step,
      layoutOf(o),
    );

  it.each(ORIENTATIONS)('turned on: the knob turns, the flame flickers and the water bubbles, %s', (o) => {
    const cold = heating(o, 'knob');
    const before = names(draw(cold.p, cold.t, o));
    expect([...before]).toEqual(expect.arrayContaining(['cooking.burner.off', 'cooking.knob']));
    const { p, t } = heating(o, 'pasta');
    const [one, two] = [names(draw(p, t, o)), names(draw(p, t + 500, o))];
    for (const seen of [one, two]) expect([...seen]).toContain('cooking.knob.on');
    for (const id of ['burner.on', 'boil'])
      expect([one, two].map((seen) => [...seen].filter((n) => n.startsWith(`cooking.${id}`)))[0]).not.toEqual(
        [...two].filter((n) => n.startsWith(`cooking.${id}`)),
      );
  });

  it.each(ORIENTATIONS)('bubbles on after a missed drop or a few strokes, not while the pan slides home, %s', (o) => {
    const layout = layoutOf(o);
    const bubbles = (p: CookPlay, t: number) =>
      [...names(draw(p, t, o))].some((n) => /^cooking\.(boil|simmer)\./.test(n));
    const beside = [2, 2] as const;
    const pasta = heating(o, 'pasta');
    const missed = drag(pasta.p, middle('pasta', layout), beside, pasta.t, layout);
    const spoon = heating(o, 'spoon');
    const stirred = rub(spoon.p, waiting(spoon.p, spoon.t, layout), 3, spoon.t, layout);
    const pan = heating(o, 'pan', 2);
    const spilled = drag(pan.p, middle('pan', layout), beside, pan.t, layout);
    for (const [p, t] of [
      [missed, pasta.t],
      [stirred, spoon.t],
      [spilled, pan.t],
    ] as const) {
      expect(p.slide).not.toBeNull();
      expect(bubbles(p, t + 1000)).toBe(true);
    }
    expect(bubbles(spilled, pan.t + DRAG.slideBackMs / 2)).toBe(false);
  });

  it.each(['pot', 'pan'] as const)('its bubbles stay on what cooks in the %s, over its whole surface', (cooker) => {
    const { p, t } = cooker === 'pot' ? heating('upright', 'pasta') : heating('upright', 'spoon', 2);
    const [x, y] = KITCHEN_LAYOUT.upright.items[cooker];
    const colors = (id: string) => {
      const s = LIBRARY.get(`cooking.${id}`)!;
      return s.rows.flatMap((row, j) =>
        [...row].map((c, i) => [`${x + i},${y + j}`, c === '.' ? '' : spriteColor(s, c, null)] as const),
      );
    };
    // The surface is what the liquid changes of the empty pot.
    const empty = new Map(colors(`${cooker}.empty`));
    const filled = colors(cooker === 'pot' ? 'pot.water' : 'pan.sauce');
    const surface = new Set<string>(filled.filter(([px, c]) => empty.get(px) !== c).map(([px]) => px));
    const rows = [...surface].map((px) => Number(px.split(',')[1]));
    const middleRow = (Math.min(...rows) + Math.max(...rows)) / 2;
    for (const at of [t, t + 500]) {
      const bubbles = [...painted(draw(p, at, 'upright').filter(named('cooking.boil', 'cooking.simmer')))];
      expect(bubbles.length).toBeGreaterThan(20);
      expect(bubbles.filter((px) => !surface.has(px))).toEqual([]);
      const behind = bubbles.filter((px) => Number(px.split(',')[1]) < middleRow).length;
      expect(behind / bubbles.length).toBeGreaterThan(0.2);
    }
  });
});

describe('the pasta, stirred, then drained (5.3)', () => {
  const at = (id: string, step: 1 | 2, o: Orientation) =>
    cookUntil(
      cook('spaghetti'),
      (q, now) => cookView(q, now).step === step && cookView(q, now).now === id,
      layoutOf(o),
    );
  const seen = (p: CookPlay, t: number, o: Orientation) => [...names(draw(p, t, o))];

  it.each(ORIENTATIONS)('goes in as a bundle, which the spoon loosens, %s', (o) => {
    const l = layoutOf(o);
    const { p, t } = at('stir', 1, o);
    expect(seen(p, t, o)).toEqual(
      expect.arrayContaining(['cooking.pot.bundle', 'cooking.spoon.water', 'cooking.sink']),
    );
    const half = rub(p, waiting(p, t, l), 3, t, l);
    expect(seen(half, t + 1000, o)).toContain('cooking.pot.pasta');
    expect(seen(gesture(p, t, l), t + 100, o)).not.toContain('cooking.spoon.water');
  });

  it.each(ORIENTATIONS)('the spoon stands in what it stirs, as far as it goes, %s', (o) => {
    const l = layoutOf(o);
    for (const [step, cooker] of [
      [1, 'pot'],
      [2, 'pan'],
    ] as const) {
      const { p, t } = cookUntil(
        cook('spaghetti'),
        (q, now) => cookView(q, now).waits === 'spoon' && cookView(q, now).step === step,
        l,
      );
      const [x, y] = waiting(p, t, l);
      const [left, top] = KITCHEN_LAYOUT[o].items[cooker];
      // In the pot, its end never reaches the rim, even in a corner.
      if (step === 1) {
        for (const [dx, dy] of [
          [-40, -40],
          [40, -40],
          [-40, 40],
          [40, 40],
        ] as const) {
          const spoon = draw(move(down(p, [x, y], t, l), [x + dx, y + dy], t, l), t, o).find(named('cooking.spoon'))!;
          const [endX, endY] = [spoon.x + 4 - (left + 27), spoon.y + 24 - (top + 12)];
          expect(Math.hypot(endX / 19, endY / 7), `${dx} ${dy}`).toBeLessThan(1);
        }
      }
      for (const dx of [-40, 0, 40]) {
        const spoon = draw(move(down(p, [x, y], t, l), [x + dx, y], t, l), t, o).find(named('cooking.spoon'))!;
        expect(spoon.x, `${step} ${dx}`).toBeGreaterThan(left + 4);
        expect(spoon.x + spoon.sprite.width, `${step} ${dx}`).toBeLessThan(left + KITCHEN_SIZES[cooker][0] - 4);
      }
    }
  });

  it.each(ORIENTATIONS)('the stove goes off, and its water falls in the sink, which then goes, %s', (o) => {
    const l = layoutOf(o);
    const { p, t } = at('drain', 1, o);
    const before = seen(p, t, o);
    expect(before).toEqual(
      expect.arrayContaining(['cooking.burner.off', 'cooking.knob', 'cooking.sink', 'cooking.pot.pasta']),
    );
    expect(before.filter((n) => /boil|plate/.test(n))).toEqual([]);
    // The hob, the sink and what is left on the worktop don't touch.
    const things = [named('cooking.hob'), named('cooking.sink')].map((is) => painted(draw(p, t, o).filter(is)));
    expect([...things[0]!].filter((px) => things[1]!.has(px))).toEqual([]);
    const drained = gesture(p, t, l);
    const commands = draw(drained, t + 100, o);
    const one = (id: string) => commands.find((c) => c.sprite.name === `cooking.${id}`)!;
    const [basin, stream] = [one('sink'), one('stream.pasta')];
    const foot = stream.y + stream.sprite.height;
    expect(one('pot.drain')).toBeDefined();
    expect(stream.x).toBeGreaterThan(basin.x + 8);
    expect(stream.x + stream.sprite.width).toBeLessThan(basin.x + basin.sprite.width - 8);
    expect(foot).toBeGreaterThan(basin.y + 25);
    expect(foot).toBeLessThan(basin.y + basin.sprite.height - 4);
    const next = ready(drained, t);
    const after = seen(drained, next, o);
    expect(after).toEqual(expect.arrayContaining(['cooking.pot.drained', 'cooking.plate.empty', 'cooking.word.serve']));
    expect(after).not.toContain('cooking.sink');
  });

  it.each(ORIENTATIONS)('the salt falls on the sauce, and stays on it until it is stirred in, %s', (o) => {
    const l = layoutOf(o);
    const { p, t } = at('salt', 2, o);
    expect(seen(p, t, o)).not.toContain('cooking.salt.grains');
    const salted = gesture(p, t, l);
    const commands = draw(salted, t + 100, o);
    const pan = commands.find(named('cooking.pan.sauce'))!;
    const middleX = pan.x + pan.sprite.width / 2;
    const fall = commands.find(named('cooking.stream.salt'))!;
    expect(Math.abs(fall.x + fall.sprite.width / 2 - middleX)).toBeLessThanOrEqual(8);
    const sauce = painted([pan]);
    expect([...painted(commands.filter(named('cooking.salt.grains')))].filter((px) => !sauce.has(px))).toEqual([]);
    const next = ready(salted, t);
    expect(seen(salted, next, o)).toContain('cooking.salt.grains');
    expect(seen(rub(salted, waiting(salted, next, l), 3, next, l), next, o)).not.toContain('cooking.salt.grains');
  });
});

describe('the finished recipe (9.8)', () => {
  /** The columns, in stage pixels, that the shine lights at `ms` after the plate came. */
  const shine = (step: 2 | 3, ms: number, o: Orientation) => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(step), layoutOf(o));
    const commands = draw(p, t + ms, o).filter(named('shine.'));
    return { commands, xs: [...painted(commands)].map((px) => Number(px.split(',')[0])) };
  };

  it.each(ORIENTATIONS)(
    'a thin white shine crosses the star from left to right, over its outline too, then again, %s',
    (o) => {
      const { afterMs, sweepMs, everyMs, width } = STAR_SHINE;
      const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(3), layoutOf(o));
      const star = draw(p, t, o).find(named('cooking.star'))!;
      const outline = painted([star]);
      for (const start of [afterMs, afterMs + everyMs]) {
        const sweep = Array.from({ length: 20 }, (_, i) => shine(3, start + (sweepMs * i) / 20, o)).filter(
          ({ xs }) => xs.length > 0, // it starts and ends just beside the star
        );
        expect(sweep.length).toBeGreaterThan(12);
        const middles = sweep.map(({ xs }) => xs.reduce((a, b) => a + b, 0) / xs.length);
        expect(middles).toEqual([...middles].sort((a, b) => a - b));
        expect(middles[0]).toBeLessThan(star.x + 4);
        expect(middles.at(-1)).toBeGreaterThan(star.x + star.sprite.width - 5);
        const lit = new Set<string>();
        for (const { commands } of sweep) {
          expect(commands.map((c) => c.sprite.name)).toEqual(['shine.cooking.star']);
          for (const row of commands[0]!.sprite.rows)
            expect(row.replaceAll('.', '')).toMatch(new RegExp(`^w{0,${width}}$`));
          for (const px of painted(commands)) lit.add(px);
        }
        for (const px of lit) expect(outline.has(px)).toBe(true);
      }
      for (const still of [0, afterMs - 1, afterMs + sweepMs, afterMs + everyMs - 1])
        expect(shine(3, still, o).commands).toEqual([]);
    },
  );

  it('not before the recipe is finished', () => {
    for (let ms = 0; ms < 5000; ms += 100) expect(shine(2, ms, 'upright').commands).toEqual([]);
  });
});

describe('an item in the hand', () => {
  it('leaves the worktop: its shadow falls further from it', () => {
    const start = startCooking(CALM, 0, YOUNG, 'spaghetti');
    const gap = (p: CookPlay) => {
      const commands = draw(p, 0, 'upright');
      const jug = commands.findIndex(named('cooking.jug'));
      const shadow = commands[jug - 1]!;
      expect(shadow.sprite.name).toMatch(/^cooking\.shadow\./);
      return shadow.y - commands[jug]!.y;
    };
    expect(gap(down(start, middle('jug'), 0))).toBeGreaterThan(gap(start));
  });

  it('follows the pointer off the stage, and goes back home when the phone turns', () => {
    const start = startCooking(CALM, 0, YOUNG, 'spaghetti');
    const [x, y] = middle('jug');
    const held = move(down(start, [x, y], 0), [-20, 230], 10);
    const at = (p: CookPlay, o: Orientation) => draw(p, 10, o).find((c) => c.sprite.name === 'cooking.jug')!;
    const home = KITCHEN_LAYOUT.upright.items.jug;
    expect([at(held, 'upright').x, at(held, 'upright').y]).toEqual([home[0] - 20 - x, home[1] + 230 - y]);
    const side = KITCHEN_LAYOUT.sideways.items.jug;
    expect([at(held, 'sideways').x, at(held, 'sideways').y]).toEqual([...side]);
  });
});

it('the rules make a game that ends on the dish the player eats', () => {
  const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(3));
  expect(stageGame(RECIPE_RULES, p).over(t)).toBeNull();
  const dish: CookedDish = { recipe: 'spaghetti', step: 3 };
  expect(stageGame(RECIPE_RULES, gesture(p, t)).over(t)).toEqual(dish);
  expect(RECIPE_RULES.solution(startCooking(seedWith(true, 2), 0, YOUNG, 'spaghetti'), 0)).toBe(
    'the pot boils over, a bite at plate 2',
  );
});

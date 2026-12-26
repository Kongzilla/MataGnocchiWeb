import { describe, expect, it } from 'vitest';
import { gameFaceAppearance, petRecolor } from '../../src/render/appearance';
import type { Appearance } from '../../src/render/appearance';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim';
import type { CookedDish } from '../../src/sim';
import { DRAG, KITCHEN_LAYOUT, KITCHEN_SIZES, STAGE_SIZE } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import { cookView, startCooking, tasksOf } from '../../src/ui/minigame/cooking';
import type { CookPlay } from '../../src/ui/minigame/cooking';
import { stageGame } from '../../src/ui/minigame/game';
import { kitchenHit } from '../../src/ui/minigame/kitchenHands';
import { COOKING_RULES } from '../../src/ui/minigame/kitchenScene';
import type { ScreenCommand } from '../../src/ui/scene';
import {
  CALM,
  YOUNG,
  atPlate,
  cookUntil,
  down,
  gesture,
  grate,
  middle,
  move,
  ready,
  seedWith,
  up,
  waiting,
} from './kitchen';
import { ORIENTATIONS, WIDEST_PET, backAt, isPet, layoutOf, named, painted } from './stage';

// The kitchen's stage (milestone 12): what is drawn where, and what a press hits.

const draw = (p: CookPlay, t: number, o: Orientation, pet: Appearance = WIDEST_PET) =>
  COOKING_RULES.commands(p, { layout: layoutOf(o), pet, realNow: t, hunger: { value: 1, max: 5 } });
const names = (c: readonly ScreenCommand[]) => new Set(c.map((x) => x.sprite.name));
const isRoom = named('cooking.wall', 'cooking.worktop', 'cooking.edge');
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

/** Every moment of a whole recipe: what waits, then the middle of each gesture's result. */
function moments(seed: number, o: Orientation): [string, CookPlay, number][] {
  const out: [string, CookPlay, number][] = [];
  let p = startCooking(seed, 0, YOUNG);
  let t = 0;
  while (p.eaten === null) {
    t = ready(p, t);
    const { step, phase, waits } = cookView(p, t);
    out.push([`${step} ${phase} ${waits}`, p, t]);
    p = gesture(p, t, layoutOf(o));
    out.push([`${step} ${phase} ${waits}, done`, p, t + 250]);
  }
  return out;
}
const ALL = ORIENTATIONS.flatMap((o) =>
  [seedWith(true, 1), seedWith(false, 2), seedWith(true, 3)].flatMap((seed) =>
    moments(seed, o).map(([name, p, t]) => ({ name: `${o} ${name}`, o, p, t })),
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
      const front = painted(commands.filter(isFront));
      const rest = commands.filter((c) => !isRoom(c) && !isFront(c));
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
      const drags = ([1, 2, 3] as const).flatMap((s) => tasksOf(s)).flatMap((t) => (t.kind === 'drag' ? [t.item] : []));
      for (const item of [...drags, 'parmesan'] as const) {
        const x = place.items[item][0];
        expect(x, `${o} ${item}`).toBeGreaterThanOrEqual(10);
        expect(x + KITCHEN_SIZES[item][0], `${o} ${item}`).toBeLessThanOrEqual(STAGE_SIZE[o][0] - 10);
      }
      for (const [x] of [place.eat, place.eatAlone]) {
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
      expect(COOKING_RULES.tap(p, layoutOf(o), x, y, t), name).toBe('cancel');
      expect(names(draw(p, t, o)), name).toContain('boardGames.button.back');
    }
  });

  it.each(ORIENTATIONS)('the plate, the bar and Eat hide once the next item is used, %s', (o) => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG), atPlate(1), layoutOf(o));
    const shown = [...names(draw(p, t, o))];
    expect(shown).toEqual(
      expect.arrayContaining(['cooking.plate.pasta', 'cooking.eat.1', 'cooking.bar', 'cooking.can']),
    );
    const after = [...names(draw(gesture(p, t, layoutOf(o)), t + 100, o))];
    expect(after.filter((n) => /plate|eat|bar|star/.test(n))).toEqual([]);
  });
});

describe('what is put over the pan or the plate', () => {
  const place = KITCHEN_LAYOUT;
  const found = (p: CookPlay, t: number, o: Orientation, id: string) =>
    draw(p, t, o).find((c) => c.sprite.name === `cooking.${id}`)!;

  it.each(ORIENTATIONS)('stands in the middle of it, %s', (o) => {
    const centre = ([x]: readonly [number, number], [w]: readonly [number, number]) => x + w / 2;
    expect(centre(place[o].overPan, KITCHEN_SIZES.can)).toBe(centre(place[o].items.pan, KITCHEN_SIZES.pan));
    expect(centre(place[o].overPlate, KITCHEN_SIZES.grater)).toBe(centre(place[o].plate, KITCHEN_SIZES.plate));
    for (const [waits, id, at] of [
      ['can', 'can', place[o].overPan],
      ['parmesan', 'grater', place[o].overPlate],
    ] as const) {
      const { p, t } = cookUntil(
        startCooking(CALM, 0, YOUNG),
        (q, now) => cookView(q, now).phase === 'cook' && cookView(q, now).waits === waits,
        layoutOf(o),
      );
      // Once it has glided there from the finger.
      const { x, y } = found(p, t + DRAG.slideBackMs, o, id);
      expect([x, y]).toEqual([...at]);
      expect(y).toBeGreaterThanOrEqual(place[o].top);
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
        const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG), atPlate(step), l);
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
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG), (q, at) => cookView(q, at).waits === 'parmesan');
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
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG), atPlate(step));
    const commands = COOKING_RULES.commands(p, {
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
  const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG), atPlate(3));
  const eat = (at: number) => draw(p, at, 'upright').find((c) => c.sprite.name === 'cooking.eat.2')!.recolor;
  expect(eat(t)).toBeNull();
  expect(eat(t + 500)).toMatchObject({ w: 'y' });
  expect(eat(t + 500)).not.toHaveProperty('k');
});

it('the parmesan spreads over the food from the first strokes', () => {
  const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG), atPlate(3));
  const flakes = (n: number) =>
    draw({ ...p, flakes: n }, t, 'upright').filter((c) => c.sprite.name === 'cooking.flake');
  const xs = flakes(4).map((c) => c.x);
  expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(20);
  expect(new Set(flakes(24).map((c) => `${c.x},${c.y}`)).size).toBeGreaterThan(40);
  // The flakes already there don't move.
  expect(flakes(9).slice(0, 8)).toEqual(flakes(4));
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
    const below = (c: ScreenCommand) => [...painted([c])].some((px) => Number(px.split(',')[1]) >= top);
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

  it.each(ORIENTATIONS)(
    'takes its bite on the worktop: its hands on the edge of the plate, its feet behind it, %s',
    (o) => {
      const [x, y] = KITCHEN_LAYOUT[o].plate;
      const isFood = (px: string) => {
        const [px_x, px_y] = px.split(',').map(Number) as [number, number];
        return px_x > x + 12 && px_x < x + 74 && px_y > y + 6 && px_y < y + 26;
      };
      const bites = ALL.filter((s) => s.o === o && cookView(s.p, s.t).waits === 'pet');
      expect(bites).toHaveLength(3);
      for (const { p, t, name } of bites) {
        // Listed once: the plate is the same for every look, and it is big.
        const isPlate = named('cooking.plate');
        const plate = painted(draw(p, t, o).filter(isPlate));
        expect(plate.size).toBeGreaterThan(0);
        for (const pet of looks) {
          for (const at of [t, t + 500]) {
            const commands = draw(p, at, o, pet);
            const index = (...of: string[]) => commands.findIndex(named(...of));
            expect(index('gnocchi.legs'), name).toBeGreaterThan(index('cooking.worktop'));
            expect(index('cooking.plate'), name).toBeGreaterThan(index('gnocchi.trunk'));
            expect(index('gnocchi.arms'), name).toBeGreaterThan(index('cooking.plate'));
            const inFood = (of: string) => [...painted(commands.filter(named(of)))].filter(isFood).length;
            // Short arms, like everywhere else: on the edge, never in the food.
            const hands = [...painted(commands.filter(named('gnocchi.arms')))].map((px) => Number(px.split(',')[1]));
            expect(Math.max(...hands), name).toBeGreaterThan(y);
            expect(inFood('gnocchi.arms'), name).toBe(0);
            expect(inFood('prop.cooking.strand'), name).toBeGreaterThan(3);
            // Its face stays clear: only the strand crosses its mouth.
            const over = painted(
              commands.slice(index('cooking.plate')).filter((c) => !isPlate(c) && !named('prop.cooking.strand')(c)),
            );
            const face = [...painted(commands.filter(named('eyes', 'mouth')))];
            expect(
              face.filter((px) => over.has(px) || plate.has(px)),
              name,
            ).toEqual([]);
          }
        }
      }
    },
  );

  it('wears the hat, not its béret, its headband or its cane, and keeps its other looks', () => {
    for (const petType of ['artistic', 'active'] as const) {
      const shown = names(
        draw(startCooking(CALM, 0, YOUNG), 0, 'upright', { ...WIDEST_PET, petType, asleep: true, shaking: true }),
      );
      expect([...shown]).toContain('prop.cooking.hat');
      expect([...shown].filter((n) => /beret|headband|cane|closed|cross/i.test(n))).toEqual([]);
      expect([...shown]).toContain('trait.hair.sidePonytail');
    }
  });
});

describe('an item in the hand', () => {
  it('follows the pointer off the stage, and goes back home when the phone turns', () => {
    const start = startCooking(CALM, 0, YOUNG);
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
  const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG), atPlate(3));
  expect(stageGame(COOKING_RULES, p).over(t)).toBeNull();
  const dish: CookedDish = { recipe: 'spaghetti', step: 3 };
  expect(stageGame(COOKING_RULES, gesture(p, t)).over(t)).toEqual(dish);
  expect(COOKING_RULES.solution(startCooking(seedWith(true, 2), 0, YOUNG), 0)).toBe(
    'the pot boils over, a bite at plate 2',
  );
});

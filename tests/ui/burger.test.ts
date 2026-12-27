import { describe, expect, it } from 'vitest';
import { DRAG, KITCHEN_LAYOUT, KITCHEN_SIZES, KNIFE, RECIPE, ROLL, SAUCE, STAGE_SIZE } from '../../src/ui/constants';
import { ZIGZAGS, cookKey, cookView, drawSauce } from '../../src/ui/minigame/cooking';
import type { CookPlay } from '../../src/ui/minigame/cooking';
import { itemAt, kitchenHit, kitchenHold, kitchenHover } from '../../src/ui/minigame/kitchenHands';
import { RECIPE_RULES } from '../../src/ui/minigame/kitchenScene';
import { RECIPE_STEPS } from '../../src/ui/minigame/recipes';
import type { KitchenItem } from '../../src/ui/minigame/recipes';
import type { ScreenCommand } from '../../src/ui/scene';
import {
  CALM,
  UP,
  atPlate,
  cook,
  cookUntil,
  down,
  gesture,
  move,
  ready,
  seedWith,
  squeeze,
  tap,
  up,
  waiting,
} from './kitchen';
import type { At } from './kitchen';
import { ORIENTATIONS, WIDEST_PET, layoutOf, named, painted } from './stage';

// Cooking the burger (milestone 12): the flip, its chops and the knife, the tomato that rolls away, the lines of sauce,
// and its picture.

const ROLLS = seedWith(true, null);
/** The burger up to the moment this item waits, in this step. */
const until = (waits: KitchenItem, step: number, seed = CALM, o = UP) =>
  cookUntil(
    cook('burger', seed),
    (p, t) => {
      const v = cookView(p, t);
      return v.phase === 'cook' && v.step === step && v.waits === waits;
    },
    o,
  );
const draw = (p: CookPlay, t: number, o = UP): ScreenCommand[] =>
  RECIPE_RULES.commands(p, { layout: o, pet: WIDEST_PET, realNow: t, hunger: { value: 1, max: 5 } });
const names = (p: CookPlay, t: number, o = UP) => draw(p, t, o).map((c) => c.sprite.name);

it("is the design's: 19 gestures in 3 steps", () => {
  const steps = RECIPE_STEPS.burger;
  expect(steps.map((step) => step.map((t) => t.kind).join(' '))).toEqual([
    'tap drag wait tap wait drag drag',
    'drag tap tap drag drag',
    'drag tap drag drag drag drag',
  ]);
  expect(steps.map((step) => step.flatMap((t) => (t.kind === 'wait' ? [] : [t.word])).join(' '))).toEqual([
    'heat add flip pour add',
    'add catch chop add add',
    'add chop add pour pour add',
  ]);
  const all = steps.flat().map((t) => (t.kind === 'wait' || t.surprise ? 0 : t.kind === 'rub' ? 1 : t.times));
  expect(all.reduce((a, b) => a + b, 0)).toBe(19);
});

describe('the flip', () => {
  it.each(ORIENTATIONS)(
    'the fat spits all around the steak: its far half behind it, its near half in front, %s',
    (o) => {
      const l = layoutOf(o);
      const { p, t } = until('patty', 1, CALM, l);
      const flipped = tap(p, waiting(p, t, l), t, l);
      for (const [play, at] of [
        [p, t],
        [p, t + 500],
        [flipped, t + 1000],
        [flipped, t + 1500],
      ] as const) {
        const shown = draw(play, at, l);
        const order = shown.filter(named('cooking.sizzle', 'cooking.patty')).map((c) => c.sprite.name);
        expect(order).toEqual([
          expect.stringContaining('sizzle.back'),
          expect.stringContaining('patty'),
          expect.stringContaining('sizzle.front'),
        ]);
        // Nothing of the far half of the steak is covered.
        const [meat] = shown.filter(named('cooking.patty'));
        const middle = meat!.y + meat!.sprite.height / 2;
        const over = [...painted(shown.filter(named('cooking.sizzle.front')))].map((px) => Number(px.split(',')[1]));
        expect(Math.min(...over)).toBeGreaterThan(middle);
      }
    },
  );

  it.each(ORIENTATIONS)('the stove goes off by itself once the steak is done, and stays off, %s', (o) => {
    const l = layoutOf(o);
    const burner = (p: CookPlay, t: number) => names(p, t, l).filter((n) => /burner|knob/.test(n));
    const flip = until('patty', 1, CALM, l);
    const flipped = tap(flip.p, waiting(flip.p, flip.t, l), flip.t, l);
    const doneAt = flip.t + RECIPE.doneMs + RECIPE.cookMs;
    expect(burner(flipped, doneAt - 50)).toEqual([expect.stringContaining('burner.on'), 'cooking.knob.on']);
    expect(burner(flipped, doneAt + 50)).toEqual(['cooking.burner.off', 'cooking.knob']);
    const { p, t } = until('ketchup', 1, CALM, l);
    expect(burner(p, t)).toEqual(['cooking.burner.off', 'cooking.knob']);
    const poured = gesture(p, t, l);
    expect(burner(poured, ready(poured, t))).toEqual(['cooking.burner.off', 'cooking.knob']);
  });

  it('the steak cooks 2 s on each side, and a tap between them turns it over', () => {
    const { p, t } = until('patty', 1);
    expect(cookView(p, t)).toMatchObject({ word: 'flip', clock: false });
    expect(names(p, t)).toContain('cooking.patty.raw');
    // It waits for as long as it takes.
    expect(cookView(p, t + 60_000).waits).toBe('patty');
    const over = tap(p, waiting(p, t), t);
    const sides = [10, 250, 490].map((ms) => draw(over, t + ms).find(named('cooking.patty'))!);
    expect(sides.map((c) => c.sprite.name)).toEqual(['cooking.patty.raw', 'cooking.patty.side', 'cooking.patty']);
    // Up, then down.
    const [low, high] = [sides[0]!.y, sides[1]!.y];
    expect(high).toBeLessThan(low - 10);
    expect(sides[2]!.y).toBeGreaterThan(high);
    const cooks = t + RECIPE.doneMs;
    expect(cookView(over, cooks)).toMatchObject({ waits: null, clock: true });
    expect(cookView(over, cooks + RECIPE.cookMs - 1).waits).toBeNull();
    expect(cookView(over, cooks + RECIPE.cookMs)).toMatchObject({ waits: 'ketchup', word: 'pour' });
  });
});

describe('the knife', () => {
  const at = (p: CookPlay, t: number, o = UP) => draw(p, t, o).find(named('cooking.knife'))!;
  const home = [...KITCHEN_LAYOUT.upright.knife];

  it('follows the pointer over the board, once the food is there, and goes home when it leaves', () => {
    const { p, t } = until('tomato', 2);
    const held = kitchenHover(p, UP, [50, 120], t);
    const [first, second] = [at(held, t), at(kitchenHover(held, UP, [60, 130], t), t)];
    expect([second.x - first.x, second.y - first.y]).toEqual([10, 10]);
    // Seen from above, the back of its blade under the pointer, between its tip and its handle.
    expect(first.sprite.name).toBe('cooking.knife.upright.held');
    expect(first.x + KNIFE.size.upright[0] / 2).toBe(50);
    expect(first.y).toBeLessThan(120);
    expect(first.y + KNIFE.size.upright[1]).toBeGreaterThan(120);
    // A little beside the board still counts; further, it slides home.
    const [x, y] = KITCHEN_LAYOUT.upright.board;
    expect(kitchenHover(held, UP, [x - KNIFE.beside, y], t).knife.at).not.toBeNull();
    for (const away of [[60, y + 100], null] as const) {
      const left = kitchenHover(held, UP, away, t);
      expect([at(left, t).x, at(left, t).y]).toEqual([first.x, first.y + KNIFE.upPx]);
      expect(at(left, t).sprite.name).toBe('cooking.knife.upright.held');
      const lies = at(left, t + DRAG.slideBackMs);
      expect([lies.sprite.name, lies.x, lies.y]).toEqual(['cooking.knife.upright', ...home]);
      expect(kitchenHover(left, UP, away, t)).toBe(left);
    }
  });

  it('comes down where the pointer is at each chop, and goes when the chopping is done', () => {
    const { p, t } = until('lettuce', 3);
    const on = waiting(p, t);
    let q = kitchenHover(p, UP, on, t);
    const up1 = at(q, t);
    q = kitchenHover(tap(q, on, t), UP, on, t);
    expect(at(q, t + 60)).toMatchObject({ x: up1.x, y: up1.y + KNIFE.upPx });
    expect(at(q, t + RECIPE.chopMs)).toMatchObject({ x: up1.x, y: up1.y });
    for (const ms of [200, 400]) q = tap(q, on, t + ms);
    expect(cookView(q, t + 400).result).toBe('lettuce');
    const after = kitchenHover(q, UP, on, ready(q, t + 400));
    expect(after.knife.at).toBeNull();
    expect(names(after, ready(q, t + 400)).filter((n) => /knife/.test(n))).toEqual([]);
  });

  it('waits for the food, and for a tomato that rolls away', () => {
    for (const waits of ['ketchup', 'mustard'] as const) {
      const { p, t } = until(waits, waits === 'ketchup' ? 1 : 3);
      expect(kitchenHover(p, UP, [50, 120], t)).toBe(p);
    }
    const { p, t } = until('tomato', 2, ROLLS);
    const rolls = kitchenHover(p, UP, [50, 120], t);
    expect([at(rolls, t).x, at(rolls, t).y]).toEqual(home);
  });

  it.each(ORIENTATIONS)('stays whole on the stage, and starts again when the phone turns, %s', (o) => {
    const l = layoutOf(o);
    const { p, t } = until('lettuce', 3, CALM, l);
    const [w, h] = STAGE_SIZE[o];
    const [x, y] = KITCHEN_LAYOUT[o].board;
    const [bw, bh] = KITCHEN_LAYOUT[o].boardSize;
    for (const corner of [
      [x, y],
      [x + bw, y],
      [x, y + bh],
      [x + bw, y + bh],
    ] as const) {
      const c = at(kitchenHover(p, l, corner, t), t, l);
      expect(c.x).toBeGreaterThanOrEqual(0);
      expect(c.x + c.sprite.width).toBeLessThanOrEqual(w);
      expect(c.y).toBeGreaterThan(KITCHEN_LAYOUT[o].top);
      expect(c.y + c.sprite.height).toBeLessThanOrEqual(h);
    }
    const other = layoutOf(o === 'upright' ? 'sideways' : 'upright');
    const turned = at(kitchenHover(p, l, [x + 20, y + 20], t), t, other);
    expect([turned.x, turned.y]).toEqual([...KITCHEN_LAYOUT[other.orientation].knife]);
  });
});

describe('chopping', () => {
  it.each([
    ['tomato', 2, 'cheese'],
    ['lettuce', 3, 'cut'],
  ] as const)('chops of the %s 130 ms apart all count, and one too many does nothing', (food, step, next) => {
    const chops = RECIPE.chops;
    expect(chops).toBe(3);
    const { p, t } = until(food, step);
    const at = waiting(p, t);
    let q = p;
    for (let i = 0; i < chops; i++) q = tap(q, at, t + 130 * i);
    const last = t + 130 * (chops - 1);
    expect(cookView(q, last)).toMatchObject({ waits: null, result: food });
    expect(tap(q, at, last + 130)).toBe(q);
    expect(cookView(q, last + RECIPE.doneMs).waits).toBe(next);
  });

  it('two events of one press, a few ms apart, are one chop', () => {
    const { p, t } = until('tomato', 2);
    const at = waiting(p, t);
    const once = tap(p, at, t);
    expect(tap(once, at, t + RECIPE.chopMs - 1)).toBe(once);
  });
});

describe('the tomato that rolls away', () => {
  it.each(ORIENTATIONS)('rolls evenly off the board and stops, and a press follows it, %s', (o) => {
    const l = layoutOf(o);
    const { p, t } = until('tomato', 2, ROLLS, l);
    expect(cookView(p, t)).toMatchObject({ word: 'catch', surprise: true });
    const { onBoard, rolling, board, boardSize } = KITCHEN_LAYOUT[o];
    const from = p.since;
    expect(itemAt(p, 'tomato', o, from)).toEqual(onBoard);
    const half = itemAt(p, 'tomato', o, from + ROLL.ms / 2);
    expect(Math.abs(half[0] - (onBoard[0] + rolling[0]) / 2)).toBeLessThanOrEqual(1);
    expect(Math.abs(half[1] - (onBoard[1] + rolling[1]) / 2)).toBeLessThanOrEqual(1);
    for (const ms of [ROLL.ms, 60_000]) expect(itemAt(p, 'tomato', o, from + ms)).toEqual(rolling);
    // Off the board, at the end.
    const off = rolling[0] >= board[0] + boardSize[0] || rolling[1] >= board[1] + boardSize[1];
    expect(off).toBe(true);
    for (const ms of [0, 800, 1600, ROLL.ms, 60_000]) {
      const at = waiting(p, from + ms, l);
      expect(kitchenHit(p, l, ...at, from + ms), `${ms}`).toBe('tomato');
      const drawn = draw(p, from + ms, l).find(named('cooking.tomato'))!;
      expect([drawn.x, drawn.y]).toEqual([...itemAt(p, 'tomato', o, from + ms)]);
      const caught = tap(p, at, from + ms, l);
      expect(caught.task).toBe(2);
      // Back on the board, to be chopped.
      expect(cookView(caught, from + ms + RECIPE.doneMs)).toMatchObject({ waits: 'tomato', word: 'chop' });
      expect(itemAt(caught, 'tomato', o, from + ms + RECIPE.doneMs)).toEqual(onBoard);
    }
    // Where it was, there is nothing to press once it is gone.
    const start: At = [onBoard[0] + 4, onBoard[1] + 4];
    expect(kitchenHit(p, l, ...start, from + 60_000)).toBeNull();
  });

  it.each(ORIENTATIONS)('turns as it goes, a picture at a time, and lies still once it has stopped, %s', (o) => {
    const l = layoutOf(o);
    const { p } = until('tomato', 2, ROLLS, l);
    const shows = (ms: number) => draw(p, p.since + ms, l).find(named('cooking.tomato'))!.sprite.name;
    const seen = Array.from({ length: 251 }, (_, i) =>
      Number(
        shows(i * 10)
          .split('.')
          .at(-1),
      ),
    );
    const steps = seen.slice(1).map((n, i) => (n - seen[i]! + ROLL.frames) % ROLL.frames);
    expect(steps.every((n) => n === 0 || n === 1)).toBe(true);
    // More than a whole turn on its way.
    expect(steps.reduce((a, b) => a + b, 0)).toBe(Math.floor(ROLL.turns[o] * ROLL.frames));
    expect(shows(60_000)).toBe(shows(ROLL.ms));
    // It goes over the knife, not under it.
    const names = draw(p, p.since + 1200, l).map((c) => c.sprite.name);
    expect(names.findIndex((n) => n.startsWith('cooking.tomato'))).toBeGreaterThan(names.indexOf(`cooking.knife.${o}`));
    // Caught, it is the tomato to chop again.
    const caught = tap(p, waiting(p, p.since + 800, l), p.since + 800, l);
    expect(draw(caught, p.since + 900, l).find(named('cooking.tomato'))!.sprite.name).toBe('cooking.tomato');
  });

  it('never leaves the board without the surprise', () => {
    const { p, t } = until('tomato', 2);
    expect(cookView(p, t)).toMatchObject({ word: 'chop', surprise: false });
    expect(itemAt(p, 'tomato', 'upright', t + 60_000)).toEqual(KITCHEN_LAYOUT.upright.onBoard);
  });

  it('goes on rolling when the phone turns', () => {
    const { p } = until('tomato', 2, ROLLS);
    const at = p.since + ROLL.ms;
    const side = layoutOf('sideways');
    expect(kitchenHit(p, side, ...waiting(p, at, side), at)).toBe('tomato');
  });
});

describe('the sauces', () => {
  const place = KITCHEN_LAYOUT.upright;
  const [left, top] = place.dishes.burger.dish;
  const LINES = [
    ['bun', 'ketchup', 1, 'patty', place.bun, SAUCE.ovals.bun, 'cooking.ketchup.dot'],
    ['ketchup', 'ketchup', 3, 'mustard', [left, top], SAUCE.ovals.lettuce, 'cooking.ketchup.dot'],
    ['mustard', 'mustard', 3, 'topBun', [left, top], SAUCE.ovals.lettuce, 'cooking.mustard.dot'],
  ] as const;

  describe.each(LINES)('%s: the %s of step %i', (line, item, step, next, [x, y], { middle: mid, radii }, dot) => {
    /** On the food, from the middle of the oval. */
    const on = (dx: number, dy = 0): At => [x + mid[0] + dx, y + mid[1] + dy];
    const start = () => until(item, step);
    const draws = (p: CookPlay, t: number) => {
      let q = down(p, waiting(p, t), t);
      for (let dx = -15; dx <= 15; dx += 3) q = move(q, on(dx), t);
      return q;
    };

    it('draws only on the food, under the finger, and is done when it is let go', () => {
      const { p, t } = start();
      const off = move(down(p, waiting(p, t), t), on(0, -30), t);
      expect(off.sauces[line]).toEqual([]);
      const q = draws(p, t);
      expect(q.sauces[line]).toHaveLength(11);
      expect(q.sauces[line][0]).toEqual([mid[0] - 15, mid[1]]);
      expect(cookView(q, t)).toMatchObject({ waits: item, word: 'pour' });
      // Off the food, the bottle goes on and the line doesn't.
      const away = move(q, on(0, 60), t);
      expect(away.sauces[line]).toBe(q.sauces[line]);
      const done = up(away, on(0, 60), t);
      expect(done).toMatchObject({ hold: null, slide: null, sauces: q.sauces });
      expect(cookView(done, t)).toMatchObject({ waits: null, result: item });
      expect(cookView(done, t + RECIPE.doneMs).waits).toBe(next);
      expect(names(done, t + RECIPE.doneMs)).toContain(dot);
    });

    it('a dab, or a gesture taken away, sends the bottle home and stays; the next line goes on from it', () => {
      const { p, t } = start();
      const dab = squeeze(p, 2, t);
      expect(dab.sauces[line]).toHaveLength(2);
      expect(dab).toMatchObject({ hold: null, slide: { item } });
      expect(cookView(dab, t).waits).toBe(item);
      const held = draws(p, t);
      const taken = kitchenHold(held, UP, { kind: 'cancel' }, t);
      expect(taken).toMatchObject({ hold: null, slide: { item }, sauces: held.sauces });
      for (const q of [dab, taken]) {
        const after = squeeze(q, 20, t + 1000);
        expect(cookView(after, t + 1000).result).toBe(item);
        expect(after.sauces[line].slice(0, q.sauces[line].length)).toEqual(q.sauces[line]);
      }
    });

    it('the tip of the bottle is under the finger', () => {
      const { p, t } = start();
      const q = move(down(p, waiting(p, t), t), on(5), t);
      const bottle = draw(q, t).find(named(`cooking.${item}.pour`))!;
      const [w, h] = KITCHEN_SIZES[item];
      expect(Math.abs(bottle.x + w / 2 - on(5)[0])).toBeLessThanOrEqual(1);
      expect(Math.abs(bottle.y + h - on(5)[1])).toBeLessThanOrEqual(1);
    });

    it('turning the phone keeps the line in place on the food, and the bottle goes home', () => {
      const { p, t } = start();
      const q = draws(p, t);
      const side = layoutOf('sideways');
      const turned = move(q, [100, 60], t, side);
      expect(turned).toMatchObject({ hold: null, slide: null, sauces: q.sauces });
      const dots = (l: typeof UP) => {
        const { bun, dishes } = KITCHEN_LAYOUT[l.orientation];
        const [fromX, fromY] = line === 'bun' ? bun : dishes.burger.dish;
        const drawn = draw(turned, t, l).filter(named(dot));
        return drawn.map((c) => [c.x - fromX, c.y - fromY]);
      };
      expect(dots(side)).toEqual(dots(UP));
      expect(dots(UP).length).toBeGreaterThan(10);
      expect(cookView(squeeze(turned, 20, t, side), t).result).toBe(item);
    });

    it('Enter draws a zigzag, all on the food', () => {
      const { p, t } = start();
      const q = cookKey(p, 'Enter', t) as CookPlay;
      expect(q.sauces[line]).toBe(ZIGZAGS[line]);
      expect(cookView(q, t).result).toBe(item);
      for (const at of ZIGZAGS[line]) expect(drawSauce(line, [], at), at.join()).toEqual([at]);
      expect(ZIGZAGS[line].length).toBeGreaterThanOrEqual(SAUCE.enough);
    });

    it('the line never grows past its points, and has none on top of each other', () => {
      let points = drawSauce(line, [], [mid[0], mid[1]]);
      expect(drawSauce(line, points, [mid[0] + 1, mid[1]])).toBe(points);
      const far = radii[0] - 5;
      for (let i = 0; i < 500; i++)
        points = drawSauce(line, points, [mid[0] + (i % 2 ? far : -far), mid[1] + (i % 5) - 2]);
      expect(points).toHaveLength(SAUCE.points);
    });
  });

  it("the keyboard's mustard doesn't hide its ketchup", () => {
    expect(ZIGZAGS.mustard).not.toEqual(ZIGZAGS.ketchup);
  });

  it('the ketchup waits in its first place, then beside the mustard', () => {
    const [first, last] = [until('ketchup', 1), until('ketchup', 3)];
    expect(itemAt(first.p, 'ketchup', 'upright', first.t)).toEqual(place.items.ketchup);
    expect(itemAt(last.p, 'ketchup', 'upright', last.t)).toEqual(place.besideMustard);
    expect(names(last.p, last.t)).toEqual(expect.arrayContaining(['cooking.ketchup', 'cooking.mustard']));
  });

  it('the steak hides the first line; the last two show until the top bun is on, the mustard over the ketchup', () => {
    const plate = cookUntil(cook('burger'), atPlate(1));
    expect(names(plate.p, plate.t).filter((n) => n.endsWith('.dot'))).toEqual([]);
    const { p: q, t: u } = until('mustard', 3);
    const drawn = gesture(q, u);
    const waits = ready(drawn, u);
    const commands = draw(drawn, waits);
    const [ketchup, mustard] = (['ketchup', 'mustard'] as const).map((n) =>
      commands.flatMap((c, i) => (c.sprite.name === `cooking.${n}.dot` ? [i] : [])),
    );
    expect(Math.max(...ketchup!)).toBeLessThan(Math.min(...mustard!));
    // Nothing lies over them: the top bun waits beside the plate.
    expect(commands.findIndex(named('cooking.topBun'))).toBeGreaterThan(Math.max(...mustard!));
    const [x, y] = place.items.topBun;
    expect(commands.find(named('cooking.topBun'))).toMatchObject({ x, y });
    const closed = gesture(drawn, waits);
    const bun = draw(closed, waits + 100).find(named('cooking.topBun'))!;
    expect(bun.y).toBeLessThan(top + SAUCE.ovals.lettuce.middle[1]);
  });
});

describe('its picture', () => {
  it.each([1, 2] as const)(
    'plate %i is closed; taking the next item shows it open, and letting it go closes it',
    (step) => {
      for (const o of ORIENTATIONS) {
        const l = layoutOf(o);
        const { p, t } = cookUntil(cook('burger'), atPlate(step), l);
        const filling = `cooking.burger.${step === 1 ? 'patty' : 'tomato'}`;
        expect(names(p, t, l)).toEqual(expect.arrayContaining([filling, 'cooking.topBun', 'cooking.bar']));
        const at = waiting(p, t, l);
        const held = move(down(p, at, t, l), [at[0], at[1] - 3], t, l);
        expect(names(held, t, l)).toEqual(expect.arrayContaining([filling, 'cooking.word.add', `cooking.board.${o}`]));
        expect(names(held, t, l)).not.toContain('cooking.topBun');
        const back = up(held, at, t, l);
        expect(names(back, t + 1000, l)).toEqual(expect.arrayContaining(['cooking.topBun', 'cooking.bar']));
      }
    },
  );

  it('the pan holds the steak until it is on the bun, and only its last state', () => {
    const { p, t } = until('ketchup', 1);
    expect(names(p, t).filter((n) => /patty|steak|pan/i.test(n))).toEqual(['cooking.fryingPan', 'cooking.patty']);
    const done = gesture(gesture(p, t), ready(gesture(p, t), t));
    const u = ready(gesture(p, t), t);
    const steak = draw(done, u + 100).filter(named('cooking.patty'));
    const [x, y] = KITCHEN_LAYOUT.upright.bun;
    expect(steak).toHaveLength(1);
    expect(Math.abs(steak[0]!.x + 17 - (x + 23))).toBeLessThanOrEqual(1);
    expect(steak[0]!.y).toBeLessThan(y);
  });

  it('the knife is over the food while a chop shows, and goes when the chopping is done', () => {
    const { p, t } = until('lettuce', 3);
    const knife = (q: CookPlay, at: number) => draw(q, at).find(named('cooking.knife'));
    const rest = knife(p, t)!;
    expect([rest.x, rest.y]).toEqual([...KITCHEN_LAYOUT.upright.knife]);
    const once = tap(p, waiting(p, t), t);
    expect(knife(once, t + 60)!.x).toBeLessThan(rest.x);
    expect(knife(once, t + RECIPE.chopMs)).toMatchObject({ x: rest.x, y: rest.y });
    const { p: q, t: u } = until('cut', 3);
    expect(knife(q, u)).toBeUndefined();
  });

  it('the surprise has its name for the debug panel', () => {
    expect(RECIPE_RULES.solution(cook('burger', ROLLS), 0)).toBe('the tomato rolls away');
  });
});

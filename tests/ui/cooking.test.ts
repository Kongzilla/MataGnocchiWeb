import { describe, expect, it } from 'vitest';
import type { CookedStep, Recipe } from '../../src/sim';
import { COOK, DRAG, KITCHEN_LAYOUT, KITCHEN_SIZES, RECIPE, TOSS } from '../../src/ui/constants';
import {
  cookKey,
  cookView,
  gratesFreely,
  plateBar,
  settle,
  startCooking,
  taskNow,
  tasksOf,
} from '../../src/ui/minigame/cooking';
import type { CookPlay } from '../../src/ui/minigame/cooking';
import { itemAt, kitchenHit, kitchenHold, leavesLeft } from '../../src/ui/minigame/kitchenHands';
import { RECIPE_STEPS } from '../../src/ui/minigame/recipes';
import type { KitchenItem, Task } from '../../src/ui/minigame/recipes';
import type { StageLayout } from '../../src/ui/minigame/stage';
import {
  ADULT,
  CALM,
  COOKABLE,
  UP,
  YOUNG,
  atPlate,
  atSpoon,
  cook,
  cookUntil,
  down,
  drag,
  gesture,
  grate,
  middle,
  move,
  offers,
  ready,
  rub,
  seedWith,
  tap,
  target,
  targetBox,
  up,
  waiting,
} from './kitchen';
import type { At } from './kitchen';
import { ORIENTATIONS, layoutOf } from './stage';

// Cooking (milestone 12): what holds for every recipe, then the spaghetti: the recipe, its gestures, the two surprises, the plates and the keyboard.

const progress = ({ phase, step, task, count, flakes, eaten }: CookPlay) =>
  JSON.stringify({ phase, step, task, count, flakes, eaten });

/** Every moment of a recipe when something waits for the player. */
function turns(recipe: Recipe, seed: number, o: StageLayout) {
  const out: { p: CookPlay; t: number; now: Task; step: CookedStep; phase: CookPlay['phase'] }[] = [];
  let p = cook(recipe, seed);
  let t = 0;
  while (p.eaten === null) {
    t = ready(p, t);
    p = settle(p, t);
    const now = taskNow(p);
    if (now && p.phase !== 'bite') out.push({ p, t, now, step: p.step, phase: p.phase });
    p = gesture(p, t, o);
  }
  return out;
}

describe.each(COOKABLE)('every recipe: %s', (recipe) => {
  const COUNT: Record<Recipe, number> = { spaghetti: 18, burger: 19, friedRice: 21 };

  it.each(ORIENTATIONS)('is cooked and eaten in its gestures and Eat, %s', (o) => {
    const { p, t, gestures } = cookUntil(cook(recipe), atPlate(3), layoutOf(o));
    expect(gestures).toBe(COUNT[recipe]);
    expect(cookView(p, t).waits).toBe('eat');
    expect(gesture(p, t, layoutOf(o)).eaten).toBe(3);
  });

  it('every task has a name of its own in its step', () => {
    for (const step of RECIPE_STEPS[recipe]) expect(new Set(step.map((t) => t.id)).size).toBe(step.length);
  });

  it('each gesture plays only its own item, on its own target', () => {
    const targets = new Set(RECIPE_STEPS[recipe].flat().flatMap((t) => (t.kind === 'drag' ? [t.onto] : [])));
    for (const { p, t, now, step } of turns(recipe, seedWith(true, null), UP)) {
      const { waits } = cookView(p, t);
      const before = progress(p);
      const wrong: [string, CookPlay][] = [];
      const right = now.kind === 'drag' ? targetBox(now.onto, UP, recipe) : null;
      /** Let go there, it falls on the right target too: two places can share the same spot. */
      const falls = ([x, y]: At) => {
        if (!right) return false;
        const [[left, top], [w, h]] = right;
        const far = DRAG.dropMargin + 1;
        return x >= left - far && y >= top - far && x <= left + w + far && y <= top + h + far;
      };
      for (const item of Object.keys(KITCHEN_LAYOUT.upright.items) as KitchenItem[]) {
        const at = middle(item, UP);
        const same = kitchenHit(p, UP, ...at, t) === waits;
        // Pressing what waits for a tap is the tap, whatever the finger does next.
        if (same && now.kind === 'tap') continue;
        wrong.push([`tap ${item}`, tap(p, at, t)]);
        // So is moving the wok up, wherever it goes next.
        if (same && (now.kind === 'rub' || now.kind === 'toss')) continue;
        wrong.push([`rub ${item}`, rub(p, at, 6, t)]);
        for (const onto of targets) {
          const to = target(onto, UP, recipe);
          if (!same || !falls(to)) wrong.push([`${item} onto ${onto}`, drag(p, at, to, t)]);
        }
      }
      // Eat is at a plate only.
      const played = wrong.filter(([, q]) => q.eaten === null && progress(q) !== before).map(([name]) => name);
      expect(played, `${waits} at step ${step}`).toEqual([]);
    }
  });

  it.each(ORIENTATIONS)('a tap, or a finger that shakes, never drops what is to be dragged, %s', (o) => {
    const l = layoutOf(o);
    for (const { p, t, now } of turns(recipe, seedWith(true, null), l)) {
      if (now.kind !== 'drag') continue;
      const [x, y] = itemAt(p, now.item, o, t);
      const [w, h] = KITCHEN_SIZES[now.item];
      const dropped: string[] = [];
      for (let dy = 0; dy < h; dy += 2)
        for (let dx = 0; dx < w; dx += 2)
          for (const [mx, my] of [
            [0, 0],
            [-3, -4],
            [3, 4],
          ] as const) {
            const at: At = [x + dx, y + dy];
            const q = drag(p, at, [at[0] + mx, at[1] + my], t, l);
            if (progress(q) !== progress(p)) dropped.push(`${dx},${dy} by ${mx},${my}`);
          }
      expect(dropped, `${now.id}: ${now.item}`).toEqual([]);
    }
  });

  it.each(ORIENTATIONS)(
    'a wrong drop, a lost drag and a turned phone send any item home, to be tried again, %s',
    (o) => {
      const l = layoutOf(o);
      const other = layoutOf(o === 'upright' ? 'sideways' : 'upright');
      const drags = turns(recipe, seedWith(true, null), l).filter(({ now }) => now.kind === 'drag');
      expect(drags.length).toBeGreaterThan(6);
      for (const { p, t, now } of drags) {
        const item = now.kind === 'drag' ? now.item : null;
        const held = move(down(p, waiting(p, t, l), t, l), [3, 3], t, l);
        expect(held.hold?.item).toBe(item);
        for (const [home, slides] of [
          [up(held, [3, 3], t, l), true],
          [kitchenHold(held, l, { kind: 'cancel' }, t), true],
          [move(held, target('dish', other, recipe), t, other), false],
        ] as const) {
          expect(progress(home), item!).toBe(progress(p));
          expect(home.hold).toBeNull();
          expect(home.slide?.item ?? null).toBe(slides ? item : null);
          expect(progress(gesture(home, t, l)), item!).not.toBe(progress(p));
        }
      }
    },
  );

  it('the picture is the same looked at once or every 100 ms', () => {
    for (const { p, t } of turns(recipe, seedWith(true, 2), UP)) {
      const next = gesture(p, t);
      let often = next;
      for (let at = t; at < t + 4000; at += 100) often = settle(often, at);
      expect(cookView(often, t + 4000)).toEqual(cookView(next, t + 4000));
    }
  });

  it('is cooked from the keyboard, both surprises included, with Enter, left and right', () => {
    const items = RECIPE_STEPS[recipe].flat().flatMap((t) => (t.kind === 'wait' ? [] : [t.item]));
    let p = cook(recipe, seedWith(true, 2));
    let t = 0;
    const seen = new Set<string>();
    for (let i = 0; i < 40 && p.eaten === null; i++) {
      t = ready(p, t);
      seen.add(cookView(p, t).waits!);
      const kind = p.phase === 'cook' ? taskNow(settle(p, t))?.kind : null;
      const keys =
        kind === 'rub' ? ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'] : ['Enter'];
      for (const key of keys) {
        const next = cookKey(p, key, t);
        if (next === 'cancel') throw new Error('cancelled');
        p = next;
      }
      // The next toss, once the food is back in the wok.
      if (kind === 'toss') t += TOSS.ms;
    }
    expect(p.eaten).toBe(3);
    expect([...seen].sort()).toEqual([...new Set([...items, 'pet', 'eat'])].sort());
  });
});

describe('the recipe', () => {
  it("is the design's: 18 gestures in 3 steps", () => {
    const kinds = RECIPE_STEPS.spaghetti.map((step) => step.map((t) => t.kind).join(' '));
    expect(kinds).toEqual([
      'drag tap drag rub wait tap wait drag drag',
      'drag tap tap drag rub wait drag',
      'drag rub drag drag',
    ]);
    const words = RECIPE_STEPS.spaghetti.flatMap((step) => step.flatMap((t) => (t.kind === 'wait' ? [] : [t.word])));
    expect(words).toEqual([
      'pour',
      'heat',
      'add',
      'stir',
      'save',
      'drain',
      'serve',
      'add',
      'open',
      'heat',
      'add',
      'stir',
      'pour',
      'grate',
      'grate',
      'add',
      'pour',
    ]);
    const gestures = RECIPE_STEPS.spaghetti
      .flat()
      .map((t) => (t.kind === 'wait' || t.surprise ? 0 : t.kind === 'rub' ? 1 : t.times));
    expect(gestures.reduce((a, b) => a + b, 0)).toBe(18);
  });

  it('nothing plays while the result of a gesture shows', () => {
    const p = startCooking(CALM, 0, YOUNG, 'spaghetti');
    const poured = drag(p, middle('jug'), target('pot'), 100);
    expect(cookView(poured, 100)).toMatchObject({ waits: null, result: 'jug', word: null });
    expect(tap(poured, middle('knob'), 1099)).toBe(poured);
    expect(cookView(poured, 1100)).toMatchObject({ waits: 'knob', result: null, word: 'heat' });
  });

  it('the can is dragged over the pan, then a tap opens it', () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(1));
    expect(cookView(tap(p, middle('can'), t), t)).toMatchObject({ phase: 'plate', step: 1, canGoOn: true });
    const put = drag(p, middle('can'), target('pan'), t);
    // It glides from the finger to its place.
    expect(put).toMatchObject({ phase: 'cook', step: 2, task: 1, hold: null, slide: { item: 'can', startedAt: t } });
    expect(cookView(put, t)).toMatchObject({ waits: 'can', word: 'open', result: null });
    const opened = tap(put, waiting(put, t + 100), t + 100);
    expect(cookView(opened, t + 100)).toMatchObject({ waits: null, result: 'can', task: 2 });
    expect(cookView(opened, t + 1100).waits).toBe('knob');
  });

  it('the grater is dragged over the plate, then the parmesan is rubbed on it', () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(2));
    expect(cookView(p, t).waits).toBe('grater');
    const put = drag(p, middle('grater'), target('dish'), t);
    expect(put).toMatchObject({ phase: 'cook', step: 3, task: 1, slide: { item: 'grater', startedAt: t } });
    expect(cookView(put, t)).toMatchObject({ waits: 'parmesan', word: 'grate' });
  });

  it.each([1, 2] as const)('the stove takes 1 s to heat, step %i', (step) => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), (q, at) => {
      const v = cookView(q, at);
      return v.step === step && v.waits === 'knob';
    });
    const on = gesture(p, t);
    expect(cookView(on, t + 999)).toMatchObject({ waits: null, result: 'knob' });
    expect(cookView(on, t + 1000).waits).toBe(step === 1 ? 'pasta' : 'salt');
  });
});

it('the pot is drained over the sink, then served; the salt goes in the sauce before it is stirred', () => {
  const at = (id: string, step: 1 | 2) =>
    cookUntil(cook('spaghetti'), (q, now) => cookView(q, now).step === step && cookView(q, now).now === id);
  const { p: cooked, t: then } = at('drain', 1);
  const pot = { p: settle(cooked, then), t: then };
  // Not onto the plate: there is water in it.
  const wrong = drag(pot.p, middle('pot'), [60, 100], pot.t);
  expect(progress(wrong)).toBe(progress(pot.p));
  const drained = drag(pot.p, middle('pot'), target('sink'), pot.t);
  expect(cookView(drained, pot.t)).toMatchObject({ waits: null, result: 'pot', word: null });
  expect(cookView(drained, pot.t + RECIPE.pourMs)).toMatchObject({ waits: 'pot', word: 'serve' });
  const { p, t } = at('salt', 2);
  expect(cookView(p, t)).toMatchObject({ waits: 'salt', word: 'add' });
  expect(cookView(gesture(p, t), t + RECIPE.pourMs)).toMatchObject({ waits: 'spoon', word: 'stir' });
});

describe('dragging', () => {
  const start = () => startCooking(CALM, 0, YOUNG, 'spaghetti');
  const pours = (p: CookPlay, t: number) => progress(drag(p, middle('jug'), target('pot'), t)) !== progress(start());

  it('a wrong drop slides back and can be tried again', () => {
    const missed = drag(start(), middle('jug'), [10, 50], 100);
    expect(missed).toMatchObject({ hold: null, slide: { item: 'jug', startedAt: 100 } });
    expect(progress(missed)).toBe(progress(start()));
    expect(pours(missed, 150)).toBe(true);
  });

  it('so does a drag the browser took away', () => {
    const held = move(down(start(), middle('jug'), 100), [60, 100], 110);
    const taken = kitchenHold(held, UP, { kind: 'cancel' }, 120);
    expect(taken).toMatchObject({ hold: null, slide: { item: 'jug' } });
    expect(progress(taken)).toBe(progress(start()));
    expect(pours(taken, 130)).toBe(true);
  });

  it('a drag held while the phone turns goes back home, and can be tried again', () => {
    const side = layoutOf('sideways');
    const held = move(down(start(), middle('jug'), 100), [60, 100], 110);
    for (const turned of [move(held, target('pot', side), 120, side), up(held, target('pot', side), 120, side)]) {
      expect(turned).toMatchObject({ hold: null, slide: null });
      expect(progress(turned)).toBe(progress(start()));
      expect(progress(drag(turned, middle('jug', side), target('pot', side), 130, side))).not.toBe(progress(start()));
    }
  });

  it('a pointer that holds nothing does nothing', () => {
    const p = start();
    expect(move(p, [60, 100], 100)).toBe(p);
    expect(up(p, [60, 100], 100)).toBe(p);
    expect(kitchenHold(p, UP, { kind: 'cancel' }, 100)).toBe(p);
  });
});

describe('rubbing', () => {
  it.each([1, 2] as const)('stirring takes 6 strokes, in one go or several, step %i', (step) => {
    const { p, t } = cookUntil(cook('spaghetti'), atSpoon(step));
    const spoon = waiting(p, t);
    const five = rub(p, spoon, 5, t);
    expect(cookView(five, t)).toMatchObject({ waits: 'spoon', count: 5, word: 'stir' });
    expect(cookView(rub(five, spoon, 1, t), t)).toMatchObject({ waits: null, result: 'spoon' });
    expect(cookView(rub(p, spoon, 6, t), t)).toMatchObject({ waits: null, result: 'spoon' });
  });

  const grating = () =>
    cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), (p, t) => cookView(p, t).waits === 'parmesan');

  it.each(ORIENTATIONS.flatMap((o) => [[o, 1, 'pot', 'boil'] as const, [o, 2, 'pan', 'simmer'] as const]))(
    'the spoon is taken anywhere on what it stirs in too, %s, step %i: the %s',
    (o, step, cooker, next) => {
      const l = layoutOf(o);
      const { p, t } = cookUntil(cook('spaghetti'), atSpoon(step), l);
      const [x, y] = KITCHEN_LAYOUT[o].items[cooker];
      const [width, height] = KITCHEN_SIZES[cooker];
      for (const at of [
        [x + 2, y + height / 2],
        [x + width - 3, y + height / 2],
        [x + width / 2, y + height - 2],
      ] as const) {
        expect(kitchenHit(p, l, at[0], at[1], t)).toBe('spoon');
        expect(cookView(rub(p, at, 6, t, l), t).now).toBe(next);
      }
    },
  );

  it('the parmesan goes on for as long as it is held, and keeps its flakes', () => {
    const { p, t } = grating();
    const [x, y] = KITCHEN_LAYOUT.upright.overPlate;
    const strokes = (n: number) => {
      let q = down(p, middle('parmesan'), t);
      for (let i = 0; i <= n; i++) q = move(q, [x + 11, y + (i % 2 ? 10 : 24)], t);
      return q;
    };
    const held = strokes(9);
    expect(cookView(held, t)).toMatchObject({ phase: 'cook', step: 3, waits: 'basil', word: 'add' });
    expect(held.hold?.item).toBe('parmesan');
    expect(gratesFreely(held)).toBe(true);
    expect(held.flakes).toBeGreaterThanOrEqual(9);
    expect(strokes(60).flakes).toBe(COOK.flakesMax);
    // Let go, or taken away by the browser or a turn of the phone: enough is grated, it is over.
    const side = layoutOf('sideways');
    for (const q of [
      up(held, [x + 11, y + 10], t),
      kitchenHold(held, UP, { kind: 'cancel' }, t),
      move(held, [50, 50], t, side),
    ]) {
      expect(gratesFreely(q)).toBe(false);
      expect(kitchenHit(q, UP, ...middle('parmesan'), t)).toBeNull();
      expect(q.flakes).toBe(held.flakes);
      expect(cookView(q, t).waits).toBe('basil');
    }
  });

  it('let go before there is enough, the parmesan can be taken again', () => {
    const { p, t } = grating();
    const five = grate(p, 5, t);
    expect(kitchenHit(five, UP, ...middle('parmesan'), t)).toBe('parmesan');
    expect(cookView(grate(five, 1, t), t).waits).toBe('basil');
  });

  it('grating takes 6 strokes', () => {
    const { p, t } = grating();
    expect(cookView(grate(p, 5, t), t)).toMatchObject({ waits: 'parmesan', count: 5, word: 'grate' });
    expect(cookView(grate(p, 6, t), t).waits).toBe('basil');
  });

  it('the parmesan is only grated against the grater', () => {
    const { p, t } = grating();
    // Pressed, or rubbed where it lies: nothing falls.
    for (const q of [tap(p, middle('parmesan'), t), rub(p, middle('parmesan'), 6, t)]) {
      expect(cookView(q, t)).toMatchObject({ waits: 'parmesan', count: 0 });
      expect(q.flakes).toBe(0);
    }
    // The way to the grater is no stroke either, however long.
    const [x, y] = KITCHEN_LAYOUT.upright.overPlate;
    let q = down(p, middle('parmesan'), t);
    for (let far = 60; far >= 0; far -= 4) q = move(q, [x + 10, y + KITCHEN_SIZES.grater[1] + 14 + far], t);
    expect(q.flakes).toBe(0);
  });

  it('the parmesan stays under the finger, and slides back from there', () => {
    const { p, t } = grating();
    const [x, y] = middle('parmesan');
    const home = KITCHEN_LAYOUT.upright.items.parmesan;
    const let_go = up(move(down(p, [x, y], t), [x - 30, y - 40], t), [x - 30, y - 40], t);
    expect(let_go.slide).toMatchObject({ item: 'parmesan', from: [home[0] - 30, home[1] - 40] });
  });

  it('a leaf of basil is picked anywhere on the plant, and comes under the finger', () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), (q, at) => cookView(q, at).waits === 'basil');
    const [x, y] = KITCHEN_LAYOUT.upright.items.basil;
    const [w, h] = KITCHEN_SIZES.basil;
    for (const at of [
      [x + 1, y + 1],
      [x + w - 2, y + h - 2],
    ] as const) {
      const { hold } = down(p, at, t);
      expect(Math.abs(hold!.home[0] + KITCHEN_SIZES.leaf[0] / 2 - at[0])).toBeLessThanOrEqual(1);
      expect(Math.abs(hold!.home[1] + KITCHEN_SIZES.leaf[1] / 2 - at[1])).toBeLessThanOrEqual(1);
      expect(drag(p, at, target('dish'), t).count).toBe(1);
      expect(drag(p, at, [60, 40 - DRAG.dropMargin], t)).toMatchObject({ count: 0, slide: { item: 'basil' } });
    }
  });
});

describe('the dash of oil', () => {
  it('ends the recipe, once the three leaves are on the plate', () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), (q, at) => cookView(q, at).waits === 'oil');
    expect(cookView(p, t)).toMatchObject({ step: 3, phase: 'cook', word: 'pour' });
    expect(tasksOf('spaghetti', 3).at(-1)).toMatchObject({ kind: 'drag', item: 'oil', onto: 'dish', times: 1 });
    // No leaf left on the plant, nor before that one missing.
    expect(leavesLeft(p)).toBe(0);
    const before = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), (q, at) => cookView(q, at).waits === 'basil');
    expect(leavesLeft(before.p)).toBe(3);
    const poured = gesture(p, t);
    expect(cookView(poured, t + 100).result).toBe('oil');
    const end = ready(poured, t);
    expect(cookView(poured, end)).toMatchObject({ step: 3, phase: 'plate', waits: 'eat' });
  });
});

describe('the surprises', () => {
  it('both come 36 to 44% of the time, the bite before each plate as often', () => {
    const all = Array.from({ length: 4000 }, (_, i) => startCooking(i * 7919, 0, YOUNG, 'spaghetti').surprises);
    const share = (f: (s: CookPlay['surprises']) => boolean) => (100 * all.filter(f).length) / all.length;
    expect(share((s) => s.own)).toBeGreaterThan(36);
    expect(share((s) => s.own)).toBeLessThan(44);
    expect(share((s) => s.bite !== null)).toBeGreaterThan(36);
    expect(share((s) => s.bite !== null)).toBeLessThan(44);
    // Independent: both 16% of the time.
    expect(share((s) => s.own && s.bite !== null)).toBeGreaterThan(13);
    expect(share((s) => s.own && s.bite !== null)).toBeLessThan(19);
    for (const step of [1, 2, 3]) {
      expect(share((s) => s.bite === step)).toBeGreaterThan(11);
      expect(share((s) => s.bite === step)).toBeLessThan(16);
    }
    expect(startCooking(5, 0, YOUNG, 'spaghetti').surprises).toEqual(
      startCooking(5, 9999, ADULT, 'spaghetti').surprises,
    );
  });

  it('the pot boils over 1 s into the wait, waits for its tap, then the last second plays', () => {
    const { p, t } = cookUntil(startCooking(seedWith(true, null), 0, YOUNG, 'spaghetti'), atSpoon(1));
    const pasta = gesture(p, t);
    const start = t + 500;
    expect(cookView(pasta, start + RECIPE.cookMs / 2 - 1)).toMatchObject({
      waits: null,
      word: null,
      surprise: false,
    });
    for (const late of [RECIPE.cookMs / 2, 60_000]) {
      expect(cookView(pasta, start + late)).toMatchObject({ waits: 'knob', word: 'save', surprise: true });
      const calm = tap(pasta, middle('knob'), start + late);
      expect(cookView(calm, start + late + 999)).toMatchObject({ waits: null, surprise: false });
      expect(cookView(calm, start + late + 1000)).toMatchObject({ waits: 'pot', word: 'drain' });
    }
  });

  it('a calm pot ends its wait by itself after 2 s', () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atSpoon(1));
    const pasta = gesture(p, t);
    expect(cookView(pasta, t + 2499).waits).toBeNull();
    expect(cookView(pasta, t + 2500).waits).toBe('pot');
  });

  it.each([1, 2, 3] as const)('the pet takes its bite just before plate %i, until it is tapped', (step) => {
    const { p, t, gestures } = cookUntil(
      startCooking(seedWith(false, step), 0, YOUNG, 'spaghetti'),
      (q, at) => cookView(q, at).waits === 'pet',
    );
    expect(gestures).toBe([6, 12, 18][step - 1]);
    expect(cookView(p, t + 60_000)).toMatchObject({ phase: 'bite', step, waits: 'pet', word: 'catch' });
    expect(cookView(gesture(p, t), t)).toMatchObject({ phase: 'plate', step });
  });
});

describe('the clock of a wait', () => {
  const clock = (p: CookPlay, at: number) => cookView(p, at).clock;

  it.each([1, 2] as const)('shows while the stove heats, step %i', (step) => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), (q, at) => {
      const v = cookView(q, at);
      return v.step === step && v.waits === 'knob';
    });
    expect(clock(p, t)).toBe(false);
    const on = gesture(p, t);
    expect([0, 999, 1000].map((ms) => clock(on, t + ms))).toEqual([true, true, false]);
  });

  it('shows while the pasta cooks, but not while the pot boils over', () => {
    const { p, t } = cookUntil(startCooking(seedWith(true, null), 0, YOUNG, 'spaghetti'), atSpoon(1));
    const pasta = gesture(p, t);
    // The last stroke shows first.
    expect([499, 500, 1499, 1500].map((ms) => clock(pasta, t + ms))).toEqual([false, true, true, false]);
    const calm = tap(pasta, middle('knob'), t + 9000);
    expect([9000, 9999, 10_000].map((ms) => clock(calm, t + ms))).toEqual([true, true, false]);
  });

  it('shows while the sauce cooks, and never for a gesture', () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atSpoon(2));
    const stirred = gesture(p, t);
    expect([0, 500, 2499, 2500].map((ms) => clock(stirred, t + ms))).toEqual([false, true, true, false]);
    const poured = drag(startCooking(CALM, 0, YOUNG, 'spaghetti'), middle('jug'), target('pot'), 0);
    expect(clock(poured, 500)).toBe(false);
  });
});

describe('a plate', () => {
  it('the next item goes on, and Eat ends the game with that dish', () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(1));
    expect(cookView(p, t)).toMatchObject({ waits: 'can', canGoOn: true, word: null, offer: YOUNG[0] });
    const [x, y] = KITCHEN_LAYOUT.upright.dishes.spaghetti.eat;
    expect(tap(p, [x + 5, y + 5], t).eaten).toBe(1);
    expect(gesture(p, t)).toMatchObject({ phase: 'cook', step: 2, eaten: null });
  });

  it("one the pet can't pay for next shows only Eat, and it blinks", () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, offers(1, 1), 'spaghetti'), atPlate(2));
    expect(cookView(p, t)).toMatchObject({ waits: 'eat', canGoOn: false });
    expect(drag(p, middle('grater'), target('dish'), t)).toBe(p);
    expect(gesture(p, t).eaten).toBe(2);
  });

  it('what waits blinks, unlit first', () => {
    const p = startCooking(CALM, 1000, YOUNG, 'spaghetti');
    expect([0, 499, 500, 999, 1000].map((ms) => cookView(p, 1000 + ms).lit)).toEqual([false, false, true, true, false]);
  });

  it('the bar: what the pet has, what the plate adds, and the star where the last step ends', () => {
    expect(plateBar(1, 5, YOUNG, 1)).toEqual({ have: 1, gain: 1.5, max: 5, star: 4.5 });
    expect(plateBar(1, 5, ADULT, 2)).toEqual({ have: 1, gain: 3, max: 5, star: 4.5 });
    expect(plateBar(0, 5, YOUNG, 1)).toEqual({ have: 0, gain: 1.5, max: 5, star: 3.5 });
    // On the last point at most.
    expect(plateBar(4, 5, YOUNG, 3)).toEqual({ have: 4, gain: 1, max: 5, star: 4.5 });
    expect(plateBar(1, 3, YOUNG, 1)).toEqual({ have: 1, gain: 1.5, max: 3, star: 2.5 });
    expect(plateBar(3.5, 3, YOUNG, 1)).toEqual({ have: 3, gain: 0, max: 3, star: 2.5 });
  });
});

describe('the keyboard', () => {
  const key = (p: CookPlay, k: string, t: number): CookPlay => {
    const next = cookKey(p, k, t);
    if (next === 'cancel') throw new Error('cancelled');
    return next;
  };
  it('holding one arrow never rubs', () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), (q, at) => cookView(q, at).waits === 'spoon');
    let q = p;
    for (let i = 0; i < 20; i++) q = key(q, 'ArrowLeft', t);
    expect(q.count).toBe(1);
    expect(key(q, 'Enter', t)).toBe(q);
  });

  it('Eat from the keyboard at a plate, and back to the item', () => {
    const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atPlate(1));
    expect(cookView(p, t).keyboard).toBe('item');
    const onEat = key(p, 'ArrowLeft', t);
    expect(cookView(onEat, t).keyboard).toBe('eat');
    expect(key(onEat, 'Enter', t).eaten).toBe(1);
    expect(key(key(onEat, 'ArrowRight', t), 'Enter', t)).toMatchObject({ phase: 'cook', step: 2, eaten: null });
  });

  it('the parmesan goes on with left and right until Enter takes the basil', () => {
    const { p, t } = cookUntil(
      startCooking(CALM, 0, YOUNG, 'spaghetti'),
      (q, at) => cookView(q, at).waits === 'parmesan',
    );
    let q = p;
    for (let i = 0; i < 10; i++) q = key(q, i % 2 ? 'ArrowRight' : 'ArrowLeft', t);
    expect(q.flakes).toBe(10);
    q = key(q, 'Enter', t);
    expect(q).toMatchObject({ count: 1, flakes: 10 });
    expect(gratesFreely(q)).toBe(false);
  });

  it('up, then Enter, is the Back button at any step', () => {
    const p = startCooking(CALM, 0, YOUNG, 'spaghetti');
    const onBack = key(p, 'ArrowUp', 0);
    expect(cookView(onBack, 0).keyboard).toBe('back');
    expect(cookKey(onBack, 'Enter', 0)).toBe('cancel');
    expect(cookView(key(onBack, 'ArrowDown', 0), 0).keyboard).toBe('item');
  });

  it('an item held by the pointer is let go when a key plays it', () => {
    const held = move(down(startCooking(CALM, 0, YOUNG, 'spaghetti'), middle('jug'), 0), [60, 100], 0);
    expect(key(held, 'Enter', 0)).toMatchObject({ hold: null, task: 1 });
  });
});

it('the picture is the same drawn once at the end or all along', () => {
  // The view reads the play and the time only: nothing is counted between two draws.
  const { p, t } = cookUntil(startCooking(CALM, 0, YOUNG, 'spaghetti'), atSpoon(1));
  const pasta = gesture(p, t);
  for (let at = t; at < t + 5000; at += 100) cookView(pasta, at);
  expect(tap(pasta, middle('jug'), t + 5000)).toBe(pasta);
  expect(cookView(pasta, t + 5000)).toEqual(cookView({ ...pasta }, t + 5000));
  expect(cookView(pasta, t + 5000).waits).toBe('pot');
});

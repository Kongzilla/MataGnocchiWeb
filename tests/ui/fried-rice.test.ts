import { describe, expect, it } from 'vitest';
import type { CookedStep } from '../../src/sim';
import { DRAG, KITCHEN_LAYOUT, KNIFE, RECIPE, TOSS } from '../../src/ui/constants';
import { cookKey, cookView, isDone, settle, tossOf } from '../../src/ui/minigame/cooking';
import type { CookPlay, Lift } from '../../src/ui/minigame/cooking';
import { kitchenHover } from '../../src/ui/minigame/kitchenHands';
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
  drag,
  gesture,
  move,
  ready,
  seedWith,
  shake,
  tap,
  target,
  up,
  waiting,
} from './kitchen';
import { ORIENTATIONS, WIDEST_PET, layoutOf, named } from './stage';

// Cooking the fried rice (milestone 12): the rice cooker that ends a step by itself, the flames, the wok that tosses
// the rice, and its picture.

const FLAMES = seedWith(true, null);
/** The rice up to this task of this step. */
const at = (task: string, step: CookedStep, o = UP) =>
  cookUntil(
    cook('friedRice'),
    (p, t) => {
      const v = cookView(p, t);
      return v.phase === 'cook' && v.step === step && v.now === task;
    },
    o,
  );
/** The rice up to the moment this item waits, in this step. */
const until = (waits: KitchenItem, step: CookedStep, seed = CALM, o = UP) =>
  cookUntil(
    cook('friedRice', seed),
    (p, t) => {
      const v = cookView(p, t);
      return v.phase === 'cook' && v.step === step && v.waits === waits;
    },
    o,
  );
const draw = (p: CookPlay, t: number, o = UP): ScreenCommand[] =>
  RECIPE_RULES.commands(p, { layout: o, pet: WIDEST_PET, realNow: t, hunger: { value: 1, max: 5 } });
const names = (p: CookPlay, t: number, o = UP) => draw(p, t, o).map((c) => c.sprite.name);
const progress = ({ phase, step, task, count, eaten }: CookPlay) => ({ phase, step, task, count, eaten });

it("is the design's: 19 gestures in 3 steps, 6 strokes at every stir", () => {
  const steps = RECIPE_STEPS.friedRice;
  expect(steps.map((step) => step.map((t) => t.kind).join(' '))).toEqual([
    'drag drag tap wait',
    'drag tap drag rub drag drag rub toss',
    'drag rub toss tap drag drag drag',
  ]);
  expect(steps.map((step) => step.flatMap((t) => (t.kind === 'wait' ? [] : [t.word])).join(' '))).toEqual([
    'pour add heat',
    'pour heat add stir add save stir toss',
    'add stir toss chop serve add pour',
  ]);
  const all = steps.flat();
  const count = all.map((t) =>
    t.kind === 'wait' || t.surprise ? 0 : t.kind === 'rub' || t.kind === 'toss' ? 1 : t.times,
  );
  expect(count.reduce((a, b) => a + b, 0)).toBe(19);
  expect(all.flatMap((t) => (t.kind === 'rub' ? [t.strokes] : []))).toEqual([6, 6, 6]);
});

describe('the rice cooker', () => {
  it('ends the step by itself, 2 s after its button, looked at once or every 100 ms', () => {
    const { p, t } = until('button', 1);
    expect(cookView(p, t).word).toBe('heat');
    const on = tap(p, waiting(p, t), t);
    expect(cookView(on, t)).toMatchObject({ waits: null, clock: true, phase: 'cook' });
    expect(cookView(on, t + RECIPE.cookMs - 1)).toMatchObject({ phase: 'cook', clock: true });
    expect(cookView(on, t + RECIPE.cookMs)).toMatchObject({ phase: 'plate', step: 1, waits: 'riceOil', clock: false });
    let often = on;
    for (let at = t; at <= t + 5000; at += 100) often = settle(often, at);
    expect(often).toEqual(settle(on, t + 5000));
    expect(often.since).toBe(t + RECIPE.cookMs);
  });

  it('the pet can take its bite there too', () => {
    const { p, t } = until('button', 1, seedWith(false, 1));
    const on = tap(p, waiting(p, t), t);
    expect(cookView(on, t + RECIPE.cookMs)).toMatchObject({ phase: 'bite', waits: 'pet', word: 'catch' });
  });
});

describe('the flames', () => {
  it.each(ORIENTATIONS)('the lid is there only while the wok is on fire, and puts it out, %s', (o) => {
    const l = layoutOf(o);
    const isLid = (n: string) => n === 'cooking.lid';
    const isFire = (n: string) => n.startsWith('cooking.fire');
    const calm = until('spatula', 2, CALM, l);
    expect(names(calm.p, calm.t, l).filter((n) => isLid(n) || isFire(n))).toEqual([]);

    const { p, t } = until('lid', 2, FLAMES, l);
    expect(isDone(p, 'addRice')).toBe(true);
    expect(cookView(p, t + 60_000)).toMatchObject({ waits: 'lid', word: 'save', surprise: true });
    expect(names(p, t, l).filter(isLid)).toHaveLength(1);
    expect(names(p, t, l).filter(isFire)).toHaveLength(1);
    const put = gesture(p, t, l);
    expect(names(put, t + 100, l).filter(isLid)).toHaveLength(1);
    expect(names(put, t + 100, l).filter(isFire)).toEqual([]);
    const after = ready(put, t);
    expect(cookView(put, after)).toMatchObject({ waits: 'spatula', word: 'stir' });
    expect(names(put, after, l).filter((n) => isLid(n) || isFire(n))).toEqual([]);
  });
});

describe('tossing the rice', () => {
  it('a quick move up tosses, a slow one, a short one or one down do not', () => {
    const go = (...moves: [y: number, at: number][]) => {
      let lift: Lift = { y: 100, at: 0, fresh: true };
      const tosses: boolean[] = [];
      for (const [y, at] of moves) {
        const next = tossOf(lift, y, at);
        lift = next.lift;
        tosses.push(next.tossed);
      }
      return tosses;
    };
    expect(go([96, 30], [100 - TOSS.upPx, 60])).toEqual([false, true]);
    expect(go([100 - TOSS.upPx + 1, 60])).toEqual([false]);
    expect(go([140, 60])).toEqual([false]);
    // As far, but slowly.
    expect(go(...Array.from({ length: 30 }, (_, i): [number, number] => [100 - i, 50 * (i + 1)]))).not.toContain(true);
    // Down then up at once: from the lowest point.
    expect(go([110, 40], [104, 80], [102, 100])).toEqual([false, false, true]);
  });

  const start = (o = UP) => at('serve', 3, o);
  const flies = (p: CookPlay, t: number, o = UP) => draw(p, t, o).filter(named('cooking.toss')).length > 0;

  it('in the hand, the rice flies over the wok for a moment, and nothing else changes', () => {
    const { p, t } = start();
    const [x, y] = waiting(p, t);
    const held = down(p, [x, y], t);
    expect(flies(held, t)).toBe(false);
    const up1 = move(move(held, [x, y - 5], t + 30), [x, y - 12], t + 60);
    expect(flies(up1, t + 100)).toBe(true);
    expect(flies(up1, t + 60 + TOSS.ms)).toBe(false);
    expect(progress(up1)).toEqual(progress(held));
    // One toss at a time, however far the wok goes; then again.
    const more = move(up1, [x, y - 40], t + 90);
    expect(more.tossedAt).toBe(up1.tossedAt);
    const again = move(move(more, [x, y], t + 1000), [x, y - 20], t + 1050);
    expect(again.tossedAt).toBe(t + 1050);
    // Over the wok, wherever it is.
    const wok = draw(up1, t + 300).find(named('cooking.wok'))!;
    const rice = draw(up1, t + 300).find(named('cooking.toss'))!;
    expect(rice.y).toBeLessThan(wok.y);
    expect(Math.abs(rice.x + rice.sprite.width / 2 - (wok.x + wok.sprite.width / 2))).toBeLessThanOrEqual(1);
  });

  it('let go away from the bowl, it tosses and slides back, and can be served after', () => {
    const { p, t } = start();
    const missed = drag(p, waiting(p, t), [20, 60], t);
    expect(missed).toMatchObject({ hold: null, slide: { item: 'wok' }, tossedAt: t });
    expect(progress(missed)).toEqual(progress(p));
    expect(flies(missed, t + 100)).toBe(true);
    const served = gesture(missed, t + 1000);
    expect(cookView(served, t + 1000).result).toBe('wok');
    expect(flies(served, t + 1100)).toBe(false);
  });

  it('left and right toss it from the keyboard, and Enter serves', () => {
    const { p, t } = start();
    const tossed = cookKey(p, 'ArrowLeft', t) as CookPlay;
    expect(flies(tossed, t + 100)).toBe(true);
    expect(progress(tossed)).toEqual(progress(p));
    // The same arrow, held down: the rice falls first.
    expect((cookKey(tossed, 'ArrowLeft', t + 100) as CookPlay).tossedAt).toBe(t);
    expect((cookKey(tossed, 'ArrowRight', t + TOSS.ms) as CookPlay).tossedAt).toBe(t + TOSS.ms);
    expect(cookView(cookKey(tossed, 'Enter', t) as CookPlay, t).result).toBe('wok');
  });

  it('turning the phone with the wok in the hand sends it home, and the step goes on', () => {
    const { p, t } = start();
    const side = layoutOf('sideways');
    const held = move(down(p, waiting(p, t), t), [40, 60], t + 200);
    const turned = move(held, [100, 60], t + 250, side);
    expect(turned).toMatchObject({ hold: null, slide: null, lift: null });
    const wok = draw(turned, t + 250, side).find(named('cooking.wok'))!;
    expect([wok.x, wok.y]).toEqual([...KITCHEN_LAYOUT.sideways.items.wok]);
    expect(cookView(gesture(turned, t + 300, side), t + 300).result).toBe('wok');
  });
});

describe('the tosses the recipe asks for', () => {
  const TOSSES = [
    ['tossRice', 2, null, 'rice'],
    ['tossAll', 3, 'chop', 'mixed'],
  ] as const;

  it.each(TOSSES)('%s: two quick moves up, in one hold or two, then the wok goes home', (task, step, next, food) => {
    const { p, t } = at(task, step);
    expect(cookView(p, t)).toMatchObject({ waits: 'wok', word: 'toss' });
    const together = shake(p, 2, t);
    const once = shake(p, 1, t);
    expect(once.count).toBe(1);
    const apart = shake(once, 1, t + 1000);
    for (const q of [together, apart]) {
      expect(q).toMatchObject({ hold: null, lift: null, slide: { item: 'wok' } });
      const v = cookView(q, ready(q, t));
      expect(v.phase === 'plate' ? null : v.now).toBe(next);
    }
    expect(names(once, t + 100)).toContain(`cooking.toss.${food}.${1 + (Math.floor((t + 100) / 500) % 2)}`);
  });

  it('one long move is one toss, and a tap, a small or a sideways move none', () => {
    const { p, t } = at('tossRice', 2);
    const [x, y] = waiting(p, t);
    let q = down(p, [x, y], t);
    for (let i = 1; i <= 10; i++) q = move(q, [x, y - 10 * i], t + 20 * i);
    expect(q.count).toBe(1);
    // Let go after a toss, the wok only goes home.
    expect(up(q, [x, y - 100], t + 1000)).toMatchObject({ count: 1, hold: null });
    for (const to of [
      [x, y],
      [x, y - TOSS.upPx + 1],
      [x + 40, y],
    ] as const) {
      const none = drag(p, [x, y], to, t);
      expect(progress(none)).toEqual(progress(p));
      expect(none.tossedAt).toBe(p.tossedAt);
    }
  });

  it('a slow hand tosses when it lets the lifted wok go', () => {
    const { p, t } = at('tossRice', 2);
    const [x, y] = waiting(p, t);
    let q = p;
    for (const from of [t, t + 5000]) {
      q = down(q, [x, y], from);
      for (let i = 1; i <= 20; i++) q = move(q, [x, y - i], from + 100 * i);
      q = up(q, [x, y - 20], from + 2500);
    }
    expect(isDone(q, 'tossRice')).toBe(true);
  });

  it('on a keyboard, each arrow or Enter is a toss, never two at once', () => {
    for (const key of ['ArrowLeft', 'ArrowRight', 'Enter']) {
      const { p, t } = at('tossAll', 3);
      const once = cookKey(p, key, t) as CookPlay;
      expect(once.count).toBe(1);
      expect(cookKey(once, key, t + TOSS.ms - 1)).toBe(once);
      expect(isDone(cookKey(once, key, t + TOSS.ms) as CookPlay, 'tossAll')).toBe(true);
    }
  });
});

describe('the small knife', () => {
  it('follows the pointer over the scallions, and goes home when it leaves', () => {
    const { p, t } = at('chop', 3);
    const knife = (q: CookPlay, ms: number) => draw(q, ms).find(named('cooking.smallKnife'))!;
    const [x, y] = waiting(p, t);
    const over = kitchenHover(p, UP, [x, y], t);
    expect(knife(over, t).x).toBe(x - KNIFE.size.small[0] / 2);
    const left = kitchenHover(over, UP, [x, 100], t);
    const [homeX, homeY] = KITCHEN_LAYOUT.upright.smallKnife;
    expect(knife(left, t + DRAG.slideBackMs)).toMatchObject({ x: homeX, y: homeY });
  });
});

describe('its picture', () => {
  it.each(ORIENTATIONS)('the bowl comes full by itself at plates 1 and 2, and leaves with the next item, %s', (o) => {
    const l = layoutOf(o);
    for (const [step, next, into] of [
      [1, 'riceOil', 'cooking.wok.empty'],
      [2, 'vegetables', 'cooking.wok.fried'],
    ] as const) {
      const { p, t } = cookUntil(cook('friedRice'), atPlate(step), l);
      expect(names(p, t, l)).toEqual(
        expect.arrayContaining([`cooking.bowl.${step}`, 'cooking.bar', `cooking.${next}`]),
      );
      const at = waiting(p, t, l);
      const held = move(down(p, at, t, l), [at[0], at[1] - 3], t, l);
      expect(names(held, t, l)).toContain(into);
      expect(names(held, t, l).filter((n) => /bowl|bar|eat/.test(n))).toEqual([]);
      const back = up(held, at, t, l);
      expect(names(back, t + 1000, l)).toEqual(expect.arrayContaining([`cooking.bowl.${step}`, 'cooking.bar']));
    }
  });

  it('its oil has a bottle and a place of its own, and never moves from one step to the next', () => {
    const { p, t } = cookUntil(cook('friedRice'), atPlate(1));
    const missed = drag(p, waiting(p, t), [10, 60], t);
    const oil = (q: CookPlay, at: number) => draw(q, at).find(named('cooking.riceOil'))!;
    expect([oil(missed, t + DRAG.slideBackMs).x, oil(missed, t + DRAG.slideBackMs).y]).toEqual([
      oil(p, t).x,
      oil(p, t).y,
    ]);
    expect(names(p, t)).not.toContain('cooking.oil');
  });

  it('the wok shows what is in it', () => {
    const seen: string[] = [];
    let p = cook('friedRice', FLAMES);
    let t = 0;
    while (p.eaten === null) {
      t = ready(p, t);
      const wok = names(p, t).find((n) => n.startsWith('cooking.wok'));
      if (wok && seen.at(-1) !== wok) seen.push(wok);
      p = gesture(p, t);
    }
    expect(seen.map((n) => n.replace('cooking.wok.', ''))).toEqual([
      'oil',
      'eggs',
      'omelette',
      'rice',
      'fried',
      'vegetables',
      'mixed',
    ]);
  });

  it('the scallions are chopped, then go on top of the full bowl, and the soy sauce makes it golden', () => {
    const { p, t } = until('scallions', 3);
    expect(cookView(p, t).word).toBe('chop');
    expect(names(p, t)).toEqual(expect.arrayContaining(['cooking.scallions', 'cooking.smallKnife']));
    const { p: q, t: u } = at('serve', 3);
    expect(names(q, u)).toContain('cooking.bowl.empty');
    const served = gesture(q, u);
    const last = ready(served, u);
    expect(cookView(served, last)).toMatchObject({ waits: 'scallions', word: 'add' });
    expect(names(served, last)).toEqual(expect.arrayContaining(['cooking.bowl.3', 'cooking.scallions.cut']));
    const done = drag(served, waiting(served, last), target('dish', UP, 'friedRice'), last);
    expect(names(done, last + 100)).toContain('cooking.bowl.scallions');
    const soy = ready(done, last);
    expect(cookView(done, soy)).toMatchObject({ waits: 'soy', word: 'pour' });
    expect(names(done, soy)).toContain('cooking.bowl.3');
    const poured = gesture(done, soy);
    expect(names(poured, soy + 100)).toEqual(expect.arrayContaining(['cooking.soy.pour', 'cooking.stream.soy']));
    const plate = ready(poured, soy);
    expect(cookView(poured, plate)).toMatchObject({ phase: 'plate', step: 3, waits: 'eat' });
    expect(names(poured, plate)).toEqual(expect.arrayContaining(['cooking.bowl.golden', 'cooking.bowl.scallions']));
  });

  it('the surprise has its name for the debug panel', () => {
    expect(RECIPE_RULES.solution(cook('friedRice', FLAMES), 0)).toBe('the wok flames up');
  });
});

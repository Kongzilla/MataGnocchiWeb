import { describe, expect, it } from 'vitest';
import { RECIPES, cravedRecipe, eatCooked, plateOffers, startAction } from '../../src/sim';
import type { CookedStep, GameState, Recipe, SimEvent } from '../../src/sim';
import { MINIGAME_IDLE_CANCEL_MS, PAGE, QUEUE_CONFIRM_MS } from '../../src/ui/constants';
import { itemView, itemViews } from '../../src/ui/menu';
import { startRunning } from '../../src/ui/minigame/games';
import { syncSession } from '../../src/ui/minigame/session';
import { mainButtons } from '../../src/ui/nav';
import { queueView } from '../../src/ui/queue';
import { appearanceFromState } from '../../src/render/appearance';
import { adult, begin, pet } from '../helpers';
import { harness } from './helpers';
import { layoutOf } from './stage';

// Cooking in the real game (spec 5.3, 9.3, 9.8): its tile, the kitchen's screen, Eat, and the dish being eaten.

const WELL = { hunger: 1, happiness: 3, hygiene: 5, energy: 3, health: 4, money: 10 } as const;
const UPRIGHT = layoutOf('upright');

/** The kitchen, opened from the menu: on its page, or with this recipe chosen. */
function cooking(s: GameState = pet('regular', WELL), recipe: Recipe | null = 'spaghetti') {
  s.hatchAnimationPending = false;
  const h = harness(s);
  h.controller.update();
  h.controller.press({ kind: 'actions' });
  h.controller.press({ kind: 'category', id: 'food' });
  const r = h.controller.press({ kind: 'item', id: 'cooking' });
  if (!r?.ok) throw new Error('the kitchen did not open');
  const names = () => (h.controller.stageCommands(UPRIGHT) ?? []).map((c) => c.sprite.name);
  const key = (k: string) => h.controller.stageInput({ kind: 'key', key: k }, UPRIGHT);
  if (recipe) {
    // The first arrow shows the burger, in the middle.
    key('ArrowLeft');
    if (recipe !== 'burger') key(recipe === 'spaghetti' ? 'ArrowLeft' : 'ArrowRight');
    key('Enter');
    h.advance(PAGE.pickMs);
    h.controller.update();
  }
  /** With the keyboard, up to the first plate. */
  const toPlate = () => {
    for (let i = 0; i < 400 && !names().some((n) => n.startsWith('cooking.eat.')); i++) {
      key('Enter');
      // What is rubbed takes the arrows.
      key(i % 2 === 0 ? 'ArrowLeft' : 'ArrowRight');
      h.advance(100);
      h.controller.update();
    }
  };
  const chooseEat = () => {
    key('ArrowLeft');
    key('Enter');
    h.controller.update();
  };
  return { h, names, key, toPlate, chooseEat };
}
/** A pet eating this plate. */
function eating(s: GameState, step: CookedStep = 3): GameState {
  s.hatchAnimationPending = false;
  startAction(s, s.lastSeenAt, 'cooking');
  const r = eatCooked(s, s.lastSeenAt, s.minigame!.startedAt, { recipe: 'spaghetti', step });
  if (!r.ok) throw new Error(r.reason);
  return s;
}

describe('the tile (9.3)', () => {
  it('after the salad bowl, with the price of its plates: 1-2, then 1-3 from the adult cake', () => {
    const young = pet('regular', WELL);
    const ids = itemViews(young, young.lastSeenAt, 'food').map((i) => i.id);
    expect(ids[ids.indexOf('salad') + 1]).toBe('cooking');
    const tile = (s: GameState) => itemView(s, s.lastSeenAt, 'cooking');
    expect(tile(young)).toMatchObject({ label: 'Cooking', icon: 'icon.item.cooking', price: '1-2', level: null });
    expect(tile(adult('regular', WELL)).price).toBe('1-3');
    expect(tile(pet('regular', { ...WELL, money: 0 })).state).toEqual({ kind: 'unaffordable' });
  });
});

describe('the kitchen (9.8)', () => {
  it('the session plays the kitchen, with the plates of this pet', () => {
    const s = adult('regular', { ...WELL, money: 2 });
    startAction(s, s.lastSeenAt, 'cooking');
    const session = syncSession(null, s, 0)!;
    expect(session.game.solution(0)).toBe(startRunning(s, s.minigame!, 0).solution(0));
    expect(plateOffers(s).map((o) => o.affordable)).toEqual([true, true, false]);
  });

  it('the item opens it; Eat closes it, and the pet eats on the main screen', () => {
    const { h, toPlate, chooseEat } = cooking();
    expect(h.controller.nav).toEqual({ screen: 'minigame' });
    expect(h.controller.view().playing).toBe(true);
    toPlate();
    chooseEat();
    const s = h.controller.state;
    expect(s.minigame).toBeNull();
    expect(s.action).toMatchObject({ id: 'cookedMeal', dish: { recipe: 'spaghetti', step: 1 } });
    expect(h.controller.nav).toEqual({ screen: 'main' });
    expect(h.controller.stageCommands(UPRIGHT)).toBeNull();
    expect(h.saves.at(-1)!.action?.dish).toEqual({ recipe: 'spaghetti', step: 1 });
    h.advance(10_000);
    h.controller.update();
    expect(s.stats).toMatchObject({ hunger: 2.5, money: 9 });
  });

  it.each(RECIPES)('the dish chosen on the page is the one eaten: %s', (recipe) => {
    const { h, toPlate, chooseEat } = cooking(pet('regular', WELL), recipe);
    toPlate();
    chooseEat();
    expect(h.controller.state.action).toMatchObject({ id: 'cookedMeal', dish: { recipe, step: 1 } });
  });

  it('the page shows what the pet craves, and the same after a while hidden', () => {
    const { h, names } = cooking(pet('regular', WELL), null);
    const craved = cravedRecipe(h.controller.state)!;
    expect(RECIPES).toContain(craved);
    expect(names()).toContain(`cooking.craving.${craved}`);
    h.controller.setAway(true);
    h.suspend(MINIGAME_IDLE_CANCEL_MS - 1000);
    h.controller.setAway(false);
    h.controller.update();
    expect(names()).toContain(`cooking.craving.${craved}`);
    expect(names().filter((n) => n.startsWith('cooking.page.'))).toHaveLength(3);
    // Left alone on the page, the kitchen closes; the pet still wants the same.
    h.advance(MINIGAME_IDLE_CANCEL_MS);
    h.controller.update();
    expect(h.controller.state.minigame).toBeNull();
    expect(cravedRecipe(h.controller.state)).toBe(craved);
  });

  it("the plate's bar shows the pet's own Hunger, up to its cap", () => {
    const bar = (s: GameState) => {
      const { names, toPlate } = cooking(s);
      toPlate();
      const count = (id: string) => names().filter((n) => n === `cooking.bar.${id}`).length;
      return [count('point'), count('have'), count('gain')];
    };
    expect(bar(pet('regular', WELL))).toEqual([5, 2, 3]);
    expect(bar(pet('anorexic', { ...WELL, happiness: 3 }))).toEqual([3, 2, 3]);
  });

  it('an Eat the pet can not pay for closes the kitchen, instead of asking again at every frame', () => {
    const { h, toPlate, chooseEat } = cooking();
    toPlate();
    h.controller.state.stats.money = 0; // only the debug panel can
    chooseEat();
    expect(h.controller.state).toMatchObject({ minigame: null, action: null, cooldownUntil: {} });
    expect(h.controller.nav).toEqual({ screen: 'main' });
  });

  it('Back, Escape and 3 min without an input cancel it', () => {
    for (const recipe of [null, ...RECIPES]) {
      for (const key of ['Escape', 'Backspace']) {
        const { h, key: press } = cooking(pet('regular', WELL), recipe);
        press(key);
        expect(h.controller.state).toMatchObject({ minigame: null, action: null, cooldownUntil: {} });
      }
    }
    const { h } = cooking();
    h.advance(MINIGAME_IDLE_CANCEL_MS);
    h.controller.update();
    expect(h.controller.state.minigame).toBeNull();
  });
});

describe('the page hidden while cooking (9.8)', () => {
  const MINUTE = 60_000;
  /** The page is hidden for `ms`: nothing runs meanwhile. */
  const hide = (h: ReturnType<typeof harness>, ms: number) => {
    h.controller.setAway(true);
    h.suspend(ms);
    h.controller.setAway(false);
    h.controller.update();
  };

  it('back within 3 min of the last input: the cooking goes on where it was, with 3 min again', () => {
    const { h, key, names, toPlate, chooseEat } = cooking();
    key('Enter');
    h.advance(1500);
    h.controller.update();
    const before = names();
    h.advance(MINUTE);
    hide(h, 2 * MINUTE - 2000);
    expect(names()).toEqual(before);
    h.advance(MINIGAME_IDLE_CANCEL_MS - 1);
    h.controller.update();
    expect(h.controller.view().playing).toBe(true);
    toPlate();
    chooseEat();
    expect(h.controller.state.action).toMatchObject({ id: 'cookedMeal' });
  });

  it('later: cancelled at the end of the 3 min, not at the return, and a tired pet went to bed then', () => {
    for (const hidden of [true, false]) {
      const { h, key } = cooking(pet('regular', { ...WELL, energy: 0.5 }));
      const events: SimEvent[] = [];
      h.controller.subscribe((n) => events.push(...n.events));
      key('Enter');
      const ends = h.clock.t + MINIGAME_IDLE_CANCEL_MS;
      h.advance(1000);
      h.controller.update();
      // Hidden, or the computer slept with the page in view (3.1).
      if (hidden) hide(h, 60 * MINUTE);
      else {
        h.suspend(60 * MINUTE);
        h.controller.update();
      }
      expect(events).toContainEqual({ type: 'minigameCancelled', at: ends, minigame: 'cooking', game: null });
      expect(events).toContainEqual({ type: 'fellAsleep', at: ends, cause: 'away' });
      expect(h.controller.state).toMatchObject({ away: false, minigame: null, cooldownUntil: {} });
      expect(h.controller.nav).toEqual({ screen: 'main' });
    }
  });

  it('a page that was closed has lost it', () => {
    const { h } = cooking();
    h.controller.setAway(true);
    const again = harness(h.saves.at(-1)!);
    again.suspend(1000);
    again.controller.open(true);
    expect(again.controller.state).toMatchObject({ away: false, minigame: null });
  });

  it('it is worth coming back to until the 3 min are over', () => {
    const { h } = cooking(undefined, null);
    h.controller.setAway(true);
    h.suspend(MINIGAME_IDLE_CANCEL_MS - 1);
    expect(h.controller.minigameGoesOn()).toBe(true);
    h.suspend(1);
    expect(h.controller.minigameGoesOn()).toBe(false);
  });
});

describe('the dish being eaten (9.1)', () => {
  const young = (step?: CookedStep) => {
    const h = harness(eating(pet('regular', WELL), step));
    h.controller.update();
    return h;
  };
  const primary = (h: ReturnType<typeof harness>) => h.controller.view().buttons.primary;

  it("a young pet's Cancel asks first for a dish", () => {
    const h = young();
    expect(h.controller.view().busy).toEqual({ label: 'Spaghetti', icon: 'icon.item.cooking' });
    expect(primary(h)).toEqual({ kind: 'cancel', question: null });
    expect(h.controller.press({ kind: 'cancel' })).toBeNull();
    expect(primary(h)).toEqual({ kind: 'cancel', question: 'Cancel?' });
    expect(h.controller.press({ kind: 'cancel' })?.ok).toBe(true);
    expect(h.controller.state).toMatchObject({ action: null, cooldownUntil: {}, stats: WELL });
  });

  it('but not for a burger', () => {
    const s = pet('regular', WELL);
    s.hatchAnimationPending = false;
    begin(s, s.lastSeenAt, 'burger');
    const h = harness(s);
    expect(h.controller.press({ kind: 'cancel' })?.ok).toBe(true);
  });

  it('the question goes away after 3 s, with another button, or with the plate', () => {
    const h = young();
    h.controller.press({ kind: 'cancel' });
    h.advance(1, QUEUE_CONFIRM_MS - 1);
    expect(primary(h)).toMatchObject({ question: 'Cancel?' });
    h.advance(1, 1);
    expect(primary(h)).toMatchObject({ question: null });
    h.controller.press({ kind: 'cancel' });
    h.controller.press({ kind: 'chart' });
    expect(primary(h)).toMatchObject({ question: null });
    h.controller.press({ kind: 'cancel' });
    h.advance(30_000, 1000);
    h.controller.update();
    expect(h.controller.state.stats.hunger).toBe(4.5); // eaten, not cancelled
    expect(primary(h)).toMatchObject({ kind: 'actions' });
    // The next action doesn't inherit it.
    expect(mainButtons(eating(pet('regular', WELL))).primary).toEqual({ kind: 'cancel', question: null });
  });

  it("the adult's queue frame names it, and the menu stays open for what comes next", () => {
    const s = eating(adult('regular', WELL));
    const icon = 'icon.item.cooking';
    expect(queueView(s)!.current).toEqual({ kind: 'item', name: 'Cancel Spaghetti', icon });
    expect(itemView(s, s.lastSeenAt, 'reading').state.kind).toBe('enabled');
  });

  it('the pet is drawn with its own dish', () => {
    const s = eating(pet('regular', WELL), 2);
    expect(appearanceFromState(s)).toMatchObject({
      action: 'cookedMeal',
      dish: { recipe: 'spaghetti', step: 2 },
      actionLengthMs: 20_000,
    });
  });
});

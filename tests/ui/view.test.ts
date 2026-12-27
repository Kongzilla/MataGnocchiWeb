import { describe, expect, it } from 'vitest';
import {
  BAR_STATS,
  HOUR_MS,
  MINUTE_MS,
  actionCost,
  advanceTo,
  debugFallIll,
  debugSetField,
  workoutCutState,
} from '../../src/sim';
import type { GameState } from '../../src/sim';
import { CATEGORIES } from '../../src/ui/menu';
import { MAIN, STATS } from '../../src/ui/nav';
import type { CategoryId, Nav } from '../../src/ui/nav';
import { controlsView, statsView } from '../../src/ui/view';
import { adult, perform, pet, setStats } from '../helpers';
import { deadPet, departedPet, harness } from './helpers';

describe('stats screen (9.2)', () => {
  it('a bar for every 0–5 stat, then Money as a coin count, then Age as a number', () => {
    const s = pet('regular', { art: 2.5, money: 12, age: 31 });
    const view = controlsView(s, STATS, s.lastSeenAt);
    expect(view.open).toBe('stats');
    if (view.panel?.kind !== 'stats') throw new Error('stats panel expected');
    expect(view.panel.rows.map((r) => r.stat)).toEqual(BAR_STATS);
    expect(view.panel.rows.find((r) => r.stat === 'art')!.segments).toEqual(['full', 'full', 'half', 'empty', 'empty']);
    expect(view.panel.counts).toEqual([
      { id: 'money', label: 'Money', icon: 'icon.coin', value: '12 coins', amount: 12, birthday: null },
      { id: 'age', label: 'Age', icon: 'icon.age', value: '31 years', amount: 31, birthday: expect.closeTo(11 / 30) },
    ]);
  });

  it('a line after Energy, and after no other stat (9.2)', () => {
    for (const s of [pet(), adult()])
      expect(statsView(s, s.lastSeenAt).rows.flatMap((r) => (r.lineAfter ? [r.stat] : []))).toEqual(['energy']);
  });

  it('the fame row shows from the adult cake, after Art (9.2)', () => {
    const rows = (s: GameState) => statsView(s, s.lastSeenAt).rows.map(({ stat }) => stat);
    expect(rows(pet())).not.toContain('fame');
    const grown = adult();
    expect(rows(grown)).toEqual(BAR_STATS);
    expect(statsView(grown, grown.lastSeenAt).rows.at(-1)).toMatchObject({
      stat: 'fame',
      label: 'Fame',
      icon: 'icon.fame',
    });
    setStats(grown, { health: 0 });
    advanceTo(grown, grown.lastSeenAt + MINUTE_MS);
    expect(grown.phase).toBe('dead');
    expect(rows(grown)).toContain('fame');
  });

  it('follows the stats', () => {
    const s = pet();
    setStats(s, { health: 5 });
    const view = controlsView(s, STATS, s.lastSeenAt);
    if (view.panel?.kind !== 'stats') throw new Error('stats panel expected');
    expect(view.panel.rows[0]!.segments).toEqual(Array(5).fill('full'));
  });

  it('no panel on the main screen', () => {
    const s = pet();
    expect(controlsView(s, MAIN, s.lastSeenAt)).toMatchObject({ open: null, panel: null });
  });
});

describe('the pill by the Health bar (4.1, 9.2)', () => {
  const badges = (s: GameState) => statsView(s, s.lastSeenAt).rows.map((r) => r.badges);

  it('shows on the Health row alone, for the 6 h of the vitamins’ protection', () => {
    const s = adult('regular', { money: 20, health: 3 });
    expect(badges(s)).toEqual(BAR_STATS.map(() => []));
    perform(s, s.lastSeenAt, 'vitamins');
    const until = s.protectedUntil!;
    const pill = { icon: 'icon.protected', label: 'Protected by the vitamins' };
    expect(badges(s)).toEqual(BAR_STATS.map((stat) => (stat === 'health' ? [pill] : [])));
    advanceTo(s, until - MINUTE_MS);
    expect(badges(s)[0]).toEqual([pill]);
    advanceTo(s, until + MINUTE_MS);
    expect(badges(s)[0]).toEqual([]);
  });

  it('is gone from a dead pet’s stats', () => {
    const s = deadPet();
    s.protectedUntil = s.lastTickAt + HOUR_MS;
    expect(badges(s)[0]).toEqual([]);
  });
});

describe('the skull by the Health bar (4.10, 9.2)', () => {
  const health = (s: GameState) => statsView(s, s.lastSeenAt).rows.find((r) => r.stat === 'health')!.badges;
  const skull = { icon: 'icon.ill', label: 'Ill: needs the doctor or the hospital' };
  const pill = { icon: 'icon.protected', label: 'Protected by the vitamins' };

  it('shows on the Health row alone while the pet is ill, and goes with the cure', () => {
    const s = adult('regular', { money: 50, health: 4, hunger: 5, hygiene: 5, energy: 5, happiness: 5 });
    debugFallIll(s, s.lastSeenAt, 'hygiene');
    expect(statsView(s, s.lastSeenAt).rows.map((r) => r.badges)).toEqual(
      BAR_STATS.map((stat) => (stat === 'health' ? [skull] : [])),
    );
    perform(s, s.lastSeenAt, 'doctor');
    expect(health(s)).toEqual([{ icon: 'icon.immune', label: "Just cured: can't fall ill for now" }]); // then the shield
  });

  it('comes before the vitamins’ pill when both show', () => {
    const s = adult('regular', { money: 50, health: 4, hunger: 5, hygiene: 5, energy: 5, happiness: 5 });
    debugFallIll(s, s.lastSeenAt, 'energy');
    s.protectedUntil = s.lastTickAt + HOUR_MS;
    expect(health(s)).toEqual([skull, pill]);
  });

  it('is gone from a dead pet’s stats', () => {
    const s = deadPet();
    s.ill = 'hunger';
    expect(health(s)).toEqual([]);
  });
});

describe('the shield, the perfume, the coffee and the burger beside the bars (9.2)', () => {
  /** The icons shown at `now`, by stat. */
  const shown = (s: GameState, now = s.lastSeenAt) =>
    Object.fromEntries(
      statsView(s, now)
        .rows.filter((r) => r.badges.length > 0)
        .map((r) => [r.stat, r.badges.map((b) => b.icon)]),
    );
  const eater = () => adult('regular', { money: 50, hunger: 1, health: 4, energy: 3, hygiene: 4, happiness: 3 });

  it('the shield shows by the Health bar for the 6 h after a cure, after the pill', () => {
    const s = adult('regular', { money: 50, health: 3 });
    s.immuneUntil = s.lastTickAt + 6 * HOUR_MS;
    const until = s.immuneUntil;
    expect(shown(s)).toEqual({ health: ['icon.immune'] });
    s.protectedUntil = until + HOUR_MS;
    expect(shown(s)).toEqual({ health: ['icon.protected', 'icon.immune'] });
    advanceTo(s, until - MINUTE_MS);
    expect(shown(s).health).toEqual(['icon.protected', 'icon.immune']);
    advanceTo(s, until + MINUTE_MS);
    expect(shown(s).health).toEqual(['icon.protected']);
  });

  it('the bottle shows by the Hygiene bar for the 3 h of the perfume', () => {
    const s = adult('regular', { money: 5 });
    perform(s, s.lastSeenAt, 'perfume');
    const until = s.perfumedUntil!;
    expect(shown(s)).toEqual({ hygiene: ['icon.perfumed'] });
    advanceTo(s, until - MINUTE_MS);
    expect(shown(s)).toEqual({ hygiene: ['icon.perfumed'] });
    advanceTo(s, until + MINUTE_MS);
    expect(shown(s)).toEqual({});
  });

  it('the coffee cup shows by the Energy bar while actions take half the time, to the millisecond', () => {
    const s = eater();
    perform(s, s.lastSeenAt, 'coffee');
    const end = s.lastSeenAt + 90 * MINUTE_MS;
    expect(shown(s)).toEqual({ energy: ['icon.item.coffee'] });
    expect(shown(s, end - 1)).toEqual({ energy: ['icon.item.coffee'] });
    expect(shown(s, end)).toEqual({});
  });

  it('the burger shows by the Fitness bar while it waits for a workout, and goes with it', () => {
    const s = eater();
    perform(s, s.lastSeenAt, 'burger');
    expect(shown(s)).toEqual({ fitness: ['icon.hunger'] });
    perform(s, s.lastSeenAt, 'workout');
    expect(shown(s)).toEqual({});
  });

  it('a burger that shortens a running cooldown at once shows nothing', () => {
    const s = eater();
    setStats(s, { hunger: 3 });
    perform(s, s.lastSeenAt, 'workout');
    perform(s, s.lastSeenAt, 'burger');
    expect(workoutCutState(s, s.lastSeenAt)).toBe('used');
    expect(shown(s)).toEqual({});
  });

  it('each has a name', () => {
    const s = eater();
    s.immuneUntil = s.lastTickAt + HOUR_MS;
    s.perfumedUntil = s.lastTickAt + HOUR_MS;
    s.coffeeLog = [s.lastSeenAt];
    s.workoutCutStored = true;
    expect(statsView(s, s.lastSeenAt).rows.flatMap((r) => r.badges.map((b) => b.label))).toEqual([
      "Just cured: can't fall ill for now",
      'Perfumed: no Hygiene lost for now',
      'Coffee: actions take half the time',
      'Burger: a shorter wait after the next workout',
    ]);
  });

  it.each([
    ['dead', deadPet],
    ['departed', departedPet],
  ] as const)('none on a pet that is %s', (_, make) => {
    const s = make();
    s.immuneUntil = s.lastTickAt + HOUR_MS;
    s.perfumedUntil = s.lastTickAt + HOUR_MS;
    s.coffeeLog = [s.lastSeenAt];
    s.workoutCutStored = true;
    expect(shown(s)).toEqual({});
  });
});

describe('the birthday bar under the Age number (9.2)', () => {
  const bar = (s: GameState): number | null => statsView(s, s.lastSeenAt).counts.find((r) => r.id === 'age')!.birthday;
  /** A pet of `years` years (plus `minutes`) that has had `cakes` birthday cakes. */
  const aged = (years: number, cakes: number, minutes = 0): GameState => {
    const s = pet('regular', { age: years });
    s.birthdaysCelebrated = cakes;
    s.minutesAlive += minutes;
    return s;
  };

  it('young: from birth to the 20 years cake, in exact minutes, not whole years', () => {
    expect(bar(pet())).toBe(0);
    expect(bar(aged(10, 0))).toBe(0.5);
    expect(bar(aged(10, 0, 60))).toBe(0.525);
  });

  it('a waiting cake keeps the dot on the tick, however long it waits', () => {
    expect(bar(aged(20, 0))).toBe(1);
    expect(bar(aged(60, 0))).toBe(1);
    expect(bar(aged(50, 1))).toBe(1);
  });

  it('once the 20 years cake has played, it starts again from the left, toward 50 years', () => {
    expect(bar(aged(20, 1))).toBe(0);
    expect(bar(aged(35, 1))).toBe(0.5);
  });

  it('no bar once the 50 years cake has played; none on the Money row', () => {
    expect(bar(aged(50, 2))).toBeNull();
    expect(statsView(pet(), 0).counts.find((r) => r.id === 'money')!.birthday).toBeNull();
  });

  it('a dead pet’s bar is frozen, like its stats', () => {
    const s = deadPet();
    const frozen = bar(s);
    advanceTo(s, s.lastSeenAt + 10 * HOUR_MS);
    expect(bar(s)).toBe(frozen);
  });
});

describe('money in the title of a menu with priced items (9.3)', () => {
  const menu = (id: CategoryId): Nav => ({ screen: 'menu', category: id });
  const balance = (s: GameState, id: CategoryId) => {
    const view = controlsView(s, menu(id), s.lastSeenAt);
    if (view.panel?.kind !== 'items') throw new Error('items panel expected');
    return view.panel.balance;
  };

  it('shown on the food, bathing, healing and outings menus, hidden on the menus without a price', () => {
    const s = adult('regular', { money: 12 });
    expect(balance(s, 'food')).toBe(12);
    expect(balance(s, 'bathing')).toBe(12); // the perfume
    expect(balance(s, 'healing')).toBe(12);
    expect(balance(s, 'outings')).toBe(12);
    for (const id of ['sleeping', 'activities', 'work'] as const) expect(balance(s, id), id).toBeNull();
  });

  it('decided by the prices: every menu with a priced item shows it, every other one does not', () => {
    const s = adult('regular', { money: 7 });
    for (const c of CATEGORIES) {
      const priced = c.items.some((item) => item !== 'bed' && actionCost(s, item) > 0);
      expect(balance(s, c.id), c.id).toBe(priced ? 7 : null);
    }
  });

  it('follows the pet’s money, the same value as the stats screen’s Money row', () => {
    for (const money of [0, 3, 12, 123_456]) {
      const s = pet('regular', { money });
      expect(balance(s, 'food')).toBe(money);
      expect(balance(s, 'food')).toBe(statsView(s, s.lastSeenAt).counts.find((r) => r.id === 'money')!.amount);
    }
    // Shown even when nothing in the menu is affordable.
    const broke = pet('regular', { money: 0 });
    const view = controlsView(broke, menu('healing'), broke.lastSeenAt);
    if (view.panel?.kind !== 'items') throw new Error('items panel expected');
    expect(view.panel.items.map((i) => i.state.kind)).toEqual(['unaffordable', 'unaffordable']);
    expect(view.panel.balance).toBe(0);
  });

  it('updates live while the menu is open, and after a purchase', () => {
    const h = harness(pet('regular', { money: 10, hunger: 1 }));
    const shown = () => {
      const p = h.controller.view().panel;
      return p?.kind === 'items' ? p.balance : undefined;
    };
    h.controller.press({ kind: 'actions' });
    h.controller.press({ kind: 'category', id: 'food' });
    expect(shown()).toBe(10);

    // Money changes while the menu is open (here from the debug panel): the title follows.
    h.controller.mutate((s, now) => debugSetField(s, now, 'money', 8));
    expect(shown()).toBe(8);

    // Buy a burger (3 coins, charged when it completes, 5.1): the menu closes while the pet eats.
    expect(h.controller.press({ kind: 'item', id: 'burger' })?.ok).toBe(true);
    expect(shown()).toBeUndefined();
    h.advance(30_000);
    h.controller.update();
    expect(h.controller.state.stats.money).toBe(5);
    h.controller.press({ kind: 'actions' });
    h.controller.press({ kind: 'category', id: 'food' });
    expect(shown()).toBe(5);
  });
});

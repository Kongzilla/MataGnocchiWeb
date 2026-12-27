import { describe, expect, it } from 'vitest';
import { LIBRARY } from '../../src/render/sprites';
import {
  ACTION_IDS,
  MINIGAME_IDS,
  HOUR_MS,
  actionCost,
  advanceTo,
  debugCure,
  debugFallIll,
  debugSetField,
  debugSneeze,
  endMinigame,
  startAction,
} from '../../src/sim';
import type { GameState } from '../../src/sim';
import { STAT_ROWS } from '../../src/ui/bars';
import { ICON_SIZE } from '../../src/ui/constants';
import { ACTION_ICONS, BED_ICONS, CATEGORIES, categoryViews, infoParts, itemView, itemViews } from '../../src/ui/menu';
import { adult, begin, pet, petWithCakes } from '../helpers';
import { deadPet } from './helpers';

/** The categories of a pet that hasn't had its adult cake. */
const YOUNG_CATEGORIES = ['food', 'sleeping', 'bathing', 'activities', 'healing', 'work'];

describe('actions menu contents (9.3)', () => {
  it('seven categories in the order of the spec, with their icons', () => {
    expect(CATEGORIES.map((c) => c.id)).toEqual([...YOUNG_CATEGORIES, 'outings']);
    expect(CATEGORIES.find((c) => c.id === 'work')!.icon).toBe('icon.coin');
  });

  it('every action and minigame appears exactly once, plus Sleep in bed / Wake up', () => {
    const items = CATEGORIES.flatMap((c) => c.items);
    expect([...items].sort()).toEqual([...ACTION_IDS, ...MINIGAME_IDS, 'bed'].sort());
    expect(CATEGORIES.find((c) => c.id === 'sleeping')!.items).toEqual(['bed', 'powerNap']);
  });

  it('every icon the UI uses exists in the library', () => {
    const ids = [
      ...CATEGORIES.map((c) => c.icon),
      ...Object.values(ACTION_ICONS),
      ...Object.values(BED_ICONS),
      ...STAT_ROWS.map((r) => r.icon),
      'icon.age',
      'icon.coin',
      'icon.chart',
      'icon.back',
      'icon.close',
      'icon.share',
      'icon.protected',
      'icon.ill',
    ];
    for (const id of ids) expect(LIBRARY.has(id), id).toBe(true);
  });

  it('every menu icon is a full 12×12', () => {
    const ids = [...CATEGORIES.map((c) => c.icon), ...Object.values(ACTION_ICONS), ...Object.values(BED_ICONS)];
    for (const id of ids) {
      const { width, height } = LIBRARY.get(id)!;
      expect([width, height], id).toEqual([ICON_SIZE, ICON_SIZE]);
    }
  });
});

describe('adult food in the menu (5.3, 9.3)', () => {
  it('the food menu has no coffee before the adult cake', () => {
    const young = petWithCakes('regular', 0, { age: 25 });
    expect(itemViews(young, young.lastSeenAt, 'food').map((i) => i.id)).toEqual([
      'burger',
      'cake',
      'salad',
      'cooking',
      'ketchup',
      'water',
    ]);
    const adult = petWithCakes('regular', 1, { age: 25 });
    expect(itemViews(adult, adult.lastSeenAt, 'food').map((i) => i.id)).toEqual([
      'burger',
      'cake',
      'salad',
      'cooking',
      'potato',
      'ketchup',
      'coffee',
      'water',
    ]);
    expect(itemView(adult, adult.lastSeenAt, 'potato')).toMatchObject({ label: 'Potato', price: '1' });
  });
});

describe('bathing in the menu (5.5, 9.3)', () => {
  it('the perfume comes last, from the adult cake, with its price', () => {
    const young = petWithCakes('regular', 0, { age: 25 });
    expect(itemViews(young, young.lastSeenAt, 'bathing').map((i) => i.id)).toEqual(['bath', 'washHands']);
    const adult = petWithCakes('regular', 1, { age: 25 });
    expect(itemViews(adult, adult.lastSeenAt, 'bathing').map((i) => i.id)).toEqual(['bath', 'washHands', 'perfume']);
    expect(itemView(adult, adult.lastSeenAt, 'perfume')).toMatchObject({ label: 'Perfume', price: '1' });
  });
});

describe('healing in the menu (5.7, 9.3)', () => {
  it('vitamins and the hospital come last, from the adult cake, with their price', () => {
    const young = petWithCakes('regular', 0, { age: 25 });
    expect(itemViews(young, young.lastSeenAt, 'healing').map((i) => i.id)).toEqual(['doctor', 'therapy']);
    const adult = petWithCakes('regular', 1, { age: 25 });
    expect(itemViews(adult, adult.lastSeenAt, 'healing').map((i) => i.id)).toEqual([
      'doctor',
      'therapy',
      'vitamins',
      'hospital',
    ]);
    expect(itemView(adult, adult.lastSeenAt, 'vitamins')).toMatchObject({ label: 'Vitamins', price: '6' });
    expect(itemView(adult, adult.lastSeenAt, 'hospital')).toMatchObject({ label: 'Hospital', price: null });
  });
});

describe('the skulls of an ill pet in the menu (4.10, 9.3)', () => {
  const marked = (s: ReturnType<typeof adult>) => ({
    categories: categoryViews(s, s.lastSeenAt)
      .filter((c) => c.ill)
      .map((c) => c.id),
    items: CATEGORIES.flatMap((c) => itemViews(s, s.lastSeenAt, c.id))
      .filter((i) => i.ill)
      .map((i) => i.id),
  });

  it('on the Healing category, the doctor and the hospital, only while the pet is ill', () => {
    const s = adult('regular', { money: 50, health: 4, hunger: 5, hygiene: 5, energy: 5, happiness: 5 });
    expect(marked(s)).toEqual({ categories: [], items: [] });
    debugFallIll(s, s.lastSeenAt, 'hunger');
    expect(marked(s)).toEqual({ categories: ['healing'], items: ['doctor', 'hospital'] });
    debugCure(s, s.lastSeenAt);
    expect(marked(s)).toEqual({ categories: [], items: [] });
  });

  it('not while it only sneezes', () => {
    const s = adult('regular', { money: 50, health: 4, hunger: 5, hygiene: 5, energy: 5, happiness: 5 });
    debugSneeze(s, s.lastSeenAt);
    expect(s.sneezing).not.toBeNull();
    expect(marked(s)).toEqual({ categories: [], items: [] });
  });
});

describe('activities in the menu (5.6, 9.3)', () => {
  it('gardening and meditation come last, from the old cake, free', () => {
    const base = ['reading', 'videoGames', 'boardGames', 'workout', 'arts', 'walk'];
    const adult = petWithCakes('regular', 1, { age: 50 });
    expect(itemViews(adult, adult.lastSeenAt, 'activities').map((i) => i.id)).toEqual(base);
    const old = petWithCakes('regular', 2, { age: 50 });
    const items = itemViews(old, old.lastSeenAt, 'activities');
    expect(items.map((i) => i.id)).toEqual([...base, 'gardening', 'meditation']);
    expect(items.slice(6)).toMatchObject([
      { label: 'Gardening', price: null },
      { label: 'Meditation', price: null },
    ]);
  });
});

describe('board games in the menu (5.6, 9.3)', () => {
  const tile = (s: GameState) => itemView(s, s.lastSeenAt, 'boardGames');

  it('from birth, free, right after the video games', () => {
    const items = itemViews(pet(), pet().lastSeenAt, 'activities');
    expect(items).toHaveLength(6);
    expect(items[2]).toMatchObject({ id: 'boardGames', label: 'Board games', icon: 'icon.item.boardGames' });
    expect(items[2]).toMatchObject({ price: null, state: { kind: 'enabled' } });
  });

  it('greyed out with its countdown once a game is finished', () => {
    const s = pet('regular', { happiness: 3 });
    startAction(s, s.lastSeenAt, 'boardGames');
    endMinigame(s, s.lastSeenAt, s.minigame!.startedAt, 'failure');
    advanceTo(s, s.lastSeenAt + 1000);
    expect(tile(s).state).toMatchObject({ kind: 'cooldown', countdown: '1h 29m' });
  });

  it('greyed out while an adult is busy: a game can’t wait in the queue', () => {
    const s = adult('regular', { happiness: 3, energy: 3, hygiene: 4 });
    begin(s, s.lastSeenAt, 'reading');
    expect(tile(s).state).toEqual({ kind: 'disabled' });
    expect(itemView(s, s.lastSeenAt, 'walk').state).toEqual({ kind: 'enabled' });
  });

  it('nothing is offered during a game, an adult included: nothing queues behind it', () => {
    const s = adult('regular', { happiness: 3, energy: 3, hygiene: 4 });
    startAction(s, s.lastSeenAt, 'boardGames');
    expect(categoryViews(s, s.lastSeenAt).filter((c) => c.enabled)).toEqual([]);
  });
});

describe('outings in the menu (5.9, 9.3)', () => {
  it('the category is left out before the adult cake, then comes last', () => {
    const young = petWithCakes('regular', 0, { age: 25 });
    expect(categoryViews(young, young.lastSeenAt).map((c) => c.id)).toEqual(YOUNG_CATEGORIES);
    const adult = petWithCakes('regular', 1, { age: 25 });
    const views = categoryViews(adult, adult.lastSeenAt);
    expect(views.map((c) => c.id)).toEqual([...YOUNG_CATEGORIES, 'outings']);
    expect(views.at(-1)).toMatchObject({ label: 'Outings', icon: 'icon.outings', enabled: true });
  });

  it('holds the outings, with their prices', () => {
    const s = petWithCakes('regular', 1, { age: 25 });
    expect(itemViews(s, s.lastSeenAt, 'outings')).toMatchObject([
      { id: 'restaurant', label: 'Restaurant', price: '5' },
      { id: 'cinema', label: 'Cinema', price: '4' },
      { id: 'drinks', label: 'Drinks with friends', price: '4-8' },
      { id: 'barber', label: 'Barber', price: '12' },
      { id: 'spa', label: 'Spa', price: '9' },
    ]);
  });
});

describe('information line of a tile (9.3)', () => {
  it('level, price, countdown, in that order, only those that apply', () => {
    const base = { id: 'manualLabor', label: '', icon: '', state: { kind: 'enabled' }, ill: false } as const;
    const cooling = { kind: 'cooldown', readyAt: 0, countdown: '2h 05m' } as const;
    expect(infoParts({ ...base, level: null, price: null })).toEqual([]);
    expect(infoParts({ ...base, level: 2, price: null, state: cooling })).toEqual([
      { kind: 'level', text: 'Lv 2' },
      { kind: 'countdown', text: '2h 05m' },
    ]);
    expect(infoParts({ ...base, level: null, price: '3', state: cooling })).toEqual([
      { kind: 'price', text: '3' },
      { kind: 'countdown', text: '2h 05m' },
    ]);
  });
});

describe('menu buttons follow actionStatus (5.2)', () => {
  it('available: enabled, with its price when it costs something', () => {
    const s = pet();
    expect(itemView(s, s.lastSeenAt, 'burger')).toMatchObject({
      label: 'Burger',
      price: '3',
      state: { kind: 'enabled' },
    });
    expect(itemView(s, s.lastSeenAt, 'ketchup').price).toBeNull();
    for (const id of ACTION_IDS) {
      if (id === 'drinks') continue; // a range, below
      const cost = actionCost(s, id);
      expect(itemView(s, s.lastSeenAt, id).price, id).toBe(cost > 0 ? String(cost) : null);
    }
  });

  it('a price that varies: the range, greyed out below its highest (5.9)', () => {
    const s = petWithCakes('regular', 1, { age: 25, money: 7 });
    expect(itemView(s, s.lastSeenAt, 'drinks')).toMatchObject({ price: '4-8', state: { kind: 'unaffordable' } });
    const rich = petWithCakes('regular', 1, { age: 25, money: 8 });
    expect(itemView(rich, rich.lastSeenAt, 'drinks')).toMatchObject({ price: '4-8', state: { kind: 'enabled' } });
  });

  it('refused: still enabled (selecting it plays the head shake)', () => {
    const s = pet('regular', { hunger: 5 });
    expect(itemView(s, s.lastSeenAt, 'burger').state).toEqual({ kind: 'enabled' });
  });

  it('not enough money: greyed out with its price, no countdown', () => {
    const s = pet('regular', { money: 2 });
    expect(itemView(s, s.lastSeenAt, 'burger')).toMatchObject({ price: '3', state: { kind: 'unaffordable' } });
    expect(itemView(s, s.lastSeenAt, 'cake').state).toEqual({ kind: 'enabled' });
    // The category is still offered.
    expect(categoryViews(s, s.lastSeenAt).find((c) => c.id === 'food')?.enabled).toBe(true);
  });

  it('cooldown: greyed out with a countdown to readyAt', () => {
    const s = pet();
    const end = begin(s, s.lastSeenAt, 'water');
    const now = end + 1000;
    advanceTo(s, now);
    expect(itemView(s, now, 'water').state).toEqual({
      kind: 'cooldown',
      readyAt: end + 4 * HOUR_MS,
      countdown: '3h 59m',
    });
  });

  it('busy, or not alive: disabled', () => {
    const busy = pet();
    begin(busy, busy.lastSeenAt, 'bath');
    expect(itemView(busy, busy.lastSeenAt, 'burger').state.kind).toBe('disabled');
    expect(itemView(busy, busy.lastSeenAt, 'bed').state.kind).toBe('disabled');
    const dead = deadPet();
    expect(itemView(dead, dead.lastSeenAt, 'burger').state.kind).toBe('disabled');
  });

  it('Sleep in bed switches to Wake up in bed; asleep, only Wake up is offered', () => {
    const s = pet('regular', { energy: 2 });
    expect(itemView(s, s.lastSeenAt, 'bed')).toMatchObject({
      label: 'Sleep in bed',
      icon: 'icon.item.bed',
      state: { kind: 'enabled' },
    });
    s.inBed = true;
    expect(itemView(s, s.lastSeenAt, 'bed')).toMatchObject({
      label: 'Wake up',
      icon: 'icon.item.wakeUp',
      state: { kind: 'enabled' },
    });
    expect(itemViews(s, s.lastSeenAt, 'sleeping').map((i) => i.state.kind)).toEqual(['enabled', 'disabled']);
    expect(
      categoryViews(s, s.lastSeenAt)
        .filter((c) => c.enabled)
        .map((c) => c.id),
    ).toEqual(['sleeping']);
  });

  it('each job shows its level (5.8), every other item none', () => {
    const s = pet('regular', { intelligence: 2, fitness: 0.5, art: 5 });
    expect(itemViews(s, s.lastSeenAt, 'work').map((i) => [i.id, i.level])).toEqual([
      ['deskJob', 4],
      ['manualLabor', 1],
      ['busking', 10],
    ]);
    const grown = adult('regular', { intelligence: 1, fitness: 2, art: 0.5, fame: 3 });
    expect(itemViews(grown, grown.lastSeenAt, 'work').map((i) => [i.id, i.level])).toEqual([
      ['deskJob', 2],
      ['manualLabor', 4],
      ['busking', 1],
      ['influencer', 6],
    ]);
    expect(itemView(grown, grown.lastSeenAt, 'influencer')).toMatchObject({
      label: 'Influencer',
      icon: 'icon.item.influencer',
    });
    for (const c of CATEGORIES.filter((c) => c.id !== 'work'))
      for (const item of itemViews(s, s.lastSeenAt, c.id)) expect(item.level, item.id).toBeNull();
  });

  it('the level shows in every state of the button and follows the stat', () => {
    const s = pet('regular', { intelligence: 3, hygiene: 3 });
    const end = begin(s, s.lastSeenAt, 'deskJob');
    expect(itemView(s, s.lastSeenAt, 'deskJob')).toMatchObject({ level: 6, state: { kind: 'disabled' } });
    advanceTo(s, end + 1000);
    expect(itemView(s, end + 1000, 'deskJob')).toMatchObject({ level: 6, state: { kind: 'cooldown' } });
    debugSetField(s, end + 1000, 'intelligence', 3.5);
    expect(itemView(s, end + 1000, 'deskJob').level).toBe(7);
    const dirty = pet('regular', { hygiene: 0, art: 1 });
    expect(itemView(dirty, dirty.lastSeenAt, 'busking')).toMatchObject({ level: 2, state: { kind: 'enabled' } });
  });

  it('Sleep in bed at Energy ≥ 3 is still offered: the command refuses it with a head shake', () => {
    const s = pet('regular', { energy: 4 });
    expect(itemView(s, s.lastSeenAt, 'bed').state.kind).toBe('enabled');
  });
});

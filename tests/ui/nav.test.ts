import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/sim';
import { MAIN, STATS, back, mainButtons, normalizeNav, openCategory, toggleMenu, toggleStats } from '../../src/ui/nav';
import { T0, begin, pet } from '../helpers';
import { deadPet, departedPet } from './helpers';

describe('main buttons (9.1)', () => {
  it('egg: no buttons at all (8.1)', () => {
    expect(mainButtons(createGame(1, T0))).toEqual({ chart: false, primary: null });
  });

  it('alive: chart and Actions', () => {
    expect(mainButtons(pet())).toEqual({ chart: true, primary: { kind: 'actions', enabled: true } });
  });

  it('busy: Cancel replaces Actions (5.1), power nap included', () => {
    const s = pet('regular', { energy: 2 });
    begin(s, s.lastSeenAt, 'powerNap');
    expect(mainButtons(s).primary).toEqual({ kind: 'cancel' });
  });

  it('asleep in bed: Actions stays usable (for Wake up)', () => {
    const s = pet('regular', { energy: 2 });
    s.inBed = true;
    expect(mainButtons(s).primary).toEqual({ kind: 'actions', enabled: true });
  });

  it('dead and departed: the chart still works, Actions is greyed out', () => {
    for (const s of [deadPet(), departedPet()]) {
      expect(mainButtons(s)).toEqual({ chart: true, primary: { kind: 'actions', enabled: false } });
    }
  });
});

describe('navigation', () => {
  it('chart and Actions toggle their screens', () => {
    expect(toggleStats(MAIN)).toEqual(STATS);
    expect(toggleStats(STATS)).toEqual(MAIN);
    expect(toggleMenu(MAIN)).toEqual({ screen: 'menu', category: null });
    expect(toggleMenu(openCategory('food'))).toEqual(MAIN);
    expect(toggleMenu(STATS)).toEqual({ screen: 'menu', category: null });
  });

  it('back: from a category to the categories, then to the main screen', () => {
    expect(back(openCategory('work'))).toEqual({ screen: 'menu', category: null });
    expect(back({ screen: 'menu', category: null })).toEqual(MAIN);
    expect(back(STATS)).toEqual(MAIN);
  });

  it('the menu closes when it cannot be used; nothing opens during the egg', () => {
    const busy = pet();
    begin(busy, busy.lastSeenAt, 'bath');
    expect(normalizeNav(openCategory('food'), busy)).toEqual(MAIN);
    expect(normalizeNav(openCategory('food'), deadPet())).toEqual(MAIN);
    expect(normalizeNav(STATS, deadPet())).toEqual(STATS);
    expect(normalizeNav(STATS, createGame(1, T0))).toEqual(MAIN);
    expect(normalizeNav(openCategory('sleeping'), pet())).toEqual(openCategory('sleeping'));
  });
});

describe('a birthday cake playing (8.5, 9.1)', () => {
  it('Actions is greyed out, the chart still works', () => {
    expect(mainButtons(pet(), true)).toEqual({ chart: true, primary: { kind: 'actions', enabled: false } });
  });

  it('an open actions menu closes; the stats screen stays open', () => {
    expect(normalizeNav({ screen: 'menu', category: null }, pet(), true)).toEqual(MAIN);
    expect(normalizeNav(openCategory('food'), pet(), true)).toEqual(MAIN);
    expect(normalizeNav(STATS, pet(), true)).toEqual(STATS);
  });
});

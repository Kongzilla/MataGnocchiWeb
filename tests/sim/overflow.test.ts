import { describe, expect, it } from 'vitest';
import { advanceTo, goToBed } from '../../src/sim';
import { changeStat } from '../../src/sim/stats';
import { at, begin, completedChanges, perform, pet, runTo, setStats } from '../helpers';

// 4.0 Overflow: a decrease below 0 of Hunger passes the remainder to Energy, and of Energy to Health.
// Passive decays are the exception: Hunger and Energy decays stop at 0.

describe('4.0 Overflow: the rule itself', () => {
  it('Hunger below 0 → Energy, Energy below 0 → Health, all the way down', () => {
    const s = pet('regular', { hunger: 0.5, energy: 1, health: 4 });
    changeStat(s, 'hunger', -2); // 1.5 too much → Energy 1 → 0, then 0.5 into Health
    expect(s.stats).toMatchObject({ hunger: 0, energy: 0, health: 3.5 });
  });

  it('Energy already at 0: a further drain goes to Health without a new collapse', () => {
    const s = pet('regular', { health: 4 });
    s.stats.energy = 0;
    s.pendingCollapse = false;
    changeStat(s, 'energy', -0.5);
    expect(s.stats).toMatchObject({ energy: 0, health: 3.5 });
    expect(s.pendingCollapse).toBe(false);
  });

  it('other stats just stop at 0', () => {
    const s = pet('regular', { hygiene: 0.5, happiness: 0.5, fitness: 0.5, energy: 3, health: 4 });
    changeStat(s, 'hygiene', -2);
    changeStat(s, 'happiness', -2);
    changeStat(s, 'fitness', -2);
    expect(s.stats).toMatchObject({ hygiene: 0, happiness: 0, fitness: 0, energy: 3, health: 4 });
  });
});

describe('4.0 Overflow from an action', () => {
  it('Hunger → Energy: manual labor at Fitness 1 and Hunger 0 costs 0.5 more Energy', () => {
    const s = pet('regular', { hunger: 0, energy: 3, fitness: 1 });
    const c = completedChanges(perform(s, at(s, 1), 'manualLabor'));
    // −0.5 Energy from the job, −0.5 from the Hunger it couldn't take.
    expect(c.energy).toBe(-1);
    expect(c.hunger).toBeUndefined();
    expect(s.stats).toMatchObject({ hunger: 0, energy: 2 });
  });

  it('Hunger → Energy → Health: manual labor at Hunger 0 and Energy 0.5', () => {
    const s = pet('regular', { hunger: 0, energy: 0.5, health: 4 });
    const events = perform(s, at(s, 0), 'manualLabor');
    // −1 Energy: 0.5 → 0 and 0.5 into Health. −0.5 Hunger: all of it into Health (Energy is 0).
    expect(completedChanges(events)).toMatchObject({ energy: -0.5, health: -1 });
    // Then the collapse (Energy went from above 0 to 0): −1 Health more, in bed.
    expect(s.stats.health).toBe(2);
    expect(s.inBed).toBe(true);
    expect(events.filter((e) => e.type === 'collapsed')).toHaveLength(1);
  });
});

describe('4.2 Hunger 0: the passive hunger decay stops at 0, with no Energy drain of its own', () => {
  it('awake: hunger decay no longer overflows; only the faster energy decay takes Energy', () => {
    const s = pet('regular', { hunger: 0, energy: 5, health: 4 });
    runTo(s, 45); // hunger decay fires at Hunger 0: nothing happens
    expect(s.stats).toMatchObject({ hunger: 0, energy: 5 });
    runTo(s, 180);
    expect(s.stats.energy).toBe(4); // energy decay every 75 min at Hunger 0 (4.5): at 75 and 150
    runTo(s, 224);
    expect(s.stats.energy).toBe(4); // no extra drain at 3 h
    runTo(s, 225);
    expect(s.stats.energy).toBe(3.5);
  });

  it('asleep: no Energy loss and no overflow, only H3', () => {
    const s = pet('regular', { hunger: 0, energy: 1, health: 4 });
    goToBed(s, at(s, 0));
    runTo(s, 239);
    expect(s.stats).toMatchObject({ hunger: 0, energy: 3.5, health: 4 }); // +0.5 every 45 min
    runTo(s, 240);
    expect(s.stats.health).toBe(3.5); // H3 every 4 h
  });

  it('a Hunger decay from 0.5 to 0 just stops at 0 (no remainder)', () => {
    const s = pet('regular', { hunger: 0.5, energy: 5 });
    runTo(s, 60);
    expect(s.stats).toMatchObject({ hunger: 0, energy: 5 });
  });
});

describe('4.0 Passive Energy decay does not overflow', () => {
  it('awake, Energy 0 during an action: the energy decay stops at 0, the action cost still overflows', () => {
    // The collapse waits for the action, so the pet stays awake at Energy 0 until it ends.
    // Hunger 2: no H1 regen in the way.
    const s = pet('regular', { energy: 2, health: 4, hunger: 2 });
    const endsAt = begin(s, at(s, 85), 'deskJob'); // until minute 100
    setStats(s, { energy: 0 }); // collapse pending
    runTo(s, 90); // energy decay fires at Energy 0: nothing happens
    expect(s.stats).toMatchObject({ energy: 0, health: 4 });
    expect(s.inBed).toBe(false);
    const events = advanceTo(s, endsAt);
    // The desk job's −0.5 Energy overflows into Health, then the single collapse: −1.
    expect(s.stats.health).toBe(2.5);
    expect(s.inBed).toBe(true);
    expect(events.filter((e) => e.type === 'collapsed')).toHaveLength(1);
  });

  it('the decay from 0.5 to 0 still collapses (−1 Health, into bed)', () => {
    const s = pet('regular', { energy: 0.5, health: 4, hunger: 2 });
    runTo(s, 89);
    expect(s.stats.energy).toBe(0.5);
    const events = runTo(s, 90);
    expect(s.stats).toMatchObject({ energy: 0, health: 3 });
    expect(s.inBed).toBe(true);
    expect(events.filter((e) => e.type === 'collapsed')).toHaveLength(1);
  });
});

describe('4.0 Hygiene does not overflow', () => {
  it('a meal at Hygiene 0 costs no Health (H4 is the only Hygiene-0 damage)', () => {
    const s = pet('regular', { hygiene: 0, hunger: 2, health: 4, energy: 3 });
    const c = completedChanges(perform(s, at(s, 1), 'burger'));
    expect(c.health ?? 0).toBe(0);
    expect(c.energy ?? 0).toBe(0);
    expect(s.stats).toMatchObject({ hygiene: 0, health: 4, energy: 3 });
  });

  it('the passive hygiene decay at Hygiene 0 costs nothing either', () => {
    // Hunger 2.5: Hunger reaches 0 at minute 225, so H3 first hits at 465. H4 first hits at 360.
    const s = pet('regular', { hygiene: 0, hunger: 2.5, health: 4, energy: 5 });
    runTo(s, 359); // hygiene decay fired 3 times at Hygiene 0; H4 not yet
    expect(s.stats.health).toBe(4);
  });
});

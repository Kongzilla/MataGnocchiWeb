import { describe, expect, it } from 'vitest';
import { goToBed, timerInfo, wakeUp } from '../../src/sim';
import { at, completedChanges, perform, performWithRoll, pet, runTo, surviveTo } from '../helpers';

// 4.3 Happiness overdraft: an action's Happiness cost that would take Happiness strictly below 0 also
// costs 0.5 Intelligence (flat, at most once per action). Food, activities and work only; the
// anorexic type's food is exempt.

describe('4.3 Happiness overdraft: a Happiness cost below 0 takes 0.5 Intelligence', () => {
  it('ketchup (−1) at Happiness 0.5: Happiness 0 and −0.5 Intelligence, flat', () => {
    const s = pet('regular', { happiness: 0.5, hunger: 0, intelligence: 3 });
    const c = completedChanges(perform(s, at(s, 1), 'ketchup'));
    expect(c).toMatchObject({ happiness: -0.5, intelligence: -0.5 });
    expect(s.stats).toMatchObject({ happiness: 0, intelligence: 2.5 });
  });

  it('a cost that lands exactly on 0 does not count', () => {
    const s = pet('regular', { happiness: 1, hunger: 0, intelligence: 3 });
    perform(s, at(s, 1), 'ketchup');
    expect(s.stats).toMatchObject({ happiness: 0, intelligence: 3 });
  });

  it('at Happiness 0, any cost does', () => {
    const s = pet('regular', { happiness: 0, hunger: 0, intelligence: 3 });
    perform(s, at(s, 1), 'ketchup');
    expect(s.stats).toMatchObject({ happiness: 0, intelligence: 2.5 });
  });

  it('Intelligence stops at 0', () => {
    const s = pet('regular', { happiness: 0, hunger: 0, intelligence: 0 });
    perform(s, at(s, 1), 'ketchup');
    expect(s.stats.intelligence).toBe(0);
  });

  it('the anorexic type is exempt for food: ketchup and its own hunger-overflow loss', () => {
    const s = pet('anorexic', { happiness: 0.5, hunger: 0, intelligence: 3 });
    perform(s, at(s, 1), 'ketchup'); // −1 from 0.5
    expect(s.stats).toMatchObject({ happiness: 0, intelligence: 3 });
    // Hunger 0.5 + 3.5 is over the cap of 2: the overflow's −0.5 from Happiness 0.
    const b = pet('anorexic', { happiness: 0, hunger: 0.5, intelligence: 3, money: 20 });
    perform(b, at(b, 1), 'burger');
    expect(b.stats).toMatchObject({ happiness: 0, hunger: 2, intelligence: 3 });
  });

  it('artistic desk job (−1) at Happiness 0.5: the pay uses the Intelligence from before the loss', () => {
    const s = pet('artistic', { happiness: 0.5, intelligence: 3, energy: 3, hygiene: 3, money: 0 });
    const c = completedChanges(perform(s, at(s, 1), 'deskJob'));
    expect(c).toMatchObject({ money: 5, happiness: -0.5, intelligence: -0.5 }); // 2 + floor(3)
    expect(s.stats.intelligence).toBe(2.5);
  });

  it('artistic manual labor (−1) at Happiness 0', () => {
    const s = pet('artistic', { happiness: 0, intelligence: 2, energy: 3, hygiene: 3, hunger: 3 });
    perform(s, at(s, 1), 'manualLabor');
    expect(s.stats.intelligence).toBe(1.5);
  });

  it('nerd manual labor (−0.5): nothing at Happiness 0.5, −0.5 Intelligence at 0', () => {
    const s = pet('nerd', { happiness: 0.5, intelligence: 2, energy: 3, hygiene: 3, hunger: 3 });
    perform(s, at(s, 1), 'manualLabor');
    expect(s.stats).toMatchObject({ happiness: 0, intelligence: 2 });
    const t = pet('nerd', { happiness: 0, intelligence: 2, energy: 3, hygiene: 3, hunger: 3 });
    perform(t, at(t, 1), 'manualLabor');
    expect(t.stats.intelligence).toBe(1.5);
  });

  it("the nerd's bad walk (−0.5) can't overdraw: at Happiness 0.5 it lands on 0", () => {
    // p = 20% + 50% (Happiness 0.5) = 70%; a roll of 0.8 is the bad band. The nerd roll fails.
    const s = pet('nerd', { happiness: 0.5, intelligence: 2, hygiene: 3 });
    performWithRoll(s, at(s, 1), 'walk', [0.8, 0.5]);
    expect(s.stats).toMatchObject({ happiness: 0, intelligence: 2 });
  });

  it('not the tired wake (a command) nor the passive decay', () => {
    const s = pet('regular', { happiness: 0, intelligence: 3, energy: 1 });
    expect(goToBed(s, at(s, 0)).ok).toBe(true);
    runTo(s, 59); // before the Happiness sleep regen (4.3) at 60
    expect(wakeUp(s, at(s, 59)).ok).toBe(true); // Energy 1: a tired wake at Happiness 0
    expect(s.stats).toMatchObject({ happiness: 0, intelligence: 3 });
    // The happiness decay fires at Happiness 0 (awake, fed, so it stays at 0 until then).
    const fires = 59 + timerInfo(s, 'happinessDecay').minutesUntilFire!;
    surviveTo(s, fires - 1, { health: 5, hunger: 4, hygiene: 4, energy: 4 });
    const before = s.timers.happinessDecay;
    surviveTo(s, fires, { health: 5, hunger: 4, hygiene: 4, energy: 4 });
    expect(s.timers.happinessDecay).toBeLessThan(before);
    expect(s.inBed).toBe(false);
    expect(s.stats).toMatchObject({ happiness: 0, intelligence: 3 });
  });
});

import { describe, expect, it } from 'vitest';
import { advanceTo, goToBed, wakeUp } from '../../src/sim';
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
  it('Hunger → Energy: a workout at Hunger 0.5 costs 0.5 more Energy', () => {
    const s = pet('regular', { hunger: 0.5, energy: 3, hygiene: 3 });
    const c = completedChanges(perform(s, at(s, 1), 'workout'));
    // −0.5 Energy from the workout, −0.5 from the Hunger it couldn't take.
    expect(c).toMatchObject({ hunger: -0.5, energy: -1 });
    expect(s.stats).toMatchObject({ hunger: 0, energy: 2 });
  });

  it('Hunger → Energy → Health: manual labor at Hunger 0 and Energy 0.5', () => {
    const s = pet('regular', { hunger: 0, energy: 0.5, health: 4, fitness: 1 });
    const events = perform(s, at(s, 0), 'manualLabor');
    // −1 Energy: 0.5 → 0 and 0.5 into Health. −1 Hunger: all of it into Health (Energy is 0).
    expect(completedChanges(events)).toMatchObject({ energy: -0.5, health: -1.5 });
    // Then the collapse (Energy went from above 0 to 0): −1 Health more, in bed.
    expect(s.stats.health).toBe(1.5);
    expect(s.inBed).toBe(true);
    expect(events.filter((e) => e.type === 'collapsed')).toHaveLength(1);
  });
});

describe('4.2 Hunger 0: passive decay stops, the Energy drain takes over', () => {
  it('awake: hunger decay no longer overflows; −0.5 Energy every 3 h from the moment Hunger reached 0', () => {
    const s = pet('regular', { hunger: 0, energy: 5, health: 4 });
    runTo(s, 60); // hunger decay fires at Hunger 0: nothing happens
    expect(s.stats).toMatchObject({ hunger: 0, energy: 5 });
    runTo(s, 179);
    expect(s.stats.energy).toBe(4); // regular energy decay at 75 and 150 only
    runTo(s, 180);
    expect(s.stats.energy).toBe(3.5); // the Hunger-0 drain
    runTo(s, 359);
    expect(s.stats.energy).toBe(2.5); // energy decay at 225 and 300
    runTo(s, 360);
    expect(s.stats.energy).toBe(2); // the second drain
  });

  it('awake, hyperphagic with Happiness < 3: also every 3 h (the 45 min hunger rate does not matter)', () => {
    const s = pet('hyperphagic', { hunger: 0, energy: 5, health: 4 });
    runTo(s, 179);
    expect(s.stats.energy).toBe(4); // energy decay at 75 and 150
    runTo(s, 180);
    expect(s.stats.energy).toBe(3.5);
  });

  it('asleep: no drain and no overflow, only H3', () => {
    const s = pet('regular', { hunger: 0, energy: 1, health: 4 });
    goToBed(s, at(s, 0));
    expect(s.timers.starvingEnergy).toBeNull();
    runTo(s, 359);
    expect(s.stats).toMatchObject({ hunger: 0, energy: 3.5, health: 4 }); // +0.5 every hour
    runTo(s, 360);
    expect(s.stats.health).toBe(3.5); // H3 every 6 h
  });

  it('going to bed resets the drain timer; it restarts from 0 on waking', () => {
    const s = pet('regular', { hunger: 0, energy: 2.5, health: 4 });
    runTo(s, 120); // drain timer 2 h in; energy decay at 75
    expect(s.stats.energy).toBe(2);
    goToBed(s, at(s, 120));
    expect(s.timers.starvingEnergy).toBeNull();
    runTo(s, 180); // sleep regen
    expect(s.stats.energy).toBe(2.5);
    expect(wakeUp(s, at(s, 200)).ok).toBe(true); // Energy 2.5: no tired-wake cost
    expect(s.timers.starvingEnergy).toBe(0);
    runTo(s, 379);
    expect(s.stats.energy).toBe(1.5); // energy decay at 275 and 350
    runTo(s, 380);
    expect(s.stats.energy).toBe(1); // drain 3 h after waking
  });

  it('at Energy 0, the drain stops at 0: no Health, no new collapse', () => {
    const s = pet('regular', { hunger: 0, energy: 5, health: 4 });
    runTo(s, 170);
    s.stats.energy = 0; // as right after a collapse (no new collapse pending)
    const events = runTo(s, 180);
    expect(s.stats).toMatchObject({ hunger: 0, energy: 0, health: 4 });
    expect(events.some((e) => e.type === 'collapsed')).toBe(false);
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
    const endsAt = begin(s, at(s, 70), 'deskJob'); // until minute 85
    setStats(s, { energy: 0 }); // collapse pending
    runTo(s, 75); // energy decay fires at Energy 0: nothing happens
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
    runTo(s, 74);
    expect(s.stats.energy).toBe(0.5);
    const events = runTo(s, 75);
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
    const s = pet('regular', { hygiene: 0, hunger: 2.5, health: 4, energy: 5 });
    runTo(s, 539); // hygiene decay fired 5 times at Hygiene 0; H4 not yet
    expect(s.stats.health).toBe(4);
  });
});

import { describe, expect, it } from 'vitest';
import { HOUR_MS, MINUTE_MS, advanceTo, startAction } from '../../src/sim';
import type { ActionId, GameState } from '../../src/sim';
import { at, begin, completedChanges, perform, pet, runTo, setStats, surviveTo } from '../helpers';

/** Perform `id` at minute 1 and check its duration, cooldown and stat changes. */
function check(s: GameState, id: ActionId, durationMin: number, cooldownH: number, changes: Record<string, number>) {
  const start = at(s, 1);
  const endsAt = begin(s, start, id);
  expect(endsAt - start).toBe(durationMin * MINUTE_MS);
  const events = advanceTo(s, endsAt);
  expect(completedChanges(events)).toEqual(changes);
  expect(s.cooldownUntil[id]).toBe(endsAt + cooldownH * HOUR_MS);
}

describe('5.6 Activities', () => {
  it('reading: 8 min, 3 h cooldown, +0.5 Intelligence, +0.5 Happiness', () => {
    check(pet(), 'reading', 8, 3, { intelligence: 0.5, happiness: 0.5 });
  });

  it('video games: 4 min, 3 h cooldown, +0.5 Happiness', () => {
    check(pet(), 'videoGames', 4, 3, { happiness: 0.5 });
  });

  it('working out: 6 min, 3 h cooldown, +0.5 Fitness, −0.5 Energy, −1 Hunger, −2 Hygiene', () => {
    check(pet('regular', { hunger: 3, hygiene: 3 }), 'workout', 6, 3, {
      fitness: 0.5,
      energy: -0.5,
      hunger: -1,
      hygiene: -2,
    });
  });

  it('arts: 20 min, 6 h cooldown, +0.5 Happiness, +0.5 Intelligence, −0.5 Energy', () => {
    check(pet(), 'arts', 20, 6, { happiness: 0.5, intelligence: 0.5, energy: -0.5 });
  });

  it('activities are all-or-nothing', () => {
    const s = pet();
    begin(s, at(s, 1), 'arts');
    runTo(s, 20);
    expect(s.stats.intelligence).toBe(0);
  });
});

describe('4.6 Workout and Fitness', () => {
  it('gives no Fitness if Hunger < 2 at the start, even if Hunger rises during it', () => {
    const s = pet('regular', { hunger: 1.5 });
    begin(s, at(s, 1), 'workout');
    setStats(s, { hunger: 4 });
    advanceTo(s, at(s, 7));
    expect(s.stats.fitness).toBe(0);
    expect(s.stats.hunger).toBe(3);
  });

  it('Hunger 2 at the start is enough, even though the workout itself brings it to 1', () => {
    const s = pet('regular', { hunger: 2 });
    perform(s, at(s, 1), 'workout');
    expect(s.stats.fitness).toBe(0.5);
    expect(s.stats.hunger).toBe(1);
  });

  it('resets the fitness decay timer, even without a Fitness gain', () => {
    const s = pet('regular', { fitness: 2 });
    surviveTo(s, 600, { health: 5, hunger: 1, hygiene: 4, energy: 4 });
    perform(s, at(s, 600), 'workout'); // ends at minute 606, no Fitness (Hunger 1)
    expect(s.timers.fitnessDecay).toBe(0);
    surviveTo(s, 1440);
    expect(s.stats.fitness).toBe(2); // the decay from birth would have fired at 1440
    surviveTo(s, 2045);
    expect(s.stats.fitness).toBe(2);
    surviveTo(s, 2046); // one full 24 h after the workout
    expect(s.stats.fitness).toBe(1.5);
  });

  it('reaching Fitness 5 activates the lifespan bonus right away', () => {
    const s = pet('regular', { fitness: 4.5, hunger: 3 });
    perform(s, at(s, 1), 'workout');
    expect(s.stats.fitness).toBe(5);
    expect(s.fitnessBonusActive).toBe(true);
  });
});

describe('5.7 Healing', () => {
  it('doctor: 10 min, 4 coins, 6 h cooldown, +1 Health', () => {
    check(pet(), 'doctor', 10, 6, { health: 1, money: -4 });
  });

  it('therapy: 5 min, 6 coins, 6 h cooldown, +1.5 Happiness', () => {
    check(pet('regular', { money: 6 }), 'therapy', 5, 6, { happiness: 1.5, money: -6 });
  });

  it('doctor is refused at Health 5, therapy at Happiness 5 (head shake)', () => {
    const s = pet('regular', { health: 5, happiness: 5, money: 99 });
    expect(startAction(s, s.lastSeenAt, 'doctor')).toMatchObject({ ok: false, reason: 'health-full', headShake: true });
    expect(startAction(s, s.lastSeenAt, 'therapy')).toMatchObject({
      ok: false,
      reason: 'happiness-full',
      headShake: true,
    });
  });

  it('refused without enough money', () => {
    const s = pet('regular', { money: 5 });
    expect(startAction(s, s.lastSeenAt, 'therapy')).toMatchObject({ reason: 'not-enough-money', headShake: true });
    setStats(s, { money: 3 });
    expect(startAction(s, s.lastSeenAt, 'doctor')).toMatchObject({ reason: 'not-enough-money' });
  });
});

describe('5.8 Work', () => {
  it('desk job: 15 min, 4 h cooldown, pays 2 + floor(Intelligence), −0.5 Energy', () => {
    check(pet('regular', { intelligence: 2.5 }), 'deskJob', 15, 4, { money: 4, energy: -0.5 });
  });

  it('manual labor: 15 min, 4 h cooldown, pays 1 + floor(Fitness), −1 Energy, −1 Hunger', () => {
    check(pet('regular', { fitness: 3.5, energy: 3 }), 'manualLabor', 15, 4, { money: 4, energy: -1, hunger: -1 });
  });

  it('manual labor costs only 0.5 Energy at Fitness ≥ 4', () => {
    check(pet('regular', { fitness: 4 }), 'manualLabor', 15, 4, { money: 5, energy: -0.5, hunger: -1 });
  });

  it('a negative effect pushing a stat to 0 triggers its 0 rules (Hunger 0 → starving)', () => {
    const s = pet('regular', { hunger: 1 });
    perform(s, at(s, 1), 'manualLabor');
    expect(s.stats.hunger).toBe(0);
    expect(s.timers.starving).toBe(0);
  });

  it('each job has its own cooldown', () => {
    const s = pet();
    perform(s, at(s, 1), 'deskJob');
    expect(startAction(s, s.lastSeenAt, 'manualLabor').ok).toBe(true);
  });
});

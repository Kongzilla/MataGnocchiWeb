import { describe, expect, it } from 'vitest';
import { HOUR_MS, MINUTE_MS, advanceTo, startAction } from '../../src/sim';
import { at, begin, completedChanges, perform, pet } from '../helpers';

// Section 6: the type rules that change actions. Overeating for the hyperphagic type is in actions-food.

describe('6 Depressive: Happiness capped at 3.5 except through therapy', () => {
  it('gains stop at 3.5', () => {
    const s = pet('depressive', { happiness: 3 });
    perform(s, at(s, 1), 'arts'); // +0.5 → 3.5
    expect(s.stats.happiness).toBe(3.5);
    perform(s, at(s, 30), 'reading'); // no effect at the cap
    expect(s.stats.happiness).toBe(3.5);
    expect(s.stats.intelligence).toBe(1); // the other effects still apply
  });

  it('a larger gain is cut at 3.5', () => {
    const s = pet('nerd', { happiness: 3 });
    s.petType = 'depressive';
    perform(s, at(s, 1), 'videoGames');
    expect(s.stats.happiness).toBe(3.5);
  });

  it('therapy can raise it up to 5; above 3.5 other gains have no effect', () => {
    const s = pet('depressive', { happiness: 3, money: 20 });
    perform(s, at(s, 1), 'therapy');
    expect(s.stats.happiness).toBe(4.5);
    perform(s, at(s, 10), 'videoGames');
    expect(s.stats.happiness).toBe(4.5);

    const t = pet('depressive', { happiness: 4, money: 20 });
    perform(t, at(t, 1), 'therapy');
    expect(t.stats.happiness).toBe(5);
  });

  it('losses still apply', () => {
    const s = pet('depressive', { happiness: 3 });
    s.petType = 'artistic';
    perform(s, at(s, 1), 'deskJob');
    expect(s.stats.happiness).toBe(2);
  });
});

describe('6 Anorexic: Hunger cannot exceed Happiness', () => {
  it('food is refused when Hunger ≥ Happiness (head shake)', () => {
    const s = pet('anorexic', { hunger: 3 }); // Happiness starts at 3
    expect(s.stats.happiness).toBe(3);
    expect(startAction(s, s.lastSeenAt, 'coffee')).toMatchObject({
      ok: false,
      reason: 'anorexic-hunger',
      headShake: true,
    });
    const t = pet('anorexic', { hunger: 2.5 });
    expect(startAction(t, t.lastSeenAt, 'coffee').ok).toBe(true);
  });

  it('Hunger is clamped to Happiness after eating, and the maximum counts for overeating', () => {
    const s = pet('anorexic', { hunger: 2, fitness: 2 });
    perform(s, at(s, 1), 'burger'); // 5.5 ≥ 3 + 1: overeating
    expect(s.stats.hunger).toBe(3);
    expect(s.stats.fitness).toBe(1.5);
  });

  it("the cake's own +0.5 Happiness doesn't raise the maximum for that meal", () => {
    const s = pet('anorexic', { hunger: 2, fitness: 2 });
    perform(s, at(s, 1), 'cake'); // 3.5, maximum 3 (not 3.5), not overeating (< 4)
    expect(s.stats.hunger).toBe(3);
    expect(s.stats.happiness).toBe(3.5);
    expect(s.stats.fitness).toBe(2);
  });
});

describe('6 Nerd', () => {
  it('video games: +1 Happiness and +0.5 Intelligence', () => {
    const s = pet('nerd');
    expect(completedChanges(perform(s, at(s, 1), 'videoGames'))).toEqual({ happiness: 1, intelligence: 0.5 });
  });

  it('arts cost no Energy', () => {
    const s = pet('nerd');
    expect(completedChanges(perform(s, at(s, 1), 'arts'))).toEqual({ happiness: 0.5, intelligence: 0.5 });
  });

  it('manual labor costs −0.5 Happiness', () => {
    const s = pet('nerd', { energy: 3 });
    expect(completedChanges(perform(s, at(s, 1), 'manualLabor'))).toEqual({
      money: 1,
      energy: -1,
      hunger: -1,
      happiness: -0.5,
    });
  });
});

describe('6 Active', () => {
  it('working out takes 3 min, costs no Energy and gives +0.5 Happiness', () => {
    const s = pet('active', { hunger: 3, hygiene: 3 });
    const endsAt = begin(s, at(s, 1), 'workout');
    expect(endsAt - at(s, 1)).toBe(3 * MINUTE_MS);
    expect(completedChanges(advanceTo(s, endsAt))).toEqual({ fitness: 0.5, hunger: -1, hygiene: -2, happiness: 0.5 });
    expect(s.cooldownUntil.workout).toBe(endsAt + 3 * HOUR_MS);
  });

  it('manual labor costs −0.5 Energy, or none at Fitness ≥ 4', () => {
    const s = pet('active');
    expect(completedChanges(perform(s, at(s, 1), 'manualLabor'))).toEqual({ money: 1, energy: -0.5, hunger: -1 });
    const fit = pet('active', { fitness: 4 });
    expect(completedChanges(perform(fit, at(fit, 1), 'manualLabor'))).toEqual({ money: 5, hunger: -1 });
  });
});

describe('6 Artistic', () => {
  it('arts: 15 min, 4 h cooldown, +1 Happiness, +1 coin, +0.5 Intelligence, −0.5 Energy', () => {
    const s = pet('artistic');
    const endsAt = begin(s, at(s, 1), 'arts');
    expect(endsAt - at(s, 1)).toBe(15 * MINUTE_MS);
    expect(completedChanges(advanceTo(s, endsAt))).toEqual({
      happiness: 1,
      money: 1,
      intelligence: 0.5,
      energy: -0.5,
    });
    expect(s.cooldownUntil.arts).toBe(endsAt + 4 * HOUR_MS);
  });

  it('desk job and manual labor cost −1 Happiness', () => {
    const s = pet('artistic', { happiness: 3 });
    expect(completedChanges(perform(s, at(s, 1), 'deskJob'))).toEqual({ money: 2, energy: -0.5, happiness: -1 });
    const t = pet('artistic', { happiness: 3, energy: 3 });
    expect(completedChanges(perform(t, at(t, 1), 'manualLabor'))).toEqual({
      money: 1,
      energy: -1,
      hunger: -1,
      happiness: -1,
    });
  });

  it("can't play video games (head shake)", () => {
    const s = pet('artistic');
    expect(startAction(s, s.lastSeenAt, 'videoGames')).toMatchObject({
      ok: false,
      reason: 'not-allowed-for-type',
      headShake: true,
    });
  });
});

describe('6 Regular and hyperphagic: no action changes besides overeating', () => {
  it('same results as the base rules for activities and work', () => {
    for (const type of ['regular', 'hyperphagic'] as const) {
      const s = pet(type, { happiness: 4 });
      expect(completedChanges(perform(s, at(s, 1), 'videoGames'))).toEqual({ happiness: 0.5 });
      expect(completedChanges(perform(s, at(s, 10), 'arts'))).toEqual({ happiness: 0.5, intelligence: 0.5, energy: -0.5 });
    }
  });
});

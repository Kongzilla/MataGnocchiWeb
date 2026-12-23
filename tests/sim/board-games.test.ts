import { describe, expect, it } from 'vitest';
import {
  MINUTE_MS,
  PET_TYPES,
  actionCost,
  actionPriceRange,
  actionStatus,
  advanceTo,
  endMinigame,
  happinessCap,
  startAction,
} from '../../src/sim';
import type { GameState, MinigameResult, PetType, StatKey } from '../../src/sim';
import { adult, drawsBetween, newborn, pet, petWithCakes, rigNextRoll, setStats } from '../helpers';

// The board games' rules (spec 5.6): their gains, the types' caps and rolls, and their refusals.

const WELL = { hunger: 4, hygiene: 5, energy: 3, health: 4 } as const;

/** Play a board game to `result` at the current time, its next roll rigged if given. Returns what it changed. */
function play(s: GameState, result: MinigameResult, roll?: number): Partial<Record<StatKey, number>> {
  const now = s.lastSeenAt;
  const started = startAction(s, now, 'boardGames');
  if (!started.ok) throw new Error(`refused: ${started.reason}`);
  if (roll !== undefined) rigNextRoll(s, roll);
  const ended = endMinigame(s, now, s.minigame!.startedAt, result);
  const done = ended.events.find((e) => e.type === 'minigameCompleted');
  return done?.type === 'minigameCompleted' ? done.changes : {};
}

const NO_TYPE_ROLL = 0.99;
/** The Happiness after a game, from `happiness`, with no luck on the type's extra roll. */
function happinessAfter(type: PetType, happiness: number, result: MinigameResult): number {
  const s = pet(type, { ...WELL, happiness });
  play(s, result, NO_TYPE_ROLL);
  return s.stats.happiness;
}

describe('the gains of a board game (5.6)', () => {
  it('+1 Happiness, +0.5 more on success, and nothing else', () => {
    expect(happinessAfter('regular', 2, 'failure')).toBe(3);
    expect(happinessAfter('regular', 2, 'success')).toBe(3.5);
    expect(happinessAfter('regular', 4.5, 'success')).toBe(5);
    expect(happinessAfter('regular', 2, 'cancelled')).toBe(2);
    expect(play(pet('regular', { ...WELL, happiness: 2 }), 'success')).toEqual({ happiness: 1.5 });
  });

  it('goes past a type’s Happiness cap by 0.5 at most', () => {
    expect(happinessCap('depressive', 'boardGames')).toBe(3.5);
    expect(happinessCap('hyperphagic', 'boardGames')).toBe(4.5);
    expect(happinessCap('regular', 'boardGames')).toBe(5);
    expect(happinessAfter('depressive', 2.5, 'success')).toBe(3.5); // the whole gain stops there
    expect(happinessAfter('depressive', 3, 'failure')).toBe(3.5);
    expect(happinessAfter('depressive', 3.5, 'success')).toBe(3.5);
    expect(happinessAfter('depressive', 4, 'success')).toBe(4); // already past it: nothing, no loss
    expect(happinessAfter('hyperphagic', 4, 'failure')).toBe(4.5);
    expect(happinessAfter('hyperphagic', 4.5, 'success')).toBe(4.5);
  });

  it('the illness’s cap wins', () => {
    const s = adult('regular', { ...WELL, happiness: 2.5 });
    s.ill = 'happiness';
    play(s, 'success');
    expect(s.stats.happiness).toBe(3);
  });

  it('then the type’s extra activity roll, past the cap for the depressive', () => {
    const depressive = pet('depressive', { ...WELL, happiness: 3 });
    expect(play(depressive, 'failure', 0.149)).toEqual({ happiness: 1 }); // 3.5, then the roll's 0.5
    expect(play(pet('depressive', { ...WELL, happiness: 3 }), 'failure', 0.15)).toEqual({ happiness: 0.5 });
    const nerd = () => pet('nerd', { ...WELL, happiness: 2, intelligence: 1 });
    expect(play(nerd(), 'success', 0.099)).toEqual({ happiness: 1.5, intelligence: 0.5 });
    expect(play(nerd(), 'success', 0.1)).toEqual({ happiness: 1.5 });
  });

  it('only those two types draw a number at the end, and never on a cancel', () => {
    for (const type of PET_TYPES) {
      for (const result of ['success', 'failure', 'cancelled'] as const) {
        const s = pet(type, { ...WELL, happiness: 3 });
        startAction(s, s.lastSeenAt, 'boardGames');
        const rng = s.rng;
        endMinigame(s, s.lastSeenAt, s.minigame!.startedAt, result);
        const rolls = result !== 'cancelled' && (type === 'depressive' || type === 'nerd') ? 1 : 0;
        expect(drawsBetween(rng, s.rng), `${type} ${result}`).toBe(rolls);
      }
    }
  });

  it('a completed game restarts the old pet’s Intelligence timer, a cancelled one doesn’t', () => {
    for (const result of ['success', 'failure', 'cancelled'] as const) {
      const s = petWithCakes('regular', 2, { age: 55, ...WELL, happiness: 3, intelligence: 3 });
      advanceTo(s, s.lastSeenAt + 30 * MINUTE_MS);
      const progress = s.timers.intelligenceDecay!;
      expect(progress).toBeGreaterThan(0);
      play(s, result);
      expect(s.timers.intelligenceDecay, result).toBe(result === 'cancelled' ? progress : 0);
    }
  });
});

describe('when the pet can play (5.2)', () => {
  const status = (s: GameState) => actionStatus(s, s.lastSeenAt, 'boardGames');
  const available = { kind: 'available' };

  it('the active type refuses at Energy > 3, like video games', () => {
    const s = pet('active', { ...WELL, happiness: 3, energy: 3.5 });
    expect(status(s)).toEqual({ kind: 'refused', reason: 'too-energetic' });
    expect(startAction(s, s.lastSeenAt, 'boardGames')).toMatchObject({ ok: false, headShake: true });
    setStats(s, { energy: 3 });
    expect(status(s)).toEqual(available);
    expect(status(pet('regular', { ...WELL, happiness: 3, energy: 5 }))).toEqual(available);
  });

  it('every type refuses at Hygiene 0, after the type’s own refusal', () => {
    for (const type of PET_TYPES) {
      const s = pet(type, { ...WELL, happiness: 3, hygiene: 0 });
      expect(status(s), type).toEqual({ kind: 'refused', reason: 'too-dirty' });
    }
    const both = pet('active', { ...WELL, happiness: 3, energy: 4, hygiene: 0 });
    expect(status(both)).toEqual({ kind: 'refused', reason: 'too-energetic' });
  });

  it('the artistic type can play, unlike video games', () => {
    const s = pet('artistic', { ...WELL, happiness: 3, hygiene: 1 });
    expect(status(s)).toEqual(available);
    expect(actionStatus(s, s.lastSeenAt, 'videoGames').kind).toBe('refused');
  });

  it('offered from birth, and free', () => {
    const s = newborn();
    expect(status(s)).toEqual(available);
    setStats(s, { money: 0 });
    expect(status(s)).toEqual(available);
    expect(actionCost(s, 'boardGames')).toBe(0);
    expect(actionPriceRange(s, 'boardGames')).toEqual([0, 0]);
  });
});

import { describe, expect, it } from 'vitest';
import { advanceTo, createGame, goToBed, PET_TYPES } from '../../src/sim';
import { appearanceFromState } from '../../src/render/appearance';
import { T0, adult, at, begin, newborn, pet, setStats } from '../helpers';

const statuses = (values: Parameters<typeof pet>[1]) => appearanceFromState(pet('regular', values)).statuses;

describe('appearanceFromState: visual statuses (7.2)', () => {
  it('depressed: Happiness < 2', () => {
    expect(statuses({ happiness: 1.5 }).depressed).toBe(true);
    expect(statuses({ happiness: 2 }).depressed).toBe(false);
  });

  it('happy: Happiness ≥ 4', () => {
    expect(statuses({ happiness: 3.5 }).happy).toBe(false);
    expect(statuses({ happiness: 4 }).happy).toBe(true);
  });

  it('blush: Happiness ≥ 3', () => {
    expect(statuses({ happiness: 2.5 }).blush).toBe(false);
    expect(statuses({ happiness: 3 }).blush).toBe(true);
  });

  it('fit: Fitness ≥ 4', () => {
    expect(statuses({ fitness: 3.5 }).fit).toBe(false);
    expect(statuses({ fitness: 4 }).fit).toBe(true);
  });

  it('dirty: Hygiene < 2', () => {
    expect(statuses({ hygiene: 1.5 }).dirty).toBe(true);
    expect(statuses({ hygiene: 2 }).dirty).toBe(false);
  });

  it('tired: Energy < 2', () => {
    expect(statuses({ energy: 1.5 }).tired).toBe(true);
    expect(statuses({ energy: 2 }).tired).toBe(false);
  });

  it('wired: during a coffee rush (5.3), the same check as the sim', () => {
    const s = pet('regular', {});
    expect(appearanceFromState(s).statuses.wired).toBe(false);
    expect(appearanceFromState({ ...s, coffeeRushUntil: s.lastTickAt + 1 }).statuses.wired).toBe(true);
    // A minute ending exactly on the rush's end is out of it.
    expect(appearanceFromState({ ...s, coffeeRushUntil: s.lastTickAt }).statuses.wired).toBe(false);
    // The farewell shows no status but the blush.
    const left = { ...s, coffeeRushUntil: s.lastTickAt + 1, phase: 'departed' as const };
    expect(appearanceFromState(left).statuses.wired).toBe(false);
  });

  it('statuses combine', () => {
    expect(statuses({ happiness: 1, fitness: 5, hygiene: 0, energy: 0.5 })).toEqual({
      depressed: true,
      happy: false,
      blush: false,
      fit: true,
      dirty: true,
      tired: true,
      wired: false,
      ill: null,
    });
  });
});

describe('appearanceFromState: the farewell (8.2)', () => {
  it('shows the blush and no other status, whatever the stats', () => {
    for (const happiness of [0, 5]) {
      const s = { ...pet('regular', { happiness, fitness: 5, hygiene: 0, energy: 0 }), phase: 'departed' as const };
      expect(appearanceFromState(s).statuses).toEqual({
        depressed: false,
        happy: false,
        blush: true,
        fit: false,
        dirty: false,
        tired: false,
        wired: false,
        ill: null,
      });
    }
  });
});

describe('appearanceFromState: age traits (7.3)', () => {
  // `pet` with an age has had the cakes of the steps it reached (8.5).
  const traits = (age: number, fitness = 0) => {
    const a = appearanceFromState(pet('regular', { age, fitness }));
    return { stage: a.ageStage, mustache: a.mustache, cane: a.cane };
  };

  it('young (under 20): regular', () => {
    expect(traits(0)).toEqual({ stage: 'young', mustache: false, cane: false });
    expect(traits(19)).toEqual({ stage: 'young', mustache: false, cane: false });
  });

  it('adult (20 to 49): mustache', () => {
    expect(traits(20)).toEqual({ stage: 'adult', mustache: true, cane: false });
    expect(traits(30)).toEqual({ stage: 'adult', mustache: true, cane: false });
    expect(traits(49)).toEqual({ stage: 'adult', mustache: true, cane: false });
  });

  it('old (from 50): mustache and cane', () => {
    expect(traits(50)).toEqual({ stage: 'old', mustache: true, cane: true });
    expect(traits(90)).toEqual({ stage: 'old', mustache: true, cane: true });
  });

  it('no cane at Fitness ≥ 4', () => {
    expect(traits(50, 3.5).cane).toBe(true);
    expect(traits(50, 4)).toEqual({ stage: 'old', mustache: true, cane: false });
  });

  it('the look follows the birthday cakes, not the age (8.5): a step waiting for its cake keeps the look before', () => {
    const look = (age: number, celebrated: number) => {
      const s = pet('regular', { age });
      s.birthdaysCelebrated = celebrated;
      s.hair = 'crew';
      s.mustache = true;
      const a = appearanceFromState(s);
      return { stage: a.ageStage, hair: a.hair, mustache: a.mustache, cane: a.cane };
    };
    const young = { stage: 'young', hair: null, mustache: false, cane: false };
    const adult = { stage: 'adult', hair: 'crew', mustache: true, cane: false };
    expect(look(30, 0)).toEqual(young);
    expect(look(30, 1)).toEqual(adult);
    expect(look(70, 0)).toEqual(young);
    expect(look(70, 1)).toEqual(adult);
    expect(look(70, 2)).toEqual({ ...adult, stage: 'old', cane: true });
  });
});

describe('appearanceFromState: type, sleep, action, phase', () => {
  it('the depressive type is the pale palette swap; no other type is recolored', () => {
    for (const type of PET_TYPES) {
      expect(appearanceFromState(newborn({ type })).recolor, type).toBe(type === 'depressive' ? 'pale' : null);
      expect(appearanceFromState(newborn({ type })).petType).toBe(type);
    }
  });

  it('asleep in bed', () => {
    const s = pet();
    goToBed(s, s.lastSeenAt);
    expect(appearanceFromState(s)).toMatchObject({ asleep: true, inBed: true, action: null });
  });

  it('a power nap is asleep, not in bed, and is the current action', () => {
    const s = pet();
    const now = at(s, 1);
    begin(s, now, 'powerNap');
    expect(appearanceFromState(s)).toMatchObject({
      asleep: true,
      inBed: false,
      action: 'powerNap',
      actionStartedAt: now,
    });
  });

  it("carries the action's real length (endsAt − startedAt), and none without an action", () => {
    const s = pet();
    expect(appearanceFromState(s).actionLengthMs).toBeUndefined();
    const now = at(s, 1);
    begin(s, now, 'burger');
    expect(appearanceFromState(s).actionLengthMs).toBe(30_000);
    s.action!.endsAt = now + 15_000;
    expect(appearanceFromState(s).actionLengthMs).toBe(15_000);
  });

  it('awake and busy with an action', () => {
    const s = newborn();
    setStats(s, { energy: 2 });
    const now = at(s, 1);
    begin(s, now, 'reading');
    expect(appearanceFromState(s)).toMatchObject({
      asleep: false,
      inBed: false,
      action: 'reading',
      actionStartedAt: now,
    });
  });

  it('phases: egg, alive, dead', () => {
    expect(appearanceFromState(createGame(1, T0)).phase).toBe('egg');
    const s = newborn();
    expect(appearanceFromState(s).phase).toBe('alive');
    setStats(s, { health: 0 });
    advanceTo(s, at(s, 1));
    expect(appearanceFromState(s).phase).toBe('dead');
  });

  it('is read-only', () => {
    const s = pet('nerd', { happiness: 4, fitness: 4, age: 55 });
    const before = JSON.stringify(s);
    appearanceFromState(s);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('appearanceFromState: fame (5.8, 5.9)', () => {
  it('the appearance carries the fame', () => {
    expect(appearanceFromState(adult('regular', { fame: 3 })).fame).toBe(3);
    expect(appearanceFromState(pet('regular', { fame: 1 })).fame).toBe(1);
  });
});

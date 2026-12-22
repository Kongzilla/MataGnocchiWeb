import { describe, expect, it } from 'vitest';
import { BAR_STATS, ILLNESS_STATS, PET_TYPES, debugFallIll } from '../../src/sim';
import { STAT_ROWS, barCaps, barRecolor, barSegments } from '../../src/ui/bars';
import { adult, newborn, perform, setStats } from '../helpers';

describe('stat bars (spec 2)', () => {
  it('5 segments, x.5 is a half-filled segment', () => {
    expect(barSegments(0)).toEqual(['empty', 'empty', 'empty', 'empty', 'empty']);
    expect(barSegments(0.5)).toEqual(['half', 'empty', 'empty', 'empty', 'empty']);
    expect(barSegments(2.5)).toEqual(['full', 'full', 'half', 'empty', 'empty']);
    expect(barSegments(5)).toEqual(['full', 'full', 'full', 'full', 'full']);
  });

  it('a hard cap: the segments above it are not drawn; at x.5 the bar ends with a half-wide segment', () => {
    expect(barSegments(3, { hard: 3 })).toEqual(['full', 'full', 'full', 'none', 'none']);
    expect(barSegments(0.5, { hard: 3 })).toEqual(['half', 'empty', 'empty', 'none', 'none']);
    expect(barSegments(3.5, { hard: 3.5 })).toEqual(['full', 'full', 'full', 'endFull', 'none']);
    expect(barSegments(3, { hard: 3.5 })).toEqual(['full', 'full', 'full', 'endEmpty', 'none']);
    expect(barSegments(2, { hard: 4.5 })).toEqual(['full', 'full', 'empty', 'empty', 'endEmpty']);
    expect(barSegments(5, { hard: 5 })).toEqual(barSegments(5));
  });

  it('a conditional cap: the empty part above it is grey; a value above it shows as usual', () => {
    expect(barSegments(2.5, { soft: 3 })).toEqual(['full', 'full', 'half', 'locked', 'locked']);
    expect(barSegments(3, { soft: 3 })).toEqual(['full', 'full', 'full', 'locked', 'locked']);
    expect(barSegments(3.5, { soft: 3 })).toEqual(['full', 'full', 'full', 'halfLocked', 'locked']);
    expect(barSegments(4.5, { soft: 4 })).toEqual(['full', 'full', 'full', 'full', 'halfLocked']);
    expect(barSegments(5, { soft: 4 })).toEqual(barSegments(5));
  });

  it('the caps come from the pet: Energy by Happiness, the anorexic Hunger, the type Happiness caps', () => {
    const s = newborn();
    setStats(s, { happiness: 0.5 });
    expect(barCaps(s, 'energy')).toEqual({ hard: 3.5 });
    expect(barCaps(s, 'hunger')).toEqual({ hard: 5 });
    expect(barCaps(s, 'happiness')).toEqual({ hard: 5, soft: 5 });
    expect(barCaps(s, 'hygiene')).toEqual({ hard: 5 });
    expect(barCaps(s, 'health')).toEqual({});
    const anorexic = newborn({ type: 'anorexic' }); // Happiness 3
    expect(barCaps(anorexic, 'hunger')).toEqual({ hard: 3 });
    for (const type of PET_TYPES) {
      const soft = { depressive: 3, hyperphagic: 4 }[type as string] ?? 5;
      expect(barCaps(newborn({ type }), 'happiness'), type).toEqual({ hard: 5, soft });
    }
  });

  it('the illness caps its stat 2 points lower (4.10): the bar ends at 3, and is whole again after the cure', () => {
    for (const stat of ILLNESS_STATS) {
      const s = adult('regular', { health: 4, happiness: 5, hunger: 5, hygiene: 5, energy: 5, money: 50 });
      debugFallIll(s, s.lastSeenAt, stat);
      expect(barCaps(s, stat).hard, stat).toBe(3);
      expect(barSegments(s.stats[stat], barCaps(s, stat)), stat).toEqual(['full', 'full', 'full', 'none', 'none']);
      const others = ILLNESS_STATS.filter((k) => k !== stat);
      for (const k of others) expect(barCaps(s, k).hard ?? 5, `${stat}: ${k}`).toBeGreaterThan(3);
      perform(s, s.lastSeenAt, 'doctor');
      expect(s.ill, stat).toBeNull();
      expect(barCaps(s, stat).hard, stat).toBe(5);
    }
  });

  it('a capped Happiness keeps the type’s soft cap under the illness’s hard one', () => {
    const s = adult('hyperphagic', { health: 4, happiness: 5, hunger: 5, hygiene: 5, energy: 5 });
    debugFallIll(s, s.lastSeenAt, 'happiness');
    expect(barCaps(s, 'happiness')).toEqual({ hard: 3, soft: 4 });
  });

  it('every 0–5 stat has a row, in the order of spec 2', () => {
    expect(STAT_ROWS.map((r) => r.stat)).toEqual(BAR_STATS);
  });

  it('green bars keep their color, the others swap it', () => {
    expect(barRecolor('health')).toBeNull();
    expect(barRecolor('energy')).toEqual({ l: 'y' });
  });
});

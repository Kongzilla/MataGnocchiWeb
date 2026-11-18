import { describe, expect, it } from 'vitest';
import { BAR_STATS } from '../../src/sim';
import { MAIN, STATS } from '../../src/ui/nav';
import { controlsView } from '../../src/ui/view';
import { pet, setStats } from '../helpers';

describe('stats screen (9.2)', () => {
  it('a bar for every 0–5 stat, Age as a number, Money as a coin count', () => {
    const s = pet('regular', { art: 2.5, money: 12, age: 31 });
    const view = controlsView(s, STATS, s.lastSeenAt);
    expect(view.open).toBe('stats');
    if (view.panel?.kind !== 'stats') throw new Error('stats panel expected');
    expect(view.panel.rows.map((r) => r.stat)).toEqual(BAR_STATS);
    expect(view.panel.rows.find((r) => r.stat === 'art')!.segments).toEqual(['full', 'full', 'half', 'empty', 'empty']);
    expect(view.panel.ageYears).toBe(31);
    expect(view.panel.money).toBe(12);
  });

  it('follows the stats', () => {
    const s = pet();
    setStats(s, { health: 5 });
    const view = controlsView(s, STATS, s.lastSeenAt);
    if (view.panel?.kind !== 'stats') throw new Error('stats panel expected');
    expect(view.panel.rows[0]!.segments).toEqual(Array(5).fill('full'));
  });

  it('no panel on the main screen', () => {
    const s = pet();
    expect(controlsView(s, MAIN, s.lastSeenAt)).toMatchObject({ open: null, panel: null });
  });
});

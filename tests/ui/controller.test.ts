import { describe, expect, it } from 'vitest';
import { EGG_DURATION_MS, HOUR_MS, MINUTE_MS, advanceTo } from '../../src/sim';
import { pet } from '../helpers';
import { harness } from './helpers';

describe('game loop: update and saving (3.1)', () => {
  it('saves when the simulation moved, not on every frame', () => {
    const h = harness();
    h.controller.update();
    expect(h.saves).toHaveLength(1); // first update: nothing saved yet
    h.advance(100);
    h.controller.update();
    expect(h.saves).toHaveLength(1); // same minute, nothing changed
    h.advance(EGG_DURATION_MS);
    h.controller.update(); // hatched
    expect(h.saves).toHaveLength(2);
    expect(h.saves[1]!.phase).toBe('alive');
    h.advance(MINUTE_MS, 0); // real time stays put: the hatching pop doesn't end here
    h.controller.update(); // one more simulated minute
    expect(h.saves).toHaveLength(3);
  });

  it('catches up after the tab was hidden, the same as live play', () => {
    const live = pet();
    const h = harness(structuredClone(live));
    h.controller.update();
    h.advance(3 * HOUR_MS + 1234);
    h.controller.update();
    advanceTo(live, live.lastSeenAt + 3 * HOUR_MS + 1234);
    expect(h.controller.state).toEqual(live);
    expect(h.saves.at(-1)).toEqual(live);
  });

  it('chart and Actions buttons toggle their screens', () => {
    const h = harness(pet());
    h.controller.press({ kind: 'chart' });
    expect(h.controller.nav).toEqual({ screen: 'stats' });
    h.controller.press({ kind: 'actions' });
    expect(h.controller.nav).toEqual({ screen: 'menu', category: null });
    h.controller.press({ kind: 'actions' });
    expect(h.controller.nav).toEqual({ screen: 'main' });
  });
});

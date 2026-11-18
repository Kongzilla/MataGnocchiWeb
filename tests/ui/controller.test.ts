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

describe('actions menu and head shake (5.1, 5.2)', () => {
  it('a successful start closes the menu and Cancel replaces Actions', () => {
    const h = harness(pet());
    h.controller.press({ kind: 'actions' });
    h.controller.press({ kind: 'category', id: 'bathing' });
    const r = h.controller.press({ kind: 'item', id: 'bath' });
    expect(r?.ok).toBe(true);
    expect(h.controller.nav).toEqual({ screen: 'main' });
    expect(h.controller.view().buttons.primary).toEqual({ kind: 'cancel' });
    expect(h.controller.view().busy).toEqual({ label: 'Bath', icon: 'icon.item.bath' });
    expect(h.controller.effects.headShakeAt).toBeNull();
  });

  it('a refusal plays the head shake and leaves the menu open, with no other effect', () => {
    const h = harness(pet('regular', { hunger: 5 }));
    h.controller.press({ kind: 'actions' });
    h.controller.press({ kind: 'category', id: 'food' });
    const before = structuredClone(h.controller.state);
    const r = h.controller.press({ kind: 'item', id: 'burger' });
    expect(r).toMatchObject({ ok: false, reason: 'hunger-full', headShake: true });
    expect(h.controller.effects.headShakeAt).toBe(h.real.t);
    expect(h.controller.nav).toEqual({ screen: 'menu', category: 'food' });
    expect(h.controller.state).toEqual(before);
    // The scene moves the whole pet: 1 px left now, back in place after 2 s.
    const x = () => h.controller.scene().find((c) => c.sprite.name === 'gnocchi.trunk')!.x;
    const shaking = x();
    h.advance(0, 2000);
    expect(x()).toBe(shaking + 1);
  });

  it('a cooldown refusal does not shake (the button is greyed out anyway)', () => {
    const h = harness(pet('regular', { hygiene: 2 }));
    h.controller.press({ kind: 'item', id: 'washHands' });
    h.advance(5000);
    h.controller.update();
    const r = h.controller.press({ kind: 'item', id: 'washHands' });
    expect(r).toMatchObject({ ok: false, reason: 'cooldown', headShake: false });
    expect(h.controller.effects.headShakeAt).toBeNull();
  });

  it('Sleep in bed refused at Energy ≥ 3 shakes; accepted, the same item then wakes the pet', () => {
    const h = harness(pet('regular', { energy: 3 }));
    expect(h.controller.press({ kind: 'item', id: 'bed' })).toMatchObject({ ok: false, headShake: true });
    const h2 = harness(pet('regular', { energy: 2 }));
    expect(h2.controller.press({ kind: 'item', id: 'bed' })?.ok).toBe(true);
    expect(h2.controller.state.inBed).toBe(true);
    expect(h2.controller.press({ kind: 'item', id: 'bed' })?.ok).toBe(true);
    expect(h2.controller.state.inBed).toBe(false);
  });

  it('Cancel stops the action; cancelling a power nap at Energy 0 shakes', () => {
    const h = harness(pet());
    h.controller.press({ kind: 'item', id: 'bath' });
    expect(h.controller.press({ kind: 'cancel' })?.ok).toBe(true);
    expect(h.controller.state.action).toBeNull();

    const nap = harness(pet('regular', { energy: 0.5 }));
    nap.controller.press({ kind: 'item', id: 'powerNap' });
    nap.controller.state.stats.energy = 0;
    expect(nap.controller.press({ kind: 'cancel' })).toMatchObject({ ok: false, reason: 'energy-too-low', headShake: true });
    expect(nap.controller.effects.headShakeAt).not.toBeNull();
  });

  it('every command saves', () => {
    const h = harness(pet());
    const n = h.saves.length;
    h.controller.press({ kind: 'item', id: 'ketchup' });
    expect(h.saves.length).toBe(n + 1);
  });
});

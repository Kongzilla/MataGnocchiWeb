import { describe, expect, it } from 'vitest';
import { MINUTE_MS, advanceTo, celebrateBirthday, createGame, goToBed, setAway, startAction } from '../../src/sim';
import type { ActionId, GameState } from '../../src/sim';
import { BIRTHDAY_MS, QUEUE_CONFIRM_MS, QUEUE_JOIN_MS, QUEUE_TAP_BLOCK_MS } from '../../src/ui/constants';
import { categoryViews, itemView } from '../../src/ui/menu';
import { MAIN, mainButtons, normalizeNav, openCategory } from '../../src/ui/nav';
import { controlsView } from '../../src/ui/view';
import { T0, adult, begin, pet, petWithCakes, setStats } from '../helpers';
import { deadPet, harness } from './helpers';

// The action queue in the main UI (spec 5.1, 9.1, 9.3): the frame, the menu while busy, the taps.

const WELL = { hunger: 3, happiness: 3, hygiene: 5, energy: 3, health: 4, money: 20 } as const;

/** An adult doing the first action, the others waiting. */
function busy(values: Parameters<typeof adult>[1], first: ActionId, ...waiting: ActionId[]): GameState {
  const s = adult('regular', { ...WELL, ...values });
  s.hatchAnimationPending = false;
  begin(s, s.lastSeenAt, first);
  for (const id of waiting) if (!startAction(s, s.lastSeenAt, id).ok) throw new Error(`${id} not queued`);
  return s;
}
const item = (name: string, icon: string) => ({ kind: 'item', name, icon });
const ADD = { kind: 'add' };
const EMPTY = { kind: 'empty' };
const frame = (s: GameState) => controlsView(s, MAIN, s.lastSeenAt).queue;

describe('the queue frame (9.1)', () => {
  it('none before the adult cake, even at 20 years or busy', () => {
    expect(frame(createGame(1, T0))).toBeNull();
    const young = pet('regular', WELL);
    begin(young, young.lastSeenAt, 'reading');
    expect(frame(young)).toBeNull();
    expect(frame(petWithCakes('regular', 0, { age: 20 }))).toBeNull();
    expect(frame(deadPet())).toBeNull();
  });

  it('always there from the adult cake; nothing running, a + where the next choice goes', () => {
    expect(frame(adult('regular', WELL))).toEqual({
      ...{ startedAt: null, current: ADD, waiting: [EMPTY] },
      ...{ confirm: null, joined: null },
    });
  });

  it('the running action, then one place per action that can wait: the second only from Intelligence 4', () => {
    const s = busy({}, 'reading');
    expect(frame(s)).toEqual({
      ...{ startedAt: s.action!.startedAt, current: item('Cancel Reading', 'icon.item.reading'), waiting: [ADD] },
      ...{ confirm: null, joined: null },
    });
    expect(frame(busy({ intelligence: 4 }, 'reading'))!.waiting).toEqual([ADD, EMPTY]); // one + only
    const walk = item('Remove Go for a walk', 'icon.item.walk');
    expect(frame(busy({ intelligence: 4 }, 'reading', 'walk'))!.waiting).toEqual([walk, ADD]);
    expect(frame(busy({}, 'reading', 'walk'))!.waiting).toEqual([walk]);
  });

  it('the bed, waiting then running: a tap wakes the pet', () => {
    const s = busy({ energy: 2, intelligence: 4 }, 'salad');
    goToBed(s, s.lastSeenAt);
    startAction(s, s.lastSeenAt, 'reading');
    expect(frame(s)!.waiting[0]).toEqual(item('Remove Sleep in bed', 'icon.item.bed'));
    advanceTo(s, s.action!.endsAt);
    expect(s.inBed).toBe(true);
    expect(frame(s)).toMatchObject({
      ...{ startedAt: null, current: item('Wake up', 'icon.item.bed') },
      waiting: [item('Remove Reading', 'icon.item.reading'), ADD],
    });
  });

  it('stays, empty, on a dead adult, so the screen keeps its size until the next egg', () => {
    const s = busy({}, 'reading', 'walk');
    s.stats.health = 0;
    const h = harness(s);
    h.advance(MINUTE_MS);
    h.controller.update();
    expect(s.phase).toBe('dead');
    expect(h.controller.view().queue).toMatchObject({ current: EMPTY, waiting: [EMPTY] });
  });
});

describe('the actions menu of a busy adult (9.1, 9.3)', () => {
  it('Actions stays, and an open menu too; a playing cake still closes it', () => {
    const s = busy({}, 'reading');
    expect(mainButtons(s).primary).toEqual({ kind: 'actions', enabled: true });
    expect(normalizeNav(openCategory('food'), s)).toEqual(openCategory('food'));
    expect(mainButtons(s, true).primary).toEqual({ kind: 'actions', enabled: false });
    expect(normalizeNav(openCategory('food'), s, true)).toEqual(MAIN);
  });

  it('every category opens, even with the queue full: only the actions are greyed out', () => {
    const s = busy({}, 'reading');
    expect(itemView(s, s.lastSeenAt, 'walk').state.kind).toBe('enabled');
    expect(itemView(s, s.lastSeenAt, 'reading').state.kind).toBe('disabled'); // running, with a cooldown
    expect(itemView(s, s.lastSeenAt, 'bed').state.kind).toBe('enabled'); // it can wait, at any Energy
    expect(startAction(s, s.lastSeenAt, 'walk').ok).toBe(true);
    for (const id of ['salad', 'bath', 'walk', 'bed'] as const)
      expect(itemView(s, s.lastSeenAt, id).state.kind, id).toBe('disabled');
    expect(categoryViews(s, s.lastSeenAt).every((c) => c.enabled)).toBe(true);
  });

  it('in bed, every category opens for an adult, only Sleeping for a young pet', () => {
    const s = adult('regular', { ...WELL, energy: 2 });
    goToBed(s, s.lastSeenAt);
    expect(categoryViews(s, s.lastSeenAt).every((c) => c.enabled)).toBe(true);
    expect(itemView(s, s.lastSeenAt, 'bed')).toMatchObject({ label: 'Wake up', state: { kind: 'enabled' } });
    expect(itemView(s, s.lastSeenAt, 'salad').state.kind).toBe('enabled');
    const young = pet('regular', { ...WELL, energy: 2 });
    goToBed(young, young.lastSeenAt);
    const open = categoryViews(young, young.lastSeenAt).filter((c) => c.enabled);
    expect(open.map((c) => c.id)).toEqual(['sleeping']);
  });

  it('starting closes the menu, queuing leaves it open', () => {
    const s = adult('regular', { ...WELL, intelligence: 4 });
    s.hatchAnimationPending = false;
    const h = harness(s);
    h.controller.press({ kind: 'actions' });
    h.controller.press({ kind: 'category', id: 'activities' });
    expect(h.controller.press({ kind: 'item', id: 'reading' })?.ok).toBe(true);
    expect(h.controller.nav).toEqual(MAIN);
    h.controller.press({ kind: 'actions' });
    h.controller.press({ kind: 'category', id: 'activities' });
    expect(h.controller.press({ kind: 'item', id: 'walk' })?.ok).toBe(true);
    expect(h.controller.nav).toEqual(openCategory('activities'));
    // A waiting action that starts leaves it open too.
    h.advance(s.action!.endsAt - h.clock.t);
    h.controller.update();
    expect(s.action?.id).toBe('walk');
    expect(h.controller.nav).toEqual(openCategory('activities'));
  });
});

describe('taps on the frame (9.1)', () => {
  const shown = (h: ReturnType<typeof harness>) => h.controller.view().queue!.startedAt;
  const tap = (h: ReturnType<typeof harness>, startedAt = shown(h)) =>
    h.controller.press({ kind: 'cancel', startedAt });
  /** The two taps that stop the running action: the first one only asks. */
  const cancel = (h: ReturnType<typeof harness>, startedAt = shown(h)) => {
    expect(tap(h, startedAt)).toBeNull();
    return tap(h, startedAt);
  };
  const remove = (h: ReturnType<typeof harness>, index: number, startedAt = shown(h)) =>
    h.controller.press({ kind: 'unqueue', index, startedAt });

  it('on the running action: asks first, and a second tap cancels it', () => {
    const s = busy({}, 'reading', 'walk');
    const h = harness(s);
    expect(cancel(h)?.ok).toBe(true);
    expect(s.action?.id).toBe('walk');
    expect(h.saves.length).toBeGreaterThan(0);
  });

  it('the question goes away after 3 s, or with any other button', () => {
    const s = busy({}, 'reading', 'walk');
    const h = harness(s);
    const asks = () => h.controller.view().queue!.confirm;
    tap(h);
    expect(asks()).toBe('Cancel?');
    h.advance(1, QUEUE_CONFIRM_MS - 1);
    expect(asks()).toBe('Cancel?');
    h.advance(1, 1);
    expect(asks()).toBeNull();
    expect(tap(h)).toBeNull(); // asks again
    expect(asks()).toBe('Cancel?');
    h.controller.press({ kind: 'actions' });
    expect(asks()).toBeNull();
    expect(s.action?.id).toBe('reading');
  });

  it('the question goes away when the action it was about ends', () => {
    const s = busy({}, 'reading', 'walk');
    const h = harness(s);
    tap(h);
    h.advance(s.action!.endsAt - h.clock.t, 1000);
    h.controller.update();
    expect(h.controller.view().queue!.confirm).toBeNull();
    h.advance(1, QUEUE_TAP_BLOCK_MS);
    expect(tap(h)).toBeNull();
    expect(s.action?.id).toBe('walk');
  });

  it('in bed: asks, then wakes the pet, and the next one starts', () => {
    const s = adult('regular', { ...WELL, energy: 2 });
    s.hatchAnimationPending = false;
    const h = harness(s);
    h.controller.press({ kind: 'item', id: 'bed' });
    h.controller.press({ kind: 'item', id: 'salad' });
    expect(tap(h)).toBeNull();
    expect(h.controller.view().queue!.confirm).toBe('Wake up?');
    expect(s.inBed).toBe(true);
    expect(tap(h)?.ok).toBe(true);
    expect(s.inBed).toBe(false);
    expect(s.action?.id).toBe('salad');
  });

  it('waking a pet that has just woken up by itself never cancels what started', () => {
    const s = adult('regular', { ...WELL, energy: 2 });
    s.hatchAnimationPending = false;
    const h = harness(s);
    h.controller.press({ kind: 'item', id: 'bed' });
    h.controller.press({ kind: 'item', id: 'reading' });
    setStats(s, { energy: 5 });
    s.autoWakeAtMinute = s.minutesAlive + 1;
    h.controller.update();
    tap(h);
    h.advance(MINUTE_MS, 1000);
    expect(tap(h, null)).toMatchObject({ ok: false, reason: 'not-in-bed' });
    expect(s.action?.id).toBe('reading');
  });

  it('on the +: opens the actions menu, and leaves an open one where it is', () => {
    const s = busy({}, 'reading');
    const h = harness(s);
    h.controller.press({ kind: 'add' });
    expect(h.controller.nav).toEqual({ screen: 'menu', category: null });
    h.controller.press({ kind: 'category', id: 'food' });
    h.controller.press({ kind: 'add' });
    expect(h.controller.nav).toEqual(openCategory('food'));
  });

  it('an action that joins the queue hops for a moment, not one that starts', () => {
    const s = adult('regular', { ...WELL, intelligence: 4 });
    s.hatchAnimationPending = false;
    const h = harness(s);
    const joined = () => h.controller.view().queue!.joined;
    h.controller.press({ kind: 'item', id: 'reading' });
    expect(joined()).toBeNull();
    h.controller.press({ kind: 'item', id: 'walk' });
    expect(joined()).toBe(0);
    h.controller.press({ kind: 'item', id: 'bath' });
    expect(joined()).toBe(1);
    h.advance(1, QUEUE_JOIN_MS);
    expect(joined()).toBeNull();
  });

  it('on a waiting one: removes it', () => {
    const s = busy({ intelligence: 4 }, 'reading', 'walk', 'bath');
    expect(remove(harness(s), 0)?.ok).toBe(true);
    expect(s.queue).toEqual(['bath']);
    expect(s.action?.id).toBe('reading');
  });

  it('on a picture from before the running action ended: nothing is cancelled or removed', () => {
    for (const stop of [cancel, (h: ReturnType<typeof harness>, at: number | null) => remove(h, 0, at)]) {
      const s = busy({ hunger: 0, intelligence: 4 }, 'ketchup', 'salad', 'salad');
      const h = harness(s);
      const old = shown(h);
      h.advance(s.action!.endsAt - h.clock.t);
      expect(stop(h, old)).toMatchObject({ ok: false });
      expect(s.action?.id).toBe('salad');
      expect(s.queue).toEqual(['salad']);
      expect(h.controller.effects.headShakeAt).toBeNull();
    }
  });

  it('ignored for half a second (real time) once the icons have moved by themselves', () => {
    const s = busy({ intelligence: 4 }, 'reading', 'walk', 'bath');
    const h = harness(s);
    h.controller.update();
    h.advance(s.action!.endsAt - h.clock.t, 1000);
    h.controller.update();
    expect(s.action?.id).toBe('walk');
    h.advance(1, QUEUE_TAP_BLOCK_MS - 1);
    h.controller.update();
    expect(cancel(h)).toBeNull();
    expect(remove(h, 0)).toBeNull();
    expect(h.controller.view().queue!.confirm).toBeNull(); // not even the question
    expect(s.action?.id).toBe('walk');
    expect(s.queue).toEqual(['bath']);
    // The rest of the controls still answers.
    h.controller.press({ kind: 'chart' });
    expect(h.controller.nav).toEqual({ screen: 'stats' });
    h.advance(1, 1);
    expect(cancel(h)?.ok).toBe(true);
    expect(s.action?.id).toBe('bath');
  });

  it('tapping on and on cancels or removes only one', () => {
    const s = busy({ intelligence: 4 }, 'reading', 'walk', 'bath');
    const h = harness(s);
    cancel(h);
    expect(cancel(h)).toBeNull();
    expect(s.action?.id).toBe('walk');
    const t = busy({ intelligence: 4 }, 'reading', 'walk', 'bath');
    const k = harness(t);
    remove(k, 0);
    expect(remove(k, 0)).toBeNull();
    expect(t.queue).toEqual(['bath']);
  });

  it('not ignored after the player starts or queues an action: nothing has moved', () => {
    const s = adult('regular', WELL);
    s.hatchAnimationPending = false;
    const h = harness(s);
    h.controller.update();
    h.controller.press({ kind: 'item', id: 'reading' });
    h.controller.press({ kind: 'item', id: 'walk' });
    expect(remove(h, 0)?.ok).toBe(true);
    const again = adult('regular', WELL);
    const k = harness(again);
    k.controller.press({ kind: 'item', id: 'reading' });
    expect(cancel(k)?.ok).toBe(true);
  });

  it('a young pet’s Cancel button is never held back', () => {
    const h = harness(pet('regular', WELL));
    for (let i = 0; i < 2; i++) {
      h.controller.press({ kind: 'item', id: 'bath' });
      expect(h.controller.press({ kind: 'cancel' })?.ok).toBe(true);
    }
  });
});

describe('an action refused at its turn (5.1, 5.2)', () => {
  it('shakes the head, once for several', () => {
    const s = busy({ intelligence: 4 }, 'burger', 'salad', 'cake');
    const h = harness(s);
    h.advance(s.action!.endsAt - h.clock.t);
    h.controller.update();
    expect(s.queue).toEqual([]);
    expect(h.controller.effects.headShakeAt).toBe(h.real.t);
  });

  it('after a cancel too', () => {
    const s = busy({ intelligence: 4 }, 'reading', 'salad');
    const h = harness(s);
    setStats(s, { hunger: 5 });
    const { startedAt } = s.action!;
    expect(h.controller.press({ kind: 'cancel', startedAt })).toBeNull(); // asks
    expect(h.controller.press({ kind: 'cancel', startedAt })?.ok).toBe(true);
    expect(h.controller.effects.headShakeAt).toBe(h.real.t);
  });

  it('not for one refused while the player was away, however they come back', () => {
    const left = busy({}, 'burger', 'salad');
    setAway(left, left.lastSeenAt, true);
    const h = harness(left);
    h.advance(3 * 60 * MINUTE_MS);
    h.controller.setAway(false);
    expect(left.queue).toEqual([]);
    expect(h.controller.effects.headShakeAt).toBeNull();

    const slept = busy({}, 'burger', 'salad');
    const k = harness(slept);
    k.controller.update();
    k.suspend(3 * 60 * MINUTE_MS);
    k.controller.update();
    expect(slept.queue).toEqual([]);
    expect(k.controller.effects.headShakeAt).toBeNull();

    const crashed = busy({}, 'burger', 'salad');
    const c = harness(crashed);
    c.advance(3 * 60 * MINUTE_MS);
    c.controller.open(true);
    expect(crashed.queue).toEqual([]);
    expect(c.controller.effects.headShakeAt).toBeNull();
  });
});

describe('a birthday cake between two actions (8.5)', () => {
  it('plays once the action ends, then the next one starts; a waiting one can still be removed meanwhile', () => {
    for (const removed of [false, true]) {
      const s = busy({}, 'reading', 'walk');
      setStats(s, { age: 50 });
      const h = harness(s);
      h.controller.update();
      h.advance(s.action!.endsAt - h.clock.t);
      h.controller.update();
      expect(h.controller.birthdayPlaying()).toBe(true);
      expect(h.controller.view().queue).toMatchObject({ current: EMPTY, waiting: [{ name: 'Remove Go for a walk' }] });
      h.advance(1000);
      if (removed) expect(h.controller.press({ kind: 'unqueue', index: 0, startedAt: null })?.ok).toBe(true);
      h.advance(BIRTHDAY_MS - 1000);
      h.controller.update();
      expect(s.birthdaysCelebrated).toBe(2);
      expect(s.action?.id).toBe(removed ? undefined : 'walk');
    }
  });

  it('the frame appears with the adult cake', () => {
    const s = petWithCakes('regular', 0, { age: 20 });
    celebrateBirthday(s, s.lastSeenAt);
    expect(frame(s)).not.toBeNull();
  });
});

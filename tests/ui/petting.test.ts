import { describe, expect, it } from 'vitest';
import { FRAME_MS } from '../../src/render/constants';
import { tripCycle } from '../../src/render/sprites/idleTrip';
import { HOUR_MS, createGame, debugFallIll, debugSneeze, goToBed, startAction } from '../../src/sim';
import type { GameState } from '../../src/sim';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';
import { HATCH_POP_MS } from '../../src/ui/constants';
import { holdTrip, releaseTrip, tapPet, tripElapsed } from '../../src/ui/effects';
import { T0, adult, newborn, setStats } from '../helpers';
import { deadPet, departedPet, harness } from './helpers';

// Petting on the screen (4.3, 7.1, 9.1): the taps, the reaction, the heart, and the trip that waits. The
// Happiness and the hidden wait are in tests/sim/care.test.ts.

describe('tapPet', () => {
  it('counts taps each less than 1.5 s after the one before, however long the three take', () => {
    const second = tapPet(tapPet([], 0).taps, 1400);
    expect(second.third).toBe(false);
    expect(tapPet(second.taps, 2800)).toEqual({ taps: [], third: true });
  });
  it('starts over when a tap comes 1.5 s after the last', () => {
    const second = tapPet(tapPet([], 0).taps, 1400);
    expect(tapPet(second.taps, 2900)).toEqual({ taps: [2900], third: false });
  });
});

describe('tripElapsed', () => {
  it('stands still during the hold, then goes on from there', () => {
    const hold = holdTrip(null, 5000);
    const at = [4000, 5000, 6499, 6500, 7000];
    expect(at.map((t) => tripElapsed(1000, hold, t))).toEqual([3000, 4000, 4000, 4000, 4500]);
    expect(tripElapsed(1000, null, 7000)).toBe(6000);
  });
  it('a tap during the hold makes it longer; a later one adds up', () => {
    const longer = holdTrip(holdTrip(null, 5000), 6000);
    expect(tripElapsed(0, longer, 20_000)).toBe(20_000 - 2500);
    expect(tripElapsed(0, holdTrip(longer, 9000), 20_000)).toBe(20_000 - 2500 - 1500);
  });
});

describe('releaseTrip', () => {
  it('ends the wait now, and changes nothing once it is over', () => {
    const released = releaseTrip(holdTrip(null, 5000), 5500);
    expect(tripElapsed(0, released, 20_000)).toBe(20_000 - 500);
    expect(releaseTrip(released, 9000)).toEqual(released);
  });
});

type Harness = ReturnType<typeof harness>;
/** An adult that has long finished hatching, free, with other stats if given. */
const free = (values: Parameters<typeof adult>[1] = {}) => {
  const s = adult('regular', { happiness: 3, hygiene: 4, hunger: 4, energy: 3, ...values });
  s.hatchAnimationPending = false;
  return s;
};
const inBed = (s: GameState = free()) => {
  setStats(s, { energy: 2 });
  if (!goToBed(s, s.lastSeenAt).ok) throw new Error('not in bed');
  return s;
};
const names = (h: Harness) => h.controller.scene().map((c) => c.sprite.name);
const trunk = (h: Harness) => h.controller.scene().find((c) => c.sprite.name.includes('trunk'))!;
/** Taps the middle of the pet's trunk. */
const tap = (h: Harness) => {
  const t = trunk(h);
  return h.controller.clickScreen(t.x + Math.floor(t.sprite.width / 2), t.y + Math.floor(t.sprite.height / 2));
};
const tapThrice = (h: Harness) => {
  for (let i = 0; i < 3; i++) {
    if (i) h.advance(200);
    tap(h);
  }
};
/** A harness whose first trip goes left, at least 5 steps. */
const leftWalker = (s = free()) => {
  const h = harness(s);
  while (tripCycle(h.real.t, 0).side !== 'left' || tripCycle(h.real.t, 0).steps < 5) h.real.t++;
  h.controller.update();
  h.controller.scene();
  return { h, cycle: tripCycle(h.real.t, 0) };
};

describe('a tap on the pet (4.3, 7.1)', () => {
  it('its eyes screw shut and its knees bend for 0.5 s; nothing is given', () => {
    const h = harness(free());
    const { y } = trunk(h);
    const { happiness } = h.controller.state.stats;
    expect(tap(h)).toBe(true);
    expect(names(h)).toContain('eyes.squint');
    expect(names(h)).not.toContain('status.darkCircles');
    expect(trunk(h).y).toBe(y + 1);
    h.advance(499);
    expect(names(h)).toContain('eyes.squint');
    h.advance(1);
    expect(names(h)).toContain('eyes.open');
    expect(trunk(h).y).toBe(y);
    expect(h.controller.state.stats.happiness).toBe(happiness);
    expect(names(h)).not.toContain('prop.heart');
  });

  it('mid-walk: it turns to the player on the spot, then goes on with the same trips from there', () => {
    const { h, cycle } = leftWalker();
    const { h: twin } = leftWalker();
    for (const x of [h, twin]) x.advance(0, (cycle.waitFrames + 2) * FRAME_MS);
    /** Where the pet stands: a mirrored sprite's cell starts elsewhere, its origin doesn't move. */
    const place = () => trunk(h).x + trunk(h).sprite.origin[0];
    const before = place();
    expect(trunk(h).sprite.name).toBe('gnocchi.side.trunk');
    tap(h);
    expect([trunk(h).sprite.name, place()]).toEqual(['gnocchi.trunk', before]);
    h.advance(0, 1499);
    expect([trunk(h).sprite.name, place()]).toEqual(['gnocchi.trunk', before]);
    expect(names(h)).toContain('eyes.open');
    h.advance(0, 1);
    const shown = (x: Harness) => x.controller.scene().map((c) => [c.sprite.name, c.x, c.y]);
    for (let i = 0; i < 200; i++) {
      expect(shown(h), `frame ${i}`).toEqual(shown(twin));
      for (const x of [h, twin]) x.advance(0, FRAME_MS);
    }
  });

  it('three taps: +0.5 Happiness and a heart that rises for 1.5 s; then only the reaction, with no head shake', () => {
    const h = harness(free());
    const saves = h.saves.length;
    tapThrice(h);
    expect(h.controller.state.stats.happiness).toBe(3.5);
    expect(h.saves).toHaveLength(saves + 1);
    const heart = () => h.controller.scene().find((c) => c.sprite.name === 'prop.heart');
    const ys = [0, 1, 2].map(() => {
      const { y } = heart()!;
      h.advance(0, FRAME_MS);
      return y;
    });
    expect(ys[0]).toBeGreaterThan(ys[1]!);
    expect(ys[1]).toBeGreaterThan(ys[2]!);
    expect(heart()).toBeUndefined();
    tapThrice(h);
    expect(names(h)).toContain('eyes.squint');
    expect(heart()).toBeUndefined();
    expect(h.controller.effects.headShakeAt).toBeNull();
    expect(h.controller.state.stats.happiness).toBe(3.5);
  });

  it('gives the heart at the Happiness cap too', () => {
    const h = harness(free({ happiness: 5 }));
    tapThrice(h);
    expect(names(h)).toContain('prop.heart');
  });

  it.each(['awake', 'in bed'])('%s: the heart stays clear of the pet, every type and haircut', (where) => {
    for (const petType of PET_TYPES) {
      for (const hair of HAIR_STYLES) {
        const s = { ...free(), petType, hair };
        const h = harness(where === 'awake' ? s : inBed(s));
        tapThrice(h);
        const cmds = h.controller.scene();
        const heart = cmds.find((c) => c.sprite.name === 'prop.heart')!;
        const pixels = (c: typeof heart) =>
          c.sprite.rows.flatMap((row, y) => [...row].flatMap((p, x) => (p === '.' ? [] : [`${c.x + x},${c.y + y}`])));
        const drawn = new Set(cmds.filter((c) => /^(gnocchi|trait|prop\.zzz)\./.test(c.sprite.name)).flatMap(pixels));
        expect(
          pixels(heart).filter((p) => drawn.has(p)),
          `${petType} ${hair}`,
        ).toEqual([]);
      }
    }
  });

  it('in bed, it sleeps on: 1 px lower, its eyes closed, smiling, with the heart', () => {
    const h = harness(inBed());
    const { y } = trunk(h);
    const around = () => names(h).filter((n) => n.startsWith('prop.sleep') || n.startsWith('prop.zzz'));
    const before = around();
    tapThrice(h);
    expect(trunk(h).y).toBe(y + 1);
    expect(names(h)).toEqual(expect.arrayContaining(['eyes.closed', 'mouth.smile', 'prop.heart']));
    expect(around()).toEqual(before);
    expect(h.controller.state.inBed).toBe(true);
    h.advance(500);
    expect(trunk(h).y).toBe(y);
    expect(names(h)).toContain('mouth.neutral');
  });

  it('ill in bed, it doesn’t smile', () => {
    const s = free();
    debugFallIll(s, s.lastSeenAt, 'energy');
    const h = harness(inBed(s));
    const { y } = trunk(h);
    tapThrice(h);
    expect(trunk(h).y).toBe(y + 1);
    expect(names(h)).toEqual(expect.arrayContaining(['mouth.neutral', 'prop.heart']));
  });

  it.each<[string, (s: GameState) => void]>([
    ['depressed', (s) => setStats(s, { happiness: 1 })],
    ['ill', (s) => debugFallIll(s, s.lastSeenAt, 'hunger')],
    ['sneezing', (s) => debugSneeze(s, s.lastSeenAt)],
    [
      'depressed and sneezing',
      (s) => {
        setStats(s, { happiness: 1 });
        debugSneeze(s, s.lastSeenAt);
      },
    ],
    ['dirty and tired', (s) => setStats(s, { hygiene: 0, energy: 1 })],
  ])('a pet that is %s reacts the same way, at any moment of its pose', (_, make) => {
    const s = free();
    make(s);
    const h = harness(s);
    for (let i = 0; i < 30; i++) {
      tapThrice(h);
      expect(names(h), `frame ${i}`).toContain('eyes.squint');
      expect(names(h), `frame ${i}`).toContain('gnocchi.trunk');
      if (i === 0) expect(names(h)).toContain('prop.heart');
      h.advance(2300, 2300);
    }
  });

  it('beside the pet, a tap does nothing; within 2 px of it, it counts', () => {
    const h = harness(free());
    expect(h.controller.clickScreen(2, 100)).toBe(false);
    expect(h.controller.effects.petTappedAt).toBeNull();
    const t = trunk(h);
    const row = Math.floor(t.sprite.height / 2);
    const left = t.x + t.sprite.rows[row]!.search(/[^.]/);
    expect(h.controller.clickScreen(left - 2, t.y + row)).toBe(true);
  });

  it('taps follow real time, at any speed of the debug clock', () => {
    const h = harness(free());
    tap(h);
    h.advance(60_000, 100);
    tap(h);
    h.advance(60_000, 100);
    tap(h);
    expect(names(h)).toContain('prop.heart');
  });
});

describe('when the pet can’t be petted (4.3)', () => {
  const busy = (id: 'reading' | 'powerNap' | 'boardGames') => () => {
    const s = free();
    if (!startAction(s, s.lastSeenAt, id).ok) throw new Error(id);
    return s;
  };
  it.each<[string, () => GameState]>([
    ['an egg', () => createGame(1, T0)],
    ['dead', deadPet],
    ['leaving', departedPet],
    ['reading', busy('reading')],
    ['napping', busy('powerNap')],
    ['in a minigame', busy('boardGames')],
    ['hatching', newborn],
  ])('%s: a tap anywhere starts nothing', (_, make) => {
    const h = harness(make());
    h.controller.update();
    expect(h.controller.canPet()).toBe(false);
    for (let x = 60; x < 100; x += 4) for (let y = 90; y < 120; y += 4) h.controller.clickScreen(x, y);
    expect(h.controller.effects).toMatchObject({ petTaps: [], petTappedAt: null, heartAt: null, tripHold: null });
  });

  it('once it has hatched, it can', () => {
    const h = harness(newborn());
    h.controller.update();
    h.advance(1000, HATCH_POP_MS);
    h.controller.update();
    expect(h.controller.canPet()).toBe(true);
    expect(tap(h)).toBe(true);
  });

  it('shaking its head: no, and a head shake replaces a reaction and its heart at once', () => {
    const h = harness(free({ hygiene: 0 }));
    tapThrice(h);
    h.controller.command('walk', (s, now) => startAction(s, now, 'walk')); // too dirty: refused
    expect(names(h)).toContain('status.shake.cross');
    expect(names(h)).not.toContain('eyes.squint');
    expect(names(h)).not.toContain('prop.heart');
    expect(h.controller.canPet()).toBe(false);
    expect(tap(h)).toBe(false);
  });

  it('mid-walk, a head shake ends the wait at once: the pet walks on through it, like one never tapped', () => {
    const { h, cycle } = leftWalker(free({ hygiene: 0 }));
    const { h: twin } = leftWalker(free({ hygiene: 0 }));
    for (const x of [h, twin]) x.advance(0, (cycle.waitFrames + 2) * FRAME_MS);
    tap(h);
    h.advance(0, FRAME_MS);
    expect(trunk(h).sprite.name).toBe('gnocchi.trunk'); // waiting
    for (const x of [h, twin]) x.controller.command('walk', (s, now) => startAction(s, now, 'walk'));
    for (let i = 0; i < 20; i++) {
      const [a, b] = [trunk(h), trunk(twin)];
      expect([a.sprite.name, a.x, a.y], `frame ${i}`).toEqual([b.sprite.name, b.x, b.y]);
      for (const x of [h, twin]) x.advance(0, FRAME_MS);
    }
  });

  it('an action that starts replaces the reaction at once, and nothing is left of it after', () => {
    const h = harness(free());
    tapThrice(h);
    h.controller.command('washHands', (s, now) => startAction(s, now, 'washHands'));
    expect(names(h)).not.toContain('prop.heart');
    expect(h.controller.effects).toMatchObject({ petTaps: [], petTappedAt: null, heartAt: null, tripHold: null });
  });
});

describe('the birthday cake and the petting (8.5)', () => {
  /** An adult whose first cake is waiting. */
  const waiting = (happiness = 3) => {
    const s = free({ happiness });
    s.birthdaysCelebrated = 0;
    return s;
  };

  it.each([3, 1])('at Happiness %d, a cake due during the taps waits for 1.5 s after the last one', (happiness) => {
    const s = waiting(happiness);
    s.birthdaysCelebrated = 1;
    const h = harness(s);
    h.controller.update();
    tap(h);
    s.birthdaysCelebrated = 0; // the cake is due now
    for (let i = 0; i < 6; i++) {
      h.advance(700);
      h.controller.update();
      expect(h.controller.birthdayPlaying()).toBe(false);
      tap(h);
    }
    h.advance(0, 1499);
    h.controller.update();
    expect(h.controller.birthdayPlaying()).toBe(false);
    h.advance(0, 1);
    h.controller.update();
    expect(h.controller.birthdayPlaying()).toBe(true);
    expect(names(h)).toContain('prop.birthday.cake');
    expect(names(h)).not.toContain('prop.heart');
    expect(h.controller.canPet()).toBe(false);
    expect(h.controller.clickScreen(80, 105)).toBe(false);
  });

  it('a pet held mid-walk still comes back to the middle first', () => {
    const { h, cycle } = leftWalker(waiting(3));
    // Already playing when it starts in the middle: begin again with the cake due mid-walk.
    h.controller.state.birthdaysCelebrated = 1;
    h.controller.update();
    h.controller.scene();
    const start = h.controller.effects.idleClock!;
    const c = tripCycle(start, 0);
    h.advance(0, (c.waitFrames + 1) * FRAME_MS);
    tap(h);
    h.controller.state.birthdaysCelebrated = 0;
    h.advance(0, 1500);
    h.controller.update();
    expect(h.controller.birthdayPlaying()).toBe(false);
    h.advance(0, (2 * c.steps + c.stayFrames) * FRAME_MS);
    h.controller.update();
    expect(h.controller.birthdayPlaying()).toBe(true);
    expect(cycle.side).toBe('left');
  });
});

describe('leaving and coming back', () => {
  it('a sneezing pet held in its trip starts its trips over, with nothing left of the hold', () => {
    const s = free();
    s.sneezing = { strikesAt: s.lastSeenAt + 5 * HOUR_MS, seen: true };
    const h = harness(s);
    h.controller.scene();
    h.advance(0, 3000);
    tap(h);
    h.controller.setAway(true);
    h.advance(60_000);
    h.controller.setAway(false);
    h.controller.scene();
    expect(h.controller.effects.idleClock).toBe(h.real.t);
    expect(h.controller.effects.tripHold).toBeNull();
  });
});

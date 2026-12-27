import { describe, expect, it } from 'vitest';
import {
  EGG_DURATION_MS,
  HATCH_ANIMATION_WINDOW_MS,
  HOUR_MS,
  MINUTE_MS,
  actionDurationMs,
  advanceTo,
  birthdayPending,
  createGame,
  debugFallIll,
  debugSneeze,
  startAction,
} from '../../src/sim';
import {
  AUTOSAVE_MS,
  BIRTHDAY_MS,
  DEPARTURE_MS,
  GHOST_RISE_MS,
  GOODBYE_BLOCK_MS,
  HATCH_POP_MS,
  RPS,
  MINIGAME_IDLE_CANCEL_MS,
  RPS_LAYOUT,
  STAGE_LAYOUT,
  STAGE_TIMES,
  SUSPEND_GAP_MS,
} from '../../src/ui/constants';
import { FRAME_MS, PET_SCREEN_ORIGIN } from '../../src/render/constants';
import { cycleLength, tripCycle } from '../../src/render/sprites/idleTrip';
import { T0, adult, begin, pet, rigNextRoll, rigNextRolls, setStats } from '../helpers';
import type { BoardGame, GameState, SimEvent } from '../../src/sim';
import type { ControllerNotice } from '../../src/ui/controller';
import { startGame } from '../../src/ui/minigame/games';
import { SIGNS, dealRps } from '../../src/ui/minigame/rockPaperScissors';
import type { Sign } from '../../src/ui/minigame/rockPaperScissors';
import { stageLayout } from '../../src/ui/minigame/stage';
import { MAIN } from '../../src/ui/nav';
import { deadPet, departedPet, harness } from './helpers';

describe('lifecycle hooks (8.1–8.3)', () => {
  it('hatching: the pop plays for 1 s, then ackHatchAnimation', () => {
    const h = harness(createGame(1, T0));
    h.controller.update();
    expect(h.controller.view().buttons).toEqual({ chart: false, primary: null });
    h.advance(EGG_DURATION_MS, 0);
    h.controller.update();
    expect(h.controller.state.phase).toBe('alive');
    expect(h.controller.effects.popStartedAt).toBe(h.real.t);
    h.advance(100, HATCH_POP_MS - 1);
    h.controller.update();
    expect(h.controller.state.hatchAnimationPending).toBe(true);
    h.advance(100, 1);
    h.controller.update();
    expect(h.controller.state.hatchAnimationPending).toBe(false);
    expect(h.controller.effects.popStartedAt).toBeNull();
    expect(h.saves.at(-1)!.hatchAnimationPending).toBe(false);
  });

  it('returning within 10 min of the birth plays it; later, it is skipped', () => {
    const soon = harness(createGame(1, T0));
    soon.advance(EGG_DURATION_MS + HATCH_ANIMATION_WINDOW_MS - 1000);
    soon.controller.update();
    expect(soon.controller.effects.popStartedAt).not.toBeNull();

    const late = harness(createGame(1, T0));
    late.advance(EGG_DURATION_MS + HATCH_ANIMATION_WINDOW_MS + 1000);
    late.controller.update();
    expect(late.controller.effects.popStartedAt).toBeNull();
    expect(late.controller.state.hatchAnimationPending).toBe(false);
  });

  it('natural death: the farewell plays (17.5 s), then finishDeparture starts the next egg', () => {
    const h = harness(departedPet());
    const generation = h.controller.state.generation;
    h.controller.update();
    expect(h.controller.effects.departureStartedAt).toBe(h.real.t);
    h.advance(1000, DEPARTURE_MS - 1);
    h.controller.update();
    expect(h.controller.state.phase).toBe('departed');
    h.advance(1000, 1);
    h.controller.update();
    expect(h.controller.state.phase).toBe('egg');
    expect(h.controller.state.generation).toBe(generation + 1);
    expect(h.saves.at(-1)!.phase).toBe('egg');
  });

  describe('the player away: the hatching and the farewell wait for them (8.1, 8.2)', () => {
    /** Updates while away, every 30 s for `ms`: the debug panel's Leave button (a hidden page has none). */
    const hiddenTicks = (h: ReturnType<typeof harness>, ms: number) => {
      for (let t = 0; t < ms; t += AUTOSAVE_MS) {
        h.advance(AUTOSAVE_MS);
        h.controller.update();
      }
    };

    it('a pet that left while the page was hidden: the farewell waits, then plays in full on return', () => {
      const h = harness(departedPet());
      h.controller.setAway(true);
      hiddenTicks(h, 2 * HOUR_MS);
      expect(h.controller.state.phase).toBe('departed');
      expect(h.controller.effects.departureStartedAt).toBeNull();
      h.controller.setAway(false);
      h.controller.update();
      expect(h.controller.effects.departureStartedAt).toBe(h.real.t);
      h.advance(1000, DEPARTURE_MS - 1);
      h.controller.update();
      expect(h.controller.state.phase).toBe('departed');
      h.advance(1000, 1);
      h.controller.update();
      expect(h.controller.state.phase).toBe('egg');
    });

    it('leaving during the farewell: it starts over on return', () => {
      const h = harness(departedPet());
      h.controller.update();
      h.advance(1000, DEPARTURE_MS - 1000);
      h.controller.update();
      h.controller.setAway(true);
      hiddenTicks(h, 5 * MINUTE_MS);
      expect(h.controller.state.phase).toBe('departed');
      h.controller.setAway(false);
      h.controller.update();
      expect(h.controller.effects.departureStartedAt).toBe(h.real.t);
      expect(h.controller.state.phase).toBe('departed');
    });

    it('an egg that hatched while the page was hidden: the hatching plays on a return within 10 min', () => {
      const h = harness(createGame(1, T0));
      h.controller.setAway(true);
      hiddenTicks(h, EGG_DURATION_MS + 5 * MINUTE_MS);
      expect(h.controller.state).toMatchObject({ phase: 'alive', hatchAnimationPending: true });
      expect(h.controller.effects.popStartedAt).toBeNull();
      h.controller.setAway(false);
      h.controller.update();
      expect(h.controller.effects.popStartedAt).toBe(h.real.t);
      h.advance(1000, HATCH_POP_MS);
      h.controller.update();
      expect(h.controller.state.hatchAnimationPending).toBe(false);
    });

    const hatched = () => {
      const s = createGame(1, T0);
      advanceTo(s, T0 + EGG_DURATION_MS);
      return s;
    };
    const withCake = () => {
      const s = pet('regular', { age: 25, energy: 5 });
      s.birthdaysCelebrated = 0;
      s.hatchAnimationPending = false;
      return s;
    };
    it.each([
      { name: 'the hatching', state: hatched, clock: 'popStartedAt', ms: HATCH_POP_MS },
      { name: 'the farewell', state: departedPet, clock: 'departureStartedAt', ms: DEPARTURE_MS },
      { name: 'the birthday cake', state: withCake, clock: 'birthdayStartedAt', ms: BIRTHDAY_MS },
    ] as const)(
      '$name, cut short by hiding the page (no update until the return): not counted as played, starts over',
      (c) => {
        const h = harness(c.state());
        const commands: string[] = [];
        h.controller.subscribe((n) => n.command && commands.push(n.command.label));
        h.controller.update();
        expect(h.controller.effects[c.clock]).toBe(h.real.t);
        h.advance(c.ms / 2);
        h.controller.update();
        h.controller.setAway(true);
        h.advance(MINUTE_MS);
        h.controller.setAway(false);
        h.controller.update();
        expect(commands).toEqual(['Player left', 'Player returned']);
        // At once, or for the cake, when the pet is back in the middle from its idle trip (8.5).
        expect([h.real.t, null]).toContain(h.controller.effects[c.clock]);
      },
    );

    it('the computer sleeping during the farewell: it starts over after the pause', () => {
      const h = harness(departedPet());
      h.controller.update();
      h.advance(1000, 5000);
      h.controller.update();
      h.suspend(HOUR_MS);
      h.real.t += HOUR_MS; // performance.now() may run on while the computer sleeps
      h.controller.update();
      expect(h.controller.state.phase).toBe('departed');
      expect(h.controller.effects.departureStartedAt).toBe(h.real.t);
    });
  });

  /** A harness on a new egg, with a point on the bag. */
  const eggHarness = () => {
    const h = harness(createGame(1, T0));
    const egg = h.controller.scene().find((c) => c.sprite.name === 'egg')!;
    return { h, x: egg.x + Math.floor(egg.sprite.rows[0]!.length / 2), y: egg.y + egg.sprite.rows.length - 5 };
  };

  it('the egg: 3 taps on the bag within 1.5 s hatch it at once, and the hatching animation plays', () => {
    const { h, x, y } = eggHarness();
    h.advance(5000);
    expect(h.controller.isEggAt(x, y)).toBe(true);
    expect(h.controller.clickScreen(x, y)).toBe(true);
    h.advance(600);
    expect(h.controller.clickScreen(x, y)).toBe(true);
    h.advance(899);
    expect(h.controller.state.phase).toBe('egg');
    expect(h.controller.clickScreen(x, y)).toBe(true);
    expect(h.controller.state.phase).toBe('alive');
    expect(h.controller.state.bornAt).toBe(h.clock.t);
    expect(h.saves.at(-1)!.phase).toBe('alive');
    h.controller.update();
    expect(h.controller.effects.popStartedAt).toBe(h.real.t);
    expect(h.controller.effects.eggTaps).toEqual([]);
    expect(h.controller.isEggAt(x, y)).toBe(false);
    h.advance(1000, HATCH_POP_MS);
    h.controller.update();
    expect(h.controller.state.hatchAnimationPending).toBe(false);
  });

  it('the egg: slow taps never add up; a 3rd tap 1.5 s after the 1st is too late', () => {
    const { h, x, y } = eggHarness();
    for (let i = 0; i < 4; i++) {
      h.controller.clickScreen(x, y);
      h.advance(750);
    }
    expect(h.controller.state.phase).toBe('egg');
    h.advance(1500); // the earlier taps no longer count
    h.controller.clickScreen(x, y); // 1st
    h.advance(100);
    h.controller.clickScreen(x, y); // 2nd
    h.advance(1400);
    h.controller.clickScreen(x, y); // exactly 1.5 s after the 1st: it only pairs with the 2nd
    expect(h.controller.state.phase).toBe('egg');
    h.advance(50);
    h.controller.clickScreen(x, y); // the 2nd, the 3rd and this one: 1.45 s from the 2nd
    expect(h.controller.state.phase).toBe('alive');
  });

  it('the egg: taps beside the bag do nothing', () => {
    const { h } = eggHarness();
    for (let i = 0; i < 5; i++) expect(h.controller.clickScreen(2, 2)).toBe(false);
    expect(h.controller.effects.eggTaps).toEqual([]);
    expect(h.controller.state.phase).toBe('egg');
  });

  it('the egg: the taps are real time (a debug clock speed does not matter), and a new egg starts at none', () => {
    const { h, x, y } = eggHarness();
    h.controller.clickScreen(x, y);
    h.advance(10_000, 100); // game time races ahead, 100 real ms pass
    h.controller.clickScreen(x, y);
    expect(h.controller.effects.eggTaps).toHaveLength(2);
    h.controller.update();
    h.advance(EGG_DURATION_MS, 100);
    h.controller.update(); // hatched on its own
    expect(h.controller.state.phase).toBe('alive');
    expect(h.controller.effects.eggTaps).toEqual([]);
  });

  it('health death: clicking the ghost makes it rise (3 s), then sends it to heaven; clicking elsewhere does nothing', () => {
    const h = harness(deadPet());
    h.controller.update();
    const ghost = h.controller.scene().find((c) => c.sprite.name === 'ghost')!;
    expect(h.controller.clickScreen(2, 2)).toBe(false);
    expect(h.controller.effects.ghostRiseAt).toBeNull();
    expect(h.controller.isGhostAt(ghost.x + 8, ghost.y + 9)).toBe(true);
    expect(h.controller.clickScreen(ghost.x + 8, ghost.y + 9)).toBe(true);
    const clickedAt = h.real.t;
    expect(h.controller.effects.ghostRiseAt).toBe(clickedAt);
    // Rising: it can't be clicked again, and the game waits for it.
    expect(h.controller.isGhostAt(ghost.x + 8, ghost.y + 9)).toBe(false);
    expect(h.controller.clickScreen(ghost.x + 8, ghost.y + 9)).toBe(false);
    h.advance(1000, GHOST_RISE_MS - 1);
    h.controller.update();
    expect(h.controller.state.phase).toBe('dead');
    expect(h.controller.effects.ghostRiseAt).toBe(clickedAt);
    h.advance(1000, 1);
    h.controller.update();
    expect(h.controller.state.phase).toBe('egg');
    expect(h.controller.effects.ghostRiseAt).toBeNull();
    expect(h.saves.at(-1)!.phase).toBe('egg');
    expect(h.controller.isGhostAt(ghost.x + 8, ghost.y + 9)).toBe(false);
  });

  describe('Say goodbye, the button under a grave (8.3, 9.1)', () => {
    const goodbye = (h: ReturnType<typeof harness>) => h.controller.press({ kind: 'goodbye' });
    const button = (h: ReturnType<typeof harness>) => h.controller.view().buttons.primary;
    const onGrave = () => {
      const h = harness(deadPet());
      h.controller.update();
      return h;
    };

    it('starts the rise that a tap on the ghost starts, once, then the egg comes', () => {
      const h = onGrave();
      expect(button(h)).toEqual({ kind: 'goodbye', enabled: true });
      goodbye(h);
      const pressedAt = h.real.t;
      expect(h.controller.effects.ghostRiseAt).toBe(pressedAt);
      expect(button(h)).toEqual({ kind: 'goodbye', enabled: false });
      h.advance(1000);
      goodbye(h);
      expect(h.controller.effects.ghostRiseAt).toBe(pressedAt);
      h.advance(GHOST_RISE_MS - 1001);
      h.controller.update();
      expect(h.controller.state.phase).toBe('dead');
      h.advance(1);
      h.controller.update();
      expect(h.controller.state.phase).toBe('egg');
      expect(button(h)).toBeNull();
    });

    it('a tap on the ghost greys it out too', () => {
      const h = onGrave();
      const ghost = h.controller.scene().find((c) => c.sprite.name === 'ghost')!;
      h.controller.clickScreen(ghost.x + 8, ghost.y + 9);
      expect(button(h)).toEqual({ kind: 'goodbye', enabled: false });
    });

    it('does nothing for 0.5 s after the death: the tap was meant for Actions or Cancel', () => {
      const s = pet();
      setStats(s, { health: 0 });
      const h = harness(s);
      h.advance(MINUTE_MS);
      h.controller.update();
      expect(h.controller.state.phase).toBe('dead');
      h.advance(GOODBYE_BLOCK_MS - 1);
      goodbye(h);
      expect(h.controller.effects.ghostRiseAt).toBeNull();
      h.advance(1);
      goodbye(h);
      expect(h.controller.effects.ghostRiseAt).toBe(h.real.t);
    });

    it('with the stats open, they stay until the egg, then close', () => {
      const h = onGrave();
      h.controller.press({ kind: 'chart' });
      goodbye(h);
      h.controller.update();
      expect(h.controller.view().panel?.kind).toBe('stats');
      h.advance(GHOST_RISE_MS);
      h.controller.update();
      expect(h.controller.view().panel).toBeNull();
    });

    it('does nothing for a living or a departed pet', () => {
      for (const s of [pet(), departedPet()]) {
        const h = harness(s);
        goodbye(h);
        expect(h.controller.effects.ghostRiseAt).toBeNull();
      }
    });
  });

  it('dead or departed: the chart still opens the frozen stats, the menu does not open', () => {
    for (const s of [deadPet(), departedPet()]) {
      const h = harness(s);
      h.controller.press({ kind: 'actions' });
      expect(h.controller.nav).toEqual({ screen: 'main' });
      h.controller.press({ kind: 'chart' });
      expect(h.controller.view().panel?.kind).toBe('stats');
    }
  });
});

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

  describe('the player leaving and returning (4.5)', () => {
    it('tells the sim and saves, once per change', () => {
      const h = harness(pet());
      const n = h.saves.length;
      h.controller.setAway(true);
      expect(h.controller.state.away).toBe(true);
      expect(h.saves).toHaveLength(n + 1);
      expect(h.saves.at(-1)!.away).toBe(true);
      h.controller.setAway(true); // already away: nothing to do
      expect(h.saves).toHaveLength(n + 1);
      h.controller.setAway(false);
      expect(h.saves.at(-1)!.away).toBe(false);
    });

    it('returning catches up as away first, then marks the player present', () => {
      const s = pet('regular', { health: 3, energy: 1 });
      s.away = true; // a save from a closed page
      const h = harness(s);
      const notices: ControllerNotice[] = [];
      h.controller.subscribe((n) => notices.push(n));
      h.advance(2 * HOUR_MS);
      h.controller.setAway(false);
      const events = notices.flatMap((n) => n.events);
      // Energy 0.5 at minute 90: in bed on its own, no collapse.
      expect(events).toContainEqual({ type: 'fellAsleep', at: s.bornAt! + 90 * MINUTE_MS, cause: 'away' });
      expect(h.controller.state).toMatchObject({ away: false, inBed: true, stats: { health: 3 } });
      expect(notices.at(-1)!.command!.label).toBe('Player returned');
    });

    /** A pet at Energy 1 whose save still says present (the browser crashed), opened 10 h later. */
    function crashedSave(away = false) {
      const s = pet('regular', { health: 3, energy: 1 });
      s.away = away;
      const h = harness(s);
      const notices: ControllerNotice[] = [];
      h.controller.subscribe((n) => notices.push(n));
      h.advance(10 * HOUR_MS);
      const labels = () => notices.flatMap((n) => (n.command ? [n.command.label] : []));
      return { h, notices, labels, bornAt: s.bornAt! };
    }

    it('a save left present counts as away from its last moment (3.1)', () => {
      const { h, notices, labels, bornAt } = crashedSave();
      h.controller.open(true);
      const events = notices.flatMap((n) => n.events);
      // Away from the start: in bed on its own at minute 90 instead of collapsing at 180.
      expect(events).toContainEqual({ type: 'fellAsleep', at: bornAt + 90 * MINUTE_MS, cause: 'away' });
      expect(events.some((e) => e.type === 'collapsed')).toBe(false);
      expect(labels()).toEqual(['Player left (page closed)', 'Player returned']);
      // The same as a save that said away: 10 h of decay cost 0.5 Health, a collapse would cost more.
      const away = crashedSave(true);
      away.h.controller.open(true);
      expect(h.controller.state).toEqual(away.h.controller.state);
      expect(h.controller.state).toMatchObject({ away: false, stats: { health: 2.5 } });
    });

    it('a save left present, opened in a background tab, stays away', () => {
      const { h, labels } = crashedSave();
      h.controller.open(false);
      expect(labels()).toEqual(['Player left (page closed)']);
      expect(h.controller.state.away).toBe(true);
    });

    it('a save already away only returns', () => {
      const { h, labels } = crashedSave(true);
      h.controller.open(true);
      expect(labels()).toEqual(['Player returned']);
    });

    it('a fresh game opens with no command', () => {
      const h = harness(createGame(1, T0));
      const notices: ControllerNotice[] = [];
      h.controller.subscribe((n) => notices.push(n));
      h.controller.open(true);
      expect(notices.some((n) => n.command)).toBe(false);
    });

    it('a device clock behind the save sends no "left"', () => {
      const { h, labels } = crashedSave();
      h.clock.t = h.controller.state.lastSeenAt - HOUR_MS;
      h.controller.open(true);
      expect(labels()).not.toContain('Player left (page closed)');
    });
  });

  describe('the computer sleeping with the page visible (3.1)', () => {
    /** A visible pet at Energy 1: present, it would collapse at minute 180. */
    function tiredPet() {
      const h = harness(pet('regular', { health: 3, energy: 1 }));
      const notices: ControllerNotice[] = [];
      h.controller.subscribe((n) => notices.push(n));
      h.controller.update();
      return { h, notices, bornAt: h.controller.state.bornAt! };
    }

    it('a gap over 5 min counts as away: the pet goes to bed instead of collapsing', () => {
      const { h, notices, bornAt } = tiredPet();
      h.suspend(8 * HOUR_MS);
      h.controller.update();
      const events = notices.flatMap((n) => n.events);
      expect(events).toContainEqual({ type: 'fellAsleep', at: bornAt + 90 * MINUTE_MS, cause: 'away' });
      expect(events.some((e) => e.type === 'collapsed')).toBe(false);
      expect(notices.flatMap((n) => (n.command ? [n.command.label] : []))).toEqual([
        'Player left (long pause)',
        'Player returned',
      ]);
      expect(h.controller.state).toMatchObject({ away: false, stats: { health: 3 } });
      expect(h.saves.at(-1)!.away).toBe(false);
    });

    it('a gap of 5 min or less changes nothing', () => {
      const { h, notices } = tiredPet();
      h.suspend(SUSPEND_GAP_MS);
      h.controller.update();
      expect(notices.some((n) => n.command)).toBe(false);
    });

    it('the game clock alone (the debug speed or skip) is not a pause: the pet collapses', () => {
      const { h, notices, bornAt } = tiredPet();
      h.advance(8 * HOUR_MS, 0);
      h.controller.update();
      expect(notices.some((n) => n.command)).toBe(false);
      expect(notices.flatMap((n) => n.events)).toContainEqual({ type: 'collapsed', at: bornAt + 180 * MINUTE_MS });
    });

    it('a hidden page is already away, and coming back from it is a single return', () => {
      const { h, notices } = tiredPet();
      h.controller.setAway(true);
      h.suspend(8 * HOUR_MS);
      h.controller.update(); // the hidden tab's autosave, much later
      h.suspend(8 * HOUR_MS);
      h.controller.setAway(false); // visible again
      h.controller.update();
      expect(notices.flatMap((n) => (n.command ? [n.command.label] : []))).toEqual(['Player left', 'Player returned']);
    });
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
    expect(h.controller.view().buttons.primary).toEqual({ kind: 'cancel', question: null });
    expect(h.controller.view().busy).toEqual({ label: 'Bath', icon: 'icon.item.bath' });
    expect(h.controller.effects.headShakeAt).toBeNull();
  });

  it('a refusal plays the head shake and leaves the menu open, with no other effect', () => {
    // Depressed, so it idles in place (no side trip, 7.1): only the shake moves it.
    const h = harness(pet('regular', { hunger: 5, happiness: 1.5 }));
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
    expect(nap.controller.press({ kind: 'cancel' })).toMatchObject({
      ok: false,
      reason: 'energy-too-low',
      headShake: true,
    });
    expect(nap.controller.effects.headShakeAt).not.toBeNull();
  });

  it('the pie empties with game time, so the debug speed speeds it up', () => {
    const h = harness(pet('regular', { energy: 2 }));
    h.controller.press({ kind: 'item', id: 'powerNap' });
    const pie = () => h.controller.scene().find((c) => c.sprite.name.startsWith('ui.pie.'))?.sprite.name;
    expect(pie()).toBe('ui.pie.60');
    h.advance(5 * MINUTE_MS, (5 * MINUTE_MS) / 60); // 60×: 5 game minutes in 5 real seconds
    expect(pie()).toBe('ui.pie.40');
  });

  it('action poses play on real time, so the debug speed doesn’t speed them up (9.5)', () => {
    const h = harness(pet('regular', { energy: 4 }));
    h.controller.press({ kind: 'item', id: 'walk' });
    const frame = () => {
      h.controller.scene();
      const { actionClock } = h.controller.effects;
      return Math.floor((h.real.t - actionClock!.realStartedAt) / 500);
    };
    expect(frame()).toBe(0); // the walk starts on its first frame
    const started = h.controller.effects.actionClock;
    h.advance(MINUTE_MS, 1000); // 60×: 1 game minute in 1 real second
    h.controller.update();
    expect(frame()).toBe(2); // 2 frames of 500 ms, not 120
    expect(h.controller.effects.actionClock).toBe(started);
    h.advance(10 * MINUTE_MS, 10_000); // the walk is over
    h.controller.update();
    h.controller.scene();
    expect(h.controller.effects.actionClock).toBeNull();
  });

  it('the idle trip starts in the middle whenever its pose begins: at first, and again after an action (7.1, 9.5)', () => {
    const h = harness(pet('regular', { energy: 4, happiness: 3 }));
    h.controller.scene();
    const first = h.controller.effects.idleClock;
    expect(first).toBe(h.real.t);
    h.advance(MINUTE_MS, 30_000);
    h.controller.update();
    h.controller.scene();
    expect(h.controller.effects.idleClock).toBe(first); // kept while it plays
    h.controller.press({ kind: 'item', id: 'walk' });
    expect(h.controller.effects.idleClock).toBeNull();
    h.advance(20 * MINUTE_MS, 20_000); // the walk is over
    h.controller.update();
    const trunk = h.controller.scene().find((c) => c.sprite.name === 'gnocchi.trunk')!;
    expect(h.controller.effects.idleClock).toBe(h.real.t);
    expect(trunk.x).toBe(PET_SCREEN_ORIGIN[0] - 16); // back in the middle, front view
  });

  /** A pet that sneezes for the next two hours (4.10). */
  const sneezing = (values: Parameters<typeof pet>[1] = { happiness: 3 }) => {
    const s = pet('regular', { age: 30, ...values });
    s.sneezing = { strikesAt: s.lastSeenAt + 120 * MINUTE_MS, seen: true };
    return s;
  };
  const sneezes = (h: ReturnType<typeof harness>) =>
    h.controller.scene().some((c) => c.sprite.name === 'prop.sneeze.drops');

  it('a sneezing pet on its trips starts again from the middle when the player returns, first sneeze within 2 s (4.10, 7.1)', () => {
    const h = harness(sneezing());
    h.controller.scene();
    const start = h.real.t;
    expect(h.controller.effects.idleClock).toBe(start);
    /** How long until the next sneeze, in real ms. */
    const next = () => {
      const from = h.real.t;
      while (!sneezes(h)) {
        h.advance(0, 100);
        if (h.real.t - from > 11_000) throw new Error('no sneeze');
      }
      return h.real.t - from;
    };
    expect(next()).toBeLessThanOrEqual(2000);
    h.advance(0, 1000);
    expect(next()).toBeGreaterThan(1500); // the next stop
    h.advance(0, 1000);
    h.controller.setAway(true);
    h.advance(5 * MINUTE_MS, 3000);
    h.controller.setAway(false);
    expect(h.controller.effects.idleClock).toBe(h.real.t);
    expect(next()).toBeLessThanOrEqual(2000);
    // After an action too.
    h.controller.press({ kind: 'item', id: 'walk' });
    expect(h.controller.effects.idleClock).toBeNull();
    h.advance(20 * MINUTE_MS, 20_000);
    h.controller.update();
    expect(next()).toBeLessThanOrEqual(2000);
    // And after the computer slept.
    h.advance(0, 1000);
    h.suspend(SUSPEND_GAP_MS + 1000);
    h.controller.update();
    expect(next()).toBeLessThanOrEqual(2000);
  });

  it('depressed, it stays put and sneezes on its own clock, which the player’s return starts again', () => {
    const h = harness(sneezing({ happiness: 1 }));
    h.controller.scene();
    expect([h.controller.effects.sneezeClock, h.controller.effects.idleClock]).toEqual([h.real.t, null]);
    h.advance(0, 5000);
    h.controller.setAway(true);
    h.advance(MINUTE_MS, 1000);
    h.controller.setAway(false);
    expect(h.controller.effects.sneezeClock).toBe(h.real.t);
    h.controller.state.sneezing = null;
    h.controller.scene();
    expect(h.controller.effects.sneezeClock).toBeNull();
  });

  it('a healthy pet keeps its trip when the player returns', () => {
    const h = harness(pet('regular', { energy: 4, happiness: 3 }));
    h.controller.scene();
    const start = h.real.t;
    h.advance(0, 5000);
    h.controller.setAway(true);
    h.advance(MINUTE_MS, 1000);
    h.controller.setAway(false);
    h.controller.scene();
    expect(h.controller.effects.idleClock).toBe(start);
  });

  it('a depressed pet stays put: plain idle, no idle clock', () => {
    const h = harness(pet('regular', { happiness: 1.5 }));
    h.controller.scene();
    expect(h.controller.effects.idleClock).toBeNull();
  });

  it('a pose found already running (a reload) resumes where the action is in game time', () => {
    const s = pet('regular', { energy: 4, money: 10 });
    const h0 = harness(s);
    h0.controller.press({ kind: 'item', id: 'reading' });
    const h = harness(structuredClone(h0.controller.state));
    h.advance(2 * MINUTE_MS, 0);
    h.controller.update();
    h.controller.scene();
    expect(h.real.t - h.controller.effects.actionClock!.realStartedAt).toBe(2 * MINUTE_MS);
  });

  it('every command saves', () => {
    const h = harness(pet());
    const n = h.saves.length;
    h.controller.press({ kind: 'item', id: 'ketchup' });
    expect(h.saves.length).toBe(n + 1);
  });
});

describe('the new haircut (5.9)', () => {
  const stars = (h: ReturnType<typeof harness>) =>
    h.controller.scene().some((c) => c.sprite.name.startsWith('prop.barber.sparkles'));

  it('sparkles for 1 s of real time when the barber is done', () => {
    const s = adult('regular', { money: 20 });
    s.hatchAnimationPending = false;
    const h = harness(s);
    const before = h.controller.state.hair;
    h.controller.command('Barber', (s, now) => startAction(s, now, 'barber'));
    expect(stars(h)).toBe(false);
    h.advance(10 * MINUTE_MS, 5000);
    h.controller.update();
    expect(h.controller.state.hair).not.toBe(before);
    expect(h.controller.effects.backHome).toEqual({ look: 'stars', at: h.real.t });
    expect(stars(h)).toBe(true);
    h.advance(0, 999);
    expect(stars(h)).toBe(true);
    h.advance(0, 1);
    expect(stars(h)).toBe(false);
  });

  it('no sparkle for a cancelled cut or another action', () => {
    const h = harness(adult('regular', { money: 20, happiness: 3 }));
    h.controller.command('Barber', (s, now) => startAction(s, now, 'barber'));
    h.advance(5 * MINUTE_MS, 5000);
    h.controller.press({ kind: 'cancel' });
    h.controller.command('Cinema', (s, now) => startAction(s, now, 'cinema'));
    h.advance(10 * MINUTE_MS, 5000);
    h.controller.update();
    expect(h.controller.state.action).toBeNull();
    expect(h.controller.effects.backHome).toBeNull();
  });
});

describe('the cure (4.10, 5.7)', () => {
  /** A free adult with money, ill on Hunger, or sneezing, or healthy. */
  const patient = (how: 'ill' | 'sneezing' | 'healthy') => {
    const s = adult('regular', { money: 50, health: 4, hunger: 5, hygiene: 5, energy: 5, happiness: 5 });
    s.hatchAnimationPending = false;
    if (how === 'ill') debugFallIll(s, s.lastSeenAt, 'hunger');
    if (how === 'sneezing') debugSneeze(s, s.lastSeenAt);
    return harness(s);
  };
  /** Starts the visit and plays it to its end. */
  const visit = (h: ReturnType<typeof harness>, id: 'doctor' | 'hospital' | 'vitamins') => {
    h.controller.command(id, (s, now) => startAction(s, now, id));
    h.advance(actionDurationMs(h.controller.state, id, h.controller.state.lastTickAt) + MINUTE_MS, 5000);
    h.controller.update();
  };
  const around = (h: ReturnType<typeof harness>) =>
    h.controller
      .scene()
      .map((c) => c.sprite.name)
      .filter((n) => n.startsWith('prop.barber.sparkles') || n.startsWith('prop.healing.crosses'));

  it('healed by the doctor or the hospital: small green crosses for 2 s', () => {
    for (const id of ['doctor', 'hospital'] as const) {
      const h = patient('ill');
      visit(h, id);
      expect(h.controller.state.ill, id).toBeNull();
      expect(h.controller.effects.backHome, id).toEqual({ look: 'crosses', at: h.real.t });
      const seen: string[] = [];
      for (let i = 0; i < 4; i++) {
        seen.push(...around(h));
        h.advance(0, 500);
      }
      expect(seen, id).toEqual([1, 2, 1, 2].map((n) => `prop.healing.crosses.${n}`));
      expect(around(h), id).toEqual([]);
    }
  });

  it('the sneezing stopped by the doctor or the vitamins: the barber’s stars', () => {
    for (const id of ['doctor', 'vitamins'] as const) {
      const h = patient('sneezing');
      visit(h, id);
      expect(h.controller.state.sneezing, id).toBeNull();
      expect(h.controller.effects.backHome, id).toEqual({ look: 'stars', at: h.real.t });
    }
  });

  it('nothing for a healthy patient, nor after a cancelled visit', () => {
    for (const id of ['doctor', 'vitamins'] as const) {
      const h = patient('healthy');
      visit(h, id);
      expect(h.controller.effects.backHome, id).toBeNull();
    }
    const h = patient('ill');
    h.controller.command('Doctor', (s, now) => startAction(s, now, 'doctor'));
    h.advance(5 * MINUTE_MS, 5000);
    h.controller.press({ kind: 'cancel' });
    h.advance(HOUR_MS, 5000);
    h.controller.update();
    expect(h.controller.state.ill).not.toBeNull();
    expect(h.controller.effects.backHome).toBeNull();
  });
});

describe('the stream’s result back home (5.8)', () => {
  /** A free adult at Fame 2, its Art 5: climb 9% to 32%, viral below 9%, bad buzz 32% to 42%. */
  const streamer = () => {
    const s = adult('regular', {
      money: 20,
      health: 5,
      hunger: 4,
      hygiene: 4,
      energy: 4,
      happiness: 4,
      art: 5,
      fame: 2,
    });
    s.hatchAnimationPending = false;
    return harness(s);
  };
  /** Plays `id` to its end, the completion's rolls rigged. */
  const play = (h: ReturnType<typeof harness>, id: 'influencer' | 'busking', rolls: number[]) => {
    h.controller.command(id, (s, now) => startAction(s, now, id));
    const end = h.controller.state.action!.endsAt;
    h.advance(end - 1 - h.clock.t, 5000);
    h.controller.update();
    rigNextRolls(h.controller.state, rolls);
    h.advance(MINUTE_MS, 1);
    h.controller.update();
  };
  const around = (h: ReturnType<typeof harness>) =>
    h.controller
      .scene()
      .map((c) => c.sprite.name)
      .filter((n) => n.startsWith('fx.fame.'));

  it('a stream shows its result for 2 s: climb, viral, bad buzz; nothing shows nothing', () => {
    for (const [look, roll] of [
      ['viral', 0.05],
      ['climb', 0.2],
      ['badBuzz', 0.35],
    ] as const) {
      const h = streamer();
      play(h, 'influencer', [roll]);
      expect(h.controller.state.action, look).toBeNull();
      expect(h.controller.effects.backHome, look).toEqual({ look, at: h.real.t });
      const seen: string[] = [];
      for (let i = 0; i < 4; i++) {
        seen.push(...around(h));
        h.advance(0, 500);
      }
      expect(seen, look).toEqual([1, 2, 1, 2].map((n) => `fx.fame.${look}.${n}`));
      expect(around(h), look).toEqual([]);
    }
    const h = streamer();
    play(h, 'influencer', [0.99]);
    expect(h.controller.effects.backHome).toBeNull();
  });

  it('a busk that raises fame shows the climb', () => {
    const h = streamer();
    play(h, 'busking', [0.5, 0.01]);
    expect(h.controller.effects.backHome).toEqual({ look: 'climb', at: h.real.t });
    const miss = streamer();
    play(miss, 'busking', [0.5, 0.99]);
    expect(miss.controller.effects.backHome).toBeNull();
  });

  it('a stream finished while the page was hidden shows on return, like the cure', () => {
    const away = (h: ReturnType<typeof harness>, id: 'influencer' | 'doctor') => {
      h.controller.command(id, (s, now) => startAction(s, now, id));
      h.controller.setAway(true);
      h.advance(2 * HOUR_MS, 2 * HOUR_MS);
      h.controller.setAway(false);
      h.controller.update();
      return h.controller.effects.backHome;
    };
    const h = streamer();
    rigNextRoll(h.controller.state, 0.2); // the completion is the next roll: nothing else draws in 8 min
    const stream = away(h, 'influencer');
    const s = adult('regular', { money: 50, health: 4, hunger: 5, hygiene: 5, energy: 5, happiness: 5 });
    s.hatchAnimationPending = false;
    debugFallIll(s, s.lastSeenAt, 'hunger');
    const cure = away(harness(s), 'doctor');
    expect(cure).not.toBeNull();
    expect(stream).toEqual({ ...cure, look: 'climb' });
  });
});

describe('back from the drinks (5.9)', () => {
  /** Goes out with `energy`, to the first evening of that mood. Returns the harness, just after its end. */
  const goOut = (mood: 'quiet' | 'good' | 'wild', energy = 4) => {
    for (let rng = 0; rng < 1000; rng++) {
      const s = adult('regular', { money: 20, happiness: 3, energy });
      s.hatchAnimationPending = false;
      s.rng = rng;
      const h = harness(s);
      const events: SimEvent[] = [];
      h.controller.subscribe((n) => events.push(...n.events));
      h.controller.command('Drinks', (s, now) => startAction(s, now, 'drinks'));
      h.advance(16 * MINUTE_MS, 5000);
      h.controller.update();
      if (events.some((e) => e.type === 'actionCompleted' && e.evening === mood)) return h;
    }
    throw new Error('no such evening');
  };
  const around = (h: ReturnType<typeof harness>) =>
    h.controller
      .scene()
      .map((c) => c.sprite.name)
      .filter((n) => n.startsWith('prop.barber.sparkles') || n.startsWith('prop.drinks.swirl'));

  it('nothing after a quiet evening, stars for 1 s after a good one, a swirl for 2 s after a wild one', () => {
    const quiet = goOut('quiet');
    expect(quiet.controller.effects.backHome).toBeNull();
    const good = goOut('good');
    expect(around(good)).toEqual(['prop.barber.sparkles.1']);
    good.advance(0, 1000);
    expect(around(good)).toEqual([]);
    const wild = goOut('wild');
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      seen.push(...around(wild));
      wild.advance(0, 500);
    }
    expect(seen).toEqual([1, 2, 3, 4].map((n) => `prop.drinks.swirl.${n}`));
    expect(around(wild)).toEqual([]);
  });

  it('nothing for a pet that collapses into bed', () => {
    const h = goOut('wild', 1);
    expect(h.controller.state.inBed).toBe(true);
    expect(around(h)).toEqual([]);
  });
});

describe('birthdays (8.5)', () => {
  /** A pet whose `years` years step(s) wait for their cakes (none celebrated), its hatching played. */
  const waiting = (years = 20, values: Parameters<typeof pet>[1] = {}) => {
    const s = pet('regular', { age: years, energy: 5, health: 5, hunger: 5, happiness: 3, ...values });
    s.birthdaysCelebrated = 0;
    s.hatchAnimationPending = false;
    return s;
  };
  const labels = (notices: ControllerNotice[]) => notices.flatMap((n) => (n.command ? [n.command.label] : []));
  const listen = (h: ReturnType<typeof harness>) => {
    const notices: ControllerNotice[] = [];
    h.controller.subscribe((n) => notices.push(n));
    return notices;
  };

  it('plays at once for a free pet with the player there, then celebrates the step', () => {
    const h = harness(waiting());
    const notices = listen(h);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBe(h.real.t);
    expect(h.controller.view().buttons.primary).toEqual({ kind: 'actions', enabled: false });
    h.advance(1000, BIRTHDAY_MS - 1);
    h.controller.update();
    expect(h.controller.state.birthdaysCelebrated).toBe(0);
    h.advance(1000, 1);
    h.controller.update();
    expect(h.controller.state.birthdaysCelebrated).toBe(1);
    expect(h.controller.effects.birthdayStartedAt).toBeNull();
    expect(labels(notices)).toEqual(['Birthday celebrated']);
    expect(h.saves.at(-1)!.birthdaysCelebrated).toBe(1);
    expect(h.controller.view().buttons.primary).toEqual({ kind: 'actions', enabled: true });
  });

  it('waits while the player is away, in bed or busy', () => {
    const away = harness(waiting());
    away.controller.setAway(true);
    away.controller.update();
    expect(away.controller.effects.birthdayStartedAt).toBeNull();
    away.controller.setAway(false);
    away.controller.update();
    expect(away.controller.effects.birthdayStartedAt).toBe(away.real.t);

    const inBed = harness(waiting(20, { energy: 2 }));
    inBed.controller.state.inBed = true;
    inBed.controller.update();
    expect(inBed.controller.effects.birthdayStartedAt).toBeNull();

    const s = waiting(20, { hunger: 3 });
    const endsAt = begin(s, s.lastSeenAt, 'salad');
    const busy = harness(s);
    busy.controller.update();
    expect(busy.controller.effects.birthdayStartedAt).toBeNull();
    busy.advance(endsAt - s.lastSeenAt, 1000);
    busy.controller.update();
    expect(busy.controller.state.action).toBeNull();
    expect(busy.controller.effects.birthdayStartedAt).toBe(busy.real.t);
  });

  it('on a side trip, waits until the pet is back in the middle; a depressed pet, which stays put, plays at once', () => {
    const h = harness(waiting());
    const c = tripCycle(h.real.t, 0);
    h.controller.effects.idleClock = h.real.t;
    // The pet sets off on its first walk out.
    h.advance(0, c.waitFrames * FRAME_MS);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBeNull();
    h.advance(0, (cycleLength(c) - c.waitFrames - 1) * FRAME_MS);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBeNull();
    h.advance(0, FRAME_MS);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBe(h.real.t);
    // While it plays, the idle trip is dropped: after the cake the pet sets off from the middle.
    h.controller.sceneLayers();
    expect(h.controller.effects.idleClock).toBeNull();

    const sad = harness(waiting(20, { happiness: 1 }));
    sad.controller.effects.idleClock = sad.real.t;
    sad.advance(0, tripCycle(sad.real.t, 0).waitFrames * FRAME_MS);
    sad.controller.update();
    expect(sad.controller.effects.birthdayStartedAt).toBe(sad.real.t);
  });

  it('an ill pet, which stays put, gets its cake at once (4.10)', () => {
    const sick: Partial<GameState>[] = [{ ill: 'hunger' }, { ill: 'energy' }];
    for (const state of sick) {
      const h = harness({ ...waiting(), ...state });
      h.controller.scene();
      h.advance(0, 5000);
      h.controller.update();
      expect(h.controller.effects.birthdayStartedAt, JSON.stringify(state)).toBe(h.real.t);
      expect(h.controller.scene().map((c) => c.sprite.name)).toContain('prop.birthday.cake');
    }
  });

  it('a sneezing pet gets its cake too: back in the middle from its trip, at once when depressed (4.10)', () => {
    const sneezing = (values: Parameters<typeof pet>[1] = {}) => {
      const s = waiting(20, values);
      s.sneezing = { strikesAt: s.lastSeenAt + 2 * HOUR_MS, seen: true };
      return s;
    };
    const h = harness(sneezing());
    const c = tripCycle(h.real.t, 0);
    h.controller.effects.idleClock = h.real.t;
    h.advance(0, c.waitFrames * FRAME_MS);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBeNull();
    h.advance(0, (cycleLength(c) - c.waitFrames) * FRAME_MS);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBe(h.real.t);

    const sad = harness(sneezing({ happiness: 1 }));
    sad.controller.update();
    expect(sad.controller.effects.birthdayStartedAt).toBe(sad.real.t);
    expect(sad.controller.scene().map((c) => c.sprite.name)).toContain('prop.birthday.cake');
  });

  it('one cut short starts over: the player leaving, the computer sleeping, the pet falling asleep', () => {
    const h = harness(waiting());
    h.controller.update();
    h.advance(1000, 3000);
    h.controller.setAway(true);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBeNull();
    h.advance(1000, 1000);
    h.controller.setAway(false);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBe(h.real.t);

    h.advance(0, 3000);
    h.suspend(SUSPEND_GAP_MS + 1000);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBe(h.real.t);
    expect(h.controller.state.birthdaysCelebrated).toBe(0);

    h.advance(0, 3000);
    h.controller.state.inBed = true;
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBeNull();
    h.controller.state.inBed = false;
    h.advance(0, 1000);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBe(h.real.t);
    expect(h.controller.state.birthdaysCelebrated).toBe(0);
  });

  it('both steps waiting: the second cake plays after the first', () => {
    const h = harness(waiting(50));
    const notices = listen(h);
    h.controller.update();
    h.advance(0, BIRTHDAY_MS);
    h.controller.update();
    expect(h.controller.state.birthdaysCelebrated).toBe(1);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBe(h.real.t);
    h.advance(0, BIRTHDAY_MS);
    h.controller.update();
    h.controller.update();
    expect(h.controller.state.birthdaysCelebrated).toBe(2);
    expect(h.controller.effects.birthdayStartedAt).toBeNull();
    expect(labels(notices)).toEqual(['Birthday celebrated', 'Birthday celebrated']);
  });

  it('closes an open actions menu, keeps the stats screen; Actions does nothing while it plays', () => {
    const menu = harness(waiting());
    menu.controller.nav = { screen: 'menu', category: 'food' };
    menu.controller.update();
    expect(menu.controller.nav).toEqual({ screen: 'main' });
    menu.controller.press({ kind: 'actions' });
    expect(menu.controller.nav).toEqual({ screen: 'main' });

    const stats = harness(waiting());
    stats.controller.nav = { screen: 'stats' };
    stats.controller.update();
    expect(stats.controller.nav).toEqual({ screen: 'stats' });
    stats.controller.press({ kind: 'chart' });
    expect(stats.controller.nav).toEqual({ screen: 'main' });
  });

  it('dropped if the pet dies with a cake waiting: nothing plays, nothing is celebrated', () => {
    const h = harness(waiting(20, { health: 0.5, hunger: 0 }));
    const notices = listen(h);
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).not.toBeNull();
    h.advance(10 * HOUR_MS, 1000);
    h.controller.update();
    expect(h.controller.state.phase).toBe('dead');
    expect(h.controller.effects.birthdayStartedAt).toBeNull();
    h.advance(0, BIRTHDAY_MS);
    h.controller.update();
    expect(labels(notices)).not.toContain('Birthday celebrated');
    expect(h.controller.state.birthdaysCelebrated).toBe(0);
  });
});

describe('playing a minigame (5.1, 9.8)', () => {
  const UPRIGHT = stageLayout(360, 740, 1);
  const SIDEWAYS = stageLayout(740, 360, 1);
  /** The sign the player loses with: the pet's beats it. */
  const LOSES_TO = { rock: 'scissors', scissors: 'paper', paper: 'rock' } as const;
  const HINT = RPS.neutralMs + 2 * RPS.blinks * RPS.faceMs;
  const REVEAL = RPS.flipMs + RPS.holdMs + STAGE_TIMES.reactionMs;
  type Harness = ReturnType<typeof harness>;

  /** A pet in the middle of a game just started from the menu, with the notices since then. */
  function playing(
    s: GameState = pet('regular', { happiness: 3, energy: 3, hygiene: 4, health: 5, hunger: 4 }),
    game: BoardGame = 'rockPaperScissors',
  ) {
    s.hatchAnimationPending = false;
    s.wantedBoardGame = game;
    const h = harness(s);
    h.controller.update();
    const notices: ControllerNotice[] = [];
    h.controller.subscribe((n) => notices.push(n));
    h.controller.press({ kind: 'actions' });
    h.controller.press({ kind: 'category', id: 'activities' });
    const result = h.controller.press({ kind: 'item', id: 'boardGames' });
    if (!result?.ok) throw new Error('not started');
    const events = () => notices.flatMap((n) => n.events);
    const count = (type: SimEvent['type']) => events().filter((e) => e.type === type).length;
    return { ...h, events, count, labels: () => notices.flatMap((n) => (n.command ? [n.command.label] : [])) };
  }
  function wait(h: Pick<Harness, 'advance' | 'controller'>, ms: number) {
    h.advance(ms);
    h.controller.update();
  }
  /** Tap the middle of a card. */
  function tap(h: Pick<Harness, 'controller'>, sign: Sign, layout = UPRIGHT) {
    const [x, y] = RPS_LAYOUT[layout.orientation].cards[SIGNS.indexOf(sign)]!;
    h.controller.stageInput({ kind: 'down', x: x + 15, y: y + 20 }, layout);
  }
  const petSign = (h: Pick<Harness, 'controller'>, round: number) =>
    dealRps(h.controller.state.minigame!.seed).petSigns[round]!;

  it('the item starts a game and opens its screen, over the menu', () => {
    const h = playing();
    expect(h.controller.nav).toEqual({ screen: 'minigame' });
    expect(h.controller.view()).toMatchObject({ playing: true, panel: null, open: null });
    expect(h.controller.stageCommands(UPRIGHT)!.map((c) => c.sprite.name)).toContain('boardGames.word.lose');
    expect(h.controller.press({ kind: 'chart' })).toBeNull();
    expect(h.controller.nav).toEqual({ screen: 'minigame' });

    const idle = harness(pet());
    expect(idle.controller.view().playing).toBe(false);
    expect(idle.controller.stageCommands(UPRIGHT)).toBeNull();
  });

  it('six rounds played by taps, all lost: finished with a success, back to the main screen', () => {
    const h = playing();
    wait(h, STAGE_TIMES.wordMs);
    for (let round = 0; round < RPS.rounds; round++) {
      const losing = LOSES_TO[petSign(h, round)];
      tap(h, losing); // too early: the pet is still showing its face
      wait(h, HINT);
      tap(h, losing, round === 1 ? SIDEWAYS : UPRIGHT); // the phone turned for a round
      tap(h, petSign(h, round)); // a second pick does nothing
      wait(h, REVEAL);
    }
    expect(h.controller.stageCommands(UPRIGHT)!.map((c) => c.sprite.name)).toContain('boardGames.word.yay');
    wait(h, STAGE_TIMES.endWordMs - 1);
    expect(h.count('minigameCompleted')).toBe(0);
    wait(h, 1);
    wait(h, 100);
    expect(h.events().filter((e) => e.type === 'minigameCompleted')).toEqual([
      expect.objectContaining({ success: true, changes: { happiness: 1.5 } }),
    ]);
    expect(h.controller.nav).toEqual(MAIN);
    expect(h.controller.view().playing).toBe(false);
    expect(h.saves.at(-1)!.minigame).toBeNull();
  });

  it('losing the game (six ties) finishes it with a failure', () => {
    const h = playing();
    wait(h, STAGE_TIMES.wordMs);
    for (let round = 0; round < RPS.rounds; round++) {
      wait(h, HINT);
      tap(h, petSign(h, round));
      wait(h, REVEAL);
    }
    wait(h, STAGE_TIMES.endWordMs);
    expect(h.events()).toContainEqual(expect.objectContaining({ type: 'minigameCompleted', success: false }));
  });

  it.each([
    ['rockPaperScissors', ['1']],
    ['ticTacToe', ['1', '2', '3', '4', '5', '6', '7', '8', '9']],
    ['numberGuessing', ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']],
    ['mentalMath', ['ArrowRight', 'Enter']],
  ] as const)('%s starts when wanted, is wanted again after Back, gives its Happiness once finished', (game, keys) => {
    const h = playing(undefined, game);
    expect(h.controller.state.minigame!.game).toBe(game);
    const [x, y] = STAGE_LAYOUT.upright.back;
    h.controller.stageInput({ kind: 'down', x, y }, UPRIGHT);
    expect(h.count('minigameCancelled')).toBe(1);
    expect(h.controller.state).toMatchObject({ minigame: null, wantedBoardGame: game });

    h.controller.press({ kind: 'actions' });
    h.controller.press({ kind: 'category', id: 'activities' });
    h.controller.press({ kind: 'item', id: 'boardGames' });
    expect(h.controller.state.minigame!.game).toBe(game);
    for (let t = 0; t < 3 * MINUTE_MS && h.controller.state.minigame; t += 500) {
      for (const key of keys) h.controller.stageInput({ kind: 'key', key }, UPRIGHT);
      wait(h, 500);
    }
    const done = h.events().find((e) => e.type === 'minigameCompleted');
    expect(done).toMatchObject({ game, changes: { happiness: done?.success ? 1.5 : 1 } });
    expect(h.controller.state).toMatchObject({ minigame: null, wantedBoardGame: null });
    expect(h.controller.nav).toEqual(MAIN);
  });

  it('the Back button, Escape, Backspace, and the keyboard on the Back button cancel at once', () => {
    const [bx, by] = STAGE_LAYOUT.upright.back;
    const cancels: ((h: Harness | ReturnType<typeof playing>) => void)[] = [
      (h) => h.controller.stageInput({ kind: 'down', x: bx + 5, y: by + 5 }, UPRIGHT),
      (h) => h.controller.stageInput({ kind: 'key', key: 'Escape' }, UPRIGHT),
      (h) => h.controller.stageInput({ kind: 'key', key: 'Backspace' }, UPRIGHT),
      (h) => {
        h.controller.stageInput({ kind: 'key', key: 'ArrowUp' }, UPRIGHT);
        expect(h.controller.state.minigame).not.toBeNull();
        h.controller.stageInput({ kind: 'key', key: 'Enter' }, UPRIGHT);
      },
    ];
    for (const cancel of cancels) {
      const h = playing();
      cancel(h);
      expect(h.count('minigameCancelled')).toBe(1);
      expect(h.controller.nav).toEqual(MAIN);
      expect(h.controller.state.cooldownUntil).toEqual({});
      expect(h.controller.state.wantedBoardGame).toBe('rockPaperScissors');
      expect(h.controller.endGame('cancelled')).toBeNull(); // nothing left to end
    }
  });

  it('the keys pick a card; moving or lifting the finger does nothing', () => {
    const h = playing();
    wait(h, STAGE_TIMES.wordMs + HINT);
    const [x, y] = RPS_LAYOUT.upright.cards[0];
    h.controller.stageInput({ kind: 'move', x: x + 15, y: y + 20 }, UPRIGHT);
    h.controller.stageInput({ kind: 'up', x: x + 15, y: y + 20 }, UPRIGHT);
    const flipping = () => h.controller.stageCommands(UPRIGHT)!.some((c) => c.sprite.name === 'boardGames.card.flip');
    expect(flipping()).toBe(false);
    h.controller.stageInput({ kind: 'key', key: '2' }, UPRIGHT);
    expect(flipping()).toBe(true);
  });

  it('3 min of game time without input cancels it; any input starts the 3 min again', () => {
    const h = playing();
    h.advance(2.5 * MINUTE_MS, 1000);
    h.controller.update();
    h.controller.stageInput({ kind: 'move', x: 1, y: 1 }, UPRIGHT);
    h.advance(3 * MINUTE_MS - 1, 1000);
    h.controller.update();
    expect(h.controller.state.minigame).not.toBeNull();
    h.advance(1, 1);
    h.controller.update();
    expect(h.count('minigameCancelled')).toBe(1);
    expect(h.labels()).toContain('Board games cancelled (no input for 3 min)');
    expect(h.controller.nav).toEqual(MAIN);
  });

  it('a held pointer keeps the game alive, wherever it is let go', () => {
    const h = playing();
    for (const input of [{ kind: 'move', x: 130, y: -4 }, { kind: 'up', x: -5, y: 250 }, { kind: 'cancel' }] as const) {
      wait(h, 2 * MINUTE_MS);
      h.controller.stageInput(input, UPRIGHT);
      expect(h.controller.lastInputAt()).toBe(h.clock.t);
    }
    expect(h.controller.state.minigame).not.toBeNull();
  });

  it('a device clock moved back during a game changes nothing for the player', () => {
    const h = playing();
    wait(h, 2 * MINUTE_MS);
    h.clock.t -= HOUR_MS;
    h.controller.update();
    wait(h, MINUTE_MS - 1); // 3 min after the start, less 1 ms
    expect(h.controller.state.minigame).not.toBeNull();
    wait(h, 1);
    expect(h.count('minigameCancelled')).toBe(1);
  });

  it('the birthday cake waits for the end of the game', () => {
    const s = pet('regular', { age: 19, happiness: 3, energy: 5, hygiene: 5, health: 5, hunger: 5 });
    s.minutesAlive = 20 * 120 - 1; // 20 years in a minute
    const h = playing(s);
    h.advance(MINUTE_MS, 1000);
    h.controller.update();
    expect(birthdayPending(h.controller.state)).toBe(true);
    for (let i = 0; i < 5; i++) wait(h, 500);
    expect(h.controller.effects.birthdayStartedAt).toBeNull();
    h.controller.endGame('cancelled');
    h.controller.update();
    expect(h.controller.effects.birthdayStartedAt).toBe(h.real.t);
  });

  it('hiding the page keeps the game (minigame-away.test.ts)', () => {
    const h = playing();
    h.controller.setAway(true);
    h.controller.setAway(false);
    expect(h.count('minigameCancelled')).toBe(0);
    expect(h.controller.nav).toEqual({ screen: 'minigame' });
  });

  it('a game in a loaded save is cancelled where it was left, before anything else', () => {
    const s = playing().controller.state;
    advanceTo(s, s.lastSeenAt + 30_000);
    const leftAt = s.lastSeenAt;
    const h = harness(s);
    const notices: ControllerNotice[] = [];
    h.controller.subscribe((n) => notices.push(n));
    h.advance(2 * HOUR_MS);
    h.controller.open(true);
    expect(notices[0]).toMatchObject({
      command: { label: 'Board games cancelled (the page was closed)' },
      events: [{ type: 'minigameCancelled', at: leftAt }],
    });
    expect(h.controller.state).toMatchObject({ minigame: null, wantedBoardGame: 'rockPaperScissors' });
    expect(h.controller.state.cooldownUntil).toEqual({});
    expect(h.controller.nav).toEqual(MAIN);
  });

  it('a death closes the game’s screen', () => {
    const h = playing();
    h.controller.state.stats.health = 0;
    wait(h, MINUTE_MS);
    expect(h.count('minigameInterrupted')).toBe(1);
    expect(h.controller.nav).toEqual(MAIN);
    expect(h.controller.stageCommands(UPRIGHT)).toBeNull();
  });

  it('leaving before the end cancels the game, even once the result is known', () => {
    const settled = () => {
      const h = playing();
      wait(h, STAGE_TIMES.wordMs);
      for (let round = 0; round < RPS.rounds; round++) {
        wait(h, HINT);
        tap(h, LOSES_TO[petSign(h, round)]);
        wait(h, REVEAL);
      }
      expect(h.controller.stageCommands(UPRIGHT)!.map((c) => c.sprite.name)).toContain('boardGames.word.yay');
      return h;
    };
    const back = STAGE_LAYOUT.upright.back;
    const ways: ((h: ReturnType<typeof settled>) => void)[] = [
      (h) => h.controller.stageInput({ kind: 'down', x: back[0], y: back[1] }, UPRIGHT),
      (h) => h.controller.stageInput({ kind: 'key', key: 'Escape' }, UPRIGHT),
      (h) => h.controller.stageInput({ kind: 'key', key: 'Backspace' }, UPRIGHT),
    ];
    for (const leave of ways) {
      const h = settled();
      leave(h);
      expect([h.count('minigameCancelled'), h.count('minigameCompleted')]).toEqual([1, 0]);
      expect(h.controller.state.stats.happiness).toBe(3);
      expect(h.controller.state.cooldownUntil).toEqual({});
    }
  });

  it('a mouse shows what can be pressed: the Back button at any moment, a card only while it can be picked', () => {
    const h = playing();
    const [bx, by] = STAGE_LAYOUT.upright.back;
    const [cx, cy] = RPS_LAYOUT.upright.cards[0]!;
    const over = (x: number, y: number) => h.controller.isStageTargetAt(x, y, UPRIGHT);
    expect([over(bx, by), over(cx + 5, cy + 5), over(1, 100)]).toEqual([true, false, false]);
    wait(h, STAGE_TIMES.wordMs + HINT);
    expect([over(bx, by), over(cx + 5, cy + 5), over(1, 100)]).toEqual([true, true, false]);
    // Looking isn't playing: the 3 min go on.
    wait(h, MINIGAME_IDLE_CANCEL_MS - STAGE_TIMES.wordMs - HINT);
    expect(h.count('minigameCancelled')).toBe(1);
    expect(over(bx, by)).toBe(false);
  });

  it('back from a game, the pet sets off again from the middle', () => {
    const h = playing(pet('regular', { happiness: 5, energy: 3, hygiene: 5, health: 5, hunger: 4 }));
    h.controller.scene();
    expect(h.controller.effects.idleClock).toBeNull();
    wait(h, 7000);
    h.controller.endGame('success');
    h.controller.scene();
    expect(h.controller.effects.idleClock).toBe(h.real.t);
  });

  it('debug: when the player last played, in the running game only', () => {
    const h = playing();
    const started = h.controller.state.minigame!.startedAt;
    expect(h.controller.lastInputAt()).toBe(started);
    wait(h, 5000);
    h.controller.stageInput({ kind: 'key', key: 'ArrowRight' }, UPRIGHT);
    expect(h.controller.lastInputAt()).toBe(started + 5000);
    h.controller.endGame('cancelled');
    expect(h.controller.lastInputAt()).toBeNull();
  });

  it('debug: the solution, in the running game only', () => {
    const h = playing();
    const { game, seed } = h.controller.state.minigame!;
    expect(h.controller.gameSolution()).toBe(startGame(game!, seed, 0).solution(0));
    h.controller.endGame('cancelled');
    expect(h.controller.gameSolution()).toBeNull();
  });
});

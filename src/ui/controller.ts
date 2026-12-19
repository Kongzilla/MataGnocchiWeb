import {
  ackHatchAnimation,
  advanceTo,
  birthdayPending,
  cancelAction,
  celebrateBirthday,
  finishDeparture,
  goToBed,
  hatchNow,
  sendGhostToHeaven,
  setAway,
  startAction,
  wakeUp,
} from '../sim';
import { appearanceFromState } from '../render/appearance';
import { pickAnimation } from '../render/compose';
import { ANIMATIONS } from '../render/sprites';
import { idleTripInMiddle } from '../render/sprites/idleTrip';
import type { CommandResult, GameState, SimEvent } from '../sim';
import { BIRTHDAY_MS, CLOSED_GAP_MS, DEPARTURE_MS, GHOST_RISE_MS, HATCH_POP_MS, SUSPEND_GAP_MS } from './constants';
import { actionClock, idleClock, noEffects, tapEgg } from './effects';
import type { Effects } from './effects';
import { ACTION_LABELS, BED_LABELS } from './menu';
import type { MenuItemId } from './menu';
import { MAIN, back, mainButtons, normalizeNav, openCategory, toggleMenu, toggleStats } from './nav';
import type { CategoryId, Nav } from './nav';
import { hitEgg, hitGhost, isIdleTrip, sceneLayers } from './scene';
import type { Scene, ScreenCommand } from './scene';
import { controlsView } from './view';
import type { ControlsView } from './view';

// The game loop's brain, without the DOM: it owns the game state, the open screen and the
// cosmetic effects, sends player commands to the simulation, and decides when to save.
// The DOM glue (dom/app.ts) calls update() every frame and draws scene() and the controls.

export interface ControllerDeps {
  /** Game time: Date.now() in production, the debug clock in debug builds. */
  clock: { now(): number };
  /** Real elapsed time for cosmetic animations (performance.now() in the browser). */
  realNow: () => number;
  /** Persist the state (spec 3.1). */
  save: (s: GameState) => void;
  /**
   * The real wall clock (Date.now() in the browser), to notice the computer sleeping (3.1). Not the
   * game clock, so the debug clock's speed and skips don't count, nor performance.now(), which may
   * stop while the computer sleeps.
   */
  wallNow: () => number;
  /** This browser needs the install card under the egg (9.7, `needsInstallCard`). Default: no. */
  installCard?: boolean;
}

/** What the controller just did, for the debug panel's log. */
export interface ControllerNotice {
  events: SimEvent[];
  /** Set when a command ran: its name and result. */
  command?: { label: string; result: CommandResult };
}

export type Press =
  | { kind: 'chart' }
  | { kind: 'actions' }
  | { kind: 'category'; id: CategoryId }
  /** A menu item: start the action, or go to bed / wake up. */
  | { kind: 'item'; id: MenuItemId }
  | { kind: 'back' }
  | { kind: 'close' }
  | { kind: 'cancel' };

export class GameController {
  nav: Nav = MAIN;
  effects: Effects = noEffects();
  private readonly listeners: ((n: ControllerNotice) => void)[] = [];
  private saved = { lastTickAt: NaN, phase: '', generation: NaN };
  /** Wall-clock ms of the last update or command, or null before the first one. */
  private lastWall: number | null = null;

  constructor(
    public state: GameState,
    private readonly deps: ControllerDeps,
  ) {}

  /** Game time now. */
  now(): number {
    return this.deps.clock.now();
  }

  subscribe(listener: (n: ControllerNotice) => void): void {
    this.listeners.push(listener);
  }

  private notify(n: ControllerNotice): void {
    for (const l of this.listeners) l(n);
  }

  save(): void {
    this.deps.save(this.state);
    this.saved = { lastTickAt: this.state.lastTickAt, phase: this.state.phase, generation: this.state.generation };
  }

  private changedSinceSave(): boolean {
    const s = this.state;
    return (
      s.lastTickAt !== this.saved.lastTickAt || s.phase !== this.saved.phase || s.generation !== this.saved.generation
    );
  }

  /**
   * One step of the loop: catch the simulation up to now (live play and offline catch-up alike),
   * run the lifecycle effects, and save if anything changed.
   */
  update(): void {
    this.catchUpSuspend();
    const events = advanceTo(this.state, this.now());
    if (events.length > 0 || this.changedSinceSave()) this.save();
    this.notify({ events });
    this.runLifecycleEffects();
    this.nav = normalizeNav(this.nav, this.state, this.birthdayPlaying());
    this.lastWall = this.deps.wallNow();
  }

  /**
   * The computer slept with the page visible (3.1): browsers often send no visibilitychange then, so
   * the long gap since the last update counts as away (4.5). The player left at the last moment the
   * sim saw, and returns now, so the catch-up plays the gap out as away.
   */
  private catchUpSuspend(): void {
    const wall = this.deps.wallNow();
    if (this.lastWall === null || this.state.away || wall - this.lastWall <= SUSPEND_GAP_MS) return;
    const leftAt = this.state.lastSeenAt;
    this.command('Player left (long pause)', (s) => setAway(s, leftAt, true));
    this.command('Player returned', (s, now) => setAway(s, now, false));
    // The player saw nothing during the pause.
    this.restartLifecycleAnimations();
  }

  /** The hatching, the farewell and the birthday cake start over once the player is back (8.1, 8.2, 8.5). */
  private restartLifecycleAnimations(): void {
    this.effects.popStartedAt = null;
    this.effects.departureStartedAt = null;
    this.effects.birthdayStartedAt = null;
  }

  /** True while a birthday cake plays (8.5): Actions is greyed out and the menu closes. */
  birthdayPlaying(): boolean {
    return this.effects.birthdayStartedAt !== null;
  }

  /**
   * Hatching (8.1), natural death (8.2), the ghost's rise (8.3) and the birthdays (8.5): play the
   * animation on real time, then tell the sim. The hatching, the farewell and the birthday cake only
   * play while the player is there: while away (the page hidden, or the debug panel's Player row), they
   * wait, and one cut short by leaving starts over on return.
   */
  private runLifecycleEffects(): void {
    const s = this.state;
    const real = this.deps.realNow();
    const fx = this.effects;

    if (s.away) this.restartLifecycleAnimations();
    else {
      this.runHatchAndFarewell(real);
      this.runBirthday(real);
    }

    if (s.phase !== 'egg') fx.eggTaps = [];

    if (s.phase !== 'dead') fx.ghostRiseAt = null;
    else if (fx.ghostRiseAt !== null && real - fx.ghostRiseAt >= GHOST_RISE_MS) {
      fx.ghostRiseAt = null;
      this.command('Ghost sent to heaven', sendGhostToHeaven);
    }
  }

  /** The hatching pop (8.1) and the farewell (8.2), with the player there. */
  private runHatchAndFarewell(real: number): void {
    const s = this.state;
    const fx = this.effects;

    if (s.phase === 'alive' && s.hatchAnimationPending && fx.popStartedAt === null) fx.popStartedAt = real;
    if (fx.popStartedAt !== null) {
      if (s.phase !== 'alive') fx.popStartedAt = null;
      else if (real - fx.popStartedAt >= HATCH_POP_MS) {
        fx.popStartedAt = null;
        // The sim may already have cleared it (more than 10 min after birth): nothing to tell then.
        if (s.hatchAnimationPending) this.command('Hatching animation played', ackHatchAnimation);
      }
    }

    if (s.phase !== 'departed') fx.departureStartedAt = null;
    else if (fx.departureStartedAt === null) fx.departureStartedAt = real;
    else if (real - fx.departureStartedAt >= DEPARTURE_MS) {
      fx.departureStartedAt = null;
      this.command('Farewell finished', finishDeparture);
    }
  }

  /**
   * The birthday cake (8.5), with the player there: it starts when a cake is waiting and the pet is
   * free (awake, out of bed, not busy, not hatching); on an idle side trip, once it is back in the
   * middle in front view. It stops, to start over later, when the pet stops being free (it collapses
   * or falls asleep) or the cake is dropped (dead or departed). Played through, the sim celebrates
   * the step; with both steps waiting, the next update starts the second cake.
   */
  private runBirthday(real: number): void {
    const s = this.state;
    const fx = this.effects;
    const free = s.phase === 'alive' && !s.inBed && s.action === null && fx.popStartedAt === null;
    if (!birthdayPending(s) || !free) fx.birthdayStartedAt = null;
    else if (fx.birthdayStartedAt === null) {
      if (this.inTheMiddle(real)) fx.birthdayStartedAt = real;
    } else if (real - fx.birthdayStartedAt >= BIRTHDAY_MS) {
      fx.birthdayStartedAt = null;
      this.command('Birthday celebrated', celebrateBirthday);
    }
  }

  /**
   * True when the pet is in the middle of the screen in front view: always, except on an idle side
   * trip (7.1) away from the middle or walking. A trip whose clock hasn't started yet starts there.
   */
  private inTheMiddle(real: number): boolean {
    const start = this.effects.idleClock;
    if (start === null || !isIdleTrip(pickAnimation(appearanceFromState(this.state), ANIMATIONS).animation)) {
      return true;
    }
    return idleTripInMiddle(start, real - start);
  }

  /** Run a sim command now: head shake on a refusal that asks for it, then save. */
  command(label: string, run: (s: GameState, now: number) => CommandResult): CommandResult {
    const result = run(this.state, this.now());
    if (!result.ok && result.headShake) this.effects.headShakeAt = this.deps.realNow();
    this.syncClocks();
    this.nav = normalizeNav(this.nav, this.state, this.birthdayPlaying());
    this.save();
    this.lastWall = this.deps.wallNow();
    this.notify({ events: result.events, command: { label, result } });
    return result;
  }

  /**
   * The player leaves (the page is hidden or closed) or comes back (shown or loaded): tell the sim,
   * which catches up first, then save (4.5). Nothing to do when it already knows.
   */
  setAway(away: boolean): void {
    if (this.state.away === away) return;
    // Here too, not only in update(): a hidden page doesn't update at all.
    this.restartLifecycleAnimations();
    this.command(away ? 'Player left' : 'Player returned', (s, now) => setAway(s, now, away));
  }

  /**
   * The page opens, visible or not (3.1, 4.5). A save that still says present but is at least
   * CLOSED_GAP_MS old was not closed cleanly (the browser crashed or was killed, so no pagehide
   * marked it away): the player left at the last moment it holds. Measured on the game clock: there
   * is no earlier wall reading at load, and a DebugClock restarts its real-time reference when made,
   * so the time the page was closed counts at ×1. A device clock behind the save gives no gap.
   */
  open(visible: boolean): void {
    if (!this.state.away && this.now() - this.state.lastSeenAt >= CLOSED_GAP_MS) {
      this.command('Player left (page closed)', (s) => setAway(s, s.lastSeenAt, true));
    }
    this.setAway(!visible);
  }

  /** A debug-only change (set a stat, new egg...): apply it now, then save. */
  mutate(run: (s: GameState, now: number) => SimEvent[]): void {
    const events = run(this.state, this.now());
    this.nav = normalizeNav(this.nav, this.state, this.birthdayPlaying());
    this.save();
    this.notify({ events });
  }

  /** Replace the whole game (debug: wipe the save and start over). */
  replaceState(s: GameState): void {
    this.state = s;
    this.nav = MAIN;
    this.effects = noEffects();
    this.save();
    this.notify({ events: [] });
  }

  /** A button of the controls. Returns the command result when the button sent a command. */
  press(p: Press): CommandResult | null {
    const buttons = mainButtons(this.state, this.birthdayPlaying());
    switch (p.kind) {
      case 'chart':
        if (buttons.chart) this.nav = toggleStats(this.nav);
        break;
      case 'actions':
        if (buttons.primary?.kind === 'actions' && buttons.primary.enabled) this.nav = toggleMenu(this.nav);
        break;
      case 'category':
        this.nav = openCategory(p.id);
        break;
      case 'back':
        this.nav = back(this.nav);
        break;
      case 'close':
        this.nav = MAIN;
        break;
      case 'item': {
        const result = this.selectItem(p.id);
        // Started (or went to bed, or woke up): back to the pet. Refused: the menu stays open.
        if (result.ok) this.nav = MAIN;
        return result;
      }
      case 'cancel':
        return this.command('Cancel', cancelAction);
    }
    this.nav = normalizeNav(this.nav, this.state, this.birthdayPlaying());
    return null;
  }

  /** What the HTML controls show right now. */
  view(): ControlsView {
    const { installCard } = this.deps;
    return controlsView(this.state, this.nav, this.now(), { birthday: this.birthdayPlaying(), installCard });
  }

  /**
   * Send a menu item's command. The sim decides everything: a cooldown is refused without a
   * head shake (the button is greyed out anyway), any other refusal asks for one (5.2).
   */
  private selectItem(id: MenuItemId): CommandResult {
    if (id !== 'bed') return this.command(ACTION_LABELS[id], (s, now) => startAction(s, now, id));
    return this.state.inBed ? this.command(BED_LABELS.wake, wakeUp) : this.command(BED_LABELS.sleep, goToBed);
  }

  /**
   * Start, keep or drop the clocks of the running action's pose and of the idle pose with side trips
   * (9.5). Run right after every command, so a pose started by the player begins on its first
   * frame, and before every draw, so the idle trip restarts in the middle whenever it begins. A
   * birthday cake replaces the idle pose, so the trip starts again from the middle after it (8.5).
   */
  private syncClocks(): void {
    const fx = this.effects;
    const real = this.deps.realNow();
    fx.actionClock = actionClock(fx.actionClock, this.state.action?.startedAt ?? null, this.now(), real);
    const tripping =
      !this.birthdayPlaying() && isIdleTrip(pickAnimation(appearanceFromState(this.state), ANIMATIONS).animation);
    fx.idleClock = idleClock(fx.idleClock, tripping, real);
  }

  /** The game screen right now, layer by layer: background, world, night filter, overlay. */
  sceneLayers(): Scene {
    this.syncClocks();
    return sceneLayers({
      state: this.state,
      gameNow: this.now(),
      realNow: this.deps.realNow(),
      effects: this.effects,
    });
  }

  /** Every sprite on the game screen right now, back to front. */
  scene(): ScreenCommand[] {
    const { world, overlay } = this.sceneLayers();
    return [...world, ...overlay];
  }

  /**
   * True when (x, y) (screen pixels) is on the ghost, before it rises: the DOM shows a pointer
   * there. A rising ghost can't be clicked again.
   */
  isGhostAt(x: number, y: number): boolean {
    return this.state.phase === 'dead' && this.effects.ghostRiseAt === null && hitGhost(this.scene(), x, y);
  }

  /** True when (x, y) (screen pixels) is on the waiting bag (8.1): the DOM shows a pointer there. */
  isEggAt(x: number, y: number): boolean {
    return this.state.phase === 'egg' && hitEgg(this.scene(), x, y);
  }

  /**
   * A click or tap on the game screen (screen pixels). Tapping the waiting bag squashes it, and the
   * third tap within 1.5 s hatches it at once (8.1, 9.1). Clicking the ghost starts its rise (8.3);
   * `update()` sends it to heaven once it is off the screen. True when the click did something.
   */
  clickScreen(x: number, y: number): boolean {
    if (this.isEggAt(x, y)) {
      const { taps, hatch } = tapEgg(this.effects.eggTaps, this.deps.realNow());
      this.effects.eggTaps = taps;
      if (hatch) this.command('Egg tapped 3 times', hatchNow);
      return true;
    }
    if (!this.isGhostAt(x, y)) return false;
    this.effects.ghostRiseAt = this.deps.realNow();
    return true;
  }
}

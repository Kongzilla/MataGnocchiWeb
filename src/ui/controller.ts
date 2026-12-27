import {
  ackHatchAnimation,
  advanceTo,
  birthdayPending,
  cancelAction,
  celebrateBirthday,
  eatCooked,
  endMinigame,
  finishDeparture,
  goToBed,
  hatchNow,
  petThePet,
  hungerMax,
  isBusy,
  sendGhostToHeaven,
  setAway,
  startAction,
  unqueueAction,
  wakeUp,
} from '../sim';
import { appearanceFromState } from '../render/appearance';
import { pickAnimation } from '../render/compose';
import type { Point } from '../render/sprite';
import { ANIMATIONS } from '../render/sprites';
import { idleTripInMiddle } from '../render/sprites/idleTrip';
import type { CommandResult, CookedDish, GameState, MinigameResult, SimEvent } from '../sim';
import {
  BIRTHDAY_MS,
  CLOSED_GAP_MS,
  DEPARTURE_MS,
  GHOST_RISE_MS,
  GOODBYE_BLOCK_MS,
  HATCH_POP_MS,
  MINIGAME_IDLE_CANCEL_MS,
  QUEUE_CONFIRM_MS,
  QUEUE_JOIN_MS,
  QUEUE_TAP_BLOCK_MS,
  SUSPEND_GAP_MS,
} from './constants';
import {
  actionClock,
  holdTrip,
  idleClock,
  isHeadShaking,
  isPetHeld,
  noEffects,
  releaseTrip,
  tapEgg,
  tapPet,
  tripElapsed,
} from './effects';
import type { Effects } from './effects';
import { ACTION_LABELS, BED_LABELS } from './menu';
import type { MenuItemId } from './menu';
import type { GameResult, HoldEvent, StageGame } from './minigame/game';
import { idleEndsAt, idleExpired, syncSession } from './minigame/session';
import type { MinigameSession } from './minigame/session';
import type { Sides, StageLayout } from './minigame/stage';
import { MAIN, back, cancelAsks, mainButtons, normalizeNav, openCategory, toggleMenu, toggleStats } from './nav';
import type { CategoryId, Nav } from './nav';
import { queueMoved, queuePlaces, showsQueue } from './queue';
import type { QueuePlaces } from './queue';
import { hitEgg, hitGhost, hitPet, isIdleTrip, isSneezing, layersInOrder, sceneLayers } from './scene';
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
  /** Under a grave: send the ghost to heaven (8.3). */
  | { kind: 'goodbye' }
  | { kind: 'category'; id: CategoryId }
  /** A menu item: start the action, or go to bed / wake up. */
  | { kind: 'item'; id: MenuItemId }
  | { kind: 'back' }
  | { kind: 'close' }
  /**
   * Cancel, on the young pet's button (which asks first for a dish it cooked), or on the frame's running action,
   * which always asks first (9.1).
   * `startedAt`: the start of the action the frame showed, null for the bed (the pet wakes up); left
   * out by the button.
   */
  | { kind: 'cancel'; startedAt?: number | null }
  /** The frame's waiting action at this place: remove it. */
  | { kind: 'unqueue'; index: number; startedAt: number | null }
  /** The frame's +: open the actions menu. */
  | { kind: 'add' };

/**
 * What the player does on a minigame's stage (9.8): a press, what the same pointer does until it is let go, or a
 * key (its `KeyboardEvent.key`).
 */
export type StageInput = { kind: 'down'; x: number; y: number } | HoldEvent | { kind: 'key'; key: string };

/** The keys that leave any minigame, at any step (9.8). */
const LEAVE_KEYS: ReadonlySet<string> = new Set(['Escape', 'Backspace']);

export class GameController {
  nav: Nav = MAIN;
  effects: Effects = noEffects();
  private readonly listeners: ((n: ControllerNotice) => void)[] = [];
  /** Real time of a death seen by this page (8.3), for the taps that were meant for another button. */
  private diedAt = -Infinity;
  private saved = { lastTickAt: NaN, phase: '', generation: NaN };
  /** Wall-clock ms of the last update or command, or null before the first one. */
  private lastWall: number | null = null;
  /** What the queue frame holds, and when its icons last moved (real-time ms): taps wait a little then (9.1). */
  private places: QueuePlaces;
  private placesMovedAt = -Infinity;
  /** When the frame's running action, or Cancel on a dish, was tapped a first time (real-time ms), until it is answered (9.1). */
  private askedAt: number | null = null;
  /** The last action that joined the queue, and when (real-time ms): its icon hops (9.1). */
  private joined: { index: number; at: number } | null = null;
  /** The minigame being played (5.1), or null. */
  private session: MinigameSession | null = null;

  constructor(
    public state: GameState,
    private readonly deps: ControllerDeps,
  ) {
    this.places = queuePlaces(state);
  }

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
    this.afterSim(events);
    this.notify({ events });
    this.runLifecycleEffects();
    this.runMinigame();
    this.nav = normalizeNav(this.nav, this.state, this.birthdayPlaying());
    this.lastWall = this.deps.wallNow();
  }

  /**
   * What the frame and the pet show of what the sim just did: icons that moved hold the taps back for a
   * moment (9.1), and a waiting action refused at its turn shakes the head, once for several (5.1).
   */
  private afterSim(events: SimEvent[]): void {
    for (const e of events) if (e.type === 'clockMovedBack' && this.session) this.session.lastInputAt -= e.byMs;
    this.session = syncSession(this.session, this.state, this.deps.realNow());
    const places = queuePlaces(this.state);
    if (queueMoved(this.places, places)) {
      this.placesMovedAt = this.deps.realNow();
      this.askedAt = null;
      this.joined = null;
    }
    this.places = places;
    if (events.some((e) => e.type === 'actionQueued')) {
      this.joined = { index: this.state.queue.length - 1, at: this.deps.realNow() };
    }
    if (events.some((e) => e.type === 'queueRefused' && e.headShake)) this.effects.headShakeAt = this.deps.realNow();
    if (events.some((e) => e.type === 'diedOfHealth')) this.diedAt = this.deps.realNow();
    if (events.some((e) => e.type === 'petted')) this.effects.heartAt = this.deps.realNow();
    // Back home (5.9): the new haircut sparkles, and an evening with friends shows how it went. A cure
    // (4.10): crosses for a healed illness, the stars when only the sneezing stopped. A stream or a busk
    // (5.8): how the Fame went, when something happened.
    for (const e of events) {
      if (e.type === 'cured') this.effects.backHome = { look: 'crosses', at: this.deps.realNow() };
      else if (e.type === 'sneezingStopped') this.effects.backHome = { look: 'stars', at: this.deps.realNow() };
      if (e.type !== 'actionCompleted') continue;
      if (e.action === 'barber' || e.evening === 'good') {
        this.effects.backHome = { look: 'stars', at: this.deps.realNow() };
      } else if (e.evening === 'wild') this.effects.backHome = { look: 'swirl', at: this.deps.realNow() };
      else if (e.fame) this.effects.backHome = { look: e.fame, at: this.deps.realNow() };
    }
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
    this.comeBack();
    // The player saw nothing during the pause.
    this.restartLifecycleAnimations();
  }

  /**
   * The hatching, the farewell and the birthday cake start over once the player is back (8.1, 8.2,
   * 8.5). So does a sneezing pet's pose, which begins with a sneeze (7.1).
   */
  private restartLifecycleAnimations(): void {
    this.effects.popStartedAt = null;
    this.effects.departureStartedAt = null;
    this.effects.birthdayStartedAt = null;
    this.effects.sneezeClock = null;
    // Its trips start again from the middle, where it sneezes first.
    if (this.state.sneezing !== null) this.effects.idleClock = null;
  }

  /** True while a birthday cake plays (8.5): Actions is greyed out and the menu closes. */
  birthdayPlaying(): boolean {
    return this.effects.birthdayStartedAt !== null;
  }

  /**
   * Hatching (8.1), natural death (8.2), the ghost's rise (8.3) and the birthdays (8.5): play the
   * animation on real time, then tell the sim. The hatching, the farewell and the birthday cake only
   * play while the player is there: while away (the page hidden, or the debug panel's Leave button), they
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

  /**
   * The running minigame (5.1): over once its last word has shown, or once the player eats what they cooked (5.3),
   * or cancelled when left alone too long. A dish the pet can't pay for closes the kitchen: only the debug panel can
   * take its money away, and the kitchen would ask again at every frame.
   */
  private runMinigame(): void {
    if (!this.session) return;
    const result = this.session.game.over(this.deps.realNow());
    if (typeof result === 'string') this.endGame(result);
    else if (result) {
      if (!this.eatDish(result)?.ok) this.endGame('cancelled', 'the plate was refused');
    } else if (idleExpired(this.session, this.now())) this.endGame('cancelled', 'no input for 3 min');
  }

  /**
   * End the running minigame now (5.1): finished, or cancelled by the player (`why` goes to the debug log).
   * Null when none runs.
   */
  endGame(result: MinigameResult, why?: string): CommandResult | null {
    const game = this.state.minigame;
    if (!game) return null;
    const label = `${ACTION_LABELS[game.id]} ${result === 'cancelled' ? 'cancelled' : 'finished'}`;
    return this.command(why ? `${label} (${why})` : label, (s, now) => endMinigame(s, now, game.startedAt, result));
  }

  /** Eat this plate (5.3): the kitchen closes and the meal starts. Null when no minigame runs. */
  eatDish(dish: CookedDish, why?: string): CommandResult | null {
    const game = this.state.minigame;
    if (!game) return null;
    const label = `Eat ${dish.recipe}, plate ${dish.step}`;
    return this.command(why ? `${label} (${why})` : label, (s, now) => eatCooked(s, now, game.startedAt, dish));
  }

  /** The player's input on the stage (9.8): any of it keeps the game alive, a tap or a key plays. */
  stageInput(input: StageInput, layout: StageLayout): void {
    const { session } = this;
    if (!session) return;
    session.lastInputAt = this.now();
    const real = this.deps.realNow();
    let next: StageGame | 'cancel' = session.game;
    if (input.kind === 'key') next = LEAVE_KEYS.has(input.key) ? 'cancel' : session.game.key(input.key, real);
    else if (input.kind === 'down') next = session.game.tap(layout, input.x, input.y, real);
    else next = session.game.hold(layout, input, real);
    if (next === 'cancel') this.endGame('cancelled');
    else session.game = next;
  }

  /** Where the pointer is on the stage, null once a mouse has left it (9.8). Looking isn't an input. */
  stageHover(at: Point | null, layout: StageLayout): void {
    const { session } = this;
    if (session) session.game = session.game.hover(layout, at, this.deps.realNow());
  }

  /** A press at stage pixel (x, y) would do something: a mouse shows a hand there. Looking isn't an input. */
  isStageTargetAt(x: number, y: number, layout: StageLayout): boolean {
    return this.session?.game.isTarget(layout, x, y, this.deps.realNow()) ?? false;
  }

  /**
   * Every sprite on the minigame's stage right now, back to front, with the room going on `around` it, or
   * null when none runs.
   */
  stageCommands(layout: StageLayout, around?: Sides): ScreenCommand[] | null {
    if (!this.session) return null;
    return this.session.game.commands({
      layout,
      around,
      pet: appearanceFromState(this.state),
      hunger: { value: this.state.stats.hunger, max: hungerMax(this.state) },
      realNow: this.deps.realNow(),
    });
  }

  /** Debug: the player's last input in the running game (game ms; its start before any), or null. */
  lastInputAt(): number | null {
    return this.session?.lastInputAt ?? null;
  }

  /** Debug: the running game's solution ('' when it has none), or null without a game. */
  gameSolution(): string | null {
    return this.session?.game.solution(this.deps.realNow()) ?? null;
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
    const free = s.phase === 'alive' && !s.inBed && !isBusy(s) && fx.popStartedAt === null;
    if (!birthdayPending(s) || !free) fx.birthdayStartedAt = null;
    else if (fx.birthdayStartedAt === null) {
      if (this.inTheMiddle(real)) fx.birthdayStartedAt = real;
    } else if (real - fx.birthdayStartedAt >= BIRTHDAY_MS) {
      fx.birthdayStartedAt = null;
      this.command('Birthday celebrated', celebrateBirthday);
    }
  }

  /**
   * True when the pet is in the middle of the screen in front view: always, except while it is being petted (4.3),
   * and on an idle side trip (7.1) away from the middle or walking. A trip whose clock hasn't started yet starts there.
   */
  private inTheMiddle(real: number): boolean {
    const { idleClock: start, petTappedAt, tripHold } = this.effects;
    if (isPetHeld(petTappedAt, real)) return false;
    if (start === null || !isIdleTrip(pickAnimation(appearanceFromState(this.state), ANIMATIONS).animation)) {
      return true;
    }
    return idleTripInMiddle(start, tripElapsed(start, tripHold, real));
  }

  /** Run a sim command now: head shake on a refusal that asks for it, then save. */
  command(label: string, run: (s: GameState, now: number) => CommandResult): CommandResult {
    const result = run(this.state, this.now());
    if (!result.ok && result.headShake) this.effects.headShakeAt = this.deps.realNow();
    this.afterSim(result.events);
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
    if (away) this.command('Player left', (s, now) => setAway(s, now, true));
    else this.comeBack();
  }

  /**
   * The player is back. A minigame they left goes on (5.1), and coming back counts as an input. Past its 3 min it
   * ended before the rest of the catch-up, so a tired pet has gone to bed since (4.5): cancelled at their end, or
   * finished when they left if nothing was left to play.
   */
  private comeBack(): void {
    const { session } = this;
    const game = this.state.minigame;
    if (session && game && idleExpired(session, this.now())) {
      const result = this.settledResult(session);
      const label = `${ACTION_LABELS[game.id]} ${result ? 'finished' : 'cancelled (no input for 3 min)'}`;
      this.command(label, (s) =>
        endMinigame(
          s,
          result ? s.lastSeenAt : Math.max(s.lastSeenAt, idleEndsAt(session)),
          game.startedAt,
          result ?? 'cancelled',
        ),
      );
    }
    this.command('Player returned', (s, now) => setAway(s, now, false));
    if (this.session) this.session.lastInputAt = this.now();
  }

  /** The result of a board game that ends without another input: only its last words are left to show. */
  private settledResult(session: MinigameSession): GameResult | null {
    const result = session.game.over(this.deps.realNow() + MINIGAME_IDLE_CANCEL_MS);
    return typeof result === 'string' ? result : null;
  }

  /** A minigame runs, and coming back now finds it or its result (5.1): nothing may reload the page. */
  minigameGoesOn(): boolean {
    const { session } = this;
    return session !== null && (!idleExpired(session, this.now()) || this.settledResult(session) !== null);
  }

  /**
   * The page opens, visible or not (3.1, 4.5). A save that still says present but is at least
   * CLOSED_GAP_MS old was not closed cleanly (the browser crashed or was killed, so no pagehide
   * marked it away): the player left at the last moment it holds. Measured on the game clock: there
   * is no earlier wall reading at load, and a DebugClock restarts its real-time reference when made,
   * so the time the page was closed counts at ×1. A device clock behind the save gives no gap.
   * A minigame in the save is over since then (5.1): it is cancelled at that moment, before the catch-up.
   */
  open(visible: boolean): void {
    const game = this.state.minigame;
    if (game) {
      this.command(`${ACTION_LABELS[game.id]} cancelled (the page was closed)`, (s) =>
        endMinigame(s, s.lastSeenAt, game.startedAt, 'cancelled'),
      );
    }
    if (!this.state.away && this.now() - this.state.lastSeenAt >= CLOSED_GAP_MS) {
      this.command('Player left (page closed)', (s) => setAway(s, s.lastSeenAt, true));
    }
    this.setAway(!visible);
  }

  /** A debug-only change (set a stat, new egg...): apply it now, then save. */
  mutate(run: (s: GameState, now: number) => SimEvent[]): void {
    const events = run(this.state, this.now());
    this.afterSim(events);
    this.nav = normalizeNav(this.nav, this.state, this.birthdayPlaying());
    this.save();
    this.notify({ events });
  }

  /** Replace the whole game (debug: wipe the save and start over). */
  replaceState(s: GameState): void {
    this.state = s;
    this.nav = MAIN;
    this.effects = noEffects();
    this.places = queuePlaces(s);
    this.askedAt = null;
    this.joined = null;
    this.diedAt = -Infinity;
    this.session = syncSession(null, s, this.deps.realNow());
    this.save();
    this.notify({ events: [] });
  }

  /** A button of the controls. Returns the command result when the button sent a command. */
  press(p: Press): CommandResult | null {
    const buttons = mainButtons(this.state, this.birthdayPlaying());
    const asking = this.asking();
    this.askedAt = null; // any button answers the frame's question
    switch (p.kind) {
      case 'chart':
        if (buttons.chart) this.nav = toggleStats(this.nav);
        break;
      case 'actions':
        if (buttons.primary?.kind === 'actions' && buttons.primary.enabled) this.nav = toggleMenu(this.nav);
        break;
      case 'goodbye':
        if (this.deps.realNow() - this.diedAt >= GOODBYE_BLOCK_MS) this.sendGhostOff();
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
        // Started (or went to bed, or woke up): back to the pet. Refused or queued: the menu stays open.
        if (result.ok && !result.events.some((e) => e.type === 'actionQueued')) {
          this.nav = normalizeNav(MAIN, this.state); // or the minigame's own screen
        }
        return result;
      }
      case 'add':
        if (this.nav.screen !== 'menu') return this.press({ kind: 'actions' });
        break;
      case 'cancel': {
        const { startedAt } = p;
        const button = startedAt === undefined;
        if (!button && this.frameHeld()) return null;
        if (!asking && (!button || cancelAsks(this.state))) {
          this.askedAt = this.deps.realNow();
          return null;
        }
        if (button) return this.command('Cancel', cancelAction);
        if (startedAt === null) return this.command(BED_LABELS.wake, wakeUp);
        return this.command('Cancel', (s, now) => cancelAction(s, now, startedAt));
      }
      case 'unqueue':
        if (this.frameHeld()) return null;
        return this.command('Remove from the queue', (s, now) => unqueueAction(s, now, p.index, p.startedAt));
    }
    this.nav = normalizeNav(this.nav, this.state, this.birthdayPlaying());
    return null;
  }

  /** The frame's icons have just moved: a tap on it may be meant for another one (9.1). */
  private frameHeld(): boolean {
    return showsQueue(this.state) && this.deps.realNow() - this.placesMovedAt < QUEUE_TAP_BLOCK_MS;
  }

  /** The frame's running action, or Cancel on a dish, has been tapped once, and waits for the second tap (9.1). */
  private asking(): boolean {
    return this.askedAt !== null && this.deps.realNow() - this.askedAt < QUEUE_CONFIRM_MS;
  }

  /** What the HTML controls show right now. */
  view(): ControlsView {
    const { installCard } = this.deps;
    const hopping = this.joined !== null && this.deps.realNow() - this.joined.at < QUEUE_JOIN_MS;
    const queue = { asking: this.asking(), joined: hopping ? this.joined!.index : null };
    return controlsView(this.state, this.nav, this.now(), {
      birthday: this.birthdayPlaying(),
      rising: this.effects.ghostRiseAt !== null,
      installCard,
      queue,
    });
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
   * Start, keep or drop the clocks of the running action's pose, of the idle pose with side trips and
   * of the sneezing (9.5). Run right after every command, so a pose started by the player begins on its first
   * frame, and before every draw, so the idle trip restarts in the middle whenever it begins. A
   * birthday cake replaces the idle pose, so the trip starts again from the middle after it (8.5), and so
   * does a minigame.
   */
  private syncClocks(): void {
    const fx = this.effects;
    const real = this.deps.realNow();
    fx.actionClock = actionClock(fx.actionClock, this.state.action?.startedAt ?? null, this.now(), real);
    const pose = pickAnimation(appearanceFromState(this.state), ANIMATIONS).animation;
    const cake = this.birthdayPlaying();
    const trips = fx.idleClock;
    fx.idleClock = idleClock(fx.idleClock, !cake && !this.state.minigame && isIdleTrip(pose), real);
    fx.sneezeClock = idleClock(fx.sneezeClock, !cake && isSneezing(pose), real);
    // Other trips, or none: nothing of the petting's wait is left. Any other pose ends the petting itself (4.3).
    if (fx.idleClock !== trips) fx.tripHold = null;
    if (!this.canPet()) {
      Object.assign(fx, { petTaps: [], petTappedAt: null, heartAt: null });
      if (fx.tripHold) fx.tripHold = releaseTrip(fx.tripHold, real);
    }
  }

  /** The game screen right now, layer by layer: background, world, filter, glow, overlay. */
  sceneLayers(): Scene {
    this.syncClocks();
    return sceneLayers({
      state: this.state,
      gameNow: this.now(),
      realNow: this.deps.realNow(),
      effects: this.effects,
    });
  }

  /**
   * True when a tap on the pet pets it (4.3): awake and free, or asleep in bed. Not during its hatching, its birthday
   * cake or a head shake.
   */
  canPet(): boolean {
    const { state: s, effects: fx } = this;
    const hatching = s.hatchAnimationPending || fx.popStartedAt !== null;
    const shaking = isHeadShaking(fx.headShakeAt, this.deps.realNow());
    return s.phase === 'alive' && !isBusy(s) && !hatching && !this.birthdayPlaying() && !shaking;
  }

  /** Every sprite on the game screen right now, back to front. */
  scene(): ScreenCommand[] {
    return layersInOrder(this.sceneLayers());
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
   * `update()` sends it to heaven once it is off the screen. A tap on the pet makes it react, and the third pets it
   * (4.3): a secret, so the DOM shows no pointer there. True when the click did something.
   */
  clickScreen(x: number, y: number): boolean {
    if (this.isEggAt(x, y)) {
      const { taps, hatch } = tapEgg(this.effects.eggTaps, this.deps.realNow());
      this.effects.eggTaps = taps;
      if (hatch) this.command('Egg tapped 3 times', hatchNow);
      return true;
    }
    if (this.canPet() && hitPet(this.scene(), x, y)) {
      this.tapPet();
      return true;
    }
    if (!this.isGhostAt(x, y)) return false;
    this.sendGhostOff();
    return true;
  }

  /** The ghost starts to rise (8.3), once: a tap on it, or Say goodbye. */
  private sendGhostOff(): void {
    if (this.state.phase === 'dead') this.effects.ghostRiseAt ??= this.deps.realNow();
  }

  /** The pet reacts to the tap, its side trip waits, and the third tap pets it: the sim says whether that gives anything. */
  private tapPet(): void {
    const fx = this.effects;
    const real = this.deps.realNow();
    const { taps, third } = tapPet(fx.petTaps, real);
    fx.petTaps = taps;
    fx.petTappedAt = real;
    if (fx.idleClock !== null) fx.tripHold = holdTrip(fx.tripHold, real);
    if (third) this.command('Pet petted', petThePet);
  }
}

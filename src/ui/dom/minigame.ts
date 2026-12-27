import { PixelScreen } from '../../render/canvas';
import { STAGE_SCENE } from '../../render/constants';
import { resolveColor } from '../../render/palette';
import type { GameController, StageInput } from '../controller';
import { trackPointer } from '../minigame/pointer';
import type { RawPointer } from '../minigame/pointer';
import { NOTHING_AROUND, placeStage, stagePixel, toStage } from '../minigame/stage';
import { MinigameHistory } from './minigameHistory';

// DOM glue of the minigames (spec 9.8): the full-screen stage, its pointer and keys, and the back gesture.
// The controller decides everything it shows and plays.

/** The keys a minigame uses, whichever game runs. The browser doesn't get them while one runs: Space and the arrows would scroll. */
const KEYS: ReadonlySet<string> = new Set([
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '0',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Enter',
  ' ',
  'Escape',
  'Backspace',
]);

export interface MinigameStage {
  /** Show the running minigame, or hide the stage when there is none. */
  draw(): void;
  /** The window's size or its pixel ratio changed. `draw` must follow: resizing the canvas clears it. */
  layout(): void;
  /** The game stops (the page is hidden): what is in the hand goes home, and nothing can be pressed until `draw`. */
  pause(): void;
  element: HTMLElement;
}

/** `changed`: the player's input changed something, redraw the page. */
export function mountMinigame(root: HTMLElement, controller: GameController, changed: () => void): MinigameStage {
  // The canvas holds the whole room, to the window's edges. The stage itself is `touch`, a box over it: only a
  // tap in there is the game's.
  const canvas = document.createElement('canvas');
  const touch = document.createElement('div');
  touch.className = 'stage';
  const element = document.createElement('div');
  element.className = 'minigame';
  element.hidden = true;
  element.style.background = resolveColor(STAGE_SCENE.fill);
  element.append(canvas, touch);
  root.append(element);

  let place = placeStage(0, 0, NOTHING_AROUND, 1);
  let screen = new PixelScreen(canvas, place.layout.width, place.layout.height);

  function layout(): void {
    // Hidden, it has no size: `draw` calls this again when it shows.
    if (element.hidden) return;
    // The padding is the safe areas (notch, home bar).
    const style = getComputedStyle(element);
    const px = (value: string) => parseFloat(value) || 0;
    const safe = {
      left: px(style.paddingLeft),
      top: px(style.paddingTop),
      right: px(style.paddingRight),
      bottom: px(style.paddingBottom),
    };
    const ratio = window.devicePixelRatio;
    place = placeStage(px(style.width), px(style.height), safe, ratio);
    const { layout: stage, x, y, around } = place;
    const width = around.left + stage.width + around.right;
    const height = around.top + stage.height + around.bottom;
    if (width !== screen.width || height !== screen.height) screen = new PixelScreen(canvas, width, height);
    screen.setScale(stage.scale, ratio);
    canvas.style.left = `${x - around.left * stage.scale}px`;
    canvas.style.top = `${y - around.top * stage.scale}px`;
    Object.assign(touch.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${stage.width * stage.scale}px`,
      height: `${stage.height * stage.scale}px`,
    });
  }

  /** Where the mouse is over the stage, in the window's css px; null for a finger, or outside. */
  let mouse: { clientX: number; clientY: number } | null = null;

  /** The id of the pointer that plays, from its press to its release; null without one. */
  let held: number | null = null;

  /** In css px from the stage's top left. */
  function fromStage(e: { clientX: number; clientY: number }): [number, number] {
    const box = touch.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  }

  const history = new MinigameHistory(window.history, () => {
    // Null: the game already ended, maybe with the page hidden, where nothing may run.
    if (controller.endGame('cancelled', 'back')) changed();
  });
  history.clean();
  window.addEventListener('popstate', (e) => history.popped(e.state));

  function draw(): void {
    const { playing } = controller.view();
    history.sync(playing);
    if (element.hidden === playing) {
      element.hidden = !playing;
      // A pointer still down when a game ends has nothing to do in the next one.
      held = null;
      layout();
    }
    const { layout: stage, around } = place;
    const commands = controller.stageCommands(stage, around);
    if (!commands) return;
    screen.clear(resolveColor(STAGE_SCENE.fill));
    // The canvas starts at the window's corner, the commands at the stage's.
    screen.draw(commands.map((c) => ({ ...c, x: c.x + around.left, y: c.y + around.top })));
    // At every draw: the cards show and go under a mouse that doesn't move.
    const at = mouse && toStage(stage, ...fromStage(mouse));
    touch.style.cursor = at && controller.isStageTargetAt(at[0], at[1], stage) ? 'pointer' : '';
  }

  function input(event: StageInput): void {
    controller.stageInput(event, place.layout);
    // A move can come several times a frame, and the page is drawn at every one.
    if (event.kind !== 'move') changed();
  }

  const pointer = (kind: RawPointer['kind']) => (e: PointerEvent) => {
    mouse = e.pointerType === 'mouse' ? { clientX: e.clientX, clientY: e.clientY } : null;
    const [x, y] = fromStage(e);
    const raw = { kind, id: e.pointerId, primary: e.isPrimary, button: e.button, buttons: e.buttons, x, y };
    const next = trackPointer(held, raw, place.layout);
    held = next.held;
    if (next.input) {
      // Its moves and its release come here even outside the stage.
      if (kind === 'down') touch.setPointerCapture(e.pointerId);
      input(next.input);
    }
    // After the input: what was just put on the board waits for the knife. A finger that is lifted leaves it there.
    if (kind !== 'cancel' && e.isPrimary) controller.stageHover(stagePixel(place.layout, x, y), place.layout);
  };
  touch.addEventListener('pointerdown', pointer('down'));
  touch.addEventListener('pointermove', pointer('move'));
  touch.addEventListener('pointerup', pointer('up'));
  // The browser took the gesture, or something else took the pointer. After a release too, where it says nothing.
  touch.addEventListener('pointercancel', pointer('cancel'));
  touch.addEventListener('lostpointercapture', pointer('cancel'));
  touch.addEventListener('pointerleave', (e) => {
    mouse = null;
    if (e.pointerType === 'mouse') controller.stageHover(null, place.layout);
  });
  // A tap on the Back button hides the stage before the finger is up: without this, the browser would then
  // send the tap's click to the game's button under it.
  touch.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  window.addEventListener('keydown', (e) => {
    // `hidden` and not the controller: it is what the player sees.
    if (element.hidden || element.inert || !element.isConnected || !KEYS.has(e.key)) return;
    // The browser's own shortcuts (Alt+Left, Ctrl+1), and the debug panel's fields and buttons.
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const fields =
      e.key === 'Enter' || e.key === ' ' ? 'input, select, textarea, button, summary' : 'input, select, textarea';
    if (e.target instanceof Element && e.target.closest(fields)) return;
    e.preventDefault();
    // A key held down counts once: the Enter that chose the game doesn't also play it.
    if (!e.repeat) input({ kind: 'key', key: e.key });
  });

  function pause(): void {
    // Straight to the controller: `changed` would run the game, which has stopped.
    if (held !== null) controller.stageInput({ kind: 'cancel' }, place.layout);
    held = null;
    element.inert = true;
  }

  return { draw, layout, pause, element };
}

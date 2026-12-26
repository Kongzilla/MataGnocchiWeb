import type { StageInput } from '../controller';
import type { StageLayout } from './stage';
import { stagePixel, toStage } from './stage';

// Which pointer plays on the minigame stage (spec 9.8): the one that pressed it, until it is let go. Inside
// or outside the stage, so that a drag that leaves it isn't stuck.

/** What the browser says of a pointer: the parts that matter here. `x`, `y`: css px from the stage's top left. */
export interface RawPointer {
  /** `cancel`: the browser took the gesture, or the element lost the pointer. */
  kind: 'down' | 'move' | 'up' | 'cancel';
  id: number;
  primary: boolean;
  button: number;
  buttons: number;
  x: number;
  y: number;
}

/** `held`: the id of the pointer that plays, or null. `input` is what the game hears, null for nothing. */
export function trackPointer(
  held: number | null,
  e: RawPointer,
  layout: StageLayout,
): { held: number | null; input: StageInput | null } {
  if (e.kind === 'down') {
    // One finger, or the mouse's main button. The same pointer pressing again: its release was lost.
    const plays = e.primary && e.button === 0 && (held === null || held === e.id);
    const at = plays ? toStage(layout, e.x, e.y) : null;
    return at ? { held: e.id, input: { kind: 'down', x: at[0], y: at[1] } } : { held, input: null };
  }
  if (held !== e.id) return { held, input: null };
  // Moving with its button up: it was let go where the page couldn't see it.
  if (e.kind === 'cancel' || (e.kind === 'move' && (e.buttons & 1) === 0)) {
    return { held: null, input: { kind: 'cancel' } };
  }
  const [x, y] = stagePixel(layout, e.x, e.y);
  return { held: e.kind === 'up' ? null : held, input: { kind: e.kind, x, y } };
}

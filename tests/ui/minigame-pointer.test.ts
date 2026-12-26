import { describe, expect, it } from 'vitest';
import type { StageInput } from '../../src/ui/controller';
import { trackPointer } from '../../src/ui/minigame/pointer';
import type { RawPointer } from '../../src/ui/minigame/pointer';
import type { StageLayout } from '../../src/ui/minigame/stage';

// Which pointer plays on the stage (milestone 12): the one that pressed it, until it is let go, wherever it goes.

const LAYOUT: StageLayout = { orientation: 'upright', width: 120, height: 208, scale: 3 };

/** A finger, or the mouse's main button, at stage pixel (x, y). */
const event = (kind: RawPointer['kind'], x: number, y: number, more: Partial<RawPointer> = {}): RawPointer => ({
  kind,
  id: 1,
  primary: true,
  button: 0,
  buttons: kind === 'down' || kind === 'move' ? 1 : 0,
  x: x * LAYOUT.scale,
  y: y * LAYOUT.scale,
  ...more,
});

/** What the game hears of these events, one after the other. */
function inputs(...events: RawPointer[]): (StageInput | null)[] {
  let held: number | null = null;
  return events.map((e) => {
    const next = trackPointer(held, e, LAYOUT);
    held = next.held;
    return next.input;
  });
}

describe('the pointer that plays', () => {
  it('a drag goes on outside the stage and its release counts there', () => {
    expect(inputs(event('down', 10, 20), event('move', 130, 20), event('up', -5, 250))).toEqual([
      { kind: 'down', x: 10, y: 20 },
      { kind: 'move', x: 130, y: 20 },
      { kind: 'up', x: -5, y: 250 },
    ]);
  });

  it('a second finger neither plays nor ends the drag', () => {
    const second = { id: 2, primary: false };
    const heard = inputs(
      event('down', 10, 20),
      event('down', 50, 50, second),
      event('move', 60, 60, second),
      event('up', 60, 60, second),
      event('cancel', 60, 60, second),
      event('move', 12, 20),
    );
    expect(heard).toEqual([{ kind: 'down', x: 10, y: 20 }, null, null, null, null, { kind: 'move', x: 12, y: 20 }]);
  });

  it('a second finger alone on the stage, or another button, does not play', () => {
    expect(inputs(event('down', 10, 20, { primary: false }), event('down', 10, 20, { button: 2 }))).toEqual([
      null,
      null,
    ]);
  });

  it('a taken gesture cancels, and the lost capture that follows gives nothing', () => {
    expect(inputs(event('down', 10, 20), event('cancel', 0, 0), event('cancel', 0, 0))).toEqual([
      { kind: 'down', x: 10, y: 20 },
      { kind: 'cancel' },
      null,
    ]);
    expect(inputs(event('down', 10, 20), event('up', 10, 20), event('cancel', 10, 20)).at(-1)).toBeNull();
  });

  it('a move with the button no longer down cancels: its release was lost', () => {
    const down = event('down', 10, 20);
    expect(inputs(down, event('move', 11, 20, { buttons: 0 }), event('move', 12, 20))).toEqual([
      { kind: 'down', x: 10, y: 20 },
      { kind: 'cancel' },
      null,
    ]);
    expect(inputs(down, event('move', 11, 20, { buttons: 2 }))[1]).toEqual({ kind: 'cancel' });
  });

  it('a press after a lost release plays again', () => {
    expect(inputs(event('down', 10, 20), event('down', 30, 40))[1]).toEqual({ kind: 'down', x: 30, y: 40 });
  });

  it("a mouse passing over isn't an input", () => {
    expect(inputs(event('move', 10, 20, { buttons: 0 }), event('up', 10, 20))).toEqual([null, null]);
  });

  it("a press outside the stage isn't one, nor the drag that follows", () => {
    expect(inputs(event('down', -1, 20), event('move', 10, 20), event('up', 10, 20))).toEqual([null, null, null]);
    expect(inputs(event('down', 120, 20), event('down', 10, 208))).toEqual([null, null]);
  });
});

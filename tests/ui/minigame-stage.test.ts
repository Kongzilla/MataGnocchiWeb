import { describe, expect, it } from 'vitest';
import { STAGE_SIZE } from '../../src/ui/constants';
import { stageLayout, toStage } from '../../src/ui/minigame/stage';

// The minigame stage (milestone 11, decision 1a): a fixed pixel stage, upright or sideways, at the
// largest whole scale that fits.

describe('the stage layout', () => {
  it('is upright on a phone held upright, sideways on a wide window', () => {
    expect(stageLayout(390, 750, 3)).toEqual({ orientation: 'upright', width: 120, height: 208, scale: 3 });
    expect(stageLayout(844, 390, 3)).toEqual({ orientation: 'sideways', width: 208, height: 120, scale: 3 });
  });

  it('takes the largest whole number of display pixels per stage pixel that fits', () => {
    expect(stageLayout(1920, 1080, 1).scale).toBe(9);
    expect(stageLayout(1280, 720, 1).scale).toBe(6);
    // 2.5 css px of a 2× display: 5 display pixels, a whole number.
    expect(stageLayout(300, 600, 2).scale).toBe(2.5);
  });

  it('never goes below one display pixel per stage pixel', () => {
    expect(stageLayout(60, 100, 1).scale).toBe(1);
    expect(stageLayout(60, 100, 2).scale).toBe(0.5);
  });
});

describe('a point on the stage', () => {
  it('maps the corners of the box to the corner pixels, and nothing outside it', () => {
    const layout = stageLayout(390, 750, 3);
    const [w, h] = STAGE_SIZE.upright;
    expect(toStage(layout, 0, 0)).toEqual([0, 0]);
    expect(toStage(layout, w * 3 - 0.01, h * 3 - 0.01)).toEqual([w - 1, h - 1]);
    expect(toStage(layout, 31, 62)).toEqual([10, 20]);
    expect(toStage(layout, -1, 10)).toBeNull();
    expect(toStage(layout, 10, h * 3)).toBeNull();
  });
});

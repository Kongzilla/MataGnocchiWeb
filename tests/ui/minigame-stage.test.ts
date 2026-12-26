import { describe, expect, it } from 'vitest';
import { STAGE_SIZE } from '../../src/ui/constants';
import { placeStage, stageLayout, stagePixel, toStage } from '../../src/ui/minigame/stage';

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

describe('the stage in the page', () => {
  const NO_SAFE_AREA = { left: 0, top: 0, right: 0, bottom: 0 };

  it('is in the middle, and the room around it reaches every edge', () => {
    // 120×208 at ×3 in 390×844: 15 px on the sides, 110 above and below.
    const { layout, x, y, around } = placeStage(390, 844, NO_SAFE_AREA, 3);
    expect(layout).toEqual(stageLayout(390, 844, 3));
    expect([x, y]).toEqual([15, 110]);
    expect(around).toEqual({ left: 5, right: 5, top: 37, bottom: 37 });
  });

  it('keeps the stage out of the safe areas, but not the room', () => {
    const { layout, x, y, around } = placeStage(390, 844, { left: 0, top: 60, right: 0, bottom: 30 }, 3);
    expect(layout.scale).toBe(3);
    expect(y).toBe(60 + (844 - 90 - 208 * 3) / 2);
    expect(x).toBe(15);
    expect(around.top * 3).toBeGreaterThanOrEqual(y);
    expect(around.bottom * 3).toBeGreaterThanOrEqual(844 - y - 208 * 3);
  });

  it('starts on a whole display pixel', () => {
    for (const dpr of [1, 1.25, 2, 2.625, 3])
      for (const width of [1265, 1280, 411.4]) {
        const { x, y } = placeStage(width, 731, NO_SAFE_AREA, dpr);
        for (const at of [x, y]) expect(Math.abs(at * dpr - Math.round(at * dpr))).toBeLessThan(1e-6);
      }
  });

  it('has nothing around it in a window smaller than the stage', () => {
    expect(placeStage(60, 100, NO_SAFE_AREA, 1).around).toEqual(NO_SAFE_AREA);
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

describe('a point outside the stage', () => {
  it('has its stage pixel too, for a drag that goes on out there', () => {
    const layout = stageLayout(390, 750, 3);
    expect(stagePixel(layout, 31, 62)).toEqual([10, 20]);
    expect(stagePixel(layout, -1, 624)).toEqual([-1, 208]);
    expect(toStage(layout, -1, 624)).toBeNull();
  });
});

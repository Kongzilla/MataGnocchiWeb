import { describe, expect, it } from 'vitest';
import {
  BUTTON_ROW,
  MAIN_BUTTONS,
  PAGE_GAP,
  PAGE_PADDING,
  PANEL_CHROME,
  PANEL_GAP,
  SCREEN_BORDER,
  TILE_GAP,
  TILE_HEIGHT,
  TILE_HEIGHT_MAX,
} from '../../src/ui/constants';
import { pageLayout } from '../../src/ui/layout';

// The size of the screen and the place of the controls (spec 7.1, 9.0), on the windows of
// docs/mobile-app.md.

// [window w, h, dpr, beside, screen width with its borders]
const CASES = [
  [320, 460, 2, false, 168],
  [320, 548, 2, false, 248],
  [360, 560, 3, false, 275],
  [360, 700, 3, false, 328],
  [375, 553, 2, false, 248],
  [375, 647, 2, false, 328],
  [390, 664, 3, false, 328],
  [390, 763, 3, false, 381],
  [412, 830, 2.625, false, 374],
  [430, 850, 3, false, 427],
  [568, 320, 2, true, 248],
  [667, 375, 2, true, 328],
  [780, 360, 3, true, 381],
  [1280, 900, 1, true, 808],
] as const;

describe('pageLayout (9.0)', () => {
  it.each(CASES)('%i×%i at %f', (w, h, dpr, beside, screen) => {
    const l = pageLayout(w, h, dpr);
    expect(l.beside).toBe(beside);
    expect(Math.round(160 * l.scale + (l.sideBorders ? 8 : 0))).toBe(screen);
    expect(l.scale * dpr).toBeCloseTo(Math.round(l.scale * dpr), 6);
  });

  it('never overflows sideways, never under ×1, for every size and ratio', () => {
    for (const dpr of [1, 1.25, 1.5, 2, 2.625, 3, 3.5])
      for (let w = 320; w <= 1000; w += 7)
        for (let h = 300; h <= 1000; h += 13) {
          const l = pageLayout(w, h, dpr);
          expect(l.scale).toBeGreaterThanOrEqual(1);
          expect(160 * l.scale).toBeLessThanOrEqual(w + 1e-6);
        }
  });

  it('tiles as tall as the free room allows, never at the expense of the screen', () => {
    // Most phones have room to spare; the smallest keep the smallest tiles.
    expect(pageLayout(412, 830, 2.625).tileHeight).toBe(TILE_HEIGHT_MAX);
    expect(pageLayout(390, 664, 3).tileHeight).toBe(TILE_HEIGHT_MAX);
    expect(pageLayout(1280, 900, 1).tileHeight).toBe(TILE_HEIGHT_MAX);
    expect(pageLayout(320, 460, 2).tileHeight).toBe(TILE_HEIGHT);
    expect(pageLayout(568, 320, 2).tileHeight).toBe(TILE_HEIGHT);
    // In between: the room left is shared by the two rows.
    expect(pageLayout(667, 330, 2).tileHeight).toBe(81);
  });

  it('two rows of tiles taller than the smallest always fit without scrolling', () => {
    for (let w = 320; w <= 1000; w += 7)
      for (let h = 300; h <= 1000; h += 13) {
        const { beside, scale, tileHeight } = pageLayout(w, h, 3);
        expect(tileHeight).toBeGreaterThanOrEqual(TILE_HEIGHT);
        expect(tileHeight).toBeLessThanOrEqual(TILE_HEIGHT_MAX);
        if (tileHeight === TILE_HEIGHT) continue;
        const screen = beside ? 0 : 144 * scale + 2 * SCREEN_BORDER + PAGE_GAP;
        const menu = PANEL_CHROME + BUTTON_ROW + PANEL_GAP + 2 * tileHeight + TILE_GAP;
        expect(2 * PAGE_PADDING + screen + MAIN_BUTTONS + PAGE_GAP + menu, `${w}x${h}`).toBeLessThanOrEqual(h);
      }
  });

  it('leaves the side borders out only where they do not fit', () => {
    expect(pageLayout(430, 850, 3).sideBorders).toBe(false);
    expect(pageLayout(390, 763, 3).sideBorders).toBe(true);
  });

  it('compact stats only where the full rows do not fit', () => {
    expect(pageLayout(390, 763, 3).compactStats).toBe(true);
    expect(pageLayout(1280, 900, 1).compactStats).toBe(false);
  });
});

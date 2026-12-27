import { describe, expect, it } from 'vitest';
import {
  BUTTON_ROW,
  MAIN_BUTTONS,
  PAGE_GAP,
  PAGE_PADDING,
  PANEL_CHROME,
  PANEL_GAP,
  QUEUE_FRAME,
  SCREEN_BORDER,
  TILE_GAP,
  TILE_HEIGHT,
  TILE_HEIGHT_MAX,
} from '../../src/ui/constants';
import { pageLayout, statsHeight } from '../../src/ui/layout';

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

  it.each([
    [412, 830, 2.625, 3],
    [412, 915, 2.625, 3],
    [430, 932, 3, 3],
    [768, 1024, 2, 3],
    [1280, 900, 1, 3],
    [1366, 650, 1, 3],
    [320, 460, 2, 4],
    [360, 700, 3, 4],
    [375, 647, 2, 4],
    [390, 664, 3, 4],
    [390, 763, 3, 4],
    [430, 850, 3, 4],
    [568, 320, 2, 4],
    [780, 360, 3, 4],
  ])('%i×%i at %f: %i categories per row (9.3)', (w, h, dpr, columns) => {
    expect(pageLayout(w, h, dpr).categoryColumns).toBe(columns);
  });

  it('as many categories per row for every pet; where there are 3, three rows of tiles fit without scrolling', () => {
    const counts = { 3: 0, 4: 0 };
    for (const dpr of [1, 2, 2.625, 3])
      for (let w = 320; w <= 1000; w += 7)
        for (let h = 300; h <= 1000; h += 13) {
          const columns = pageLayout(w, h, dpr).categoryColumns;
          counts[columns] += 1;
          for (const frame of [false, true]) {
            const l = pageLayout(w, h, dpr, frame);
            if (l.categoryColumns !== columns) expect.fail(`${w}x${h} at ${dpr}: the pet changes the columns`);
            if (columns === 4) continue;
            const screen = l.beside ? 0 : 144 * l.scale + 2 * SCREEN_BORDER + PAGE_GAP;
            const around = 2 * PAGE_PADDING + screen + MAIN_BUTTONS + PAGE_GAP + (frame ? QUEUE_FRAME + PAGE_GAP : 0);
            const menu = PANEL_CHROME + BUTTON_ROW + PANEL_GAP + 3 * l.tileHeight + 2 * TILE_GAP;
            if (around + menu > h) expect.fail(`${w}x${h} at ${dpr}: the third row scrolls`);
          }
        }
    expect(Math.min(counts[3], counts[4])).toBeGreaterThan(0);
  });

  it('tiles as tall as three rows allow, where the categories take three', () => {
    expect(pageLayout(412, 830, 2.625, true).tileHeight).toBe(83);
    expect(pageLayout(412, 830, 2.625).tileHeight).toBe(TILE_HEIGHT_MAX);
  });

  // The queue frame (9.1), from the adult cake.
  it.each(CASES)('%i×%i at %f: the frame leaves the screen its size, and room for one row of tiles', (w, h, dpr) => {
    const without = pageLayout(w, h, dpr);
    const l = pageLayout(w, h, dpr, true);
    expect({ ...l, compactStats: null, tileHeight: null }).toEqual({
      ...without,
      compactStats: null,
      tileHeight: null,
    });
    const screen = l.beside ? 0 : 144 * l.scale + 2 * SCREEN_BORDER + PAGE_GAP;
    const oneRow = PANEL_CHROME + BUTTON_ROW + PANEL_GAP + TILE_HEIGHT;
    const used = 2 * PAGE_PADDING + screen + MAIN_BUTTONS + PAGE_GAP + QUEUE_FRAME + PAGE_GAP + oneRow;
    expect(Math.floor(used)).toBeLessThanOrEqual(h);
  });

  it('the frame only takes a step of scale where not even one row of tiles would be left', () => {
    let smaller = 0;
    for (const dpr of [1, 2, 2.625, 3])
      for (let w = 320; w <= 1000; w += 7)
        for (let h = 300; h <= 1000; h += 13) {
          const without = pageLayout(w, h, dpr);
          const l = pageLayout(w, h, dpr, true);
          expect(l.scale).toBeLessThanOrEqual(without.scale);
          if (l.scale === without.scale) continue;
          smaller += 1;
          const oneRow = PANEL_CHROME + BUTTON_ROW + PANEL_GAP + TILE_HEIGHT;
          const around = 2 * PAGE_PADDING + MAIN_BUTTONS + 3 * PAGE_GAP + QUEUE_FRAME + 2 * SCREEN_BORDER;
          expect(around + oneRow + 144 * without.scale, `${w}x${h}`).toBeGreaterThan(h);
        }
    expect(smaller).toBeGreaterThan(0);
  });

  it('with the frame, the tiles and the stats screen fit the room that is left', () => {
    expect(pageLayout(390, 664, 3).tileHeight).toBe(TILE_HEIGHT_MAX);
    expect(pageLayout(390, 664, 3, true).tileHeight).toBe(TILE_HEIGHT);
    expect(pageLayout(412, 915, 2.625, true).tileHeight).toBe(TILE_HEIGHT_MAX);
    expect(pageLayout(412, 915, 2.625).compactStats).toBe(false);
    expect(pageLayout(412, 915, 2.625, true).compactStats).toBe(true);
  });

  it('leaves the side borders out only where they do not fit', () => {
    expect(pageLayout(430, 850, 3).sideBorders).toBe(false);
    expect(pageLayout(390, 763, 3).sideBorders).toBe(true);
  });

  it('the stats screen counts its rows, Fame from the adult cake, and its two lines (9.2)', () => {
    expect(statsHeight(false)).toBe(452);
    expect(statsHeight(true)).toBe(494);
  });

  it.each([false, true])('full-size stats from exactly their height on (queue frame: %s)', (frame) => {
    // Wider than tall: the controls are beside the screen, so the column's height is the window's.
    const around = 2 * PAGE_PADDING + MAIN_BUTTONS + PAGE_GAP + (frame ? QUEUE_FRAME + PAGE_GAP : 0);
    const height = around + statsHeight(frame);
    expect(pageLayout(1280, height, 1, frame).compactStats).toBe(false);
    expect(pageLayout(1280, height - 1, 1, frame).compactStats).toBe(true);
  });

  it('compact stats only where the full rows do not fit', () => {
    expect(pageLayout(390, 763, 3).compactStats).toBe(true);
    expect(pageLayout(1280, 900, 1).compactStats).toBe(false);
  });
});

import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../render/constants';
import {
  BUTTON_ROW,
  CATEGORY_COLUMNS,
  COLUMN_MIN,
  MAIN_BUTTONS,
  PAGE_GAP,
  PAGE_PADDING,
  PANEL_CHROME,
  PANEL_GAP,
  QUEUE_FRAME,
  SCREEN_BORDER,
  SMALL_SCREEN_SCALE,
  STATS,
  TILE_GAP,
  TILE_HEIGHT,
  TILE_HEIGHT_MAX,
  WIDE_LAYOUT_MIN_WIDTH,
} from './constants';

export interface PageLayout {
  /** The controls are beside the screen, not below it. */
  beside: boolean;
  /** CSS pixels per logical pixel: a whole number of the display's own pixels. */
  scale: number;
  /** The screen's left and right borders fit in the window. */
  sideBorders: boolean;
  /** The stats screen is drawn one size smaller (9.2). */
  compactStats: boolean;
  /** The menu's tiles, in CSS pixels: as tall as the room left allows, from TILE_HEIGHT to TILE_HEIGHT_MAX. */
  tileHeight: number;
  /** The menu's categories per row (9.3): from the window alone, never the pet, so no tile moves at the adult cake. */
  categoryColumns: 3 | 4;
}

/** Absorbs rounding errors where a size is exactly a whole number of display pixels. */
const EPSILON = 1e-9;

/** The open menu around its tiles: the frame, the title row, and the gaps between this many rows. */
function menuAround(rows: number): number {
  return PANEL_CHROME + BUTTON_ROW + PANEL_GAP + (rows - 1) * TILE_GAP;
}

/** The room around the screen when the controls are below it, with this many rows of tiles. */
function roomBelow(rows: number): number {
  const menu = menuAround(rows) + rows * TILE_HEIGHT;
  return 2 * PAGE_PADDING + 2 * SCREEN_BORDER + PAGE_GAP + MAIN_BUTTONS + PAGE_GAP + menu;
}

/**
 * The height of the stats screen at its normal size (9.2), its frame included. Fame's row and the queue frame come with
 * the same birthday cake (8.5) and go with the next egg.
 */
export function statsHeight(queueFrame: boolean): number {
  const { row, gap, line, lines, rows, rowsWithFame } = STATS;
  const shown = queueFrame ? rowsWithFame : rows;
  return PANEL_CHROME + shown * row + lines * line + (shown + lines - 1) * gap;
}

/** Where the controls go, the screen's scale and the height left for the open panel. */
function place(width: number, height: number, dpr: number, queueFrame: boolean) {
  const frame = queueFrame ? QUEUE_FRAME + PAGE_GAP : 0;
  /** The largest scale up to this one that is a whole number of display pixels. */
  const step = (scale: number) => Math.floor(scale * dpr + EPSILON) / dpr;
  /** The smallest one from this scale up. */
  const stepUp = (scale: number) => Math.ceil(scale * dpr - EPSILON) / dpr;

  const beside = width > height || width >= WIDE_LAYOUT_MIN_WIDTH;
  let scale: number;
  if (beside) {
    const availableWidth = width - 2 * PAGE_PADDING - PAGE_GAP - COLUMN_MIN - 2 * SCREEN_BORDER;
    const availableHeight = height - 2 * PAGE_PADDING - 2 * SCREEN_BORDER;
    scale = step(Math.min(availableWidth / SCREEN_WIDTH, availableHeight / SCREEN_HEIGHT));
  } else {
    // The whole width counts: without its side borders, the screen may reach the next size.
    const byWidth = step(width / SCREEN_WIDTH);
    const byHeight = (rows: number) => step((height - roomBelow(rows)) / SCREEN_HEIGHT);
    scale = Math.min(byWidth, byHeight(2));
    const least = stepUp(SMALL_SCREEN_SCALE);
    if (scale < least) scale = Math.max(scale, Math.min(least, byWidth, byHeight(1)));
    if (queueFrame) scale = Math.min(scale, step((height - roomBelow(1) - frame) / SCREEN_HEIGHT));
  }
  scale = Math.max(scale, stepUp(1));

  const screenHeight = SCREEN_HEIGHT * scale + 2 * SCREEN_BORDER;
  const panelHeight =
    height - 2 * PAGE_PADDING - MAIN_BUTTONS - PAGE_GAP - frame - (beside ? 0 : screenHeight + PAGE_GAP);
  return { beside, scale, panelHeight };
}

/**
 * Where the controls go and how big the screen is (spec 7.1, 9.0), from the window without its safe
 * areas, in CSS pixels, and the display's pixel ratio. The queue frame (9.1) takes its room from the
 * menu, not from the screen, as long as one row of tiles is left.
 */
export function pageLayout(width: number, height: number, dpr: number, queueFrame = false): PageLayout {
  const { beside, scale, panelHeight } = place(width, height, dpr, queueFrame);
  // Measured with the queue frame there, for every pet.
  const threeRows = place(width, height, dpr, true).panelHeight >= menuAround(3) + 3 * TILE_HEIGHT;
  const rows = threeRows ? 3 : 2;
  const tileHeight = Math.floor((panelHeight - menuAround(rows)) / rows);
  return {
    beside,
    scale,
    sideBorders: SCREEN_WIDTH * scale + 2 * SCREEN_BORDER <= width,
    compactStats: panelHeight < statsHeight(queueFrame),
    tileHeight: Math.max(TILE_HEIGHT, Math.min(TILE_HEIGHT_MAX, tileHeight)),
    categoryColumns: threeRows ? CATEGORY_COLUMNS.usual : CATEGORY_COLUMNS.small,
  };
}

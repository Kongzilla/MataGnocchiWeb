import type { PaletteKey, Recolor } from '../render/palette';
import type { BarStat } from '../sim';
import { BAR_SEGMENTS } from './constants';

/** One segment of a stat bar (spec 2): full, half-filled (x.5) or empty. */
export type Segment = 'full' | 'half' | 'empty';

export const SEGMENT_SPRITES: Readonly<Record<Segment, string>> = {
  full: 'bar.full',
  half: 'bar.half',
  empty: 'bar.empty',
};

/** The 5 segments showing a 0–5 value: 2.5 is two full, one half, two empty. */
export function barSegments(value: number): Segment[] {
  const out: Segment[] = [];
  for (let i = 0; i < BAR_SEGMENTS; i++) out.push(value >= i + 1 ? 'full' : value >= i + 0.5 ? 'half' : 'empty');
  return out;
}

export interface StatRow {
  stat: BarStat;
  label: string;
  /** Icon sprite id (spec 2). */
  icon: string;
  /** Fill color of the bar segments. */
  fill: PaletteKey;
}

/** Every 0–5 stat, in the order of spec 2, with its icon and bar color. */
export const STAT_ROWS: readonly StatRow[] = [
  { stat: 'health', label: 'Health', icon: 'icon.health', fill: 'l' },
  { stat: 'hunger', label: 'Hunger', icon: 'icon.hunger', fill: 'o' },
  { stat: 'happiness', label: 'Happiness', icon: 'icon.happiness', fill: 'u' },
  { stat: 'hygiene', label: 'Hygiene', icon: 'icon.hygiene', fill: 'c' },
  { stat: 'energy', label: 'Energy', icon: 'icon.energy', fill: 'y' },
  { stat: 'fitness', label: 'Fitness', icon: 'icon.fitness', fill: 'r' },
  { stat: 'intelligence', label: 'Intelligence', icon: 'icon.intelligence', fill: 'm' },
  { stat: 'art', label: 'Art', icon: 'icon.art', fill: 'p' },
];

export function statRow(stat: BarStat): StatRow {
  return STAT_ROWS.find((r) => r.stat === stat)!;
}

/** The segment sprites are filled with green ('l'): other stats swap it for their own color. */
export function barRecolor(stat: BarStat): Recolor | null {
  const { fill } = statRow(stat);
  return fill === 'l' ? null : { l: fill };
}

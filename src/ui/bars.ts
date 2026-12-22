import type { PaletteKey, Recolor } from '../render/palette';
import { STAT_MAX, energyCap, happinessCap, hungerMax, illnessCap } from '../sim';
import type { BarStat, GameState } from '../sim';
import { BAR_SEGMENTS } from './constants';

/**
 * One segment of a stat bar (spec 2, 9.1, 9.2): full, half-filled (x.5) or empty; above a
 * conditional cap the empty part is greyed (`locked`, `halfLocked`); a hard cap at x.5 ends the
 * bar with a half-wide segment (`endFull`, `endEmpty`), and the segments above a hard cap are
 * not drawn (`none`).
 */
export type Segment = 'full' | 'half' | 'empty' | 'locked' | 'halfLocked' | 'endFull' | 'endEmpty' | 'none';

export const SEGMENT_SPRITES: Readonly<Record<Exclude<Segment, 'none'>, string>> = {
  full: 'bar.full',
  half: 'bar.half',
  empty: 'bar.empty',
  locked: 'bar.locked',
  halfLocked: 'bar.half.locked',
  endFull: 'bar.end.full',
  endEmpty: 'bar.end.empty',
};

/**
 * The caps a bar shows. `hard`: the stat can't go above it (the Energy cap, the anorexic Hunger cap, the illness's):
 * the segments above it are not drawn. `soft`: gains are capped there but some sources go past
 * (the depressive and hyperphagic Happiness caps, whole numbers): the empty part above it is grey.
 * Missing means 5 (no cap).
 */
export interface BarCaps {
  hard?: number;
  soft?: number;
}

/** The caps of a stat's bar for this pet (4.2, 4.3, 4.5, 4.10, 6). The illness's hard cap comes on top of the type's soft one. */
export function barCaps(s: GameState, stat: BarStat): BarCaps {
  switch (stat) {
    case 'energy':
      return { hard: energyCap(s) };
    case 'hunger':
      return { hard: hungerMax(s) };
    case 'hygiene':
      return { hard: illnessCap(s, 'hygiene') };
    case 'happiness':
      return { hard: illnessCap(s, 'happiness'), soft: happinessCap(s.petType) };
    default:
      return {};
  }
}

/** The 5 segments showing a 0–5 value: 2.5 is two full, one half, two empty. */
export function barSegments(value: number, caps: BarCaps = {}): Segment[] {
  const hard = caps.hard ?? STAT_MAX;
  const soft = caps.soft ?? STAT_MAX;
  const out: Segment[] = [];
  for (let i = 0; i < BAR_SEGMENTS; i++) {
    if (hard <= i) out.push('none');
    else if (hard < i + 1) out.push(value >= hard ? 'endFull' : 'endEmpty');
    else if (value >= i + 1) out.push('full');
    else if (value >= i + 0.5) out.push(soft <= i + 0.5 ? 'halfLocked' : 'half');
    else out.push(soft <= i ? 'locked' : 'empty');
  }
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
  { stat: 'fame', label: 'Fame', icon: 'icon.fame', fill: 't' },
];

export function statRow(stat: BarStat): StatRow {
  return STAT_ROWS.find((r) => r.stat === stat)!;
}

/** The segment sprites are filled with green ('l'): other stats swap it for their own color. */
export function barRecolor(stat: BarStat): Recolor | null {
  const { fill } = statRow(stat);
  return fill === 'l' ? null : { l: fill };
}

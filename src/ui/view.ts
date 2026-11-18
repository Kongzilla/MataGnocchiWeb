import { ageYears } from '../sim';
import type { BarStat, GameState } from '../sim';
import { STAT_ROWS, barSegments } from './bars';
import type { Segment } from './bars';
import { mainButtons } from './nav';
import type { MainButtons, Nav } from './nav';

// What the HTML controls show (the buttons under the screen and the open panel), as plain data.
// The DOM glue renders it; the tests read it.

export interface StatRowView {
  stat: BarStat;
  label: string;
  icon: string;
  segments: Segment[];
}

/** The stats screen (9.2): a bar for every 0–5 stat, Age as a number, Money as a coin count. */
export interface StatsView {
  kind: 'stats';
  rows: StatRowView[];
  ageYears: number;
  money: number;
}

export type PanelView = StatsView | null;

export interface ControlsView {
  buttons: MainButtons;
  /** Which of the main buttons is open, for its pressed look. */
  open: 'stats' | 'menu' | null;
  panel: PanelView;
}

export function statsView(s: GameState): StatsView {
  return {
    kind: 'stats',
    rows: STAT_ROWS.map(({ stat, label, icon }) => ({ stat, label, icon, segments: barSegments(s.stats[stat]) })),
    ageYears: ageYears(s),
    money: s.stats.money,
  };
}

export function controlsView(s: GameState, nav: Nav, _now: number): ControlsView {
  return {
    buttons: mainButtons(s),
    open: nav.screen === 'main' ? null : nav.screen,
    panel: nav.screen === 'stats' ? statsView(s) : null,
  };
}

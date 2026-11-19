import { ageYears } from '../sim';
import type { BarStat, GameState } from '../sim';
import { STAT_ROWS, barSegments } from './bars';
import type { Segment } from './bars';
import { ACTION_ICONS, ACTION_LABELS, category, categoryViews, itemViews } from './menu';
import type { CategoryView, MenuItemView } from './menu';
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

/** The actions menu (9.3): the six categories. */
export interface CategoriesView {
  kind: 'categories';
  categories: CategoryView[];
}

/** The actions menu (9.3): one category's items. */
export interface ItemsView {
  kind: 'items';
  category: { label: string; icon: string };
  items: MenuItemView[];
}

export type PanelView = StatsView | CategoriesView | ItemsView | null;

export interface ControlsView {
  buttons: MainButtons;
  /** While busy: the action that Cancel stops (5.1). */
  busy: { label: string; icon: string } | null;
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

function panelView(s: GameState, nav: Nav, now: number): PanelView {
  switch (nav.screen) {
    case 'main':
      return null;
    case 'stats':
      return statsView(s);
    case 'menu': {
      if (nav.category === null) return { kind: 'categories', categories: categoryViews(s, now) };
      const c = category(nav.category);
      return { kind: 'items', category: { label: c.label, icon: c.icon }, items: itemViews(s, now, nav.category) };
    }
  }
}

export function controlsView(s: GameState, nav: Nav, now: number): ControlsView {
  const a = s.action;
  return {
    buttons: mainButtons(s),
    busy: a ? { label: ACTION_LABELS[a.id], icon: ACTION_ICONS[a.id] } : null,
    open: nav.screen === 'main' ? null : nav.screen,
    panel: panelView(s, nav, now),
  };
}

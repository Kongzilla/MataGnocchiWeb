import {
  ageYears,
  birthdayProgress,
  inCoffeeHaste,
  isImmune,
  isPerfumed,
  isProtected,
  statShown,
  workoutCutState,
} from '../sim';
import type { BarStat, GameState } from '../sim';
import { STAT_ROWS, barCaps, barSegments } from './bars';
import type { Segment } from './bars';
import { formatMoney } from './format';
import { category, categoryViews, itemViews, runningAction } from './menu';
import type { CategoryView, MenuItemView } from './menu';
import { mainButtons } from './nav';
import type { CategoryId, MainButtons, Nav } from './nav';
import { queueView } from './queue';
import type { QueueOptions, QueueView } from './queue';

// What the HTML controls show (the buttons under the screen and the open panel), as plain data.
// The DOM glue renders it; the tests read it.

export interface StatRowView {
  stat: BarStat;
  label: string;
  icon: string;
  segments: Segment[];
  /** Small icons beside the bar, for the effects on this stat that are running (9.2), in their order. */
  badges: readonly StatBadge[];
  /** A thin line under it: it ends the group of the five needs (9.2). Another one comes before the count rows. */
  lineAfter: boolean;
}

export interface StatBadge {
  icon: string;
  /** Its name, for screen readers and as a tooltip. */
  label: string;
}

/** The skull of an ill pet, by the Health bar (9.2) and on the tiles that heal it (9.3). */
export const ILL_BADGE: StatBadge = { icon: 'icon.ill', label: 'Ill: needs the doctor or the hospital' };

/** A stats screen row shown as a number (9.2): Money in coins, then Age in years. */
export interface CountRowView {
  id: 'age' | 'money';
  label: string;
  icon: string;
  /** The number and its unit, as shown: "31 years", "12 coins". */
  value: string;
  /** The bare number, for the tests and the menu's money (9.3). */
  amount: number;
  /**
   * Age only: the birthday bar under the number (9.2), how far toward the next birthday cake, 0 to
   * 1 (`birthdayProgress`). Null for Money, and once every cake has played.
   */
  birthday: number | null;
}

/** The stats screen (9.2): a bar for every 0–5 stat, then the count rows in their order. */
export interface StatsView {
  kind: 'stats';
  rows: StatRowView[];
  counts: CountRowView[];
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
  /** The pet's money, shown with a coin at the right of the title when an item has a price; else null. */
  balance: number | null;
}

/** The items of one category, and the money in its title when any of them costs something (9.3). */
export function itemsPanel(s: GameState, now: number, id: CategoryId): ItemsView {
  const c = category(id);
  const items = itemViews(s, now, id);
  const priced = items.some((item) => item.price !== null);
  return { kind: 'items', category: { label: c.label, icon: c.icon }, items, balance: priced ? s.stats.money : null };
}

export type PanelView = StatsView | CategoriesView | ItemsView | null;

export interface ControlsView {
  buttons: MainButtons;
  /** While busy: the action that Cancel stops (5.1). */
  busy: { label: string; icon: string } | null;
  /** The queue frame (9.1), from the adult cake; null before it. */
  queue: QueueView | null;
  /** A minigame is on (9.8): its stage covers the page, controls included. */
  playing: boolean;
  /** Which of the main buttons is open, for its pressed look. */
  open: 'stats' | 'menu' | null;
  panel: PanelView;
  /** The card telling iPhone players how to install the game, under the waiting egg (9.7). */
  installCard: boolean;
}

export function statsView(s: GameState, now: number): StatsView {
  return {
    kind: 'stats',
    rows: STAT_ROWS.filter(({ stat }) => statShown(s, stat)).map(({ stat, label, icon }) => ({
      stat,
      label,
      icon,
      segments: barSegments(s.stats[stat], barCaps(s, stat)),
      badges: statBadges(s, stat, now),
      lineAfter: stat === 'energy',
    })),
    counts: [moneyRow(s.stats.money), ageRow(ageYears(s), birthdayProgress(s))],
  };
}

/**
 * What protects or helps a living pet, beside the bar it is about (9.2). By Health: the skull while it is ill (4.10),
 * the pill while the vitamins protect it (4.1), the shield while a cure keeps illness away (5.7). By Hygiene, the
 * perfume (4.4). By Energy, the coffee's haste (5.1). By Fitness, a burger waiting for the next workout (5.3).
 */
function statBadges(s: GameState, stat: BarStat, now: number): StatBadge[] {
  if (s.phase !== 'alive') return [];
  const badges: StatBadge[] = [];
  switch (stat) {
    case 'health':
      if (s.ill !== null) badges.push(ILL_BADGE);
      if (isProtected(s)) badges.push({ icon: 'icon.protected', label: 'Protected by the vitamins' });
      if (isImmune(s)) badges.push({ icon: 'icon.immune', label: "Just cured: can't fall ill for now" });
      break;
    case 'hygiene':
      if (isPerfumed(s)) badges.push({ icon: 'icon.perfumed', label: 'Perfumed: no Hygiene lost for now' });
      break;
    case 'energy':
      if (inCoffeeHaste(s, now)) badges.push({ icon: 'icon.item.coffee', label: 'Coffee: actions take half the time' });
      break;
    case 'fitness':
      if (workoutCutState(s, now) === 'stored')
        badges.push({ icon: 'icon.hunger', label: 'Burger: a shorter wait after the next workout' });
      break;
  }
  return badges;
}

function ageRow(years: number, birthday: number | null): CountRowView {
  return { id: 'age', label: 'Age', icon: 'icon.age', value: `${years} years`, amount: years, birthday };
}

function moneyRow(money: number): CountRowView {
  const value = `${formatMoney(money)} coins`;
  return { id: 'money', label: 'Money', icon: 'icon.coin', value, amount: money, birthday: null };
}

function panelView(s: GameState, nav: Nav, now: number): PanelView {
  switch (nav.screen) {
    case 'main':
    case 'minigame':
      return null;
    case 'stats':
      return statsView(s, now);
    case 'menu': {
      if (nav.category === null) return { kind: 'categories', categories: categoryViews(s, now) };
      return itemsPanel(s, now, nav.category);
    }
  }
}

export interface ControlsOptions {
  /** A birthday cake is playing (8.5): Actions is greyed out. */
  birthday?: boolean;
  /** The ghost is rising (8.3): Say goodbye is greyed out. */
  rising?: boolean;
  /** This browser needs the install card (9.7, `needsInstallCard`). */
  installCard?: boolean;
  /** What the taps on the queue frame, or on the young pet's Cancel, have set going (9.1). */
  queue?: Pick<QueueOptions, 'asking' | 'joined'>;
}

export function controlsView(s: GameState, nav: Nav, now: number, opts: ControlsOptions = {}): ControlsView {
  const a = s.action;
  const buttons = mainButtons(s, opts.birthday, opts.queue?.asking, opts.rising);
  const canAdd = buttons.primary?.kind === 'actions' && buttons.primary.enabled;
  return {
    buttons,
    busy: a ? runningAction(a) : null,
    queue: queueView(s, { canAdd, ...opts.queue }),
    playing: nav.screen === 'minigame',
    open: nav.screen === 'stats' || nav.screen === 'menu' ? nav.screen : null,
    panel: panelView(s, nav, now),
    installCard: (opts.installCard ?? false) && s.phase === 'egg',
  };
}

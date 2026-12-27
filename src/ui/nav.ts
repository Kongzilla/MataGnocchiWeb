import { queueSlots } from '../sim';
import type { GameState } from '../sim';
import { CANCEL_QUESTION } from './constants';

// Which screen of the UI is open (9.1–9.3), and which main buttons show. Pure.

export type CategoryId = 'food' | 'sleeping' | 'bathing' | 'activities' | 'healing' | 'work' | 'outings';

/**
 * main: just the pet. stats: the stats screen. menu: the actions menu (categories, or one category's items).
 * minigame: a minigame's full-screen stage (9.8).
 */
export type Nav =
  { screen: 'main' } | { screen: 'stats' } | { screen: 'menu'; category: CategoryId | null } | { screen: 'minigame' };

export const MAIN: Nav = { screen: 'main' };
export const STATS: Nav = { screen: 'stats' };
const MINIGAME: Nav = { screen: 'minigame' };

/**
 * The big button next to the chart: Actions, Cancel while a young pet is busy (5.1), or Say goodbye. `question`:
 * what Cancel asks before it stops a dish the player has cooked (9.1), once pressed.
 */
export type PrimaryButton =
  | { kind: 'actions'; enabled: boolean }
  | { kind: 'cancel'; question: string | null }
  /** Under a grave (8.3): sends the ghost to heaven. Greyed out while it rises. */
  | { kind: 'goodbye'; enabled: boolean };

export interface MainButtons {
  /** The chart button (9.1). Hidden during the egg phase (8.1: no information shown). */
  chart: boolean;
  /** Null during the egg phase. */
  primary: PrimaryButton | null;
}

/** A busy young pet: no menu. From the adult cake, actions can wait, and Cancel is on the queue frame (9.1). */
function menuBlocked(s: GameState): boolean {
  return s.action !== null && queueSlots(s) === 0;
}

/** The young pet's Cancel asks first (9.1): only for what the player has cooked, everything else stops at once. */
export function cancelAsks(s: GameState): boolean {
  return s.action?.id === 'cookedMeal';
}

/**
 * `birthday`: a birthday cake is playing (8.5), which greys out Actions. So does a minigame, under its stage.
 * `asking`: Cancel has been pressed once. `rising`: the ghost is on its way to heaven (8.3).
 */
export function mainButtons(s: GameState, birthday = false, asking = false, rising = false): MainButtons {
  if (s.phase === 'egg') return { chart: false, primary: null };
  if (s.phase === 'dead') return { chart: true, primary: { kind: 'goodbye', enabled: !rising } };
  if (menuBlocked(s))
    return { chart: true, primary: { kind: 'cancel', question: asking && cancelAsks(s) ? CANCEL_QUESTION : null } };
  const enabled = s.phase === 'alive' && !birthday && s.minigame === null;
  return { chart: true, primary: { kind: 'actions', enabled } };
}

/**
 * The screen that can actually be open for this state: nothing but the pet during the egg phase,
 * and the actions menu closes when it can't be used (a busy young pet: Cancel replaces it; dead or departed; a
 * birthday cake playing, 8.5). The stats screen stays open. A running minigame is over everything, and its
 * screen closes with it (9.8).
 */
export function normalizeNav(nav: Nav, s: GameState, birthday = false): Nav {
  if (s.phase === 'egg') return MAIN;
  if (s.phase === 'alive' && s.minigame) return MINIGAME;
  if (nav.screen === 'minigame') return MAIN;
  if (nav.screen === 'menu' && (s.phase !== 'alive' || menuBlocked(s) || birthday)) return MAIN;
  return nav;
}

/** The chart button opens the stats screen, or closes it when open. */
export function toggleStats(nav: Nav): Nav {
  return nav.screen === 'stats' ? MAIN : STATS;
}

/** The Actions button opens the menu on its categories, or closes it when open. */
export function toggleMenu(nav: Nav): Nav {
  return nav.screen === 'menu' ? MAIN : { screen: 'menu', category: null };
}

export function openCategory(category: CategoryId): Nav {
  return { screen: 'menu', category };
}

/** Back: from a category to the categories, from anything else to the main screen. */
export function back(nav: Nav): Nav {
  return nav.screen === 'menu' && nav.category !== null ? { screen: 'menu', category: null } : MAIN;
}

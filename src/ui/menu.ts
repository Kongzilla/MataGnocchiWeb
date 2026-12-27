import { actionOffered, actionPriceRange, actionStatus, bedStatus, jobLevel, queueSlots } from '../sim';
import type { ActiveAction, ChoiceId, GameState, Recipe } from '../sim';
import { formatCountdown, formatJobLevel } from './format';
import type { CategoryId } from './nav';

// The actions menu (9.3): categories, their items, and what each button shows. Every state
// comes from the simulation (actionStatus, bedStatus, actionPriceRange, jobLevel, action, inBed): no rule is decided here.

/** A menu item: an action, a minigame, or the bed (Sleep in bed / Wake up, see goToBed and wakeUp). */
export type MenuItemId = ChoiceId | 'bed';

export interface Category {
  id: CategoryId;
  label: string;
  icon: string;
  items: readonly MenuItemId[];
}

export const CATEGORIES: readonly Category[] = [
  {
    id: 'food',
    label: 'Food',
    icon: 'icon.food',
    items: ['burger', 'cake', 'salad', 'cooking', 'potato', 'ketchup', 'coffee', 'water'],
  },
  { id: 'sleeping', label: 'Sleeping', icon: 'icon.sleeping', items: ['bed', 'powerNap'] },
  { id: 'bathing', label: 'Bathing', icon: 'icon.bathing', items: ['bath', 'washHands', 'perfume'] },
  {
    id: 'activities',
    label: 'Activities',
    icon: 'icon.activities',
    items: ['reading', 'videoGames', 'boardGames', 'workout', 'arts', 'walk', 'gardening', 'meditation'],
  },
  { id: 'healing', label: 'Healing', icon: 'icon.healing', items: ['doctor', 'therapy', 'vitamins', 'hospital'] },
  { id: 'work', label: 'Work', icon: 'icon.coin', items: ['deskJob', 'manualLabor', 'busking', 'influencer'] },
  { id: 'outings', label: 'Outings', icon: 'icon.outings', items: ['restaurant', 'cinema', 'drinks', 'barber', 'spa'] },
];

export function category(id: CategoryId): Category {
  return CATEGORIES.find((c) => c.id === id)!;
}

export const ACTION_LABELS: Readonly<Record<ChoiceId, string>> = {
  burger: 'Burger',
  cake: 'Cake',
  salad: 'Salad bowl',
  cooking: 'Cooking',
  potato: 'Potato',
  ketchup: 'Ketchup',
  coffee: 'Coffee',
  water: 'Water',
  powerNap: 'Power nap',
  bath: 'Bath',
  washHands: 'Wash hands',
  perfume: 'Perfume',
  reading: 'Reading',
  videoGames: 'Video games',
  boardGames: 'Board games',
  workout: 'Working out',
  arts: 'Arts',
  walk: 'Go for a walk',
  gardening: 'Gardening',
  meditation: 'Meditation',
  doctor: 'Doctor',
  therapy: 'Therapy',
  vitamins: 'Vitamins',
  hospital: 'Hospital',
  deskJob: 'Desk job',
  manualLabor: 'Manual labor',
  busking: 'Busking',
  influencer: 'Influencer',
  restaurant: 'Restaurant',
  cinema: 'Cinema',
  drinks: 'Drinks with friends',
  barber: 'Barber',
  spa: 'Spa',
};

/** Icon of each action and minigame. The burger and the workout share the Hunger and Fitness stat icons. */
export const ACTION_ICONS: Readonly<Record<ChoiceId, string>> = {
  burger: 'icon.hunger',
  cake: 'icon.item.cake',
  salad: 'icon.item.salad',
  cooking: 'icon.item.cooking',
  potato: 'icon.item.potato',
  ketchup: 'icon.item.ketchup',
  coffee: 'icon.item.coffee',
  water: 'icon.item.water',
  powerNap: 'icon.item.powerNap',
  bath: 'icon.item.bath',
  washHands: 'icon.item.washHands',
  perfume: 'icon.item.perfume',
  reading: 'icon.item.reading',
  videoGames: 'icon.item.videoGames',
  boardGames: 'icon.item.boardGames',
  workout: 'icon.fitness',
  arts: 'icon.item.arts',
  walk: 'icon.item.walk',
  gardening: 'icon.item.gardening',
  meditation: 'icon.item.meditation',
  doctor: 'icon.item.doctor',
  therapy: 'icon.item.therapy',
  vitamins: 'icon.item.vitamins',
  hospital: 'icon.item.hospital',
  deskJob: 'icon.item.deskJob',
  manualLabor: 'icon.item.manualLabor',
  busking: 'icon.item.busking',
  influencer: 'icon.item.influencer',
  restaurant: 'icon.item.restaurant',
  cinema: 'icon.item.cinema',
  drinks: 'icon.item.drinks',
  barber: 'icon.item.barber',
  spa: 'icon.item.spa',
};

const RECIPE_LABELS: Readonly<Record<Recipe, string>> = {
  spaghetti: 'Spaghetti',
  burger: 'Burger',
  friedRice: 'Fried rice',
};

/** The name and the icon of what the pet is doing: its dish, under the icon of cooking, when it eats one (5.3). */
export function runningAction({ id, dish }: ActiveAction): { label: string; icon: string } {
  if (id === 'cookedMeal') return { label: RECIPE_LABELS[dish!.recipe], icon: ACTION_ICONS.cooking };
  return { label: ACTION_LABELS[id], icon: ACTION_ICONS[id] };
}

export const BED_LABELS = { sleep: 'Sleep in bed', wake: 'Wake up' } as const;
export const BED_ICONS = { sleep: 'icon.item.bed', wake: 'icon.item.wakeUp' } as const;

/**
 * How a menu button behaves (5.2):
 * - enabled: selectable. If the pet refuses, the result asks for a head shake.
 * - cooldown: greyed out, with a countdown to `readyAt`.
 * - unaffordable: greyed out with its price, no countdown; selecting it does nothing.
 * - disabled: not offered right now (asleep, busy, not alive, the queue is full or already has it).
 */
export type ItemState =
  | { kind: 'enabled' }
  | { kind: 'cooldown'; readyAt: number; countdown: string }
  | { kind: 'unaffordable' }
  | { kind: 'disabled' };

export interface MenuItemView {
  id: MenuItemId;
  label: string;
  icon: string;
  /** Coins charged at completion, "4-8" when it varies (5.9), or null when free. */
  price: string | null;
  /** A job's level (5.8, display only), or null for everything else. */
  level: number | null;
  state: ItemState;
  /** A small skull on the tile: it heals the illness the pet has (4.10, 9.3). */
  ill: boolean;
}

export function itemView(s: GameState, now: number, id: MenuItemId): MenuItemView {
  if (id === 'bed') {
    // In bed it is Wake up, which has no status: any refusal comes back from the command.
    const which = s.inBed ? 'wake' : 'sleep';
    const offered = s.inBed ? s.phase === 'alive' : bedStatus(s).kind !== 'unavailable';
    return {
      id,
      label: BED_LABELS[which],
      icon: BED_ICONS[which],
      price: null,
      level: null,
      state: { kind: offered ? 'enabled' : 'disabled' },
      ill: false,
    };
  }
  const st = actionStatus(s, now, id);
  const state: ItemState =
    st.kind === 'cooldown'
      ? { kind: 'cooldown', readyAt: st.readyAt, countdown: formatCountdown(st.readyAt - now) }
      : st.kind === 'unaffordable'
        ? { kind: 'unaffordable' }
        : st.kind === 'unavailable'
          ? { kind: 'disabled' }
          : { kind: 'enabled' }; // available, or refused: still selectable (head shake)
  return {
    id,
    label: ACTION_LABELS[id],
    icon: ACTION_ICONS[id],
    price: priceText(actionPriceRange(s, id)),
    level: jobLevel(s, id),
    state,
    ill: heals(s, id),
  };
}

/** A price on a tile (9.3): "4", "4-8" for a range, or null when free. */
function priceText([min, max]: readonly [number, number]): string | null {
  if (max === 0) return null;
  return min === max ? String(max) : `${min}-${max}`;
}

/** One piece of a tile's information line (9.3). */
export interface InfoPart {
  kind: 'level' | 'price' | 'countdown';
  text: string;
}

/** The information line under an item's name (9.3): level, price, countdown, those that apply. */
export function infoParts(item: MenuItemView): InfoPart[] {
  const parts: InfoPart[] = [];
  if (item.level !== null) parts.push({ kind: 'level', text: formatJobLevel(item.level) });
  if (item.price !== null) parts.push({ kind: 'price', text: item.price });
  if (item.state.kind === 'cooldown') parts.push({ kind: 'countdown', text: item.state.countdown });
  return parts;
}

export interface CategoryView {
  id: CategoryId;
  label: string;
  icon: string;
  /**
   * False when none of its items is offered (a young pet asleep in bed: only Sleeping is). Always true
   * for an adult that is busy with an action or in bed: the queue greys out actions, not categories (9.3).
   */
  enabled: boolean;
  /** A small skull on the tile: one of its items heals the illness the pet has (4.10, 9.3). */
  ill: boolean;
}

/** The items of a category that exist for this pet: some only from a birthday cake (5.3, 8.5). */
function offeredItems(s: GameState, c: Category): MenuItemId[] {
  return c.items.filter((id) => id === 'bed' || actionOffered(s, id));
}

/** The actions that heal the illness (5.7): the menu marks them with a skull while the pet is ill (9.3). */
const CURES: ReadonlySet<MenuItemId> = new Set<MenuItemId>(['doctor', 'hospital']);

/** This item heals the illness the living pet has (4.10, 9.3). */
function heals(s: GameState, id: MenuItemId): boolean {
  return s.phase === 'alive' && s.ill !== null && CURES.has(id);
}

/** The categories (9.3), without one that has nothing for this pet yet: Outings before the adult cake. */
export function categoryViews(s: GameState, now: number): CategoryView[] {
  const canQueue = (s.action !== null || s.inBed) && queueSlots(s) > 0;
  return CATEGORIES.filter((c) => offeredItems(s, c).length > 0).map((c) => ({
    id: c.id,
    label: c.label,
    icon: c.icon,
    enabled: canQueue || offeredItems(s, c).some((id) => itemView(s, now, id).state.kind !== 'disabled'),
    ill: offeredItems(s, c).some((id) => heals(s, id)),
  }));
}

/** A category's items, without the ones that don't exist for this pet yet (5.3). */
export function itemViews(s: GameState, now: number, id: CategoryId): MenuItemView[] {
  return offeredItems(s, category(id)).map((item) => itemView(s, now, item));
}

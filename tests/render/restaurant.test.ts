import { describe, expect, it } from 'vitest';
import type { PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { NO_VISUAL_STATUS } from '../../src/render/appearance';
import { actionPoseNames, composeAppearance, pickAnimation } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { RESTAURANT_MENUS, restaurantMenu } from '../../src/render/sprites/restaurant';

// The restaurant (5.9): three meals, one picked by the moment it starts. The eye, mouth and sulk rules are
// checked with the other poses in compose.test.ts, the sizes and the colors in sprites.test.ts.

const DINER: Appearance = {
  phase: 'alive',
  petType: 'regular',
  recolor: null,
  ageStage: 'old',
  hair: 'crew',
  mustache: false,
  cane: true,
  statuses: NO_VISUAL_STATUS,
  asleep: false,
  inBed: false,
  action: 'restaurant',
  actionStartedAt: 0,
  art: 0,
  fame: 0,
  shaking: false,
  sneezing: false,
};
const pose = (menu: string) => ANIMATIONS.get(`pose.restaurant.${menu}`)!;
/** Starts a minute apart, from a real date. */
const STARTS = Array.from({ length: 3000 }, (_, i) => Date.UTC(2026, 0, 1) + i * 60_000);

describe('which restaurant (5.9)', () => {
  it('the same start always gives the same one, and the three come up about as often', () => {
    const menus = STARTS.map(restaurantMenu);
    expect(STARTS.map(restaurantMenu)).toEqual(menus);
    for (const menu of RESTAURANT_MENUS) {
      const share = menus.filter((m) => m === menu).length / menus.length;
      expect(Math.abs(share - 1 / 3), menu).toBeLessThan(0.04);
    }
  });

  it('the pose follows the start of the meal, and only that', () => {
    for (const actionStartedAt of STARTS.slice(0, 20)) {
      const name = `pose.restaurant.${restaurantMenu(actionStartedAt)}`;
      expect(actionPoseNames('restaurant', 5, actionStartedAt)).toEqual([name]);
      expect(pickAnimation({ ...DINER, actionStartedAt }, ANIMATIONS)).toEqual({
        animation: ANIMATIONS.get(name),
        startedAt: actionStartedAt,
      });
    }
  });
});

describe('the meals (5.9)', () => {
  /** The courses, in order: what each 4 s part shows. */
  const COURSES = {
    italian: ['pasta', 'wine.held', 'iceCream'],
    asian: ['tempura', 'ramen', 'beer.held'],
    mexican: ['nachos', 'taco', 'agua.held'],
  } as const;

  it.each(RESTAURANT_MENUS)('%s: 12 s, three courses in order, in its own room', (menu) => {
    const { frames, scenery } = pose(menu);
    expect(frames.length * FRAME_MS).toBe(12_000);
    expect(SCENERIES.has(scenery!)).toBe(true);
    const shows = (f: PoseFrame, part: string) =>
      f.props!.some((p) => p.id === `prop.restaurant.${part}` || p.id.startsWith(`prop.restaurant.${part}.`));
    COURSES[menu].forEach((course, n) => {
      const seen = frames.flatMap((f, i) => (shows(f, course) ? [Math.floor(i / 8)] : []));
      // A dish may stay on the table while the pet drinks; it starts with its own part.
      expect(seen[0], course).toBe(n);
    });
  });

  it.each(RESTAURANT_MENUS)('%s: every bite and sip opens the mouth, the glass is in one place, no cane', (menu) => {
    const { frames } = pose(menu);
    expect(frames.filter((f) => f.mouth === 'open')).toHaveLength(6);
    const drink = COURSES[menu].find((c) => c.endsWith('.held'))!.replace('.held', '');
    for (const f of frames) {
      const glasses = f.props!.filter((p) => p.id.startsWith(`prop.restaurant.${drink}`));
      expect(glasses).toHaveLength(1);
      const cmds = composeAppearance(DINER, f, LIBRARY, PET_SCREEN_ORIGIN);
      expect(cmds.some((c) => c.sprite.name === 'trait.cane')).toBe(false);
    }
  });

  it('the beer has its handle on the left, where the hand is', () => {
    for (const id of ['prop.restaurant.beer', 'prop.restaurant.beer.held']) {
      const ends = LIBRARY.get(id)!.rows.map((r) => r.replace(/\.+$/, '').length);
      // Nothing sticks out on the right of the rim (the two top rows).
      expect(Math.max(...ends), id).toBe(Math.max(...ends.slice(0, 2)));
    }
  });

  it('the noodles come out of the bowl: they stop above its rim', () => {
    const bites = pose('asian').frames.filter((f) => f.props!.some((p) => p.id.endsWith('.noodles')));
    expect(bites).toHaveLength(2);
    for (const f of bites) {
      const cmds = composeAppearance(DINER, f, LIBRARY, PET_SCREEN_ORIGIN);
      const find = (id: string) => cmds.find((c) => c.sprite.name.startsWith(`prop.restaurant.${id}`))!;
      const noodles = find('chopsticks.noodles');
      const bowl = find('ramen');
      const bottom = Math.max(...noodles.sprite.rows.map((r, y) => (/[^.]/.test(r) ? noodles.y + y : 0)));
      const rim = bowl.y + bowl.sprite.rows.findIndex((r) => /^k+$/.test(r));
      expect(bottom).toBe(rim - 1);
    }
  });

  it.each(RESTAURANT_MENUS)('%s: in the head shake, only the pet and what it holds move', (menu) => {
    for (const f of pose(menu).frames) {
      const at = (shift: readonly [number, number]) =>
        composeAppearance(DINER, f, LIBRARY, PET_SCREEN_ORIGIN, { shift });
      const still = at([0, 0]);
      const onGround = new Set(f.props!.filter((p) => p.anchor === 'ground').map((p) => p.id));
      expect(onGround.size).toBeGreaterThan(0);
      at([1, 0]).forEach((c, i) => {
        expect(c.x - still[i]!.x, c.sprite.name).toBe(onGround.has(c.sprite.name) ? 0 : 1);
      });
    }
  });
});

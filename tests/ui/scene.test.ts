import { describe, expect, it } from 'vitest';
import { PET_SCREEN_ORIGIN, SCREEN_WIDTH } from '../../src/render/constants';
import { createGame, goToBed } from '../../src/sim';
import type { GameState } from '../../src/sim';
import { DEPARTURE_STEP_PX, MAIN_BARS, PIE_STEPS } from '../../src/ui/constants';
import { noEffects } from '../../src/ui/effects';
import type { Effects } from '../../src/ui/effects';
import { hitGhost, sceneCommands } from '../../src/ui/scene';
import type { ScreenCommand } from '../../src/ui/scene';
import { T0, begin, pet } from '../helpers';
import { deadPet, departedPet } from './helpers';

function scene(s: GameState, effects: Partial<Effects> = {}, realNow = 0): ScreenCommand[] {
  return sceneCommands({ state: s, gameNow: s.lastSeenAt, realNow, effects: { ...noEffects(), ...effects } });
}
const names = (cmds: ScreenCommand[]) => cmds.map((c) => c.sprite.name);
const trunk = (cmds: ScreenCommand[]) => cmds.find((c) => c.sprite.name === 'gnocchi.trunk')!;

describe('main screen (9.1)', () => {
  it('alive: the pet, then the Health and Energy bars', () => {
    const cmds = scene(pet('regular', { health: 2.5, energy: 4 }));
    expect(names(cmds)).toContain('gnocchi.trunk');
    expect(names(cmds).filter((n) => n === 'icon.health')).toHaveLength(1);
    expect(names(cmds).filter((n) => n === 'icon.energy')).toHaveLength(1);
    const health = cmds.filter((c) => c.y === MAIN_BARS[0].y + 2 && c.sprite.name.startsWith('bar.'));
    expect(names(health)).toEqual(['bar.full', 'bar.full', 'bar.half', 'bar.empty', 'bar.empty']);
    const energy = cmds.filter((c) => c.y === MAIN_BARS[1].y + 2 && c.sprite.name.startsWith('bar.'));
    expect(names(energy)).toEqual(['bar.full', 'bar.full', 'bar.full', 'bar.full', 'bar.empty']);
    expect(energy.every((c) => c.recolor?.l === 'y')).toBe(true);
  });

  it('the pet is drawn on its screen origin, idle frames follow real time', () => {
    const s = pet();
    const up = trunk(scene(s, {}, 0));
    const down = trunk(scene(s, {}, 500));
    expect(down.y).toBe(up.y + 1);
    expect(up.x).toBe(PET_SCREEN_ORIGIN[0] - 16);
  });

  it('egg: the wobbling bag, no bars, no information (8.1)', () => {
    const egg = createGame(1, T0);
    const cmds = scene(egg);
    expect(names(cmds)).toEqual(['egg']);
    expect(scene(egg, {}, 500)[0]!.x).toBe(cmds[0]!.x - 1);
  });

  it('asleep in bed: the moon, no busy clock (5.4, 9.4)', () => {
    const s = pet('regular', { energy: 2 });
    goToBed(s, s.lastSeenAt);
    const n = names(scene(s));
    expect(n).toContain('icon.moon');
    expect(n.some((x) => x.startsWith('ui.pie.'))).toBe(false);
  });

  it('busy: the pie clock, for every timed action, power nap and bath included (9.4)', () => {
    for (const id of ['powerNap', 'bath', 'coffee', 'reading'] as const) {
      const s = pet('regular', { energy: 2, money: 10 });
      const end = begin(s, s.lastSeenAt, id);
      const start = s.lastSeenAt;
      const pie = (now: number) =>
        sceneCommands({ state: s, gameNow: now, realNow: 0, effects: noEffects() }).find((c) =>
          c.sprite.name.startsWith('ui.pie.'),
        );
      expect(pie(start)?.sprite.name, id).toBe(`ui.pie.${PIE_STEPS}`);
      expect(pie((start + end) / 2)?.sprite.name, id).toBe(`ui.pie.${PIE_STEPS / 2}`);
      expect(names(scene(s))).not.toContain('icon.moon');
    }
  });

  it('hatching: the bag jumps, then pops; the pet and bars come after (8.1)', () => {
    const s = pet();
    expect(names(scene(s, { popStartedAt: 0 }, 0))).toEqual(['egg']);
    expect(names(scene(s, { popStartedAt: 0 }, 500))).toEqual(['fx.pop']);
    expect(names(scene(s, { popStartedAt: 0 }, 1000))).toContain('icon.health');
  });

  it('health death: grave and ghost, and the ghost can be clicked (8.3)', () => {
    const cmds = scene(deadPet());
    expect(names(cmds)).toEqual(['grave', 'ghost']);
    const ghost = cmds[1]!;
    expect(hitGhost(cmds, ghost.x + 8, ghost.y + 9)).toBe(true);
    expect(hitGhost(cmds, ghost.x - 1, ghost.y + 9)).toBe(true); // within the margin
    expect(hitGhost(cmds, 5, 5)).toBe(false);
    expect(hitGhost(cmds, PET_SCREEN_ORIGIN[0], PET_SCREEN_ORIGIN[1] - 2)).toBe(false); // the grave
    expect(hitGhost(scene(pet()), ghost.x + 8, ghost.y + 9)).toBe(false);
  });

  it('natural death: the pet walks off to the right, without bars (8.2)', () => {
    const s = departedPet();
    expect(names(scene(s)).some((n) => n.startsWith('icon.'))).toBe(false);
    const x0 = trunk(scene(s, { departureStartedAt: 0 }, 0)).x;
    expect(trunk(scene(s, { departureStartedAt: 0 }, 1000)).x).toBe(x0 + 2 * DEPARTURE_STEP_PX);
    expect(trunk(scene(s, { departureStartedAt: 0 }, 3000)).x).toBeGreaterThanOrEqual(SCREEN_WIDTH);
  });
});

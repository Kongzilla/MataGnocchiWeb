import { describe, expect, it } from 'vitest';
import { PET_SCREEN_ORIGIN } from '../../src/render/constants';
import { createGame } from '../../src/sim';
import type { GameState } from '../../src/sim';
import { MAIN_BARS } from '../../src/ui/constants';
import { noEffects } from '../../src/ui/effects';
import type { Effects } from '../../src/ui/effects';
import { sceneCommands } from '../../src/ui/scene';
import type { ScreenCommand } from '../../src/ui/scene';
import { T0, pet } from '../helpers';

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

  it('egg: no bars, no information (8.1)', () => {
    const cmds = scene(createGame(1, T0));
    expect(names(cmds).some((n) => n.startsWith('icon.') || n.startsWith('bar.'))).toBe(false);
  });
});

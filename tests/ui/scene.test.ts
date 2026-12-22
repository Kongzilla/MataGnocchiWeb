import { describe, expect, it } from 'vitest';
import type { Animation } from '../../src/render/animation';
import { PET_SCREEN_ORIGIN, SCREEN_HEIGHT, SCREEN_LIGHTS, SCREEN_WIDTH } from '../../src/render/constants';
import type { Scenery } from '../../src/render/scenery';
import { buildLibrary, defineSprite } from '../../src/render/sprite';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { IDLE } from '../../src/render/sprites/gnocchi';
import { MINUTE_MS, createGame, goToBed, wakeUp } from '../../src/sim';
import type { GameState } from '../../src/sim';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';
import {
  BIRTHDAY_MS,
  DEPARTURE_MS,
  FONT_HEIGHT,
  MAIN_BARS,
  NIGHT_BG,
  NIGHT_FILTER,
  PIE_POSITION,
  PIE_SIZE,
  PIE_STEPS,
  SCREEN_BG,
} from '../../src/ui/constants';
import { noEffects } from '../../src/ui/effects';
import type { Effects } from '../../src/ui/effects';
import { hitEgg, hitGhost, isNight, sceneCommands, sceneLayers, textCommands } from '../../src/ui/scene';
import type { ScreenCommand } from '../../src/ui/scene';
import { T0, begin, pet, adult } from '../helpers';
import { deadPet, departedPet } from './helpers';

function scene(s: GameState, effects: Partial<Effects> = {}, realNow = 0): ScreenCommand[] {
  return sceneCommands({ state: s, gameNow: s.lastSeenAt, realNow, effects: { ...noEffects(), ...effects } });
}
const names = (cmds: ScreenCommand[]) => cmds.map((c) => c.sprite.name);
const trunk = (cmds: ScreenCommand[]) => cmds.find((c) => c.sprite.name === 'gnocchi.trunk')!;

describe('the head shake look (5.2)', () => {
  it('while it shakes, the pet shuts its eyes, frowns and shows the red cross; then it looks as before', () => {
    const s = pet('regular', { happiness: 3 });
    const at = (realNow: number) => names(scene(s, { headShakeAt: 1000 }, realNow));
    for (const t of [1000, 2999]) {
      expect(at(t)).toEqual(expect.arrayContaining(['eyes.closed', 'status.sulk.brows', 'status.shake.cross']));
      expect(at(t)).not.toContain('eyes.open');
    }
    for (const t of [999, 3000]) {
      expect(at(t)).not.toContain('status.shake.cross');
      expect(at(t)).not.toContain('status.sulk.brows');
    }
  });
});

describe('the sparkle of a new haircut (5.9)', () => {
  const stars = (s: GameState, realNow: number, effects: Partial<Effects> = {}) =>
    names(scene(s, { backHome: { look: 'stars', at: 1000 }, idleClock: 1000, ...effects }, realNow)).filter((n) =>
      n.includes('sparkles'),
    );

  it('two frames of stars around the head of the standing pet, then nothing', () => {
    const s = adult();
    expect([999, 1000, 1500, 2000].map((t) => stars(s, t))).toEqual([
      [],
      ['prop.barber.sparkles.1'],
      ['prop.barber.sparkles.2'],
      [],
    ]);
  });

  it('not over another action, in bed, with a birthday cake or in the head shake', () => {
    const busy = adult('regular', { hunger: 2, happiness: 3 });
    begin(busy, busy.lastTickAt, 'burger');
    expect(stars(busy, 1000)).toEqual([]);
    const asleep = adult('regular', { energy: 1 });
    expect(goToBed(asleep, asleep.lastTickAt).ok).toBe(true);
    expect(stars(asleep, 1000)).toEqual([]);
    expect(stars(adult(), 1000, { birthdayStartedAt: 1000 })).toEqual([]);
    expect(stars(adult(), 1000, { headShakeAt: 1000 })).toEqual([]);
  });

  it('the stars touch neither the pet nor the Health bar, for every haircut, type and age', () => {
    const overlaps: string[] = [];
    for (const type of PET_TYPES) {
      for (const hair of HAIR_STYLES) {
        for (const happiness of [4, 0.5]) {
          for (const realNow of [1000, 1500]) {
            const s = adult(type, { happiness });
            s.hair = hair;
            const cmds = scene(s, { backHome: { look: 'stars', at: 1000 }, idleClock: 1000 }, realNow);
            const drawn = (c: ScreenCommand) =>
              c.sprite.rows.flatMap((row, y) =>
                [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])),
              );
            const mine = new Set(cmds.filter((c) => c.sprite.name.includes('sparkles')).flatMap(drawn));
            expect(mine.size).toBeGreaterThan(0);
            for (const c of cmds.filter((x) => !x.sprite.name.includes('sparkles'))) {
              if (drawn(c).some((p) => mine.has(p)))
                overlaps.push(`${type} ${hair} ${happiness} ${realNow} ${c.sprite.name}`);
            }
          }
        }
      }
    }
    expect(overlaps).toEqual([]);
  });
});

describe('the crosses of a cure (4.10)', () => {
  it('around the head of the standing pet, touching neither the pet nor the Health bar, for every haircut, type and age', () => {
    const overlaps: string[] = [];
    for (const type of PET_TYPES) {
      for (const hair of HAIR_STYLES) {
        for (const happiness of [4, 0.5]) {
          for (const realNow of [1000, 1500]) {
            const s = adult(type, { happiness });
            s.hair = hair;
            const cmds = scene(s, { backHome: { look: 'crosses', at: 1000 }, idleClock: 1000 }, realNow);
            const drawn = (c: ScreenCommand) =>
              c.sprite.rows.flatMap((row, y) =>
                [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])),
              );
            const crosses = cmds.filter((c) => c.sprite.name.startsWith('prop.healing.crosses'));
            expect(crosses).toHaveLength(1);
            const mine = new Set(crosses.flatMap(drawn));
            for (const c of cmds.filter((x) => !x.sprite.name.startsWith('prop.healing.crosses'))) {
              if (drawn(c).some((p) => mine.has(p)))
                overlaps.push(`${type} ${hair} ${happiness} ${realNow} ${c.sprite.name}`);
            }
          }
        }
      }
    }
    expect(overlaps).toEqual([]);
  });
});

describe('the minutes left on a terrace (5.9, 9.4)', () => {
  it('white on the night terrace, black on the two others', () => {
    const seen = new Map<string, string>();
    for (let i = 0; seen.size < 3 && i < 100; i++) {
      const s = adult('regular', { money: 10, happiness: 3 });
      begin(s, s.lastSeenAt, 'drinks');
      s.action!.startedAt -= i;
      const cmds = scene(s);
      const terrace = names(cmds).find((n) => n.startsWith('scenery.terrace.'))!;
      const glyphs = cmds.filter((c) => c.sprite.name.startsWith('font.'));
      expect(glyphs.length).toBeGreaterThan(0);
      seen.set(terrace, JSON.stringify(glyphs[0]!.recolor));
    }
    expect(Object.fromEntries(seen)).toEqual({
      'scenery.terrace.dusk': 'null',
      'scenery.terrace.cafe': 'null',
      'scenery.terrace.night': '{"k":"w"}',
    });
  });
});

describe('the swirl after a wild evening (5.9)', () => {
  it('covers neither the eyes nor the mouth, nor the Health bar, for every haircut and type', () => {
    const drawn = (c: ScreenCommand) =>
      c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));
    const covered: string[] = [];
    for (const type of PET_TYPES) {
      for (const hair of HAIR_STYLES) {
        for (const realNow of [1000, 1500, 2000, 2500]) {
          const s = adult(type, { happiness: 3 });
          s.hair = hair;
          const cmds = scene(s, { backHome: { look: 'swirl', at: 1000 }, idleClock: 1000 }, realNow);
          const swirl = cmds.filter((c) => c.sprite.name.startsWith('prop.drinks.swirl'));
          expect(swirl).toHaveLength(1);
          const mine = new Set(swirl.flatMap(drawn));
          for (const c of cmds.filter((x) => /^(eyes|mouth|trait\.mouth|bar|icon)\./.test(x.sprite.name))) {
            if (drawn(c).some((p) => mine.has(p))) covered.push(`${type} ${hair} ${realNow} ${c.sprite.name}`);
          }
        }
      }
    }
    expect(covered).toEqual([]);
  });
});

describe('main screen (9.1)', () => {
  it('alive: the pet, then the Health bar alone (no Energy bar: it is on the stats screen)', () => {
    const cmds = scene(pet('regular', { health: 2.5, energy: 4 }));
    expect(names(cmds)).toContain('gnocchi.trunk');
    expect(MAIN_BARS.map((b) => b.stat)).toEqual(['health']);
    expect(names(cmds).filter((n) => n.startsWith('icon.'))).toEqual(['icon.health']);
    const bars = cmds.filter((c) => c.sprite.name.startsWith('bar.'));
    expect(bars.every((c) => c.y === MAIN_BARS[0].y + 2)).toBe(true);
    expect(names(bars)).toEqual(['bar.full', 'bar.full', 'bar.half', 'bar.empty', 'bar.empty']);
  });

  it('the pet is drawn on its screen origin, idle frames follow real time from the idle clock', () => {
    const s = pet();
    const up = trunk(scene(s, { idleClock: 0 }, 0));
    const down = trunk(scene(s, { idleClock: 0 }, 500));
    expect(down.y).toBe(up.y + 1);
    expect(up.x).toBe(PET_SCREEN_ORIGIN[0] - 16);
  });

  it('egg: the wobbling bag (squash and stretch, the bottom on the ground), no bars, no information (8.1)', () => {
    const egg = createGame(1, T0);
    const frames = [0, 500, 1000, 1500, 2000].map((t) => scene(egg, {}, t));
    expect(frames.map(names)).toEqual([['egg'], ['egg.squash'], ['egg'], ['egg.stretch'], ['egg']]);
    for (const [c] of frames) expect(c!.y + c!.sprite.origin[1]).toBe(PET_SCREEN_ORIGIN[1]);
    for (const [c] of frames) expect(c!.x + c!.sprite.origin[0]).toBe(PET_SCREEN_ORIGIN[0]);
  });

  it('asleep in bed: the moon, no busy clock (5.4, 9.4)', () => {
    const s = pet('regular', { energy: 2 });
    goToBed(s, s.lastSeenAt);
    const n = names(scene(s));
    expect(n).toContain('icon.moon');
    expect(n.some((x) => x.startsWith('ui.pie.'))).toBe(false);
  });

  it('night in bed (5.4): night-blue background, the world filtered, the bars and the moon on top', () => {
    const s = pet('regular', { energy: 2 });
    const layers = () => sceneLayers({ state: s, gameNow: s.lastSeenAt, realNow: 0, effects: noEffects() });
    const day = layers();
    expect([day.background, day.filter]).toEqual([SCREEN_BG, null]);

    goToBed(s, s.lastSeenAt);
    const night = layers();
    expect([night.background, night.filter]).toEqual([NIGHT_BG, NIGHT_FILTER]);
    // The filter covers the world (pet, bed, Zzz), not the overlay drawn after it.
    expect(names(night.world)).toEqual(expect.arrayContaining(['gnocchi.trunk', 'prop.sleep.bed', 'prop.zzz.1']));
    expect(names(night.overlay)).toEqual(expect.arrayContaining(['icon.health', 'icon.moon']));
    expect(names(night.world).some((n) => n.startsWith('icon.') || n.startsWith('bar.'))).toBe(false);
    expect(night.glow).toEqual([]);
    // sceneCommands is the same sprites in one list.
    expect(names(scene(s))).toEqual([...names(night.world), ...names(night.overlay)]);

    wakeUp(s, s.lastSeenAt);
    expect(layers().filter).toBeNull();
  });

  describe('a dark room lit by its screen (7.1), with made-up art', () => {
    const fill = (name: string, c: string) =>
      defineSprite({ name, origin: [0, 0], rows: Array.from({ length: SCREEN_HEIGHT }, () => c.repeat(SCREEN_WIDTH)) });
    const library = buildLibrary([...LIBRARY.values(), fill('t.room', 'x'), fill('t.lit', 'w')]);
    const film: Animation = {
      name: 'pose.cinema',
      scenery: 'testRoom',
      frames: [
        { ...IDLE.frames[0]!, light: 'white' },
        { ...IDLE.frames[0]!, light: 'warm' },
      ],
    };
    const room: Scenery = {
      name: 'testRoom',
      layers: [{ depth: 'back', items: [{ id: 't.room', x: 0, y: 0 }] }],
      lit: 't.lit',
    };
    const assets = {
      library,
      animations: new Map([...ANIMATIONS, ['pose.cinema', film]]),
      sceneries: new Map([['testRoom', room]]),
    };
    const watching = () => {
      const s = adult('regular', { happiness: 3, hunger: 3, energy: 3, hygiene: 5, money: 100 });
      begin(s, s.lastSeenAt, 'cinema');
      return s;
    };
    const at = (s: GameState, frame = 0, effects: Partial<Effects> = {}) =>
      sceneLayers({
        state: s,
        gameNow: s.lastSeenAt + frame * 500,
        realNow: 0,
        effects: { ...noEffects(), ...effects },
        assets,
      });

    it('the room takes the color of each frame’s light, with no moon and no night', () => {
      const s = watching();
      expect(at(s).filter).toBe(SCREEN_LIGHTS.white.filter);
      expect(at(s, 1).filter).toBe(SCREEN_LIGHTS.warm.filter);
      expect(isNight(s)).toBe(false);
      expect(names(at(s).overlay)).not.toContain('icon.moon');
    });

    it('the lit edges are drawn after the filter, the bars and the clock still last', () => {
      const s = watching();
      const { world, glow, overlay } = at(s);
      expect(glow).toHaveLength(1);
      expect(names(world)).not.toContain(glow[0]!.sprite.name);
      expect(names(world)[0]).toBe('t.room');
      expect(names(overlay)).toContain('icon.health');
      expect(names(overlay).at(-1)).toMatch(/^ui\.pie\./);
      const input = { state: s, gameNow: s.lastSeenAt, realNow: 0, effects: noEffects(), assets };
      expect(sceneCommands(input)).toEqual([...world, ...glow, ...overlay]);
    });

    it('the lit edges follow the pet when it shakes its head', () => {
      const s = watching();
      expect(at(s, 0, { headShakeAt: 0 }).glow[0]!.sprite).not.toBe(at(s).glow[0]!.sprite);
    });

    it('the minutes left are white in the dark, black in every other pose', () => {
      const minutes = (cmds: ScreenCommand[]) => cmds.filter((c) => c.sprite.name.startsWith('font.'));
      const s = watching();
      expect(minutes(at(s).overlay).length).toBeGreaterThan(0);
      for (const c of minutes(at(s).overlay)) expect(c.recolor).toEqual({ k: 'w' });
      const reader = pet();
      begin(reader, reader.lastSeenAt, 'reading');
      for (const c of minutes(at(reader).overlay)) expect(c.recolor).toBeNull();
      expect(at(reader).glow).toEqual([]);
      expect(at(reader).filter).toBeNull();
    });
  });

  it('a power nap is a daytime nap: no night (5.4)', () => {
    const s = pet('regular', { energy: 2 });
    begin(s, s.lastSeenAt, 'powerNap');
    const { background, filter } = sceneLayers({ state: s, gameNow: s.lastSeenAt, realNow: 0, effects: noEffects() });
    expect([background, filter]).toEqual([SCREEN_BG, null]);
  });

  it('only a living pet in bed gets the night', () => {
    for (const s of [createGame(1, T0), deadPet(), departedPet()]) {
      s.inBed = true;
      expect(isNight(s), s.phase).toBe(false);
    }
  });

  it('busy: the pie clock, for every timed action, power nap and bath included (9.4)', () => {
    for (const id of ['powerNap', 'bath', 'coffee', 'reading'] as const) {
      const s = adult('regular', { energy: 2, money: 10 });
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

  it('busy: the whole minutes left, in game time, right-aligned left of the pie, centered on it (9.4)', () => {
    const s = pet('regular', { energy: 2 });
    const end = begin(s, s.lastSeenAt, 'reading');
    const text = (now: number) =>
      sceneCommands({ state: s, gameNow: now, realNow: 0, effects: noEffects() }).filter((c) =>
        c.sprite.name.startsWith('font.'),
      );
    const minutes = Math.floor((end - s.lastSeenAt) / MINUTE_MS);
    const glyphs = text(s.lastSeenAt);
    expect(names(glyphs)).toEqual([...`${minutes}m`].map((c) => `font.${c}`));
    const last = glyphs.at(-1)!;
    expect(last.x + last.sprite.width).toBe(PIE_POSITION[0] - 2);
    for (const g of glyphs) expect(g.y).toBe(PIE_POSITION[1] + (PIE_SIZE - FONT_HEIGHT) / 2);
    expect(names(text(end - 3 * MINUTE_MS - 1))).toEqual(['font.3', 'font.m']);
    expect(names(text(end - MINUTE_MS))).toEqual(['font.1', 'font.m']);
    expect(text(end - MINUTE_MS + 1)).toEqual([]);
    // Drawn before the pie, in the overlay.
    const n = names(scene(s));
    expect(n.indexOf('font.m')).toBeLessThan(n.findIndex((x) => x.startsWith('ui.pie.')));
  });

  it('the pixel font: glyphs one pixel apart, the text ending at the right edge given', () => {
    const cmds = textCommands('10m', 100, 7);
    expect(cmds.map((c) => [c.sprite.name, c.x, c.y])).toEqual([
      ['font.1', 87, 7],
      ['font.0', 91, 7],
      ['font.m', 95, 7],
    ]);
    for (const c of '0123456789m') expect(LIBRARY.get(`font.${c}`)?.height, c).toBe(FONT_HEIGHT);
  });

  it('hatching: the bag jumps 2 px, stretched, then pops; the pet and bars come after (8.1)', () => {
    const s = pet();
    const [jump] = scene(s, { popStartedAt: 0 }, 0);
    expect(names(scene(s, { popStartedAt: 0 }, 0))).toEqual(['egg.stretch']);
    expect(jump!.y + jump!.sprite.origin[1]).toBe(PET_SCREEN_ORIGIN[1] - 2);
    expect(names(scene(s, { popStartedAt: 0 }, 500))).toEqual(['fx.pop']);
    expect(names(scene(s, { popStartedAt: 0 }, 1000))).toContain('icon.health');
  });

  it('the egg: a tap squashes the bag for one frame; it can be tapped in every shape (8.1, 9.1)', () => {
    const egg = createGame(1, T0);
    for (const realNow of [0, 1000, 1500]) {
      const tapped = { eggTaps: [realNow] };
      expect(names(scene(egg, tapped, realNow)), `${realNow}`).toEqual(['egg.squash']);
      expect(names(scene(egg, tapped, realNow + 499))).toEqual(['egg.squash']);
    }
    // After the frame, the wobble carries on from its own clock (frame 2 at 1 s: upright).
    expect(names(scene(egg, { eggTaps: [500] }, 1000))).toEqual(['egg']);
    for (const realNow of [0, 500, 1000, 1500]) {
      const cmds = scene(egg, {}, realNow);
      const bag = cmds[0]!;
      const bottom = bag.y + bag.sprite.rows.length - 3;
      expect(hitEgg(cmds, bag.x + Math.floor(bag.sprite.rows[0]!.length / 2), bottom), bag.sprite.name).toBe(true);
      expect(hitEgg(cmds, 3, 3)).toBe(false);
    }
    expect(hitEgg(scene(pet()), 80, 110)).toBe(false);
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

  it('health death: the ghost bobs over the grave; once clicked, it rises off the screen and the grave stays (8.3)', () => {
    const s = deadPet();
    const at = (t: number, ghostRiseAt: number | null = null) => {
      const cmds = scene(s, { ghostRiseAt }, t);
      return {
        grave: cmds.find((c) => c.sprite.name === 'grave')!,
        ghost: cmds.find((c) => c.sprite.name === 'ghost')!,
      };
    };
    const rest = at(0);
    expect(at(500).ghost.y).toBe(rest.ghost.y - 1);
    expect(at(1000).ghost.y).toBe(rest.ghost.y);
    // The rise stops the bob: 3 px up on its first frame, whatever the bob was doing.
    expect(at(500, 500).ghost.y).toBe(rest.ghost.y - 3);
    expect(at(1000, 500).ghost.y).toBe(rest.ghost.y - 9);
    const gone = at(500 + 2500, 500);
    expect(gone.ghost.y + gone.ghost.sprite.height).toBeLessThanOrEqual(0);
    expect([gone.grave.x, gone.grave.y]).toEqual([rest.grave.x, rest.grave.y]);
    expect([gone.ghost.x]).toEqual([rest.ghost.x]);
  });

  describe('scenery, props and the HUD (7.1, 9.3)', () => {
    // Test art: a walk pose with a ground prop (furniture), and a scrolling scenery.
    const tile = (name: string) => defineSprite({ name, origin: [0, 0], rows: ['ll', 'll'] });
    const library = buildLibrary([...LIBRARY.values(), tile('t.sky'), tile('t.tree'), tile('t.bush'), tile('t.bench')]);
    const walk: Animation = {
      name: 'pose.walk',
      scenery: 'testPark',
      frames: [
        { ...IDLE.frames[0]!, props: [{ layer: 'propBack', id: 't.bench', anchor: 'ground', offset: [-30, 0] }] },
      ],
    };
    const testPark: Scenery = {
      name: 'testPark',
      layers: [
        { depth: 'back', items: [{ id: 't.sky', x: 0, y: 0 }] },
        { depth: 'back', items: [{ id: 't.tree', x: 50, y: 60 }], pxPerFrame: 1, loopWidth: 200 },
        { depth: 'front', items: [{ id: 't.bush', x: 100, y: 130 }] },
      ],
    };
    const assets = {
      library,
      animations: new Map([...ANIMATIONS, ['pose.walk', walk]]),
      sceneries: new Map([['testPark', testPark]]),
    };
    const walking = () => {
      const s = pet('regular', { energy: 4 });
      begin(s, s.lastSeenAt, 'walk');
      return s;
    };
    const at = (s: GameState, gameNow: number, effects: Partial<Effects> = {}, realNow = 0) =>
      sceneCommands({ state: s, gameNow, realNow, effects: { ...noEffects(), ...effects }, assets });

    it('draws the scenery behind, the pet and its props, the scenery in front, then the HUD', () => {
      const s = walking();
      const n = names(at(s, s.lastSeenAt));
      const i = (name: string) => n.indexOf(name);
      expect(i('t.sky')).toBe(0);
      expect(i('t.tree')).toBe(1);
      expect(i('t.bench')).toBe(2);
      expect(i('t.bench')).toBeLessThan(i('gnocchi.trunk'));
      expect(i('t.bush')).toBeGreaterThan(i('cheeks.blush'));
      expect(i('icon.health')).toBeGreaterThan(i('t.bush'));
      expect(n.at(-1)).toMatch(/^ui\.pie\./);
    });

    it('the scenery is timed from the action’s start, in real time (9.5)', () => {
      const s = walking();
      const start = s.action!.startedAt;
      const clock = { actionStartedAt: start, realStartedAt: 7000 };
      const tree = (gameNow: number, realNow: number) =>
        sceneCommands({ state: s, gameNow, realNow, effects: { ...noEffects(), actionClock: clock }, assets }).find(
          (c) => c.sprite.name === 't.tree',
        )!.x;
      expect(tree(start, 7000)).toBe(50);
      expect(tree(start, 7000 + 10 * 500)).toBe(40);
      expect(tree(start + 60 * 10 * 500, 7000 + 10 * 500)).toBe(40); // game time doesn't move it
    });

    it('without a clock yet, the pose starts as far in as the action has run in game time', () => {
      const s = walking();
      const start = s.action!.startedAt;
      const tree = (gameNow: number, realNow: number) =>
        at(s, gameNow, {}, realNow).find((c) => c.sprite.name === 't.tree')!.x;
      expect(tree(start, 123_456)).toBe(50);
      expect(tree(start + 10 * 500, 123_456)).toBe(40);
    });

    it('the head shake moves the pet, not the furniture or the scenery', () => {
      const s = walking();
      const still = at(s, s.lastSeenAt);
      const shaking = at(s, s.lastSeenAt, { headShakeAt: 0 }, 0); // first shake frame: −1 px
      const x = (cmds: ScreenCommand[], name: string) => cmds.find((c) => c.sprite.name === name)!.x;
      expect(x(shaking, 'gnocchi.trunk')).toBe(x(still, 'gnocchi.trunk') - 1);
      expect(x(shaking, 'mouth.neutral')).toBe(x(still, 'mouth.neutral') - 1);
      for (const name of ['t.bench', 't.sky', 't.tree', 't.bush']) expect(x(shaking, name), name).toBe(x(still, name));
    });
  });

  describe('natural death: the farewell (8.2)', () => {
    const left = 1000;
    const at = (s: GameState, frame: number) => scene(s, { departureStartedAt: left }, left + frame * 500);
    const has = (cmds: ScreenCommand[], name: string) => names(cmds).includes(name);

    it('plays from the moment the pet left, with no bars: the street, the supermarket, then home', () => {
      const s = departedPet();
      expect(DEPARTURE_MS).toBe(35 * 500);
      for (let f = 0; f < 35; f++)
        expect(
          names(at(s, f)).some((n) => n.startsWith('icon.')),
          `frame ${f}`,
        ).toBe(false);
      expect(has(at(s, 0), 'scenery.street.ground')).toBe(true);
      expect(has(at(s, 6), 'scenery.supermarket.front')).toBe(true);
      expect(has(at(s, 8), 'prop.farewell.door.l')).toBe(true);
      expect(has(at(s, 9), 'prop.farewell.coin')).toBe(true);
      expect(names(at(s, 14)).some((n) => n.startsWith('scenery.'))).toBe(false);
      // Before the controller starts the clock, the first frame.
      expect(has(scene(s, {}, 123_456), 'scenery.street.ground')).toBe(true);
    });

    it('the doors close over the pet: drawn after every part of it', () => {
      const cmds = at(departedPet(), 8);
      const door = names(cmds).indexOf('prop.farewell.door.l');
      expect(door).toBeGreaterThan(names(cmds).indexOf('gnocchi.side.trunk'));
      expect(door).toBeGreaterThan(names(cmds).indexOf('eyes.open.side'));
    });

    it('shows no status and the pet is awake, even if it left from its bed', () => {
      const s = departedPet();
      s.inBed = true;
      s.stats.happiness = 0;
      s.stats.hygiene = 0;
      s.stats.energy = 0;
      for (let f = 0; f < 35; f++) {
        const n = names(at(s, f));
        expect(
          n.filter((x) => x.startsWith('status.')),
          `frame ${f}`,
        ).toEqual([]);
        expect(
          n
            .filter((x) => x.startsWith('eyes.'))
            .every((x) => x === 'eyes.open.side' || f === 5 || f === 13 || f === 24),
        ).toBe(true);
      }
    });

    it('the bag goes down on the egg’s spot, in front of the pet, which walks off the screen behind it', () => {
      const s = departedPet();
      const egg = createGame(1, T0);
      const [nextEgg] = scene(egg, {}, 0);
      for (const f of [23, 26, 34]) {
        const cmds = at(s, f);
        const bag = cmds.find((c) => c.sprite.name === 'egg')!;
        expect([bag.x, bag.y], `frame ${f}`).toEqual([nextEgg!.x, nextEgg!.y]);
        expect(cmds.indexOf(bag)).toBe(cmds.length - 1);
      }
      const sideTrunk = (cmds: ScreenCommand[]) => cmds.find((c) => c.sprite.name === 'gnocchi.side.trunk')!;
      expect(sideTrunk(at(s, 33)).x).toBeLessThan(SCREEN_WIDTH);
      expect(sideTrunk(at(s, 34)).x).toBeGreaterThanOrEqual(SCREEN_WIDTH);
    });
  });
});

describe('a birthday cake (8.5)', () => {
  /** A pet whose 20 years cake is waiting, dirty and tired (statuses the cake doesn't show). */
  const waiting = (): GameState => {
    const s = pet('regular', { age: 20, hygiene: 0, energy: 1, happiness: 1 });
    s.birthdaysCelebrated = 0;
    return s;
  };

  it('plays `pose.birthday` from its clock, in real time, with the Health bar', () => {
    const s = waiting();
    const at = (realNow: number) => names(scene(s, { birthdayStartedAt: 1000 }, realNow));
    expect(at(1000)).toEqual(expect.arrayContaining(['prop.birthday.table', 'prop.birthday.cake', 'icon.health']));
    expect(at(1000)).toContain('prop.birthday.candles.lit.1');
    expect(at(1000 + 6 * 500)).toEqual(expect.arrayContaining(['mouth.blow', 'prop.birthday.candles.blown']));
    // Past the end, it stays on the last frame until the controller celebrates the step.
    expect(at(1000 + BIRTHDAY_MS + 5000)).toContain('prop.birthday.candles.out');
    expect(names(scene(s))).not.toContain('prop.birthday.cake');
  });

  it('smiling and blushing, no other status, and no head shake over it', () => {
    const cmds = names(scene(waiting(), { birthdayStartedAt: 1000, headShakeAt: 1000 }, 1000));
    expect(cmds).toEqual(expect.arrayContaining(['mouth.smile', 'cheeks.blush']));
    for (const status of ['status.dust', 'status.darkCircles', 'status.sulk.brows', 'status.shake.cross']) {
      expect(cmds).not.toContain(status);
    }
    const still = scene(waiting(), { birthdayStartedAt: 1000 }, 1000);
    const shaken = scene(waiting(), { birthdayStartedAt: 1000, headShakeAt: 1000 }, 1000);
    expect(trunk(shaken).x).toBe(trunk(still).x);
  });

  it('an ill pet has its usual look and colors for its cake (7.2, 8.5)', () => {
    const ill = (at: number | null) => scene({ ...waiting(), ill: 'hunger' }, { birthdayStartedAt: at }, 1000);
    expect(names(ill(null))).toContain('status.illness.skull');
    expect(trunk(ill(null)).recolor).not.toBeNull();
    expect(names(ill(1000))).toEqual(expect.arrayContaining(['mouth.smile', 'cheeks.blush']));
    expect(names(ill(1000))).not.toContain('status.illness.skull');
    expect(trunk(ill(1000)).recolor).toBeNull();
  });

  it('never over a pet that died or left', () => {
    for (const s of [deadPet(), departedPet()]) {
      expect(names(scene(s, { birthdayStartedAt: 1000 }, 1000))).not.toContain('prop.birthday.cake');
    }
  });
});

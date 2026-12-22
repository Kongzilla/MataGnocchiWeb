import { describe, expect, it } from 'vitest';
import { frameAt } from '../../src/render/animation';
import type { Animation, PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import {
  ARTS_PART_MS,
  ARTS_POSE,
  BENCH_PRESS,
  GUITAR_FRAMES,
  PAINTING_FRAMES,
  PULL_UPS,
  READING_POSE,
  TREADMILL_STEPS,
  VIDEO_GAMES_POSE,
  WORKOUT_PART_MS,
  WORKOUT_POSE,
} from '../../src/render/sprites/activities';
import { POWER_NAP } from '../../src/render/sprites/sleep';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';
import type { ActionId } from '../../src/sim/types';
import { noEffects } from '../../src/ui/effects';
import { sceneLayers } from '../../src/ui/scene';
import { begin, pet } from '../helpers';

// 5e: the indoor activities (5.6). The eye, mouth and sulk rules over every type, look and status
// are checked with the other poses in compose.test.ts; the side view and the walk in walk.test.ts.

const ALL: Appearance['statuses'] = {
  depressed: true,
  happy: true,
  blush: true,
  fit: true,
  dirty: true,
  tired: true,
  wired: false,
  ill: null,
};

function look(overrides: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'adult',
    hair: null,
    mustache: false,
    cane: false,
    statuses: {
      depressed: false,
      happy: false,
      blush: false,
      fit: false,
      dirty: false,
      tired: false,
      wired: false,
      ill: null,
    },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: 0,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
    ...overrides,
  };
}

const ACTIVITIES = ['reading', 'videoGames', 'workout', 'arts'] as const;
const pose = (action: ActionId): Animation => ANIMATIONS.get(`pose.${action}`)!;
const pixels = (c: Pick<DrawCommand, 'sprite' | 'x' | 'y'>) =>
  c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [[c.x + x, c.y + y] as const])));
const draw = (a: Appearance, f: PoseFrame, shift?: readonly [number, number]) =>
  composeAppearance(a, f, LIBRARY, PET_SCREEN_ORIGIN, shift ? { shift } : {});
const named = (cmds: DrawCommand[], name: string) => cmds.find((c) => c.sprite.name === name);
const old = look({ ageStage: 'old', cane: true, mustache: true, hair: 'crew' });
const distinct = (frames: readonly PoseFrame[]) => [
  ...new Map(frames.map((f) => [JSON.stringify(f), f] as const)).values(),
];

describe('activities (5.6)', () => {
  it('every one is drawn: reading 24 s, video games 4 s, workout and arts 12 s loops', () => {
    expect(pose('reading')).toBe(READING_POSE);
    expect(pose('videoGames')).toBe(VIDEO_GAMES_POSE);
    expect(pose('workout')).toBe(WORKOUT_POSE);
    expect(pose('arts')).toBe(ARTS_POSE);
    expect(ACTIVITIES.map((a) => pose(a).frames.length * FRAME_MS)).toEqual([24000, 4000, 12000, 12000]);
    for (const a of ACTIVITIES) expect(pose(a).scenery, a).toBeUndefined();
  });

  it('the head shake moves the pet and what it holds, not the furniture', () => {
    const x = (cmds: DrawCommand[], name: string) => named(cmds, name)!.x;
    for (const action of ACTIVITIES) {
      const a = look({ action });
      for (const f of distinct(pose(action).frames)) {
        const still = draw(a, f);
        const shaken = draw(a, f, [1, 0]);
        const trunk = f.body.find((b) => b.id.includes('trunk'))!.id;
        expect(x(shaken, trunk) - x(still, trunk), action).toBe(1);
        for (const p of f.props ?? []) {
          expect(x(shaken, p.id) - x(still, p.id), `${action} ${p.id}`).toBe(p.anchor === 'ground' ? 0 : 1);
        }
        // The held props among the body parts (book, controller, guitar) move with the pet.
        for (const b of f.body.filter((p) => p.prop)) expect(x(shaken, b.id) - x(still, b.id), b.id).toBe(1);
      }
    }
    const grounded = new Set(
      ACTIVITIES.flatMap((a) =>
        pose(a).frames.flatMap((f) => (f.props ?? []).filter((p) => p.anchor === 'ground')),
      ).map((p) => p.id),
    );
    const held = new Set(
      ACTIVITIES.flatMap((a) =>
        pose(a).frames.flatMap((f) => [
          ...f.body.filter((b) => b.prop).map((b) => b.id),
          ...(f.props ?? []).filter((p) => p.anchor !== 'ground').map((p) => p.id),
        ]),
      ),
    );
    for (const id of [
      'prop.powerNap.armchair',
      'prop.videoGames.chair',
      'prop.videoGames.tv',
      'prop.workout.bar',
      'prop.workout.bench',
      'prop.workout.treadmill',
      'prop.arts.easel',
    ])
      expect(grounded.has(id), id).toBe(true);
    for (const id of [
      'prop.reading.book',
      'prop.videoGames.controller',
      'prop.arts.guitar',
      'prop.arts.palette',
      'prop.arts.brush.u',
      'prop.workout.plate',
    ])
      expect(held.has(id), id).toBe(true);
  });

  it('the cane is put aside, except on the treadmill, where the near hand is free', () => {
    const putAside = [
      ...READING_POSE.frames,
      ...VIDEO_GAMES_POSE.frames,
      ...PULL_UPS,
      ...BENCH_PRESS,
      ...GUITAR_FRAMES,
      ...PAINTING_FRAMES,
    ];
    for (const f of putAside) {
      expect(f.hides).toContain('cane');
      expect(draw(old, f).some((c) => c.sprite.name.startsWith('trait.cane'))).toBe(false);
    }
    for (const [i, f] of TREADMILL_STEPS.entries()) {
      expect(f.hides ?? []).not.toContain('cane');
      const cmds = draw(old, f);
      const lowest = (name: string) => Math.max(...pixels(named(cmds, name)!).map(([, y]) => y));
      // The side cane never goes below the feet, bob included.
      expect(lowest('trait.cane.side'), `step ${i}`).toBeLessThanOrEqual(lowest(f.body[0]!.id));
    }
  });
});

describe('reading (5.6)', () => {
  const frames = READING_POSE.frames;
  const THOUGHT = 'prop.reading.thought.';
  const thoughtIds = (f: PoseFrame) => (f.props ?? []).filter((p) => p.id.startsWith(THOUGHT)).map((p) => p.id);
  const pageId = (f: PoseFrame) => (f.props ?? []).find((p) => p.id.startsWith('prop.reading.page'))?.id ?? null;

  it('seated in the power-nap armchair, the open book on the lap among the body parts, under the hands', () => {
    const nap = POWER_NAP.frames[0]!;
    for (const f of frames) {
      expect(f.body.map((b) => b.id)).toEqual([
        'gnocchi.legs',
        'gnocchi.trunk',
        'prop.reading.book',
        'gnocchi.arms.read',
      ]);
      expect(f.body[2]!.prop).toBe(true);
      expect(f.offset).toEqual(nap.offset);
      expect(f.props![0]).toEqual({ layer: 'propBack', id: 'prop.powerNap.armchair', anchor: 'ground' });
      // No reading glasses: the nerd keeps its own.
      expect((f.props ?? []).every((p) => p.id.startsWith('prop.reading') || p.id === 'prop.powerNap.armchair')).toBe(
        true,
      );
    }
  });

  it('a page turns every 2 s: it peels up, arches over to the right, falls to the left, then a rest; never above the mouth', () => {
    expect(frames.map(pageId)).toEqual(
      frames.map((_, i) => ['prop.reading.pagePeel', 'prop.reading.pageRight', 'prop.reading.pageLeft', null][i % 4]),
    );
    for (const f of frames.slice(0, 3)) {
      const cmds = draw(look({ statuses: { ...ALL, happy: false } }), f);
      const mouth = Math.max(...pixels(named(cmds, 'mouth.neutral')!).map(([, y]) => y));
      const page = pixels(named(cmds, pageId(f)!)!);
      expect(Math.min(...page.map(([, y]) => y))).toBeGreaterThan(mouth);
    }
  });

  it('a thought every 6 s: a dot, two dots, the bubble with its topic for 4 s, the pop, a pause; four topics in 24 s', () => {
    expect(frames.length * FRAME_MS).toBe(24000);
    const science = ['science.1', 'science.2'];
    const space = ['space.1', 'space.2'];
    const love = ['love.1', 'love.1', 'love.2', 'love.3', 'love.4', 'love.5', 'love.6', 'love.7'];
    const fairyTale = ['fairyTale.1', 'fairyTale.2'];
    const expected = [science, space, love, fairyTale].flatMap((pictures) => [
      ['dots.1'],
      ['dots.2'],
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((j) => ['bubble', pictures[j % pictures.length]!]),
      ['pop'],
      [],
    ]);
    expect(frames.map(thoughtIds)).toEqual(expected.map((ids) => ids.map((id) => THOUGHT + id)));
    // Every thought sprite floats from the head, in front of everything; the pictures sit in the bubble.
    for (const f of frames)
      for (const p of (f.props ?? []).filter((q) => q.id.startsWith(THOUGHT))) {
        expect(p.layer).toBe('propFront');
        expect(p.anchor).toBe('headTop');
      }
  });

  it('a blink every 8 s; the cane is put aside', () => {
    expect(frames.map((f) => f.eyes)).toEqual(frames.map((_, i) => (i % 16 === 11 ? 'closed' : 'open')));
    for (const f of frames) expect(f.hides).toEqual(['cane']);
  });

  it('the pictures stay inside the bubble, never on its outline', () => {
    const bubbleFrame = frames[2]!;
    const [bubble, ...pictures] = (bubbleFrame.props ?? []).filter((p) => p.id.startsWith(THOUGHT));
    const ids = new Set(frames.flatMap((f) => thoughtIds(f).slice(1)).filter((id) => !id.endsWith('pop')));
    const cmds = draw(look(), bubbleFrame);
    const b = named(cmds, bubble!.id)!;
    const offset = pictures[0]!.offset!;
    const inside = (x: number, y: number) => b.sprite.rows[y - b.y]?.[x - b.x] === 'w';
    const outside: string[] = [];
    for (const id of ids) {
      const sprite = LIBRARY.get(id)!;
      const x0 = b.x + offset[0] - bubble!.offset![0];
      const y0 = b.y + offset[1] - bubble!.offset![1];
      sprite.rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch !== '.' && !inside(x0 + x, y0 + y)) outside.push(`${id} ${x},${y}`);
        });
      });
    }
    expect(outside).toEqual([]);
  });

  it('the thought never touches the pet: every type × haircut, every status, old with a mustache', () => {
    const withThought = distinct(frames).filter((f) => thoughtIds(f).length > 0);
    const touching: string[] = [];
    for (const petType of PET_TYPES)
      for (const hair of HAIR_STYLES)
        for (const f of withThought) {
          const cmds = draw(look({ petType, hair, ageStage: 'old', mustache: true, statuses: ALL }), f);
          const pet = new Set(
            cmds
              .filter((c) => !c.sprite.name.startsWith('prop.'))
              .flatMap((c) => pixels(c).map(([x, y]) => x * 1000 + y)),
          );
          // The pet's pixels and the 1-px ring around them: the thought may not touch it.
          const near = new Set([...pet].flatMap((k) => [k, k - 1000, k + 1000, k - 1, k + 1]));
          for (const c of cmds.filter((d) => d.sprite.name.startsWith(THOUGHT)))
            for (const [x, y] of pixels(c))
              if (near.has(x * 1000 + y)) touching.push(`${petType} ${hair} ${c.sprite.name}`);
        }
    expect([...new Set(touching)]).toEqual([]);
  }, 30000);

  it('on screen, the thought stays clear of the bars and the busy clock', () => {
    const s = pet('regular');
    begin(s, s.lastTickAt, 'reading');
    const effects = { ...noEffects(), actionClock: { actionStartedAt: s.action!.startedAt, realStartedAt: 0 } };
    const clashes: string[] = [];
    for (let i = 0; i < frames.length; i++) {
      const scene = sceneLayers({ state: s, gameNow: s.lastTickAt, realNow: i * FRAME_MS, effects });
      const hud = new Set(scene.overlay.flatMap((c) => pixels(c).map(([x, y]) => x * 1000 + y)));
      for (const c of scene.world.filter((d) => d.sprite.name.startsWith(THOUGHT)))
        for (const [x, y] of pixels(c)) {
          if (x < 0 || y < 0 || x >= SCREEN_WIDTH || y >= SCREEN_HEIGHT) clashes.push(`${i} off screen`);
          if (hud.has(x * 1000 + y)) clashes.push(`${i} ${c.sprite.name}`);
        }
    }
    expect([...new Set(clashes)]).toEqual([]);
  });
});

describe('video games', () => {
  const frames = VIDEO_GAMES_POSE.frames;

  it('seated: a button lit every other frame, a new screen color every 1 s, a lean on frames 4-5, a blink on frame 7', () => {
    expect(frames.map((f) => f.body.find((b) => b.prop)!.id)).toEqual(
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i % 2 ? 'prop.videoGames.controllerPress' : 'prop.videoGames.controller')),
    );
    const screen = (f: PoseFrame) => f.props!.find((p) => p.id.startsWith('prop.videoGames.screen'))!.id.slice(-1);
    const glow = (f: PoseFrame) => f.props!.find((p) => p.id.startsWith('prop.videoGames.glow'))!.id.slice(-1);
    expect(frames.map(screen).join('')).toBe('11223344');
    expect(frames.map(glow)).toEqual(frames.map(screen));
    expect(frames.map((f) => f.offset)).toEqual([0, 0, 0, 0, -1, -1, 0, 0].map((x) => [x, -9]));
    expect(frames.map((f) => f.eyes).lastIndexOf('closed')).toBe(7);
    expect(frames.filter((f) => f.eyes === 'closed')).toHaveLength(1);
  });

  it('the chair, the TV, its screen and the glow stand behind the pet', () => {
    for (const f of frames) for (const p of f.props!) expect([p.layer, p.anchor], p.id).toEqual(['propBack', 'ground']);
  });
});

describe('workout', () => {
  it('loops 4 s of pull-ups, 4 s of bench press, 4 s on the treadmill, from elapsed time', () => {
    const at = (ms: number) => frameAt(WORKOUT_POSE, 0, ms);
    expect(WORKOUT_PART_MS).toBe(4000);
    for (let ms = 0; ms < 12_000; ms += FRAME_MS) {
      const part = ms < 4000 ? PULL_UPS : ms < 8000 ? BENCH_PRESS : TREADMILL_STEPS;
      expect(part, `${ms} ms`).toContain(at(ms));
      expect(at(ms), `${ms} ms`).toBe(part[(ms / FRAME_MS) % part.length]);
    }
    expect(at(3999)).toBe(PULL_UPS[3]);
    expect(at(4000)).toBe(BENCH_PRESS[0]);
    expect(at(8000)).toBe(TREADMILL_STEPS[0]);
    expect(at(12_000)).toBe(PULL_UPS[0]); // and around again
  });

  it('pull-ups: the pet goes straight up, its hands on the same columns; at the top the mouth is behind the bar', () => {
    expect(PULL_UPS.map((f) => f.offset)).toEqual([
      [0, -5],
      [0, -14],
      [0, -22],
      [0, -14],
    ]);
    for (const fit of [false, true]) {
      const hands = PULL_UPS.map((f) => {
        const arms = LIBRARY.get(`${f.body.at(-1)!.id}${fit ? '.fit' : ''}`)!;
        return [arms.anchors.handL![0], arms.anchors.handR![0]];
      });
      expect(new Set(hands.map((h) => h.join()))).toHaveLength(1);
    }
    for (const f of PULL_UPS) {
      expect(f.body.at(-1)!.front).toBe(true);
      const top = f.offset![1] === -22;
      expect(f.eyes).toBe(top ? 'squint' : 'open');
      expect((f.hides ?? []).includes('mouth')).toBe(top);
      expect(f.props).toEqual([{ layer: 'propFront', id: 'prop.workout.bar', anchor: 'ground' }]);
    }
  });

  it('pull-ups: at the top, only the eyes show over the bar; it covers the mustache by itself', () => {
    const topFrame = PULL_UPS[2]!;
    for (const petType of PET_TYPES) {
      for (const hair of HAIR_STYLES) {
        const cmds = draw(look({ petType, hair, ageStage: 'old', mustache: true, statuses: ALL }), topFrame);
        const top = new Map<string, string>();
        for (const c of cmds) for (const [x, y] of pixels(c)) top.set(`${x},${y}`, c.sprite.name);
        const mustache = named(cmds, 'trait.mustache')!;
        for (const [x, y] of pixels(mustache))
          expect(top.get(`${x},${y}`), `${petType} ${hair}`).toBe('prop.workout.bar');
        expect(named(cmds, 'eyes.squint')).toBeDefined();
      }
    }
  });

  it('bench press: side view, lying on the back (turned counterclockwise), the plate in the near hand, on the bench', () => {
    for (const f of BENCH_PRESS) {
      expect([f.view, f.turn, f.offset, f.sulkLines]).toEqual(['side', 'ccw', [12, -23], [6, -11]]);
      expect(f.props).toEqual([
        { layer: 'propBack', id: 'prop.workout.bench', anchor: 'ground' },
        { layer: 'propFront', id: 'prop.workout.plate', anchor: 'handR' },
      ]);
    }
    expect(BENCH_PRESS.map((f) => f.body.at(-1)!.id)).toEqual([
      'gnocchi.side.arms.press',
      'gnocchi.side.arms.pressUp',
      'gnocchi.side.arms.pressUp',
      'gnocchi.side.arms.press',
    ]);
  });

  it('treadmill: the walk cycle in side view, raised onto the belt, whose marks move', () => {
    expect(TREADMILL_STEPS.map((f) => f.body[0]!.id)).toEqual([1, 2, 3, 4].map((i) => `gnocchi.side.legs.walk.${i}`));
    for (const [i, f] of TREADMILL_STEPS.entries()) {
      expect([f.view, f.offset]).toEqual(['side', [0, -5]]);
      expect(f.props!.map((p) => p.id)).toEqual(['prop.workout.treadmill', `prop.workout.belt.${(i % 2) + 1}`]);
    }
  });
});

describe('arts', () => {
  it('loops 6 s of guitar and 6 s of painting; the canvas fills in every 1.5 s', () => {
    const at = (ms: number) => frameAt(ARTS_POSE, 0, ms);
    expect(ARTS_PART_MS).toBe(6000);
    for (let ms = 0; ms < 12_000; ms += FRAME_MS) {
      expect(ms < 6000 ? GUITAR_FRAMES : PAINTING_FRAMES, `${ms} ms`).toContain(at(ms));
    }
    const canvas = (ms: number) => at(ms).props?.find((p) => p.id.startsWith('prop.arts.canvas'))?.id ?? 'blank';
    expect([6000, 7000, 7500, 8500, 9000, 10_000, 10_500, 11_500].map(canvas)).toEqual([
      'blank',
      'blank',
      'prop.arts.canvas.1',
      'prop.arts.canvas.1',
      'prop.arts.canvas.2',
      'prop.arts.canvas.2',
      'prop.arts.canvas.3',
      'prop.arts.canvas.3',
    ]);
    expect(at(12_000)).toBe(GUITAR_FRAMES[0]);
  });

  it('guitar: held among the body parts under the strumming hand, singing, two notes rising, a blink', () => {
    for (const [i, f] of GUITAR_FRAMES.entries()) {
      expect(f.body.slice(2).map((b) => [b.id, !!b.prop, !!b.front])).toEqual([
        ['prop.arts.guitar', true, true],
        [i % 2 ? 'gnocchi.arms.guitar.strum' : 'gnocchi.arms.guitar', false, true],
      ]);
      expect(f.mouth === 'open', `frame ${i}`).toBe(i % 4 < 2);
      expect(f.eyes, `frame ${i}`).toBe(i % 6 === 5 ? 'closed' : 'open');
      for (const p of f.props ?? []) expect([p.layer, p.anchor]).toEqual(['propFront', 'headTop']);
    }
  });

  it('painting: the palette over the left hand, the brush tip in the color being painted', () => {
    const brush = (f: PoseFrame) => f.props!.find((p) => p.id.startsWith('prop.arts.brush'))!.id.slice(-1);
    expect(PAINTING_FRAMES.map(brush).join('')).toBe('uuuyyyrrrrrr');
    for (const f of PAINTING_FRAMES) {
      expect(f.props).toContainEqual({ layer: 'propFront', id: 'prop.arts.palette', anchor: 'handL' });
      expect(f.props!.filter((p) => p.anchor === 'ground').every((p) => p.layer === 'propBack')).toBe(true);
    }
  });
});

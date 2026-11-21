import { describe, expect, it } from 'vitest';
import { frameAt } from '../../src/render/animation';
import type { Animation, PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN, PROP_MAX } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { BENCH_PRESS } from '../../src/render/sprites/activities';
import { DOCTOR_PART_MS, DOCTOR_POSE, REFLEX, STETHOSCOPE, THERAPY_POSE } from '../../src/render/sprites/healing';
import type { ActionId } from '../../src/sim/types';

// 5f: healing (5.7). The eye, mouth and sulk rules over every type, look and status
// are checked with the other poses in compose.test.ts.

const NO_STATUS: Appearance['statuses'] = { depressed: false, happy: false, fit: false, dirty: false, tired: false };

function look(overrides: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'adult',
    hair: null,
    mustache: false,
    cane: false,
    statuses: NO_STATUS,
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: 0,
    ...overrides,
  };
}

const ACTIONS = ['doctor', 'therapy'] as const;
const pose = (action: ActionId): Animation => ANIMATIONS.get(`pose.${action}`)!;
const pixels = (c: DrawCommand) =>
  c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));
const draw = (a: Appearance, f: PoseFrame, shift?: readonly [number, number]) =>
  composeAppearance(a, f, LIBRARY, PET_SCREEN_ORIGIN, shift ? { shift } : {});
const named = (cmds: DrawCommand[], name: string) => cmds.find((c) => c.sprite.name === name);
const old = look({ ageStage: 'old', cane: true, mustache: true, hair: 'crew' });
const distinct = (frames: readonly PoseFrame[]) => [
  ...new Map(frames.map((f) => [JSON.stringify(f), f] as const)).values(),
];
const hasCane = (cmds: DrawCommand[]) => cmds.some((c) => c.sprite.name.startsWith('trait.cane'));

describe('healing (5.7)', () => {
  it('every one is drawn: the doctor and therapy 8 s loops', () => {
    expect(pose('doctor')).toBe(DOCTOR_POSE);
    expect(pose('therapy')).toBe(THERAPY_POSE);
    expect(ACTIONS.map((a) => pose(a).frames.length * FRAME_MS)).toEqual([8000, 8000]);
    expect(ACTIONS.map((a) => pose(a).scenery)).toEqual([undefined, undefined]);
  });

  it('the head shake moves the pet and what it holds, not the furniture or the other characters', () => {
    const x = (cmds: DrawCommand[], name: string) => named(cmds, name)!.x;
    for (const action of ACTIONS) {
      const a = look({ action });
      for (const f of distinct(pose(action).frames)) {
        const still = draw(a, f);
        const shaken = draw(a, f, [1, 0]);
        const trunk = f.body.find((b) => b.id.includes('trunk'))!.id;
        expect(x(shaken, trunk) - x(still, trunk), action).toBe(1);
        for (const p of f.props ?? []) {
          expect(x(shaken, p.id) - x(still, p.id), `${action} ${p.id}`).toBe(p.anchor === 'ground' ? 0 : 1);
        }
        for (const b of f.body.filter((p) => p.prop)) expect(x(shaken, b.id) - x(still, b.id), b.id).toBe(1);
      }
    }
    const props = ACTIONS.flatMap((a) => pose(a).frames.flatMap((f) => f.props ?? []));
    const grounded = new Set(props.filter((p) => p.anchor === 'ground').map((p) => p.id));
    const held = new Set([
      ...props.filter((p) => p.anchor !== 'ground').map((p) => p.id),
      ...ACTIONS.flatMap((a) => pose(a).frames.flatMap((f) => f.body.filter((b) => b.prop).map((b) => b.id))),
    ]);
    for (const id of [
      'prop.doctor.table',
      'prop.doctor.chart',
      'prop.doctor.ravioli.stetho.1',
      'prop.doctor.ravioli.hammerTap',
      'prop.therapy.couch',
      'prop.therapy.armchair',
      'prop.therapy.clipboard.1',
      'prop.therapy.forearm.1',
    ])
      expect(grounded.has(id), id).toBe(true);
    for (const id of ['prop.therapy.thought.rain.1']) expect(held.has(id), id).toBe(true);
  });

  it('the cane is put aside', () => {
    for (const f of [...DOCTOR_POSE.frames, ...THERAPY_POSE.frames]) {
      expect(f.hides).toContain('cane');
      expect(hasCane(draw(old, f))).toBe(false);
    }
  });

  it('props fit in PROP_MAX and never use the gnocchi body colors', () => {
    const ids = new Set(
      ACTIONS.flatMap((a) =>
        pose(a).frames.flatMap((f) => [
          ...(f.props ?? []).map((p) => p.id),
          ...f.body.filter((b) => b.prop).map((b) => b.id),
        ]),
      ),
    );
    for (const id of ids) {
      const s = LIBRARY.get(id)!;
      expect(s.width, id).toBeLessThanOrEqual(PROP_MAX[0]);
      expect(s.height, id).toBeLessThanOrEqual(PROP_MAX[1]);
      for (const row of s.rows) expect(row, id).not.toMatch(/[bshBSH]/);
    }
  });
});

describe('doctor', () => {
  it('loops 4 s of stethoscope, then the reflex hammer twice, from elapsed time', () => {
    const at = (ms: number) => frameAt(DOCTOR_POSE, 0, ms);
    expect(DOCTOR_PART_MS).toBe(4000);
    for (let ms = 0; ms < 8000; ms += FRAME_MS) {
      const part = ms < 4000 ? STETHOSCOPE : REFLEX;
      expect(at(ms), `${ms} ms`).toBe(part[(ms / FRAME_MS) % part.length]);
    }
    expect(at(4000)).toBe(REFLEX[0]);
    expect(at(6000)).toBe(REFLEX[0]);
    expect(at(8000)).toBe(STETHOSCOPE[0]);
  });

  it('sitting on the table, the ravioli doctor in front; breathing in, then out; the kick', () => {
    for (const f of DOCTOR_POSE.frames) {
      expect(f.offset).toEqual([-6, -11]);
      expect(f.props!.map((p) => [p.layer, p.anchor])).toEqual([
        ['propBack', 'ground'],
        ['propBack', 'ground'],
        ['propFront', 'ground'],
      ]);
      expect(f.props![2]!.id).toMatch(/^prop\.doctor\.ravioli\./);
    }
    // Breathing in: the trunk and the arms 1 px up, eyes closed; breathing out: mouth open.
    expect(STETHOSCOPE.map((f) => f.body[1]!.offset![1])).toEqual([0, -1, -1, 0, 0, -1, -1, 0]);
    expect(STETHOSCOPE.map((f) => f.eyes)).toEqual([
      'open',
      'closed',
      'closed',
      'open',
      'open',
      'closed',
      'closed',
      'open',
    ]);
    expect(STETHOSCOPE.map((f) => f.mouth ?? null)).toEqual([null, null, null, 'open', null, null, null, 'open']);
    expect(STETHOSCOPE.filter((f) => f.props![2]!.id.endsWith('.blink'))).toHaveLength(1);
    // The kick: the leg out, the hands up off the table (the default arms), the mouth open.
    expect(REFLEX.map((f) => f.body[0]!.id)).toEqual([
      'gnocchi.legs',
      'gnocchi.legs',
      'gnocchi.legs.kick',
      'gnocchi.legs',
    ]);
    expect(REFLEX[2]!.body[2]!.id).toBe('gnocchi.arms');
    expect(REFLEX[2]!.mouth).toBe('open');
    expect(REFLEX.map((f) => f.props![2]!.id.split('.').at(-1))).toEqual([
      'hammerUp',
      'hammerTap',
      'hammerUp',
      'hammerUp',
    ]);
  });
});

describe('therapy', () => {
  const frames = THERAPY_POSE.frames;

  it('lying on the couch, turned clockwise; talking for 4 s; blinks on frames 5 and 13', () => {
    for (const f of frames) expect([f.turn, f.offset]).toEqual(['cw', [4, -35]]);
    expect(frames.map((f) => (f.mouth === 'open' ? 1 : 0)).join('')).toBe('1010101000000000');
    expect(frames.map((f) => f.body[2]!.id.split('.').at(-1)).join(' ')).toBe(
      'talk rest rest rest talk rest rest rest rest rest rest rest rest rest rest rest',
    );
    expect(frames.flatMap((f, i) => (f.eyes === 'closed' ? [i] : []))).toEqual([5, 13]);
  });

  it('the thought bubble: rain, the sun peeking out, then shining; the clipboard filling in', () => {
    const thought = (f: PoseFrame) => f.props!.find((p) => p.id.startsWith('prop.therapy.thought'))!;
    expect(frames.map((f) => thought(f).id.slice('prop.therapy.thought.'.length))).toEqual([
      ...['rain.1', 'rain.2', 'rain.1', 'rain.2', 'rain.1', 'rain.2'],
      ...['peek', 'peek', 'peek'],
      ...['sun.2', 'sun.1', 'sun.2', 'sun.1', 'sun.2', 'sun.1', 'sun.2'],
    ]);
    for (const f of frames) expect([thought(f).layer, thought(f).anchor]).toEqual(['propFront', 'headTop']);
    const clip = (f: PoseFrame) => f.props!.find((p) => p.id.startsWith('prop.therapy.clipboard'))!.id.slice(-1);
    expect(frames.map(clip).join('')).toBe('1111112222223333');
    // The clipboard, the forearm, then the armchair over both.
    for (const f of frames)
      expect(f.props!.map((p) => p.id.split('.')[2])).toEqual(['couch', 'clipboard', 'forearm', 'armchair', 'thought']);
  });
});

describe('the sulk lines on a lying pet', () => {
  const sulky = (overrides: Partial<Appearance>) =>
    look({ statuses: { ...NO_STATUS, depressed: true }, hair: 'crew', ...overrides });

  it('stand over the top of the head: [10, -11] turned clockwise (bed, couch), [6, -11] counterclockwise (bench)', () => {
    for (const f of ANIMATIONS.get('pose.sleep')!.frames) expect([f.turn, f.sulkLines]).toEqual(['cw', [10, -11]]);
    for (const f of THERAPY_POSE.frames) expect([f.turn, f.sulkLines]).toEqual(['cw', [10, -11]]);
    for (const f of BENCH_PRESS) expect([f.turn, f.sulkLines]).toEqual(['ccw', [6, -11]]);
  });

  it('just touch the head, never on it, centered on its end within 2 px, on the couch and on the bench', () => {
    const cases = [
      { a: sulky({ action: 'therapy' }), frames: THERAPY_POSE.frames, end: Math.max },
      { a: sulky({ action: 'workout' }), frames: BENCH_PRESS, end: Math.min },
    ];
    for (const { a, frames, end } of cases) {
      for (const f of distinct(frames)) {
        const cmds = draw(a, f);
        const lines = pixels(named(cmds, 'status.sulk.lines')!);
        const trunk = new Set(pixels(cmds.find((c) => c.sprite.name.endsWith('trunk'))!));
        const xy = (p: string) => p.split(',').map(Number) as [number, number];
        expect(lines.filter((p) => trunk.has(p))).toEqual([]);
        const touching = lines.some((p) => {
          const [x, y] = xy(p);
          return [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => trunk.has(`${x + dx},${y + dy}`)));
        });
        expect(touching).toBe(true);
        const xs = lines.map((p) => xy(p)[0]);
        const headEnd = end(...[...trunk].map((p) => xy(p)[0]));
        expect(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - headEnd)).toBeLessThanOrEqual(2);
      }
    }
  });
});

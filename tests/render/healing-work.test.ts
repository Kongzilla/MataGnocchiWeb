import { describe, expect, it } from 'vitest';
import { frameAt } from '../../src/render/animation';
import type { Animation, PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { actionPoseNames, composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN, PROP_MAX, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { BENCH_PRESS } from '../../src/render/sprites/activities';
import { DOCTOR_PART_MS, DOCTOR_POSE, REFLEX, STETHOSCOPE, THERAPY_POSE } from '../../src/render/sprites/healing';
import {
  BUSKING,
  BUSKING_POSE,
  COFFEE,
  DESK_JOB_PART_MS,
  DESK_JOB_POSE,
  JACKHAMMERING,
  MANUAL_LABOR_PART_MS,
  MANUAL_LABOR_POSE,
  MINING,
  TYPING,
  WHITEBOARD,
} from '../../src/render/sprites/work';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';
import type { ActionId } from '../../src/sim/types';

// 5f: healing (5.7) and work (5.8). The eye, mouth and sulk rules over every type, look and status
// are checked with the other poses in compose.test.ts.

const NO_STATUS: Appearance['statuses'] = {
  depressed: false,
  happy: false,
  blush: false,
  fit: false,
  dirty: false,
  tired: false,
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
    statuses: NO_STATUS,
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

const ACTIONS = ['doctor', 'therapy', 'deskJob', 'manualLabor', 'busking'] as const;
const pose = (action: ActionId): Animation => ANIMATIONS.get(`pose.${action}`)!;
const pixels = (c: DrawCommand) =>
  c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));
const draw = (a: Appearance, f: PoseFrame, shift?: readonly [number, number]) =>
  composeAppearance(a, f, LIBRARY, PET_SCREEN_ORIGIN, shift ? { shift } : {});
const named = (cmds: DrawCommand[], name: string) => cmds.find((c) => c.sprite.name === name);
const names = (cmds: DrawCommand[]) => cmds.map((c) => c.sprite.name);
const old = look({ ageStage: 'old', cane: true, mustache: true, hair: 'crew' });
const distinct = (frames: readonly PoseFrame[]) => [
  ...new Map(frames.map((f) => [JSON.stringify(f), f] as const)).values(),
];
const hasCane = (cmds: DrawCommand[]) => cmds.some((c) => c.sprite.name.startsWith('trait.cane'));

describe('healing and work (5.7, 5.8)', () => {
  it('every one is drawn: the doctor and therapy 8 s, the desk job and manual labor 12 s, busking 24 s', () => {
    expect(pose('doctor')).toBe(DOCTOR_POSE);
    expect(pose('therapy')).toBe(THERAPY_POSE);
    expect(pose('deskJob')).toBe(DESK_JOB_POSE);
    expect(pose('manualLabor')).toBe(MANUAL_LABOR_POSE);
    expect(pose('busking')).toBe(BUSKING_POSE);
    expect(ACTIONS.map((a) => pose(a).frames.length * FRAME_MS)).toEqual([8000, 8000, 12_000, 12_000, 24_000]);
    expect(ACTIONS.map((a) => pose(a).scenery)).toEqual([undefined, undefined, undefined, undefined, 'busking']);
  });

  it('the head shake moves the pet and what it holds, not the furniture, the other characters or the ground', () => {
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
      'prop.deskJob.desk',
      'prop.deskJob.laptop',
      'prop.deskJob.whiteboard.1',
      'prop.deskJob.counter',
      'prop.deskJob.espressoMachine',
      'prop.coffee.mug',
      'prop.manualLabor.cliff',
      'prop.manualLabor.cart',
      'prop.manualLabor.dirt',
      'prop.manualLabor.road',
      'prop.manualLabor.cone',
      'prop.manualLabor.blocks',
      'prop.manualLabor.bricks',
      'prop.busking.micStand',
      'prop.busking.case',
      'prop.busking.passerby.ravioli',
      'prop.busking.passerby.shell',
    ])
      expect(grounded.has(id), id).toBe(true);
    for (const id of [
      'prop.therapy.thought.rain.1',
      'prop.deskJob.marker',
      'prop.coffee.mugRaised',
      'prop.manualLabor.hardHat',
      'prop.manualLabor.hardHat.side',
      'prop.manualLabor.pickaxe.strike',
      'prop.manualLabor.jackhammer',
      'prop.arts.guitar',
      'prop.arts.note.1',
    ])
      expect(held.has(id), id).toBe(true);
  });

  it('the cane is put aside, except at the coffee machine and after drawing on the whiteboard', () => {
    const putAside = [
      ...DOCTOR_POSE.frames,
      ...THERAPY_POSE.frames,
      ...TYPING,
      ...WHITEBOARD.slice(0, 6),
      ...MANUAL_LABOR_POSE.frames,
      ...BUSKING_POSE.frames,
    ];
    for (const f of putAside) {
      expect(f.hides).toContain('cane');
      expect(hasCane(draw(old, f))).toBe(false);
    }
    for (const f of [...COFFEE, ...WHITEBOARD.slice(6)]) {
      expect(f.hides ?? []).not.toContain('cane');
      expect(hasCane(draw(old, f))).toBe(true);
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

describe('desk job', () => {
  it('loops 4 s of typing, 4 s at the whiteboard, 4 s at the coffee machine, from elapsed time', () => {
    const at = (ms: number) => frameAt(DESK_JOB_POSE, 0, ms);
    expect(DESK_JOB_PART_MS).toBe(4000);
    for (let ms = 0; ms < 12_000; ms += FRAME_MS) {
      const part = ms < 4000 ? TYPING : ms < 8000 ? WHITEBOARD : COFFEE;
      expect(at(ms), `${ms} ms`).toBe(part[(ms / FRAME_MS) % part.length]);
    }
    expect(at(12_000)).toBe(TYPING[0]);
  });

  it('no glasses: only the nerd keeps its own', () => {
    for (const f of distinct(DESK_JOB_POSE.frames)) {
      expect(names(draw(look({ action: 'deskJob' }), f)).some((n) => n.includes('glasses'))).toBe(false);
      expect(names(draw(look({ action: 'deskJob', petType: 'nerd' }), f)).some((n) => n.includes('glasses'))).toBe(
        true,
      );
    }
  });

  it('typing behind the desk, the hands in turn; the whiteboard filling in; the coffee from the machine', () => {
    expect(TYPING.map((f) => f.body[2]!.id.slice('gnocchi.arms.'.length)).join(' ')).toBe(
      'type type.2 type type.2 type type.2 type type.2',
    );
    for (const f of TYPING) expect(f.offset).toEqual([0, -6]);
    const board = (f: PoseFrame) => f.props!.find((p) => p.id.startsWith('prop.deskJob.whiteboard'))!.id.slice(-1);
    expect(WHITEBOARD.map(board).join('')).toBe('12345555');
    expect(WHITEBOARD.map((f) => f.props!.some((p) => p.id === 'prop.deskJob.marker'))).toEqual([
      ...[true, true, true, true, true, true],
      ...[false, false],
    ]);
    expect(COFFEE.map((f) => f.body[2]!.id)).toEqual([
      'gnocchi.arms.reachUp',
      ...['gnocchi.arms', 'gnocchi.arms', 'gnocchi.arms'],
      ...['gnocchi.arms.sip', 'gnocchi.arms.sip', 'gnocchi.arms.sip', 'gnocchi.arms.sip'],
    ]);
    expect(COFFEE.slice(0, 4).every((f) => f.props!.some((p) => p.id === 'prop.coffee.mug'))).toBe(true);
    expect(COFFEE.slice(4).every((f) => f.props!.some((p) => p.id === 'prop.coffee.mugRaised'))).toBe(true);
  });
});

describe('manual labor', () => {
  it('loops 6 s of mining and 6 s with the jackhammer, from elapsed time', () => {
    const at = (ms: number) => frameAt(MANUAL_LABOR_POSE, 0, ms);
    expect(MANUAL_LABOR_PART_MS).toBe(6000);
    for (let ms = 0; ms < 12_000; ms += FRAME_MS) {
      const part = ms < 6000 ? MINING : JACKHAMMERING;
      expect(at(ms), `${ms} ms`).toBe(part[(ms / FRAME_MS) % part.length]);
    }
    expect(at(12_000)).toBe(MINING[0]);
  });

  it('the hard hat: front and side versions, over the hair; the béret and the headband are put aside', () => {
    for (const f of MANUAL_LABOR_POSE.frames) {
      const hat = f.props!.find((p) => p.id.startsWith('prop.manualLabor.hardHat'))!;
      expect([hat.layer, hat.anchor]).toEqual(['front', 'headTop']);
      expect(hat.id).toBe(f.view === 'side' ? 'prop.manualLabor.hardHat.side' : 'prop.manualLabor.hardHat');
      expect(f.hides).toEqual(expect.arrayContaining(['beret', 'headband']));
    }
    for (const f of distinct(MANUAL_LABOR_POSE.frames)) {
      const artistic = names(draw(look({ action: 'manualLabor', petType: 'artistic' }), f));
      expect(artistic.some((n) => n.startsWith('trait.beret'))).toBe(false);
      expect(artistic.some((n) => n.startsWith('trait.eyebrowRing'))).toBe(true);
      expect(
        names(draw(look({ action: 'manualLabor', petType: 'active' }), f)).some((n) => n.startsWith('trait.headband')),
      ).toBe(false);
      expect(
        names(draw(look({ action: 'manualLabor', petType: 'nerd' }), f)).some((n) => n.startsWith('trait.glasses')),
      ).toBe(true);
    }
  });

  it('the hard hat never covers the eyes, over every type and haircut', () => {
    for (const f of distinct(MANUAL_LABOR_POSE.frames)) {
      for (const petType of PET_TYPES) {
        for (const hair of HAIR_STYLES) {
          const cmds = draw(look({ action: 'manualLabor', petType, hair, ageStage: 'old', mustache: true }), f);
          const hat = new Set(pixels(cmds.find((c) => c.sprite.name.startsWith('prop.manualLabor.hardHat'))!));
          const eyes = pixels(cmds.find((c) => c.sprite.name.startsWith('eyes.'))!);
          expect(
            eyes.filter((p) => hat.has(p)),
            `${petType} ${hair}`,
          ).toEqual([]);
        }
      }
    }
  });

  it('mining: side view, three swings; on the strike the pet leans in and the eye closes; the cracks and the pile grow', () => {
    for (const f of MINING) expect(f.view).toBe('side');
    expect(MINING.map((f) => f.body[2]!.id.slice('gnocchi.side.arms.'.length)).join(' ')).toBe(
      'pickUp pickMid pickStrike pickStrike '.repeat(3).trim(),
    );
    expect(MINING.map((f) => (f.eyes === 'closed' ? 1 : 0)).join('')).toBe('001000100010');
    expect(MINING.map((f) => f.body[1]!.offset?.[0] ?? 0).join('')).toBe('001100110011');
    const stage = (f: PoseFrame, part: string) => f.props!.find((p) => p.id.includes(`.${part}.`))?.id.slice(-1) ?? '0';
    expect(MINING.map((f) => stage(f, 'crack')).join('')).toBe('001111222233');
    expect(MINING.map((f) => stage(f, 'pile')).join('')).toBe('000111122223');
  });

  it('jackhammer: the trunk, the arms and the jackhammer shake, the legs stay; the slab cracks', () => {
    for (const [i, f] of JACKHAMMERING.entries()) {
      expect(f.view ?? 'front').toBe('front');
      expect(f.body[0]).toEqual({ id: 'gnocchi.legs' });
      expect(f.body[2]).toMatchObject({ id: 'prop.manualLabor.jackhammer', prop: true });
      expect(f.body[1]!.offset).toEqual(f.body[3]!.offset);
      expect(f.body[2]!.offset).toEqual([0, f.body[1]!.offset![1]]);
      expect(f.props!.find((p) => p.id.includes('slabCrack'))!.id.slice(-1)).toBe(String(1 + Math.floor(i / 4)));
    }
    expect(JACKHAMMERING.map((f) => f.body[1]!.offset)).toEqual(
      [0, 1, 2].flatMap(() => [
        [0, 0],
        [1, 1],
        [0, 0],
        [-1, 1],
      ]),
    );
  });
});

describe('busking', () => {
  const frames = BUSKING_POSE.frames;
  const passersBy = (f: PoseFrame) => f.props!.filter((p) => p.id.startsWith('prop.busking.passerby'));

  it('the guitar, eyes closed on every frame, singing on two frames of four', () => {
    for (const f of frames) {
      expect(f.eyes).toBe('closed');
      expect(f.body.map((b) => b.id)).toEqual([
        'gnocchi.legs',
        'gnocchi.trunk',
        'prop.arts.guitar',
        expect.stringMatching(/^gnocchi\.arms\.guitar/),
      ]);
    }
    expect(
      frames
        .slice(0, 8)
        .map((f) => (f.mouth === 'open' ? 1 : 0))
        .join(''),
    ).toBe('11001100');
  });

  it('one passer-by at a time, a new one every 6 s, in turn from the left and from the right', () => {
    for (const f of frames) expect(passersBy(f)).toHaveLength(1);
    const at = (ms: number) => passersBy(frameAt(BUSKING_POSE, 0, ms))[0]!;
    expect([0, 6000, 12_000, 18_000, 24_000].map((ms) => at(ms).id.split('.').at(-1))).toEqual([
      'ravioli',
      'penne',
      'farfalle',
      'shell',
      'ravioli',
    ]);
    expect(at(5500).id).toBe(at(0).id);
    // 16 px a frame, rightward then leftward.
    expect(at(500).offset![0] - at(0).offset![0]).toBe(16);
    expect(at(6500).offset![0] - at(6000).offset![0]).toBe(-16);
  });

  it('from fame 3, busking asks for its famous crowd first (fame, milestone 10)', () => {
    expect(actionPoseNames('busking', 5, 0, 3)).toEqual([
      'pose.busking.art5.fame3',
      'pose.busking.art5',
      'pose.busking.art3.fame3',
      'pose.busking.art3',
      'pose.busking.fame3',
      'pose.busking',
    ]);
    expect(actionPoseNames('busking', 0, 0, 5)).toEqual(['pose.busking.fame3', 'pose.busking']);
    expect(actionPoseNames('busking', 5, 0, 2.5)).toEqual(['pose.busking.art5', 'pose.busking.art3', 'pose.busking']);
    expect(actionPoseNames('arts', 5, 0, 5)).toEqual(['pose.arts.art5', 'pose.arts.art3', 'pose.arts']);
    for (const name of ['pose.busking.fame3', 'pose.busking.art3.fame3', 'pose.busking.art5.fame3'])
      expect(ANIMATIONS.has(name), name).toBe(true);
  });

  it('a famous busker: the penne and the shell film it, the ravioli and the farfalle pass as usual', () => {
    const famous = ANIMATIONS.get('pose.busking.fame3')!.frames;
    const ids = (from: number) => famous.slice(from, from + 12).map((f) => passersBy(f)[0]!.id);
    expect(ids(0)).toEqual(Array(12).fill('prop.busking.passerby.ravioli'));
    expect(ids(24)).toEqual(Array(12).fill('prop.busking.passerby.farfalle'));
    expect(ids(12)).toEqual(Array(12).fill('prop.busking.passerby.penne.phone'));
    expect(ids(36)).toEqual(Array(12).fill('prop.busking.passerby.shell.phone'));
    // They walk the same way as anyone else: only the picture changes, the phone held up above.
    famous.forEach((f, i) => {
      const [plain, star] = [passersBy(frames[i]!)[0]!, passersBy(f)[0]!];
      expect(star.offset![0], `frame ${i}`).toBe(plain.offset![0]);
    });
  });

  it('a coin flies into the case every 6 s and lands with a sparkle', () => {
    const coin = frames.map((f) => (f.props!.some((p) => p.id === 'prop.busking.coin') ? 'c' : '.'));
    const sparkle = frames.map((f) => (f.props!.some((p) => p.id === 'prop.busking.sparkle') ? 's' : '.'));
    expect(coin.slice(0, 12).join('')).toBe('........ccc.');
    expect(sparkle.slice(0, 12).join('')).toBe('...........s');
    expect(coin.join('')).toBe(coin.slice(0, 12).join('').repeat(4));
  });

  it('the busking spot is still: no scrolling, no front layer, never the body colors', () => {
    expect(SCENERIES.get('busking')).toBe(BUSKING);
    for (const layer of BUSKING.layers) {
      expect(layer.depth).toBe('back');
      expect(layer.pxPerFrame).toBeUndefined();
      for (const item of layer.items) {
        const s = LIBRARY.get(item.id)!;
        expect(s.width, item.id).toBeLessThanOrEqual(SCREEN_WIDTH);
        expect(s.height, item.id).toBeLessThanOrEqual(SCREEN_HEIGHT);
        for (const row of s.rows) expect(row, item.id).not.toMatch(/[bshBSH]/);
      }
    }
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

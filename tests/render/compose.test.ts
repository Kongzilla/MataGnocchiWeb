import { describe, expect, it } from 'vitest';
import type { Animation, PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { LAYERS, composeAppearance, composePet, petParts, pickAnimation } from '../../src/render/compose';
import type { PartRequest } from '../../src/render/compose';
import { RECOLORS } from '../../src/render/palette';
import { buildLibrary, defineSprite } from '../../src/render/sprite';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { IDLE } from '../../src/render/sprites/gnocchi';

const UP = IDLE.frames[0]!;
const DOWN = IDLE.frames[1]!;

function look(overrides: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'young',
    mustache: false,
    cane: false,
    statuses: { depressed: false, happy: false, fit: false, dirty: false, tired: false },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    ...overrides,
  };
}

const ids = (a: Appearance, frame: PoseFrame = UP) =>
  petParts(a, frame).map((r) => `${r.layer}:${r.ids.join('|')}@${r.anchor}`);

// A tiny test library: a 3×3 body with anchors, and 1×1 parts.
const body = defineSprite({
  name: 'body',
  origin: [1, 2],
  anchors: { eyes: [1, 0], headTop: [1, 0] },
  rows: ['kkk', 'kbk', 'kkk'],
});
const dot = (name: string) => defineSprite({ name, origin: [0, 0], rows: ['k'] });
const lib = buildLibrary([body, dot('eye'), dot('hat'), dot('bed'), dot('a'), dot('b')]);

describe('layer order (7.1)', () => {
  it('is body, eyes, mouth, cheeks, age traits, type trait, status overlays, action props', () => {
    expect(LAYERS).toEqual([
      'propBack',
      'body',
      'eyes',
      'mouth',
      'cheeks',
      'ageTrait',
      'typeTrait',
      'status',
      'propFront',
    ]);
  });

  it('composePet draws in layer order, whatever the request order, keeping same-layer order', () => {
    const reqs: PartRequest[] = [
      { layer: 'propFront', ids: ['a'], anchor: 'origin' },
      { layer: 'typeTrait', ids: ['hat'], anchor: 'headTop' },
      { layer: 'eyes', ids: ['eye'], anchor: 'eyes' },
      { layer: 'body', ids: ['body'], anchor: 'origin' },
      { layer: 'propBack', ids: ['bed'], anchor: 'origin' },
      { layer: 'propFront', ids: ['b'], anchor: 'origin' },
    ];
    const out = composePet(reqs, lib, [10, 10]);
    expect(out.map((c) => c.sprite.name)).toEqual(['bed', 'body', 'eye', 'hat', 'a', 'b']);
  });
});

describe('composePet', () => {
  it('skips missing sprites and uses the first candidate that exists', () => {
    const out = composePet(
      [
        { layer: 'body', ids: ['body'], anchor: 'origin' },
        { layer: 'eyes', ids: ['eyes.fancy', 'eye'], anchor: 'eyes' },
        { layer: 'status', ids: ['status.nope'], anchor: 'headTop' },
      ],
      lib,
      [10, 10],
    );
    expect(out.map((c) => c.sprite.name)).toEqual(['body', 'eye']);
  });

  it('places the sprite origin on the pet origin or on a body anchor, plus the offset', () => {
    const out = composePet(
      [
        { layer: 'body', ids: ['body'], anchor: 'origin', offset: [0, 1] },
        { layer: 'eyes', ids: ['eye'], anchor: 'eyes', offset: [2, 0] },
      ],
      lib,
      [10, 10],
    );
    // Body origin [1, 2] on [10, 11] → top-left [9, 9]. Eyes anchor [1, 0] → [10, 9], + [2, 0].
    expect(out.map((c) => [c.x, c.y])).toEqual([
      [9, 9],
      [12, 9],
    ]);
  });

  it('skips a part whose anchor no body part provides', () => {
    expect(composePet([{ layer: 'eyes', ids: ['eye'], anchor: 'eyes' }], lib, [0, 0])).toEqual([]);
    const caneless = composePet(
      [
        { layer: 'body', ids: ['body'], anchor: 'origin' },
        { layer: 'ageTrait', ids: ['a'], anchor: 'handR' },
      ],
      lib,
      [0, 0],
    );
    expect(caneless.map((c) => c.sprite.name)).toEqual(['body']);
  });

  it('applies the pet palette swap to pet layers only, not to props', () => {
    const out = composePet(
      [
        { layer: 'propBack', ids: ['bed'], anchor: 'origin' },
        { layer: 'body', ids: ['body'], anchor: 'origin' },
        { layer: 'propFront', ids: ['a'], anchor: 'origin' },
      ],
      lib,
      [0, 0],
      RECOLORS.pale,
    );
    expect(out.map((c) => c.recolor)).toEqual([null, RECOLORS.pale, null]);
  });
});

describe('petParts: what each appearance asks for', () => {
  it('base pet: legs, trunk, arms, open eyes, neutral mouth, blush', () => {
    expect(ids(look())).toEqual([
      'body:gnocchi.legs@origin',
      'body:gnocchi.trunk@origin',
      'body:gnocchi.arms@origin',
      'eyes:eyes.open@eyes',
      'mouth:mouth.neutral@mouth',
      'cheeks:cheeks.blush@cheeks',
    ]);
  });

  it('closed eyes on a blink frame and while asleep', () => {
    expect(ids(look(), IDLE.frames[6])).toContain('eyes:eyes.closed@eyes');
    expect(ids(look({ asleep: true }))).toContain('eyes:eyes.closed@eyes');
  });

  it('statuses (7.2): sulk lines, dust, dark circles, smile, fit body variants', () => {
    const all = look({ statuses: { depressed: true, happy: true, fit: true, dirty: true, tired: true } });
    expect(ids(all)).toEqual(
      expect.arrayContaining([
        'status:status.sulk@headTop',
        'status:status.dust@cheeks',
        'status:status.darkCircles@eyes',
        'mouth:mouth.smile|mouth.neutral@mouth',
        'body:gnocchi.arms.fit|gnocchi.arms@origin',
        'body:gnocchi.trunk.fit|gnocchi.trunk@origin',
      ]),
    );
  });

  it('age traits (7.3): mustache on the mouth, cane in the right hand', () => {
    expect(ids(look({ mustache: true, cane: true }))).toEqual(
      expect.arrayContaining(['ageTrait:trait.mustache@mouth', 'ageTrait:trait.cane@handR']),
    );
    expect(ids(look()).some((i) => i.startsWith('ageTrait'))).toBe(false);
  });

  it('type traits (6): glasses, headband, curly hair, cheeks; depressive is a palette swap only', () => {
    expect(ids(look({ petType: 'nerd' }))).toContain('typeTrait:trait.glasses@eyes');
    expect(ids(look({ petType: 'active' }))).toContain('typeTrait:trait.headband@headTop');
    expect(ids(look({ petType: 'artistic' }))).toContain('typeTrait:trait.curlyHair@headTop');
    expect(ids(look({ petType: 'hyperphagic' }))).toContain('cheeks:cheeks.round|cheeks.blush@cheeks');
    expect(ids(look({ petType: 'anorexic' }))).toContain('cheeks:cheeks.hollow|cheeks.blush@cheeks');
    expect(ids(look({ petType: 'depressive', recolor: 'pale' }))).toEqual(ids(look()));
    expect(ids(look({ petType: 'regular' })).some((i) => i.startsWith('typeTrait'))).toBe(false);
  });

  it('props come from the pose frame only, so they can change from frame to frame', () => {
    expect(ids(look({ inBed: true, asleep: true })).some((i) => i.startsWith('prop'))).toBe(false);
    expect(ids(look({ action: 'reading', actionStartedAt: 0 })).some((i) => i.startsWith('prop'))).toBe(false);
    const frame: PoseFrame = {
      ...UP,
      props: [
        { layer: 'propBack', id: 'prop.bed.back', anchor: 'ground' },
        { layer: 'propFront', id: 'prop.zzz.1', anchor: 'headTop', offset: [2, -3] },
      ],
    };
    expect(petParts(look(), frame).filter((r) => r.layer.startsWith('prop'))).toEqual([
      { layer: 'propBack', ids: ['prop.bed.back'], anchor: 'ground', offset: undefined },
      { layer: 'propFront', ids: ['prop.zzz.1'], anchor: 'headTop', offset: [2, -3] },
    ]);
  });

  it('a prop can skip some pet types (the nerd keeps its own glasses)', () => {
    const frame: PoseFrame = {
      ...UP,
      props: [{ layer: 'propFront', id: 'prop.readingGlasses', anchor: 'eyes', skipFor: ['nerd'] }],
    };
    expect(ids(look(), frame)).toContain('propFront:prop.readingGlasses@eyes');
    expect(ids(look({ petType: 'nerd' }), frame)).not.toContain('propFront:prop.readingGlasses@eyes');
    expect(ids(look({ petType: 'nerd' }), frame)).toContain('typeTrait:trait.glasses@eyes');
  });

  it('a frame hides slots one by one, finer than layers', () => {
    const everything = look({
      petType: 'active',
      mustache: true,
      cane: true,
      statuses: { depressed: true, happy: false, fit: false, dirty: true, tired: true },
    });
    const all = petParts(everything, UP);
    expect(all.filter((r) => r.layer !== 'body').every((r) => r.slot !== undefined)).toBe(true);
    const towel = ids(everything, { ...UP, hides: ['headband', 'cane'] });
    expect(towel).not.toContain('typeTrait:trait.headband@headTop');
    expect(towel).not.toContain('ageTrait:trait.cane@handR');
    expect(towel).toContain('ageTrait:trait.mustache@mouth');
    expect(towel).toContain('status:status.sulk@headTop');
    expect(towel).toHaveLength(all.length - 2);
  });

  it('a side-view frame asks for the side version of every face, trait and status part, with no fallback', () => {
    const everything = look({
      petType: 'hyperphagic',
      mustache: true,
      cane: true,
      statuses: { depressed: true, happy: true, fit: true, dirty: true, tired: true },
    });
    const side: PoseFrame = { ...UP, body: [{ id: 'gnocchi.side.trunk' }], view: 'side' };
    expect(ids(everything, side)).toEqual([
      'body:gnocchi.side.trunk.fit|gnocchi.side.trunk@origin',
      'eyes:eyes.open.side@eyes',
      'mouth:mouth.smile.side|mouth.neutral.side@mouth',
      'cheeks:cheeks.round.side|cheeks.blush.side@cheeks',
      'ageTrait:trait.mustache.side@mouth',
      'ageTrait:trait.cane.side@handR',
      'status:status.sulk.side@headTop',
      'status:status.dust.side@cheeks',
      'status:status.darkCircles.side@eyes',
    ]);
    expect(ids(look({ petType: 'nerd' }), side)).toContain('typeTrait:trait.glasses.side@eyes');
  });

  it('egg and grave phases ask for their own sprites', () => {
    expect(ids(look({ phase: 'egg' }))).toEqual(['body:egg@origin']);
    expect(ids(look({ phase: 'dead' }))).toEqual(['propBack:grave@origin', 'body:ghost@origin']);
  });
});

describe('composeAppearance with the real sprites', () => {
  it('draws the base gnocchi, with the face on the trunk anchors', () => {
    const out = composeAppearance(look(), UP, LIBRARY, [80, 120]);
    expect(out.map((c) => c.sprite.name)).toEqual([
      'gnocchi.legs',
      'gnocchi.trunk',
      'gnocchi.arms',
      'eyes.open',
      'mouth.neutral',
      'cheeks.blush',
    ]);
    // Cell origin [16, 31] on [80, 120]: the cell's top-left is [64, 89]. Eyes at cell [11, 15].
    const eyes = out.find((c) => c.layer === 'eyes')!;
    expect([eyes.x, eyes.y]).toEqual([64 + 11, 89 + 15]);
  });

  it('the face follows the body when it bobs, the feet stay', () => {
    const up = composeAppearance(look(), UP, LIBRARY, [80, 120]);
    const down = composeAppearance(look(), DOWN, LIBRARY, [80, 120]);
    for (const name of ['gnocchi.trunk', 'gnocchi.arms', 'eyes.open', 'mouth.neutral', 'cheeks.blush']) {
      const a = up.find((c) => c.sprite.name === name)!;
      const b = down.find((c) => c.sprite.name === name)!;
      expect([b.x, b.y], name).toEqual([a.x, a.y + 1]);
    }
    const legs = (cmds: typeof up) => cmds.find((c) => c.sprite.name === 'gnocchi.legs')!;
    expect([legs(down).x, legs(down).y]).toEqual([legs(up).x, legs(up).y]);
  });

  it('skips every layer that is not drawn yet, and the layers hidden by the gallery', () => {
    const busy = look({
      petType: 'nerd',
      mustache: true,
      cane: true,
      statuses: { depressed: true, happy: true, fit: true, dirty: true, tired: true },
      action: 'reading',
      actionStartedAt: 0,
    });
    expect(composeAppearance(busy, UP, LIBRARY, [0, 0])).toHaveLength(6);
    const hidden = new Set(['eyes', 'cheeks'] as const);
    expect(composeAppearance(look(), UP, LIBRARY, [0, 0], { hidden }).map((c) => c.layer)).toEqual([
      'body',
      'body',
      'body',
      'mouth',
    ]);
  });

  it('the depressive pet is drawn with the pale palette swap', () => {
    const out = composeAppearance(look({ petType: 'depressive', recolor: 'pale' }), UP, LIBRARY, [0, 0]);
    for (const c of out) expect(c.recolor).toBe(RECOLORS.pale);
  });

  it('a frame offset moves the whole pet', () => {
    const moved = composeAppearance(look(), { ...UP, offset: [5, -2] }, LIBRARY, [80, 120]);
    const still = composeAppearance(look(), UP, LIBRARY, [80, 120]);
    moved.forEach((c, i) => {
      expect([c.x, c.y]).toEqual([still[i]!.x + 5, still[i]!.y - 2]);
    });
  });
});

describe('props: furniture stays, held props follow the pet', () => {
  // The real pet body (it provides every anchor), plus test props.
  const prop = (name: string) => defineSprite({ name, origin: [0, 0], rows: ['rr', 'rr'] });
  const propLib = buildLibrary([...LIBRARY.values(), prop('test.bed'), prop('test.book'), prop('test.cup')]);
  const frame: PoseFrame = {
    ...UP,
    props: [
      { layer: 'propBack', id: 'test.bed', anchor: 'ground', offset: [-3, 1] },
      { layer: 'propFront', id: 'test.book', anchor: 'handR' },
      { layer: 'propFront', id: 'test.cup', anchor: 'origin' },
    ],
  };
  const pos = (cmds: ReturnType<typeof composeAppearance>, name: string) => {
    const c = cmds.find((x) => x.sprite.name === name)!;
    return [c.x, c.y];
  };

  it('a ground prop sits on the pet’s place, plus its offset', () => {
    expect(pos(composeAppearance(look(), frame, propLib, [80, 120]), 'test.bed')).toEqual([77, 121]);
  });

  it('the head shake (shift) and the frame offset move the pet and what it holds, not the furniture', () => {
    const still = composeAppearance(look(), frame, propLib, [80, 120]);
    const shaken = composeAppearance(look(), { ...frame, offset: [0, 2] }, propLib, [80, 120], { shift: [1, 0] });
    expect(pos(shaken, 'test.bed')).toEqual(pos(still, 'test.bed'));
    for (const name of ['gnocchi.trunk', 'eyes.open', 'test.book', 'test.cup']) {
      const [x, y] = pos(still, name);
      expect(pos(shaken, name), name).toEqual([x! + 1, y! + 2]);
    }
  });

  it('props are drawn behind and in front of the pet, never palette-swapped', () => {
    const out = composeAppearance(look({ petType: 'depressive', recolor: 'pale' }), frame, propLib, [80, 120]);
    expect(out[0]!.sprite.name).toBe('test.bed');
    expect(out.slice(-2).map((c) => c.sprite.name)).toEqual(['test.book', 'test.cup']);
    for (const c of out) expect(c.recolor, c.sprite.name).toBe(c.layer.startsWith('prop') ? null : RECOLORS.pale);
  });
});

describe('pickAnimation', () => {
  const reading: Animation = { name: 'pose.reading', frames: [UP] };
  const sleep: Animation = { name: 'pose.sleep', frames: [UP] };
  const all = new Map([...ANIMATIONS, ['pose.reading', reading], ['pose.sleep', sleep]]);

  it('idle by default, and when the pose is not drawn yet', () => {
    expect(pickAnimation(look(), ANIMATIONS).animation.name).toBe('pose.idle');
    expect(pickAnimation(look({ action: 'reading', actionStartedAt: 5 }), ANIMATIONS).animation.name).toBe('pose.idle');
    expect(pickAnimation(look({ inBed: true }), ANIMATIONS).animation.name).toBe('pose.idle');
  });

  it('the action’s pose, timed from the action start; the sleeping pose in bed', () => {
    expect(pickAnimation(look({ action: 'reading', actionStartedAt: 5 }), all)).toEqual({
      animation: reading,
      startedAt: 5,
    });
    expect(pickAnimation(look({ inBed: true }), all)).toEqual({ animation: sleep, startedAt: 0 });
  });
});

import { beforeAll, describe, expect, it } from 'vitest';
import type { Animation, PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { LAYERS, composeAppearance, composePet, petParts, pickAnimation } from '../../src/render/compose';
import type { PartRequest } from '../../src/render/compose';
import { ART_POSES, FAME_LOOKS } from '../../src/render/constants';
import { RECOLORS } from '../../src/render/palette';
import { buildLibrary, defineSprite, mirrorAround, turnAround } from '../../src/render/sprite';
import type { Sprite } from '../../src/render/sprite';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';
import { IDLE } from '../../src/render/sprites/gnocchi';
import { RESTAURANT_ANIMATIONS } from '../../src/render/sprites/restaurant';
import { POWER_NAP, SLEEP } from '../../src/render/sprites/sleep';
import { WALK_POSE } from '../../src/render/sprites/walk';

const UP = IDLE.frames[0]!;
const DOWN = IDLE.frames[1]!;

function look(overrides: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'young',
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
    actionStartedAt: null,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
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
  it('is body, eyes, mouth, cheeks, age traits, type trait, front, status overlays (sulk lines included), action props', () => {
    expect(LAYERS).toEqual([
      'propBack',
      'body',
      'eyes',
      'mouth',
      'cheeks',
      'ageTrait',
      'typeTrait',
      'front',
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

  it('front layer: a body part there still provides the anchors and is swapped; a prop worn there is not', () => {
    const frame: PoseFrame = {
      body: [{ id: 'body', front: true }],
      eyes: 'open',
      props: [{ layer: 'front', id: 'hat', anchor: 'headTop' }],
    };
    const reqs = petParts(look(), frame);
    expect(reqs[0]).toMatchObject({ layer: 'front', ids: ['body'], anchor: 'origin' });
    const cmds = composePet(reqs, lib, [10, 10], RECOLORS.pale);
    expect(cmds.map((c) => [c.sprite.name, c.layer, c.recolor, c.x, c.y])).toEqual([
      ['body', 'front', RECOLORS.pale, 9, 8],
      ['hat', 'front', null, 10, 8],
    ]);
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
  it('base pet: legs, trunk, arms, open eyes, neutral mouth, no blush', () => {
    expect(ids(look())).toEqual([
      'body:gnocchi.legs@origin',
      'body:gnocchi.trunk@origin',
      'body:gnocchi.arms@origin',
      'eyes:eyes.open@eyes',
      'mouth:mouth.neutral@mouth',
    ]);
  });

  it('the blush (7.2): pink cheeks, the puffed cheek and the hollow cheeks with or without pink', () => {
    const cheeks = (petType: Appearance['petType'], blush: boolean, frame: PoseFrame = UP) =>
      ids(look({ petType, statuses: { ...look().statuses, blush } }), frame).filter((i) => i.startsWith('cheeks:'));
    expect(cheeks('regular', true)).toEqual(['cheeks:cheeks.blush@cheeks']);
    expect(cheeks('regular', false)).toEqual([]);
    expect(cheeks('hyperphagic', true)).toEqual(['cheeks:cheeks.round@cheeks']);
    expect(cheeks('hyperphagic', false)).toEqual(['cheeks:cheeks.round.plain@cheeks']);
    expect(cheeks('anorexic', true)).toEqual(['cheeks:cheeks.hollow.blush@cheeks']);
    expect(cheeks('anorexic', false)).toEqual(['cheeks:cheeks.hollow@cheeks']);
    const side: PoseFrame = { ...UP, body: [{ id: 'gnocchi.side.trunk' }], view: 'side' };
    expect(cheeks('regular', true, side)).toEqual(['cheeks:cheeks.blush.side@cheeks']);
    expect(cheeks('hyperphagic', false, side)).toEqual(['cheeks:cheeks.round.plain.side@cheeks']);
    expect(cheeks('anorexic', true, side)).toEqual(['cheeks:cheeks.hollow.blush.side@cheeks']);
  });

  it('the plain puffed cheek is the puffed cheek without its pink, front and side', () => {
    for (const [round, plain] of [
      ['cheeks.round', 'cheeks.round.plain'],
      ['cheeks.round.side', 'cheeks.round.plain.side'],
    ] as const) {
      const r = LIBRARY.get(round)!;
      const p = LIBRARY.get(plain)!;
      expect(p.rows).toEqual(r.rows.map((row) => row.replaceAll('p', '.')));
      expect(p.origin).toEqual(r.origin);
    }
  });

  it('closed eyes on a blink frame and while asleep', () => {
    expect(ids(look(), IDLE.frames[6])).toContain('eyes:eyes.closed@eyes');
    expect(ids(look({ asleep: true }))).toContain('eyes:eyes.closed@eyes');
  });

  it('a frame can open the mouth (biting, sipping), over the smile, and screw the eyes shut', () => {
    const happy = look({
      statuses: {
        depressed: false,
        happy: true,
        blush: true,
        fit: false,
        dirty: false,
        tired: false,
        wired: false,
        ill: null,
      },
    });
    expect(ids(happy, { ...UP, mouth: 'open' })).toContain('mouth:mouth.open@mouth');
    expect(ids(happy, { ...UP, mouth: 'open' }).filter((i) => i.startsWith('mouth:'))).toHaveLength(1);
    expect(ids(happy)).toContain('mouth:mouth.smile|mouth.neutral@mouth');
    expect(ids(look(), { ...UP, eyes: 'squint' })).toContain('eyes:eyes.squint@eyes');
    // Asleep, open eyes are closed, but a sneeze in bed still screws them shut (7.1).
    expect(ids(look({ asleep: true }))).toContain('eyes:eyes.closed@eyes');
    expect(ids(look({ asleep: true }), { ...UP, eyes: 'squint' })).toContain('eyes:eyes.squint@eyes');
    expect(ids(look({ mustache: true }), { ...UP, mouth: 'open' })).toContain('ageTrait:trait.mustache@mouth');
  });

  it('statuses (7.2): sulk lines, dust, dark circles, smile, fit body variants', () => {
    const all = look({
      statuses: {
        depressed: true,
        happy: true,
        blush: true,
        fit: true,
        dirty: true,
        tired: true,
        wired: false,
        ill: null,
      },
    });
    expect(ids(all)).toEqual(
      expect.arrayContaining([
        'status:status.sulk.brows@headTop',
        'status:status.sulk.lines@headTop',
        'status:status.dust@cheeks',
        'status:status.darkCircles@eyes',
        'mouth:mouth.smile|mouth.neutral@mouth',
        'body:gnocchi.arms.fit|gnocchi.arms@origin',
        'body:gnocchi.trunk.fit|gnocchi.trunk@origin',
      ]),
    );
  });

  it('age traits (7.3): the haircut on the head, mustache on the mouth, cane in the right hand', () => {
    expect(ids(look({ hair: 'bob', mustache: true, cane: true }))).toEqual(
      expect.arrayContaining([
        'ageTrait:trait.hair.bob@headTop',
        'ageTrait:trait.mustache@mouth',
        'ageTrait:trait.cane@handR',
      ]),
    );
    expect(ids(look()).some((i) => i.startsWith('ageTrait'))).toBe(false);
  });

  it('type traits (6): glasses, headband, béret and eyebrow ring, cheeks; depressive is a palette swap only', () => {
    expect(ids(look({ petType: 'nerd' }))).toContain('typeTrait:trait.glasses@eyes');
    expect(ids(look({ petType: 'active' }))).toContain('typeTrait:trait.headband@headTop');
    expect(ids(look({ petType: 'artistic' }))).toEqual(
      expect.arrayContaining(['typeTrait:trait.beret@headTop', 'typeTrait:trait.eyebrowRing@eyes']),
    );
    expect(ids(look({ petType: 'hyperphagic' }))).toContain('cheeks:cheeks.round.plain@cheeks');
    expect(ids(look({ petType: 'anorexic' }))).toContain('cheeks:cheeks.hollow@cheeks');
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
      { layer: 'propBack', ids: ['prop.bed.back'], anchor: 'ground', offset: undefined, prop: true },
      { layer: 'propFront', ids: ['prop.zzz.1'], anchor: 'headTop', offset: [2, -3], prop: true },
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
      statuses: {
        depressed: true,
        happy: false,
        blush: false,
        fit: false,
        dirty: true,
        tired: true,
        wired: false,
        ill: null,
      },
    });
    const all = petParts(everything, UP);
    expect(all.filter((r) => r.layer !== 'body').every((r) => r.slot !== undefined)).toBe(true);
    const towel = ids(everything, { ...UP, hides: ['headband', 'cane'] });
    expect(towel).not.toContain('typeTrait:trait.headband@headTop');
    expect(towel).not.toContain('ageTrait:trait.cane@handR');
    expect(towel).toContain('ageTrait:trait.mustache@mouth');
    expect(towel).toContain('status:status.sulk.brows@headTop');
    expect(towel).toContain('status:status.sulk.lines@headTop');
    expect(towel).toHaveLength(all.length - 2);
  });

  it('a side-view frame asks for the side version of every face, trait and status part, with no fallback', () => {
    const everything = look({
      petType: 'hyperphagic',
      mustache: true,
      cane: true,
      statuses: {
        depressed: true,
        happy: true,
        blush: true,
        fit: true,
        dirty: true,
        tired: true,
        wired: false,
        ill: null,
      },
    });
    const side: PoseFrame = { ...UP, body: [{ id: 'gnocchi.side.trunk' }], view: 'side' };
    expect(ids(everything, side)).toEqual([
      'body:gnocchi.side.trunk.fit|gnocchi.side.trunk@origin',
      'eyes:eyes.open.side@eyes',
      'mouth:mouth.smile.side|mouth.neutral.side@mouth',
      'cheeks:cheeks.round.side@cheeks',
      'ageTrait:trait.mustache.side@mouth',
      'ageTrait:trait.cane.side@handR',
      'status:status.sulk.brows.side@headTop',
      'status:status.dust.side@cheeks',
      'status:status.darkCircles.side@eyes',
      'status:status.sulk.lines@headTop', // the lines are the same in every view, last of the statuses
    ]);
    expect(ids(look({ petType: 'nerd' }), side)).toContain('typeTrait:trait.glasses.side@eyes');
  });

  it('a frame with no body parts asks only for its props (the egg, the grave and ghost)', () => {
    const egg: PoseFrame = { body: [], eyes: 'open', props: [{ layer: 'propFront', id: 'egg', anchor: 'origin' }] };
    const all = {
      depressed: true,
      happy: true,
      blush: true,
      fit: true,
      dirty: true,
      tired: true,
      wired: false,
      ill: null,
    };
    expect(ids(look({ phase: 'egg', statuses: all, cane: true, hair: 'bob' }), egg)).toEqual(['propFront:egg@origin']);
  });

  it('each phase but alive plays its own pose: the egg, the farewell, the ghost (8.1-8.3)', () => {
    const pose = (a: Appearance) => pickAnimation(a, ANIMATIONS).animation.name;
    expect(pose(look({ phase: 'egg' }))).toBe('pose.egg');
    expect(pose(look({ phase: 'departed', inBed: true, action: 'reading' }))).toBe('pose.farewell');
    expect(pose(look({ phase: 'dead' }))).toBe('pose.ghost');
    expect(ids(look({ phase: 'egg' }), ANIMATIONS.get('pose.egg')!.frames[0]!)).toEqual(['propFront:egg@origin']);
    expect(ids(look({ phase: 'dead' }), ANIMATIONS.get('pose.ghost')!.frames[0]!)).toEqual([
      'propBack:grave@ground',
      'propFront:ghost@origin',
    ]);
  });
});

describe('composeAppearance with the real sprites', () => {
  const blushing = look({ statuses: { ...look().statuses, blush: true } });

  it('draws the base gnocchi, with the face on the trunk anchors', () => {
    const out = composeAppearance(blushing, UP, LIBRARY, [80, 120]);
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
    const up = composeAppearance(blushing, UP, LIBRARY, [80, 120]);
    const down = composeAppearance(blushing, DOWN, LIBRARY, [80, 120]);
    for (const name of ['gnocchi.trunk', 'gnocchi.arms', 'eyes.open', 'mouth.neutral', 'cheeks.blush']) {
      const a = up.find((c) => c.sprite.name === name)!;
      const b = down.find((c) => c.sprite.name === name)!;
      expect([b.x, b.y], name).toEqual([a.x, a.y + 1]);
    }
    const legs = (cmds: typeof up) => cmds.find((c) => c.sprite.name === 'gnocchi.legs')!;
    expect([legs(down).x, legs(down).y]).toEqual([legs(up).x, legs(up).y]);
  });

  it('draws every status and trait in layer order, falls back where no variant exists, skips hidden layers', () => {
    const everything = look({
      petType: 'nerd',
      mustache: true,
      cane: true,
      statuses: {
        depressed: true,
        happy: true,
        blush: true,
        fit: true,
        dirty: true,
        tired: true,
        wired: false,
        ill: null,
      },
    });
    // Fit: only the arms have a fit variant (7.2), the trunk and legs fall back to their own.
    expect(composeAppearance(everything, UP, LIBRARY, [0, 0]).map((c) => c.sprite.name)).toEqual([
      'gnocchi.legs',
      'gnocchi.trunk',
      'gnocchi.arms.fit',
      'eyes.open',
      'mouth.smile',
      'cheeks.blush',
      'trait.mustache',
      'trait.cane',
      'trait.glasses',
      'status.sulk.brows',
      'status.dust',
      'status.darkCircles',
      'status.sulk.lines',
    ]);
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

describe('statuses and traits combine (6, 7.2, 7.3)', () => {
  /** Which sprite ends up on each screen pixel (later commands paint over earlier ones). */
  function topmost(cmds: ReturnType<typeof composeAppearance>): Map<string, string> {
    const grid = new Map<string, string>();
    for (const c of cmds) {
      c.sprite.rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch !== '.') grid.set(`${c.x + x},${c.y + y}`, c.sprite.name);
        });
      });
    }
    return grid;
  }
  const pixels = (c: ReturnType<typeof composeAppearance>[number]) =>
    c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));

  const presets: Partial<Appearance>[] = [
    {},
    {
      statuses: {
        depressed: true,
        happy: true,
        blush: true,
        fit: true,
        dirty: true,
        tired: true,
        wired: false,
        ill: null,
      },
    },
    // Wired (the coffee rush): the taller eyes, the dark circles beside them, the nerd's taller lenses.
    {
      statuses: {
        depressed: true,
        happy: true,
        blush: true,
        fit: true,
        dirty: true,
        tired: true,
        wired: true,
        ill: null,
      },
    },
    {
      statuses: {
        depressed: true,
        happy: false,
        blush: false,
        fit: false,
        dirty: true,
        tired: true,
        wired: false,
        ill: null,
      },
    },
  ];
  // Young, then every haircut from 20 on, without and with the rare mustache and the cane.
  const ages: Partial<Appearance>[] = [
    {},
    ...HAIR_STYLES.flatMap((hair) => [{ hair }, { hair, mustache: true, cane: true }]),
  ];

  /** The different frames of a loop (a loop repeats frames: each is checked once). */
  const distinct = (frames: readonly PoseFrame[]) => [
    ...new Map(frames.map((f) => [JSON.stringify(f), f] as const)).values(),
  ];

  /** The action poses checked like idle and sleep (5d: food and bathing; 5e: the activities, side and turned frames included; 5f: healing and work). */
  const ACTION_POSES = [
    'burger',
    'cake',
    'salad',
    'ketchup',
    'coffee',
    'water',
    'bath',
    'washHands',
    'perfume',
    'reading',
    'videoGames',
    'workout',
    'arts',
    'walk',
    'doctor',
    'therapy',
    'vitamins',
    'hospital',
    'deskJob',
    'manualLabor',
    'busking',
    'gardening',
    'meditation',
    'cinema',
    'drinks',
    'barber',
    'spa',
  ] as const;

  /**
   * Every combination of type, look and age: awake or asleep at every idle frame, at every frame of
   * the sleeping poses (lying in bed, power nap in the armchair), and at every frame of each action
   * pose. Tens of thousands of compositions: each is composed once, both rules are checked in the
   * same pass on a pixel grid (the command on top of each pixel), and the tests read the failures.
   */
  const failures = { eyesMouth: [] as string[], sulk: [] as string[] };
  beforeAll(() => {
    const W = 160;
    const H = 144;
    const onTop = new Int32Array(W * H);
    const stamp = new Int32Array(W * H);
    let pass = 0;
    const record = (list: string[], message: string) => {
      if (list.length < 20) list.push(message);
    };
    // The opaque pixels of each sprite, x then y, listed once: the same sprites come back in every composition.
    const lists = new Map<Sprite, Int16Array>();
    const opaque = (sprite: Sprite): Int16Array => {
      let list = lists.get(sprite);
      if (!list) {
        list = Int16Array.from(
          sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [x, y]))),
        );
        lists.set(sprite, list);
      }
      return list;
    };
    const check = (cmds: ReturnType<typeof composeAppearance>, label: string) => {
      pass++;
      cmds.forEach((c, i) => {
        const list = opaque(c.sprite);
        for (let n = 0; n < list.length; n += 2) {
          const px = c.x + list[n]!;
          const py = c.y + list[n + 1]!;
          if (px < 0 || py < 0 || px >= W || py >= H) continue;
          onTop[py * W + px] = i;
          stamp[py * W + px] = pass;
        }
      });
      for (const c of cmds) {
        const sulk = c.sprite.name === 'status.sulk.lines';
        if (c.layer !== 'eyes' && c.layer !== 'mouth' && !sulk) continue;
        const allowed = sulk
          ? ['status.sulk.lines']
          : c.layer === 'mouth'
            ? [
                c.sprite.name,
                'trait.mustache',
                'cheeks.round',
                'cheeks.round.plain',
                'trait.mustache.side',
                'cheeks.round.side',
                'cheeks.round.plain.side',
              ]
            : [c.sprite.name];
        c.sprite.rows.forEach((row, y) => {
          for (let x = 0; x < row.length; x++) {
            if (row[x] === '.') continue;
            const at = (c.y + y) * W + c.x + x;
            const topCmd = stamp[at] === pass ? cmds[onTop[at]!]! : null;
            const top = topCmd ? topCmd.sprite.name : 'nothing';
            // A prop in front (furniture, the Zzz) may cover the sulk lines, as it covers the pet.
            if (sulk && topCmd?.layer === 'propFront') continue;
            if (!allowed.includes(top)) {
              const where = `${c.x + x},${c.y + y}`;
              record(sulk ? failures.sulk : failures.eyesMouth, `${label}: ${c.sprite.name} under ${top} at ${where}`);
            }
          }
        });
      }
    };
    for (const petType of PET_TYPES) {
      for (const preset of presets) {
        for (const age of ages) {
          const situations: {
            asleep: boolean;
            inBed: boolean;
            action: Appearance['action'];
            frames: readonly PoseFrame[];
            pose: string;
            art?: number;
          }[] = [
            { asleep: false, inBed: false, action: null, frames: IDLE.frames, pose: IDLE.name },
            { asleep: true, inBed: false, action: null, frames: IDLE.frames, pose: IDLE.name },
            { asleep: true, inBed: true, action: null, frames: SLEEP.frames, pose: SLEEP.name },
            { asleep: true, inBed: false, action: null, frames: POWER_NAP.frames, pose: POWER_NAP.name },
            ...ACTION_POSES.map((action) => {
              const anim = ANIMATIONS.get(`pose.${action}`)!;
              return { asleep: false, inBed: false, action, frames: anim.frames, pose: anim.name };
            }),
            // The three restaurants (5.9).
            ...RESTAURANT_ANIMATIONS.map((anim) => ({
              asleep: false,
              inBed: false,
              action: 'restaurant' as const,
              frames: anim.frames,
              pose: anim.name,
            })),
            // The Art variants (5.6, 5.8): the pink and gold notes, the butterflies.
            ...ART_POSES.actions.flatMap((action) =>
              ART_POSES.fromArt.map((art) => {
                const anim = ANIMATIONS.get(`pose.${action}.art${art}`)!;
                return { asleep: false, inBed: false, action, frames: anim.frames, pose: anim.name, art };
              }),
            ),
          ];
          for (const { asleep, inBed, action, frames, pose, art = 0 } of situations) {
            const a = look({
              petType,
              ...preset,
              ...age,
              asleep,
              inBed,
              action,
              actionStartedAt: action ? 0 : null,
              art,
            });
            const label = `${petType} ${pose} ${JSON.stringify({ ...preset, ...age, asleep })}`;
            for (const frame of distinct(frames)) check(composeAppearance(a, frame, LIBRARY, [80, 120]), label);
          }
        }
      }
    }
  }, 60_000);

  it('nothing covers the eyes; only the mustache (and the puffed cheek’s longer mouth line) covers the mouth', () => {
    expect(failures.eyesMouth).toEqual([]);
  });

  it('the sulk lines are drawn over every accessory and body part; only a prop in front covers them', () => {
    expect(failures.sulk).toEqual([]);
  });

  it('the type traits (béret, eyebrow ring, headband, glasses) sit on every haircut, and no haircut covers the cheeks', () => {
    for (const hair of HAIR_STYLES) {
      for (const petType of PET_TYPES) {
        const cmds = composeAppearance(look({ petType, hair }), UP, LIBRARY, [80, 120]);
        const top = topmost(cmds);
        for (const part of cmds.filter((c) => c.layer === 'typeTrait' || c.layer === 'cheeks')) {
          for (const p of pixels(part)) expect(top.get(p), `${hair} ${petType} ${p}`).not.toMatch(/^trait\.hair\./);
        }
      }
    }
  });

  describe('sunglasses at fame 5 (milestone 10)', () => {
    const famous = (overrides: Partial<Appearance> = {}) =>
      look({ fame: FAME_LOOKS.sunglassesFrom, action: 'restaurant', actionStartedAt: 0, ...overrides });
    const tired = { ...look().statuses, tired: true };

    it('sunglasses at fame 5, only at the restaurant and the drinks', () => {
      expect(ids(famous())).toContain('typeTrait:trait.sunglasses@eyes');
      expect(ids(famous({ action: 'drinks' }))).toContain('typeTrait:trait.sunglasses@eyes');
      expect(ids(famous({ fame: 4.5 })).join()).not.toMatch(/sunglasses/);
      for (const action of ['cinema', 'barber', 'spa', 'busking', null] as const) {
        expect(ids(famous({ action, actionStartedAt: action ? 0 : null })).join(), String(action)).not.toMatch(
          /sunglasses/,
        );
      }
    });

    it('the dark lenses cover the eyes, the dark circles too (hidden behind them)', () => {
      expect(ids(famous({ statuses: tired })).join()).not.toMatch(/darkCircles/);
      expect(ids(look({ fame: FAME_LOOKS.sunglassesFrom, statuses: tired }))).toContain(
        'status:status.darkCircles@eyes',
      );
      for (const petType of PET_TYPES) {
        for (const wired of [false, true]) {
          const a = famous({ petType, statuses: { ...tired, wired } });
          const cmds = composeAppearance(a, UP, LIBRARY, [80, 120]);
          const top = topmost(cmds);
          for (const eyes of cmds.filter((c) => c.layer === 'eyes')) {
            for (const p of pixels(eyes)) expect(top.get(p), `${petType} ${wired} ${p}`).toMatch(/^trait\.sunglasses/);
          }
        }
      }
    });

    it('the nerd wears dark lenses instead of its glasses, wired too', () => {
      for (const wired of [false, true]) {
        const parts = ids(famous({ petType: 'nerd', statuses: { ...look().statuses, wired } }));
        expect(parts).toContain('typeTrait:trait.sunglasses.nerd@eyes');
        expect(parts.join()).not.toMatch(/trait\.glasses/);
      }
    });

    it('no haircut covers the sunglasses; the eyebrow ring and the headband stay', () => {
      for (const hair of HAIR_STYLES) {
        for (const petType of PET_TYPES) {
          const cmds = composeAppearance(famous({ petType, hair, ageStage: 'adult' }), UP, LIBRARY, [80, 120]);
          const top = topmost(cmds);
          const glasses = cmds.filter((c) => c.sprite.name.startsWith('trait.sunglasses'));
          expect(glasses, `${hair} ${petType}`).toHaveLength(1);
          for (const p of pixels(glasses[0]!))
            expect(top.get(p), `${hair} ${petType} ${p}`).not.toMatch(/^trait\.hair\./);
          const names = cmds.map((c) => c.sprite.name);
          if (petType === 'artistic') expect(names).toContain('trait.eyebrowRing');
          if (petType === 'active') expect(names).toContain('trait.headband');
        }
      }
    });
  });

  it('the sulk lines float at the upper left, the béret leans to the right', () => {
    const sulky = look({ petType: 'artistic', statuses: { ...look().statuses, depressed: true } });
    const cmds = composeAppearance(sulky, UP, LIBRARY, [16, 31]); // pet cell coordinates
    const xs = (name: string) => pixels(cmds.find((c) => c.sprite.name === name)!).map((p) => Number(p.split(',')[0]));
    const lines = pixels(cmds.find((c) => c.sprite.name === 'status.sulk.lines')!).filter(
      (p) => Number(p.split(',')[1]) < 12,
    );
    const lineXs = lines.map((p) => Number(p.split(',')[0]));
    expect(Math.max(...lineXs)).toBeLessThan(16); // left half of the head
    expect(lines.some((p) => Number(p.split(',')[1]) < 8)).toBe(true); // some start in the air
    const beret = xs('trait.beret');
    expect(Math.min(...beret)).toBeGreaterThan(Math.max(...lineXs)); // no overlap with the lines
    // A small béret on top of the head, its center slightly right of the head's (15.5).
    expect(Math.max(...beret) - Math.min(...beret) + 1).toBeLessThanOrEqual(12);
    expect((Math.min(...beret) + Math.max(...beret)) / 2).toBeGreaterThan(15.5);
  });

  it('the dark circles sit right under the eyes, inside the nerd’s lenses', () => {
    const a = look({ petType: 'nerd', statuses: { ...look().statuses, tired: true } });
    const cmds = composeAppearance(a, UP, LIBRARY, [16, 31]); // pet cell coordinates
    const top = topmost(cmds);
    for (const x of [10, 11, 12, 19, 20, 21]) expect(top.get(`${x},17`), `${x},17`).toBe('status.darkCircles');
    // The lens frame closes below them, on row 18.
    expect(top.get('11,18')).toBe('trait.glasses');
    expect(top.get('20,18')).toBe('trait.glasses');
  });

  it('wired (the coffee rush): the open eyes reach up to row 14, the dark circles stay under them', () => {
    const wired = (petType: Appearance['petType']) =>
      look({ petType, statuses: { ...look().statuses, depressed: true, tired: true, wired: true, ill: null } });
    for (const petType of ['regular', 'nerd', 'artistic'] as const) {
      const top = topmost(composeAppearance(wired(petType), UP, LIBRARY, [16, 31])); // pet cell coordinates
      for (const x of [11, 20]) {
        for (const y of [14, 15, 16]) expect(top.get(`${x},${y}`), `${petType} ${x},${y}`).toBe('eyes.open.wide');
        expect(top.get(`${x},17`), `${petType} ${x},17`).toBe('status.darkCircles');
        // The sad eyebrow stays on row 13, just above the eye.
        expect(top.get(`${x},13`), `${petType} ${x},13`).toBe('status.sulk.brows');
      }
    }
    // The nerd's taller lenses close above the eyes, on row 13, and below the dark circles, on row 18.
    const nerd = topmost(composeAppearance(wired('nerd'), UP, LIBRARY, [16, 31]));
    for (const x of [10, 12, 19, 21]) {
      expect(nerd.get(`${x},13`)).toBe('trait.glasses.wide');
      expect(nerd.get(`${x},18`)).toBe('trait.glasses.wide');
    }
  });

  it('the cane never goes below the feet, and its handle never covers the hand', () => {
    for (const frame of IDLE.frames) {
      const cmds = composeAppearance(look({ cane: true }), frame, LIBRARY, [16, 31]); // pet cell coordinates
      const lowest = (name: string) =>
        Math.max(...pixels(cmds.find((c) => c.sprite.name === name)!).map((p) => Number(p.split(',')[1])));
      expect(lowest('trait.cane')).toBeLessThanOrEqual(lowest('gnocchi.legs'));
      const top = topmost(cmds);
      for (const p of pixels(cmds.find((c) => c.sprite.name === 'gnocchi.arms')!)) {
        expect(top.get(p), p).toBe('gnocchi.arms');
      }
    }
    // It touches the feet's ground row when the body sinks (the tap of the idle bob).
    const down = composeAppearance(look({ cane: true }), IDLE.frames[1]!, LIBRARY, [16, 31]);
    const caneDown = down.find((c) => c.sprite.name === 'trait.cane')!;
    expect(caneDown.y + caneDown.sprite.height - 1).toBe(30);
  });
});

describe('petParts: wired (the coffee rush, 7.2)', () => {
  const wired = (petType: Appearance['petType'] = 'regular', more: Partial<Appearance> = {}) =>
    look({ petType, statuses: { ...look().statuses, tired: true, wired: true, ill: null }, ...more });
  const side: PoseFrame = { ...UP, body: [{ id: 'gnocchi.side.trunk' }], view: 'side' };

  it('asks for the taller open eyes, front and side; the dark circles don’t change', () => {
    expect(ids(wired())).toEqual(
      expect.arrayContaining(['eyes:eyes.open.wide@eyes', 'status:status.darkCircles@eyes']),
    );
    expect(ids(wired(), side)).toEqual(
      expect.arrayContaining(['eyes:eyes.open.wide.side@eyes', 'status:status.darkCircles.side@eyes']),
    );
  });

  it('closed and squinting eyes don’t change', () => {
    for (const [a, frame, eyes] of [
      [wired(), IDLE.frames[6]!, 'eyes.closed'],
      [wired('regular', { asleep: true }), UP, 'eyes.closed'],
      [wired('regular', { shaking: true }), UP, 'eyes.closed'],
      [wired(), { ...UP, eyes: 'squint' as const }, 'eyes.squint'],
    ] as const) {
      expect(ids(a, frame)).toContain(`eyes:${eyes}@eyes`);
    }
  });

  it('the nerd’s lenses grow with the eyes, front and side, blinking too, so they never jump', () => {
    expect(ids(wired('nerd'))).toContain('typeTrait:trait.glasses.wide@eyes');
    expect(ids(wired('nerd'), IDLE.frames[6]!)).toContain('typeTrait:trait.glasses.wide@eyes');
    expect(ids(wired('nerd'), side)).toEqual(
      expect.arrayContaining(['eyes:eyes.open.wide.side@eyes', 'typeTrait:trait.glasses.wide.side@eyes']),
    );
  });

  it('the taller eyes are the plain ones plus a row on top', () => {
    for (const v of ['', '.side']) {
      const open = LIBRARY.get(`eyes.open${v}`)!;
      const wide = LIBRARY.get(`eyes.open.wide${v}`)!;
      expect(wide.rows).toEqual([open.rows[0], ...open.rows]);
      expect(wide.origin).toEqual([open.origin[0], open.origin[1] + 1]);
    }
  });

  it('the taller lenses are the plain ones with a row added above the eyes, the side lens moved up a row', () => {
    const front = LIBRARY.get('trait.glasses')!;
    const wideFront = LIBRARY.get('trait.glasses.wide')!;
    expect(wideFront.rows).toEqual([front.rows[0], front.rows[2], ...front.rows.slice(1)]);
    const sideLens = LIBRARY.get('trait.glasses.side')!;
    const wideSide = LIBRARY.get('trait.glasses.wide.side')!;
    expect(wideSide.rows).toEqual([
      sideLens.rows[0],
      sideLens.rows[2],
      sideLens.rows[1],
      sideLens.rows[2],
      sideLens.rows[3],
    ]);
    expect(wideSide.origin).toEqual([sideLens.origin[0], sideLens.origin[1] + 1]);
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

describe('lying down: a quarter turn (7.1)', () => {
  const prop = (name: string) => defineSprite({ name, origin: [0, 1], rows: ['rr', 'rR'] });
  const propLib = buildLibrary([...LIBRARY.values(), prop('test.bed'), prop('test.zzz')]);
  const busy = look({
    petType: 'artistic',
    hair: 'sidePonytail',
    mustache: true,
    statuses: {
      depressed: true,
      happy: true,
      blush: true,
      fit: true,
      dirty: true,
      tired: true,
      wired: false,
      ill: null,
    },
  });
  const props: PoseFrame['props'] = [
    { layer: 'propBack', id: 'test.bed', anchor: 'ground', offset: [-3, 1] },
    { layer: 'propFront', id: 'test.zzz', anchor: 'headTop', offset: [2, -5] },
  ];
  /** Screen pixel → palette key of the pet layers (props and the upright sulk lines left out). */
  function petPixels(cmds: ReturnType<typeof composeAppearance>): Map<string, string> {
    const out = new Map<string, string>();
    for (const c of cmds.filter((x) => !x.layer.startsWith('prop') && x.sprite.name !== 'status.sulk.lines')) {
      c.sprite.rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch !== '.') out.set(`${c.x + x},${c.y + y}`, ch);
        });
      });
    }
    return out;
  }

  it.each(['cw', 'ccw'] as const)('draws the standing pet turned %s around its origin, pixel for pixel', (turn) => {
    const o = [80, 120] as const;
    const standing = petPixels(composeAppearance(busy, DOWN, LIBRARY, o));
    const lying = petPixels(composeAppearance(busy, { ...DOWN, turn }, LIBRARY, o));
    const expected = new Map(
      [...standing].map(([p, ch]) => {
        const [x, y] = p.split(',').map(Number) as [number, number];
        return [turnAround(o, [x, y], turn).join(','), ch];
      }),
    );
    expect(lying).toEqual(expected);
  });

  it('props on the pet go to its turned anchor and stay upright; furniture and the palette swap are unchanged', () => {
    const o = [80, 120] as const;
    const pale = { ...busy, petType: 'depressive' as const, recolor: 'pale' as const };
    const standing = composeAppearance(pale, { ...UP, props }, propLib, o);
    const lying = composeAppearance(pale, { ...UP, props, turn: 'cw', offset: [-9, -27] }, propLib, o);
    const find = (cmds: typeof standing, name: string) => cmds.find((c) => c.sprite.name === name)!;
    expect(find(lying, 'test.bed')).toEqual(find(standing, 'test.bed'));
    // The pet origin moves to (71, 93). Standing, the trunk's headTop would be 23 px above it, at
    // (71, 70); turned clockwise it lands 23 px to the right, at (94, 93). The prop's origin [0, 1]
    // goes there, plus its offset [2, -5], in screen directions.
    const zzz = find(lying, 'test.zzz');
    expect(zzz.sprite.rows).toEqual(['rr', 'rR']); // upright
    expect([zzz.x, zzz.y]).toEqual([96, 87]);
    expect(find(lying, 'gnocchi.trunk').recolor).toBe(RECOLORS.pale);
    expect(zzz.recolor).toBeNull();
  });
});

describe('facing left: a mirror (7.1)', () => {
  const prop = (name: string) => defineSprite({ name, origin: [0, 1], rows: ['rr', 'rR'] });
  const propLib = buildLibrary([...LIBRARY.values(), prop('test.bed'), prop('test.held')]);
  const old = look({
    petType: 'depressive',
    recolor: 'pale',
    ageStage: 'old',
    hair: 'sidePonytail',
    mustache: true,
    cane: true,
    statuses: {
      depressed: true,
      happy: true,
      blush: true,
      fit: true,
      dirty: true,
      tired: true,
      wired: false,
      ill: null,
    },
  });
  const props: PoseFrame['props'] = [
    { layer: 'propBack', id: 'test.bed', anchor: 'ground', offset: [-3, 1] },
    { layer: 'propFront', id: 'test.held', anchor: 'handR', offset: [2, -5] },
  ];
  /** Screen pixel → palette key and recolor of everything not on `ground`. */
  function pixels(cmds: ReturnType<typeof composeAppearance>): Map<string, string> {
    const out = new Map<string, string>();
    for (const c of cmds.filter((x) => x.sprite.name !== 'test.bed')) {
      c.sprite.rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch !== '.') out.set(`${c.x + x},${c.y + y}`, `${ch}${c.recolor ? '*' : ''}`);
        });
      });
    }
    return out;
  }

  it.each(WALK_POSE.frames.map((f, i) => ({ f, i })))(
    'draws walk frame $i mirrored across the pet origin, pixel for pixel, props included',
    ({ f }) => {
      const o = [80, 120] as const;
      const frame: PoseFrame = { ...f, props, offset: [-7, 2] };
      const facingRight = composeAppearance(old, frame, propLib, o);
      const facingLeft = composeAppearance(old, { ...frame, flip: true }, propLib, o);
      // The offset moves the pet in screen directions: the mirror is across the moved origin.
      const pivot = [o[0] - 7, o[1] + 2] as const;
      const expected = new Map(
        [...pixels(facingRight)].map(([p, v]) => {
          const [x, y] = p.split(',').map(Number) as [number, number];
          return [mirrorAround(pivot, [x, y]).join(','), v];
        }),
      );
      expect(pixels(facingLeft)).toEqual(expected);
      // Same draw order, and the furniture on the ground doesn't move.
      expect(facingLeft.map((c) => c.sprite.name)).toEqual(facingRight.map((c) => c.sprite.name));
      const bed = (cmds: typeof facingLeft) => cmds.find((c) => c.sprite.name === 'test.bed');
      expect(bed(facingLeft)).toEqual(bed(facingRight));
    },
  );

  it('a frame is never turned and flipped at once', () => {
    expect(() => composeAppearance(old, { ...UP, turn: 'cw', flip: true }, LIBRARY, [80, 120])).toThrow();
    for (const anim of ANIMATIONS.values()) {
      for (const f of anim.frames) expect(f.turn && f.flip, anim.name).toBeFalsy();
    }
  });
});

describe('the head shake look (5.2)', () => {
  const shaking = (overrides: Partial<Appearance> = {}) => look({ shaking: true, ...overrides });
  const cross = 'status:status.shake.cross@headTop';

  it('shuts the eyes (a squint stays a squint), adds the sad eyebrows and the cross, last of the statuses', () => {
    const parts = ids(shaking());
    expect(parts).toContain('eyes:eyes.closed@eyes');
    expect(parts).toContain('status:status.sulk.brows@headTop');
    expect(parts.at(-1)).toBe(cross);
    expect(ids(shaking(), { ...UP, eyes: 'squint' })).toContain('eyes:eyes.squint@eyes');
    expect(ids(look())).not.toContain(cross);
    expect(ids(look()).some((i) => i.includes('sulk'))).toBe(false);
  });

  it('a depressed pet frowns once, the cross comes after the sulk lines', () => {
    const parts = ids(shaking({ statuses: { ...look().statuses, depressed: true } }));
    expect(parts.filter((i) => i.includes('status.sulk.brows'))).toHaveLength(1);
    expect(parts.slice(-2)).toEqual(['status:status.sulk.lines@headTop', cross]);
  });

  it('side view: the side eyebrows and the same cross; a frame can hide the cross', () => {
    const side: PoseFrame = { ...UP, body: [{ id: 'gnocchi.side.trunk' }], view: 'side' };
    expect(ids(shaking(), side)).toEqual(
      expect.arrayContaining(['eyes:eyes.closed.side@eyes', 'status:status.sulk.brows.side@headTop', cross]),
    );
    expect(ids(shaking(), { ...UP, hides: ['shakeCross'] })).not.toContain(cross);
  });

  /** Screen pixels of each command, by sprite name. */
  const pixelSet = (c: ReturnType<typeof composeAppearance>[number]) => {
    const out = new Set<string>();
    c.sprite.rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch !== '.') out.add(`${c.x + x},${c.y + y}`);
      });
    });
    return out;
  };
  const bounds = (px: Set<string>) => {
    const xs = [...px].map((p) => Number(p.split(',')[0]));
    const ys = [...px].map((p) => Number(p.split(',')[1]));
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  };
  const sulkyShaking = (petType: Appearance['petType'], hair: Appearance['hair']) =>
    shaking({
      petType,
      hair,
      mustache: true,
      statuses: {
        depressed: true,
        happy: true,
        blush: true,
        fit: true,
        dirty: true,
        tired: true,
        wired: false,
        ill: null,
      },
    });

  /** The cross, and the ill pet's skull (7.2) that sits in its place when the head doesn't shake. */
  const FLOATING = [
    { sprite: 'status.shake.cross', look: {} },
    { sprite: 'status.illness.skull', look: { shaking: false } },
  ];
  const floatingLook = (petType: Appearance['petType'], hair: Appearance['hair'], over: Partial<Appearance>) => {
    const a = { ...sulkyShaking(petType, hair), ...over };
    return a.shaking ? a : { ...a, statuses: { ...a.statuses, ill: 'fever' as const } };
  };

  it.each(FLOATING)(
    '$sprite floats at the upper right, clear of the pet and everything on it, front and side, every type and haircut',
    ({ sprite, look: over }) => {
      const frames = [...IDLE.frames, ...WALK_POSE.frames];
      const overlaps: string[] = [];
      for (const petType of PET_TYPES) {
        for (const hair of [null, ...HAIR_STYLES]) {
          for (const frame of frames) {
            const cmds = composeAppearance(floatingLook(petType, hair, over), frame, LIBRARY, [16, 31]); // cell coordinates
            const x = cmds.find((c) => c.sprite.name === sprite)!;
            const mine = pixelSet(x);
            const b = bounds(mine);
            // Columns 26-34, rows 1-9 of the cell, moved with the bob.
            expect([b.x0, b.x1], `${petType} ${hair}`).toEqual([26, 34]);
            expect(b.y1 - b.y0).toBe(8);
            for (const c of cmds.filter((other) => other !== x)) {
              for (const p of pixelSet(c)) if (mine.has(p)) overlaps.push(`${petType} ${hair} ${c.sprite.name} ${p}`);
            }
          }
        }
      }
      expect(overlaps.slice(0, 10)).toEqual([]);
    },
  );

  it.each(FLOATING)(
    '$sprite, lying down, stays upright beside the sulk lines on the head-end side, clear of everything',
    ({ sprite, look: over }) => {
      // Each distinct lying frame once (the workout repeats its loops).
      const lying = [...ANIMATIONS.values()].flatMap((anim) => [
        ...new Map(anim.frames.filter((f) => f.turn).map((f) => [JSON.stringify(f), { anim, f }] as const)).values(),
      ]);
      expect(new Set(lying.map(({ anim }) => anim.name))).toEqual(
        new Set(['pose.sleep', 'pose.sleep.sneeze', 'pose.therapy', 'pose.hospital', 'pose.workout', 'pose.spa']),
      );
      const upright = LIBRARY.get(sprite)!.rows;
      const overlaps: string[] = [];
      for (const petType of PET_TYPES) {
        for (const hair of [null, 'sidePonytail', 'topBun'] as const) {
          for (const { anim, f } of lying) {
            const inBed = anim.name.startsWith('pose.sleep');
            const action = inBed ? null : anim.name === 'pose.therapy' ? 'therapy' : 'workout';
            const a = {
              ...floatingLook(petType, hair, over),
              asleep: inBed,
              inBed,
              action,
              actionStartedAt: 0,
            } as const;
            const cmds = composeAppearance(a, f, LIBRARY, [80, 120]);
            const x = cmds.find((c) => c.sprite.name === sprite)!;
            expect(x.sprite.rows).toEqual(upright);
            const mine = pixelSet(x);
            const lines = bounds(pixelSet(cmds.find((c) => c.sprite.name === 'status.sulk.lines')!));
            const b = bounds(mine);
            // Beside the lines, 2 px away, on the head-end side; its bottom 2 px above theirs, on screen.
            if (f.turn === 'cw') expect(b.x0 - lines.x1, anim.name).toBe(3);
            else expect(lines.x0 - b.x1, anim.name).toBe(3);
            expect(lines.y1 - b.y1, anim.name).toBe(2);
            expect(b.y0, anim.name).toBeGreaterThanOrEqual(0);
            for (const c of cmds.filter((other) => other !== x)) {
              for (const p of pixelSet(c))
                if (mine.has(p)) overlaps.push(`${anim.name} ${petType} ${c.sprite.name} ${p}`);
            }
          }
        }
      }
      expect(overlaps.slice(0, 10)).toEqual([]);
    },
  );

  it('a prop in front covers it, like the rest of the pet', () => {
    const front = defineSprite({ name: 'test.front', origin: [0, 0], rows: ['r'] });
    const lib = buildLibrary([...LIBRARY.values(), front]);
    const frame: PoseFrame = { ...UP, props: [{ layer: 'propFront', id: 'test.front', anchor: 'ground' }] };
    const order = composeAppearance(shaking(), frame, lib, [80, 120]).map((c) => c.sprite.name);
    expect(order.indexOf('status.shake.cross')).toBeLessThan(order.indexOf('test.front'));
  });
});

describe('sleeping (5.4): in bed and the power nap', () => {
  const old = look({
    ageStage: 'old',
    hair: 'sideSweep',
    mustache: true,
    cane: true,
    statuses: { ...look().statuses, depressed: true, tired: true },
  });
  const poses = [
    { anim: SLEEP, a: { ...old, asleep: true, inBed: true }, furniture: ['prop.sleep.bed', 'prop.sleep.blanket'] },
    {
      anim: POWER_NAP,
      a: { ...old, asleep: true, action: 'powerNap' as const },
      furniture: ['prop.powerNap.armchair'],
    },
  ];
  const byName = (cmds: ReturnType<typeof composeAppearance>, prefix: string) =>
    cmds.filter((c) => c.sprite.name === prefix || c.sprite.name.startsWith(`${prefix}.`));

  it('pickAnimation plays them: the sleeping pose in bed, the nap timed from its start', () => {
    expect(pickAnimation(poses[0]!.a, ANIMATIONS)).toEqual({ animation: SLEEP, startedAt: 0 });
    expect(pickAnimation({ ...poses[1]!.a, actionStartedAt: 7 }, ANIMATIONS)).toEqual({
      animation: POWER_NAP,
      startedAt: 7,
    });
  });

  it.each(poses)('$anim.name: the eyes are closed and drawn, and the cane is put aside', ({ anim, a }) => {
    for (const frame of anim.frames) {
      const cmds = composeAppearance(a, frame, LIBRARY, [80, 120]);
      expect(cmds.filter((c) => c.layer === 'eyes').map((c) => c.sprite.name)).toEqual(['eyes.closed']);
      expect(byName(cmds, 'trait.cane')).toEqual([]);
      expect(byName(cmds, 'trait.hair')).toHaveLength(1);
    }
  });

  it.each(poses)(
    '$anim.name: in the head shake the pet and the Zzz move, the furniture stays',
    ({ anim, a, furniture }) => {
      for (const frame of anim.frames) {
        const still = composeAppearance(a, frame, LIBRARY, [80, 120]);
        const shaken = composeAppearance(a, frame, LIBRARY, [80, 120], { shift: [1, 0] });
        for (const name of furniture) {
          const s = byName(still, name);
          expect(
            byName(shaken, name).map((c) => [c.x, c.y]),
            name,
          ).toEqual(s.map((c) => [c.x, c.y]));
        }
        for (const name of ['gnocchi.trunk', 'eyes.closed', 'status.sulk', 'trait.hair', 'prop.zzz']) {
          const s = byName(still, name);
          expect(
            byName(shaken, name).map((c) => [c.x, c.y]),
            name,
          ).toEqual(s.map((c) => [c.x + 1, c.y]));
        }
      }
      // Every frame has its furniture, and most have a Zzz.
      const frames = anim.frames.map((f) => composeAppearance(a, f, LIBRARY, [80, 120]));
      for (const cmds of frames) for (const name of furniture) expect(byName(cmds, name).length, name).toBe(1);
      expect(frames.filter((cmds) => byName(cmds, 'prop.zzz').length > 0).length).toBeGreaterThanOrEqual(4);
    },
  );

  it('in bed the pet lies on its side: turned a quarter, the head on the pillow side (right)', () => {
    const cmds = composeAppearance(poses[0]!.a, SLEEP.frames[0]!, LIBRARY, [80, 120]);
    /** Screen bounds of the drawn pixels: [left, top, right, bottom]. */
    const bounds = (c: (typeof cmds)[number]): [number, number, number, number] => {
      const xs: number[] = [];
      const ys: number[] = [];
      c.sprite.rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch === '.') return;
          xs.push(c.x + x);
          ys.push(c.y + y);
        });
      });
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    };
    const [left, top, right, bottom] = bounds(byName(cmds, 'gnocchi.trunk')[0]!);
    expect([right - left + 1, bottom - top + 1]).toEqual([18, 22]); // the 22×18 pillow shape, on its side
    expect(bounds(byName(cmds, 'trait.hair')[0]!)[2]).toBeGreaterThan(right); // the top of the head points right
    const bed = bounds(byName(cmds, 'prop.sleep.bed')[0]!);
    expect(left).toBeGreaterThan(bed[0]);
    expect(right).toBeLessThan(bed[2]);
  });

  it('in bed the head rests on a plump pillow: it shows beside the head on 7 rows (3 before), and under it', () => {
    const plain = look({ asleep: true, inBed: true });
    for (const frame of SLEEP.frames) {
      const cmds = composeAppearance(plain, frame, LIBRARY, [80, 120]);
      const top = new Map<string, string>();
      for (const c of cmds) {
        c.sprite.rows.forEach((row, y) => {
          [...row].forEach((ch, x) => {
            if (ch !== '.') top.set(`${c.x + x},${c.y + y}`, `${c.sprite.name}:${ch}`);
          });
        });
      }
      const trunk = byName(cmds, 'gnocchi.trunk')[0]!;
      const trunkPixels = trunk.sprite.rows.flatMap((row, y) =>
        [...row].flatMap((ch, x) => (ch === '.' ? [] : [[trunk.x + x, trunk.y + y] as const])),
      );
      const right = Math.max(...trunkPixels.map(([x]) => x));
      const bottom = Math.max(...trunkPixels.map(([, y]) => y));
      // White pillow just right of the head, between it and the headboard.
      const rowsBeside = new Set<number>();
      for (let y = bottom - 12; y <= bottom; y++) {
        for (let x = right + 1; x <= right + 6; x++) if (top.get(`${x},${y}`) === 'prop.sleep.bed:w') rowsBeside.add(y);
      }
      expect(rowsBeside.size).toBeGreaterThanOrEqual(7);
      // Its grey shaded bottom shows under the head.
      const under = [...Array(8).keys()].map((i) => top.get(`${right - i},${bottom + 1}`));
      expect(under.filter((p) => p === 'prop.sleep.bed:g').length).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('a prop among the body parts (BodyPart.prop)', () => {
  // The guitar or the book: drawn between the trunk and the arms that hold it.
  const held = defineSprite({ name: 'test.held', origin: [0, 0], rows: ['rr', 'rR'] });
  const heldLib = buildLibrary([...LIBRARY.values(), held]);
  const frame: PoseFrame = {
    ...UP,
    body: [
      { id: 'gnocchi.legs' },
      { id: 'gnocchi.trunk' },
      { id: 'test.held', prop: true, offset: [1, -2] },
      { id: 'gnocchi.arms' },
    ],
  };
  const fitPale = look({ petType: 'depressive', recolor: 'pale', statuses: { ...look().statuses, fit: true } });

  it('is asked for in the frame order, as a prop: no fit variant', () => {
    const body = petParts(fitPale, frame).filter((r) => r.layer === 'body');
    expect(body.map((r) => r.ids.join('|'))).toEqual([
      'gnocchi.legs.fit|gnocchi.legs',
      'gnocchi.trunk.fit|gnocchi.trunk',
      'test.held',
      'gnocchi.arms.fit|gnocchi.arms',
    ]);
    expect(body[2]).toMatchObject({ anchor: 'origin', offset: [1, -2], prop: true });
  });

  it('is drawn between the trunk and the arms, never palette-swapped, and provides no anchors', () => {
    const cmds = composeAppearance(fitPale, frame, heldLib, [16, 31]); // pet cell coordinates
    expect(cmds.filter((c) => c.layer === 'body').map((c) => c.sprite.name)).toEqual([
      'gnocchi.legs',
      'gnocchi.trunk',
      'test.held',
      'gnocchi.arms.fit',
    ]);
    const drawn = cmds.find((c) => c.sprite.name === 'test.held')!;
    expect([drawn.x, drawn.y, drawn.recolor]).toEqual([17, 29, null]);
    expect(cmds.find((c) => c.sprite.name === 'gnocchi.trunk')!.recolor).toBe(RECOLORS.pale);
    // A body prop with anchors would not move them: the eyes stay on the trunk's.
    expect(composeAppearance(fitPale, frame, heldLib, [16, 31]).find((c) => c.layer === 'eyes')).toMatchObject({
      x: 11,
      y: 15,
    });
  });

  it('stays upright when the pet lies down', () => {
    const turned = composeAppearance(fitPale, { ...frame, turn: 'cw' }, heldLib, [80, 120]);
    const drawn = turned.find((c) => c.sprite.name === 'test.held')!;
    expect(drawn.sprite).toBe(held);
    // Like any prop on the pet: at the turned origin, plus its offset in screen directions.
    expect([drawn.x, drawn.y]).toEqual([81, 118]);
  });
});

describe('the sulk: eyebrows on the skin, lines floating over everything (7.2)', () => {
  const sulky = (overrides: Partial<Appearance> = {}) =>
    look({ statuses: { ...look().statuses, depressed: true }, ...overrides });
  /** The sulk sprite of milestone 5b, before it was split in two: lines and eyebrows. */
  const OLD_SULK = defineSprite({
    name: 'old.sulk',
    origin: [11, 4],
    rows: [
      '....u............',
      '..u.u............',
      '..u.u.u..........',
      'u.u.u.u..........',
      'u.c.u.u..........',
      'c...c.u..........',
      '......c..........',
      '.................',
      '.......k......k..',
      '......k........k.',
    ],
  });
  const pixelsOf = (cmds: ReturnType<typeof composeAppearance>) => {
    const out = new Map<string, string>();
    for (const c of cmds) {
      c.sprite.rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch !== '.') out.set(`${c.x + x},${c.y + y}`, ch);
        });
      });
    }
    return out;
  };

  it('standing, the eyebrows and the lines together draw exactly the old sulk sprite', () => {
    for (const frame of [UP, DOWN]) {
      const cmds = composeAppearance(sulky(), frame, LIBRARY, [80, 120]);
      const split = cmds.filter((c) => c.sprite.name === 'status.sulk.brows' || c.sprite.name === 'status.sulk.lines');
      expect(split).toHaveLength(2);
      const trunk = cmds.find((c) => c.sprite.name === 'gnocchi.trunk')!;
      const headTop = [trunk.x + 16, trunk.y + 8];
      const old = {
        layer: 'status' as const,
        sprite: OLD_SULK,
        x: headTop[0]! - 11,
        y: headTop[1]! - 4,
        recolor: null,
      };
      expect(pixelsOf(split)).toEqual(pixelsOf([old]));
    }
  });

  it('the lines are the last status, over the pet and its accessories; a prop in front covers them (agreed in 5g)', () => {
    const cover = defineSprite({ name: 'test.cover', origin: [0, 0], rows: ['kkkkkkkkkkkk'] });
    const coverLib = buildLibrary([...LIBRARY.values(), cover]);
    const frame: PoseFrame = {
      ...UP,
      props: [{ layer: 'propFront', id: 'test.cover', anchor: 'headTop', offset: [-11, -2] }],
    };
    const a = sulky({
      petType: 'artistic',
      hair: 'spikes',
      statuses: { ...sulky().statuses, dirty: true, tired: true },
    });
    const cmds = composeAppearance(a, frame, coverLib, [80, 120]);
    const lines = cmds.findIndex((c) => c.sprite.name === 'status.sulk.lines');
    expect(cmds[lines]!.layer).toBe('status');
    expect(cmds.slice(lines + 1).map((c) => c.sprite.name)).toEqual(['test.cover']);
    expect(cmds.find((c) => c.sprite.name === 'status.sulk.brows')!.layer).toBe('status');
  });

  it('a pose hiding the sulk slot hides both', () => {
    const names = composeAppearance(sulky(), { ...UP, hides: ['sulk'] }, LIBRARY, [80, 120]).map((c) => c.sprite.name);
    expect(names.filter((n) => n.startsWith('status.sulk'))).toEqual([]);
  });

  it('lying down, the eyebrows turn with the face and the lines stay upright, at the turned head top plus the frame offset', () => {
    const o = [80, 120] as const;
    const frame: PoseFrame = { ...UP, turn: 'cw', sulkLines: [-6, -15] };
    const cmds = composeAppearance(sulky(), frame, LIBRARY, o);
    const lines = cmds.find((c) => c.sprite.name === 'status.sulk.lines')!;
    const brows = cmds.find((c) => c.sprite.name === 'status.sulk.brows')!;
    expect(lines.sprite).toBe(LIBRARY.get('status.sulk.lines')); // not a turned copy
    expect(brows.sprite).not.toBe(LIBRARY.get('status.sulk.brows')); // turned with the face
    // Standing, the head top is 23 px above the origin; turned clockwise, 23 px to its right.
    const headTop = turnAround(o, [o[0], o[1] - 23], 'cw');
    expect([lines.x, lines.y]).toEqual([headTop[0] - 6 - 11, headTop[1] - 15 - 4]);
  });

  it('in bed, the lines stand upright over the top of the head, just touching it, under the Zzz, the last pet part', () => {
    const a = sulky({ asleep: true, inBed: true, hair: 'crew' });
    for (const frame of SLEEP.frames) {
      const cmds = composeAppearance(a, frame, LIBRARY, [80, 120]);
      const lines = cmds.find((c) => c.sprite.name === 'status.sulk.lines')!;
      const trunk = cmds.find((c) => c.sprite.name === 'gnocchi.trunk')!;
      const linePx = [...pixelsOf([lines]).keys()];
      const trunkPx = pixelsOf([trunk]);
      const xy = (p: string) => p.split(',').map(Number) as [number, number];
      // Not on the head, but touching it (a line pixel next to a trunk pixel, diagonals included).
      expect(linePx.filter((p) => trunkPx.has(p))).toEqual([]);
      const touching = linePx.some((p) => {
        const [x, y] = xy(p);
        return [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => trunkPx.has(`${x + dx},${y + dy}`)));
      });
      expect(touching).toBe(true);
      // Centered over the head's end (the right edge of the turned trunk), within 2 px.
      const xs = linePx.map((p) => xy(p)[0]);
      const headEnd = Math.max(...[...trunkPx.keys()].map((p) => xy(p)[0]));
      expect(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - headEnd)).toBeLessThanOrEqual(2);
      const zzz = cmds.find((c) => c.sprite.name.startsWith('prop.zzz.'));
      if (zzz) {
        const zzzBottom = Math.max(...[...pixelsOf([zzz]).keys()].map((p) => xy(p)[1]));
        expect(Math.min(...linePx.map((p) => xy(p)[1]))).toBeGreaterThan(zzzBottom);
      }
      expect(cmds.slice(cmds.indexOf(lines) + 1).every((c) => c.layer === 'propFront')).toBe(true);
    }
  });
});

describe('pickAnimation', () => {
  const reading: Animation = { name: 'pose.reading', frames: [UP] };
  const sleep: Animation = { name: 'pose.sleep', frames: [UP] };
  const all = new Map([...ANIMATIONS, ['pose.reading', reading], ['pose.sleep', sleep]]);

  it('idle with side trips by default, plain idle when depressed, and when the pose is not drawn yet', () => {
    const idleOnly = new Map([['pose.idle', IDLE]]);
    expect(pickAnimation(look(), ANIMATIONS)).toEqual({ animation: ANIMATIONS.get('pose.idle.trip'), startedAt: 0 });
    const depressed = { ...look().statuses, depressed: true };
    expect(pickAnimation(look({ statuses: depressed }), ANIMATIONS).animation.name).toBe('pose.idle');
    expect(pickAnimation(look(), idleOnly).animation.name).toBe('pose.idle');
    expect(pickAnimation(look({ action: 'reading', actionStartedAt: 5 }), idleOnly).animation.name).toBe('pose.idle');
    expect(pickAnimation(look({ inBed: true }), idleOnly).animation.name).toBe('pose.idle');
  });

  it('the action’s pose, timed from the action start; the sleeping pose in bed', () => {
    expect(pickAnimation(look({ action: 'reading', actionStartedAt: 5 }), all)).toEqual({
      animation: reading,
      startedAt: 5,
    });
    expect(pickAnimation(look({ inBed: true }), all)).toEqual({ animation: sleep, startedAt: 0 });
  });
});

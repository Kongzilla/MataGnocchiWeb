import { describe, expect, it } from 'vitest';
import { NO_VISUAL_STATUS } from '../../src/render/appearance';
import type { Appearance } from '../../src/render/appearance';
import { actionPoseNames, composeAppearance, pickAnimation } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FAME_LOOKS, FRAME_MS, PET_SCREEN_ORIGIN } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { PET_TYPES } from '../../src/sim';

// The influencer (spec 5.8): one desk scene in three setups by fame, two parts of 8 s. The sprite ids are checked in
// completeness.test.ts.

function streamer(overrides: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'adult',
    hair: 'crew',
    mustache: false,
    cane: false,
    statuses: NO_VISUAL_STATUS,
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

/** The screen pixels a command draws, as "x,y". */
function pixels(c: DrawCommand): string[] {
  return c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));
}

/** The three setups, by fame (`FAME_LOOKS`): at home, with the ring light and the panels, in the studio. */
const SETUPS = [
  { name: 'pose.influencer', fame: 0, setup: 'home' },
  { name: `pose.influencer.fame${FAME_LOOKS.panelsFrom}`, fame: FAME_LOOKS.panelsFrom, setup: 'panels' },
  { name: `pose.influencer.fame${FAME_LOOKS.studioFrom}`, fame: FAME_LOOKS.studioFrom, setup: 'studio' },
] as const;
const pose = (name: string = SETUPS[2].name) => ANIMATIONS.get(name)!;
const lit = (setup: string, n: number) => LIBRARY.get(SCENERIES.get(`influencer.${setup}.${n}`)!.lit!)!;

describe('the influencer pose (5.8)', () => {
  it('three setups by fame: at home below 2, the ring light and the panels from 2, the studio from 4', () => {
    expect(FAME_LOOKS.panelsFrom).toBe(2);
    expect(FAME_LOOKS.studioFrom).toBe(4);
    for (const { name } of SETUPS) expect(ANIMATIONS.has(name), name).toBe(true);
  });

  it('a stream picks its setup by the fame', () => {
    expect(actionPoseNames('influencer', 5, 0, 1.5)).toEqual(['pose.influencer']);
    expect(actionPoseNames('influencer', 0, 0, 2)).toEqual(['pose.influencer.fame2', 'pose.influencer']);
    expect(actionPoseNames('influencer', 0, 0, 3.5)).toEqual(['pose.influencer.fame2', 'pose.influencer']);
    expect(actionPoseNames('influencer', 0, 0, 4)).toEqual([
      'pose.influencer.fame4',
      'pose.influencer.fame2',
      'pose.influencer',
    ]);
    for (const { name, fame } of SETUPS) {
      const a = streamer({ action: 'influencer', actionStartedAt: 0, fame });
      expect(pickAnimation(a, ANIMATIONS).animation, name).toBe(ANIMATIONS.get(name));
    }
  });

  it('has 32 frames (16 s): 16 working, 16 gaming', () => {
    for (const { name } of SETUPS) {
      expect(pose(name).frames).toHaveLength(32);
      expect(pose(name).frames.length * FRAME_MS).toBe(16_000);
      const monitors = pose(name).frames.map(
        (f) => (f.props ?? []).find((p) => p.id.includes('.monitor.') && !p.id.includes('.rim.'))!.id,
      );
      expect(monitors.slice(0, 16).every((id) => id === 'prop.influencer.monitor.work')).toBe(true);
      expect(monitors.slice(16).every((id) => id.startsWith('prop.influencer.monitor.game.'))).toBe(true);
      expect(monitors.slice(30)).toEqual(['prop.influencer.monitor.game.4', 'prop.influencer.monitor.game.4']);
    }
  });

  it('talks all along: the mouth opens every other frame, and stays open in the cheer', () => {
    for (const { name } of SETUPS) {
      pose(name).frames.forEach((f, i) => {
        const open = i >= 30 || i % 2 === 0;
        expect(f.mouth === 'open', `${name} frame ${i}`).toBe(open);
      });
    }
  });

  it('at home: no light, only the chair behind, a webcam on the monitor, its dot blinking every second', () => {
    const frames = pose(SETUPS[0].name).frames;
    expect(frames.every((f) => f.light === undefined)).toBe(true);
    expect(frames.every((f) => f.scenery === 'influencer.home')).toBe(true);
    const home = SCENERIES.get('influencer.home')!;
    expect(home.lit).toBeUndefined();
    expect(home.layers.flatMap((l) => l.items.map((i) => i.id))).toEqual(['scenery.influencer.chair']);
    const webcams = frames.map((f) => (f.props ?? []).find((p) => p.id.startsWith('prop.influencer.webcam'))?.id);
    expect(webcams).toEqual(
      Array.from({ length: 32 }, (_, i) =>
        Math.floor(i / 2) % 2 === 0 ? 'prop.influencer.webcam.rec' : 'prop.influencer.webcam',
      ),
    );
    expect(frames.some((f) => (f.props ?? []).some((p) => p.id.includes('.rim.')))).toBe(false);
  });

  it('from fame 2 under the ring light, the panels’ lit state changing every second, the dot blinking; the studio adds its room', () => {
    for (const setup of ['panels', 'studio'] as const) {
      const frames = pose(SETUPS.find((s) => s.setup === setup)!.name).frames;
      expect(frames.every((f) => f.light === 'ring')).toBe(true);
      expect(frames.map((f) => f.scenery)).toEqual(
        Array.from({ length: 32 }, (_, i) => `influencer.${setup}.${Math.floor(i / 2)}`),
      );
      expect(frames.some((f) => (f.props ?? []).some((p) => p.id.startsWith('prop.influencer.webcam')))).toBe(false);
      const items = SCENERIES.get(`influencer.${setup}.0`)!.layers.flatMap((l) => l.items.map((i) => i.id));
      expect(items.includes('scenery.influencer.room'), setup).toBe(setup === 'studio');
      expect(items).toContain('scenery.influencer.ringLight');
      // Both shine alike: the same lit layer.
      for (let n = 0; n < 16; n++) expect(lit(setup, n)).toBe(lit('panels', n));
    }
    // The recording dot: red on, off, on... (nothing else in the room is red).
    const red = Array.from({ length: 16 }, (_, n) => lit('studio', n).rows.join('').includes('r'));
    expect(red).toEqual(Array.from({ length: 16 }, (_, n) => n % 2 === 0));
    // The panels: pastels only, and they move on every 2 s (pairs of states are alike, but for the dot).
    for (let n = 0; n < 16; n++) {
      const keys = new Set(lit('studio', n).rows.join('').replaceAll('.', ''));
      expect(
        [...keys].every((k) => 'cvpMwgr'.includes(k)),
        `state ${n}`,
      ).toBe(true);
      const plain = (m: number) => lit('studio', m).rows.join('').replaceAll('r', '.');
      if (n % 2 === 0) expect(plain(n + 1), `state ${n}`).toBe(plain(n));
    }
    expect(lit('studio', 0).rows.join('')).not.toBe(lit('studio', 2).rows.join(''));
  });

  it('the chair’s rim catches the panels’ colors; the facecam shows the gnocchi on every monitor, the monitor’s rim catches a panel', () => {
    const room = lit('studio', 0);
    const chair = LIBRARY.get('scenery.influencer.chair')!;
    const at = SCENERIES.get('influencer.studio.0')!.layers[0]!.items.find((i) => i.id === chair.name)!;
    // The chair's top row is all rim, in a panel color.
    const top = chair.rows.findIndex((r) => r.includes('k'));
    const cols = [...chair.rows[top]!].flatMap((ch, x) => (ch === 'k' ? [x] : []));
    for (const x of cols) expect('cvpM').toContain(room.rows[at.y + top]![at.x + x]);
    for (const m of ['work', 'game.1', 'game.2', 'game.3', 'game.4']) {
      const rows = LIBRARY.get(`prop.influencer.monitor.${m}`)!.rows;
      expect(
        rows.slice(13, 18).map((r) => r.slice(6, 11)),
        m,
      ).toEqual(['GGGGG', 'GGyGG', 'GyyyG', 'GyyyG', 'GGGGG']);
    }
    // Every frame draws the monitor's rim over it, in a panel color that follows the room's state.
    for (const { name } of SETUPS.slice(1)) {
      const rims = pose(name).frames.map(
        (f) => (f.props ?? []).find((p) => p.id.startsWith('prop.influencer.monitor.rim.'))!.id,
      );
      for (const id of rims) expect(id).toMatch(/\.rim\.[cvpM]$/);
      expect(new Set(rims).size).toBe(4);
      rims.forEach((id, i) => {
        if (i % 4 !== 0) expect(id, `${name} frame ${i}`).toBe(rims[i - (i % 4)]);
      });
    }
  });

  it('puts the cane aside, keeps the béret and the headband', () => {
    for (const { name } of SETUPS) {
      for (const f of pose(name).frames) {
        expect(f.hides).toContain('cane');
        expect(f.hides).not.toContain('beret');
        expect(f.hides).not.toContain('headband');
      }
    }
  });

  it('nothing in front of the pet covers its eyes or its mouth, over every type and a few haircuts', () => {
    for (const { name, fame } of SETUPS) {
      for (const petType of PET_TYPES) {
        for (const look of [{ hair: 'sideSweep', mustache: true }, { hair: 'sidePonytail' }] as const) {
          const a = streamer({ petType, fame, ...look });
          pose(name).frames.forEach((f, i) => {
            const cmds = composeAppearance(a, f, LIBRARY, [...PET_SCREEN_ORIGIN]);
            const front = new Set(cmds.filter((c) => c.layer === 'propFront' || c.layer === 'front').flatMap(pixels));
            for (const face of cmds.filter((c) => c.layer === 'eyes' || c.layer === 'mouth')) {
              for (const p of pixels(face))
                expect(front.has(p), `${name} ${petType} frame ${i} ${face.sprite.name} ${p}`).toBe(false);
            }
          });
        }
      }
    }
  });
});

describe('the stream’s results back home (5.8)', () => {
  const RESULTS = ['climb', 'viral', 'badBuzz'] as const;
  // Drawn like the cure's crosses: from 7 px above the head top (src/ui/scene.ts).
  const ABOVE_HEAD_TOP = 7;
  /** The head of the standing pet, from its head top: x -11 to 10, y 0 to 17. */
  const onTheHead = (x: number, y: number) => x >= -11 && x <= 10 && y >= 0 && y <= 17;

  it('each result has two frames, around the head, clear of it', () => {
    for (const result of RESULTS) {
      for (const n of [1, 2]) {
        const sprite = LIBRARY.get(`fx.fame.${result}.${n}`);
        expect(sprite, `${result} ${n}`).toBeDefined();
        const [ox, oy] = sprite!.origin;
        for (const [r, row] of sprite!.rows.entries()) {
          for (const [c, ch] of [...row].entries()) {
            if (ch === '.') continue;
            const [x, y] = [c - ox, r - oy - ABOVE_HEAD_TOP];
            expect(onTheHead(x, y), `${result} ${n} at ${x},${y}`).toBe(false);
          }
        }
      }
    }
  });

  it('a climb and a viral stream are blue, a bad buzz is red; only the viral one has stars', () => {
    const keys = (name: string) => new Set(LIBRARY.get(name)!.rows.join('').replaceAll('.', ''));
    expect(keys('fx.fame.climb.1').has('u')).toBe(true);
    expect(keys('fx.fame.climb.1').has('r')).toBe(false);
    expect(keys('fx.fame.viral.1').has('u')).toBe(true);
    expect(keys('fx.fame.viral.1').has('y')).toBe(true);
    expect(keys('fx.fame.climb.1').has('y')).toBe(false);
    expect(keys('fx.fame.badBuzz.1').has('r')).toBe(true);
    expect(keys('fx.fame.badBuzz.1').has('u')).toBe(false);
    // Flat thumbs and icons, with no outline (asked at the review).
    for (const result of RESULTS) for (const n of [1, 2]) expect(keys(`fx.fame.${result}.${n}`).has('k')).toBe(false);
  });
});

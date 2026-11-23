import { describe, expect, it } from 'vitest';
import type { Animation, PoseFrame } from '../../src/render/animation';
import { appearanceFromState } from '../../src/render/appearance';
import type { Appearance } from '../../src/render/appearance';
import { actionPoseNames, composeAppearance, pickAnimation } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { ART_POSES, PET_SCREEN_ORIGIN } from '../../src/render/constants';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { ARTS_PART_MS } from '../../src/render/sprites/activities';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';
import type { ActionId } from '../../src/sim/types';
import { pet, setStats } from '../helpers';

// 5h: the music changes with Art (5.6, 5.8). From Art 3 the notes of the guitar (arts) and of
// busking are pink and gold; at Art 5 butterflies flutter around too. The eye and mouth rules over
// every type and look are checked with the other poses in compose.test.ts.

function look(overrides: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'adult',
    hair: null,
    mustache: false,
    cane: false,
    statuses: { depressed: false, happy: false, blush: false, fit: false, dirty: false, tired: false },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: 0,
    art: 0,
    shaking: false,
    ...overrides,
  };
}

const anim = (name: string): Animation => ANIMATIONS.get(name)!;
const isNote = (id: string) => id.startsWith('prop.arts.note.');
const isButterfly = (id: string) => id.startsWith('prop.arts.butterfly.');
/** A frame without its notes and butterflies. */
const withoutMusic = (f: PoseFrame): PoseFrame => ({
  ...f,
  props: (f.props ?? []).filter((p) => !isNote(p.id) && !isButterfly(p.id)),
});
/** The drawn pixels of a command, as numbers (x * 1000 + y). */
function pixels(c: DrawCommand): number[] {
  const out: number[] = [];
  c.sprite.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.') out.push((c.x + x) * 1000 + c.y + y);
  });
  return out;
}
/** The pink and gold notes and the butterflies. */
const isMusic = (id: string) => isButterfly(id) || /\.(pink|gold)$/.test(id);

describe('poses by Art', () => {
  it('arts and busking play their Art 3 variant from Art 3, their Art 5 variant at Art 5', () => {
    expect(ART_POSES).toEqual({ actions: ['arts', 'busking'], fromArt: [5, 3] });
    const played = (action: ActionId, art: number) => pickAnimation(look({ action, art }), ANIMATIONS).animation.name;
    for (const action of ART_POSES.actions) {
      expect([0, 2.5, 3, 4.5, 5].map((art) => played(action, art))).toEqual([
        `pose.${action}`,
        `pose.${action}`,
        `pose.${action}.art3`,
        `pose.${action}.art3`,
        `pose.${action}.art5`,
      ]);
    }
  });

  it('other actions ignore Art', () => {
    expect(actionPoseNames('reading', 5)).toEqual(['pose.reading']);
    expect(pickAnimation(look({ action: 'reading', art: 5 }), ANIMATIONS).animation.name).toBe('pose.reading');
  });

  it('a variant not drawn falls back to the next one, then to the plain pose, timed from the action start', () => {
    expect(actionPoseNames('arts', 5)).toEqual(['pose.arts.art5', 'pose.arts.art3', 'pose.arts']);
    const only = (...names: string[]) => new Map(names.map((n) => [n, anim(n)]));
    const a = look({ action: 'arts', art: 5, actionStartedAt: 7 });
    expect(pickAnimation(a, only('pose.idle', 'pose.arts', 'pose.arts.art3'))).toEqual({
      animation: anim('pose.arts.art3'),
      startedAt: 7,
    });
    expect(pickAnimation(a, only('pose.idle', 'pose.arts')).animation.name).toBe('pose.arts');
  });

  it('appearanceFromState carries the pet’s Art', () => {
    const s = pet('regular');
    setStats(s, { art: 3.5 });
    expect(appearanceFromState(s).art).toBe(3.5);
  });

  it('a variant is its plain pose with some notes in color, plus butterflies at Art 5', () => {
    const colored = (id: string) => /\.(pink|gold)$/.test(id);
    for (const action of ART_POSES.actions) {
      const plain = anim(`pose.${action}`);
      for (const art of ART_POSES.fromArt) {
        const variant = anim(`pose.${action}.art${art}`);
        expect(variant.scenery).toBe(plain.scenery);
        expect(variant.frames.map(withoutMusic)).toEqual(plain.frames.map(withoutMusic));
        const seen = new Set<string>();
        variant.frames.forEach((f, i) => {
          const ids = (f.props ?? []).map((p) => p.id);
          const plainNotes = (plain.frames[i]!.props ?? []).filter((p) => isNote(p.id));
          const notes = (f.props ?? []).filter((p) => isNote(p.id));
          // The same notes rising at the same time, on the same anchor; the black ones are untouched,
          // a colored one takes the place of a black one (a little further out on the left).
          expect(notes.length).toBe(plainNotes.length);
          notes.forEach((p, n) => {
            expect(p.anchor).toBe(plainNotes[n]!.anchor);
            if (!colored(p.id)) expect(p).toEqual(plainNotes[n]);
            seen.add(p.id);
          });
          expect(ids.filter(isButterfly).length, `${variant.name} ${i}`).toBe(art === 5 && notes.length > 0 ? 3 : 0);
        });
        // Black notes stay in the mix, beside pink and gold ones of both shapes.
        expect([...seen].sort(), variant.name).toEqual(
          (action === 'arts'
            ? ['prop.arts.note.2', 'prop.arts.note.1.pink', 'prop.arts.note.2.gold']
            : [
                'prop.arts.note.1',
                'prop.arts.note.2',
                'prop.arts.note.1.pink',
                'prop.arts.note.2.gold',
                'prop.arts.note.1.gold',
                'prop.arts.note.2.pink',
              ]
          ).sort(),
        );
      }
    }
  });

  it('the butterflies fly on their own (on the ground anchor, in front), beating their wings every other frame', () => {
    for (const action of ART_POSES.actions) {
      const frames = anim(`pose.${action}.art5`).frames.filter((f) => f.props?.some((p) => isButterfly(p.id)));
      for (const [i, f] of frames.entries()) {
        const flies = f.props!.filter((p) => isButterfly(p.id));
        expect(flies.every((p) => p.anchor === 'ground' && p.layer === 'propFront')).toBe(true);
        expect(flies.map((p) => p.id.split('.')[3])).toEqual(['orange', 'blue', 'pink']);
        expect(flies.map((p) => p.id.endsWith('.beat'))).toEqual([i % 2 === 1, i % 2 === 0, i % 2 === 1]);
      }
    }
  });

  it('in arts, the music only plays in the guitar part: the painting is the same at every Art', () => {
    const guitarFrames = ARTS_PART_MS / 500;
    for (const art of ART_POSES.fromArt) {
      const frames = anim(`pose.arts.art${art}`).frames;
      expect(frames.slice(guitarFrames)).toEqual(anim('pose.arts').frames.slice(guitarFrames));
    }
  });

  it('the pink and gold notes and the butterflies overlap nothing else, on every type and haircut', () => {
    const overlaps: string[] = [];
    for (const action of ART_POSES.actions) {
      for (const art of ART_POSES.fromArt) {
        const frames = anim(`pose.${action}.art${art}`).frames;
        const distinct = [...new Map(frames.map((f) => [JSON.stringify(f), f] as const)).values()];
        for (const petType of PET_TYPES) {
          for (const hair of HAIR_STYLES) {
            const a = look({ petType, hair, mustache: true, action, art });
            for (const f of distinct) {
              const cmds = composeAppearance(a, f, LIBRARY, PET_SCREEN_ORIGIN);
              // Each music pixel and its sprite, then every other sprite against them.
              const music = new Map<number, string>();
              for (const c of cmds.filter((c) => isMusic(c.sprite.name))) {
                for (const p of pixels(c)) {
                  const other = music.get(p);
                  if (other) overlaps.push(`${action}.art${art}: ${c.sprite.name} on ${other} at ${p}`);
                  music.set(p, c.sprite.name);
                }
              }
              for (const c of cmds.filter((c) => !isMusic(c.sprite.name))) {
                for (const p of pixels(c)) {
                  const m = music.get(p);
                  if (m) overlaps.push(`${action}.art${art} ${petType} ${hair}: ${m} on ${c.sprite.name} at ${p}`);
                }
              }
            }
          }
        }
      }
    }
    expect(overlaps.slice(0, 10)).toEqual([]);
  }, 30_000);
});

import { describe, expect, it } from 'vitest';
import type { PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { NO_VISUAL_STATUS } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import { DRINKS, FEMALE_HAIRCUTS, MALE_HAIRCUTS, TERRACES, drinksParty } from '../../src/render/friends';
import { LIBRARY } from '../../src/render/sprites';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';

// The evening out (5.9): who comes, where, and what everyone drinks, all from the moment it starts.

/** Starts a minute apart, from a real date. */
const STARTS = Array.from({ length: 3000 }, (_, i) => Date.UTC(2026, 0, 1) + i * 60_000);
const parties = STARTS.map((at) => drinksParty(at, 'regular', 'crew'));
const share = (test: (p: (typeof parties)[number]) => boolean) => parties.filter(test).length / parties.length;

describe('the friends (5.9)', () => {
  it('every haircut belongs to the male or the female friend', () => {
    expect([...MALE_HAIRCUTS, ...FEMALE_HAIRCUTS].sort()).toEqual([...HAIR_STYLES].sort());
  });

  it('the same start gives the same evening', () => {
    expect(STARTS.map((at) => drinksParty(at, 'regular', 'crew'))).toEqual(parties);
  });

  it('one male and one female, either one on the left', () => {
    const males = (p: (typeof parties)[number]) =>
      p.friends.map((f) => (MALE_HAIRCUTS as readonly string[]).includes(f.look.hair!));
    for (const p of parties) expect(males(p).sort()).toEqual([false, true]);
    expect(Math.abs(share((p) => males(p)[0]!) - 0.5)).toBeLessThan(0.05);
  });

  it('never the pet’s type nor its haircut, and every other one comes up', () => {
    for (const petType of PET_TYPES) {
      for (const hair of HAIR_STYLES) {
        const friends = STARTS.slice(0, 600).flatMap((at) => drinksParty(at, petType, hair).friends.map((f) => f.look));
        const seen = (values: readonly (string | null)[]) => [...new Set(values)].sort();
        expect(seen(friends.map((f) => f.petType)), `${petType} ${hair}`).toEqual(
          PET_TYPES.filter((t) => t !== petType).sort(),
        );
        expect(seen(friends.map((f) => f.hair)), `${petType} ${hair}`).toEqual(
          HAIR_STYLES.filter((h) => h !== hair).sort(),
        );
      }
    }
  });

  it('keep the color of their type, blush, and show no other status, no cane and no action', () => {
    for (const { friends } of parties) {
      for (const { look } of friends) {
        expect(look.recolor).toBe(look.petType === 'depressive' ? 'pale' : null);
        expect(look.statuses).toEqual({ ...NO_VISUAL_STATUS, blush: true });
        expect(look).toMatchObject({ phase: 'alive', ageStage: 'adult', cane: false, asleep: false, shaking: false });
      }
    }
  });

  it('only the male friend can have a mustache, one time in ten', () => {
    for (const { friends } of parties) {
      for (const { look } of friends) {
        if (look.mustache) expect(MALE_HAIRCUTS).toContain(look.hair);
      }
    }
    expect(Math.abs(share((p) => p.friends.some((f) => f.look.mustache)) - 0.1)).toBeLessThan(0.03);
  });

  it('every drink for everyone, every terrace and every joker come up about as often', () => {
    for (const drink of DRINKS) {
      for (const of of [0, 1, 2]) {
        const had = share((p) => [p.pet, p.friends[0].drink, p.friends[1].drink][of] === drink);
        expect(Math.abs(had - 1 / 4), `${drink} ${of}`).toBeLessThan(0.04);
      }
    }
    for (const t of TERRACES) expect(Math.abs(share((p) => p.terrace === t) - 1 / 3), t).toBeLessThan(0.04);
    for (const j of ['pet', 0, 1] as const) expect(Math.abs(share((p) => p.joker === j) - 1 / 3)).toBeLessThan(0.04);
  });
});

describe('other gnocchis in a frame (7.1)', () => {
  const PET: Appearance = {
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
    action: 'drinks',
    actionStartedAt: 0,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
  };
  const standing: PoseFrame = {
    body: [{ id: 'gnocchi.legs' }, { id: 'gnocchi.trunk' }, { id: 'gnocchi.arms' }],
    eyes: 'open',
  };
  const friend = { ...PET, petType: 'depressive', recolor: 'pale', hair: 'bob' } as const;
  const frame: PoseFrame = { ...standing, companions: [{ look: friend, at: [40, 128], frame: standing }] };

  it('are drawn after the pet, like any gnocchi, each at its own place and in its own color', () => {
    const alone = composeAppearance(PET, standing, LIBRARY, [80, 120]);
    expect(composeAppearance(PET, frame, LIBRARY, [80, 120])).toEqual([
      ...alone,
      ...composeAppearance(friend, standing, LIBRARY, [40, 128]),
    ]);
  });

  it('don’t move when the pet shakes its head', () => {
    const pet = composeAppearance(PET, standing, LIBRARY, [80, 120]).length;
    const shaken = composeAppearance(PET, frame, LIBRARY, [80, 120], { shift: [1, 0] });
    expect(shaken.slice(pet)).toEqual(composeAppearance(friend, standing, LIBRARY, [40, 128]));
  });

  it('follow the gallery’s hidden layers', () => {
    const cmds = composeAppearance(PET, frame, LIBRARY, [80, 120], { hidden: new Set(['eyes'] as const) });
    expect(cmds.some((c) => c.layer === 'eyes')).toBe(false);
  });
});

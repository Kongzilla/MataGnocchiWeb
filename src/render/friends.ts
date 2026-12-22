import { MUSTACHE_CHANCE } from '../sim/constants';
import { HAIR_STYLES, PET_TYPES } from '../sim/types';
import type { HairStyle, PetType } from '../sim/types';
import { NO_VISUAL_STATUS, petRecolor } from './appearance';
import type { Appearance } from './appearance';
import { hash2, pick } from './hash';

// An evening with friends (spec 5.9): who comes, on which terrace, and what everyone drinks. It all comes
// from a hash of the moment the action started, so nothing is saved and a reload shows the same evening.

export const DRINKS = ['soda', 'coffee', 'beer', 'wine'] as const;
export type Drink = (typeof DRINKS)[number];

export const TERRACES = ['dusk', 'cafe', 'night'] as const;
export type Terrace = (typeof TERRACES)[number];

/** The friends are told apart by their haircut (7.3): one of these for the male friend. */
export const MALE_HAIRCUTS = ['crew', 'sidePart', 'spikes', 'curls', 'springCurl', 'kissCurl', 'tuft'] as const;
/** And one of the others for the female friend. */
export const FEMALE_HAIRCUTS = HAIR_STYLES.filter((h) => !(MALE_HAIRCUTS as readonly HairStyle[]).includes(h));

export interface Friend {
  look: Appearance;
  drink: Drink;
}

export interface Party {
  terrace: Terrace;
  /** What the pet drinks: only a picture, a coffee isn't counted as one (5.3). */
  pet: Drink;
  /** On the pet's left side of the screen, then on its right. */
  friends: readonly [Friend, Friend];
  /** Who tells the joke: the pet, or one of the friends. */
  joker: 'pet' | 0 | 1;
}

/** The evening that starts at `startedAt`. The friends never have the pet's type nor its haircut. */
export function drinksParty(startedAt: number, petType: PetType, hair: HairStyle | null): Party {
  const hash = hash2(startedAt, 0);
  let field = 0;
  const oneOf = <T>(values: readonly T[]): T => values[pick(hash, field++, [0, values.length - 1])]!;

  const friend = (haircuts: readonly HairStyle[], canHaveMustache: boolean): Friend => {
    const type = oneOf(PET_TYPES.filter((t) => t !== petType));
    return {
      look: {
        phase: 'alive',
        petType: type,
        recolor: petRecolor(type),
        ageStage: 'adult',
        hair: oneOf(haircuts.filter((h) => h !== hair)),
        mustache: canHaveMustache && pick(hash, field++, [0, 99]) < MUSTACHE_CHANCE * 100,
        cane: false,
        statuses: { ...NO_VISUAL_STATUS, blush: true },
        asleep: false,
        inBed: false,
        action: null,
        actionStartedAt: null,
        art: 0,
        fame: 0,
        shaking: false,
        sneezing: false,
      },
      drink: oneOf(DRINKS),
    };
  };

  const terrace = oneOf(TERRACES);
  const pet = oneOf(DRINKS);
  const male = friend(MALE_HAIRCUTS, true);
  const female = friend(FEMALE_HAIRCUTS, false);
  const friends: Party['friends'] = oneOf([true, false]) ? [male, female] : [female, male];
  return { terrace, pet, friends, joker: oneOf(['pet', 0, 1] as const) };
}

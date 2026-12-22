import { BUSKING_FAME, INFLUENCER, STAT_STEP } from './constants';
import type { FameResult } from './types';

/** The percent chances of a stream's results at this Fame (5.8): each gains `perStep` per 0.5 Fame. */
export function streamChances(fame: number): Record<FameResult, number> {
  const steps = fame / STAT_STEP;
  const { viral, climb, badBuzz } = INFLUENCER;
  return {
    viral: viral.chance + viral.perStep * steps,
    climb: climb.chance + climb.perStep * steps,
    badBuzz: fame >= badBuzz.fromFame ? badBuzz.chance : 0,
  };
}

/** A stream's result for a roll in [0, 1) (5.8): the lowest rolls best, viral, then climb, then bad buzz, else nothing. */
export function streamResult(fame: number, roll: number): FameResult | null {
  const chances = streamChances(fame);
  let below = 0;
  for (const result of ['viral', 'climb', 'badBuzz'] as const) {
    below += chances[result];
    if (roll * 100 < below) return result;
  }
  return null;
}

/** What each result does to the Fame (5.8). */
export const FAME_CHANGE: Readonly<Record<FameResult, number>> = {
  viral: INFLUENCER.viral.fame,
  climb: INFLUENCER.climb.fame,
  badBuzz: INFLUENCER.badBuzz.fame,
};

/** The percent chance that a busk raises the Fame at this Art (5.8), from the adult cake. */
export function buskingFameChance(art: number): number {
  return BUSKING_FAME.chance + BUSKING_FAME.perArtStep * (art / STAT_STEP);
}

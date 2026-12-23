import { NO_VISUAL_STATUS, gameFaceAppearance, petRecolor } from '../../src/render/appearance';
import type { Appearance } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { STAGE_LAYOUT, STAGE_SIZE } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import type { StageLayout } from '../../src/ui/minigame/stage';
import type { ScreenCommand } from '../../src/ui/scene';

// What the tests of the board games' scenes share.

export const ORIENTATIONS: readonly Orientation[] = ['upright', 'sideways'];
export const layoutOf = (orientation: Orientation, scale = 3): StageLayout => {
  const [width, height] = STAGE_SIZE[orientation];
  return { orientation, width, height, scale };
};

/** The widest look: ill with its skull, the side ponytail, a mustache, the cane. */
export const WIDEST_PET: Appearance = {
  phase: 'alive',
  petType: 'artistic',
  recolor: petRecolor('artistic', 'green'),
  ageStage: 'old',
  hair: 'sidePonytail',
  mustache: true,
  cane: true,
  statuses: { ...NO_VISUAL_STATUS, ill: 'green' },
  asleep: false,
  inBed: false,
  action: null,
  actionStartedAt: null,
  art: 0,
  fame: 0,
  shaking: false,
  sneezing: false,
};

const pixels = (c: ScreenCommand): string[] =>
  c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [`${c.x + x},${c.y + y}`])));

/** Every stage pixel these sprites paint. */
export const painted = (commands: readonly ScreenCommand[]): Set<string> => new Set(commands.flatMap(pixels));

export const named =
  (...prefixes: string[]) =>
  (c: ScreenCommand) =>
    prefixes.some((p) => c.sprite.name.startsWith(p));

/** The pet, the discs, the word and the Back button: what a game's own things may never cover. */
export const isPet = (c: ScreenCommand) => /^(gnocchi|eyes|mouth|cheeks|trait|status|prop)\./.test(c.sprite.name);
export const isShared = named('boardGames.pip.', 'boardGames.button.', 'boardGames.word.');

/** What is wrong with a game's own sprites: hanging off the stage, or over the pet, a disc, the word or the Back button. */
export function misplaced(commands: readonly ScreenCommand[], o: Orientation, own: (c: ScreenCommand) => boolean) {
  const [width, height] = STAGE_SIZE[o];
  const kept = painted(commands.filter((c) => isPet(c) || isShared(c)));
  if (kept.size < 200) throw new Error('the pet and the discs are missing');
  return commands.filter(own).flatMap((c) => {
    const at = pixels(c);
    const off = c.x < 0 || c.y < 0 || c.x + c.sprite.width > width || c.y + c.sprite.height > height;
    return off || at.some((p) => kept.has(p)) ? [`${o} ${c.sprite.name} at ${c.x},${c.y}`] : [];
  });
}

/** The pet with its plain face, on this frame of the idle animation (7.1): 0 is standing. */
const idling = (o: Orientation, frame: number) =>
  composeAppearance(
    gameFaceAppearance(WIDEST_PET, 'neutral'),
    ANIMATIONS.get('pose.idle')!.frames[frame]!,
    LIBRARY,
    STAGE_LAYOUT[o].pet,
  ).map(({ layer, ...c }) => c);

/** Which idle frame of the 4 s loop the pet is on, each half-second from `from`; null for anything else. */
export function idleFrames(commandsAt: (t: number) => readonly ScreenCommand[], o: Orientation, from: number) {
  const seen = (t: number) => {
    const pet = JSON.stringify(commandsAt(t).filter(isPet));
    return (frame: number) => pet === JSON.stringify(idling(o, frame));
  };
  return Array.from({ length: 8 }, (_, i) => (seen(from + i * 500)(i) ? i : null));
}

/** The pet stands still, eyes open, with its plain face. */
export const standsStill = (commands: readonly ScreenCommand[], o: Orientation): boolean =>
  JSON.stringify(commands.filter(isPet)) === JSON.stringify(idling(o, 0));

/** A pixel of the Back button. */
export const backAt = (o: Orientation): readonly [number, number] => STAGE_LAYOUT[o].back;

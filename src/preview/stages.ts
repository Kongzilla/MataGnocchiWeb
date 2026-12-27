import type { Appearance } from '../render/appearance';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../render/constants';
import { STAGE_SIZE } from '../ui/constants';
import { startCooking } from '../ui/minigame/cooking';
import type { CookPlay } from '../ui/minigame/cooking';
import { RECIPE_RULES } from '../ui/minigame/kitchenScene';
import { SIGNS, beats, rpsPick, startRps } from '../ui/minigame/rockPaperScissors';
import { RPS_RULES } from '../ui/minigame/rpsScene';
import type { StageLayout } from '../ui/minigame/stage';
import type { ScreenCommand } from '../ui/scene';
import { Raster } from './raster';

// Two minigames for the link preview (spec 9.6), drawn by the games' own scenes at a chosen moment. The upright stage
// is narrower than a game screen and taller: the room goes on at its sides, and only a part of its height is kept.

const [width, height] = STAGE_SIZE.upright;
const UPRIGHT: StageLayout = { orientation: 'upright', width, height, scale: 1 };
const SIDE = (SCREEN_WIDTH - width) / 2;
const SCENE = { layout: UPRIGHT, around: { left: SIDE, top: 0, right: SIDE, bottom: 0 } } as const;
/** The first row kept of each stage: the kitchen without the Back button, the game without the discs and the button. */
const TOP = { kitchen: 26, lostRound: 60 } as const;

/** The finished spaghetti the pet craved, 2.3 s after the plate came: its happy animation (2 s) is over, and it smiles. */
export function kitchenStage(pet: Appearance): ScreenCommand[] {
  const plates = [
    { step: 1, hunger: 1.5, cost: 1, affordable: true },
    { step: 2, hunger: 2.5, cost: 1, affordable: true },
    { step: 3, hunger: 3.5, cost: 2, affordable: true },
  ] as const;
  const play: CookPlay = { ...startCooking(5, 0, plates, 'spaghetti', true), phase: 'plate', step: 3, flakes: 6 };
  return RECIPE_RULES.commands(play, { ...SCENE, pet, hunger: { value: 1.5, max: 5 }, realNow: 2300 });
}

/** The first round of a game, once the player's card has beaten the pet's: it is sad, a tear on its cheek. */
export function lostRoundStage(pet: Appearance): ScreenCommand[] {
  const start = startRps(5, 0);
  const petSign = start.deal.petSigns[0]!;
  // The cards wait for a pick from 5 s on; the pet's reaction starts 1.5 s after it (`RPS`).
  const play = rpsPick(start, SIGNS.find((sign) => beats(sign, petSign))!, 5000);
  return RPS_RULES.commands(play, { ...SCENE, pet, realNow: 7100 });
}

function stageRaster(commands: readonly ScreenCommand[], top: number): Raster {
  const room = new Raster(SCREEN_WIDTH, height).draw(commands, SIDE, 0);
  return room.crop({ x: 0, y: top, width: SCREEN_WIDTH, height: SCREEN_HEIGHT });
}

export const kitchenRaster = (pet: Appearance): Raster => stageRaster(kitchenStage(pet), TOP.kitchen);
export const lostRoundRaster = (pet: Appearance): Raster => stageRaster(lostRoundStage(pet), TOP.lostRound);

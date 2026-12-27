// Public API of the simulation core. Pure TypeScript: no DOM, no Date.now(), no Math.random().

export * from './types';
export * from './constants';
export { advanceTo } from './simulate';
export {
  goToBed,
  wakeUp,
  sendGhostToHeaven,
  finishDeparture,
  ackHatchAnimation,
  hatchNow,
  celebrateBirthday,
  petThePet,
  startAction,
  unqueueAction,
  cancelAction,
  endMinigame,
  eatCooked,
  setAway,
  isHeadShake,
} from './commands';
export {
  actionStatus,
  bedStatus,
  actionRefusal,
  actionDurationMs,
  inCoffeeHaste,
  actionCooldownMs,
  actionCost,
  actionOffered,
  actionPriceRange,
  bonusReadyAt,
  busyInfo,
  happinessCap,
  isActivity,
  jobLevel,
  jobLevelAt,
  plateOffers,
  recentCoffees,
  videoGamesHappiness,
  walkChance,
  workoutCutState,
  type BusyInfo,
} from './actions';
export {
  createGame,
  ageYears,
  ageStepsReached,
  birthdayPending,
  birthdayProgress,
  lookStage,
  lifespanYears,
  lifespanBonuses,
  hatchAt,
  nextPetType,
  nextPetTypeWeights,
  type LifespanBonuses,
} from './lifecycle';
export {
  isAsleep,
  isBusy,
  isMinigame,
  healthRegenAmount,
  currentPeriod,
  inCoffeeRush,
  isProtected,
  isImmune,
  isPerfumed,
  bedEnergyLimit,
  napEnergyLimit,
} from './conditions';
export { buskingFameChance, streamChances, streamResult, FAME_CHANGE } from './fame';
export { queueSlots } from './queue';
export { cravedRecipe } from './minigames';
export { nextUint32, randomInt, type RngHolder } from './rng';
export { energyCap, energyCapAt, hungerMax, hungerMaxAt, illnessCap, statShown } from './stats';
export { timerInfo, ALL_TIMERS, type TimerInfo } from './timers';
export { serialize, deserialize, readSave, SAVE_VERSION, type ReadSave } from './save';
export {
  debugSetField,
  debugSetVitals,
  debugResetCooldowns,
  debugSetPetType,
  debugSetLook,
  debugFallIll,
  debugSneeze,
  debugCure,
  debugWantBoardGame,
  debugWantRecipe,
  debugNewEgg,
  type DebugField,
} from './debug';

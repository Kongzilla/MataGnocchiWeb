import { ALL_TIMERS, UNCONDITIONAL_TIMERS } from './timers';
import { ACTION_IDS, BAR_STATS, PET_TYPES } from './types';
import type { GameState } from './types';

/** Bump when the save format changes. Unknown versions are rejected (no migrations yet). */
export const SAVE_VERSION = 2;

interface SaveFile {
  version: number;
  state: GameState;
}

export function serialize(s: GameState): string {
  const file: SaveFile = { version: SAVE_VERSION, state: s };
  return JSON.stringify(file);
}

/** Parse a save. Returns null if it is unreadable, from another version, or malformed. */
export function deserialize(text: string): GameState | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed.version !== SAVE_VERSION) return null;
  return isGameState(parsed.state) ? parsed.state : null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isNumOrNull = (v: unknown): boolean => v === null || isNum(v);

const isActionId = (v: unknown): boolean => (ACTION_IDS as readonly unknown[]).includes(v);

function isActiveAction(v: unknown): boolean {
  return (
    isRecord(v) &&
    isActionId(v.id) &&
    isNum(v.startedAt) &&
    isNum(v.endsAt) &&
    isNum(v.bathSteps) &&
    typeof v.workoutGivesFitness === 'boolean'
  );
}

function isGameState(v: unknown): v is GameState {
  if (!isRecord(v)) return false;
  const { stats, timers } = v;
  if (!isRecord(stats) || !isRecord(timers)) return false;
  return (
    isNum(v.rng) &&
    isNum(v.generation) &&
    (PET_TYPES as readonly unknown[]).includes(v.petType) &&
    ['egg', 'alive', 'dead', 'departed'].includes(v.phase as string) &&
    isNum(v.eggStartedAt) &&
    isNumOrNull(v.bornAt) &&
    isNumOrNull(v.endedAt) &&
    isNum(v.lastTickAt) &&
    isNum(v.lastSeenAt) &&
    isNum(v.minutesAlive) &&
    typeof v.inBed === 'boolean' &&
    typeof v.pendingCollapse === 'boolean' &&
    isNumOrNull(v.autoWakeAtMinute) &&
    typeof v.fitnessBonusActive === 'boolean' &&
    isNumOrNull(v.naturalDeathAtMinute) &&
    typeof v.hatchAnimationPending === 'boolean' &&
    (v.action === null || isActiveAction(v.action)) &&
    isRecord(v.cooldownUntil) &&
    Object.entries(v.cooldownUntil).every(([k, t]) => isActionId(k) && isNum(t)) &&
    isNumOrNull(v.cakeBonusAt) &&
    isNumOrNull(v.saladBonusAt) &&
    BAR_STATS.every((k) => isNum(stats[k])) &&
    isNum(stats.money) &&
    ALL_TIMERS.every((k) =>
      (UNCONDITIONAL_TIMERS as readonly string[]).includes(k) ? isNum(timers[k]) : isNumOrNull(timers[k]),
    )
  );
}

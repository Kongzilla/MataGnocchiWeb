import type { GameState } from '../../sim';
import { MINIGAME_IDLE_CANCEL_MS } from '../constants';
import type { StageGame } from './game';
import { startRunning } from './games';

// The minigame the page is playing (spec 5.1): what the simulation doesn't know, since it only holds the
// game's seed. Lost with the page, like the game itself.

export interface MinigameSession {
  /** The running game's seed, new at every start: it tells one game from the next. */
  seed: number;
  game: StageGame;
  /** Game ms of the player's last input (the start of the game before any). */
  lastInputAt: number;
}

/** The session for this state: kept while the same game runs, dealt from its seed when a new one starts, null with none. */
export function syncSession(current: MinigameSession | null, s: GameState, realNow: number): MinigameSession | null {
  if (!s.minigame) return null;
  const { seed, startedAt } = s.minigame;
  if (current?.seed === seed) return current;
  return { seed, game: startRunning(s, s.minigame, realNow), lastInputAt: startedAt };
}

/** When (game ms) the game is cancelled if the player does nothing more (5.1). */
export function idleEndsAt(session: MinigameSession): number {
  return session.lastInputAt + MINIGAME_IDLE_CANCEL_MS;
}

/** The player has left the game alone for 3 min of game time (5.1). */
export function idleExpired(session: MinigameSession, gameNow: number): boolean {
  return gameNow >= idleEndsAt(session);
}

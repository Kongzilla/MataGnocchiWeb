import { describe, expect, it } from 'vitest';
import { MINUTE_MS, endMinigame, startAction } from '../../src/sim';
import type { GameState } from '../../src/sim';
import { rpsPick, startRps } from '../../src/ui/minigame/rockPaperScissors';
import { idleExpired, syncSession } from '../../src/ui/minigame/session';
import { pet } from '../helpers';

// The running game of the page (spec 5.1): made from the simulation's seed, kept while the same game runs.

function playing(): GameState {
  const s = pet('regular', { happiness: 3, energy: 3 });
  const r = startAction(s, s.lastSeenAt, 'boardGames');
  if (!r.ok) throw new Error(r.reason);
  return s;
}

describe('the session of a minigame', () => {
  it('none without a game', () => {
    const s = pet();
    expect(syncSession(null, s, 5000)).toBeNull();
    const ended = playing();
    const session = syncSession(null, ended, 5000);
    endMinigame(ended, ended.lastSeenAt, ended.minigame!.startedAt, 'cancelled');
    expect(syncSession(session, ended, 6000)).toBeNull();
  });

  it('a new game is dealt from its seed, on the real clock, with its input counted from its start', () => {
    const s = playing();
    const session = syncSession(null, s, 5000)!;
    expect(session.play).toEqual(startRps(s.minigame!.seed, 5000));
    expect(session.lastInputAt).toBe(s.minigame!.startedAt);
  });

  it('kept while the same game runs, replaced by the next one', () => {
    const s = playing();
    const first = syncSession(null, s, 5000)!;
    first.play = rpsPick(first.play, 'rock', 5000 + 60_000);
    expect(first.play.picks).toHaveLength(1);
    expect(syncSession(first, s, 70_000)).toBe(first);
    // Cancelled and started again at the very same moment: another game.
    endMinigame(s, s.lastSeenAt, s.minigame!.startedAt, 'cancelled');
    startAction(s, s.lastSeenAt, 'boardGames');
    const second = syncSession(first, s, 80_000)!;
    expect(second.play).toEqual(startRps(s.minigame!.seed, 80_000));
  });

  it('expires after 3 min of game time without any input', () => {
    const session = syncSession(null, playing(), 5000)!;
    expect(idleExpired(session, session.lastInputAt + 3 * MINUTE_MS - 1)).toBe(false);
    expect(idleExpired(session, session.lastInputAt + 3 * MINUTE_MS)).toBe(true);
  });
});

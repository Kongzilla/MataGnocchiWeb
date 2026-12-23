import { describe, expect, it } from 'vitest';
import { MINUTE_MS, endMinigame, startAction } from '../../src/sim';
import { appearanceFromState } from '../../src/render/appearance';
import type { GameState } from '../../src/sim';
import { startGame } from '../../src/ui/minigame/games';
import { idleExpired, syncSession } from '../../src/ui/minigame/session';
import type { MinigameSession } from '../../src/ui/minigame/session';
import { pet } from '../helpers';

// The running game of the page (spec 5.1): made from the simulation's seed, kept while the same game runs.

function playing(): GameState {
  const s = pet('regular', { happiness: 3, energy: 3 });
  s.wantedBoardGame = 'rockPaperScissors';
  const r = startAction(s, s.lastSeenAt, 'boardGames');
  if (!r.ok) throw new Error(r.reason);
  return s;
}

/** The words on the stage at this moment. */
function words(session: MinigameSession, realNow: number): string[] {
  const layout = { orientation: 'upright', width: 120, height: 208, scale: 3 } as const;
  const commands = session.game.commands({ layout, pet: appearanceFromState(pet()), realNow });
  return commands.map((c) => c.sprite.name).filter((name) => name.startsWith('boardGames.word.'));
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
    expect(session.game.solution(5000)).toBe(startGame('rockPaperScissors', s.minigame!.seed, 0).solution(0));
    // On the real clock: the first word shows for 2 s from now.
    expect(words(session, 6999)).toEqual(['boardGames.word.lose']);
    expect(words(session, 7000)).toEqual([]);
    expect(session.lastInputAt).toBe(s.minigame!.startedAt);
  });

  it('kept while the same game runs, replaced by the next one', () => {
    const s = playing();
    const first = syncSession(null, s, 5000)!;
    const played = first.game.key('1', 5000 + 60_000);
    if (played === 'cancel' || played === first.game) throw new Error('nothing played');
    first.game = played;
    expect(syncSession(first, s, 70_000)).toBe(first);
    expect(first.game).toBe(played);
    // Cancelled and started again at the very same moment: another game.
    endMinigame(s, s.lastSeenAt, s.minigame!.startedAt, 'cancelled');
    startAction(s, s.lastSeenAt, 'boardGames');
    const second = syncSession(first, s, 80_000)!;
    expect(second.seed).toBe(s.minigame!.seed);
    expect(second.game).not.toBe(played);
    expect(words(second, 80_000)).toEqual(['boardGames.word.lose']);
  });

  it('expires after 3 min of game time without any input', () => {
    const session = syncSession(null, playing(), 5000)!;
    expect(idleExpired(session, session.lastInputAt + 3 * MINUTE_MS - 1)).toBe(false);
    expect(idleExpired(session, session.lastInputAt + 3 * MINUTE_MS)).toBe(true);
  });
});

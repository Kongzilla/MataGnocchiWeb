import { describe, expect, it } from 'vitest';
import { createGame, finishDeparture, hatchNow } from '../../src/sim';
import { GameController } from '../../src/ui/controller';
import { needsInstallCard } from '../../src/ui/installCard';
import { MAIN } from '../../src/ui/nav';
import { controlsView } from '../../src/ui/view';
import { T0, pet } from '../helpers';
import { departedPet } from './helpers';

const WEBKIT = 'AppleWebKit/605.1.15 (KHTML, like Gecko)';
const IPHONE = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) ${WEBKIT}`;
const SAFARI = `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`;
const MAC = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${WEBKIT} Version/18.5 Safari/605.1.15`;
const CHROME = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0';

const needs = (userAgent: string, maxTouchPoints = 5, standalone = false) =>
  needsInstallCard({ userAgent, maxTouchPoints, standalone });

describe('who sees the install card (9.7)', () => {
  it('the browsers of an iPhone or an iPad', () => {
    expect(needs(SAFARI)).toBe(true);
    expect(needs(`${IPHONE} CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1`)).toBe(true);
    // An iPad says it is a Mac, but no Mac has a touch screen.
    expect(needs(MAC)).toBe(true);
    expect(
      needs(`Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) ${WEBKIT} Version/12.1 Mobile/15E148 Safari/604.1`),
    ).toBe(true);
  });

  it('never the installed app', () => {
    expect(needs(SAFARI, 5, true)).toBe(false);
    expect(needs(MAC, 5, true)).toBe(false);
  });

  it('never another device', () => {
    expect(needs(`Mozilla/5.0 (Linux; Android 10; K) ${CHROME} Mobile Safari/537.36`)).toBe(false);
    expect(needs(MAC, 0)).toBe(false);
    expect(needs(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Safari/537.36`, 10)).toBe(false);
  });

  it("never the browsers built into other apps, which can't install anything", () => {
    const apps = ['Instagram 361.0', 'FBAN/FBIOS', 'FBAV/512.0', 'LinkedInApp/9.31', 'Snapchat/13.50', 'TikTok 40.1'];
    for (const app of [...apps, 'musical_ly_40.1', 'Line/15.1'])
      expect(needs(`${IPHONE} Mobile/15E148 ${app}`), app).toBe(false);
  });
});

describe('when the install card shows (9.7)', () => {
  const shows = (s = createGame(1, T0), installCard = true) =>
    controlsView(s, MAIN, s.lastSeenAt, { installCard }).installCard;

  it('under the waiting egg, until it hatches', () => {
    const egg = createGame(1, T0);
    expect(shows(egg)).toBe(true);
    hatchNow(egg, T0 + 1000);
    expect(shows(egg)).toBe(false);
    expect(shows(pet())).toBe(false);
  });

  it('for every egg', () => {
    const s = departedPet();
    expect(shows(s)).toBe(false);
    finishDeparture(s, s.lastSeenAt);
    expect([s.phase, s.generation]).toEqual(['egg', 2]);
    expect(shows(s)).toBe(true);
  });

  it('only where it is needed', () => {
    expect(shows(undefined, false)).toBe(false);
    const deps = { clock: { now: () => T0 }, realNow: () => 0, wallNow: () => 0, save: () => {} };
    expect(new GameController(createGame(1, T0), deps).view().installCard).toBe(false);
    expect(new GameController(createGame(1, T0), { ...deps, installCard: true }).view().installCard).toBe(true);
  });
});

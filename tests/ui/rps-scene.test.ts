import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { NO_VISUAL_STATUS, gameFaceAppearance, petRecolor } from '../../src/render/appearance';
import type { Appearance } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { RPS_LAYOUT, STAGE_LAYOUT, STAGE_SIZE } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import { SIGNS, rpsKey, rpsPick, rpsView, startRps } from '../../src/ui/minigame/rockPaperScissors';
import type { RpsPlay, RpsView } from '../../src/ui/minigame/rockPaperScissors';
import { rpsHit, rpsSceneCommands } from '../../src/ui/minigame/rpsScene';
import type { StageLayout } from '../../src/ui/minigame/stage';
import type { ScreenCommand } from '../../src/ui/scene';
import { idleFrames, standsStill } from './stage';

// The rock paper scissors stage (milestone 11, decision 1b): what is drawn where, and what a tap hits.

const ORIENTATIONS: readonly Orientation[] = ['upright', 'sideways'];
const layoutOf = (orientation: Orientation, scale = 3): StageLayout => {
  const [width, height] = STAGE_SIZE[orientation];
  return { orientation, width, height, scale };
};

/** The widest look: ill with its skull, the side ponytail, a mustache, the cane. */
const PET: Appearance = {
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

const play = startRps(11, 0);
const picked = rpsPick(play, 'paper', 5000);
const focused = rpsKey(play, 'ArrowRight', 5100) as RpsPlay;
const VIEWS: Record<string, RpsView> = {
  word: rpsView(play, 0),
  hint: rpsView(play, 3000),
  pick: rpsView(play, 5500),
  focused: rpsView(focused, 5500),
  reveal: rpsView(picked, 6000),
  reaction: rpsView(picked, 7000),
};

const draw = (view: RpsView, orientation: Orientation) =>
  rpsSceneCommands({ view, layout: layoutOf(orientation), pet: PET, realNow: 0 });
const BACKGROUND = /^boardGames\.room\.(tile|floor|edge)$/;
const isPet = (c: ScreenCommand) => !c.sprite.name.startsWith('boardGames.') && !c.sprite.name.startsWith('icon.');
const named = (prefix: string) => (c: ScreenCommand) => c.sprite.name.startsWith(prefix);

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const box = (c: ScreenCommand): Box => ({ x0: c.x, y0: c.y, x1: c.x + c.sprite.width, y1: c.y + c.sprite.height });
const union = (cs: readonly ScreenCommand[]): Box =>
  cs.map(box).reduce((a, b) => ({
    x0: Math.min(a.x0, b.x0),
    y0: Math.min(a.y0, b.y0),
    x1: Math.max(a.x1, b.x1),
    y1: Math.max(a.y1, b.y1),
  }));
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const centre = (orientation: Orientation, i: number): [number, number] => {
  const [x, y] = RPS_LAYOUT[orientation].cards[i]!;
  return [x + 15, y + 20];
};

describe('what a tap hits', () => {
  it('the cards show and answer only in the pick step', () => {
    for (const o of ORIENTATIONS) {
      const layout = layoutOf(o);
      SIGNS.forEach((sign, i) => {
        const [x, y] = centre(o, i);
        expect(rpsHit(VIEWS.hint!, layout, x, y)).toBeNull();
        expect(rpsHit(VIEWS.reveal!, layout, x, y)).toBeNull();
        expect(rpsHit(VIEWS.pick!, layout, x, y)).toBe(sign);
      });
      const [first] = RPS_LAYOUT[o].cards;
      expect(rpsHit(VIEWS.pick!, layout, first[0] + 30 + 1, first[1] + 20)).toBeNull();
    }
  });

  it('the Back button answers in every step, on all of it, in at least a 48 css px box', () => {
    for (const o of ORIENTATIONS) {
      const button = LIBRARY.get('boardGames.button.back')!;
      const [bx, by] = STAGE_LAYOUT[o].back;
      for (const scale of [3, 1]) {
        const layout = layoutOf(o, scale);
        for (const view of Object.values(VIEWS)) {
          expect(rpsHit(view, layout, bx, by)).toBe('cancel');
          expect(rpsHit(view, layout, bx + button.width - 1, by + button.height - 1)).toBe('cancel');
          expect(rpsHit(view, layout, layout.width - 1, 0)).toBe('cancel');
          // Beside it and below it, but in the 48 css px box at scale 1.
          if (scale === 3) expect(rpsHit(view, layout, bx - 1, by + button.height + 1)).not.toBe('cancel');
        }
      }
      // At scale 1 a 48 css px box is bigger than the button: 48 stage px from the corner.
      expect(rpsHit(VIEWS.hint!, layoutOf(o, 1), layoutOf(o).width - 48, 47)).toBe('cancel');
    }
  });

  it('the Back button is a real button in the top-right corner, the pips on the left', () => {
    for (const o of ORIENTATIONS) {
      const cmds = draw(VIEWS.pick!, o);
      const back = cmds.find(named('boardGames.button.back'))!;
      const pips = cmds.filter(named('boardGames.pip.'));
      expect(back.x + back.sprite.width).toBeGreaterThan(STAGE_SIZE[o][0] - 8);
      expect(back.y).toBeLessThan(8);
      expect(pips[0]!.x).toBeLessThan(8);
      expect(cmds.some(named('icon.close'))).toBe(false);
    }
  });
});

describe('the stage', () => {
  it('every orientation fits', () => {
    for (const o of ORIENTATIONS) {
      {
        const [w, h] = STAGE_SIZE[o];
        for (const [step, view] of Object.entries(VIEWS)) {
          const cmds = draw(view, o);
          for (const c of cmds.filter((c) => !BACKGROUND.test(c.sprite.name))) {
            const b = box(c);
            expect(b.x0 >= 0 && b.y0 >= 0 && b.x1 <= w && b.y1 <= h, `${o} ${step} ${c.sprite.name}`).toBe(true);
          }
          const cards = cmds.filter(named('boardGames.card.')).map(box);
          const others = [
            union(cmds.filter(isPet)),
            ...cmds.filter(named('boardGames.pip.')).map(box),
            ...cmds.filter(named('boardGames.button.back')).map(box),
            ...cmds.filter(named('boardGames.cursor')).map(box),
          ];
          cards.forEach((a, i) => {
            for (const b of [...cards.slice(i + 1), ...others])
              expect(overlap(a, b), `${o} ${step} card ${i}`).toBe(false);
          });
        }
      }
    }
  });

  it('the wall and the floor go on around the stage, everything else stays where it was', () => {
    const around = { left: 5, right: 21, top: 37, bottom: 40 };
    for (const o of ORIENTATIONS) {
      const [w, h] = STAGE_SIZE[o];
      const layout = layoutOf(o);
      const alone = rpsSceneCommands({ view: VIEWS.pick!, layout, pet: PET, realNow: 0 });
      const wide = rpsSceneCommands({ view: VIEWS.pick!, layout, around, pet: PET, realNow: 0 });
      const room = (c: ScreenCommand) => BACKGROUND.test(c.sprite.name);
      expect(wide.filter((c) => !room(c))).toEqual(alone.filter((c) => !room(c)));
      // The same tiles on the stage itself, and more of them around it.
      expect(wide).toEqual(expect.arrayContaining(alone));

      const part = (name: string) => wide.filter(named(`boardGames.room.${name}`));
      const covers = (cs: readonly ScreenCommand[], area: Box) => {
        for (let y = area.y0; y < area.y1; y++)
          for (let x = area.x0; x < area.x1; x++)
            if (!cs.some((c) => x >= c.x && x < c.x + c.sprite.width && y >= c.y && y < c.y + c.sprite.height))
              return false;
        return true;
      };
      const top = part('edge')[0]!.y;
      const sides = { x0: -around.left, x1: w + around.right };
      expect(covers(part('tile'), { ...sides, y0: -around.top, y1: top })).toBe(true);
      expect(covers(part('edge'), { ...sides, y0: top, y1: top + 1 })).toBe(true);
      expect(covers(part('floor'), { ...sides, y0: top, y1: h + around.bottom })).toBe(true);
      // The floor never climbs the wall.
      expect(Math.min(...part('floor').map((c) => c.y))).toBe(top);
      expect(new Set(part('edge').map((c) => c.y))).toEqual(new Set([top]));
    }
  });

  it("the pet shows the round's face", () => {
    const stand = ANIMATIONS.get('pose.boardGames.stand')!.frames[0]!;
    const face = play.deal.faces[play.deal.petSigns[0]!];
    for (const o of ORIENTATIONS) {
      const pet = (t: number) => draw(rpsView(play, t), o).filter(isPet);
      const expected = (f: typeof face | 'neutral') =>
        composeAppearance(gameFaceAppearance(PET, f), stand, LIBRARY, STAGE_LAYOUT[o].pet).map(({ layer, ...c }) => c);
      expect(pet(3000)).toEqual(expected(face));
      expect(pet(4000)).toEqual(expected(face));
      expect(pet(3500)).toEqual(expected('neutral'));
      expect(pet(2000)).toEqual(expected('neutral'));
    }
  });

  it('the pet idles while the cards wait for a pick, and stands still while they turn', () => {
    // The cards show 3 s into the round, after 2 s of "LOSE!".
    for (const o of ORIENTATIONS) {
      const shot = (p: RpsPlay) => (t: number) =>
        rpsSceneCommands({ view: rpsView(p, t), layout: layoutOf(o), pet: PET, realNow: t });
      expect(idleFrames(shot(play), o, 5000)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
      for (const t of [500, 2500, 3500, 4999]) expect(standsStill(shot(play)(t), o)).toBe(true);
      for (const t of [5000, 5600, 6400]) expect(standsStill(shot(picked)(t), o)).toBe(true);
    }
  });

  it('a turned phone keeps the round', () => {
    for (const view of Object.values(VIEWS)) {
      const [up, side] = ORIENTATIONS.map((o) => draw(view, o));
      const names = (cs: ScreenCommand[], test: (c: ScreenCommand) => boolean) =>
        cs.filter(test).map((c) => c.sprite.name);
      expect(names(up!, isPet)).toEqual(names(side!, isPet));
      expect(names(up!, named('boardGames.pip.'))).toEqual(names(side!, named('boardGames.pip.')));
      expect(names(up!, named('boardGames.card.'))).toEqual(names(side!, named('boardGames.card.')));
      const raised = (cs: ScreenCommand[], o: Orientation) =>
        cs.filter(named('boardGames.card.')).findIndex((c, i) => i < 3 && c.y < RPS_LAYOUT[o].cards[i]![1]);
      expect(raised(up!, 'upright')).toBe(raised(side!, 'sideways'));
    }
    expect(VIEWS.reveal!.chosen).toBe('paper');
  });

  it('the Back button turns yellow while the keyboard is on it', () => {
    const back = (view: RpsView) => draw(view, 'upright').find(named('boardGames.button.back'))!;
    expect(back(VIEWS.pick!).recolor).toBeNull();
    expect(back({ ...VIEWS.pick!, backFocused: true }).recolor).toEqual({ w: 'y', g: 't' });
  });

  it('the keyboard cursor: above the focused card, only while the cards wait for a pick', () => {
    for (const o of ORIENTATIONS) {
      const cursors = (view: RpsView) => draw(view, o).filter(named('boardGames.cursor'));
      expect(cursors(VIEWS.pick!)).toEqual([]);
      const [cursor] = cursors(VIEWS.focused!);
      const [x, y] = RPS_LAYOUT[o].cards[1]!;
      expect(cursor!.x + cursor!.sprite.width / 2).toBe(x + 15);
      expect(cursor!.y + cursor!.sprite.height).toBeLessThanOrEqual(y);
      expect(cursors(rpsView(focused, 3000))).toEqual([]);
    }
  });

  it('a whole game, keyboard included, keeps its look', () => {
    // Hashes of every picture of the game: they change only with its look or its rules (last: the pet idles while the cards wait).
    const hashOf = (orientation: Orientation) => {
      const hash = createHash('sha256');
      let game = startRps(1, 0);
      for (let t = 0; t < 200_000; t += 500) {
        const view = rpsView(game, t);
        for (const c of rpsSceneCommands({ view, layout: layoutOf(orientation), pet: PET, realNow: t })) {
          hash.update(JSON.stringify([c.sprite.name, c.x, c.y, c.recolor]));
        }
        if (view.step === 'done') return hash.digest('hex');
        if (view.step !== 'pick') continue;
        // The keyboard goes to the cards, then to the Back button and back, before each pick.
        if (view.cursor === null && !view.backFocused) game = rpsKey(game, 'ArrowRight', t) as RpsPlay;
        else if (game.picks.length % 2 === 0 && !view.backFocused)
          game = rpsKey(rpsPick(game, 'rock', t), 'ArrowUp', t) as RpsPlay;
        else game = rpsPick({ ...game, onBack: false }, 'scissors', t);
      }
    };
    expect([hashOf('upright'), hashOf('sideways')]).toEqual([
      '9db38d11589b13ab0b1066b371130de7eb388ba5c8b2adb3e768ff7f151ac235',
      '1e85830496807065dfe2c661a9473536950492f3495483b5d26550a18e78afbd',
    ]);
  });
});

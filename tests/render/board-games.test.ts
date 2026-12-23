import { describe, expect, it } from 'vitest';
import { NO_VISUAL_STATUS, gameFaceAppearance, petRecolor } from '../../src/render/appearance';
import type { Appearance, GameFace, VisualStatuses } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { PET_TYPES } from '../../src/sim/types';
import type { PetType } from '../../src/sim/types';

// The pet in a board game (milestone 11, decisions 7a-7c): only the game's faces, the illness's
// marks kept, and the two reactions after each round.

const FACES: readonly (GameFace | null)[] = ['neutral', 'depressed', 'happy', 'tired', 'wired'];
const STAND = () => ANIMATIONS.get('pose.boardGames.stand')!.frames[0]!;

function look(
  petType: PetType = 'regular',
  statuses: Partial<VisualStatuses> = {},
  o: Partial<Appearance> = {},
): Appearance {
  const ill = statuses.ill ?? null;
  return {
    phase: 'alive',
    petType,
    recolor: petRecolor(petType, ill),
    ageStage: 'adult',
    hair: null,
    mustache: false,
    cane: false,
    statuses: { ...NO_VISUAL_STATUS, ...statuses },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
    ...o,
  };
}

const drawn = (a: Appearance) => composeAppearance(a, STAND(), LIBRARY, [60, 120]);
const names = (a: Appearance) => drawn(a).map((c) => c.sprite.name);

/** The picture, pixel by pixel, after the palette swaps: later commands paint over earlier ones. */
function grid(cmds: readonly DrawCommand[]): string {
  const px = new Map<string, string>();
  for (const c of cmds) {
    c.sprite.rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === '.') return;
        const key = (c.recolor?.[ch as keyof typeof c.recolor] as string | undefined) ?? ch;
        px.set(`${c.x + x},${c.y + y}`, key);
      });
    });
  }
  return [...px.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).join(';');
}

describe('the game faces (decisions 7a-7c)', () => {
  it('the four game faces and neutral show only their own parts', () => {
    const face = (f: GameFace) => names(gameFaceAppearance(look(), f));
    const neutral = face('neutral');
    expect(neutral).toContain('mouth.neutral');
    for (const part of [
      'status.sulk.brows',
      'status.sulk.lines',
      'status.darkCircles',
      'eyes.open.wide',
      'cheeks.blush',
    ])
      expect(neutral).not.toContain(part);
    expect(face('depressed')).toEqual(expect.arrayContaining(['status.sulk.brows', 'status.sulk.lines']));
    expect(face('happy')).toEqual(expect.arrayContaining(['mouth.smile', 'cheeks.blush']));
    expect(face('tired')).toContain('status.darkCircles');
    expect(face('wired')).toContain('eyes.open.wide');

    const everything = look('regular', {
      depressed: true,
      dirty: true,
      tired: true,
      wired: true,
      happy: true,
      blush: true,
    });
    expect(grid(drawn(gameFaceAppearance(everything, 'neutral')))).toBe(
      grid(drawn(gameFaceAppearance(look(), 'neutral'))),
    );
    expect(gameFaceAppearance(everything, 'neutral')).toMatchObject({
      minigameFace: true,
      shaking: false,
      action: null,
    });
  });

  it('an ill pet keeps its marks but smiles and blushes in the game', () => {
    const fever = look('regular', { ill: 'fever' });
    const happy = names(gameFaceAppearance(fever, 'happy'));
    expect(happy).toEqual(
      expect.arrayContaining(['cheeks.fever', 'mouth.smile', 'cheeks.blush', 'status.illness.skull']),
    );
    expect(names(gameFaceAppearance(fever, 'neutral'))).not.toContain('status.sulk.brows');
    expect(gameFaceAppearance(look('regular', { ill: 'green' }), 'neutral').recolor).toBe('sick');
  });

  it('every type and look tells the faces apart', () => {
    for (const petType of PET_TYPES) {
      for (const mustache of [false, true]) {
        for (const ill of [null, 'green', 'fever'] as const) {
          const base = look(petType, { ill }, { mustache });
          const pictures = new Set(FACES.map((f) => grid(drawn(gameFaceAppearance(base, f)))));
          expect(pictures.size, `${petType} mustache ${mustache} ill ${ill}`).toBe(FACES.length);
        }
      }
    }
  });
});

describe('the reactions and the cards', () => {
  it('the reactions: hops, squint and sparkles; sinking, closed eyes, sad eyebrows and a tear', () => {
    const happy = ANIMATIONS.get('pose.boardGames.happy')!.frames;
    expect(happy.map((f) => f.offset ?? [0, 0])).toEqual([
      [0, -2],
      [0, 0],
      [0, -2],
      [0, 0],
    ]);
    for (const f of happy) {
      expect(f).toMatchObject({ eyes: 'squint', mouth: 'open' });
      expect(f.props!.filter((p) => p.id.startsWith('prop.boardGames.sparkle')).length).toBe(2);
    }
    const sad = ANIMATIONS.get('pose.boardGames.sad')!.frames;
    expect(sad.map((f) => f.offset ?? [0, 0])).toEqual([
      [0, 0],
      [0, 1],
      [0, 1],
      [0, 1],
    ]);
    expect(sad.every((f) => f.eyes === 'closed' && f.brows === 'sad')).toBe(true);
    // The sad eyebrows only, not the sulk lines, on any look (the user's review, 2026-12-23).
    for (const f of sad) {
      const parts = composeAppearance(gameFaceAppearance(look(), null), f, LIBRARY, [60, 120]).map(
        (c) => c.sprite.name,
      );
      expect(parts).toContain('status.sulk.brows');
      expect(parts).not.toContain('status.sulk.lines');
    }
    for (const f of ANIMATIONS.get('pose.boardGames.happy')!.frames)
      expect(
        names(gameFaceAppearance(look(), null)).concat(
          composeAppearance(gameFaceAppearance(look(), null), f, LIBRARY, [60, 120]).map((c) => c.sprite.name),
        ),
      ).not.toContain('status.sulk.brows');
    const tears = sad.map((f) => f.props?.find((p) => p.id.startsWith('prop.boardGames.tear')));
    expect(tears.every((t) => t?.anchor === 'eyes')).toBe(true);
    expect(tears.map((t) => t!.id)).toEqual(
      expect.arrayContaining(['prop.boardGames.tear.1', 'prop.boardGames.tear.3']),
    );
  });

  it('the flipping card is a thin white sliver in its outline, with no violet from its back', () => {
    const rows = LIBRARY.get('boardGames.card.flip')!.rows.map((r) => r.replaceAll('.', ''));
    expect(new Set(rows.slice(1, -1))).toEqual(new Set(['kwk']));
    expect([rows[0], rows.at(-1)]).toEqual(['k', 'k']);
  });

  it('the cards and pips have one size each', () => {
    const cards = ['rock', 'paper', 'scissors', 'back', 'flip'].map((c) => LIBRARY.get(`boardGames.card.${c}`)!);
    expect(new Set(cards.map((c) => `${c.width}x${c.height}`)).size).toBe(1);
    for (const p of ['pending', 'good', 'bad']) {
      const pip = LIBRARY.get(`boardGames.pip.${p}`)!;
      expect([pip.width, pip.height]).toEqual([7, 7]);
    }
    for (const w of ['lose', 'guess', 'solve', 'yay', 'aww']) {
      const word = LIBRARY.get(`boardGames.word.${w}`)!;
      expect(word.width).toBeLessThanOrEqual(72);
      expect(word.height).toBeLessThanOrEqual(24);
    }
  });
});

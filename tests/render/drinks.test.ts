import { describe, expect, it } from 'vitest';
import type { PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { NO_VISUAL_STATUS, petRecolor } from '../../src/render/appearance';
import { composeAppearance, petParts, pickAnimation } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, PET_SCREEN_ORIGIN, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../src/render/constants';
import { drinksParty } from '../../src/render/friends';
import { ANCHOR_NAMES } from '../../src/render/sprite';
import { ANIMATIONS, LIBRARY, SCENERIES } from '../../src/render/sprites';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';
import { FONT_HEIGHT, MAIN_BARS, MINUTES_Y, PIE_POSITION, PIE_SIZE } from '../../src/ui/constants';

// The evening with friends on a terrace (5.9). Who comes is tested in friends.test.ts; the pet's own eyes,
// mouth and sulk lines, with every look and status, in compose.test.ts.

/** Evenings of different pets, a minute apart: every type and haircut, for the pet and its friends. */
const EVENINGS = Array.from({ length: 13 * 7 * 3 }, (_, i): Appearance => {
  const petType = PET_TYPES[i % 7]!;
  return {
    phase: 'alive',
    petType,
    recolor: petRecolor(petType),
    ageStage: 'old',
    hair: HAIR_STYLES[i % 13]!,
    mustache: i % 2 === 0,
    cane: true,
    statuses: { ...NO_VISUAL_STATUS, blush: true, depressed: i % 3 === 0, fit: i % 4 === 0, dirty: i % 5 === 0 },
    asleep: false,
    inBed: false,
    action: 'drinks',
    actionStartedAt: Date.UTC(2026, 0, 1) + i * 60_000,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
  };
});
const party = (a: Appearance) => drinksParty(a.actionStartedAt!, a.petType, a.hair);
const pose = (a: Appearance) => pickAnimation(a, ANIMATIONS).animation;
const draw = (a: Appearance, f: PoseFrame, shift: readonly [number, number] = [0, 0]) =>
  composeAppearance(a, f, LIBRARY, PET_SCREEN_ORIGIN, { shift });
const pixels = (c: DrawCommand) =>
  c.sprite.rows.flatMap((row, y) =>
    [...row].flatMap((ch, x) => (ch === '.' ? [] : [[c.x + x, c.y + y] as [number, number]])),
  );

describe('the evening out (5.9)', () => {
  it('the pose is the evening that starts with the action, the same at every frame and after a reload', () => {
    for (const a of EVENINGS.slice(0, 40)) {
      const { animation, startedAt } = pickAnimation(a, ANIMATIONS);
      expect(startedAt).toBe(a.actionStartedAt);
      expect(animation.name).toBe('pose.drinks');
      expect(animation.scenery).toBe(`terrace.${party(a).terrace}`);
      expect(SCENERIES.has(animation.scenery!)).toBe(true);
      expect(animation.frames[0]!.companions!.map((c) => c.look)).toEqual(party(a).friends.map((f) => f.look));
      // Asked again after another evening, nothing has changed.
      pose(EVENINGS[50]!);
      expect(pose(a)).toEqual(animation);
      expect(pose(a)).toBe(pose(a));
    }
  });

  it('12 s: they chat, clink, sip, one of them jokes, they all laugh', () => {
    const jokers = new Set<unknown>();
    for (const a of EVENINGS.slice(0, 40)) {
      const { frames } = pose(a);
      expect(frames.length * FRAME_MS).toBe(12_000);
      const all = (f: PoseFrame) => [f, ...f.companions!.map((c) => c.frame)];
      const where = (test: (f: PoseFrame) => boolean) => frames.flatMap((f, i) => (all(f).every(test) ? [i] : []));
      const arms = (f: PoseFrame) => f.body.at(-1)!.id;
      // The glasses lift and come down, cheers.
      const inHand = (f: PoseFrame) => f.props!.some((p) => p.id.endsWith('.held'));
      expect(where((f) => f.mouth === 'open' && f.eyes === 'open' && !inHand(f))).toEqual([7, 8]);
      expect(where((f) => arms(f).endsWith('.sip'))).toEqual([9, 10]);
      // The eyes screwed shut, or only closed behind the nerd friend's glasses.
      const laughing = frames.flatMap((f, i) => {
        const shut = (look: Appearance, eyes: string) => eyes === (look.petType === 'nerd' ? 'closed' : 'squint');
        return f.eyes === 'squint' && f.companions!.every((c) => shut(c.look, c.frame.eyes)) ? [i] : [];
      });
      expect(laughing).toEqual([16, 17, 18, 19, 20, 21]);
      const raised = frames.map((f) => all(f).findIndex((g) => arms(g).endsWith('.joke')));
      const { joker } = party(a);
      const who = joker === 'pet' ? 0 : joker + 1;
      expect(raised.flatMap((w, i) => (w < 0 ? [] : [[i, w]]))).toEqual([12, 14, 15].map((i) => [i, who]));
      jokers.add(joker);
    }
    expect(jokers.size).toBe(3);
  });

  it('each one keeps its own drink, on the table or in its hand, never both', () => {
    for (const a of EVENINGS.slice(0, 60)) {
      const { pet, friends } = party(a);
      for (const f of pose(a).frames) {
        const glasses = [f, ...f.companions!.map((c) => c.frame)]
          .flatMap((g) => g.props!.map((p) => p.id))
          .filter((id) => !/table|chair/.test(id))
          .map((id) => id.replace('prop.drinks.', '').replace(/\.(held|left)$/, ''));
        expect(glasses.sort()).toEqual([pet, friends[0].drink, friends[1].drink].sort());
      }
    }
  });

  /** The glasses standing on the table, from left to right: where, and their rows. */
  const onTable = (a: Appearance, f: PoseFrame) =>
    draw(a, f)
      .filter((c) => /^prop\.drinks\.(soda|coffee|beer|wine)/.test(c.sprite.name) && !c.sprite.name.endsWith('.held'))
      .map((c) => ({
        left: c.x,
        right: c.x + c.sprite.rows[0]!.length - 1,
        top: c.y,
        rows: c.sprite.rows,
        drink: c.sprite.name.split('.')[2],
      }))
      .sort((p, q) => p.left - q.left);

  it('for the toast, the glasses meet in the middle of the table, lift and come down, and no arm reaches out', () => {
    for (const a of EVENINGS) {
      const { pet, friends } = party(a);
      const [meet, lift, lower] = [6, 7, 8].map((i) => {
        const f = pose(a).frames[i]!;
        for (const g of [f, ...f.companions!.map((c) => c.frame)]) expect(g.body.at(-1)!.id).toMatch(/arms\.table$/);
        return onTable(a, f);
      }) as [ReturnType<typeof onTable>, ReturnType<typeof onTable>, ReturnType<typeof onTable>];
      expect(meet.map((b) => b.drink)).toEqual([friends[0].drink, pet, friends[1].drink]);
      // Side by side, sharing their outline, the pet's at the center of the screen.
      expect(meet[1]!.left).toBe(meet[0]!.right);
      expect(meet[2]!.left).toBe(meet[1]!.right);
      expect(Math.abs((meet[1]!.left + meet[1]!.right) / 2 - SCREEN_WIDTH / 2)).toBeLessThanOrEqual(1);
      expect(lift).toEqual(meet.map((b) => ({ ...b, top: b.top - 3 })));
      expect(lower).toEqual(meet);
    }
  });

  it('a pint and a cup have their handle on the side of the hand', () => {
    const edge = (rows: readonly string[]) => Math.max(...rows.map((r) => r.replace(/\.+$/, '').length));
    const mirrored = (rows: readonly string[]) => rows.map((r) => [...r].reverse().join(''));
    /** Nothing sticks out on the right of the rim, which is in the two top rows. */
    const plainRight = (rows: readonly string[]) => edge(rows) === edge(rows.slice(0, 2));
    // In the hand, always drawn on the left: the friend on the right is mirrored whole.
    for (const id of ['drinks.coffee', 'drinks.beer'])
      expect(plainRight(LIBRARY.get(`prop.${id}.held`)!.rows), id).toBe(true);
    const seen = new Set<string>();
    for (const a of EVENINGS) {
      onTable(a, pose(a).frames[0]!).forEach(({ drink, rows }, i) => {
        if (drink !== 'beer' && drink !== 'coffee') return;
        expect(plainRight(i === 2 ? mirrored(rows) : rows), `${drink} ${i}`).toBe(true);
        seen.add(`${drink} ${i}`);
      });
    }
    expect(seen.size).toBe(6);
  });

  it('a straw bends toward the one who drinks', () => {
    /** The tip is on the left of the part that stands in the glass. */
    const bendsLeft = ([tip, stem]: readonly string[]) => tip!.lastIndexOf('r') < stem!.indexOf('r');
    expect(bendsLeft(LIBRARY.get('prop.drinks.soda.held')!.rows)).toBe(true);
    const seen = new Set<number>();
    for (const a of EVENINGS) {
      onTable(a, pose(a).frames[0]!).forEach(({ drink, rows }, i) => {
        if (drink !== 'soda') return;
        expect(bendsLeft(rows), `seat ${i}`).toBe(i < 2);
        seen.add(i);
      });
    }
    expect(seen.size).toBe(3);
  });

  it('every part of the friends exists, and their bodies give every anchor', () => {
    for (const a of EVENINGS) {
      for (const { look, frame } of pose(a).frames.flatMap((f) => f.companions!)) {
        for (const r of petParts(look, frame)) expect(LIBRARY.has(r.ids[0]!), r.ids[0]).toBe(true);
        const anchors = frame.body.flatMap((p) => Object.keys(LIBRARY.get(p.id)!.anchors));
        expect([...new Set(anchors)].sort()).toEqual([...ANCHOR_NAMES].sort());
      }
    }
  });

  it('nothing covers the eyes or the mouth of any of the three', () => {
    const covered = new Set<string>();
    const top = new Int16Array(SCREEN_WIDTH * SCREEN_HEIGHT);
    const mouthParts = /^(mouth|trait\.mustache|cheeks\.round)/;
    for (const a of EVENINGS) {
      pose(a).frames.forEach((f, i) => {
        // The chat repeats the same faces, and the laugh the same two frames.
        if (i === 1 || i === 8 || i === 10 || i === 11 || i === 13 || i > 17) return;
        const cmds = draw(a, f);
        cmds.forEach((c, n) => {
          c.sprite.rows.forEach((row, y) => {
            for (let x = 0; x < row.length; x++) if (row[x] !== '.') top[(c.y + y) * SCREEN_WIDTH + c.x + x] = n;
          });
        });
        for (const c of cmds) {
          if (c.layer !== 'eyes' && c.layer !== 'mouth') continue;
          for (const [x, y] of pixels(c)) {
            const over = cmds[top[y * SCREEN_WIDTH + x]!]!;
            if (over === c || (c.layer === 'mouth' && mouthParts.test(over.sprite.name))) continue;
            covered.add(`frame ${i}: ${c.sprite.name} under ${over.sprite.name}`);
          }
        }
      });
    }
    expect([...covered]).toEqual([]);
  });

  it('in the head shake, only the pet and what it holds move', () => {
    for (const a of EVENINGS.slice(0, 20)) {
      for (const f of pose(a).frames) {
        const still = draw(a, f);
        const friends = f.companions!.flatMap((c) => composeAppearance(c.look, c.frame, LIBRARY, c.at)).length;
        const onGround = new Set(f.props!.filter((p) => p.anchor === 'ground').map((p) => p.id));
        expect(onGround).toContain('prop.drinks.table');
        draw(a, f, [1, 0]).forEach((c, i) => {
          const fixed = i >= still.length - friends || (c.layer === 'propFront' && onGround.has(c.sprite.name));
          expect(c.x - still[i]!.x, c.sprite.name).toBe(fixed ? 0 : 1);
        });
      }
    }
  });

  it('everyone stays on the screen, clear of the Health bar and the busy clock', () => {
    const below = Math.max(...MAIN_BARS.map((b) => b.y + 12), PIE_POSITION[1] + PIE_SIZE, MINUTES_Y + FONT_HEIGHT);
    for (const a of EVENINGS.slice(0, 91)) {
      for (const f of pose(a).frames) {
        for (const [x, y] of draw(a, f).flatMap(pixels)) {
          if (x < 0 || x >= SCREEN_WIDTH || y <= below || y >= SCREEN_HEIGHT) throw new Error(`${x},${y}`);
        }
      }
    }
  });

  it('the cane is put aside, and no dark circles under eyes screwed shut', () => {
    const a = { ...EVENINGS[0]!, statuses: { ...NO_VISUAL_STATUS, tired: true } };
    for (const f of pose(a).frames) {
      const names = draw(a, f).map((c) => c.sprite.name);
      expect(names).not.toContain('trait.cane');
      expect(names.includes('status.darkCircles')).toBe(f.eyes !== 'squint');
    }
  });
});

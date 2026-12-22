import { describe, expect, it } from 'vitest';
import type { DrawCommand } from '../../src/render/compose';
import { SCREEN_HEIGHT, SCREEN_LIGHTS, SCREEN_WIDTH } from '../../src/render/constants';
import { litEdges } from '../../src/render/light';
import { defineSprite } from '../../src/render/sprite';
import type { Sprite } from '../../src/render/sprite';

// The light of a cinema screen in a dark room (7.1): bright pixels along the edges that face it.

const at = (name: string, rows: string[], x: number, y: number): DrawCommand => ({
  layer: 'body',
  sprite: defineSprite({ name, rows, origin: [0, 0] }),
  x,
  y,
  recolor: null,
});
/** The part of the lit sprite from (10, 10), `w`×`h`. */
const crop = (s: Sprite, w: number, h: number) => s.rows.slice(10, 10 + h).map((r) => r.slice(10, 10 + w));
/** The part of the lit sprite from (x, y), `w`×`h`. */
const cropAt = (s: Sprite, x: number, y: number, w: number, h: number) =>
  s.rows.slice(y, y + h).map((r) => r.slice(x, x + w));

const BODY = ['..kkk..', '.kbbbk.', 'kbbbbbk', 'kbbbbbk', '.kkkkk.'];
const { edge } = SCREEN_LIGHTS.white;

describe('lit edges (7.1)', () => {
  it('cover the whole screen, and light the first pixels inside an outline seen from above', () => {
    const lit = litEdges([at('gnocchi.trunk', BODY, 10, 10)], null, 'white');
    expect([lit.width, lit.height]).toEqual([SCREEN_WIDTH, SCREEN_HEIGHT]);
    expect(crop(lit, 7, 5)).toEqual(
      ['.......', '..eee..', '.ee.ee.', '.e...e.', '.......'].map((r) => r.replaceAll('e', edge)),
    );
  });

  it('follow the haircut: its outline is the edge, and the skin under it isn’t', () => {
    const hair = at('trait.hair.crew', ['..kkk..', '.kNNNk.', '.kNNNk.'], 10, 8);
    const lit = litEdges([at('gnocchi.trunk', BODY, 10, 10), hair], null, 'white');
    expect(lit.rows[9]!.slice(10, 17)).toBe('..eee..'.replaceAll('e', edge));
    expect(lit.rows[11]!.slice(10, 17)).toBe('.......');
  });

  it('never cover the face or what is held in front, and leave the legs and the props unlit', () => {
    const body = at('gnocchi.trunk', BODY, 10, 10);
    const covered = litEdges([body, at('eyes.open', ['k'], 12, 11), at('prop.cup', ['w'], 13, 11)], null, 'white');
    expect(covered.rows[11]!.slice(10, 17)).toBe('....e..'.replaceAll('e', edge));
    const others = litEdges([at('gnocchi.legs', BODY, 10, 10), at('prop.box', BODY, 30, 10)], null, 'white');
    expect(others.rows.every((r) => /^\.+$/.test(r))).toBe(true);
  });

  it('a light from the left (the influencer’s ring light) lights the edges facing left and up', () => {
    const [x, y] = SCREEN_LIGHTS.ring.at;
    const lit = litEdges([at('gnocchi.trunk', BODY, x, y)], null, 'ring');
    expect(cropAt(lit, x, y, 7, 5)).toEqual(
      ['.......', '..eee..', '.ee..e.', '.e.....', '.......'].map((r) => r.replaceAll('e', SCREEN_LIGHTS.ring.edge)),
    );
  });

  it('a light’s own props catch it too, each from its side (the desk from above, the mic like the pet), no other prop', () => {
    const [x, y] = SCREEN_LIGHTS.ring.at;
    const lit = (name: string) => cropAt(litEdges([at(name, BODY, x, y)], null, 'ring'), x, y, 7, 5);
    expect(lit('prop.influencer.mic')).toEqual(lit('gnocchi.trunk'));
    // The desk only on its top, from straight above: its sides stay dark.
    expect(lit('prop.influencer.desk')).toEqual(
      ['.......', '..eee..', '.e...e.', '.......', '.......'].map((r) => r.replaceAll('e', SCREEN_LIGHTS.ring.edge)),
    );
    const cinema = litEdges([at('prop.influencer.desk', BODY, x, y)], null, 'white');
    expect(cinema.rows.every((r) => /^\.+$/.test(r))).toBe(true);
  });

  it('the ring light falls off: no lit edge farther than its reach from where it stands', () => {
    const { at: source, reach } = SCREEN_LIGHTS.ring;
    const near = litEdges([at('gnocchi.trunk', BODY, source[0] + 4, source[1])], null, 'ring');
    expect(near.rows.join('')).toContain(SCREEN_LIGHTS.ring.edge);
    const away = litEdges([at('gnocchi.trunk', BODY, source[0] + reach + 5, source[1])], null, 'ring');
    expect(away.rows.every((r) => /^\.+$/.test(r))).toBe(true);
  });

  it('light the room in the light’s colors, behind the pet and its props', () => {
    const room = defineSprite({
      name: 't.room',
      origin: [0, 0],
      rows: Array.from({ length: SCREEN_HEIGHT }, (_, y) =>
        (y === 12 ? 'w' : y === 60 ? 'g' : '.').repeat(SCREEN_WIDTH),
      ),
    });
    const lit = litEdges([at('gnocchi.trunk', BODY, 10, 10)], room, 'cold');
    const { room: colors, edge: cold } = SCREEN_LIGHTS.cold;
    expect(lit.rows[12]!.slice(8, 19)).toBe(
      `${colors.w!.repeat(2)}.${cold.repeat(2)}.${cold.repeat(2)}.${colors.w!.repeat(2)}`,
    );
    expect(lit.rows[60]).toBe(colors.g!.repeat(SCREEN_WIDTH));
  });

  it('are worked out once for the same picture', () => {
    const body = () => [at('gnocchi.trunk', BODY, 10, 10)];
    expect(litEdges(body(), null, 'cold')).toBe(litEdges(body(), null, 'cold'));
    expect(litEdges(body(), null, 'cold')).not.toBe(litEdges(body(), null, 'white'));
    expect(litEdges(body(), null, 'cold')).not.toBe(litEdges([at('gnocchi.trunk', BODY, 11, 10)], null, 'cold'));
  });
});

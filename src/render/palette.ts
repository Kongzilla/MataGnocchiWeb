// The shared palette (spec 7.1): a few flat colors, Microsoft Paint / Tamagotchi style,
// with at most one shade and one highlight per material.

export interface PaletteColor {
  name: string;
  hex: string;
}

/** Each key is the single character used in sprite rows. `.` is transparent and never a key. */
export const PALETTE = {
  k: { name: 'outline', hex: '#1a1a1a' },
  w: { name: 'white', hex: '#ffffff' },
  b: { name: 'gnocchi', hex: '#f3d58a' },
  s: { name: 'gnocchi shade', hex: '#d9ad5b' },
  h: { name: 'gnocchi highlight', hex: '#fff0c2' },
  B: { name: 'pale gnocchi', hex: '#eee4c8' },
  S: { name: 'pale gnocchi shade', hex: '#cdbf9c' },
  H: { name: 'pale gnocchi highlight', hex: '#faf6ea' },
  p: { name: 'blush', hex: '#f2a0a8' },
  g: { name: 'grey', hex: '#9a9a9a' },
  G: { name: 'dark grey', hex: '#555555' },
  r: { name: 'red', hex: '#e03c31' },
  R: { name: 'dark red', hex: '#a32820' },
  o: { name: 'orange', hex: '#f28c28' },
  y: { name: 'yellow', hex: '#ffd93d' },
  l: { name: 'green', hex: '#4caf50' },
  L: { name: 'dark green', hex: '#2e7d32' },
  u: { name: 'blue', hex: '#3d6fd8' },
  c: { name: 'light blue', hex: '#8fc8f0' },
  n: { name: 'brown', hex: '#8b5a2b' },
  N: { name: 'dark brown', hex: '#5c3a1a' },
  e: { name: 'beige', hex: '#e8d3a8' },
  m: { name: 'purple', hex: '#8e44ad' },
  d: { name: 'red in the shadow', hex: '#6e2220' },
  D: { name: 'red in the dark', hex: '#431a1e' },
  x: { name: 'dark wall', hex: '#26232c' },
  C: { name: 'light blue in the shadow', hex: '#48657f' },
  v: { name: 'violet', hex: '#b58bd0' },
  q: { name: 'dark violet', hex: '#7a5aa6' },
  z: { name: 'night blue', hex: '#2c3563' },
  a: { name: 'ill gnocchi', hex: '#c6d268' },
  A: { name: 'ill gnocchi shade', hex: '#99a540' },
  E: { name: 'ill gnocchi highlight', hex: '#e8edab' },
  i: { name: 'pale ill gnocchi', hex: '#d9dfaa' },
  I: { name: 'pale ill gnocchi shade', hex: '#b2b97c' },
  J: { name: 'pale ill gnocchi highlight', hex: '#f0f3d3' },
  f: { name: 'fever', hex: '#f7a877' },
  F: { name: 'fever line', hex: '#d9482e' },
  t: { name: 'gold', hex: '#d9a520' },
  M: { name: 'mint', hex: '#a6e8c8' },
} as const satisfies Record<string, PaletteColor>;

export type PaletteKey = keyof typeof PALETTE;
export const PALETTE_KEYS = Object.keys(PALETTE) as PaletteKey[];

/** A palette swap: each key listed is drawn with another key's color. */
export type Recolor = Readonly<Partial<Record<PaletteKey, PaletteKey>>>;

/**
 * Named palette swaps. `pale`: the depressive type is "slightly paler" (6). `sick` and `sickPale`:
 * the green of an illness that struck Hunger or Hygiene (7.2), on the usual pet and on the pale one.
 */
export const RECOLORS = {
  pale: { b: 'B', s: 'S', h: 'H' },
  sick: { b: 'a', s: 'A', h: 'E' },
  sickPale: { b: 'i', s: 'I', h: 'J' },
} as const satisfies Record<string, Recolor>;
export type RecolorName = keyof typeof RECOLORS;

export function isPaletteKey(c: string): c is PaletteKey {
  return Object.hasOwn(PALETTE, c);
}

/** Red, green, blue and opacity (0 to 255) of a `#rrggbb` or `#rrggbbaa` color. */
export function hexToRgba(hex: string): [number, number, number, number] {
  const part = (i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return [part(1), part(3), part(5), hex.length > 7 ? part(7) : 255];
}

/** The hex color a key is drawn with, after an optional palette swap. */
export function resolveColor(key: PaletteKey, recolor: Recolor | null = null): string {
  return PALETTE[recolor?.[key] ?? key].hex;
}

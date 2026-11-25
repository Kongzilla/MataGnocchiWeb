import type { Raster } from './raster';

// PNG and SVG files from a Raster, in plain TypeScript. The PNG needs zlib's deflate, which the
// caller passes in (node:zlib in the script, the same in the tests), so this module stays pure.

export type Deflate = (data: Uint8Array) => Uint8Array;

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

/** The CRC-32 of a PNG chunk (ISO 3309, as zlib computes it). */
export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function uint32(n: number): number[] {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}

function chunk(type: string, body: Uint8Array): Uint8Array {
  const typed = new Uint8Array([...type].map((c) => c.charCodeAt(0)).concat([...body]));
  return new Uint8Array([...uint32(body.length), ...typed, ...uint32(crc32(typed))]);
}

/** A PNG of the raster: 8-bit RGBA, no filtering, one IDAT chunk. */
export function encodePng(raster: Raster, deflate: Deflate): Uint8Array {
  const { width, height, data } = raster;
  const header = new Uint8Array([...uint32(width), ...uint32(height), 8, 6, 0, 0, 0]);
  // Each row starts with its filter type (0: none).
  const rows = new Uint8Array(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) rows.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  const parts = [
    new Uint8Array(PNG_SIGNATURE),
    chunk('IHDR', header),
    chunk('IDAT', deflate(rows)),
    chunk('IEND', new Uint8Array()),
  ];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const hex2 = (n: number) => n.toString(16).padStart(2, '0');

/**
 * An SVG of the raster, one rectangle per run of same-colored opaque pixels in a row, drawn with
 * crisp edges: sharp at any size (the favicon). Transparent pixels stay transparent.
 */
export function encodeSvg(raster: Raster): string {
  const rects: string[] = [];
  for (let y = 0; y < raster.height; y++) {
    let x = 0;
    while (x < raster.width) {
      const [r, g, b, a] = raster.pixel(x, y);
      if (a === 0) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < raster.width && raster.pixel(end, y).join() === [r, g, b, a].join()) end++;
      rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="#${hex2(r)}${hex2(g)}${hex2(b)}"/>`);
      x = end;
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${raster.width} ${raster.height}" ` +
    `shape-rendering="crispEdges">${rects.join('')}</svg>\n`
  );
}

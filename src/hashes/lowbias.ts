/**
 * Scrambles a 32-bit integer so that flipping any input bit flips about half
 * the output bits, returned unsigned. This is Chris Wellons' `lowbias32`
 * (hash-prospector), found by search for low bias. It is a bijection, so
 * distinct inputs never collide, and 0 maps to 0.
 *
 * Used both inside {@link hash2}/{@link hash3} and on its own to draw further
 * independent values from one hash, as cellular noise does for each point's
 * x, y and z.
 */
export function lowbias32(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

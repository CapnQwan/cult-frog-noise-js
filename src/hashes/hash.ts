import { lowbias32 } from './lowbias.js';

// A different odd 32-bit multiplier per input, so the hash is not symmetric:
// (1, 2) and (2, 1) are mixed differently rather than colliding by design.
// They are xxHash32's primes, chosen for well-mixed bits rather than any
// property of noise.
const SEED_MUL = 0xc2b2ae3d;

const X_MUL = 0x9e3779b1;
const Y_MUL = 0x85ebca77;
const Z_MUL = 0x165667b1;

const INIT = 0x27d4eb2f;

/**
 * Unsigned 32-bit hash of an integer lattice point and a seed: the source of
 * every gradient, feature point and white noise value in this package.
 *
 * Each input is truncated to int32 (`| 0`), so non-integers hash like their
 * integer part and coordinates 2^32 apart collide; that is where every
 * generator's 2^32-cell repeat comes from. Each coordinate is mixed in with a
 * full {@link lowbias32} round, so neighbouring points get unrelated hashes.
 *
 * The output is part of the package's compatibility contract: changing it
 * changes every map, and the golden-value tests fail when it does.
 */
export function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(seed | 0, SEED_MUL) ^ INIT;
  h = lowbias32(h ^ Math.imul(x | 0, X_MUL));
  h = lowbias32(h ^ Math.imul(y | 0, Y_MUL));
  return h;
}

/** {@link hash2} with a third coordinate, mixed in the same way. */
export function hash3(x: number, y: number, z: number, seed: number): number {
  let h = Math.imul(seed | 0, SEED_MUL) ^ INIT;
  h = lowbias32(h ^ Math.imul(x | 0, X_MUL));
  h = lowbias32(h ^ Math.imul(y | 0, Y_MUL));
  h = lowbias32(h ^ Math.imul(z | 0, Z_MUL));
  return h;
}

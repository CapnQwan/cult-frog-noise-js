import { validateFractalOptions } from '../../fractal/index.js';

import type { Simplex2dOptions, Simplex3dOptions } from './_types/options.js';

/**
 * Upper bound on |world coordinate + octave offset| for any map: a safe-integer
 * offset (< 2^53), plus a map extent that cannot exceed 2^53 cells, plus the
 * octave offset range, rounded up with headroom so rounding near the limit
 * cannot matter.
 */
const MAX_WORLD_COORDINATE = 2 ** 55;

/**
 * Highest per-octave frequency, built with the same repeated multiplication the
 * sampler uses. With lacunarity below 1 the frequency falls each octave, so the
 * first octave is the highest.
 */
function getMaxFrequency(octaves: number, lacunarity: number): number {
  let frequency = 1;
  let maxFrequency = 1;
  for (let i = 1; i < octaves; i++) {
    frequency *= lacunarity;
    if (frequency > maxFrequency) maxFrequency = frequency;
  }
  return maxFrequency;
}

/**
 * Throws if `options` breaks a contract in {@link Simplex2dOptions}. Seed,
 * octaves and persistence are checked first, by the shared fractal validation.
 *
 * The last check rejects combinations whose individual values are fine but
 * whose highest sample coordinate would overflow to Infinity, which turns every
 * sample into NaN. It assumes the worst-case world position rather than this
 * map's offsets, so options accepted for one chunk are accepted for every chunk
 * of the same world.
 */
export function validateOptions2(options: Simplex2dOptions): void {
  validateFractalOptions(options);
  if (!(Number.isSafeInteger(options.offsetX) && Number.isSafeInteger(options.offsetY)))
    throw new RangeError('Invalid offsetX or offsetY');
  if (!(Number.isFinite(options.lacunarity) && options.lacunarity > 0))
    throw new RangeError('Invalid lacunarity');
  if (!(Number.isFinite(options.scale) && options.scale > 0)) throw new RangeError('Invalid scale');

  const maxScaledFrequency =
    (1 / options.scale) * getMaxFrequency(options.octaves, options.lacunarity);
  if (!Number.isFinite(MAX_WORLD_COORDINATE * maxScaledFrequency))
    throw new RangeError('Invalid scale, lacunarity, or octaves');
}

/** Throws if `options` breaks a contract in {@link Simplex3dOptions}. */
export function validateOptions3(options: Simplex3dOptions): void {
  validateOptions2(options);
  if (!Number.isSafeInteger(options.offsetZ)) throw new RangeError('Invalid offsetZ');
}

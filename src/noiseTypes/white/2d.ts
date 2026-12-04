import { Hashes } from '../../hashes/index.js';
import { Noise2D } from '../../noiseMap/index.js';
import { DEFAULT_WHITE_2D_OPTIONS } from './defaultOptions.js';
import { validateOptions2 } from './options.js';

import type { White2dOptions } from './_types/options.js';

/**
 * Creates a `width` × `height` map of white noise in [0, 1): every cell gets an
 * independent, uniformly distributed value with no relation to its neighbours.
 * The caller owns the returned map.
 *
 * Each value is the top 24 bits of the hash of its world cell (`x + offsetX`,
 * `y + offsetY`) and the seed, divided by 2^24. 24 bits is all a Float32 can
 * hold exactly, so values are spaced 2^-24 apart and never reach 1. Values
 * depend only on the world cell and the seed, so chunks of any size agree bit
 * for bit where they overlap.
 *
 * Throws if the size is not a positive integer or an option breaks its contract
 * in {@link White2dOptions}.
 */
export function create(
  width: number,
  height: number,
  options: Partial<White2dOptions> = {}
): Noise2D {
  const noise = Noise2D.create(width, height);

  const config = { ...DEFAULT_WHITE_2D_OPTIONS, ...options };

  validateOptions2(config);

  const seed = config.seed;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const hash = Hashes.hash2(x + config.offsetX, y + config.offsetY, seed);
      const value = (hash >>> 8) / 16777216;
      Noise2D.set(noise, x, y, value);
    }
  }

  return noise;
}

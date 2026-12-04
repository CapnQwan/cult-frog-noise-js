import { Hashes } from '../../hashes/index.js';
import { Noise3D } from '../../noiseMap/index.js';
import { DEFAULT_WHITE_3D_OPTIONS } from './defaultOptions.js';
import { validateOptions3 } from './options.js';

import type { White3dOptions } from './_types/options.js';

/**
 * Creates a `width` × `height` × `depth` map of white noise in [0, 1): every
 * cell gets an independent, uniformly distributed value. The caller owns the
 * returned map.
 *
 * Works like the 2D version with a third axis: each value is the top 24 bits of
 * the hash of its world cell (`x + offsetX`, `y + offsetY`, `z + offsetZ`) and
 * the seed, divided by 2^24, so chunks of any size agree bit for bit where they
 * overlap.
 *
 * Throws if the size is not a positive integer or an option breaks its contract
 * in {@link White3dOptions}.
 */
export function create(
  width: number,
  height: number,
  depth: number,
  options: Partial<White3dOptions> = {}
): Noise3D {
  const noise = Noise3D.create(width, height, depth);

  const config = { ...DEFAULT_WHITE_3D_OPTIONS, ...options };

  validateOptions3(config);

  const seed = config.seed;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let z = 0; z < depth; z++) {
        const hash = Hashes.hash3(x + config.offsetX, y + config.offsetY, z + config.offsetZ, seed);
        const value = (hash >>> 8) / 16777216;
        Noise3D.set(noise, x, y, z, value);
      }
    }
  }

  return noise;
}

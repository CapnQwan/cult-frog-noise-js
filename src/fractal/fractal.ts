import { Random } from '@cult-frog/random';

import type { FractalOptions } from './_types/index.js';

const OFFSET_RANGE = 100_000;

/**
 * Seed-derived per-octave sample offsets (x, y interleaved) and the sum of all
 * octave amplitudes, which bounds the summed noise.
 *
 * The offsets stop every octave sharing the lattice origin. They deliberately
 * exclude `offsetX`/`offsetY`, so every chunk of a world adds the same constants
 * to the same exact integer world position and gets bit-identical samples.
 *
 * The offsets come from `@cult-frog/random`'s sequence, so every Perlin and
 * simplex map depends on it. Random treats a sequence change as breaking, which
 * its semver range here already excludes; moving this package onto a new
 * breaking range of random changes every fractal map, so it is a breaking
 * release of this package too. The golden-value tests fail when that happens.
 */
export function getOctaveConfig(
  config: FractalOptions,
  dimensions: 2 | 3
): [octaveOffsets: Float32Array, maxPossibleHeight: number] {
  const octaveOffsets = new Float32Array(config.octaves * dimensions);
  const prng = new Random(config.seed);

  let maxPossibleHeight = 0;
  let amplitude = 1;

  for (let i = 0; i < config.octaves; i++) {
    const index = i * dimensions;
    for (let j = 0; j < dimensions; j++)
      octaveOffsets[index + j] = prng.float(-OFFSET_RANGE, OFFSET_RANGE);

    maxPossibleHeight += amplitude;
    amplitude *= config.persistence;
  }

  return [octaveOffsets, maxPossibleHeight];
}

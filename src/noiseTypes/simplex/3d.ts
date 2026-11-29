import { getOctaveConfig } from '../../fractal/index.js';
import { Noise3D } from '../../noiseMap/index.js';
import { DEFAULT_SIMPLEX_3D_OPTIONS } from './defaultOptions.js';
import { validateOptions3 } from './options.js';
import { sample3 } from './sample3.js';

import type { Simplex3dOptions } from './_types/index.js';

/**
 * Creates a `width` × `height` × `depth` map of fractal (multi-octave) simplex
 * noise in [0, 1]. The caller owns the returned map.
 *
 * Each value depends only on its world cell (`x + offsetX`, `y + offsetY`,
 * `z + offsetZ`) and the other options, never on the map's size. Chunks of any
 * size, created with the same options and their world origin as the offset,
 * agree bit for bit wherever they overlap.
 *
 * As in 2D, the mapping to [0, 1] is fixed by the options rather than stretched
 * per map, and simplex fills more of it than Perlin: with the defaults a 48³ map
 * spans roughly 0.07–0.93 (Perlin roughly 0.25–0.75), and a single octave
 * reaches almost exactly 0 and 1.
 *
 * Each cell costs `octaves` calls to `sample3`, which sums four corners against
 * eight for 3D Perlin, so a map costs about half as much as the same 3D Perlin
 * map. The total still grows with the volume.
 *
 * Throws if the size is not a positive integer or an option breaks its contract
 * in {@link Simplex3dOptions}.
 */
export function create(
  width: number,
  height: number,
  depth: number,
  options: Partial<Simplex3dOptions> = {}
): Noise3D {
  const noise = Noise3D.create(width, height, depth);

  const config = { ...DEFAULT_SIMPLEX_3D_OPTIONS, ...options };
  validateOptions3(config);

  const values = Noise3D.getValues(noise);
  const invScale = 1 / config.scale;

  const [octaveOffsets, maxPossibleHeight] = getOctaveConfig(config, 3);
  const invRange = 0.5 / maxPossibleHeight;

  let index = 0;
  for (let z = 0; z < depth; z++) {
    const worldZ = z + config.offsetZ;
    for (let y = 0; y < height; y++) {
      const worldY = y + config.offsetY;
      for (let x = 0; x < width; x++) {
        const worldX = x + config.offsetX;
        const value = samplePoint(worldX, worldY, worldZ, config, octaveOffsets, invScale);
        values[index++] = value * invRange + 0.5;
      }
    }
  }

  return noise;
}

/**
 * Summed octaves at an integer world cell, in ±`maxPossibleHeight`. Assumes
 * `config` is validated: `octaveOffsets` then holds exactly `config.octaves`
 * triples, so the indexed reads below are always in bounds.
 */
function samplePoint(
  worldX: number,
  worldY: number,
  worldZ: number,
  config: Simplex3dOptions,
  octaveOffsets: Float32Array,
  invScale: number
): number {
  let amplitude = 1;
  let frequency = 1;
  let noiseHeight = 0;

  for (let i = 0; i < config.octaves; i++) {
    const index = i * 3;
    const scaledFrequency = invScale * frequency;
    const sampleX = (worldX + (octaveOffsets[index] as number)) * scaledFrequency;
    const sampleY = (worldY + (octaveOffsets[index + 1] as number)) * scaledFrequency;
    const sampleZ = (worldZ + (octaveOffsets[index + 2] as number)) * scaledFrequency;

    noiseHeight += sample3(sampleX, sampleY, sampleZ, config.seed) * amplitude;

    amplitude *= config.persistence;
    frequency *= config.lacunarity;
  }

  return noiseHeight;
}

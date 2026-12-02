import { Noise3D } from '../../noiseMap/index.js';
import { DEFAULT_CELLULAR_3D_OPTIONS } from './defaultOptions.js';
import { validateOptions3 } from './options.js';

import type { Cellular3dOptions } from './_types/index.js';

export function create(
  width: number,
  height: number,
  depth: number,
  options: Partial<Cellular3dOptions> = {}
): Noise3D {
  const noise = Noise3D.create(width, height, depth);

  const config = { ...DEFAULT_CELLULAR_3D_OPTIONS, ...options };
  validateOptions3(config);

  const values = Noise3D.getValues(noise);

  let index = 0;

  for (let z = 0; z < depth; z++) {
    const _worldZ = z + config.offsetZ;
    for (let y = 0; y < height; y++) {
      const _worldY = y + config.offsetY;
      for (let x = 0; x < width; x++) {
        const _worldX = x + config.offsetX;
        const value = 0.5;
        values[index++] = value;
      }
    }
  }

  return noise;
}

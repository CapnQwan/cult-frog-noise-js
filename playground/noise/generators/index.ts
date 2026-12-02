import {
  Cellular2,
  Cellular3,
  Perlin2,
  Perlin3,
  Simplex2,
  Simplex3,
  WhiteNoise2,
  WhiteNoise3,
} from '../../../src/index.js';
import {
  CELL_DEPTH,
  CELL_HEIGHT,
  CELL_WIDTH,
  FRACTAL,
  OFFSET_X,
  OFFSET_Y,
  OFFSET_Z,
  SEED,
} from './params.js';

import type { Generator } from './types.js';

/**
 * Generators the playground can render. Add an entry here when a new noise
 * function lands and it shows up in the dropdown with controls for its params.
 */

export const GENERATORS: Generator[] = [
  {
    id: 'white-noise-2d',
    label: 'White noise 2D',
    dims: 2,
    params: [SEED, OFFSET_X, OFFSET_Y],
    create: (width, height, params) => WhiteNoise2.create(width, height, params),
  },
  {
    id: 'white-noise-3d',
    label: 'White noise 3D',
    dims: 3,
    params: [SEED, OFFSET_X, OFFSET_Y, OFFSET_Z],
    create: (width, height, depth, params) => WhiteNoise3.create(width, height, depth, params),
  },
  {
    id: 'perlin-2d',
    label: 'Perlin 2D',
    dims: 2,
    params: [SEED, ...FRACTAL, OFFSET_X, OFFSET_Y],
    create: (width, height, params) => Perlin2.create(width, height, params),
  },
  {
    id: 'perlin-3d',
    label: 'Perlin 3D',
    dims: 3,
    params: [SEED, ...FRACTAL, OFFSET_X, OFFSET_Y, OFFSET_Z],
    create: (width, height, depth, params) => Perlin3.create(width, height, depth, params),
  },
  {
    id: 'simplex-2d',
    label: 'Simplex 2D',
    dims: 2,
    params: [SEED, ...FRACTAL, OFFSET_X, OFFSET_Y],
    create: (width, height, params) => Simplex2.create(width, height, params),
  },
  {
    id: 'simplex-3d',
    label: 'Simplex 3D',
    dims: 3,
    params: [SEED, ...FRACTAL, OFFSET_X, OFFSET_Y, OFFSET_Z],
    create: (width, height, depth, params) => Simplex3.create(width, height, depth, params),
  },
  {
    id: 'cellular-2d',
    label: 'Cellular 2D',
    dims: 2,
    params: [SEED, CELL_WIDTH, CELL_HEIGHT, OFFSET_X, OFFSET_Y],
    create: (width, height, params) => Cellular2.create(width, height, params),
  },
  {
    id: 'cellular-3d',
    label: 'Cellular 3D',
    dims: 3,
    params: [SEED, CELL_WIDTH, CELL_HEIGHT, CELL_DEPTH, OFFSET_X, OFFSET_Y, OFFSET_Z],
    create: (width, height, depth, params) => Cellular3.create(width, height, depth, params),
  },
];

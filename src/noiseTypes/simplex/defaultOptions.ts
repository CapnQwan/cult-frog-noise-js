import type { Simplex2dOptions, Simplex3dOptions } from './_types/options.js';

export const DEFAULT_SIMPLEX_2D_OPTIONS: Simplex2dOptions = {
  seed: 0,
  offsetX: 0,
  offsetY: 0,
  scale: 20,
  lacunarity: 2,
  persistence: 0.5,
  octaves: 5,
};

export const DEFAULT_SIMPLEX_3D_OPTIONS: Simplex3dOptions = {
  ...DEFAULT_SIMPLEX_2D_OPTIONS,
  offsetZ: 0,
};

import type { White2dOptions, White3dOptions } from './_types/options.js';

export const DEFAULT_WHITE_2D_OPTIONS: White2dOptions = {
  seed: 0,
  offsetX: 0,
  offsetY: 0,
};

export const DEFAULT_WHITE_3D_OPTIONS: White3dOptions = {
  ...DEFAULT_WHITE_2D_OPTIONS,
  offsetZ: 0,
};

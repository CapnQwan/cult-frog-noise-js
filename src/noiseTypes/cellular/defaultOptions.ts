import type { Cellular2dOptions, Cellular3dOptions } from './_types/index.js';

export const DEFAULT_CELLULAR_2D_OPTIONS: Cellular2dOptions = {
  seed: 0,
  cellWidth: 10,
  cellHeight: 10,
  offsetX: 0,
  offsetY: 0,
};

export const DEFAULT_CELLULAR_3D_OPTIONS: Cellular3dOptions = {
  ...DEFAULT_CELLULAR_2D_OPTIONS,
  cellDepth: 10,
  offsetZ: 0,
};

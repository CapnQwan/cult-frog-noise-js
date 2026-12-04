import { validateFractalOptions } from '../../fractal/index.js';

import type { Simplex2dOptions, Simplex3dOptions } from './_types/options.js';

/**
 * Throws if `options` breaks a contract in {@link Simplex2dOptions}. The fractal
 * options are checked first, by the shared fractal validation.
 */
export function validateOptions2(options: Simplex2dOptions): void {
  validateFractalOptions(options);
  if (!(Number.isSafeInteger(options.offsetX) && Number.isSafeInteger(options.offsetY)))
    throw new RangeError('Invalid offsetX or offsetY');
}

/** Throws if `options` breaks a contract in {@link Simplex3dOptions}. */
export function validateOptions3(options: Simplex3dOptions): void {
  validateOptions2(options);
  if (!Number.isSafeInteger(options.offsetZ)) throw new RangeError('Invalid offsetZ');
}

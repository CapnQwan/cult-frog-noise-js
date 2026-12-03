import type { White2dOptions, White3dOptions } from './_types/index.js';

/** Throws if `options` breaks a contract in {@link White2dOptions}. */
export function validateOptions2(options: White2dOptions): void {
  if (!Number.isInteger(options.seed)) throw new RangeError('Invalid seed');
  if (!(Number.isSafeInteger(options.offsetX) && Number.isSafeInteger(options.offsetY)))
    throw new RangeError('Invalid offsetX or offsetY');
}

/** Throws if `options` breaks a contract in {@link White3dOptions}. */
export function validateOptions3(options: White3dOptions): void {
  validateOptions2(options);
  if (!Number.isSafeInteger(options.offsetZ)) throw new RangeError('Invalid offsetZ');
}

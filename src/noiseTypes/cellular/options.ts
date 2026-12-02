import type { Cellular2dOptions, Cellular3dOptions } from './_types/index.js';

/** Throws if `options` breaks a contract in {@link Cellular2dOptions}. */
export function validateOptions2(options: Cellular2dOptions): void {
  if (!Number.isInteger(options.seed)) throw new RangeError('Invalid seed');
  if (!(Number.isSafeInteger(options.cellWidth) && options.cellWidth > 0))
    throw new RangeError('Invalid cellWidth');
  if (!(Number.isSafeInteger(options.cellHeight) && options.cellHeight > 0))
    throw new RangeError('Invalid cellHeight');
  if (!(Number.isSafeInteger(options.offsetX) && Number.isSafeInteger(options.offsetY)))
    throw new RangeError('Invalid offsetX or offsetY');
}

/** Throws if `options` breaks a contract in {@link Cellular3dOptions}. */
export function validateOptions3(options: Cellular3dOptions): void {
  validateOptions2(options);
  if (!Number.isSafeInteger(options.offsetZ)) throw new RangeError('Invalid offsetZ');
  if (!(Number.isSafeInteger(options.cellDepth) && options.cellDepth > 0))
    throw new RangeError('Invalid cellDepth');
}

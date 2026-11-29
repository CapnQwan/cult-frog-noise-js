import type { FractalOptions } from './_types/index.js';

const MAX_OCTAVES = 32;

export function validateFractalOptions(options: FractalOptions): void {
  if (!Number.isInteger(options.seed)) throw new RangeError('Invalid seed');
  if (
    !(Number.isInteger(options.octaves) && options.octaves >= 1 && options.octaves <= MAX_OCTAVES)
  )
    throw new RangeError('Invalid octaves');
  if (!(options.persistence >= 0 && options.persistence <= 1))
    throw new RangeError('Invalid persistence');
}

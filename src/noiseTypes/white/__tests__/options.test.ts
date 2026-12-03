import { describe, expect, it } from 'vitest';

import { DEFAULT_WHITE_2D_OPTIONS, DEFAULT_WHITE_3D_OPTIONS } from '../defaultOptions.js';
import { validateOptions2, validateOptions3 } from '../options.js';

import type { White2dOptions, White3dOptions } from '../_types/options.js';

const options2 = (overrides: Partial<White2dOptions>): White2dOptions => ({
  ...DEFAULT_WHITE_2D_OPTIONS,
  ...overrides,
});

const options3 = (overrides: Partial<White3dOptions>): White3dOptions => ({
  ...DEFAULT_WHITE_3D_OPTIONS,
  ...overrides,
});

/** The error `validate` throws. Messages are compared exactly. */
function getError(validate: () => void): unknown {
  try {
    validate();
  } catch (error) {
    return error;
  }
  throw new Error('Expected validation to throw');
}

function expectRangeError(validate: () => void, message: string): void {
  const error = getError(validate);
  expect(error).toBeInstanceOf(RangeError);
  expect((error as RangeError).message).toBe(message);
}

describe('white/options', () => {
  describe('validateOptions2', () => {
    it.each<Partial<White2dOptions>>([
      {},
      { seed: -7 },
      { seed: 2 ** 40 },
      { offsetX: Number.MAX_SAFE_INTEGER, offsetY: Number.MIN_SAFE_INTEGER },
    ])('should accept %o', (overrides) => {
      expect(() => validateOptions2(options2(overrides))).not.toThrow();
    });

    it.each<[Partial<White2dOptions>, string]>([
      [{ seed: 1.5 }, 'Invalid seed'],
      [{ seed: Number.NaN }, 'Invalid seed'],
      [{ seed: Number.POSITIVE_INFINITY }, 'Invalid seed'],
      [{ offsetX: 0.5 }, 'Invalid offsetX or offsetY'],
      [{ offsetY: 0.5 }, 'Invalid offsetX or offsetY'],
      [{ offsetX: 2 ** 53 }, 'Invalid offsetX or offsetY'],
      [{ offsetY: -(2 ** 53) }, 'Invalid offsetX or offsetY'],
      [{ offsetY: Number.NaN }, 'Invalid offsetX or offsetY'],
    ])('should reject %o with %s', (overrides, message) => {
      expectRangeError(() => validateOptions2(options2(overrides)), message);
    });
  });

  describe('validateOptions3', () => {
    it.each<Partial<White3dOptions>>([
      {},
      { offsetZ: Number.MAX_SAFE_INTEGER },
      { offsetZ: Number.MIN_SAFE_INTEGER },
    ])('should accept %o', (overrides) => {
      expect(() => validateOptions3(options3(overrides))).not.toThrow();
    });

    it.each<[Partial<White3dOptions>, string]>([
      [{ seed: 1.5 }, 'Invalid seed'],
      [{ offsetX: 0.5 }, 'Invalid offsetX or offsetY'],
      [{ offsetZ: 0.5 }, 'Invalid offsetZ'],
      [{ offsetZ: 2 ** 53 }, 'Invalid offsetZ'],
      [{ offsetZ: Number.NaN }, 'Invalid offsetZ'],
    ])('should reject %o with %s', (overrides, message) => {
      expectRangeError(() => validateOptions3(options3(overrides)), message);
    });
  });
});

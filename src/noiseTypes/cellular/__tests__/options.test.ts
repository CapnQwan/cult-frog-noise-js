import { describe, expect, it } from 'vitest';

import { DEFAULT_CELLULAR_2D_OPTIONS, DEFAULT_CELLULAR_3D_OPTIONS } from '../defaultOptions.js';
import { validateOptions2, validateOptions3 } from '../options.js';

import type { Cellular2dOptions, Cellular3dOptions } from '../_types/options.js';

const options2 = (overrides: Partial<Cellular2dOptions>): Cellular2dOptions => ({
  ...DEFAULT_CELLULAR_2D_OPTIONS,
  ...overrides,
});

const options3 = (overrides: Partial<Cellular3dOptions>): Cellular3dOptions => ({
  ...DEFAULT_CELLULAR_3D_OPTIONS,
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

describe('cellular/options', () => {
  describe('validateOptions2', () => {
    it.each<Partial<Cellular2dOptions>>([
      {},
      { seed: -7 },
      { cellWidth: 1, cellHeight: 1 },
      { cellWidth: Number.MAX_SAFE_INTEGER },
      { offsetX: Number.MAX_SAFE_INTEGER, offsetY: Number.MIN_SAFE_INTEGER },
    ])('should accept %o', (overrides) => {
      expect(() => validateOptions2(options2(overrides))).not.toThrow();
    });

    it.each<[Partial<Cellular2dOptions>, string]>([
      [{ seed: 1.5 }, 'Invalid seed'],
      [{ seed: Number.NaN }, 'Invalid seed'],
      [{ cellWidth: 0 }, 'Invalid cellWidth'],
      [{ cellWidth: -1 }, 'Invalid cellWidth'],
      [{ cellWidth: 0.5 }, 'Invalid cellWidth'],
      [{ cellWidth: Number.NaN }, 'Invalid cellWidth'],
      [{ cellWidth: 2 ** 53 }, 'Invalid cellWidth'],
      [{ cellHeight: 0 }, 'Invalid cellHeight'],
      [{ cellHeight: 2.5 }, 'Invalid cellHeight'],
      [{ offsetX: 0.5 }, 'Invalid offsetX or offsetY'],
      [{ offsetY: 0.5 }, 'Invalid offsetX or offsetY'],
      [{ offsetX: 2 ** 53 }, 'Invalid offsetX or offsetY'],
      [{ offsetY: Number.NaN }, 'Invalid offsetX or offsetY'],
    ])('should reject %o with %s', (overrides, message) => {
      expectRangeError(() => validateOptions2(options2(overrides)), message);
    });
  });

  describe('validateOptions3', () => {
    it('should accept the defaults', () => {
      expect(() => validateOptions3(options3({}))).not.toThrow();
    });

    it.each<[Partial<Cellular3dOptions>, string]>([
      [{ cellWidth: 0 }, 'Invalid cellWidth'],
      [{ cellDepth: 0 }, 'Invalid cellDepth'],
      [{ cellDepth: 1.5 }, 'Invalid cellDepth'],
      [{ offsetZ: 0.5 }, 'Invalid offsetZ'],
      [{ offsetZ: 2 ** 53 }, 'Invalid offsetZ'],
    ])('should reject %o with %s', (overrides, message) => {
      expectRangeError(() => validateOptions3(options3(overrides)), message);
    });
  });
});

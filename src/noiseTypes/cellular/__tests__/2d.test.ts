import { describe, expect, it } from 'vitest';

import { Hashes } from '../../../hashes/index.js';
import { Noise2D } from '../../../noiseMap/index.js';
import * as Cellular2D from '../2d.js';
import { DEFAULT_CELLULAR_2D_OPTIONS } from '../defaultOptions.js';

import type { Cellular2dOptions } from '../_types/options.js';

function range(noise: Noise2D): [number, number] {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  Noise2D.forEach(noise, (value) => {
    min = Math.min(min, value);
    max = Math.max(max, value);
  });
  return [min, max];
}

function sum(noise: Noise2D): number {
  let total = 0;
  Noise2D.forEach(noise, (value) => {
    total += value;
  });
  return total;
}

/** Values of a `width` × `height` window starting at (`left`, `top`), row by row. */
function region(noise: Noise2D, left: number, top: number, width: number, height: number) {
  const values: number[] = [];
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) values.push(Noise2D.get(noise, x, y));
  }
  return values;
}

/**
 * World position of each grid cell's point, rebuilt from the documented hash
 * chain (hash2 of the cell, then lowbias32 once for x and again for y) rather
 * than read from the implementation's grid.
 */
function pointOf(options: Cellular2dOptions) {
  return (cellX: number, cellY: number): [number, number] => {
    const xHash = Hashes.lowbias32(Hashes.hash2(cellX, cellY, options.seed));
    const yHash = Hashes.lowbias32(xHash);
    return [
      cellX * options.cellWidth + xHash * 2 ** -32 * options.cellWidth,
      cellY * options.cellHeight + yHash * 2 ** -32 * options.cellHeight,
    ];
  };
}

/**
 * Brute-force F1 at one world cell: checks every grid cell within `radius` of
 * the cell holding it.
 */
function nearestDistance(
  worldX: number,
  worldY: number,
  options: Cellular2dOptions,
  points: (cellX: number, cellY: number) => [number, number],
  radius: number
): number {
  const cellX = Math.floor(worldX / options.cellWidth);
  const cellY = Math.floor(worldY / options.cellHeight);
  let best = Number.POSITIVE_INFINITY;
  for (let y = cellY - radius; y <= cellY + radius; y++) {
    for (let x = cellX - radius; x <= cellX + radius; x++) {
      const [px, py] = points(x, y);
      best = Math.min(best, Math.hypot(px - worldX, py - worldY));
    }
  }
  return best;
}

describe('cellular/2d', () => {
  describe('create', () => {
    it('should create a map with the requested size', () => {
      const noise = Cellular2D.create(20, 12, { offsetX: 19, offsetY: 0 });
      expect(Noise2D.getWidth(noise)).toBe(20);
      expect(Noise2D.getHeight(noise)).toBe(12);
    });

    it.each<Partial<Cellular2dOptions>>([
      {},
      { cellWidth: 1, cellHeight: 1 },
      { cellWidth: 3, cellHeight: 17 },
      { cellWidth: 200, cellHeight: 200 },
      { offsetX: -37, offsetY: 91 },
    ])('should keep every value within [0, 1] for %o', (options) => {
      const [min, max] = range(Cellular2D.create(64, 64, options));
      expect(min).toBeGreaterThanOrEqual(0);
      expect(max).toBeLessThanOrEqual(1);
    });

    it.each([3_000_000_000, 2 ** 40 + 5, Number.MAX_SAFE_INTEGER - 100, Number.MIN_SAFE_INTEGER])(
      'should keep values within [0, 1] at offset %d',
      (offset) => {
        const [min, max] = range(Cellular2D.create(32, 32, { offsetX: offset, offsetY: -offset }));
        expect(min).toBeGreaterThanOrEqual(0);
        expect(max).toBeLessThanOrEqual(1);
      }
    );

    it('should use the default options when none are given', () => {
      expect(Cellular2D.create(32, 32)).toEqual(
        Cellular2D.create(32, 32, DEFAULT_CELLULAR_2D_OPTIONS)
      );
    });

    it('should return the same map for the same seed', () => {
      expect(Cellular2D.create(32, 32, { seed: 5 })).toEqual(
        Cellular2D.create(32, 32, { seed: 5 })
      );
    });

    it('should return different maps for different seeds', () => {
      expect(Cellular2D.create(32, 32, { seed: 5 })).not.toEqual(
        Cellular2D.create(32, 32, { seed: 6 })
      );
    });

    it('should not share values between neighbouring seeds', () => {
      const a = Noise2D.getValues(Cellular2D.create(64, 64, { seed: 0 }));
      const b = Noise2D.getValues(Cellular2D.create(64, 64, { seed: 1 }));
      let shared = 0;
      for (let i = 0; i < a.length; i++) if (a[i] === b[i]) shared++;
      expect(shared).toBe(0);
    });

    it('should reach 0 at feature points and stay well below 1 elsewhere', () => {
      const [min, max] = range(Cellular2D.create(256, 256));
      expect(min).toBeLessThan(0.02);
      expect(max).toBeGreaterThan(0.5);
      expect(max).toBeLessThan(0.95);
    });

    it.each<[number, number]>([
      [64, 0],
      [37, -23],
      [-13, 5],
      [-100, -100],
      [7, 93],
    ])('should match a larger map when chunked at offset (%i, %i)', (offsetX, offsetY) => {
      const shared = { seed: 1, cellWidth: 7, cellHeight: 11 };
      const world = Cellular2D.create(300, 300, { ...shared, offsetX: -100, offsetY: -100 });
      const chunk = Cellular2D.create(40, 40, { ...shared, offsetX, offsetY });
      expect(region(chunk, 0, 0, 40, 40)).toEqual(
        region(world, offsetX + 100, offsetY + 100, 40, 40)
      );
    });

    it.each<[number, number]>([
      [Number.MIN_SAFE_INTEGER, 37],
      [Number.MAX_SAFE_INTEGER - 199, 61],
    ])('should match a larger map when chunked near the safe limit at %d + %i', (origin, step) => {
      const shared = { seed: 4, cellWidth: 5, cellHeight: 7 };
      const world = Cellular2D.create(150, 150, { ...shared, offsetX: origin, offsetY: origin });
      const chunk = Cellular2D.create(40, 40, {
        ...shared,
        offsetX: origin + step,
        offsetY: origin + step,
      });
      expect(region(chunk, 0, 0, 40, 40)).toEqual(region(world, step, step, 40, 40));
    });

    it('should equal the distance to the nearest point in the 3×3 block of grid cells', () => {
      const options = { ...DEFAULT_CELLULAR_2D_OPTIONS, seed: 9, cellWidth: 8, cellHeight: 5 };
      const noise = Cellular2D.create(48, 48, options);
      const diagonal = Math.hypot(options.cellWidth, options.cellHeight);
      const points = pointOf(options);

      for (let y = 0; y < 48; y++) {
        for (let x = 0; x < 48; x++) {
          const expected = nearestDistance(x, y, options, points, 1);
          // Map values are stored as 32-bit floats, so compare at that precision.
          expect(Noise2D.get(noise, x, y) * diagonal).toBeCloseTo(expected, 5);
        }
      }
    });

    it('should rarely miss a nearer point outside the 3×3 block', () => {
      const options = { ...DEFAULT_CELLULAR_2D_OPTIONS, seed: 2, cellWidth: 8, cellHeight: 8 };
      const points = pointOf(options);
      let missed = 0;
      for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
          const searched = nearestDistance(x, y, options, points, 1);
          if (nearestDistance(x, y, options, points, 3) < searched) missed++;
        }
      }
      expect(missed / (256 * 256)).toBeLessThan(0.001);
    });

    it('should reproduce known values', () => {
      expect(sum(Cellular2D.create(64, 64))).toBe(1251.2760010063648);
      expect(
        sum(
          Cellular2D.create(32, 32, {
            seed: 3,
            cellWidth: 6,
            cellHeight: 9,
            offsetX: 100,
            offsetY: -40,
          })
        )
      ).toBe(291.4408402815461);
    });

    it('should throw when an option breaks its contract', () => {
      expect(() => Cellular2D.create(8, 8, { cellWidth: 0.5 })).toThrow(RangeError);
    });
  });
});

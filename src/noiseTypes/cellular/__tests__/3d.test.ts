import { describe, expect, it } from 'vitest';

import { Hashes } from '../../../hashes/index.js';
import { Noise3D } from '../../../noiseMap/index.js';
import * as Cellular3D from '../3d.js';
import { DEFAULT_CELLULAR_3D_OPTIONS } from '../defaultOptions.js';

import type { Cellular3dOptions } from '../_types/options.js';

function range(noise: Noise3D): [number, number] {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  Noise3D.forEach(noise, (value) => {
    min = Math.min(min, value);
    max = Math.max(max, value);
  });
  return [min, max];
}

function sum(noise: Noise3D): number {
  let total = 0;
  Noise3D.forEach(noise, (value) => {
    total += value;
  });
  return total;
}

/** Values of a `size`³ window starting at (`left`, `top`, `front`), layer by layer. */
function region(noise: Noise3D, left: number, top: number, front: number, size: number) {
  const values: number[] = [];
  for (let z = front; z < front + size; z++) {
    for (let y = top; y < top + size; y++) {
      for (let x = left; x < left + size; x++) values.push(Noise3D.get(noise, x, y, z));
    }
  }
  return values;
}

/**
 * World position of each grid cell's point, rebuilt from the documented hash
 * chain (hash3 of the cell, then lowbias32 once each for x, y and z) rather
 * than read from the implementation's grid.
 */
function pointOf(options: Cellular3dOptions) {
  return (cellX: number, cellY: number, cellZ: number): [number, number, number] => {
    const xHash = Hashes.lowbias32(Hashes.hash3(cellX, cellY, cellZ, options.seed));
    const yHash = Hashes.lowbias32(xHash);
    const zHash = Hashes.lowbias32(yHash);
    return [
      cellX * options.cellWidth + xHash * 2 ** -32 * options.cellWidth,
      cellY * options.cellHeight + yHash * 2 ** -32 * options.cellHeight,
      cellZ * options.cellDepth + zHash * 2 ** -32 * options.cellDepth,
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
  worldZ: number,
  options: Cellular3dOptions,
  points: ReturnType<typeof pointOf>,
  radius: number
): number {
  const cellX = Math.floor(worldX / options.cellWidth);
  const cellY = Math.floor(worldY / options.cellHeight);
  const cellZ = Math.floor(worldZ / options.cellDepth);
  let best = Number.POSITIVE_INFINITY;
  for (let z = cellZ - radius; z <= cellZ + radius; z++) {
    for (let y = cellY - radius; y <= cellY + radius; y++) {
      for (let x = cellX - radius; x <= cellX + radius; x++) {
        const [px, py, pz] = points(x, y, z);
        best = Math.min(best, Math.hypot(px - worldX, py - worldY, pz - worldZ));
      }
    }
  }
  return best;
}

describe('cellular/3d', () => {
  describe('create', () => {
    it('should create a map with the requested size', () => {
      const noise = Cellular3D.create(12, 8, 5);
      expect(Noise3D.width(noise)).toBe(12);
      expect(Noise3D.height(noise)).toBe(8);
      expect(Noise3D.depth(noise)).toBe(5);
    });

    it.each<Partial<Cellular3dOptions>>([
      {},
      { cellWidth: 1, cellHeight: 1, cellDepth: 1 },
      { cellWidth: 3, cellHeight: 17, cellDepth: 5 },
      { cellWidth: 200, cellHeight: 200, cellDepth: 200 },
      { offsetX: -37, offsetY: 91, offsetZ: -5 },
    ])('should keep every value within [0, 1] for %o', (options) => {
      const [min, max] = range(Cellular3D.create(24, 24, 24, options));
      expect(min).toBeGreaterThanOrEqual(0);
      expect(max).toBeLessThanOrEqual(1);
    });

    it.each([3_000_000_000, Number.MAX_SAFE_INTEGER - 100, Number.MIN_SAFE_INTEGER])(
      'should keep values within [0, 1] at offset %d',
      (offset) => {
        const [min, max] = range(
          Cellular3D.create(12, 12, 12, { offsetX: offset, offsetY: -offset, offsetZ: offset })
        );
        expect(min).toBeGreaterThanOrEqual(0);
        expect(max).toBeLessThanOrEqual(1);
      }
    );

    it('should use the default options when none are given', () => {
      expect(Cellular3D.create(12, 12, 12)).toEqual(
        Cellular3D.create(12, 12, 12, DEFAULT_CELLULAR_3D_OPTIONS)
      );
    });

    it('should return the same map for the same seed', () => {
      expect(Cellular3D.create(12, 12, 12, { seed: 5 })).toEqual(
        Cellular3D.create(12, 12, 12, { seed: 5 })
      );
    });

    it('should return different maps for different seeds', () => {
      expect(Cellular3D.create(12, 12, 12, { seed: 5 })).not.toEqual(
        Cellular3D.create(12, 12, 12, { seed: 6 })
      );
    });

    it('should depend on all three axes', () => {
      const noise = Cellular3D.create(24, 24, 24);
      expect(region(noise, 0, 0, 0, 4)).not.toEqual(region(noise, 0, 0, 12, 4));
      expect(region(noise, 0, 0, 0, 4)).not.toEqual(region(noise, 0, 12, 0, 4));
      expect(region(noise, 0, 0, 0, 4)).not.toEqual(region(noise, 12, 0, 0, 4));
    });

    it.each<[number, number, number]>([
      [13, -7, 12],
      [-40, -40, -40],
      [-3, 20, 0],
    ])('should match a larger map when chunked at offset (%i, %i, %i)', (ox, oy, oz) => {
      const shared = { seed: 1, cellWidth: 7, cellHeight: 5, cellDepth: 9 };
      const world = Cellular3D.create(80, 80, 80, {
        ...shared,
        offsetX: -40,
        offsetY: -40,
        offsetZ: -40,
      });
      const chunk = Cellular3D.create(16, 16, 16, {
        ...shared,
        offsetX: ox,
        offsetY: oy,
        offsetZ: oz,
      });
      expect(region(chunk, 0, 0, 0, 16)).toEqual(region(world, ox + 40, oy + 40, oz + 40, 16));
    });

    it('should equal the distance to the nearest point in the 3×3×3 block of grid cells', () => {
      const options = {
        ...DEFAULT_CELLULAR_3D_OPTIONS,
        seed: 9,
        cellWidth: 8,
        cellHeight: 5,
        cellDepth: 6,
      };
      const noise = Cellular3D.create(20, 20, 20, options);
      const diagonal = Math.hypot(options.cellWidth, options.cellHeight, options.cellDepth);
      const points = pointOf(options);

      for (let z = 0; z < 20; z++) {
        for (let y = 0; y < 20; y++) {
          for (let x = 0; x < 20; x++) {
            const expected = nearestDistance(x, y, z, options, points, 1);
            // Map values are stored as 32-bit floats, so compare at that precision.
            expect(Noise3D.get(noise, x, y, z) * diagonal).toBeCloseTo(expected, 5);
          }
        }
      }
    });

    it('should reproduce known values', () => {
      expect(sum(Cellular3D.create(16, 16, 16))).toBe(1211.842504017055);
      expect(
        sum(
          Cellular3D.create(12, 12, 12, {
            seed: 3,
            cellWidth: 6,
            cellHeight: 9,
            cellDepth: 4,
            offsetX: 100,
            offsetY: -40,
            offsetZ: 7,
          })
        )
      ).toBe(465.23935673199594);
    });

    it('should throw when an option breaks its contract', () => {
      expect(() => Cellular3D.create(4, 4, 4, { cellDepth: 0.5 })).toThrow(RangeError);
    });
  });
});

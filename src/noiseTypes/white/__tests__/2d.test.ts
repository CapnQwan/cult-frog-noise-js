import { describe, expect, it } from 'vitest';

import { Hashes } from '../../../hashes/index.js';
import { Noise2D } from '../../../noiseMap/index.js';
import * as White2D from '../2d.js';
import { DEFAULT_WHITE_2D_OPTIONS } from '../defaultOptions.js';

import type { White2dOptions } from '../_types/options.js';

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

describe('white/2d', () => {
  describe('create', () => {
    it('should create a map with the requested size', () => {
      const noise = White2D.create(24, 16);
      expect(Noise2D.getWidth(noise)).toBe(24);
      expect(Noise2D.getHeight(noise)).toBe(16);
    });

    it('should keep every value within [0, 1)', () => {
      Noise2D.forEach(White2D.create(128, 128), (value) => {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(1);
      });
    });

    it('should spread values evenly across [0, 1)', () => {
      const size = 256;
      const buckets = new Array<number>(10).fill(0);
      Noise2D.forEach(White2D.create(size, size), (value) => {
        const bucket = Math.floor(value * 10);
        buckets[bucket] = (buckets[bucket] ?? 0) + 1;
      });
      const expected = (size * size) / 10;
      for (const count of buckets) {
        expect(Math.abs(count - expected) / expected).toBeLessThan(0.05);
      }
    });

    it('should use the default options when none are given', () => {
      expect(White2D.create(32, 32)).toEqual(White2D.create(32, 32, DEFAULT_WHITE_2D_OPTIONS));
    });

    it('should return the same map for the same seed', () => {
      expect(White2D.create(32, 32, { seed: 5 })).toEqual(White2D.create(32, 32, { seed: 5 }));
    });

    it('should return different maps for different seeds', () => {
      expect(White2D.create(32, 32, { seed: 5 })).not.toEqual(White2D.create(32, 32, { seed: 6 }));
    });

    it('should take each value from the top 24 bits of the cell hash', () => {
      const options: White2dOptions = { seed: 7, offsetX: -13, offsetY: 40 };
      const noise = White2D.create(16, 16, options);
      Noise2D.forEach(noise, (value, x, y) => {
        const hash = Hashes.hash2(x + options.offsetX, y + options.offsetY, options.seed);
        // 24-bit values are exact in Float32, so the stored value matches exactly.
        expect(value).toBe((hash >>> 8) / 2 ** 24);
      });
    });

    it.each<[number, number]>([
      [13, -7],
      [-40, -40],
      [-3, 20],
    ])('should match a larger map when chunked at offset (%i, %i)', (ox, oy) => {
      const world = White2D.create(80, 80, { seed: 1, offsetX: -40, offsetY: -40 });
      const chunk = White2D.create(16, 16, { seed: 1, offsetX: ox, offsetY: oy });
      expect(region(chunk, 0, 0, 16, 16)).toEqual(region(world, ox + 40, oy + 40, 16, 16));
    });

    it('should reproduce known values', () => {
      expect(sum(White2D.create(64, 64))).toBe(2044.984021961689);
      expect(sum(White2D.create(32, 32, { seed: 3, offsetX: 100, offsetY: -40 }))).toBe(
        510.81350177526474
      );
    });

    it.each<Partial<White2dOptions>>([{ offsetX: 0.5 }, { offsetY: Number.NaN }])(
      'should throw for %o',
      (options) => {
        expect(() => White2D.create(4, 4, options)).toThrow(RangeError);
      }
    );

    // The contract the other generators already enforce. Skipped until white
    // noise validates its options the same way.
    it.skip.each<Partial<White2dOptions>>([
      { seed: 0.5 },
      { offsetX: Number.MAX_SAFE_INTEGER + 1 },
      { offsetY: -(2 ** 60) },
    ])('should throw for %o like the other generators', (options) => {
      expect(() => White2D.create(4, 4, options)).toThrow(RangeError);
    });
  });
});

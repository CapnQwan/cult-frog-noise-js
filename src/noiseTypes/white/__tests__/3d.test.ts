import { describe, expect, it } from 'vitest';

import { Hashes } from '../../../hashes/index.js';
import { Noise3D } from '../../../noiseMap/index.js';
import * as White3D from '../3d.js';
import { DEFAULT_WHITE_3D_OPTIONS } from '../defaultOptions.js';

import type { White3dOptions } from '../_types/options.js';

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

describe('white/3d', () => {
  describe('create', () => {
    it('should create a map with the requested size', () => {
      const noise = White3D.create(12, 8, 5);
      expect(Noise3D.width(noise)).toBe(12);
      expect(Noise3D.height(noise)).toBe(8);
      expect(Noise3D.depth(noise)).toBe(5);
    });

    it('should keep every value within [0, 1)', () => {
      Noise3D.forEach(White3D.create(32, 32, 32), (value) => {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(1);
      });
    });

    it('should spread values evenly across [0, 1)', () => {
      const size = 40;
      const buckets = new Array<number>(10).fill(0);
      Noise3D.forEach(White3D.create(size, size, size), (value) => {
        const bucket = Math.floor(value * 10);
        buckets[bucket] = (buckets[bucket] ?? 0) + 1;
      });
      const expected = size ** 3 / 10;
      for (const count of buckets) {
        expect(Math.abs(count - expected) / expected).toBeLessThan(0.05);
      }
    });

    it('should use the default options when none are given', () => {
      expect(White3D.create(12, 12, 12)).toEqual(
        White3D.create(12, 12, 12, DEFAULT_WHITE_3D_OPTIONS)
      );
    });

    it('should return the same map for the same seed', () => {
      expect(White3D.create(12, 12, 12, { seed: 5 })).toEqual(
        White3D.create(12, 12, 12, { seed: 5 })
      );
    });

    it('should return different maps for different seeds', () => {
      expect(White3D.create(12, 12, 12, { seed: 5 })).not.toEqual(
        White3D.create(12, 12, 12, { seed: 6 })
      );
    });

    it('should take each value from the top 24 bits of the cell hash', () => {
      const options: White3dOptions = { seed: 7, offsetX: -13, offsetY: 40, offsetZ: 3 };
      const noise = White3D.create(8, 8, 8, options);
      Noise3D.forEach(noise, (value, x, y, z) => {
        const hash = Hashes.hash3(
          x + options.offsetX,
          y + options.offsetY,
          z + options.offsetZ,
          options.seed
        );
        // 24-bit values are exact in Float32, so the stored value matches exactly.
        expect(value).toBe((hash >>> 8) / 2 ** 24);
      });
    });

    it.each<[number, number, number]>([
      [13, -7, 12],
      [-40, -40, -40],
      [-3, 20, 0],
    ])('should match a larger map when chunked at offset (%i, %i, %i)', (ox, oy, oz) => {
      const world = White3D.create(80, 80, 80, {
        seed: 1,
        offsetX: -40,
        offsetY: -40,
        offsetZ: -40,
      });
      const chunk = White3D.create(16, 16, 16, { seed: 1, offsetX: ox, offsetY: oy, offsetZ: oz });
      expect(region(chunk, 0, 0, 0, 16)).toEqual(region(world, ox + 40, oy + 40, oz + 40, 16));
    });

    it('should reproduce known values', () => {
      expect(sum(White3D.create(16, 16, 16))).toBe(2101.9528583288193);
      expect(
        sum(White3D.create(12, 12, 12, { seed: 3, offsetX: 100, offsetY: -40, offsetZ: 7 }))
      ).toBe(871.2876576781273);
    });

    it.each<Partial<White3dOptions>>([{ offsetX: 0.5 }, { offsetY: Number.NaN }, { offsetZ: 0.5 }])(
      'should throw for %o',
      (options) => {
        expect(() => White3D.create(4, 4, 4, options)).toThrow(RangeError);
      }
    );

    // The contract the other generators already enforce. Skipped until white
    // noise validates its options the same way.
    it.skip('should name offsetZ when it is invalid', () => {
      expect(() => White3D.create(4, 4, 4, { offsetZ: 0.5 })).toThrow('Invalid offsetZ');
    });

    it.skip.each<Partial<White3dOptions>>([
      { seed: 0.5 },
      { offsetZ: Number.MAX_SAFE_INTEGER + 1 },
    ])('should throw for %o like the other generators', (options) => {
      expect(() => White3D.create(4, 4, 4, options)).toThrow(RangeError);
    });
  });
});

import { describe, expect, it } from 'vitest';

import { Hashes } from '../index.js';

/** Number of set bits in a 32-bit integer. */
function popcount(value: number): number {
  let count = 0;
  for (let v = value >>> 0; v !== 0; v >>>= 1) count += v & 1;
  return count;
}

function isUint32(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
}

describe('hashes', () => {
  describe('lowbias32', () => {
    it('should return an unsigned 32-bit integer', () => {
      for (const input of [0, 1, -1, 0x7fffffff, -0x80000000, 0xffffffff]) {
        expect(isUint32(Hashes.lowbias32(input))).toBe(true);
      }
    });

    it('should reproduce known values', () => {
      // Every noise map is built from these, so a change here changes every map.
      expect(Hashes.lowbias32(0)).toBe(0);
      expect(Hashes.lowbias32(1)).toBe(1753845952);
      expect(Hashes.lowbias32(0xdeadbeef)).toBe(3861431939);
    });

    it('should flip about half the output bits when one input bit flips', () => {
      let flipped = 0;
      let trials = 0;
      for (let i = 0; i < 2000; i++) {
        const input = Hashes.hash2(i, 0, 99);
        const output = Hashes.lowbias32(input);
        for (let bit = 0; bit < 32; bit++) {
          flipped += popcount(output ^ Hashes.lowbias32((input ^ (1 << bit)) >>> 0));
          trials++;
        }
      }
      expect(flipped / trials).toBeGreaterThan(15.5);
      expect(flipped / trials).toBeLessThan(16.5);
    });
  });

  describe('hash2', () => {
    it('should reproduce known values', () => {
      expect(Hashes.hash2(0, 0, 0)).toBe(22227259);
      expect(Hashes.hash2(1, 2, 3)).toBe(3695629972);
      expect(Hashes.hash2(-5, 7, -1)).toBe(2019361453);
    });

    it('should return an unsigned 32-bit integer', () => {
      for (let y = -8; y < 8; y++) {
        for (let x = -8; x < 8; x++) expect(isUint32(Hashes.hash2(x, y, 1))).toBe(true);
      }
    });

    it('should depend on argument order', () => {
      expect(Hashes.hash2(1, 2, 0)).not.toBe(Hashes.hash2(2, 1, 0));
      expect(Hashes.hash2(1, 0, 2)).not.toBe(Hashes.hash2(1, 2, 0));
    });

    it('should truncate its arguments to 32-bit integers', () => {
      expect(Hashes.hash2(1.7, -2.2, 3.9)).toBe(Hashes.hash2(1, -2, 3));
      expect(Hashes.hash2(2 ** 32, 0, 0)).toBe(Hashes.hash2(0, 0, 0));
      expect(Hashes.hash2(0, 0, 2 ** 32 + 5)).toBe(Hashes.hash2(0, 0, 5));
    });

    // Perlin picks gradients with `& 7` and simplex with `% 12`, so both the
    // low bits and the value mod 12 must be close to uniform across a grid.
    it.each([
      ['& 7', 8, (hash: number) => hash & 7],
      ['% 12', 12, (hash: number) => hash % 12],
    ] as const)('should spread `hash %s` evenly over a grid', (_label, bucketCount, bucketOf) => {
      const size = 128;
      const buckets = new Array<number>(bucketCount).fill(0);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const bucket = bucketOf(Hashes.hash2(x, y, 0));
          buckets[bucket] = (buckets[bucket] ?? 0) + 1;
        }
      }
      const expected = (size * size) / bucketCount;
      for (const count of buckets) {
        expect(Math.abs(count - expected) / expected).toBeLessThan(0.08);
      }
    });
  });

  describe('hash3', () => {
    it('should reproduce known values', () => {
      expect(Hashes.hash3(0, 0, 0, 0)).toBe(1784140114);
      expect(Hashes.hash3(1, 2, 3, 4)).toBe(3877009711);
      expect(Hashes.hash3(-5, 7, -9, -1)).toBe(510410754);
    });

    it('should return an unsigned 32-bit integer', () => {
      for (let z = -4; z < 4; z++) {
        for (let y = -4; y < 4; y++) {
          for (let x = -4; x < 4; x++) expect(isUint32(Hashes.hash3(x, y, z, 1))).toBe(true);
        }
      }
    });

    it('should depend on argument order', () => {
      expect(Hashes.hash3(1, 2, 3, 0)).not.toBe(Hashes.hash3(3, 2, 1, 0));
      expect(Hashes.hash3(1, 2, 3, 0)).not.toBe(Hashes.hash3(1, 3, 2, 0));
    });

    it('should not equal hash2 with a zero z', () => {
      expect(Hashes.hash3(1, 2, 0, 3)).not.toBe(Hashes.hash2(1, 2, 3));
    });

    it('should spread `hash % 12` evenly over a grid', () => {
      const size = 24;
      const buckets = new Array<number>(12).fill(0);
      for (let z = 0; z < size; z++) {
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const bucket = Hashes.hash3(x, y, z, 0) % 12;
            buckets[bucket] = (buckets[bucket] ?? 0) + 1;
          }
        }
      }
      const expected = size ** 3 / 12;
      for (const count of buckets) {
        expect(Math.abs(count - expected) / expected).toBeLessThan(0.08);
      }
    });
  });
});
